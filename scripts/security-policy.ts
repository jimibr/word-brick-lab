import type { Plugin } from "vite";

export const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

export function isLoopbackHost(host: string | boolean | undefined) {
  return host === "127.0.0.1" || host === "localhost" || host === "::1";
}

// HTML meta CSP is suitable for the static Pages build, not the HMR server.
// frame-ancestors requires an HTTP header from the hosting provider.
export function securityPolicy(): Plugin {
  return {
    name: "wordbricklab-security",
    configResolved(config) {
      if (
        !isLoopbackHost(config.server.host) ||
        !isLoopbackHost(config.preview.host)
      ) {
        throw new Error(
          "WordBrickLab development and preview servers must bind to loopback only.",
        );
      }
    },
    transformIndexHtml: {
      order: "pre",
      handler(_html, context) {
        if (context.server) return [];
        return [
          {
            tag: "meta",
            attrs: {
              "http-equiv": "Content-Security-Policy",
              content: CONTENT_SECURITY_POLICY,
            },
            injectTo: "head-prepend",
          },
          {
            tag: "meta",
            attrs: { name: "referrer", content: "no-referrer" },
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
}
