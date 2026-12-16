// Guards the offline precache wiring. The build plugin in vite.config.js
// fills the placeholders in public/sw.js with the hashed bundle filenames,
// so if either side loses its placeholder the first online visit stops
// guaranteeing an offline app. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const viteConfig = readFileSync(
  new URL("../vite.config.js", import.meta.url),
  "utf8"
);

test("service worker carries the build placeholders and precaches the bundle", () => {
  assert.ok(sw.includes("/* __PRECACHE_ASSETS__ */ []"));
  assert.ok(sw.includes('/* __CACHE_VERSION__ */ "dev"'));
  assert.ok(sw.includes("...BUILD_ASSETS"));
  assert.ok(sw.includes("cache.addAll(SHELL_URLS)"));
});

test("vite config fills both placeholders at build time", () => {
  assert.ok(viteConfig.includes("__PRECACHE_ASSETS__"));
  assert.ok(viteConfig.includes("__CACHE_VERSION__"));
  assert.ok(viteConfig.includes("precacheServiceWorker"));
});
