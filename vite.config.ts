import { readFileSync, writeFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The address the site is shared at. The share-preview tags in index.html need
// the full address of the site and of the preview image, so it is filled in
// here, at build time. Change it with the VITE_SITE_URL build variable, e.g.
// when the domain changes again. The old workers.dev address still opens the
// site, but it is no longer the shared one (INT-59).
const DEFAULT_SITE_URL = "https://questions-i-got-asked.dev";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = (env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");

  return {
    plugins: [
      react(),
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
              readFileSync(file, "utf8").replaceAll("%API_ORIGIN%", apiOrigin),
            );
          },
        },
      },
    ],
  };
});
