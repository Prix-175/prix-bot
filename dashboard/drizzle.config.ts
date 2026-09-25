/* drizzle.config: dashboard ka build/tool setup. */
import { defineConfig } from "drizzle-kit";
export default defineConfig({
  out: "../drizzle",
  schema: "./db/schema.ts",
  dialect: "sqlite"
});
