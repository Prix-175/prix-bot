import {FREE_ACCESS_MODE} from "../shared/src/access-mode.js";
/* day3 connection.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Miniflare } from "miniflare";
import { createServer as createViteServer } from "vite";
import { buildServer } from "../backend/src/server.js";
import { createSettingsRepository } from "../backend/src/repositories/settings.js";
import { createCommercialRepository } from "../backend/src/repositories/commercial.js";
import { checkApiConnection, loadProjectEnvironment, localApiUrl } from "../scripts/startup-checks.js";
test("copied .env overrides stale terminal values; loopback API uses the mapped port", async () => {
  const directory = await mkdtemp(join(tmpdir(), "prix-env-check-"));
  try {
    await writeFile(join(directory, ".env"), 'OWNER_USER_ID="1543043836572336201"\nPRIX_API_URL=http://localhost:3100\nAPI_PORT=3100\n');
    const env = loadProjectEnvironment(join(directory, ".env"), {
      OWNER_USER_ID: "stale"
    });
    assert.equal(env.OWNER_USER_ID, "1543043836572336201");
    assert.equal(localApiUrl(env), "http://127.0.0.1:3100");
    assert.throws(() => localApiUrl({
      ...env,
      PRIX_API_URL: "http://localhost:5173"
    }), /port must match/);
  } finally {
    await rm(directory, {
      recursive: true
    });
  }
});
test("Day3 connection regression: real HTTP API + PostgreSQL, Node and Worker dashboard runtimes", {
  timeout: 120_000
}, async t => {
  const originalFetch = globalThis.fetch;
  const db = new PGlite();
  await db.waitReady;
  const pool = {
    async query(sql, args) {
      const r = await db.query(sql, args);
      return {
        ...r,
        rowCount: r.affectedRows || r.rows.length
      };
    },
    async connect() {
      return {
        ...pool,
        release() {}
      };
    }
  };
  for (const name of (await readdir(new URL("../database/migrations/", import.meta.url))).sort()) {
    await db.exec(await readFile(new URL("../database/migrations/" + name, import.meta.url), "utf8"));
  }
  const guild = "222222222222222222",
    owner = "333333333333333333",
    manager = "444444444444444444",
    visitor = "555555555555555555";
  const key = "regression-only-api-key-".repeat(3);
  const repository = createSettingsRepository(pool),
    commercialRepository = createCommercialRepository(pool);
  const app = await buildServer({
    config: {
      LOG_LEVEL: "silent",
      DASHBOARD_API_KEY: key,
      OWNER_USER_ID: owner,
      TEST_GUILD_ID: guild
    },
    database: {
      pool,
      health: async () => {
        await pool.query("SELECT 1");
        return {
          ok: true
        };
      }
    },
    repository,
    commercialRepository,
    publisher: {
      connected: true,
      publish: async () => {},
      publishCatalog: async () => {}
    }
  });
  const address = await app.listen({
    host: "127.0.0.1",
    port: 0
  });
  const vars = {
    BOT_TOKEN: "fake-test-bot-token",
    TEST_GUILD_ID: guild,
    CLIENT_ID: "888888888888888888",
    DISCORD_CLIENT_SECRET: "test-only-secret",
    OWNER_SESSION_SECRET: "test-only-cookie-secret-".repeat(3),
    OWNER_USER_ID: owner,
    DISCORD_REDIRECT_URI: "http://localhost:5173/api/auth/callback",
    PRIX_API_URL: address,
    PRIX_DASHBOARD_API_KEY: key,
    API_PORT: String(new URL(address).port),
    ENABLE_LOCAL_OWNER_ACCESS: "false",
    SUPPORT_DISCORD_USER_ID: "123456789012345678",
    SUPPORT_INSTAGRAM_USERNAME: "prix_test",
    SUPPORT_EMAIL: "support@example.com"
  };
  const previous = Object.fromEntries(Object.keys(vars).map(k => [k, process.env[k]]));
  Object.assign(process.env, vars);
  let guildReads = 0,
    maximumGuildReads = Infinity,
    permissions = "32",
    apiMode = "normal",
    apiRequests = 0,
    putCalls = 0,
    profileMode = "normal";
  const network = async (input, options) => {
    const request = new Request(input, options),
      url = new URL(request.url);
    if (url.origin === "https://discord.com") {
      if (url.pathname === "/api/oauth2/token") {
        const form = await request.formData();
        return Response.json({
          access_token: String(form.get("code")),
          expires_in: 3600
        });
      }
      const token = request.headers.get("authorization").slice(7);
      if (url.pathname === "/api/v10/users/@me") {
        if (profileMode === "html") return new Response("<html>Not JSON</html>");
        if (profileMode === "timeout") throw new DOMException("Timed out", "TimeoutError");
        if (profileMode === "dns") throw Object.assign(new TypeError("fetch failed"), {
          cause: {
            code: "ENOTFOUND"
          }
        });
        if (profileMode === "tls") throw Object.assign(new TypeError("fetch failed"), {
          cause: {
            code: "CERT_HAS_EXPIRED"
          }
        });
        if (profileMode === "redirect") return new Response(null, {
          status: 302,
          headers: {
            location: "https://unexpected.test"
          }
        });
        if (profileMode === "expired") return Response.json({
          message: "Invalid token"
        }, {
          status: 401
        });
        return Response.json({
          id: token.split(":")[0],
          username: "Tester"
        });
      }
      if (url.pathname === "/api/v10/users/@me/guilds") {
        guildReads++;
        // A small delay forces overlap, detecting duplicate outbound checks.
        await new Promise(resolve => setTimeout(resolve, 25));
        if (guildReads > maximumGuildReads) return Response.json({
          retry_after: 2
        }, {
          status: 429,
          headers: {
            "retry-after": "2"
          }
        });
        return Response.json([{
          id: guild,
          name: "Test server",
          permissions: token.startsWith(visitor) ? "0" : permissions,
          owner: token.startsWith(owner)
        }]);
      }
      if (url.pathname === `/api/v10/guilds/${guild}`) return Response.json({
        id: guild,
        name: 'Test server',
        approximate_member_count: 12500,
        approximate_presence_count: 300
      });
      if (url.pathname === `/api/v10/guilds/${guild}/roles`) return Response.json([{
        id: guild,
        permissions: '0'
      }, {
        id: 'bot-role',
        permissions: '8'
      }]);
      if (url.pathname === `/api/v10/guilds/${guild}/members/${vars.CLIENT_ID}`) return Response.json({
        roles: ['bot-role']
      });
      if (url.pathname === `/api/v10/users/@me/guilds/${guild}/member`) return Response.json({
        roles: []
      });
      if (url.pathname === `/api/v10/guilds/${guild}/channels`) return Response.json([{
        id: '777777777777777777',
        name: 'updates',
        type: 0,
        permission_overwrites: []
      }, {
        id: '999999999999999998',
        name: 'staff-voice',
        type: 2,
        permission_overwrites: []
      }]);
      throw new Error("Unexpected mocked Discord path");
    }
    if (url.origin === address) {
      apiRequests++;
      if (request.method === "PUT") putCalls++;
      if (apiMode === "unauthorized") return Response.json({
        error: "Unauthorized"
      }, {
        status: 401
      });
      if (apiMode === "offline") throw new TypeError("fetch failed");
      if (apiMode === "html") return new Response("<html>Wrong service</html>", {
        status: 200
      });
      if (apiMode === "transient" && apiRequests === 1) return Response.json({
        error: "Starting"
      }, {
        status: 503
      });
      return originalFetch(request);
    }
    throw new Error("Unexpected outbound request blocked by the test fixture");
  };
  let mf, viteServer, viteOrigin;
  try {
    await t.test("launcher validates real API health and credentials before the dashboard", async () => {
      const result = await checkApiConnection(vars, {
        fetcher: originalFetch,
        attempts: 1
      });
      assert.equal(result.ok, true);
      await assert.rejects(() => checkApiConnection({
        ...vars,
        PRIX_DASHBOARD_API_KEY: "wrong"
      }, {
        fetcher: originalFetch,
        attempts: 1
      }), /rejected the dashboard key/);
      let calls = 0;
      await assert.rejects(() => checkApiConnection(vars, {
        attempts: 1,
        fetcher: async () => {
          calls++;
          return Response.json({
            status: "degraded",
            database: {
              ok: false
            }
          }, {
            status: 503
          });
        }
      }), /database is not ready/);
      assert.equal(calls, 1);
    });
    globalThis.fetch = network;
    const {
      default: worker
    } = await import("../dashboard/dist/server/index.js");
    for (const runtime of ["Node", "Vite Node", "Worker"]) {
      await t.test(runtime, {
        skip: runtime === "Worker" && process.env.PRIX_TEST_WORKER !== "true" ? "Optional full Worker runtime check: set PRIX_TEST_WORKER=true in an environment that permits the emulator's network setup." : false
      }, async t => {
        if (runtime === "Vite Node") {
          globalThis.fetch = network;
          viteServer = await createViteServer({
            root: resolve("dashboard"),
            logLevel: "silent",
            server: {
              host: "127.0.0.1",
              port: 0,
              strictPort: false,
              hmr: false,
              watch: null
            }
          });
          assert.equal(viteServer.config.plugins.some(plugin => plugin.name.includes("cloudflare")), false);
          await viteServer.listen();
          viteOrigin = `http://127.0.0.1:${viteServer.httpServer.address().port}`;
          process.env.DISCORD_REDIRECT_URI = `http://localhost:${viteServer.httpServer.address().port}/api/auth/callback`;
        }
        if (runtime === "Worker") {
          globalThis.fetch = originalFetch;
          const moduleRoot = resolve("dashboard/dist/server");
          const moduleNames = (await readdir(moduleRoot, {
            recursive: true
          })).filter(name => name.endsWith(".js"));
          moduleNames.sort((a, b) => a === "index.js" ? -1 : b === "index.js" ? 1 : a.localeCompare(b));
          mf = new Miniflare({
            modulesRoot: moduleRoot,
            modules: await Promise.all(moduleNames.map(async name => ({
              type: "ESModule",
              path: resolve(moduleRoot, name),
              contents: await readFile(resolve(moduleRoot, name), "utf8")
            }))),
            compatibilityDate: "2026-05-01",
            compatibilityFlags: ["nodejs_compat"],
            bindings: vars,
            serviceBindings: {
              ASSETS: () => new Response("Not found", {
                status: 404
              })
            },
            unsafeOutboundService: request => network(request)
          });
          await mf.ready;
        }
        const canonicalOrigin = new URL(process.env.DISCORD_REDIRECT_URI).origin;
        const call = (path, options = {}, origin = canonicalOrigin) => {
          if (runtime === "Vite Node") {
            const target = new URL(viteOrigin + path);
            target.hostname = new URL(origin).hostname;
            const headers = {
              ...options.headers
            };
            if (headers.origin === "http://localhost:5173") headers.origin = canonicalOrigin;
            return originalFetch(target, {
              ...options,
              headers,
              redirect: "manual"
            });
          }
          if (runtime === "Node") return worker.fetch(new Request(origin + path, options), {
            ASSETS: {
              fetch: async () => new Response("", {
                status: 404
              })
            }
          }, {
            waitUntil() {},
            passThroughOnException() {}
          });
          return mf.dispatchFetch(origin + path, {
            ...options,
            redirect: "manual"
          });
        };
        async function login(id = manager) {
          const start = await call("/api/auth/login");
          assert.equal(start.status, 307);
          const state = new URL(start.headers.get("location")).searchParams.get("state");
          const cookie = start.headers.getSetCookie().find(c => c.startsWith("prix_oauth_state=")).split(";")[0];
          const finish = await call(`/api/auth/callback?code=${id}:${crypto.randomUUID()}&state=${state}`, {
            headers: {
              cookie
            }
          });
          const session = finish.headers.getSetCookie().find(c => c.startsWith("prix_discord_session="));
          assert.ok(session && !session.includes("Max-Age=0"), "OAuth must create a session");
          return session.split(";")[0];
        }
        let managerCookie;
        if (runtime === "Vite Node") await t.test("dashboard page renders through the local Node server", async () => {
          const response = await call("/");
          assert.equal(response.status, 200);
          const html = await response.text();
          assert.match(html, /DISCORD SERVER MANAGEMENT/);
          assert.ok(!html.includes(vars.DISCORD_CLIENT_SECRET) && !html.includes(vars.OWNER_SESSION_SECRET) && !html.includes(key));
        });
        if (runtime === "Vite Node") await t.test("Contact page renders all configured channels before client requests", async () => {
          const response = await call("/contact");
          assert.equal(response.status, 200);
          const html = await response.text();
          assert.match(html, /href="https:\/\/discord.com\/users\/123456789012345678"/);
          assert.match(html, /href="https:\/\/www.instagram.com\/prix_test\/"/);
          assert.match(html, /href="mailto:support@example.com"/);
          assert.ok(!html.includes(vars.DISCORD_CLIENT_SECRET) && !html.includes(vars.OWNER_SESSION_SECRET) && !html.includes(key));
        });
        await t.test("IP login canonicalizes before setting the state cookie", async () => {
          const result = await call("/api/auth/login", {}, "http://127.0.0.1:5173");
          assert.equal(result.headers.get("location"), canonicalOrigin + "/api/auth/login?next=%2Fservers");
          assert.equal(result.headers.get("set-cookie"), null);
          const next = '/setup?tier=free';
          const begin = await call('/api/auth/login?next=' + encodeURIComponent(next));
          const nextState = new URL(begin.headers.get('location')).searchParams.get('state');
          const nextCookie = begin.headers.getSetCookie().find(c => c.startsWith('prix_oauth_state=')).split(';')[0];
          const complete = await call(`/api/auth/callback?code=${manager}:next&state=${nextState}`, {
            headers: {
              cookie: nextCookie
            }
          });
          assert.equal(complete.headers.get('location'), canonicalOrigin + next);
          const bad = await call("/api/auth/callback?code=invalid&state=invalid");
          assert.match(bad.headers.get("location"), /OAUTH_STATE_INVALID/);
          assert.ok(bad.headers.getSetCookie().some(c => c.startsWith("prix_discord_session=") && c.includes("Max-Age=0")));
        });
        await t.test("concurrent session/settings/catalog reads make one Discord guild request", async () => {
          managerCookie = await login();
          guildReads = 0;
          maximumGuildReads = 1;
          permissions = "32";
          apiMode = "normal";
          const results = await Promise.all(["/api/auth/session", `/api/guild-settings/${guild}`, `/api/guild-catalog/${guild}`].map(path => call(path, {
            headers: {
              cookie: managerCookie
            }
          })));
          assert.deepEqual(results.map(r => r.status), [200, 200, 200]);
          assert.equal(guildReads, 1);
          const body = await results[0].json();
          assert.equal(body.user.id, manager);
          assert.equal(body.token, undefined);
          assert.equal(body.isOwner, false);
          for (const r of results.slice(1)) await r.arrayBuffer();
          maximumGuildReads = Infinity;
        });
        await t.test("prefix save persists in PostgreSQL, re-reads correctly and requires fresh permissions", async () => {
          const settings = await (await call(`/api/guild-settings/${guild}`, {
            headers: {
              cookie: managerCookie
            }
          })).json();
          const prefix = runtime === "Node" ? "n!" : "w!";
          const before = guildReads;
          const response = await call(`/api/guild-settings/${guild}`, {
            method: "PUT",
            headers: {
              cookie: managerCookie,
              origin: "http://localhost:5173",
              "content-type": "application/json"
            },
            body: JSON.stringify({
              ...settings,
              prefix
            })
          });
          assert.equal(response.status, 200, await response.text());
          assert.equal(guildReads, before + 1);
          assert.equal((await repository.getOrCreate(guild)).prefix, prefix);
          assert.equal((await (await call(`/api/guild-settings/${guild}`, {
            headers: {
              cookie: managerCookie
            }
          })).json()).prefix, prefix);
          permissions = "0";
          const denied = await call(`/api/guild-settings/${guild}`, {
            method: "PUT",
            headers: {
              cookie: managerCookie,
              origin: "http://localhost:5173",
              "content-type": "application/json"
            },
            body: JSON.stringify({
              ...settings,
              prefix: "bad!"
            })
          });
          assert.equal(denied.status, 403);
          await denied.arrayBuffer();
          assert.equal((await repository.getOrCreate(guild)).prefix, prefix);
          permissions = "32";
          managerCookie = await login();
        });
        await t.test("rate-limit failures are identified, have Retry-After and do not bypass authorization", async () => {
          const cookie = await login();
          maximumGuildReads = 0;
          const result = await call(`/api/guild-settings/${guild}`, {
            headers: {
              cookie
            }
          });
          assert.equal(result.status, 429);
          assert.equal(result.headers.get("retry-after"), "2");
          assert.equal((await result.json()).code, "DISCORD_RATE_LIMITED");
          maximumGuildReads = Infinity;
        });
        await t.test("OAuth distinguishes profile JSON, timeout, DNS, TLS, redirect and expired-token failures", async () => {
          for (const [mode, code] of [["html", "DISCORD_INVALID_RESPONSE"], ["timeout", "DISCORD_TIMEOUT"], ["dns", "DISCORD_DNS_FAILED"], ["tls", "DISCORD_TLS_FAILED"], ["redirect", "DISCORD_UNEXPECTED_REDIRECT"], ["expired", "DISCORD_SESSION_EXPIRED"]]) {
            profileMode = mode;
            const start = await call("/api/auth/login");
            const state = new URL(start.headers.get("location")).searchParams.get("state");
            const cookie = start.headers.getSetCookie().find(c => c.startsWith("prix_oauth_state=")).split(";")[0];
            const finish = await call(`/api/auth/callback?code=${manager}:test&state=${state}`, {
              headers: {
                cookie
              }
            });
            assert.equal(new URL(finish.headers.get("location")).searchParams.get("reason"), code);
            assert.ok(finish.headers.getSetCookie().some(c => c.startsWith("prix_discord_session=") && c.includes("Max-Age=0")));
          }
          profileMode = "normal";
        });
        await t.test("API key rejection, unreachable server and non-JSON responses have distinct errors", async () => {
          for (const [mode, code] of [["unauthorized", "API_CREDENTIALS"], ["offline", "API_UNREACHABLE"], ["html", "API_INVALID_RESPONSE"]]) {
            apiMode = mode;
            const result = await call(`/api/guild-settings/${guild}`, {
              headers: {
                cookie: managerCookie
              }
            });
            assert.equal(result.status, 503);
            const body = await result.json();
            assert.equal(body.code, code);
            assert.ok(body.requestId);
            assert.ok(!JSON.stringify(body).includes(key));
          }
          apiMode = "normal";
        });
        await t.test("temporary API read failure recovers; failed writes are never automatically duplicated", async () => {
          apiMode = "transient";
          apiRequests = 0;
          const result = await call(`/api/guild-settings/${guild}`, {
            headers: {
              cookie: managerCookie
            }
          });
          assert.equal(result.status, 200);
          await result.arrayBuffer();
          assert.equal(apiRequests, 2);
          apiMode = "offline";
          putCalls = 0;
          const response = await call(`/api/guild-settings/${guild}`, {
            method: "PUT",
            headers: {
              cookie: managerCookie,
              origin: "http://localhost:5173",
              "content-type": "application/json"
            },
            body: "{}"
          });
          assert.equal(response.status, 503);
          assert.equal(putCalls, 1);
          assert.match((await response.json()).error, /may already have reached/);
          apiMode = "normal";
        });
        await t.test("Plan Maker remains private and cross-server / CSRF access remains denied", async () => {
          const ownerCookie = await login(owner),
            visitorCookie = await login(visitor);
          assert.equal((await call("/api/owner/catalog", {
            headers: {
              cookie: managerCookie
            }
          })).status, 403);
          const privatePage = await call("/api/owner/catalog", {
            headers: {
              cookie: ownerCookie
            }
          });
          assert.equal(privatePage.status, 200);
          await privatePage.arrayBuffer();
          assert.equal((await call(`/api/guild-settings/${guild}`, {
            headers: {
              cookie: visitorCookie
            }
          })).status, 403);
          assert.equal((await call("/api/guild-settings/999999999999999999", {
            headers: {
              cookie: managerCookie
            }
          })).status, 403);
          const before = putCalls;
          assert.equal((await call(`/api/guild-settings/${guild}`, {
            method: "PUT",
            headers: {
              cookie: managerCookie,
              origin: "http://evil.test"
            },
            body: "{}"
          })).status, 403);
          assert.equal(putCalls, before);
          assert.equal((await call("/api/auth/session", {
            headers: {
              cookie: managerCookie + ".extra"
            }
          })).status, 200);
          assert.equal((await (await call("/api/auth/session", {
            headers: {
              cookie: managerCookie + ".extra"
            }
          })).json()).authenticated, false);
        });
        await t.test("Day5 email routes require login, reject CSRF and keep owner reports private", async () => {
          assert.equal((await call('/api/email/account')).status, 401);
          const headers = {
            cookie: managerCookie,
            origin: canonicalOrigin,
            'content-type': 'application/json'
          };
          const account = await call('/api/email/account', {
            headers
          });
          assert.equal(account.status, 200);
          assert.equal((await account.json()).configured, false);
          assert.equal((await call('/api/email/preferences', {
            method: 'POST',
            headers: {
              ...headers,
              origin: 'https://evil.test'
            },
            body: '{"updates":true}'
          })).status, 403);
          assert.equal((await call('/api/email/preferences', {
            method: 'POST',
            headers,
            body: 'broken'
          })).status, 400);
          assert.equal((await call('/api/email/preferences', {
            method: 'POST',
            headers,
            body: 'x'.repeat(8100)
          })).status, 413);
          assert.equal((await call('/api/email/not-a-route', {
            headers
          })).status, 404);
          assert.equal((await call('/api/owner/email', {
            headers
          })).status, 403);
          const ownerCookie = await login(owner);
          const inbox = await call('/api/owner/email', {
            headers: {
              cookie: ownerCookie
            }
          });
          assert.equal(inbox.status, 200);
          assert.deepEqual((await inbox.json()).reports, []);
        });
        await t.test("Day4 public catalog hides promos and drafts; owner changes sync without reseeding", {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"}, async () => {
          const ownerCookie = await login(owner);
          let catalog = await (await call('/api/owner/catalog', {
            headers: {
              cookie: ownerCookie
            }
          })).json();
          catalog.website = {
            ...catalog.website,
            headline: 'A home for our community',
            terms: 'PRIVATE LEGAL DRAFT',
            legalPublished: false
          };
          catalog.promos = [{
            id: 'private-promo',
            code: 'PRIVATE20',
            description: 'not public',
            discountPercent: 20,
            active: true,
            startsAt: null,
            endsAt: null,
            maxRedemptions: 5,
            applicableTierIds: ['pro']
          }];
          catalog.tiers.find(t => t.id === 'pro').prices[0].amountPaise = 1000;
          const saved = await call('/api/owner/catalog', {
            method: 'PUT',
            headers: {
              cookie: ownerCookie,
              origin: canonicalOrigin,
              'content-type': 'application/json'
            },
            body: JSON.stringify(catalog)
          });
          assert.equal(saved.status, 200, await saved.text());
          const pub = await (await call('/api/public/catalog')).json();
          assert.equal(pub.website.headline, 'A home for our community');
          assert.equal(pub.tiers.find(t => t.id === 'pro').prices[0].amountPaise, 1000);
          assert.ok(!JSON.stringify(pub).includes('PRIVATE'));
          assert.equal(pub.promos, undefined);
          const serverCatalog = await (await call(`/api/guild-catalog/${guild}`, {
            headers: {
              cookie: managerCookie
            }
          })).json();
          assert.deepEqual(serverCatalog.promos, []);
          assert.equal(serverCatalog.website, undefined);
          const unauthorized = await call('/api/owner/catalog', {
            method: 'PUT',
            headers: {
              cookie: managerCookie,
              origin: canonicalOrigin,
              'content-type': 'application/json'
            },
            body: JSON.stringify(catalog)
          });
          assert.equal(unauthorized.status, 403);
        });
        await t.test("Day4 server directory and install flow are private to the signed-in manager", async () => {
          assert.equal((await call('/api/servers')).status, 401);
          const directory = await (await call('/api/servers', {
            headers: {
              cookie: managerCookie
            }
          })).json();
          assert.equal(directory.servers.length, 1);
          assert.equal(directory.servers[0].id, guild);
          assert.equal(directory.servers[0].installed, true);
          assert.equal(directory.servers[0].members, 12500);
          const visitorCookie = await login(visitor);
          assert.deepEqual((await (await call('/api/servers', {
            headers: {
              cookie: visitorCookie
            }
          })).json()).servers, []);
          assert.equal((await call('/api/invite/999999999999999999', {
            headers: {
              cookie: managerCookie
            }
          })).status, 403);
          const invitation = await call(`/api/invite/${guild}`, {
            headers: {
              cookie: managerCookie
            }
          });
          assert.equal(invitation.status, 307);
          const invite = new URL(invitation.headers.get('location'));
          assert.equal(invite.hostname, 'discord.com');
          assert.equal(invite.searchParams.get('guild_id'), guild);
          assert.equal(BigInt(invite.searchParams.get('permissions')) & 8n, 0n);
          const ownerCookie = await login(owner),
            resources = await call(`/api/guild-resources/${guild}`, {
              headers: {
                cookie: ownerCookie
              }
            });
          assert.equal(resources.status, 200, await resources.clone().text());
          assert.deepEqual((await resources.json()).channels, [{
            id: '777777777777777777',
            name: 'updates'
          }]);
        });
        await t.test("Day17 overview stays guild-scoped and operations are owner-only", async()=>{
          assert.equal((await call(`/api/guild-overview/${guild}`)).status,401);
          const visitorCookie=await login(visitor);
          assert.equal((await call(`/api/guild-overview/${guild}`,{headers:{cookie:visitorCookie}})).status,403);
          assert.equal((await call('/api/guild-overview/999999999999999999',{headers:{cookie:managerCookie}})).status,403);
          const r=await call(`/api/guild-overview/${guild}`,{headers:{cookie:managerCookie}});
          assert.equal(r.status,200,await r.clone().text());const snapshot=await r.json();
          assert.equal(snapshot.health.bot.state,'unknown');assert.equal(snapshot.services,undefined);
          assert.equal((await call('/api/owner/operations',{headers:{cookie:managerCookie}})).status,403);
          const ownerCookie=await login(owner);
          assert.equal((await call('/api/owner/operations',{headers:{cookie:ownerCookie}})).status,200);
          for(const url of ['/features','/docs'])assert.equal((await call(url)).status,200);
        });
        await t.test("Day16 public checkout demo accepts guests and member preview without owner privileges", async () => {
          const saved = await (await call(`/api/guild-settings/${guild}`, {headers:{cookie:managerCookie}})).json();
          const ownerCookie = await login(owner);
          const cookies = ['', managerCookie];
          for (const mode of ['member','guest']) {
            const r = await call('/api/auth/preview', {method:'POST',headers:{cookie:ownerCookie,origin:canonicalOrigin,'content-type':'application/json'},body:JSON.stringify({mode})});
            assert.equal(r.status,200);
            const preview = r.headers.get('set-cookie').split(';')[0];
            cookies.push(`${ownerCookie}; ${preview}`);
          }
          for (const cookie of cookies) {
            const page = await call('/checkout-demo', {headers:{cookie}});
            assert.equal(page.status,200);
            const pub = await call('/api/public/catalog', {headers:{cookie}});
            assert.equal(pub.status,200);
            assert.equal(Object.hasOwn(await pub.json(),'promos'),false);
            const privateTest = await call('/api/owner/checkout-sandbox', {method:'POST',headers:{cookie,origin:canonicalOrigin,'content-type':'application/json'},body:JSON.stringify({action:'create'})});
            assert.equal(privateTest.status,403);
          }
          const after = await (await call(`/api/guild-settings/${guild}`, {headers:{cookie:managerCookie}})).json();
          assert.deepEqual(after,saved);
        });
        await t.test("Day4 premium template denial is not an API-key failure; owner test tier unlocks server-side editing", {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"}, async () => {
          const ownerCookie = await login(owner),
            headers = {
              cookie: ownerCookie,
              origin: canonicalOrigin,
              'content-type': 'application/json'
            };
          await call('/api/owner/test-tier', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              tierId: 'free'
            })
          });
          const settings = await (await call(`/api/guild-settings/${guild}`, {
            headers
          })).json();
          const message = {
            enabled: true,
            content: '',
            title: 'Hello {{username}} ' + runtime,
            description: '{{result}}',
            color: '#8761ee',
            author: 'Prix',
            authorIcon: '',
            footer: 'Our server',
            footerIcon: '',
            thumbnail: '',
            image: 'https://example.com/banner.png',
            url: '',
            timestamp: false,
            fields: [],
            buttons: [{
              label: 'Help',
              emoji: '',
              style: 1,
              action: 'help',
              url: ''
            }]
          };
          const denied = await call(`/api/guild-settings/${guild}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              ...settings,
              commands: {
                ...settings.commands,
                'utility.ping': {
                  message
                }
              }
            })
          });
          assert.equal(denied.status, 403);
          assert.equal((await denied.json()).code, 'CUSTOMIZATION_UNAVAILABLE');
          assert.equal((await call('/api/owner/test-tier', {
            method: 'POST',
            headers: {
              ...headers,
              cookie: managerCookie
            },
            body: JSON.stringify({
              tierId: 'pro'
            })
          })).status, 403);
          assert.equal((await call('/api/owner/test-tier', {
            method: 'POST',
            headers: {
              ...headers,
              origin: 'http://evil.test'
            },
            body: JSON.stringify({
              tierId: 'pro'
            })
          })).status, 403);
          const grant = await call('/api/owner/test-tier', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              tierId: 'pro',
              guildId: '999999999999999999'
            })
          });
          assert.equal(grant.status, 200, await grant.clone().text());
          assert.equal((await grant.json()).guildId, guild);
          const current = await (await call(`/api/guild-settings/${guild}`, {
            headers
          })).json();
          assert.equal(current.plan, 'PRO');
          assert.ok(Date.parse(current.planExpiresAt) > Date.now());
          const save = await call(`/api/guild-settings/${guild}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              ...current,
              commands: {
                ...current.commands,
                'utility.ping': {
                  message
                }
              },
              onboarding: {
                completed: true,
                completedAt: new Date().toISOString(),
                updateChannelId: '777777777777777777'
              },
              prefix: 'p!'
            })
          });
          assert.equal(save.status, 200, await save.clone().text());
          const stored = await repository.getOrCreate(guild);
          assert.equal(stored.commands['utility.ping'].message.title, 'Hello {{username}} ' + runtime);
          assert.equal(stored.onboarding.updateChannelId, '777777777777777777');
          assert.equal(stored.prefix, 'p!');
          const corrupt = await call(`/api/guild-settings/${guild}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              ...stored,
              commands: {
                'utility.ping': {
                  message: {
                    ...message,
                    image: 'javascript:bad'
                  }
                }
              }
            })
          });
          assert.equal(corrupt.status, 400);
          const tamper = await call(`/api/guild-settings/${guild}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              ...stored,
              plan: 'PRIME',
              planExpiresAt: '2099-01-01T00:00:00.000Z'
            })
          });
          assert.equal(tamper.status, 200);
          const preserved = await repository.getOrCreate(guild);
          assert.equal(preserved.plan, 'PRO');
          assert.equal(preserved.planExpiresAt, stored.planExpiresAt);
          await call('/api/owner/test-tier', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              tierId: 'free'
            })
          });
        });
        await t.test("Day4 no-money checkout stays owner-only and never grants an entitlement", {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"}, async () => {
          const ownerCookie = await login(owner),
            headers = {
              cookie: ownerCookie,
              origin: canonicalOrigin,
              'content-type': 'application/json'
            };
          const catalog = await commercialRepository.getOrCreate(),
            before = await repository.getOrCreate(guild);
          const body = JSON.stringify({
            tierId: 'pro',
            priceIndex: 0,
            catalogVersion: catalog.version,
            simulate: true,
            promoCode: 'PRIVATE20',
            requestId: crypto.randomUUID()
          });
          assert.equal((await call(`/api/billing-test/${guild}`, {
            method: 'POST',
            headers: {
              ...headers,
              cookie: managerCookie
            },
            body
          })).status, 403);
          const result = await call(`/api/billing-test/${guild}`, {
            method: 'POST',
            headers,
            body
          });
          assert.equal(result.status, 200, await result.clone().text());
          const receipt = await result.json();
          assert.equal(receipt.totalPaise, 800);
          assert.equal(receipt.chargedPaise, 0);
          assert.equal(receipt.grantsAccess, false);
          assert.equal((await repository.getOrCreate(guild)).plan, before.plan);
          const activity = await call(`/api/guild-activity/${guild}?kind=settings`, {
            headers
          });
          assert.equal(activity.status, 200);
          assert.ok((await activity.json()).events.length > 0);
          assert.equal((await call('/api/guild-activity/999999999999999999', {
            headers
          })).status, 403);
          const stats = await call(`/api/guild-stats/${guild}`, {
            headers
          });
          assert.equal(stats.status, 200);
          assert.equal((await stats.json()).commands24h, 0);
        });
        if (mf) {
          const instance = mf;
          mf = null;
          await instance.dispose();
        }
        if (viteServer) {
          await viteServer.close();
          viteServer = null;
          process.env.DISCORD_REDIRECT_URI = vars.DISCORD_REDIRECT_URI;
        }
      });
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (mf) await mf.dispose().catch(() => {});
    if (viteServer) await viteServer.close();
    await app.close();
    await db.close();
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];else process.env[k] = v;
    }
  }
});
