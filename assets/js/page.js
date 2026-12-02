/* ============================================================================
   pizca.sec — assets/js/page.js
   Renders the ledger from window.SITE and wires the two interactions:
   language switch and expanding a project row.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var doc = document;
  var data = window.SITE;
  if (!data) return;

  var LANG_KEY = "pizca.lang";
  var params = new URLSearchParams(location.search);
  var langParam = (params.get("lang") || "").toLowerCase();

  function storedLang() {
    try { return localStorage.getItem(LANG_KEY); } catch (e) { return null; }
  }

  function preferredLang() {
    if (langParam === "en" || langParam === "es") return langParam;
    var stored = storedLang();
    if (stored === "en" || stored === "es") return stored;
    var nav = (navigator.language || "en").toLowerCase();
    return nav.indexOf("es") === 0 ? "es" : "en";
  }

  var lang = preferredLang();

  var el = function (tag, className, text) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  function setText(id, value) {
    var node = doc.getElementById(id);
    if (node) node.textContent = value;
  }

  function setMetaDescription(value) {
    var tag = doc.querySelector('meta[name="description"]');
    if (tag) tag.setAttribute("content", value);
  }

  /* ------------------------------------------------------------- work rows */
  function buildWork(t) {
    var list = doc.getElementById("workList");
    if (!list) return;
    list.textContent = "";

    t.projects.forEach(function (project, index) {
      var item = el("li", "work-item");
      var rowId = "row-" + project.id;
      var noteId = "note-" + project.id;

      var button = el("button", "work-row");
      button.type = "button";
      button.id = rowId;
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", noteId);

      button.appendChild(el("span", "w-num", String(index + 1).padStart(2, "0")));

      var main = el("span", "w-main");
      var title = el("span", "w-title");
      title.appendChild(doc.createTextNode(project.title + " "));
      title.appendChild(el("span", "w-years", project.years));
      main.appendChild(title);
      main.appendChild(el("span", "w-sum", project.summary));
      main.appendChild(el("span", "w-tags", project.tags));
      button.appendChild(main);

      var status = el("span", "w-status", project.status);
      if (project.tone) status.setAttribute("data-tone", project.tone);
      button.appendChild(status);
      button.appendChild(el("span", "w-caret", "+"));

      var note = el("div", "work-note");
      note.id = noteId;
      note.hidden = true;
      note.setAttribute("role", "region");
      note.setAttribute("aria-labelledby", rowId);
      note.appendChild(el("p", null, project.note));

      var facts = el("dl", "facts");
      project.facts.forEach(function (fact) {
        var pair = el("div");
        pair.appendChild(el("dt", null, fact.k));
        pair.appendChild(el("dd", null, fact.v));
        facts.appendChild(pair);
      });
      note.appendChild(facts);

      item.appendChild(button);
      item.appendChild(note);
      list.appendChild(item);
    });
  }

  /* --------------------------------------------------------- accordion state */
  var openId = null;

  function setOpen(id, opts) {
    var list = doc.getElementById("workList");
    if (!list) return;
    var buttons = list.querySelectorAll(".work-row");
    var i;

    for (i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      var note = doc.getElementById(button.getAttribute("aria-controls"));
      var isTarget = button.id === "row-" + id;
      var expanded = isTarget && id !== openId;
      if (opts && opts.forceClose) expanded = false;
      button.setAttribute("aria-expanded", expanded ? "true" : "false");
      if (note) note.hidden = !expanded;
    }

    var next = null;
    for (i = 0; i < buttons.length; i += 1) {
      if (buttons[i].getAttribute("aria-expanded") === "true") {
        next = buttons[i].id.replace("row-", "");
      }
    }
    openId = next;

    if (history.replaceState) {
      var base = location.pathname + location.search;
      history.replaceState(null, "", next ? base + "#" + next : base);
    }
  }

  function bindWork() {
    var list = doc.getElementById("workList");
    if (!list) return;

    list.addEventListener("click", function (event) {
      var button = event.target.closest(".work-row");
      if (!button) return;
      var id = button.id.replace("row-", "");
      setOpen(id);
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !openId) return;
      var button = doc.getElementById("row-" + openId);
      setOpen(openId, { forceClose: true });
      if (button) button.focus();
    });
  }

  /* --------------------------------------------------------------- language */
  function render(next) {
    lang = next;
    var t = data[lang];

    root.lang = t.lang;
    doc.title = t.title;
    setMetaDescription(t.description);

    setText("topRight", t.topRight);
    setText("kicker", t.kicker);
    ["tail0", "tail1", "tail2"].forEach(function (id, i) {
      setText(id, t.tail[i]);
    });
    setText("statement", t.statement);
    setText("workHead", t.workHead);
    setText("workSpan", t.workSpan);
    setText("methodLabel", t.methodLabel);
    setText("methodText", t.method);
    setText("footerLeft", t.footerLeft);

    var meta = doc.getElementById("metaList");
    if (meta) {
      meta.textContent = "";
      t.meta.forEach(function (pair) {
        var cell = el("div");
        cell.appendChild(el("dt", null, pair.k));
        cell.appendChild(el("dd", null, pair.v));
        meta.appendChild(cell);
      });
    }

    var disc = doc.getElementById("disciplines");
    if (disc) {
      disc.textContent = "";
      t.disciplines.forEach(function (item) {
        var box = el("div", "d");
        var h = el("h3");
        h.appendChild(doc.createTextNode(item.title));
        h.appendChild(el("em", null, item.n));
        box.appendChild(h);
        box.appendChild(el("p", null, item.body));
        disc.appendChild(box);
      });
    }

    var links = doc.getElementById("footerLinks");
    if (links) {
      links.textContent = "";
      t.footerLinks.forEach(function (link) {
        var a = el("a", null, link.label);
        a.href = link.href;
        if (link.href.charAt(0) !== "m") {
          a.rel = "me noopener";
          a.target = "_blank";
        }
        links.appendChild(a);
      });
    }

    var langBtn = doc.getElementById("langBtn");
    if (langBtn) {
      langBtn.textContent = t.langButton;
      langBtn.setAttribute("aria-label", t.langButtonLabel);
      langBtn.setAttribute("title", t.langButtonLabel);
    }

    openId = null;
    buildWork(t);

    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }

    if (location.hash.length > 1) {
      var id = location.hash.slice(1);
      if (doc.getElementById("row-" + id)) setOpen(id);
    }
  }

  function init() {
    bindWork();

    var langBtn = doc.getElementById("langBtn");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        render(lang === "en" ? "es" : "en");
        langBtn.focus();
      });
    }

    render(lang);
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
