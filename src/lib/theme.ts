const THEME_KEY = "theme";

/**
 * Applies the saved theme, or the system's when nothing is saved, and keeps
 * following the system and other tabs. Inlined in <head>, so it is plain ES5.
 */
export const THEME_SCRIPT = `(function () {
  var query = window.matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    var saved = null;
    try {
      saved = localStorage.getItem("${THEME_KEY}");
    } catch (e) {}
    document.documentElement.setAttribute("data-theme", saved === "dark" || saved === "light" ? saved : query.matches ? "dark" : "light");
  }
  apply();
  query.addEventListener("change", apply);
  window.addEventListener("storage", apply);
})();`;

export function setTheme(theme: "light" | "dark") {
  document.documentElement.setAttribute("data-theme", theme);
  // Storage can be blocked. The choice then lasts until the next reload.
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}
