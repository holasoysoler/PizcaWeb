/* ============================================================================
   pizca.sec — assets/js/site.js
   Loads the English + Spanish content and exposes it as window.SITE for
   page.js. The content itself lives in site-content.js (importable by tests).
   ========================================================================== */
import { SITE } from "./site-content.js";
window.SITE = SITE;
