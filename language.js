/* English source with Portuguese and Spanish copy.
   Order: saved choice → ?lang= → device language (pt, es, en) → address default
   (carolinew.net = pt, en.carolinew.net = en, es.carolinew.net = es). */
(function () {
  const normalize = function (value) { return value.replace(/\s+/g, ' ').trim(); };
  const portuguese = new Map((window.CWSCopy || []).map(function (pair) { return [pair[1], pair[0]]; }));
  const spanish = new Map(window.CWSCopyES || []);
  const maps = { pt: portuguese, es: spanish };
  const htmlLang = { en: 'en', pt: 'pt-BR', es: 'es' };
  const key = 'cws-language';
  const supported = function (value) { return value === 'en' || value === 'pt' || value === 'es'; };
  function addressLanguage() {
    const host = location.hostname.toLowerCase();
    if (host.indexOf('es.') === 0) return 'es';
    if (host.indexOf('en.') === 0) return 'en';
    return 'pt';
  }
  let preference = 'auto';
  try { const saved = localStorage.getItem(key); if (supported(saved)) preference = saved; } catch (_) { /* Private browsing may block storage. */ }
  try {
    const asked = new URLSearchParams(location.search).get('lang');
    if (supported(asked)) { preference = asked; try { localStorage.setItem(key, asked); } catch (_) { /* ignore */ } }
  } catch (_) { /* ignore */ }
  function deviceLanguage() {
    const languages = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (const item of languages) {
      const code = String(item).toLowerCase().split('-')[0];
      if (supported(code)) return code;
    }
    return addressLanguage();
  }
  let language = preference === 'auto' ? deviceLanguage() : preference;
  const t = function (english) {
    const map = maps[language];
    return map ? map.get(english) || english : english;
  };
  const dynamic = '#typed-text,#work-status,#demo-module-status,#demo-selected-modules,[data-language-ignore]';
  const known = function (value) { return portuguese.has(value) || spanish.has(value); };
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.parentElement || node.parentElement.closest('script,style,' + dynamic)) continue;
    const original = node.nodeValue;
    const value = normalize(original);
    if (known(value)) texts.push({ node: node, original: original, value: value });
  }
  const attributes = [];
  document.querySelectorAll('[aria-label],[alt],[title],meta[name="description"]').forEach(function (element) {
    ['aria-label', 'alt', 'title', 'content'].forEach(function (name) {
      const value = element.getAttribute(name);
      if (value && known(value)) attributes.push({ element: element, name: name, value: value });
    });
  });
  const originalTitle = document.title;
  const select = document.getElementById('site-language');
  const counts = {
    en: ['project shown.', 'projects shown.', 'module selected.', 'modules selected.'],
    pt: ['projeto exibido.', 'projetos exibidos.', 'módulo selecionado.', 'módulos selecionados.'],
    es: ['proyecto mostrado.', 'proyectos mostrados.', 'módulo seleccionado.', 'módulos seleccionados.']
  };
  window.CWSLanguage = {
    get current() { return language; },
    get locale() { return htmlLang[language]; },
    t: t,
    projects: function (count) { const c = counts[language]; return count + ' ' + (count === 1 ? c[0] : c[1]); },
    modules: function (count) { const c = counts[language]; return count + ' ' + (count === 1 ? c[2] : c[3]); }
  };
  function apply() {
    language = preference === 'auto' ? deviceLanguage() : preference;
    document.documentElement.lang = htmlLang[language];
    document.title = t(originalTitle);
    texts.forEach(function (item) {
      const leading = item.original.match(/^\s*/)[0];
      const trailing = item.original.match(/\s*$/)[0];
      item.node.nodeValue = language === 'en' ? item.original : leading + t(item.value) + trailing;
    });
    attributes.forEach(function (item) { item.element.setAttribute(item.name, t(item.value)); });
    if (select) {
      select.value = preference;
      const auto = select.querySelector('option[value="auto"]');
      if (auto) auto.textContent = language.toUpperCase();
    }
    document.dispatchEvent(new CustomEvent('cws:languagechange', { detail: { language: language } }));
  }
  if (select) select.addEventListener('change', function () {
    preference = supported(select.value) ? select.value : 'auto';
    try { if (preference === 'auto') localStorage.removeItem(key); else localStorage.setItem(key, preference); } catch (_) { /* Keep the selection for this visit. */ }
    apply();
  });
  window.addEventListener('languagechange', function () { if (preference === 'auto') apply(); });
  window.addEventListener('storage', function (event) {
    if (event.key === key) { preference = supported(event.newValue) ? event.newValue : 'auto'; apply(); }
  });
  apply();
})();
