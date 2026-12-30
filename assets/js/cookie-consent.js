(function () {
  var CONSENT_KEY = 'tolk_cookie_consent_v1';
  var scriptEl = document.currentScript;
  var scriptUrl = scriptEl ? scriptEl.src : location.href;
  var siteRoot = scriptEl ? new URL('../../', scriptUrl) : new URL('/', location.href);
  var consentUrl = new URL('cookie-consent.html', siteRoot).pathname;
  var privacyUrl = new URL('privacy.html', siteRoot).pathname;
  var bannerId = 'tolk-cookie-banner';

  function readConsent() {
    try {
      var raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      var data;
      try {
        data = JSON.parse(raw);
      } catch (error) {
        data = { value: raw };
      }
      if (!data || !data.value) return null;
      if (data.expires && Date.now() > data.expires) return null;
      return data.value === 'accepted' || data.value === 'declined' ? data.value : null;
    } catch (error) {
      return null;
    }
  }

  function writeConsent(value) {
    var days = value === 'accepted' ? 730 : 365;
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({
        value: value,
        expires: Date.now() + days * 86400000
      }));
    } catch (error) {}
  }

  function clearMetrikaCookies() {
    var names = document.cookie.split(';').map(function (c) {
      return c.split('=')[0].trim();
    });
    var parts = location.hostname.split('.');
    var domains = ['', location.hostname, '.' + location.hostname];
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    names.forEach(function (name) {
      if (name.indexOf('_ym_') !== 0) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function ensureStyles() {
    if (document.getElementById('tolk-cookie-styles')) return;
    var style = document.createElement('style');
    style.id = 'tolk-cookie-styles';
    style.textContent = [
      '#tolk-cookie-banner{position:fixed;left:50%;bottom:max(1rem,env(safe-area-inset-bottom));z-index:2147483000;width:min(67.5rem,calc(100% - 2rem));transform:translateX(-50%);box-sizing:border-box;color:#303236}',
      '#tolk-cookie-banner *{box-sizing:border-box}',
      '#tolk-cookie-banner .tolk-cookie-card{display:flex;align-items:center;justify-content:space-between;gap:1.25rem;padding:1rem 1.125rem;background:#fff;border:0.0625rem solid rgba(48,50,54,.18);border-radius:0.625rem;box-shadow:0 0.75rem 2.25rem rgba(48,50,54,.2);font:0.875rem/1.5 Geologica,-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Arial,sans-serif}',
      '#tolk-cookie-banner .tolk-cookie-text{flex:1 1 auto;min-width:0;margin:0}',
      '#tolk-cookie-banner .tolk-cookie-text a{color:#303236;font-weight:600;text-decoration:underline;text-underline-offset:0.125rem}',
      '#tolk-cookie-banner .tolk-cookie-text a:hover{color:#303236}',
      '#tolk-cookie-banner .tolk-cookie-actions{display:flex;flex:0 0 auto;gap:0.5rem}',
      '#tolk-cookie-banner .tolk-cookie-btn{min-height:2.75rem;padding:0.5625rem 1rem;border:0.0625rem solid #303236;border-radius:0.375rem;background:#fff;color:#303236;font:700 0.875rem/1.2 Geologica,-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Arial,sans-serif;cursor:pointer}',
      '#tolk-cookie-banner .tolk-cookie-btn{transition:transform .1s ease-out,color .18s ease-out,background-color .18s ease-out}',
      '#tolk-cookie-banner .tolk-cookie-btn:active{transform:scale(.97)}',
      '#tolk-cookie-banner .tolk-cookie-text a{transition:opacity .1s ease-out}',
      '#tolk-cookie-banner .tolk-cookie-text a:active{opacity:.78}',
      '#tolk-cookie-banner .tolk-cookie-accept{border-color:#303236;background:#303236;color:#fff}',
      '#tolk-cookie-banner .tolk-cookie-accept:hover{background:#52555A;border-color:#52555A}',
      '#tolk-cookie-banner .tolk-cookie-decline:hover{background:#F5F5F5}',
      '#tolk-cookie-banner .tolk-cookie-btn:focus-visible{outline:0.1875rem solid #E85416;outline-offset:0.125rem}',
      '@media(max-width:42.5rem){#tolk-cookie-banner .tolk-cookie-card{flex-direction:column;align-items:stretch;gap:0.75rem;padding:0.875rem}#tolk-cookie-banner .tolk-cookie-actions{justify-content:flex-end}}',
      '@media(max-width:26.25rem){#tolk-cookie-banner .tolk-cookie-actions{flex-direction:column-reverse}#tolk-cookie-banner .tolk-cookie-btn{width:100%}}',
      '@media(prefers-reduced-motion:reduce){#tolk-cookie-banner .tolk-cookie-btn{transition:opacity .18s ease-out,color .18s ease-out,background-color .18s ease-out}#tolk-cookie-banner .tolk-cookie-btn:active{transform:none;opacity:.78}}'
    ].join('');
    document.head.appendChild(style);
  }

  function loadMetrika() {
    if (typeof window.tolkMetrikaLoad === 'function') {
      window.tolkMetrikaLoad();
      return;
    }
    if (document.querySelector('script[data-tolk-metrika-loader]')) return;
    var loader = document.createElement('script');
    loader.src = new URL('metrika.js', new URL('.', scriptUrl)).href;
    loader.defer = true;
    loader.setAttribute('data-tolk-metrika-loader', '');
    loader.addEventListener('load', function () {
      if (typeof window.tolkMetrikaLoad === 'function') window.tolkMetrikaLoad();
    });
    document.head.appendChild(loader);
  }

  var settingsTrigger = null;
  var focusKey = 'tolk_cookie_focus';

  function closeBanner() {
    var banner = document.getElementById(bannerId);
    if (banner) banner.remove();
    if (settingsTrigger && settingsTrigger.isConnected) settingsTrigger.focus();
    settingsTrigger = null;
  }

  function showBanner() {
    ensureStyles();
    var existing = document.getElementById(bannerId);
    if (existing) {
      if (settingsTrigger) existing.focus({ preventScroll: true });
      return;
    }
    var banner = document.createElement('div');
    banner.id = bannerId;
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Уведомление об использовании cookie');
    banner.innerHTML = '<div class="tolk-cookie-card">' +
      '<p class="tolk-cookie-text">На сайте используются cookie и Яндекс Метрика для статистики посещений. Условия — в <a href="' + consentUrl + '">Согласии на использование cookie</a> и <a href="' + privacyUrl + '">Политике обработки персональных данных</a>.</p>' +
      '<div class="tolk-cookie-actions">' +
        '<button type="button" class="tolk-cookie-btn tolk-cookie-accept" data-cookie-accept>Принять</button>' +
        '<button type="button" class="tolk-cookie-btn tolk-cookie-decline" data-cookie-decline>Отклонить</button>' +
      '</div>' +
    '</div>';
    banner.tabIndex = -1;
    document.body.appendChild(banner);
    if (settingsTrigger) banner.focus({ preventScroll: true });

    banner.querySelector('[data-cookie-accept]').addEventListener('click', function () {
      writeConsent('accepted');
      closeBanner();
      loadMetrika();
    });
    banner.querySelector('[data-cookie-decline]').addEventListener('click', function () {
      var wasAccepted = readConsent() === 'accepted';
      if (wasAccepted && settingsTrigger) {
        // Preserve keyboard position across the reload used to stop analytics.
        try { sessionStorage.setItem(focusKey, location.href); } catch (error) {}
      }
      writeConsent('declined');
      closeBanner();
      if (wasAccepted) {
        clearMetrikaCookies();
        location.reload();
      }
    });
  }

  window.tolkCookieBanner = { open: showBanner };

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest ? event.target.closest('[data-cookie-settings]') : null;
    if (!trigger) return;
    event.preventDefault();
    settingsTrigger = trigger;
    showBanner();
  });

  try {
    if (sessionStorage.getItem(focusKey) === location.href) {
      sessionStorage.removeItem(focusKey);
      var settings = document.querySelector('[data-cookie-settings]');
      if (settings) settings.focus();
    }
  } catch (error) {}

  if (readConsent() === null) {
    if (document.body) showBanner();
    else document.addEventListener('DOMContentLoaded', showBanner);
  }
})();
