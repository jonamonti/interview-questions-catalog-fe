import { useEffect, type RefObject } from "react";

// Space kept below the last full card, and the offset between layers of the pile
const BOTTOM_GAP = 26;
const LAYER_GAP = 8;
const MAX_LAYERS = 3;

// The distance from the top of the document to an element, without the
// transforms the pile applies (offsetTop ignores them, getBoundingClientRect
// does not).
const untransformedTop = (element: HTMLElement) => {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
};

const clearPile = (card: HTMLElement) => {
  card.style.transform = "";
  card.style.transformOrigin = "";
  card.style.filter = "";
  card.style.visibility = "";
  card.style.pointerEvents = "";
  for (const child of Array.from(card.firstElementChild?.children ?? [])) {
    (child as HTMLElement).style.opacity = "";
  }
};

// Cards that reach the bottom edge of the list shrink and stack into a pile
// instead of being cut off (design spec 5.1). `listRef` is the <ul> of cards.
// `scrollerRef` is the element that scrolls on desktop; on a phone the window
// scrolls. Recalculated on scroll and resize, once per animation frame.
const useCardPile = (
  listRef: RefObject<HTMLUListElement | null>,
  scrollerRef: RefObject<HTMLElement | null>,
  isPhone: boolean,
  // Changes when cards are added or removed
  cardCount: number,
  isEnabled: boolean,
) => {
  useEffect(() => {
    const list = listRef.current;
    const scroller = scrollerRef.current;
    if (!isEnabled || !list || (!isPhone && !scroller)) return;

    const update = () => {
      // The space between two cards in the list comes from the list's own gap
      // (`.list` in HomePage.module.css), so it can change without this file.
      // It is not the same thing as LAYER_GAP, the offset between pile layers.
      const listGap = parseFloat(getComputedStyle(list).rowGap) || 0;
      const scrollTop = isPhone ? window.scrollY : (scroller?.scrollTop ?? 0);
      const edge = isPhone ? window.innerHeight : (scroller?.clientHeight ?? 0);
      // The scroller's own position in the document, to compare like with like
      const origin = isPhone || !scroller ? 0 : untransformedTop(scroller);

      Array.from(list.children).forEach((item, index) => {
        const card = item as HTMLElement;
        // Earlier cards are always above later ones, including the cards that
        // are not in the pile. A card with no z-index would be painted under
        // the transformed ones, and a new card would cover the one in front.
        card.style.position = "relative";
        card.style.zIndex = String(200 - index);
        const top = untransformedTop(card) - origin - scrollTop;
        const height = card.offsetHeight;
        const limit = edge - height - BOTTOM_GAP;

        if (top <= limit) {
          clearPile(card);
          return;
        }

        const depth = (top - limit) / (height + listGap);
        const layer = Math.min(depth, MAX_LAYERS);
        card.style.transformOrigin = "50% 100%";
        card.style.transform = `translateY(${limit - top + layer * LAYER_GAP}px) scale(${1 - layer * 0.05})`;
        card.style.filter = `brightness(${1 - layer * 0.1})`;
        card.style.visibility = depth > 4 ? "hidden" : "";
        card.style.pointerEvents = depth > 0.5 ? "none" : "";
        // Only the edge of a deep layer shows: its content is hidden, but the
        // card itself stays fully opaque, so nothing shows through
        for (const child of Array.from(
          card.firstElementChild?.children ?? [],
        )) {
          const content = child as HTMLElement;
          content.style.transition = "opacity 0.2s";
          content.style.opacity = layer >= 0.85 ? "0" : "";
        }
      });
    };

    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };

    const target: HTMLElement | Window = isPhone ? window : scroller!;
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
      Array.from(list.children).forEach((item) => {
        const card = item as HTMLElement;
        clearPile(card);
        card.style.position = "";
        card.style.zIndex = "";
      });
    };
  }, [listRef, scrollerRef, isPhone, cardCount, isEnabled]);
};

export default useCardPile;
