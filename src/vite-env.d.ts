interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  // Optional: without it, error tracking is off
  readonly VITE_SENTRY_DSN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// The commit that was built, set in vite.config.ts
declare const __APP_RELEASE__: string;
