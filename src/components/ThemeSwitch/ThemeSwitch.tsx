import useTheme from "../../theme/useTheme";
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
        onClick={() => setTheme(isDark ? "light" : "dark")}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
};

export default ThemeSwitch;
