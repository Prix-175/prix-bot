/* discord auth.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
test("Discord OAuth: CSRF state, encrypted session, guild authorization and owner isolation", async () => {
  const guild = "222222222222222222",
    owner = "333333333333333333",
    manager = "444444444444444444",
    visitor = "555555555555555555",
    mod = "666666666666666666",
    delegated = "777777777777777777";
  const vars = {
    CLIENT_ID: "888888888888888888",
    DISCORD_CLIENT_SECRET: "test-secret",
    OWNER_SESSION_SECRET: "s".repeat(48),
    DISCORD_REDIRECT_URI: "http://localhost/api/auth/callback",
    OWNER_USER_ID: owner,
    PRIX_API_URL: "http://prix.test",
    PRIX_DASHBOARD_API_KEY: "k".repeat(48),
    ENABLE_LOCAL_OWNER_ACCESS: "false"
  };
  const old = {
      ...process.env
    },
    originalFetch = globalThis.fetch;
  Object.assign(process.env, vars);
  let writes = 0;
  globalThis.fetch = async (url, options = {}) => {
    url = String(url);
    if (url === "https://discord.com/api/oauth2/token") return Response.json({
      access_token: options.body.get("code"),
      expires_in: 3600
    });
    const token = String(options.headers?.authorization ?? "").replace("Bearer ", "");
    if (url === "https://discord.com/api/v10/users/@me") return Response.json({
      id: token,
      username: "Test user"
    });
    if (url.startsWith("https://discord.com/api/v10/users/@me/guilds?")) return Response.json([{
      id: guild,
      name: "Community",
      owner: token === owner,
      permissions: token === manager ? "32" : "0"
    }]);
    if (url.endsWith("/member")) return Response.json({
      roles: token === mod ? [delegated] : []
    });
    if (url.startsWith(vars.PRIX_API_URL)) {
      if (options.method === "PUT") {
        writes++;
        return Response.json(JSON.parse(options.body));
      }
      return Response.json({
        guildId: guild,
        version: 1,
        dashboard: {
          managerRoleIds: [delegated]
        },
        commands: {}
      });
    }
    throw new Error("Unexpected network request: " + url);
  };
  try {
    const {
      default: worker
    } = await import("../dashboard/dist/server/index.js");
    const call = (path, options = {}) => worker.fetch(new Request("http://localhost" + path, options), {
      ASSETS: {
        fetch: async () => new Response("", {
          status: 404
        })
      }
    }, {
      waitUntil() {},
      passThroughOnException() {}
    });
    async function login(id) {
      const start = await call("/api/auth/login");
      assert.equal(start.status, 307);
      const state = new URL(start.headers.get("location")).searchParams.get("state");
      const cookie = start.headers.get("set-cookie").split(";")[0];
      const callback = await call("/api/auth/callback?code=" + id + "&state=" + state, {
        headers: {
          cookie
        }
      });
      const cookies = callback.headers.getSetCookie();
      const session = cookies.find(c => c.startsWith("prix_discord_session="));
      assert.ok(session);
      assert.match(session, /HttpOnly/);
      assert.ok(!session.includes(id));
      return session.split(";")[0];
    }
    const start = await call("/api/auth/login"),
      state = new URL(start.headers.get("location")).searchParams.get("state");
    const bad = await call("/api/auth/callback?code=" + owner + "&state=" + state);
    assert.match(bad.headers.get("location"), /login=failed/);
    const ownerCookie = await login(owner),
      managerCookie = await login(manager),
      visitorCookie = await login(visitor),
      modCookie = await login(mod);
    assert.equal((await call("/api/owner/catalog", {
      headers: {
        cookie: ownerCookie
      }
    })).status, 200);
    assert.equal((await call("/api/owner/catalog", {
      headers: {
        cookie: managerCookie
      }
    })).status, 403);
    assert.equal((await call("/api/owner/commands", {
      headers: {
        cookie: modCookie
      }
    })).status, 403);
    assert.equal((await call("/api/guild-settings/" + guild, {
      headers: {
        cookie: visitorCookie
      }
    })).status, 403);
    assert.equal((await call("/api/guild-settings/" + guild, {
      headers: {
        cookie: modCookie
      }
    })).status, 200);
    assert.equal((await call("/api/guild-settings/999999999999999999", {
      headers: {
        cookie: managerCookie
      }
    })).status, 403);
    const settings = await call("/api/guild-settings/" + guild, {
      method: "PUT",
      headers: {
        cookie: managerCookie,
        origin: "http://localhost",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        guildId: guild,
        prefix: "p!"
      })
    });
    assert.equal(settings.status, 200);
    assert.equal(writes, 1);
    const csrf = await call("/api/guild-settings/" + guild, {
      method: "PUT",
      headers: {
        cookie: managerCookie,
        origin: "http://evil.test",
        "content-type": "application/json"
      },
      body: "{}"
    });
    assert.equal(csrf.status, 403);
    assert.equal(writes, 1);
    const session = await call("/api/auth/session", {
      headers: {
        cookie: managerCookie
      }
    });
    const body = await session.json();
    assert.equal(body.isOwner, false);
    assert.equal(body.token, undefined);
    assert.equal(body.user.id, manager);
    assert.equal((await call("/api/owner/catalog", {
      headers: {
        cookie: ownerCookie + "corrupted"
      }
    })).status, 401);
  } finally {
    globalThis.fetch = originalFetch;
    for (const k of Object.keys(vars)) {
      if (old[k] === undefined) delete process.env[k];else process.env[k] = old[k];
    }
  }
});
