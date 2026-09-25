/* Settings change ka message Redis par publish karta hai. */
import { createClient } from "redis";
const disabledPublisher = {
  connected: false,
  async publish() {},
  async publishCatalog() {},
  async close() {}
};
export async function createSettingsPublisher(redisUrl, logger = console) {
  if (!redisUrl) return disabledPublisher;
  let errorReported = false;
  const client = createClient({
    url: redisUrl,
    socket: {
      connectTimeout: 1_500,
      reconnectStrategy: retries => retries >= 1 ? false : 250
    }
  });
  client.on("ready", () => {
    errorReported = false;
  });
  client.on("error", error => {
    if (errorReported) return;
    errorReported = true;
    logger.warn({
      err: error
    }, "Redis unavailable; settings will refresh through database cache TTL");
  });
  try {
    await client.connect();
  } catch {
    if (client.isOpen) client.destroy();
    return disabledPublisher;
  }
  return {
    get connected() {
      return client.isReady;
    },
    async publish(guildId, version) {
      if (!client.isReady) return;
      await client.publish("prix:guild-settings:updated", JSON.stringify({
        guildId,
        version,
        at: new Date().toISOString()
      }));
    },
    async publishCatalog(version) {
      if (client.isReady) await client.publish("prix:commercial-catalog:updated", JSON.stringify({
        version,
        at: new Date().toISOString()
      }));
    },
    async close() {
      if (client.isOpen) await client.quit();
    }
  };
}
