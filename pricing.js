/* Starting prices per market (approved by Caroline on 2026-12-11).
   They are market prices, not exchange-rate conversions.
   Currency order: saved choice → ?currency= → device region (pt-BR, en-US…) →
   visitor country (Cloudflare /cdn-cgi/trace) → address default
   (carolinew.net BRL, en.carolinew.net USD, es.carolinew.net EUR). */
(function () {
  const PRICES = {
    BRL: { brand: 2500, website: 3000 },
    USD: { brand: 2500, website: 2500 },
    EUR: { brand: 1500, website: 1500 }
  };
  const SYMBOL = { BRL: 'R$', USD: 'US$', EUR: '€' };
  const EURO = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE NO CH IS LI GB MC AD SM VA ME XK AL BA MK RS MD UA'.split(' ');
  const key = 'cws-currency';
  const valid = function (value) { return Object.prototype.hasOwnProperty.call(PRICES, value); };
  const fromCountry = function (cc) {
    if (!cc) return null;
    cc = cc.toUpperCase();
    if (cc === 'BR') return 'BRL';
    if (EURO.indexOf(cc) !== -1) return 'EUR';
    return 'USD';
  };
  function addressCurrency() {
    const host = location.hostname.toLowerCase();
    if (host.indexOf('es.') === 0) return 'EUR';
    if (host.indexOf('en.') === 0) return 'USD';
    return 'BRL';
  }
  function deviceRegion() {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (const item of list) {
      const parts = String(item).split('-');
      const region = parts.slice(1).find(function (p) { return /^[A-Za-z]{2}$/.test(p); });
      if (region) return region;
    }
    return null;
  }
  let preference = 'auto';
  try { const saved = localStorage.getItem(key); if (valid(saved)) preference = saved; } catch (_) { /* ignore */ }
  try {
    const asked = (new URLSearchParams(location.search).get('currency') || '').toUpperCase();
    if (valid(asked)) { preference = asked; try { localStorage.setItem(key, asked); } catch (_) { /* ignore */ } }
  } catch (_) { /* ignore */ }
  let visitorCountry = null;
  function autoCurrency() {
    return fromCountry(deviceRegion()) || fromCountry(visitorCountry) || addressCurrency();
  }
  function current() { return preference === 'auto' ? autoCurrency() : preference; }
  function format(amount, currency) {
    const locale = (window.CWSLanguage && window.CWSLanguage.locale) || 'en';
    try {
      const text = new Intl.NumberFormat(locale, { style: 'currency', currency: currency, currencyDisplay: 'symbol', maximumFractionDigits: 0 }).format(amount);
      return currency === 'USD' && text.indexOf('US') === -1 ? text + ' USD' : text;
    } catch (_) { return currency + ' ' + amount; }
  }
  const select = document.getElementById('site-currency');
  function render() {
    const currency = current();
    document.querySelectorAll('[data-price]').forEach(function (el) {
      const amount = PRICES[currency][el.getAttribute('data-price')];
      if (amount) el.textContent = format(amount, currency);
    });
    if (select) {
      select.value = preference;
      const auto = select.querySelector('option[value="auto"]');
      if (auto) auto.textContent = SYMBOL[currency] + ' ' + currency;
    }
    document.documentElement.setAttribute('data-currency', currency);
  }
  if (select) select.addEventListener('change', function () {
    preference = valid(select.value) ? select.value : 'auto';
    try { if (preference === 'auto') localStorage.removeItem(key); else localStorage.setItem(key, preference); } catch (_) { /* ignore */ }
    render();
  });
  document.addEventListener('cws:languagechange', render);
  render();
  // Only needed when the device gives no region (e.g. "pt" or "en" alone).
  if (preference === 'auto' && !deviceRegion() && window.fetch) {
    fetch('/cdn-cgi/trace', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (text) {
      const match = /(?:^|\n)loc=([A-Z]{2})/.exec(text || '');
      if (match) { visitorCountry = match[1]; render(); }
    }).catch(function () { /* stay on the address default */ });
  }
  window.CWSPricing = { get currency() { return current(); }, prices: PRICES };
})();
