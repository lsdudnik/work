const siteHeader = document.querySelector('header.site');
if (siteHeader) {
  const nav = siteHeader.querySelector('nav');
  nav.id = 'site-navigation';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'site-menu-toggle';
  toggle.setAttribute('aria-label', 'Основная навигация');
  toggle.setAttribute('aria-controls', nav.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`;
  nav.before(toggle);
  siteHeader.classList.add('has-menu');

  const mobile = matchMedia('(max-width: 760px)');
  const menuIsOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const closeMenu = () => toggle.setAttribute('aria-expanded', 'false');
  const root = document.documentElement;
  const getScrollTop = () => Math.max(0, Math.min(scrollY, root.scrollHeight - root.clientHeight));
  let scrollAnchor = getScrollTop();

  function updateHeader() {
    const top = getScrollTop();
    siteHeader.classList.toggle('is-scrolled', top > 0);
    if (top <= 2 || menuIsOpen() || siteHeader.contains(document.activeElement)) {
      siteHeader.classList.remove('is-hidden');
      scrollAnchor = top;
      return;
    }

    const hidden = siteHeader.classList.contains('is-hidden');
    scrollAnchor = hidden ? Math.max(scrollAnchor, top) : Math.min(scrollAnchor, top);
    const distance = hidden ? scrollAnchor - top : top - scrollAnchor;
    if (distance >= 12) {
      siteHeader.classList.toggle('is-hidden', !hidden);
      scrollAnchor = top;
    }
  }

  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(!menuIsOpen()));
    updateHeader();
  });
  nav.addEventListener('click', event => {
    if (menuIsOpen() && event.target.closest('a')) closeMenu();
  });
  siteHeader.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !menuIsOpen()) return;
    event.preventDefault();
    closeMenu();
    toggle.focus();
  });
  siteHeader.addEventListener('focusin', updateHeader);
  siteHeader.addEventListener('focusout', event => {
    if (event.relatedTarget && !siteHeader.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener('click', event => {
    if (menuIsOpen() && !siteHeader.contains(event.target)) closeMenu();
  });
  mobile.addEventListener('change', closeMenu);
  addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
  new ResizeObserver(() => {
    root.style.setProperty('--site-header-height', `${siteHeader.offsetHeight}px`);
  }).observe(siteHeader);
}

const dlg = document.getElementById('dlg');
if (dlg) {
  let returnFocusTo = null;
  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => {
    returnFocusTo = button;
    const rect = button.getBoundingClientRect();
    dlg.style.setProperty('--trigger-x', `${rect.left + rect.width / 2}px`);
    dlg.style.setProperty('--trigger-y', `${rect.top + rect.height / 2}px`);
    document.documentElement.classList.add('dialog-open');
    dlg.showModal();
  }));
  dlg.addEventListener('click', event => {
    if (event.target === dlg || event.target.closest('[data-close]')) dlg.close();
  });
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
    if (returnFocusTo?.isConnected) {
      const target = returnFocusTo.getClientRects().length
        ? returnFocusTo
        : returnFocusTo.closest('header.site')?.querySelector('.site-menu-toggle');
      target?.focus({ preventScroll: true });
    }
    returnFocusTo = null;
  });
}

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// timeline: line draws with scroll, dots fill as they are reached
const tl = document.querySelector('.tl');
if (tl) {
  const items = [...tl.children];
  if (calm) items.forEach(i => i.classList.add('on'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e =>
      e.target.classList.toggle('on', e.isIntersecting || e.boundingClientRect.top < 0)
    ), { rootMargin: '0px 0px -35% 0px' });
    items.forEach(i => io.observe(i));
    const upd = () => {
      const r = tl.getBoundingClientRect();
      tl.style.setProperty('--p', Math.min(1, Math.max(0, (innerHeight * .65 - r.top) / r.height)));
    };
    addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    upd();
  }
}

const scores = [...document.querySelectorAll('.score[data-count]')];
if (!calm && scores.length && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, intersectionRatio }) => {
      if (intersectionRatio < .6) return;
      observer.unobserve(target);
      const end = Number(target.dataset.count);
      const start = performance.now() + scores.indexOf(target) * 120;
      function tick(now) {
        const progress = Math.min(1, Math.max(0, (now - start) / 1100));
        target.textContent = Math.round(end * (1 - (1 - progress) ** 3));
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }, { threshold: .6 });
  scores.forEach(score => {
    score.textContent = '0';
    observer.observe(score);
  });
}

document.querySelectorAll('.tabs').forEach(group => {
  const tabs = [...group.querySelectorAll('[role=tab]')];
  const pick = selected => tabs.forEach(tab => {
    const active = tab === selected;
    tab.setAttribute('aria-selected', active);
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  });
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', event => {
      const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!direction) return;
      const next = tabs[(index + direction + tabs.length) % tabs.length];
      next.focus();
      pick(next);
    });
  });
  if (tabs[0]) pick(tabs[0]);
});
