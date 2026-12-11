// The headers of the Worker's own calls to the API. The API only answers
// requests that carry the origin secret: Cloudflare adds it to the calls that
// come in from the internet (a rule on the API's host), but not to a call made
// by a Worker, which the live site showed as a 403 (x-seo-api: 403). So the
// Worker adds it itself, from a Worker secret.
//
// The secret is set in Cloudflare (Workers, this Worker, Settings, Variables and
// secrets, as a Secret named ORIGIN_SECRET), never in a file. Without it the
// header is left out, and the API refuses the call: the pages are served with
// the generic text, as when the API is down.
export const apiHeaders = (originSecret?: string): Record<string, string> => ({
  accept: "application/json",
  ...(originSecret ? { "x-origin-secret": originSecret } : {}),
});
