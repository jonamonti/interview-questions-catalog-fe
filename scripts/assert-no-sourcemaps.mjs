// Run after the build (see "build" in package.json). Source maps contain the
// original TypeScript, and they are only meant for Sentry: the build uploads
// them and deletes them. If one is still in dist, or a bundle still points at
// one, the build fails, so the deploy stops instead of publishing them.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const DIST = "dist";

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const files = walk(DIST);
const problems = [];

for (const file of files) {
  if (file.endsWith(".map")) problems.push(`${file} is a source map`);
  if (/\.(js|css|mjs)$/.test(file)) {
    const text = readFileSync(file, "utf8");
    if (/\/[*/][#@]\s*sourceMappingURL=/.test(text)) {
      problems.push(`${file} points to a source map`);
    }
  }
}

if (problems.length > 0) {
  console.error("Source maps must not be published:");
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(`No source maps in ${DIST} (${files.length} files checked)`);
