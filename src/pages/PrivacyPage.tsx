import { Link } from "react-router";
import { isAnalyticsConfigured } from "../analytics/analytics";
import { setChoice } from "../analytics/consent";
import useConsent from "../analytics/useConsent";
import PillButton from "../components/PillButton/PillButton";
import usePageMeta from "../hooks/usePageMeta";
import { PRIVACY_DESCRIPTION } from "../seo/meta";
import styles from "./PrivacyPage.module.css";

// What is measured and what is not (INT-60), written for a visitor. Keep it in
// step with the README's "Analytics" section and with what the code sends.
const PrivacyPage = () => {
  const choice = useConsent();
  usePageMeta("Privacy", PRIVACY_DESCRIPTION);

  return (
    <main className={styles.page}>
      <Link to="/" className={styles.back}>
        ← Back to the questions
      </Link>
      <h1 className={styles.title}>Privacy</h1>

      <p>
        This is a personal site with no accounts, no ads and no tracking across
        other sites. Here is everything it measures.
      </p>

      <h2 className={styles.heading}>Counting visits</h2>
      {isAnalyticsConfigured ? (
        <>
          <p>
            Only if you accept, I count visits with Google Analytics (through
            Google Tag Manager). Until you answer, nothing is loaded from Google
            and no cookie is set.
          </p>
          <ul className={styles.list}>
            <li>
              <strong>What it sees:</strong> the pages you open (the address,
              without your search text), where you came from, your country and
              region, and the kind of device and browser.
            </li>
            <li>
              <strong>What it does:</strong> besides pages, it counts which
              question opens and from where (the list, the grid, a shared link
              or the previous and next buttons), which topic and difficulty
              filters you use, switching between the list and the grid and
              between dark and light, and pressing Load more.
            </li>
            <li>
              <strong>What you search for:</strong> so I know which questions to
              add, it also sends the text you searched for, once you stop
              typing, and how many questions it found. The text is cut to 60
              characters, and one that looks like an email address or a phone
              number is not sent. Please do not type personal data into the
              search box.
            </li>
            <li>
              <strong>What it does not get:</strong> your name, your email, or
              your IP address (Google Analytics does not log it). Ads
              personalization and ad storage are switched off.
            </li>
            <li>
              <strong>Cookies:</strong> two analytics cookies, <code>_ga</code>{" "}
              and <code>_ga_…</code>, which last up to two years. Declining, or
              changing your mind below, removes them. Google keeps the data for
              14 months.
            </li>
          </ul>
          <p className={styles.choice} role="status">
            Your choice:{" "}
            <strong>
              {choice === "granted"
                ? "visits are counted"
                : choice === "denied"
                  ? "visits are not counted"
                  : "not asked yet"}
            </strong>
          </p>
          <div className={styles.actions}>
            <PillButton
              aria-pressed={choice === "granted"}
              onClick={() => setChoice("granted")}
            >
              Count my visits
            </PillButton>
            <PillButton
              aria-pressed={choice === "denied"}
              onClick={() => setChoice("denied")}
            >
              Don't count my visits
            </PillButton>
          </div>
        </>
      ) : (
        <p>This version of the site does not count visits at all.</p>
      )}

      <h2 className={styles.heading}>Crash reports</h2>
      <p>
        If the site breaks in your browser, an error report is sent to Sentry so
        I can fix it. It has no cookies, no IP address, no user and no search
        text: only the error, the page address without its query, the browser
        and the version of the site.
      </p>

      <h2 className={styles.heading}>Kept in your browser</h2>
      <p>
        Your light or dark choice and your answer above are stored in your own
        browser (local storage), and never sent anywhere.
      </p>

      <h2 className={styles.heading}>Questions</h2>
      <p>
        The code is public. To ask something or report a problem, see{" "}
        <a
          href="https://github.com/jonamonti/interview-questions-catalog-fe"
          className={styles.link}
          target="_blank"
          rel="noopener noreferrer"
        >
          the repository
        </a>
        .
      </p>
    </main>
  );
};

export default PrivacyPage;
