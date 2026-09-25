/* generate secrets: project chalane ya check karne ka helper script. */
import { randomBytes } from "node:crypto";
const apiKey = randomBytes(32).toString("base64url");
console.log(`DASHBOARD_API_KEY=${apiKey}`);
console.log(`PRIX_DASHBOARD_API_KEY=${apiKey}`);
console.log(`OWNER_ACCESS_KEY=${randomBytes(24).toString("base64url")}`);
console.log(`OWNER_SESSION_SECRET=${randomBytes(48).toString("base64url")}`);
