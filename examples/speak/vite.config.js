import { createReadStream, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";

// Your own page would have the models in its public folder. Here they are
// served from models/ and never become part of the build.
const models = {
  name: "models",
  configureServer: ({ middlewares }) => {
    middlewares.use("/models", (req, res, next) => {
      const { pathname } = new URL(req.url, "http://localhost");
      const file = join(import.meta.dirname, "../../models", pathname);
      if (!existsSync(file) || !statSync(file).isFile()) return next();
      createReadStream(file).pipe(res);
    });
  },
};

export default defineConfig({
  plugins: [models],
  worker: { format: "es" },
  build: { target: "esnext", outDir: "../../dist", emptyOutDir: true },
  // These find their files next to themselves, so they have to stay in place.
  optimizeDeps: { exclude: ["kaiku-tts", "phonon-tts"] },
  server: {
    // Only here, where the package lies outside the folder of the page.
    fs: { allow: ["../.."] },
    // For several threads.
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
});
