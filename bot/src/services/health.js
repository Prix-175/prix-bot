/* Bot aur database ka health endpoint deta hai. */
import { createServer } from "node:http";
export function startHealthServer({
  port,
  host = process.env.HEALTH_HOST || "0.0.0.0",
  client,
  pool
}) {
  const server = createServer(async (_request, response) => {
    try {
      await pool.query("SELECT 1");
      const ready = client.isReady();
      response.writeHead(ready ? 200 : 503, {
        "content-type": "application/json"
      });
      response.end(JSON.stringify({
        status: ready ? "ok" : "starting",
        discord: ready,
        database: true,
        uptimeSeconds: Math.round(process.uptime())
      }));
    } catch {
      response.writeHead(503, {
        "content-type": "application/json"
      });
      response.end(JSON.stringify({
        status: "degraded",
        discord: client.isReady(),
        database: false
      }));
    }
  });
  server.listen(port, host);
  return {
    close: () => new Promise(resolve => server.close(resolve))
  };
}
