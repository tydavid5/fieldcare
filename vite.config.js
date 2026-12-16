import { defineConfig } from "vite";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The service worker in public/sw.js is copied to dist as-is, so it cannot
// know the hashed JS and CSS filenames Vite emits. Without them it cannot
// precache the bundle, and a first online visit did not guarantee the app
// would load offline. This plugin fills in the two placeholders in the
// built sw.js: the asset list to precache, and a cache version derived
// from those filenames, so every deploy with a new bundle gets a new cache
// and the old shell is deleted on activation.
function precacheServiceWorker() {
  let outDir = "";
  let buildAssets = [];
  return {
    name: "fieldcare-precache-service-worker",
    apply: "build",
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    generateBundle(_options, bundle) {
      buildAssets = Object.keys(bundle)
        .filter((file) => file.endsWith(".js") || file.endsWith(".css"))
        .sort()
        .map((file) => "/" + file);
    },
    closeBundle() {
      const swPath = join(outDir, "sw.js");
      if (!existsSync(swPath)) {
        throw new Error("precache plugin: dist/sw.js not found after build");
      }
      if (buildAssets.length === 0) {
        throw new Error("precache plugin: build emitted no JS or CSS assets");
      }
      const version = createHash("sha256")
        .update(buildAssets.join("\n"))
        .digest("hex")
        .slice(0, 12);
      const source = readFileSync(swPath, "utf8");
      const built = source
        .replace("/* __PRECACHE_ASSETS__ */ []", JSON.stringify(buildAssets))
        .replace('/* __CACHE_VERSION__ */ "dev"', JSON.stringify(version));
      if (
        built.includes("__PRECACHE_ASSETS__") ||
        built.includes("__CACHE_VERSION__")
      ) {
        throw new Error(
          "precache plugin: placeholders missing in public/sw.js, refusing to ship a service worker that cannot precache the bundle"
        );
      }
      writeFileSync(swPath, built);
    },
  };
}

export default defineConfig({
  plugins: [precacheServiceWorker()],
});
