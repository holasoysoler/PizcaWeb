(function () {
  'use strict';

  var I18N = {
    es: {
      pageTitle: 'Política de seguridad · Pizca',
      skipLink: 'Saltar al contenido',
      navHome: 'Bestiario', navTormenta: 'Tormenta', navReports: 'Informes', navDashboard: 'Panel', navPolicy: 'Política',
      kicker: 'SECURITY.TXT · DIVULGACIÓN COORDINADA · HONEYPOT ACTIVO',
      title: 'Política de seguridad y aviso de honeypot',
      sub: 'Qué forma parte de la trampa a propósito y qué puedes reportarnos como una vulnerabilidad real en <strong>pizca.me</strong>.',
      langAria: 'Cambiar a inglés', langTitle: 'Switch to English'
    },
    en: {
      pageTitle: 'Security Policy · Pizca',
      skipLink: 'Skip to content',
      navHome: 'Bestiary', navTormenta: 'Signal storm', navReports: 'Reports', navDashboard: 'Maze panel', navPolicy: 'Policy',
      kicker: 'SECURITY.TXT · COORDINATED DISCLOSURE · ACTIVE HONEYPOT',
      title: 'Security Policy & Honeypot Notice',
      sub: 'What is deliberately part of the trap, and what you can report to us as a real vulnerability on <strong>pizca.me</strong>.',
      langAria: 'Cambiar a español', langTitle: 'Cambiar a español'
    }
  };

  function initialLang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'es') return q;
      var saved = localStorage.getItem('pizca.lang');
      if (saved === 'en' || saved === 'es') return saved;
    } catch (e) {}
    return 'es';
  }

  var lang = initialLang();

  function apply() {
    var dict = I18N[lang];
    document.documentElement.lang = lang;
    document.title = dict.pageTitle;

    document.querySelectorAll('[data-sec-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-sec-i18n');
      if (!dict[key]) return;
      if (key === 'sub') node.innerHTML = dict[key];
      else node.textContent = dict[key];
    });

    document.querySelectorAll('[data-lang-block]').forEach(function (block) {
      block.hidden = block.getAttribute('data-lang-block') !== lang;
    });

    var btn = document.getElementById('langToggle');
    if (btn) {
      btn.textContent = lang === 'es' ? 'EN' : 'ES';
      btn.setAttribute('aria-label', dict.langAria);
      btn.setAttribute('title', dict.langTitle);
    }
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'es';
    try { localStorage.setItem('pizca.lang', lang); } catch (e) {}
    try {
      var u = new URL(location.href);
      u.searchParams.set('lang', lang);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
    apply();
  }

  var btn = document.getElementById('langToggle');
  if (btn) btn.addEventListener('click', function () { setLang(lang === 'es' ? 'en' : 'es'); });

  apply();
})();
