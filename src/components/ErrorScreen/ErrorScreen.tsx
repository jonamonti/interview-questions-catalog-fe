import InlineError from "../InlineError/InlineError";
import styles from "./ErrorScreen.module.css";

type Props = {
  title: string;
  text: string;
  actionLabel: string;
  onAction: () => void;
};

// A whole-page message for when the app itself broke, in the same style as the
// other error boxes. It must not depend on data, the router or any provider:
// it is what shows when those are what failed.
const ErrorScreen = (props: Props) => {
  return (
    <div className={styles.screen}>
      <div className={styles.box}>
        <InlineError {...props} />
      </div>
    </div>
  );
};

export default ErrorScreen;
