// Lighthouse on a local copy of the site, against the budgets in
// ci/lighthouse-budgets.json (INT-65). The built site is served by the Worker
// (wrangler dev) with the API replaced by ci/mock-api.mjs, as in the
// accessibility checks, so the numbers depend on the code and not on the network.
// Each page is measured several times and the median is judged: one run varies.
//
//   VITE_API_URL=http://127.0.0.1:8788 VITE_GTM_ID=GTM-XXXXXXX \
//     VITE_SENTRY_DSN=https://public@o0.ingest.sentry.io/0 npm run build
//   npm run lighthouse
//
// The build sets the two optional integrations (analytics and error tracking)
// with dummy values so that the JavaScript is the same as production's: neither
// sends anything here (analytics waits for the visitor to accept).
// CHROME_PATH picks the browser; without it, Playwright's Chromium is used.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";

const SITE = "http://127.0.0.1:8799";
const API = "http://127.0.0.1:8788";
const RUNS = Number(process.env.LIGHTHOUSE_RUNS ?? 3);
const PAGES = ["/", "/all", "/questions/32"];
const budgets = JSON.parse(
  readFileSync(new URL("./lighthouse-budgets.json", import.meta.url), "utf8"),
);

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const waitFor = async (url) => {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${url} did not start`);
};

const servers = [
  spawn("node", ["ci/mock-api.mjs"], { stdio: "ignore" }),
  spawn(
    "npx",
    [
      "wrangler",
      "dev",
      "--port",
      "8799",
      "--ip",
      "127.0.0.1",
      "--local",
      "--var",
      `API_URL:${API}`,
      "--var",
      `SITE_URL:${SITE}`,
    ],
    {
      stdio: "ignore",
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    },
  ),
];
const stopServers = () => servers.forEach((server) => server.kill());
process.on("exit", stopServers);

const measure = async (path, form) => {
  const chrome = await chromeLauncher.launch({
    chromePath: process.env.CHROME_PATH ?? chromium.executablePath(),
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
  });
  try {
    const { lhr, artifacts } = await lighthouse(
      `${SITE}${path}`,
      {
        port: chrome.port,
        output: "json",
        logLevel: "error",
        onlyCategories: [
          "performance",
          "accessibility",
          "best-practices",
          "seo",
        ],
      },
      form === "desktop" ? desktopConfig : undefined,
    );
    // A run that did not finish (the page did not paint, a timeout) has no
    // numbers: say why, and let measureWithRetry try again
    if (
      lhr.runtimeError ||
      lhr.audits["cumulative-layout-shift"].numericValue === undefined
    )
      throw new Error(
        `Lighthouse could not measure ${form} ${path}: ${lhr.runtimeError?.code ?? "no layout shift value"} ${lhr.runtimeError?.message ?? ""}`.trim(),
      );
    // The trace has the exact rectangle of each shifted element, before and
    // after, and when it happened: print the big ones when the budget is passed
    if (lhr.audits["cumulative-layout-shift"].numericValue > 0.1) {
      const events = artifacts.Trace?.traceEvents ?? [];
      const start =
        events.find((event) => event.name === "navigationStart")?.ts ?? 0;
      const fcp = events.find(
        (event) => event.name === "firstContentfulPaint",
      )?.ts;
      console.log(
        `    first contentful paint at ${fcp ? Math.round((fcp - start) / 1000) : "?"} ms`,
      );
      for (const event of events) {
        if (event.name !== "LayoutShift" || !event.args?.data?.score) continue;
        const { score, impacted_nodes: nodes = [] } = event.args.data;
        if (score < 0.02) continue;
        const rect = (r) => (r ? `${r[0]},${r[1]} ${r[2]}x${r[3]}` : "?");
        console.log(
          `    shift ${score.toFixed(3)} at ${Math.round((event.ts - start) / 1000)} ms:`,
          nodes
            .slice(0, 4)
            .map((node) => `[${rect(node.old_rect)} -> ${rect(node.new_rect)}]`)
            .join(" "),
        );
      }
    }
    // A page that shifts more than the budget: keep the screenshots Lighthouse took
    // while it loaded, to see what moved (they go in the report folder)
    if (lhr.audits["cumulative-layout-shift"].numericValue > 0.1) {
      mkdirSync("lighthouse-report/frames", { recursive: true });
      const label = `${form}${path.replaceAll("/", "-")}-${Date.now()}`;
      (lhr.audits["screenshot-thumbnails"].details?.items ?? []).forEach(
        (frame, index) => {
          const data = String(frame.data ?? "").replace(
            /^data:image\/jpeg;base64,/,
            "",
          );
          writeFileSync(
            `lighthouse-report/frames/${label}-${String(index).padStart(2, "0")}-${Math.round(frame.timing)}ms.jpg`,
            Buffer.from(data, "base64"),
          );
        },
      );
    }
    const scripts = lhr.audits["network-requests"].details.items.filter(
      (item) => item.resourceType === "Script",
    );
    return {
      performance: Math.round(lhr.categories.performance.score * 100),
      accessibility: Math.round(lhr.categories.accessibility.score * 100),
      bestPractices: Math.round(lhr.categories["best-practices"].score * 100),
      seo: Math.round(lhr.categories.seo.score * 100),
      cls: lhr.audits["cumulative-layout-shift"].numericValue,
      lcpMs: lhr.audits["largest-contentful-paint"].numericValue,
      scriptKiB:
        scripts.reduce((sum, item) => sum + item.transferSize, 0) / 1024,
      // What moved, for the log and the report when the shift is over the budget
      shifts: (lhr.audits["layout-shifts"].details?.items ?? [])
        .slice(0, 3)
        .map((item) => ({
          score: Number((item.score ?? 0).toFixed(3)),
          element: item.node?.selector ?? item.node?.snippet ?? "?",
          top: Math.round(item.node?.boundingRect?.top ?? -1),
          height: Math.round(item.node?.boundingRect?.height ?? -1),
          // Lighthouse's own explanation (a web font that loaded, an image
          // without a size, content added above), when it has one
          causes: (item.subItems?.items ?? []).map((sub) =>
            `${sub.cause ?? ""} ${sub.extra?.snippet ?? sub.extra?.value ?? ""}`.trim(),
          ),
        })),
    };
  } finally {
    await chrome.kill();
  }
};

// One run in a while does not finish on a busy machine: try again, up to 3 times
const measureWithRetry = async (path, form) => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await measure(path, form);
    } catch (error) {
      if (attempt >= 3) throw error;
      console.log(`    ${error.message} (attempt ${attempt}, trying again)`);
    }
  }
};

try {
  await waitFor(`${API}/api/health`);
  await waitFor(`${SITE}/robots.txt`);

  const failures = [];
  const report = [];
  console.log(
    `median of ${RUNS} runs`.padEnd(26),
    "perf  a11y  seo   CLS     LCP    JS KiB",
  );
  for (const form of ["mobile", "desktop"]) {
    const base = budgets[form];
    for (const path of PAGES) {
      const limit = {
        ...base,
        ...budgets.overrides?.[path],
        ...budgets.overrides?.[`${form} ${path}`],
      };
      const runs = [];
      for (let i = 0; i < RUNS; i += 1)
        runs.push(await measureWithRetry(path, form));
      const m = Object.fromEntries(
        Object.keys(runs[0])
          .filter((key) => key !== "shifts")
          .map((key) => [key, median(runs.map((run) => run[key]))]),
      );
      report.push({ form, path, median: m, runs });
      console.log(
        `${form} ${path}`.padEnd(26),
        String(m.performance).padEnd(5),
        String(m.accessibility).padEnd(5),
        String(m.seo).padEnd(5),
        m.cls.toFixed(3).padEnd(7),
        `${(m.lcpMs / 1000).toFixed(1)}s`.padEnd(6),
        m.scriptKiB.toFixed(0),
      );
      const check = (name, ok, value, rule) => {
        if (!ok) failures.push(`${form} ${path}: ${name} is ${value}, ${rule}`);
      };
      check(
        "performance",
        m.performance >= limit.performance,
        m.performance,
        `budget is at least ${limit.performance}`,
      );
      check(
        "accessibility",
        m.accessibility >= limit.accessibility,
        m.accessibility,
        `budget is at least ${limit.accessibility}`,
      );
      check(
        "seo",
        m.seo >= limit.seo,
        m.seo,
        `budget is at least ${limit.seo}`,
      );
      check(
        "layout shift",
        m.cls <= limit.cls,
        m.cls.toFixed(3),
        `budget is at most ${limit.cls}`,
      );
      // When the shift is over the budget, say which elements moved, in each run
      if (m.cls > limit.cls)
        for (const run of runs)
          for (const shift of run.shifts)
            console.log(
              `    layout shift ${shift.score}: ${shift.element} (top ${shift.top}, height ${shift.height}) ${shift.causes.join("; ")}`,
            );
      check(
        "JavaScript transferred",
        m.scriptKiB <= limit.scriptKiB,
        `${m.scriptKiB.toFixed(0)} KiB`,
        `budget is at most ${limit.scriptKiB} KiB`,
      );
    }
  }

  mkdirSync("lighthouse-report", { recursive: true });
  writeFileSync(
    "lighthouse-report/results.json",
    JSON.stringify(report, null, 2),
  );

  if (failures.length > 0) {
    console.error("\nOver the budget (ci/lighthouse-budgets.json):");
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exitCode = 1;
  } else {
    console.log("\nAll pages are within the budgets.");
  }
} finally {
  stopServers();
}
