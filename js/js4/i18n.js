(() => {
  const KEY = 'tiktokEnhancerLang';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) === 'id' ? 'id' : 'en'; } catch {}
  function apply() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-id]').forEach((n) => {
      n.dataset.en ??= n.textContent;
      n.textContent = n.dataset[lang === 'id' ? 'id' : 'en'];
    });
    document.querySelectorAll('.lang-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.dispatchEvent(new Event('langchange'));
  }
  window.tr = (en, id) => (lang === 'id' ? id : en);
  document.querySelectorAll('.lang-btn').forEach((b) => b.addEventListener('click', () => {
    lang = b.dataset.lang;
    try { localStorage.setItem(KEY, lang); } catch {}
    apply();
  }));
  apply();
})();
