import { Link } from "react-router";
import styles from "./PrivacyLink.module.css";

// The way to the privacy note, from the bottom of the list and of the grid
const PrivacyLink = () => {
  return (
    <p className={styles.row}>
      <Link to="/privacy" className={styles.link}>
        Privacy
      </Link>
    </p>
  );
};

export default PrivacyLink;
