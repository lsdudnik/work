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
    if (returnFocusTo?.isConnected) returnFocusTo.focus({ preventScroll: true });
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

// exam scores count up once, when they come into view
document.querySelectorAll('[data-count]').forEach((el, i) => {
  if (calm) return;
  const end = +el.dataset.count;
  el.textContent = '0';
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    const t0 = performance.now() + i * 120;
    const tick = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1100));
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: .6 }).observe(el);
});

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
