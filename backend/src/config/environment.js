/* Root .env padhta hai aur API ke required values check karta hai. */
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";
dotenv.config({
  path: resolve(import.meta.dirname, "../../../.env")
});
const optionalUrl = z.preprocess(value => typeof value === "string" && value.trim() === "" ? undefined : value, z.string().url().optional());
const schema = z.object({
  METRICS_RETENTION_DAYS: z.coerce.number().int().min(0).max(3650).default(0),
  RUN_BACKGROUND_JOBS: z.enum(["true", "false"]).default("true"),
  ENABLE_CHECKOUT_SANDBOX: z.enum(["true", "false"]).default("false"),
  CHECKOUT_SANDBOX_KEY: z.string().optional(),
  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.string().optional(),
  BREVO_SENDER_NAME: z.string().optional(),
  SUPPORT_EMAIL: z.string().optional(),
  PUBLIC_WEBSITE_URL: z.string().optional(),
  OWNER_USER_ID: z.string().optional(),
  TEST_GUILD_ID: z.string().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_HOST: z.string().default("0.0.0.0"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3100),
  // Keep false when the API is bound directly. Set true only behind a trusted
  // reverse proxy that overwrites forwarding headers.
  TRUST_PROXY: z.preprocess(value => value === true || value === "true" || value === "1", z.boolean()).default(false),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: optionalUrl,
  DASHBOARD_API_KEY: z.string().min(32),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info")
});
export function loadConfig(source = process.env) {
  const result = schema.safeParse({ ...source, API_PORT: source.API_PORT || source.PORT || undefined });
  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join(".")).join(", ");
    throw new Error(`Invalid API environment: ${fields}`);
  }
  return result.data;
}
