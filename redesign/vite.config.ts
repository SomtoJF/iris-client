import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { irisLab } from "./mock/mock-api.ts";

/**
 * The fake API. The redesign needs endpoints iris-api doesn't have yet (matches, autopilot,
 * answer bank, inbox sync, interviews), so the dev server answers /__mock itself from
 * mock/fixtures.ts. Set VITE_API_URL to point at a real API instead.
 */
function api(): Plugin {
  const mock = irisLab({ marketingUrl: "" });
  return { name: "iris-redesign-mock-api", configureServer: (server) => mock.configureServer(server) };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), api()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  server: { port: 5275, strictPort: true },
});
