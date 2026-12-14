// TEMPORARY: what shifts on the desktop grid page on this machine, with the
// positions before and after and when the fonts arrived. Remove after use.
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ args: ["--no-sandbox"] });
for (const rate of [1, 4]) {
  const context = await browser.newContext({
    viewport: { width: 1350, height: 940 },
  });
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate });
  await page.addInitScript(() => {
    window.__shifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        window.__shifts.push({
          t: Math.round(entry.startTime),
          value: Number(entry.value.toFixed(3)),
          sources: entry.sources.map((source) => {
            const r = (rect) =>
              `${Math.round(rect.x)},${Math.round(rect.y)} ${Math.round(rect.width)}x${Math.round(rect.height)}`;
            return `${source.node?.nodeName}.${String(source.node?.className ?? "").split(" ")[0]} ${r(source.previousRect)} -> ${r(source.currentRect)}`;
          }),
        });
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("http://127.0.0.1:8799/all", { waitUntil: "load" });
  await page.waitForTimeout(4000);
  const info = await page.evaluate(() => ({
    shifts: window.__shifts,
    fcp: Math.round(
      performance.getEntriesByName("first-contentful-paint")[0]?.startTime ??
        -1,
    ),
    fonts: performance
      .getEntriesByType("resource")
      .filter((e) => /woff2/.test(e.name))
      .map(
        (e) =>
          `${e.name.split("/").pop()} done at ${Math.round(e.responseEnd)} ms`,
      ),
    columns: document.querySelectorAll("[class*=_grid_] > ul").length,
    pointer: ["fine", "coarse", "none"].filter(
      (v) => matchMedia(`(pointer: ${v})`).matches,
    ),
    hover: matchMedia("(hover: hover)").matches,
    width: innerWidth,
  }));
  console.log(`diag cpu x${rate}:`, JSON.stringify(info, null, 1));
  await context.close();
}
await browser.close();
