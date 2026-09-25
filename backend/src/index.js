import {FREE_ACCESS_MODE} from '../../shared/src/access-mode.js';
/* API ko database aur Redis se jodkar start karta hai. */
import { cleanupSandboxReceipts } from "./services/billing/checkout-sandbox.js";
import { deliverMailBatch } from "./services/email.js";
import { loadConfig } from "./config/environment.js";
import { createDatabase } from "./database/connection.js";
import { createSettingsPublisher } from "./services/redis-publisher.js";
import { createSettingsRepository } from "./repositories/settings.js";
import { createCommercialRepository } from "./repositories/commercial.js";
import { buildServer } from "./server.js";
const config = loadConfig();
const database = createDatabase(config.DATABASE_URL);
const publisher = await createSettingsPublisher(config.REDIS_URL);
const repository = createSettingsRepository(database.pool);
const commercialRepository = createCommercialRepository(database.pool);
const app = await buildServer({
  config,
  database,
  repository,
  commercialRepository,
  publisher
});
let stopping = false;
let mailing = false;
const mailTimer = setInterval(async () => {
  if (config.RUN_BACKGROUND_JOBS === "false" || mailing || stopping) return;
  mailing = true;
  try {
    await deliverMailBatch(database.pool, config);
  } catch {
    app.log.warn("Mail queue temporarily unavailable");
  } finally {
    mailing = false;
  }
}, 15000).unref();
// Synthetic test receipts are removed after 30 days while the service is running.
let cleaningSandbox = false;
const sandboxTimer = setInterval(async () => {
  if (config.RUN_BACKGROUND_JOBS === "false" || stopping || cleaningSandbox) return;
  cleaningSandbox = true;
  try { if(!FREE_ACCESS_MODE) await cleanupSandboxReceipts(database.pool); }
  catch { app.log.warn("Local checkout test cleanup temporarily unavailable"); }
  finally { cleaningSandbox = false; }
}, 3600000).unref();
app.addHook("onClose", async () => {
  clearInterval(sandboxTimer);
  clearInterval(mailTimer);
});
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  app.log.info({
    signal
  }, "Graceful shutdown started");
  const forcedExit = setTimeout(() => process.exit(1), 10_000).unref();
  await Promise.allSettled([app.close(), publisher.close(), database.close()]);
  clearTimeout(forcedExit);
  process.exit(0);
}
process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
await app.listen({
  host: config.API_HOST,
  port: config.API_PORT
});
