# Interview Questions Catalog: Frontend

React + TypeScript + Vite app for browsing the interview questions catalog.
It reads data from the [backend API](https://github.com/jonamonti/interview-questions-catalog-be).

## Prerequisites

- Node.js 22+
- npm
- The backend running locally (see below)

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

## Environment variables

| Variable        | Default                                                         | Description                                                                                     |
| --------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `VITE_API_URL`  | `http://localhost:3000`                                         | Base URL of the backend API (no trailing slash)                                                 |
| `VITE_SITE_URL` | `https://interview-questions-catalog.jonathanmonti.workers.dev` | Optional. The address the site is shared at, used in the share-preview tags (no trailing slash) |

Vite only exposes variables that start with `VITE_` to the browser, and they end
up in the public bundle. Never put secrets in them. The app only reads data, so
it does not need the API key. `.env` is git-ignored; `.env.example` is the
committed template.

## Running with the backend

The backend allows requests from `http://localhost:5173` by default (its
`CORS_ORIGINS` variable). If something else is already using port 5173, Vite
picks another port and the browser will block the API calls. Stop the other
process, or add the new origin to `CORS_ORIGINS` in the backend `.env`.

From the backend repo:

```bash
npm run db:up      # start Postgres
npm run dev        # start the API on port 3000
npm run db:seed    # optional: load dummy questions
```

## Scripts

| Command             | What it does                         |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Start the dev server with hot reload |
| `npm run build`     | Type-check and build to `dist/`      |
| `npm run preview`   | Serve the production build locally   |
| `npm run typecheck` | Type-check without emitting files    |
| `npm run lint`      | Lint with ESLint                     |
| `npm run format`    | Format with Prettier                 |

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and on
every pull request: `npx prettier --check .`, lint, typecheck and build. If any
step fails, the check on the pull request turns red. Run the same four commands
locally before pushing.

## Editor setup

The repo includes VS Code settings that format with Prettier and apply ESLint
fixes on save. Install the recommended extensions when VS Code offers them
(Prettier and ESLint).

## Project structure

```
src/
  main.tsx      entry point, mounts the router
  router.tsx    route table (React Router)
  App.tsx       app shell, renders the matching page
  config.ts     reads environment variables
  pages/        one component per route, each with its CSS Module
  components/   shared components, one folder each (component + CSS Module)
  styles/       global CSS: tokens.css (colours, fonts) and base.css (reset)
```

## Styling

Styling is plain CSS plus CSS Modules, following `docs/design-spec.md`.

- **`src/styles/tokens.css`:** the design tokens as CSS custom properties. Dark
  is the default; the light values apply under `:root[data-theme="light"]`.
  Components use `var(--...)`, never hex values.
- **`src/styles/base.css`:** the reset, body styles, the global focus ring,
  themed selection and caret, and the `prefers-reduced-motion` rule.
- **`*.module.css`:** styles for one component, next to its `.tsx`. Class names
  are scoped to the component.

## Share preview and icons

`index.html` has the Open Graph and Twitter tags that make a shared link show a
card (title, description and the image `public/og-image.png`, 1200x630). All the
pages of the site share this one preview. The tags need the full address of the
site, which comes from `VITE_SITE_URL` at build time (see `vite.config.ts`), so
changing the domain is one build variable (INT-59). The tab icon is
`public/favicon.svg` (with a 32px PNG fallback), and `public/apple-touch-icon.png`
is the 180px icon for a phone's home screen.

## Security

Found a security problem? See [`SECURITY.md`](SECURITY.md) for how to report it
privately. The same contact is served at `/.well-known/security.txt`
(`public/.well-known/security.txt`); renew its `Expires` date every year.

### Content Security Policy

`public/_headers` sends an enforcing `Content-Security-Policy`: scripts, styles,
fonts and images only from the site itself (images also `data:`), requests only
to the site and the API, no plugins, no framing. `%API_ORIGIN%` is replaced at
build time from `VITE_API_URL`, and the build fails without it.

Rules that follow from it:

- **No inline scripts or styles.** The theme script is `public/theme-init.js`
  (blocking, no `defer`), and CSS comes from CSS Modules. Do not add `style="..."`
  attributes in markup or `<style>` tags.
- **Fonts are self-hosted** (`@fontsource-variable/*`); never link Google Fonts.
- **Images in answers** may only be same-origin or `data:`. An answer that links
  an image on another site will be blocked: put the file in `public/` instead.
- A new API or other host must be added to `connect-src` (or the relevant
  directive) in `_headers`.

To see what a change would break, switch the header name to
`Content-Security-Policy-Report-Only` locally and read the browser console.
