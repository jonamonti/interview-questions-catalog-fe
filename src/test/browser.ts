// The parts of a real browser that jsdom does not have. Installed before every
// test (setup.ts), so a component that reads `matchMedia` or watches its size
// does not crash, and a test can say what the screen is like.

let matches: (query: string) => boolean = () => false;

// Says which media queries are true in this test. By default none is: a wide
// screen with a mouse, light motion, no saved preference. Reset after every test.
export const setMedia = (isTrue: (query: string) => boolean) => {
  matches = isTrue;
};
export const resetMedia = () => {
  matches = () => false;
};

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

export const installBrowserStubs = () => {
  if (typeof window === "undefined") return;
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: matches(query),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
  window.ResizeObserver ??= ResizeObserverStub;
  // jsdom has these as "not implemented" or not at all
  window.scrollTo = () => undefined;
  Element.prototype.scrollTo = () => undefined;
  // jsdom has no layout: every element is 0 px high, so the list would look cut
  // off at the bottom, and the card pile (useCardPile) would hide most cards.
  // A tall scroll area keeps every card in view.
  Object.defineProperty(Element.prototype, "clientHeight", {
    configurable: true,
    get: () => 5000,
  });
  // No canvas in jsdom: the decorative scene in the empty answer panel stays off
  HTMLCanvasElement.prototype.getContext = () => null;
};
