import styles from "./SkipLink.module.css";

type Props = {
  // The id of the element to jump to (it needs tabIndex={-1} to take focus)
  target: string;
  children: string;
};

// The first stop of the keyboard: a link, hidden until it has focus, that jumps
// over the repeated controls (here, the filters, with about 50 topics) to the
// content. WCAG 2.4.1, "Bypass Blocks". The browser moves the focus to the
// target itself, so the next Tab continues from there.
const SkipLink = ({ target, children }: Props) => (
  <a className={styles.skip} href={`#${target}`}>
    {children}
  </a>
);

export default SkipLink;
