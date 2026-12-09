import { Link } from "react-router";
import { isAnalyticsConfigured } from "../../analytics/analytics";
import { setChoice } from "../../analytics/consent";
import useConsent from "../../analytics/useConsent";
import PillButton from "../PillButton/PillButton";
import styles from "./ConsentBanner.module.css";

// Asks once whether visits may be counted. Nothing is measured, and nothing is
// loaded from Google, until the answer is Accept. It does not block the page.
const ConsentBanner = () => {
  const choice = useConsent();
  if (!isAnalyticsConfigured || choice !== null) return null;

  return (
    <section className={styles.banner} aria-label="Visit counting">
      <p className={styles.text}>
        May I count visits? Google Analytics would tell me how many people come,
        from where and which questions get read. It sets cookies, shows no ads
        and keeps your search to itself.{" "}
        <Link to="/privacy" className={styles.link}>
          Details
        </Link>
      </p>
      <div className={styles.actions}>
        <PillButton
          className={styles.accept}
          onClick={() => setChoice("granted")}
        >
          Accept
        </PillButton>
        <PillButton onClick={() => setChoice("denied")}>Decline</PillButton>
      </div>
    </section>
  );
};

export default ConsentBanner;
