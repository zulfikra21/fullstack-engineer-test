import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const apiPort = process.env.PORT ?? "3000";

export default defineConfig({
  root: "web",
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/handover": {
        target: `http://localhost:${apiPort}`,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "../web-dist",
    emptyOutDir: true,
  },
  test: {
    environment: "jsdom",
    include: ["./src/**/*.test.{ts,tsx}", "./integration/**/*.test.{ts,tsx}"],
  },
});
