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

  const mobile = matchMedia('(max-width: 900px)');
  const menuIsOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.inert = mobile.matches && !open;
  }
  const closeMenu = () => setMenu(false);
  closeMenu();
  const root = document.documentElement;
  const getScrollTop = () => Math.max(0, Math.min(scrollY, root.scrollHeight - root.clientHeight));
  let scrollAnchor = getScrollTop();
  let headerFrame = 0;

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
    setMenu(!menuIsOpen());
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
  mobile.addEventListener('change', () => {
    if (mobile.matches && nav.contains(document.activeElement)) toggle.focus();
    closeMenu();
  });
  addEventListener('scroll', () => {
    if (headerFrame) return;
    headerFrame = requestAnimationFrame(() => {
      headerFrame = 0;
      updateHeader();
    });
  }, { passive: true });
  updateHeader();
  new ResizeObserver(() => {
    root.style.setProperty('--site-header-height', `${siteHeader.offsetHeight}px`);
  }).observe(siteHeader);
}

const dlg = document.getElementById('dlg');
if (dlg) {
  const root = document.documentElement;
  let returnFocusTo = null;
  let closeRun = 0;
  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => {
    // Interruptible: a dialog caught mid-exit comes straight back.
    if (dlg.classList.contains('is-closing')) {
      closeRun++;
      dlg.classList.remove('is-closing');
      return;
    }
    if (dlg.open) return;
    returnFocusTo = button;
    root.style.setProperty('--dialog-scrollbar', `${innerWidth - root.clientWidth}px`);
    root.classList.add('dialog-open');
    dlg.showModal();
  }));
  async function closeDialog() {
    if (!dlg.open || dlg.classList.contains('is-closing')) return;
    const run = ++closeRun;
    dlg.classList.add('is-closing');
    // Keep the native modal active until the visual exit finishes.
    const transitions = dlg.getAnimations?.() ?? [];
    if (transitions.length) await Promise.allSettled(transitions.map(animation => animation.finished));
    if (run !== closeRun) return; // re-grabbed during the exit: leave it open
    dlg.close();
  }
  dlg.addEventListener('click', event => {
    // A backdrop press during the exit reverses it instead of stacking a second close.
    if (event.target === dlg && dlg.classList.contains('is-closing')) {
      closeRun++;
      dlg.classList.remove('is-closing');
      return;
    }
    if (event.target === dlg || event.target.closest('[data-close]')) closeDialog();
  });
  dlg.addEventListener('cancel', event => {
    event.preventDefault();
    closeDialog();
  });
  dlg.addEventListener('close', () => {
    dlg.classList.remove('is-closing');
    root.classList.remove('dialog-open');
    root.style.removeProperty('--dialog-scrollbar');
    if (returnFocusTo?.isConnected) {
      const target = !returnFocusTo.closest('[inert]') && returnFocusTo.getClientRects().length
        ? returnFocusTo
        : returnFocusTo.closest('header.site')?.querySelector('.site-menu-toggle');
      target?.focus({ preventScroll: true });
    }
    returnFocusTo = null;
  });
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
  const compact = matchMedia('(max-width: 760px)');
  const targets = document.querySelectorAll(
    'main section > .wrap > :is(h2:not(.vh), p, .about-copy, .tabs, .cgrid, .scores, details), ' +
    'main section > .wrap > :is(.grid, .pricing, .tiles, .review-column) > *'
  );
  const active = new Map();
  const observer = new IntersectionObserver(entries => {
    const groups = new Map();
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reducedMotion.matches || target.contains(document.activeElement)) continue;

      const group = target.parentElement;
      const heading = target.matches('h2');
      const order = groups.get(group) ?? 0;
      groups.set(group, order + 1);
      const delay = heading ? 0 : Math.min(order, 2) * (compact.matches ? 80 : 100);
      const animation = target.animate([
        { opacity: .3, translate: `0 ${compact.matches ? 6 : 12}px` },
        { opacity: 1, translate: '0 0' }
      ], { duration: compact.matches ? 400 : 480, delay, easing: 'cubic-bezier(0, 0, .2, 1)', fill: 'backwards' });
      active.set(target, animation);
      animation.finished.then(() => active.delete(target), () => active.delete(target));
    }
  }, { rootMargin: '0px 0px -16px' });
  targets.forEach(target => observer.observe(target));
  document.addEventListener('focusin', event => {
    for (const [target, animation] of active) {
      if (target.contains(event.target)) animation.cancel();
    }
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) active.forEach(animation => animation.cancel());
  });
}

const tl = document.querySelector('.tl');
if (tl && !reducedMotion.matches && 'IntersectionObserver' in window) {
  const items = [...tl.children];
  let lastReached = -1;
  const observer = new IntersectionObserver(entries => {
    let reached = lastReached;
    for (const entry of entries) {
      if (entry.isIntersecting || entry.boundingClientRect.bottom <= 0) {
        reached = Math.max(reached, items.indexOf(entry.target));
      }
    }
    if (reached === lastReached) return;
    for (const item of items.slice(lastReached + 1, reached + 1)) {
      item.classList.add('on');
      observer.unobserve(item);
    }
    lastReached = reached;
    const progress = reached === items.length - 1 ? 1 : items[reached].offsetTop / tl.offsetHeight;
    tl.style.setProperty('--p', progress);
  }, { rootMargin: '0px 0px -64px' });
  tl.style.setProperty('--p', '0');
  tl.classList.add('is-animated');
  items.forEach(item => observer.observe(item));
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    observer.disconnect();
    tl.classList.remove('is-animated');
    tl.style.removeProperty('--p');
  });
}

const scores = [...document.querySelectorAll('.score[data-count]')];
if (!reducedMotion.matches && scores.length && 'IntersectionObserver' in window) {
  let motionStopped = false;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, intersectionRatio }) => {
      if (intersectionRatio < .6) return;
      observer.unobserve(target);
      const end = Number(target.dataset.count);
      const start = performance.now() + Math.min(scores.indexOf(target), 3) * 90;
      target.textContent = '0';
      function tick(now) {
        if (motionStopped) return;
        const progress = Math.min(1, Math.max(0, (now - start) / 750));
        target.textContent = Math.round(end * (1 - (1 - progress) ** 3));
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }, { threshold: .6 });
  scores.forEach(score => observer.observe(score));
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    motionStopped = true;
    observer.disconnect();
    scores.forEach(score => { score.textContent = score.dataset.count; });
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
