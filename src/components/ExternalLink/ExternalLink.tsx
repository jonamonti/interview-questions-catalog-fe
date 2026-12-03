import type { ComponentProps } from "react";

// react-markdown also passes the syntax-tree `node`, which must not reach the DOM
type Props = ComponentProps<"a"> & { node?: unknown };

// A link inside an answer. A link to another site opens in a new tab, so the
// visitor does not leave the catalog; `noopener` keeps the new page from
// reaching back to this one. Links on this site and #anchors stay as they are.
const ExternalLink = ({ href, ...props }: Props) => {
  const rest: Omit<Props, "node"> = { ...props };
  delete (rest as Props).node;
  const isExternal = href !== undefined && /^https?:\/\//i.test(href);
  return isExternal ? (
    <a {...rest} href={href} target="_blank" rel="noopener noreferrer" />
  ) : (
    <a {...rest} href={href} />
  );
};

export default ExternalLink;
