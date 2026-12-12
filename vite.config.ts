import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { defineConfig, loadEnv } from "vite";

// The address the site is shared at. The share-preview tags in index.html need
// the full address of the site and of the preview image, so it is filled in
// here, at build time. Change it with the VITE_SITE_URL build variable, e.g.
// when the domain changes again. The old workers.dev address redirects to the
// domain (the Worker in worker/index.ts, INT-63).
const DEFAULT_SITE_URL = "https://questions-i-got-asked.dev";

// The theme script (src/theme/theme-init.js) sets the theme before the first
// paint, so there is no flash of the wrong one. As a separate file it was one
// more request the browser had to finish before it could draw anything, so it is
// written into index.html instead. The Content Security Policy still forbids
// inline scripts: it allows this one script by its hash (the fingerprint of its
// exact text), and nothing else. scripts/assert-csp-scripts.mjs fails the build
// if the page has an inline script the policy does not name.
const themeScript = readFileSync("src/theme/theme-init.js", "utf8").trim();
const themeScriptHash = `'sha256-${createHash("sha256").update(themeScript).digest("base64")}'`;

// The commit that is being built: Cloudflare's builds set WORKERS_CI_COMMIT_SHA,
// GitHub Actions sets GITHUB_SHA. Sentry tags every event with it (INT-61).
const release =
  process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA || "dev";

// Source maps are only made, and uploaded to Sentry, when the build has the
// credentials. They are deleted from dist after the upload, and the build
// fails if one is left (scripts/assert-no-sourcemaps.mjs), so they are never
// served. SENTRY_AUTH_TOKEN is a secret: set it only as a build secret.
const uploadSourceMaps = Boolean(
  process.env.SENTRY_AUTH_TOKEN &&
  process.env.SENTRY_ORG &&
  process.env.SENTRY_PROJECT,
);

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = (env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
  // Where the browser sends error events (the host of the Sentry DSN). Empty
  // when error tracking is off.
  const sentryOrigin = env.VITE_SENTRY_DSN
    ? new URL(env.VITE_SENTRY_DSN).origin
    : "";
  // The hosts Google Analytics through Tag Manager needs, only when visit
  // counting is on (VITE_GTM_ID). Exactly Google's list for GA4 without ads:
  // https://developers.google.com/tag-platform/security/guides/csp
  // Custom HTML tags and custom JavaScript variables in the container would need
  // more ('unsafe-inline' or a nonce, 'unsafe-eval'): do not use them.
  const analytics = env.VITE_GTM_ID
    ? {
        script: "https://www.googletagmanager.com",
        img: "https://www.googletagmanager.com https://*.google-analytics.com",
        connect:
          "https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com",
      }
    : { script: "", img: "", connect: "" };

  return {
    define: { __APP_RELEASE__: JSON.stringify(release) },
    build: {
      sourcemap: uploadSourceMaps ? "hidden" : false,
      // Vite writes files under 4 kB into the CSS as data: addresses. The
      // policy allows fonts only from this site (font-src 'self'), so a font
      // written that way is blocked. Fonts always stay separate files.
      assetsInlineLimit: (file) =>
        file.endsWith(".woff2") ? false : undefined,
    },
    plugins: [
      react(),
      {
        // The heading is drawn in Archivo, and the browser only asks for the
        // font after it has read the CSS. Until it arrives, a wider fallback
        // font is used, the heading wraps onto more lines, and the page jumps
        // when the font replaces it (the biggest layout shift on a phone). A
        // preload asks for the font right away, together with the CSS.
        name: "preload-main-font",
        transformIndexHtml: {
          order: "post",
          handler: (_html: string, context: { bundle?: object }) => {
            const font = Object.keys(context.bundle ?? {}).find((file) =>
              /archivo-latin-wdth-normal-.*\.woff2$/.test(file),
            );
            return font
              ? [
                  {
                    tag: "link",
                    attrs: {
                      rel: "preload",
                      as: "font",
                      type: "font/woff2",
                      crossorigin: "",
                      href: `/${font}`,
                    },
                    injectTo: "head" as const,
                  },
                ]
              : [];
          },
        },
      },
      {
        name: "theme-script-in-html",
        transformIndexHtml: (html: string) =>
          html.replace(
            "<!-- %THEME_SCRIPT% -->",
            `<script>${themeScript}</script>`,
          ),
      },
      {
        name: "site-url-in-html",
        transformIndexHtml: (html: string) =>
          html.replaceAll("%SITE_URL%", siteUrl),
      },
      {
        // The Content Security Policy in public/_headers lets the app fetch from
        // its API, so it needs the API's address. It is filled in after the
        // build from VITE_API_URL, so the policy cannot drift from the real API.
        name: "api-origin-in-headers",
        apply: "build",
        closeBundle: {
          order: "post",
          handler() {
            if (!env.VITE_API_URL) {
              throw new Error(
                "VITE_API_URL is not set: the Content Security Policy needs the API address",
              );
            }
            const file = "dist/_headers";
            const apiOrigin = new URL(env.VITE_API_URL).origin;
            writeFileSync(
              file,
              readFileSync(file, "utf8")
                .replaceAll("%API_ORIGIN%", apiOrigin)
                .replaceAll("%THEME_SCRIPT_HASH%", themeScriptHash)
                // Error tracking adds one more host, or nothing when it is off
                .replaceAll(
                  " %SENTRY_ORIGIN%",
                  sentryOrigin ? ` ${sentryOrigin}` : "",
                )
                // Visit counting adds its hosts, or nothing when it is off
                .replaceAll(
                  " %ANALYTICS_SCRIPT%",
                  analytics.script ? ` ${analytics.script}` : "",
                )
                .replaceAll(
                  " %ANALYTICS_IMG%",
                  analytics.img ? ` ${analytics.img}` : "",
                )
                .replaceAll(
                  " %ANALYTICS_CONNECT%",
                  analytics.connect ? ` ${analytics.connect}` : "",
                ),
            );
          },
        },
      },
      // Last, as Sentry asks: it uploads the maps, then deletes them
      ...(uploadSourceMaps
        ? [
            sentryVitePlugin({
              org: process.env.SENTRY_ORG,
              project: process.env.SENTRY_PROJECT,
              authToken: process.env.SENTRY_AUTH_TOKEN,
              release: { name: release },
              sourcemaps: { filesToDeleteAfterUpload: ["./dist/**/*.map"] },
              telemetry: false,
            }),
          ]
        : []),
    ],
  };
});
