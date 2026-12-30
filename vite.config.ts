import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { distributionLicenses } from "./scripts/distribution-licenses";
import { securityPolicy } from "./scripts/security-policy";

export default defineConfig({
  plugins: [securityPolicy(), react(), distributionLicenses()],
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
  worker: { format: "es" },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
