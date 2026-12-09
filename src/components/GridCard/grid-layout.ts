// How the All questions tiles are laid out in columns. CSS columns would
// re-balance every tile each time more are loaded, so tiles would jump
// between columns. Here each tile gets its column once, from its position in
// the list alone: tiles already on screen never move when more are added.

export const COLUMN_WIDTH = 300;
export const COLUMN_GAP = 8;

// Heights of the tiles, in a repeating set of seven (against the three
// colours), so the columns never line up. Different heights are what make the
// masonry interlock, so they only apply with two or more columns.
const TILE_HEIGHTS = [130, 300, 190, 360, 150, 250, 210];
// With one column (a phone) there is nothing to interlock with, and varied
// heights only look random and add scrolling, so every tile has this height
// (INT-70). The colours still rotate.
export const ONE_COLUMN_TILE_HEIGHT = 170;
// The title and the topics under a tile
const TEXT_HEIGHT = 72;

export const tileMinHeight = (index: number, columnCount: number) =>
  columnCount === 1
    ? ONE_COLUMN_TILE_HEIGHT
    : TILE_HEIGHTS[index % TILE_HEIGHTS.length];

// The height of the skeleton of the tile at `index`: about what the real card
// (tile, title and topics) measures, so nothing shifts when it arrives
export const skeletonHeight = (index: number, columnCount: number) =>
  tileMinHeight(index, columnCount) + TEXT_HEIGHT;

const estimateCardHeight = (index: number, columnCount: number) =>
  skeletonHeight(index, columnCount) + COLUMN_GAP;

export const columnCountFor = (width: number) =>
  Math.max(1, Math.floor((width + COLUMN_GAP) / (COLUMN_WIDTH + COLUMN_GAP)));

// Puts item 0, 1, 2... each in the currently shortest column (the first one
// when they tie). Returns, per column, the indexes of its items in order.
export const splitIntoColumns = (count: number, columns: number) => {
  const result: number[][] = Array.from({ length: columns }, () => []);
  const heights = new Array<number>(columns).fill(0);
  for (let index = 0; index < count; index += 1) {
    let shortest = 0;
    for (let column = 1; column < columns; column += 1) {
      if (heights[column] < heights[shortest]) shortest = column;
    }
    result[shortest].push(index);
    heights[shortest] += estimateCardHeight(index, columns);
  }
  return result;
};
