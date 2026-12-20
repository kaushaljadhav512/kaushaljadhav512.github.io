// Charts for the Franka peg-insertion page. All numbers are from the course report (Tables I–II, Sec. III-B).
(function () {
  const { el, css, tooltip } = window.Charts;

  // ---------- 1. Fingertip path error on a held-out friction walk ----------
  const FRICTION = {
    axes: ['x', 'y', 'z'],
    series: [
      { key: 'none', name: 'No friction model', color: '--neutral', vals: [8.7, 3.0, 4.0] },
      { key: 'dz', name: "FORGE's 5 N dead zone", color: '--theirs', vals: [10.6, 7.0, 7.5] },
      { key: 'ours', name: 'Our friction model', color: '--ours', vals: [5.3, 1.4, 3.2] },
    ]
  };

  function drawFriction(host) {
    const svgHost = host.querySelector('.chart');
    svgHost.querySelector('svg')?.remove();
    const W = Math.max(300, svgHost.clientWidth), barH = 14, gap = 2, groupGap = 22, left = 28, right = 44, top = 6;
    const groupH = FRICTION.series.length * (barH + gap) - gap;
    const H = top + FRICTION.axes.length * (groupH + groupGap) + 18;
    const max = 12, sx = v => left + (v / max) * (W - left - right);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'RMS fingertip path error by axis for three friction models' });
    svgHost.prepend(svg);
    const g = el('g', { class: 'grid' }, svg);
    for (let v = 0; v <= max; v += 2) {
      el('line', { x1: sx(v), x2: sx(v), y1: top - 4, y2: H - 18, 'stroke-width': 1 }, g);
      const t = el('text', { x: sx(v), y: H - 2, 'text-anchor': 'middle', class: 'tick' }, svg);
      t.textContent = v === max ? `${v} mm` : v;
    }
    const tt = tooltip(svgHost);
    FRICTION.axes.forEach((ax, i) => {
      const gy = top + i * (groupH + groupGap);
      const lab = el('text', { x: left - 12, y: gy + groupH / 2 + 4, 'text-anchor': 'end', class: 'lbl-strong' }, svg);
      lab.textContent = ax;
      FRICTION.series.forEach((s, j) => {
        const y = gy + j * (barH + gap), v = s.vals[i], x1 = sx(v);
        const w = x1 - left, r = Math.min(4, w / 2);
        // square at the baseline, rounded at the data end
        el('path', { d: `M${left},${y}H${x1 - r}Q${x1},${y} ${x1},${y + r}V${y + barH - r}Q${x1},${y + barH} ${x1 - r},${y + barH}H${left}Z`, fill: css(s.color) }, svg);
        const t = el('text', { x: x1 + 6, y: y + barH - 3 }, svg);
        t.textContent = v.toFixed(1);
        if (s.key === 'ours') t.setAttribute('class', 'lbl-strong');
        const hit = el('rect', { x: left, y: y - 1, width: W - left - right + 40, height: barH + 2, fill: 'transparent' }, svg);
        const show = ev => {
          const r = svgHost.getBoundingClientRect();
          const cx = (ev.clientX ?? (r.left + (x1 / W) * r.width)) - r.left, cy = (ev.clientY ?? (r.top + (y / H) * r.height)) - r.top;
          const rows = FRICTION.series.map(q => `<div class="tt-r"><i class="k" style="border-color:${css(q.color)}"></i>${q.name}<b>${q.vals[i].toFixed(1)} mm</b></div>`).join('');
          tt.show(`<div class="tt-h">${ax} axis, RMS path error</div>${rows}`, cx, cy);
        };
        hit.addEventListener('pointermove', show);
        hit.addEventListener('pointerleave', tt.hide);
      });
    });
    el('line', { x1: left, x2: left, y1: top - 4, y2: H - 18, class: 'axis', 'stroke-width': 1 }, svg);
  }

  // ---------- 2. Success rate by hole-estimate error band ----------
  const BANDS = ['0–1', '1–2.5', '2.5–5', '5–7.5', '7.5–10', '10–15'];
  const SUCCESS = [
    { name: 'Our friction model, robot', short: 'Ours · robot', color: '--ours', dash: false, n: 60, vals: [85, 85, 87, 77, 50, 27] },
    { name: 'Our friction model, sim', short: 'Ours · sim', color: '--ours', dash: true, vals: [99.5, 97.9, 84.1, 54.0, 26.8, 8.9] },
    { name: "FORGE's dead zone, robot", short: 'Dead zone · robot', color: '--theirs', dash: false, n: 60, vals: [55, 67, 63, 53, 38, 27] },
    { name: "FORGE's dead zone, sim", short: 'Dead zone · sim', color: '--theirs', dash: true, vals: [85.3, 84.7, 64.0, 36.6, 15.0, 6.5] },
  ];
  // 95% Wilson interval for the 60 real trials per band (computed from the reported rate, not simulated).
  function wilson(pct, n) {
    const p = pct / 100, z = 1.96, d = 1 + z * z / n;
    const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
    return [Math.max(0, c - h) * 100, Math.min(1, c + h) * 100];
  }

  function drawSuccess(host) {
    const svgHost = host.querySelector('.chart');
    svgHost.querySelector('svg')?.remove();
    const W = Math.max(300, svgHost.clientWidth), H = Math.round(Math.min(380, Math.max(280, W * 0.45))), L = 44, R = 16, T = 12, B = 44;
    const sx = i => L + (i + 0.5) * (W - L - R) / BANDS.length;
    const sy = v => T + (1 - v / 100) * (H - T - B);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Insertion success by hole-estimate error band, robot and simulation, for both policies' });
    svgHost.prepend(svg);
    const g = el('g', { class: 'grid' }, svg);
    [0, 25, 50, 75, 100].forEach(v => {
      el('line', { x1: L, x2: W - R, y1: sy(v), y2: sy(v), 'stroke-width': 1 }, g);
      const t = el('text', { x: L - 8, y: sy(v) + 4, 'text-anchor': 'end', class: 'tick' }, svg);
      t.textContent = v === 100 ? '100%' : v;
    });
    el('line', { x1: L, x2: W - R, y1: sy(0), y2: sy(0), class: 'axis', 'stroke-width': 1 }, svg);
    BANDS.forEach((b, i) => { const t = el('text', { x: sx(i), y: H - B + 20, 'text-anchor': 'middle', class: 'tick' }, svg); t.textContent = b; });
    const xl = el('text', { x: L + (W - L - R) / 2, y: H - 6, 'text-anchor': 'middle' }, svg);
    xl.textContent = 'Hole-estimate error band (mm, 3D)';

    // CI bands for the robot series
    SUCCESS.filter(s => s.n).forEach(s => {
      const lo = s.vals.map(v => wilson(v, s.n)[0]), hi = s.vals.map(v => wilson(v, s.n)[1]);
      const d = hi.map((v, i) => `${i ? 'L' : 'M'}${sx(i)},${sy(v)}`).join('') + lo.map((v, i) => `L${sx(lo.length - 1 - i)},${sy(lo[lo.length - 1 - i])}`).join('') + 'Z';
      el('path', { d, fill: css(s.color), opacity: 0.10 }, svg);
    });
    SUCCESS.forEach(s => {
      const d = s.vals.map((v, i) => `${i ? 'L' : 'M'}${sx(i)},${sy(v)}`).join('');
      el('path', { d, fill: 'none', stroke: css(s.color), 'stroke-width': 2, 'stroke-dasharray': s.dash ? '5 4' : '', 'stroke-linejoin': 'round', opacity: s.dash ? 0.85 : 1 }, svg);
    });
    SUCCESS.filter(s => !s.dash).forEach(s => s.vals.forEach((v, i) => el('circle', { cx: sx(i), cy: sy(v), r: 4, fill: css(s.color), stroke: css('--surface'), 'stroke-width': 2 }, svg)));

    // two selective direct labels on the robot lines
    const lab = (x, y, text, color, anchor = 'start') => {
      el('rect', { x: anchor === 'start' ? x : x - 10, y: y - 9, width: 10, height: 10, rx: 3, fill: css(color) }, svg);
      const t = el('text', { x: anchor === 'start' ? x + 15 : x - 15, y: y, 'text-anchor': anchor, class: 'lbl-strong' }, svg);
      t.textContent = text;
    };
    if (W >= 560) {
      lab(sx(3) + 12, sy(80), 'Our friction model (robot)', '--ours');
      lab(sx(0) + 14, sy(44), "FORGE's dead zone (robot)", '--theirs');
    }

    // crosshair + tooltip per band
    const cross = el('line', { y1: T, y2: H - B, stroke: css('--axis'), 'stroke-width': 1, opacity: 0 }, svg);
    const tt = tooltip(svgHost);
    const step = (W - L - R) / BANDS.length;
    BANDS.forEach((b, i) => {
      const hit = el('rect', { x: L + i * step, y: T, width: step, height: H - T - B, fill: 'transparent', tabindex: 0, 'aria-label': `${b} mm band` }, svg);
      const show = ev => {
        cross.setAttribute('x1', sx(i)); cross.setAttribute('x2', sx(i)); cross.setAttribute('opacity', 1);
        const r = svgHost.getBoundingClientRect();
        const px = (sx(i) / W) * r.width, py = ev && ev.clientY ? ev.clientY - r.top : r.height * 0.3;
        const rows = SUCCESS.map(s => `<div class="tt-r"><i class="k${s.dash ? ' dash' : ''}" style="border-color:${css(s.color)}"></i>${s.short}<b>${s.vals[i]}%</b></div>`).join('');
        tt.show(`<div class="tt-h">${b} mm error</div>${rows}<div class="tt-r" style="margin-top:4px;font-size:.75rem">Robot: 60 trials · sim: 1000 episodes</div>`, px, py);
      };
      const hide = () => { cross.setAttribute('opacity', 0); tt.hide(); };
      hit.addEventListener('pointermove', show); hit.addEventListener('pointerleave', hide);
      hit.addEventListener('focus', () => show()); hit.addEventListener('blur', hide);
    });
  }

  const draw = () => {
    const a = document.getElementById('chart-friction'); if (a) drawFriction(a);
    const b = document.getElementById('chart-success'); if (b) drawSuccess(b);
  };
  window.Charts.register(draw);
})();
