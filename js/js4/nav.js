(() => {
  const nav = document.querySelector('.site-nav');
  const more = nav.querySelector('.nav-more');
  const links = [...nav.querySelectorAll('a.nav-link')];
  const isTool = (a) => a.getAttribute('href').startsWith('/tiktokenhancer/tools/');
  let tools = location.pathname.startsWith('/tiktokenhancer/tools/');
  function show() {
    links.forEach((a) => { a.hidden = isTool(a) !== tools; });
    more.textContent = tools ? '<' : '>';
    more.setAttribute('aria-label', tools ? 'Enhancer, Analytics' : 'Upscale, Sequence');
    more.setAttribute('aria-expanded', String(tools));
    if (tools) nav.prepend(more); else nav.append(more);
  }
  more.hidden = false;
  more.addEventListener('click', () => { tools = !tools; show(); });
  show();
})();
