// Theme toggle: stamps data-theme on <html>; the head snippet applies a saved choice before paint.
(function () {
  const root = document.documentElement;
  const btn = document.querySelector('.theme-toggle');
  const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const paint = () => {
    if (!btn) return;
    btn.innerHTML = isDark() ? sun : moon;
    btn.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  };
  btn && btn.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    paint();
    document.dispatchEvent(new CustomEvent('themechange'));
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { paint(); document.dispatchEvent(new CustomEvent('themechange')); });
  paint();
})();

// Silent loops: play only while on screen; with reduced motion, show controls and don't autoplay.
(function () {
  const vids = document.querySelectorAll('video[data-loop]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  vids.forEach(v => { v.muted = true; v.loop = true; v.playsInline = true; if (reduce) v.controls = true; });
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => { v.controls = true; }); }
      else v.pause();
    });
  }, { threshold: 0.35 });
  vids.forEach(v => io.observe(v));
})();

// YouTube: load the player only on click (no third-party requests until then).
document.querySelectorAll('button.yt[data-yt]').forEach(b => {
  b.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.yt + '?autoplay=1&rel=0';
    f.title = b.getAttribute('aria-label') || 'Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    const box = document.createElement('div');
    box.className = 'yt';
    box.appendChild(f);
    b.replaceWith(box);
    f.focus();
  }, { once: true });
});
