// A page that always crashes, to check the whole chain in production: the
// fallback screen, the event in Sentry with a readable stack trace and the
// release. Open /sentry-test. It adds no risk: the DSN is public by design, so
// anyone could already send events without this page.
const SentryTestPage = () => {
  throw new Error("Sentry test error (INT-61)");
};

export default SentryTestPage;
