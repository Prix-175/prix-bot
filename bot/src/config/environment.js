/* Root .env padhta hai aur required bot values check karta hai. */
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";
dotenv.config({
  path: resolve(import.meta.dirname, "../../../.env")
});
const optionalSnowflake = z.preprocess(value => typeof value === "string" && value.trim() === "" ? undefined : value, z.string().regex(/^\d{17,20}$/).optional());
const optionalUrl = z.preprocess(value => typeof value === "string" && value.trim() === "" ? undefined : value, z.string().url().optional());
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  BOT_TOKEN: z.string().min(20),
  CLIENT_ID: z.string().regex(/^\d{17,20}$/),
  TEST_GUILD_ID: optionalSnowflake,
  DATABASE_URL: z.string().min(1),
  REDIS_URL: optionalUrl,
  ENABLE_PREFIX_COMMANDS: z.enum(["true", "false"]).default("true").transform(value => value === "true"),
  ENABLE_MEMBER_EVENTS: z.enum(["true", "false"]).default("false").transform(value => value === "true"),
  ENABLE_MESSAGE_FEATURES: z.enum(["true", "false"]).default("true").transform(value => value === "true"),
  COMMAND_CONCURRENCY: z.coerce.number().int().min(1).max(128).default(32),
  COMMAND_QUEUE_LIMIT: z.coerce.number().int().min(1).max(1000).default(200),
  COMMAND_QUEUE_WAIT_MS: z.coerce.number().int().min(500).max(30000).default(5000),
  HEALTH_PORT: z.coerce.number().int().min(1).max(65535).default(4100),
  SETTINGS_CACHE_TTL_MS: z.coerce.number().int().min(5_000).max(600_000).default(60_000)
});
export function loadConfig(source = process.env) {
  const result = schema.safeParse(source);
  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join(".")).join(", ");
    throw new Error(`Invalid bot environment: ${fields}`);
  }
  return result.data;
}
