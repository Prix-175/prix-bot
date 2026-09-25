/* dashboard auth.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
test("built dashboard: owner login, private APIs, save proxy and CSRF protection", async () => {
  const keys = {
    ENABLE_LOCAL_OWNER_ACCESS: "true",
    OWNER_ACCESS_KEY: "test-owner-".repeat(4),
    OWNER_SESSION_SECRET: "test-session-".repeat(4),
    PRIX_API_URL: "http://prix-api.test",
    PRIX_DASHBOARD_API_KEY: "test-api-".repeat(5),
    TEST_GUILD_ID: "222222222222222222"
  };
  const previous = Object.fromEntries(Object.keys(keys).map(key => [key, process.env[key]]));
  Object.assign(process.env, keys);
  const fetchOriginal = globalThis.fetch;
  let writes = 0;
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith(keys.PRIX_API_URL)) {
      assert.equal(options.headers.authorization, `Bearer ${keys.PRIX_DASHBOARD_API_KEY}`);
      if (options.method === "PUT") {
        writes++;
        const data = JSON.parse(options.body);
        return Response.json({
          ...data,
          version: 2
        });
      }
      return Response.json({
        version: 1,
        prefix: "p!",
        commands: {}
      });
    }
    return fetchOriginal(url, options);
  };
  try {
    const {
      default: worker
    } = await import(new URL("../dashboard/dist/server/index.js", import.meta.url));
    const call = (path, options = {}) => worker.fetch(new Request("http://localhost" + path, options), {
      ASSETS: {
        fetch: async () => new Response("Not found", {
          status: 404
        })
      }
    }, {
      waitUntil() {},
      passThroughOnException() {}
    });
    assert.equal((await call("/api/owner/catalog")).status, 401);
    assert.equal((await call("/api/guild-settings/222222222222222222")).status, 401);
    assert.equal((await call("/api/owner/session", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://evil.test"
      },
      body: JSON.stringify({
        accessKey: keys.OWNER_ACCESS_KEY
      })
    })).status, 403);
    const login = await call("/api/owner/session", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost"
      },
      body: JSON.stringify({
        accessKey: keys.OWNER_ACCESS_KEY
      })
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie");
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
    const headers = {
      cookie: cookie.split(";")[0],
      origin: "http://localhost",
      "content-type": "application/json"
    };
    const state = await call("/api/owner/session", {
      headers
    });
    assert.equal((await state.json()).authenticated, true);
    assert.equal((await call("/api/owner/catalog", {
      headers
    })).status, 200);
    assert.equal((await call("/api/owner/commands", {
      headers
    })).status, 200);
    const payload = {
      guildId: keys.TEST_GUILD_ID,
      version: 1,
      prefix: "p!",
      commands: {
        "roles.create": {
          enabled: false
        }
      }
    };
    const saved = await call("/api/guild-settings/222222222222222222", {
      method: "PUT",
      headers,
      body: JSON.stringify(payload)
    });
    assert.equal(saved.status, 200);
    assert.equal((await saved.json()).commands["roles.create"].enabled, false);
    assert.equal(writes, 1);
    assert.equal((await call("/api/guild-settings/222222222222222222", {
      method: "PUT",
      headers: {
        ...headers,
        origin: "http://evil.test"
      },
      body: JSON.stringify(payload)
    })).status, 403);
    assert.equal(writes, 1);
    assert.equal((await call("/api/guild-settings/333333333333333333", {
      headers
    })).status, 401);
    assert.equal((await call("/api/owner/catalog", {
      headers: {
        cookie: headers.cookie + "tampered"
      }
    })).status, 401);
  } finally {
    globalThis.fetch = fetchOriginal;
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];else process.env[key] = value;
    }
  }
});
