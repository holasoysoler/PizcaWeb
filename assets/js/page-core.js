/* ============================================================================
   pizca.sec — assets/js/page-core.js
   Pure decisions behind page.js's two interactions: which language to show,
   and which project row (if any) is expanded. No DOM, no side effects.
   ========================================================================== */

/* Language precedence: URL ?lang= wins, then the stored choice, then the
   browser locale. Always resolves to "en" or "es". */
export function preferredLang(langParam, stored, navLang) {
  if (langParam === "en" || langParam === "es") return langParam;
  if (stored === "en" || stored === "es") return stored;
  var nav = (navLang || "en").toLowerCase();
  return nav.indexOf("es") === 0 ? "es" : "en";
}

/* The language toggle: flips en <-> es (anything that is not "en" goes to "en"). */
export function toggleLang(lang) {
  return lang === "en" ? "es" : "en";
}

/* The accordion's state transition: exactly one row is open at a time.
   Clicking the open row closes it; clicking another opens that one and closes
   the rest; a force close (Escape) always closes. */
export function nextOpen(openId, clickedId, forceClose) {
  if (forceClose) return null;
  if (clickedId === openId) return null;
  return clickedId;
}
