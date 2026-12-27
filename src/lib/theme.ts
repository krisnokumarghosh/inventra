<<<<<<< HEAD
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "inventra-theme";

/**
 * Runs synchronously before first paint inside <head> so the saved or system
 * theme is applied before React hydrates, preventing a flash of the wrong theme.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var s=localStorage.getItem(k);var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.dataset.theme=d?"dark":"light";}catch(e){}})();`;

export function readDomTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" || document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
}

export function applyTheme(theme: Theme, persist = true) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage may be unavailable in private browsing contexts.
    }
  }
=======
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
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
}
