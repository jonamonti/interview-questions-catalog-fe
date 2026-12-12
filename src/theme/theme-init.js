// Sets the theme before the page paints, so there is no flash of the
// wrong one. Saved choice first, then the system setting. Keep it in sync
// with src/theme/theme.ts.
(function () {
  var theme = "dark";
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "dark" || saved === "light") theme = saved;
    else if (matchMedia("(prefers-color-scheme: light)").matches)
      theme = "light";
  } catch (error) {
    /* storage blocked: follow the system setting only */
    try {
      if (matchMedia("(prefers-color-scheme: light)").matches) theme = "light";
    } catch (e) {}
  }
  document.documentElement.setAttribute("data-theme", theme);
})();
