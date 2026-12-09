import useTheme from "../../theme/useTheme";
import { trackEvent } from "../../analytics/analytics";
import styles from "./ThemeSwitch.module.css";

const ThemeSwitch = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className={styles.row}>
      <span className={styles.label} aria-hidden="true">
        Dark mode
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label="Dark mode"
        className={styles.switch}
        onClick={() => {
          const next = isDark ? "light" : "dark";
          setTheme(next);
          trackEvent("theme_switch", { theme: next });
        }}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
};

export default ThemeSwitch;
