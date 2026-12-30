// @vitest-environment node
import { expect, it } from "vitest";
import { resolveConfig } from "vite";
import { readFileSync } from "node:fs";
import {
  CONTENT_SECURITY_POLICY,
  isLoopbackHost,
} from "../../scripts/security-policy";

it("allows only loopback development and preview hosts", () => {
  for (const host of ["127.0.0.1", "localhost", "::1"])
    expect(isLoopbackHost(host)).toBe(true);
  for (const host of [
    true,
    false,
    undefined,
    "0.0.0.0",
    "::",
    "192.168.1.1",
    "example.com",
  ])
    expect(isLoopbackHost(host)).toBe(false);
});

it("rejects non-loopback CLI overrides before a listener can start", async () => {
  await expect(
    resolveConfig(
      { configFile: "vite.config.ts", server: { host: "0.0.0.0" } },
      "serve",
    ),
  ).rejects.toThrow("loopback only");
  await expect(
    resolveConfig(
      { configFile: "vite.config.ts", preview: { host: true } },
      "serve",
    ),
  ).rejects.toThrow("loopback only");
});

it("uses the TypeScript security config rather than any stale generated JavaScript", () => {
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  for (const script of [
    "dev",
    "preview:pages",
    "build",
    "test",
    "test:watch",
  ]) {
    expect(scripts[script]).toContain("--config vite.config.ts");
  }
  expect(scripts.test).toContain("node scripts/run-vitest.mjs");
  expect(scripts["test:watch"]).toContain("node scripts/run-vitest.mjs");
});

it("blocks external scripts, plugins and framing content without allowing JavaScript eval", () => {
  expect(CONTENT_SECURITY_POLICY).toContain("default-src 'none'");
  expect(CONTENT_SECURITY_POLICY).toContain(
    "script-src 'self' 'wasm-unsafe-eval'",
  );
  expect(CONTENT_SECURITY_POLICY).not.toContain("'unsafe-eval'");
  expect(CONTENT_SECURITY_POLICY).toContain("worker-src 'self'");
  expect(CONTENT_SECURITY_POLICY).toContain("base-uri 'none'");
  expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
});
