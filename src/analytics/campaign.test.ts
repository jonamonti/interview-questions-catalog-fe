import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";

// A tiny browser: an address that history.replaceState changes
const setUpBrowser = (href: string) => {
  const location = { href } as { href: string };
  Object.assign(globalThis, {
    window: {
      location,
      history: {
        state: null,
        replaceState: (_state: unknown, _title: string, next: string) => {
          location.href = new URL(next, location.href).href;
        },
      },
    },
  });
  return location;
};

let importCount = 0;
// Each import runs the module again, as a new page load would
const loadCampaign = () =>
  import(`./campaign.ts?load=${importCount++}`) as Promise<
    typeof import("./campaign.ts")
  >;

describe("campaign tags", () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  const landing =
    "https://example.test/?utm_source=LinkedIn&utm_medium=social&q=react";

  it("takes the tags off the address when the page opens", async () => {
    // ARRANGE
    const location = setUpBrowser(landing);

    // ACT
    await loadCampaign();

    // ASSERT
    assert.equal(location.href, "https://example.test/?q=react");
  });

  it("puts the tags back for Google's first page view, then takes them off", async () => {
    // ARRANGE
    const location = setUpBrowser(landing);
    const campaign = await loadCampaign();

    // ACT
    campaign.restoreCampaignInAddress();
    const during = location.href;
    campaign.removeCampaignFromAddress();

    // ASSERT
    assert.equal(
      during,
      "https://example.test/?q=react&utm_source=linkedin&utm_medium=social",
    );
    assert.equal(location.href, "https://example.test/?q=react");
  });

  it("puts the tags back only once", async () => {
    // ARRANGE
    const location = setUpBrowser(landing);
    const campaign = await loadCampaign();
    campaign.restoreCampaignInAddress();
    campaign.removeCampaignFromAddress();

    // ACT
    campaign.restoreCampaignInAddress();

    // ASSERT
    assert.equal(location.href, "https://example.test/?q=react");
  });

  it("changes nothing when the visitor arrived without tags", async () => {
    // ARRANGE
    const location = setUpBrowser("https://example.test/questions/3");
    const campaign = await loadCampaign();

    // ACT
    campaign.restoreCampaignInAddress();

    // ASSERT
    assert.equal(location.href, "https://example.test/questions/3");
  });

  it("keeps handing the tags to the first sent page view, once", async () => {
    // ARRANGE
    setUpBrowser(landing);
    const campaign = await loadCampaign();
    campaign.restoreCampaignInAddress();

    // ACT
    const first = campaign.takeLandingCampaign();
    const second = campaign.takeLandingCampaign();

    // ASSERT
    assert.equal(first?.get("utm_source"), "linkedin");
    assert.equal(second, null);
  });
});
