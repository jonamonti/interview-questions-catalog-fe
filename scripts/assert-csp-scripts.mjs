// Run after the build (see "build" in package.json). The Content Security Policy
// does not allow inline scripts, except the theme script, which it names by its
// hash. This checks, on the built files, that every inline script of the page is
// named in the policy (so none is silently blocked in production) and that the
// policy names no hash that matches nothing. If it fails, the deploy stops.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const html = readFileSync("dist/index.html", "utf8");
const headers = readFileSync("dist/_headers", "utf8");
const policy = /Content-Security-Policy:\s*(.+)/.exec(headers)?.[1] ?? "";
const scriptSrc = /script-src([^;]*)/.exec(policy)?.[1] ?? "";
const allowedHashes = [
  ...scriptSrc.matchAll(/'sha256-([A-Za-z0-9+/=]+)'/g),
].map((match) => match[1]);

// <script> tags with no src: their text is what the browser fingerprints
const inlineScripts = [
  ...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi),
].map((match) => match[1]);

const problems = [];
const seen = new Set();
for (const code of inlineScripts) {
  const hash = createHash("sha256").update(code).digest("base64");
  seen.add(hash);
  if (!allowedHashes.includes(hash))
    problems.push(
      `an inline script in index.html (sha256-${hash}) is not allowed by the policy`,
    );
}
for (const hash of allowedHashes)
  if (!seen.has(hash))
    problems.push(
      `the policy allows sha256-${hash}, but no inline script matches`,
    );
if (scriptSrc.includes("'unsafe-inline'"))
  problems.push("script-src must not contain 'unsafe-inline'");

if (problems.length > 0) {
  console.error("Content Security Policy and inline scripts disagree:");
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(
  `Inline scripts match the policy (${inlineScripts.length} script, ${allowedHashes.length} hash).`,
);
