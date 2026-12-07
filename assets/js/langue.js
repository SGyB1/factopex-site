/* FactOpex — la langue d'une page légale (français et anglais dans la même page).
   Elle vient de l'adresse (#fr ou #en), sinon de la langue du navigateur. Rien n'est gardé : ni témoin, ni mémoire. */
(function () {
  'use strict';
  var root = document.documentElement;
  function pick() {
    var h = location.hash.replace('#', '');
    var l = h === 'fr' || h === 'en' ? h : (/^fr/i.test(navigator.language || '') ? 'fr' : 'en');
    root.setAttribute('data-lang', l);
    root.lang = l === 'fr' ? 'fr-CA' : 'en';
    var title = root.getAttribute('data-title-' + l);
    if (title) document.title = title;
    var i;
    var tabs = document.querySelectorAll('[data-tab]');
    for (i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute('data-tab') === l) tabs[i].setAttribute('aria-current', 'true');
      else tabs[i].removeAttribute('aria-current');
    }
    var home = document.querySelectorAll('[data-home]');
    for (i = 0; i < home.length; i++) home[i].setAttribute('href', home[i].getAttribute('data-root') + (l === 'fr' ? '' : 'en/'));
  }
  pick();
  addEventListener('hashchange', pick);
  document.addEventListener('DOMContentLoaded', pick);
})();
