/* connection errors: dashboard ke server-side checks aur helpers. */
// Only these deliberately public messages leave the dashboard server. Never log
// OAuth tokens, API credentials, callback query strings or upstream response text.
export class ConnectionError extends Error {
  constructor(public code: string, message: string, public status = 503, public retryAfter?: number) {
    super(message);
    this.name = "ConnectionError";
  }
}
export function discordTransportError(error: unknown) {
  const value = error as {
    name?: string;
    code?: string;
    cause?: {
      code?: string;
    };
  };
  const code = value?.cause?.code ?? value?.code;
  if (["ENOTFOUND", "EAI_AGAIN"].includes(code ?? "")) return new ConnectionError("DISCORD_DNS_FAILED", "The dashboard could not resolve Discord's address. Check the server's internet or DNS connection.", 503, 3);
  if (["CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "ERR_TLS_CERT_ALTNAME_INVALID"].includes(code ?? "")) return new ConnectionError("DISCORD_TLS_FAILED", "The secure connection to Discord failed. Check the computer's clock and trusted certificates.");
  if (["TimeoutError", "AbortError"].includes(value?.name ?? "") || ["ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT"].includes(code ?? "")) return new ConnectionError("DISCORD_TIMEOUT", "Discord took too long to respond. Retry shortly.", 503, 3);
  return new ConnectionError("DISCORD_UNREACHABLE", "The dashboard could not complete its connection to Discord. Retry shortly.", 503, 3);
}
export function retrySeconds(value: string | null, fallback = 5) {
  const seconds = Number(value);
  return value && Number.isFinite(seconds) && seconds >= 0 ? Math.max(1, Math.min(3600, Math.ceil(seconds))) : fallback;
}
export function connectionFailure(error: unknown, requestId: string) {
  const known = error instanceof ConnectionError;
  const code = known ? error.code : "DASHBOARD_REQUEST_FAILED";
  const status = known ? error.status : 503;
  // Do not print error.message/cause: HTTP libraries may include credentials.
  console.warn(JSON.stringify({
    event: "dashboard_request_failed",
    code,
    status,
    requestId
  }));
  return {
    status,
    headers: {
      "cache-control": "no-store",
      ...(known && error.retryAfter ? {
        "retry-after": String(error.retryAfter)
      } : {})
    },
    body: {
      error: known ? error.message : "The request could not be completed. Retry shortly.",
      code,
      requestId,
      ...(known && error.retryAfter ? {
        retryAfter: error.retryAfter
      } : {})
    }
  };
}
