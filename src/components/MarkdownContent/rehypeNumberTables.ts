// A small rehype plugin: when an answer has more than one table, each gets its
// place ("2 of 5") as the attribute `data-table`, so MarkdownTable can give
// each scrolling region a different name. (Screen readers list landmarks by
// name, and axe fails two with the same name.)
type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const rehypeNumberTables = () => (tree: HastNode) => {
  const tables: HastNode[] = [];
  const walk = (node: HastNode) => {
    if (node.type === "element" && node.tagName === "table") tables.push(node);
    node.children?.forEach(walk);
  };
  walk(tree);
  if (tables.length < 2) return;
  tables.forEach((table, index) => {
    // In the syntax tree, the property for `data-table` is `dataTable`
    table.properties = {
      ...table.properties,
      dataTable: `${index + 1} of ${tables.length}`,
    };
  });
};

export default rehypeNumberTables;
