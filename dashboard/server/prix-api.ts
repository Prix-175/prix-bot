/* Private Prix backend se request karta hai. API key browser ko nahi bhejta. */
import { ConnectionError, retrySeconds } from "./connection-errors";
export function apiConnection() {
  const key = process.env.PRIX_DASHBOARD_API_KEY;
  let url: URL;
  try {
    url = new URL(process.env.PRIX_API_URL ?? "");
  } catch {
    throw new ConnectionError("API_CONFIGURATION", "Prix API connection is not configured. Ask the Prix owner to check PRIX_API_URL.");
  }
  if (!key || key.length < 32 || key.startsWith("replace-with-") || !["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new ConnectionError("API_CONFIGURATION", "Prix API connection is not configured correctly. Ask the Prix owner to check its URL and service key.");
  }
  // Docker publishes its API on IPv4 loopback. Avoid Windows resolving localhost
  // to ::1 when the container has no IPv6 port mapping.
  if (url.hostname === "localhost" || url.hostname === "[::1]") url.hostname = "127.0.0.1";
  return {
    base: url.origin,
    key
  };
}
export async function prixApiRequest(path: string, options: {
  method?: "GET" | "PUT" | "POST";
  body?: unknown;
  actorId?: string;
  requestId?: string;
} = {}) {
  const {
    base,
    key
  } = apiConnection();
  const method = options.method ?? "GET";
  const requestId = options.requestId ?? crypto.randomUUID();
  const attempts = method === "GET" ? 2 : 1;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
          "x-prix-request-id": requestId,
          "x-prix-actor-id": options.actorId ?? "dashboard-service"
        },
        body: method === "GET" ? undefined : JSON.stringify(options.body),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8000)
      });
      // Consume JSON here, inside the request/error boundary, instead of forwarding
      // a live upstream stream whose failure used to escape our catch handler.
      const data = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403 && (data as {
        code?: string;
      })?.code === "UNAUTHORIZED") throw new ConnectionError("API_CREDENTIALS", "The dashboard service key was rejected by Prix API. The Prix owner needs to sync the API keys and restart Prix.");
      if (response.status === 429) throw new ConnectionError("API_RATE_LIMITED", "Prix API is busy. Wait a few seconds and retry.", 429, retrySeconds(response.headers.get("retry-after")));
      if (response.status >= 500) throw new ConnectionError("API_NOT_READY", method === "GET" ? "Prix API or its database is not ready. Retry shortly." : "The save could not be confirmed. Reload settings before trying the save again.", 503, 2);
      if (!data || typeof data !== "object") throw new ConnectionError("API_INVALID_RESPONSE", "Prix API returned an unexpected response. Ask the Prix owner to check the API address.");
      return {
        status: response.status,
        data
      };
    } catch (error) {
      const failure = error instanceof ConnectionError ? error : new ConnectionError("API_UNREACHABLE", method === "GET" ? "The dashboard cannot reach Prix API. Ask the Prix owner to check that the API is running." : "The connection was lost during saving. Reload settings before retrying; the save may already have reached Prix.", 503, 2);
      if (attempt + 1 >= attempts || !["API_NOT_READY", "API_UNREACHABLE"].includes(failure.code)) throw failure;
      await new Promise(resolve => setTimeout(resolve, 250));
    }
  }
  throw new ConnectionError("API_UNREACHABLE", "Prix API could not be reached.");
}
