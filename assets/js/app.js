const dlg = document.getElementById('dlg');
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => {
  dlg.dataset.mode = b.dataset.open;
  dlg.querySelector('h2').textContent = b.dataset.open === 'signup' ? 'Записаться' : 'Написать мне';
  dlg.showModal();
}));
dlg.addEventListener('click', e => {
  if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
});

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
