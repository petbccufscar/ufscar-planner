const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const DIST_DIR = path.resolve(__dirname, "..", "dist");
const SW_PATH = path.join(DIST_DIR, "sw.js");
const EXCLUDED_FILES = new Set(["sw.js", "metadata.json"]);

function walk(dir, rootDir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let results = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walk(fullPath, rootDir));
    } else if (entry.isFile()) {
      const relPosix = path.relative(rootDir, fullPath)
        .split(path.sep)
        .join("/");
      if (EXCLUDED_FILES.has(relPosix) || relPosix.endsWith(".map")) {
        continue;
      }
      const stat = fs.statSync(fullPath);
      results.push({ relPosix, size: stat.size });
    }
  }
  return results;
}

if (!fs.existsSync(DIST_DIR) || !fs.existsSync(SW_PATH)) {
  console.error("dist/ or dist/sw.js not found. Run expo export first.");
  process.exit(1);
}

const files = walk(DIST_DIR, DIST_DIR).sort(
  (a, b) => a.relPosix.localeCompare(b.relPosix),
);

const hash = crypto.createHash("sha256");
for (const file of files) {
  hash.update(`${file.relPosix}:${file.size}\n`);
}
const shortHash = hash.digest("hex").slice(0, 8);
const cacheName = `ufscar-planner-${shortHash}`;
const precacheUrls = ["/", ...files.map((file) => `/${file.relPosix}`)];

let swContent = fs.readFileSync(SW_PATH, "utf8");
const cacheRe = /const CACHE_NAME = \/\* __PWA_CACHE_NAME__ \*\/ [^;]+;/;
const urlsRe =
  /const PRECACHE_URLS = \/\* __PWA_PRECACHE_URLS__ \*\/ \[[\s\S]*?\];/;

if (!cacheRe.test(swContent) || !urlsRe.test(swContent)) {
  console.error("Could not find PWA precache placeholders in dist/sw.js.");
  process.exit(1);
}

swContent = swContent
  .replace(cacheRe, `const CACHE_NAME = "${cacheName}";`)
  .replace(
    urlsRe,
    `const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};`,
  );

fs.writeFileSync(SW_PATH, swContent, "utf8");
console.log(
  `Injected PWA precache (${precacheUrls.length} URLs, cache ${cacheName}).`,
);
