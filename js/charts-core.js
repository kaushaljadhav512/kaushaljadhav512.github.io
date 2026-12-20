// Shared helpers for the hand-built SVG charts. Charts draw at the container's pixel width,
// read colors from CSS custom properties, and redraw on theme change and resize.
window.Charts = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const text = (parent, x, y, str, attrs = {}) => { const t = el('text', Object.assign({ x, y }, attrs), parent); t.textContent = str; return t; };
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function tooltip(host) {
    let t = host.querySelector('.tooltip');
    if (!t) { t = document.createElement('div'); t.className = 'tooltip'; t.setAttribute('role', 'status'); host.appendChild(t); }
    return {
      show(html, x, y) {
        t.innerHTML = html; t.classList.add('on');
        const w = t.offsetWidth, hw = host.clientWidth;
        let left = x + 14; if (left + w > hw) left = x - w - 14; if (left < 0) left = 0;
        t.style.left = left + 'px'; t.style.top = Math.max(0, y - 20) + 'px';
      },
      hide() { t.classList.remove('on'); }
    };
  }
  const row = (color, label, value, dash) =>
    `<div class="tt-r"><i class="k${dash ? ' dash' : ''}" style="border-color:${color}"></i>${label}<b>${value}</b></div>`;

  // Fresh SVG of the container's width; returns {svg, W}.
  function canvas(host, H, label) {
    const box = host.querySelector('.chart');
    box.querySelector('svg')?.remove();
    const W = Math.max(300, box.clientWidth);
    const h = typeof H === 'function' ? H(W) : H;
    const svg = el('svg', { viewBox: `0 0 ${W} ${h}`, width: W, height: h, role: 'img', 'aria-label': label });
    box.prepend(svg);
    return { svg, W, H: h, box };
  }
  // Event position inside the chart box (falls back to a point for keyboard focus).
  function pos(box, ev, fx, fy) {
    const r = box.getBoundingClientRect();
    return ev && ev.clientX ? [ev.clientX - r.left, ev.clientY - r.top] : [fx, fy];
  }

  function register(draw) {
    draw();
    document.addEventListener('themechange', draw);
    let lastW = 0, raf = 0;
    new ResizeObserver(entries => {
      const w = entries[0].contentRect.width;
      if (Math.abs(w - lastW) < 2) return; lastW = w;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
    }).observe(document.querySelector('main'));
  }

  return { el, text, css, tooltip, row, canvas, pos, register };
})();
