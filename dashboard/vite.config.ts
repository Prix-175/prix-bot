/* vite.config: dashboard ka build/tool setup. */
import vinext from "vinext";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
const projectRoot = fileURLToPath(new URL("..", import.meta.url));
// Tool root se chale tab bhi routes dashboard/app me hi milenge.
const dashboardRoot = fileURLToPath(new URL(".", import.meta.url));
import hostingConfig from "./.openai/hosting.json";
import { sites } from "./build/sites-vite-plugin";
const SITE_CREATOR_PLACEHOLDER_DATABASE_ID = "00000000-0000-4000-8000-000000000000";
const {
  d1,
  r2
} = hostingConfig;

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_date: "2026-05-15",
  compatibility_flags: ["nodejs_compat"],
  d1_databases: d1 ? [{
    binding: d1,
    database_name: "site-creator-d1",
    database_id: SITE_CREATOR_PLACEHOLDER_DATABASE_ID
  }] : [],
  r2_buckets: r2 ? [{
    binding: r2,
    bucket_name: "site-creator-r2"
  }] : []
};
export default defineConfig(async ({
  command
}) => {
  // This downloadable project runs next to a local Docker API. Use Vinext's
  // Node dev runtime on Windows/Linux/macOS, as the Discord bot already does.
  // Cloudflare remains the default build target. Render explicitly selects Node.
  if ((command === "serve" || process.env.PRIX_BUILD_TARGET === "node") && !d1 && !r2) return {
    root: dashboardRoot,
    envDir: projectRoot,
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
      allowedHosts: ["localhost", "terminal.local"],
      headers: {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
      }
    },
    plugins: [vinext({ appDir: dashboardRoot }), sites()]
  };
  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const {
    cloudflare
  } = await import("@cloudflare/vite-plugin");
  return {
    root: dashboardRoot,
    envDir: projectRoot,
    server: {
      host: "0.0.0.0",
      allowedHosts: ["terminal.local"],
      ...(isCodexSeatbeltSandbox ? {
        watch: {
          useFsEvents: false,
          usePolling: true
        }
      } : {})
    },
    plugins: [vinext({ appDir: dashboardRoot }), sites(), cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"]
      },
      inspectorPort: false,
      config: localBindingConfig
    })]
  };
});
