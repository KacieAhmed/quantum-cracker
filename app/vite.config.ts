import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/** The Fastify orchestrator (api/) in development. */
const apiTarget = process.env.API_TARGET ?? "http://127.0.0.1:8787";

export default defineConfig(({ mode }) => {
  // EDITION=educational build: a separate HTML entry mounting the
  // Educational Edition app (no real-address surface), emitted to dist-edu/.
  // The default (demo) build is unchanged: same entry, same dist/ output.
  const educational = mode === "educational";
  return {
    plugins: [react()],
    ...(educational
      ? {
          build: {
            outDir: "dist-edu",
            emptyOutDir: true,
            rollupOptions: {
              input: fileURLToPath(new URL("./educational.html", import.meta.url)),
            },
          },
        }
      : {}),
    server: {
      port: 5173,
      // Obvious preview URLs (*.e2b.app) serve this dev server from outside;
      // vite's host check would otherwise block them.
      allowedHosts: [".e2b.app"],
      proxy: {
        "/system": apiTarget,
        "/corpus": apiTarget,
        "/validate": apiTarget,
        "/derive": apiTarget,
        "/crack": apiTarget,
        "/runs": apiTarget,
        // WebSocket: the live run feed.
        "/ws": { target: apiTarget, ws: true },
      },
    },
  };
});
