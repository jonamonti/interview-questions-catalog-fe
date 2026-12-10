// Campaign tags on the address a visitor arrives with (INT-68), such as
// ?utm_source=linkedin&utm_medium=social. They say where the visit came from,
// and they are taken off the address as soon as the page opens, so a link that
// the visitor copies from the address bar does not carry them (and does not
// credit the next visit to the same campaign).
//
// This file has to run before the router is created, because the router reads
// the address when it starts: it is the first import in main.tsx.

// The five standard tags. Others starting with utm_ are removed from the
// address too, but never sent anywhere.
const SENT_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;
const MAX_VALUE_LENGTH = 100;

let landing: URLSearchParams | null = null;

const captureLanding = () => {
  const url = new URL(window.location.href);
  const found = new URLSearchParams();
  // A copy of the entries: deleting while looping over the live list skips some
  for (const [key, value] of Array.from(url.searchParams)) {
    const name = key.toLowerCase();
    if (!name.startsWith("utm_")) continue;
    if ((SENT_KEYS as readonly string[]).includes(name)) {
      // Lowercase, so "LinkedIn" and "linkedin" are one source in the reports
      found.append(name, value.slice(0, MAX_VALUE_LENGTH).toLowerCase());
    }
    // Every utm_ tag leaves the address, sent or not
    url.searchParams.delete(key);
  }
  // Nothing to take off: leave the address alone
  if (url.href === window.location.href) return;
  if ([...found].length > 0) landing = found;
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
};

captureLanding();

// The tags of the landing address, once. Called when the first page view is
// actually sent (the visitor may accept counting some seconds after arriving,
// by which time the address no longer has them).
export const takeLandingCampaign = () => {
  const taken = landing;
  landing = null;
  return taken;
};

// The address with the campaign tags added, for the page view that carries them
export const withCampaign = (location: string, campaign: URLSearchParams) => {
  const url = new URL(location, window.location.origin);
  for (const [key, value] of campaign) url.searchParams.set(key, value);
  return `${url.pathname}${url.search}`;
};
