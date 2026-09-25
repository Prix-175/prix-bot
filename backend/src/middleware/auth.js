/* Private dashboard API key ko check karta hai. */
import { timingSafeEqual } from "node:crypto";
function equalSecret(candidate, expected) {
  const left = Buffer.from(candidate);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function createDashboardAuth(apiKey) {
  return async function dashboardAuth(request, reply) {
    const authorization = request.headers.authorization ?? "";
    const candidate = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!candidate || !equalSecret(candidate, apiKey)) {
      return reply.code(401).send({
        error: "Unauthorized.",
        code: "UNAUTHORIZED",
        requestId: request.id
      });
    }
    const actor = request.headers["x-prix-actor-id"];
    request.actor = {
      id: typeof actor === "string" && /^\d{17,20}$/.test(actor) ? actor : "dashboard-service",
      type: "SERVICE"
    };
  };
}
