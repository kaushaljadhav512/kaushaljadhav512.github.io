// Charts for the Diffusion Planner page. Numbers are from the final report (Tables 2, 3 and 11).
(function () {
  const { el, text, css, tooltip, row, canvas, pos, register } = window.Charts;

  const SEL = {
    vanilla: { name: 'Vanilla Diffusion Planner', short: 'Vanilla planner', color: '--neutral' },
    pdm: { name: 'PDM+SL (rule-based)', short: 'PDM+SL (rules)', color: '--theirs' },
    ours: { name: 'Learned verifier', short: 'Learned verifier', color: '--ours' },
  };

  // ---------- 1. Closed-loop score, full Test14-hard, mean ± sd over 3 seeds ----------
  const RESULTS = {
    nr: { title: 'Non-reactive traffic', domain: [72.5, 77.5], rows: [
      { k: 'vanilla', cls: 75.16, sd: 0.26, coll: 87.2, ttc: 77.5, route: 89.7 },
      { k: 'pdm', cls: 75.90, sd: 0.20, coll: 87.0, ttc: 77.9, route: 91.3, ms: 30.6 },
      { k: 'ours', cls: 76.26, sd: 0.53, coll: 88.2, ttc: 78.7, route: 88.4, ms: 4.27 },
    ] },
    r: { title: 'Reactive traffic', domain: [67.5, 72.5], rows: [
      { k: 'vanilla', cls: 68.73, sd: 0.11, coll: 86.7, ttc: 79.8, route: 76.7 },
      { k: 'pdm', cls: 71.95, sd: 0.53, coll: 87.0, ttc: 80.4, route: 80.5, ms: 30.6 },
      { k: 'ours', cls: 69.82, sd: 0.91, coll: 87.2, ttc: 80.4, route: 76.3, ms: 4.27 },
    ] },
  };

  function drawDots(host, key) {
    const D = RESULTS[key];
    const rowH = 40, T = 8, B = 30, L = 128, R = 64;
    const { svg, W, H, box } = canvas(host, T + D.rows.length * rowH + B, `${D.title}: closed-loop score by selector`);
    const [lo, hi] = D.domain;
    const sx = v => L + (v - lo) / (hi - lo) * (W - L - R);
    const g = el('g', { class: 'grid' }, svg);
    for (let v = lo; v <= hi + 1e-9; v += 1) {
      el('line', { x1: sx(v), x2: sx(v), y1: T, y2: H - B + 4, 'stroke-width': 1 }, g);
      text(svg, sx(v), H - 8, v.toFixed(1).replace('.0', '') + (v + 1 > hi ? ' CLS' : ''), { 'text-anchor': 'middle', class: 'tick' });
    }
    const tt = tooltip(box);
    D.rows.forEach((r, i) => {
      const y = T + i * rowH + rowH / 2, s = SEL[r.k], c = css(s.color);
      text(svg, L - 14, y + 4, s.short, { 'text-anchor': 'end', class: r.k === 'ours' ? 'lbl-strong' : '' });
      el('line', { x1: sx(r.cls - r.sd), x2: sx(r.cls + r.sd), y1: y, y2: y, stroke: c, 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
      [r.cls - r.sd, r.cls + r.sd].forEach(v => el('line', { x1: sx(v), x2: sx(v), y1: y - 5, y2: y + 5, stroke: c, 'stroke-width': 2, 'stroke-linecap': 'round' }, svg));
      el('circle', { cx: sx(r.cls), cy: y, r: 6, fill: c, stroke: css('--surface'), 'stroke-width': 2 }, svg);
      text(svg, sx(r.cls + r.sd) + 10, y + 4, r.cls.toFixed(2), { class: r.k === 'ours' ? 'lbl-strong' : '' });
      const hit = el('rect', { x: 0, y: y - rowH / 2, width: W, height: rowH, fill: 'transparent', tabindex: 0, 'aria-label': `${s.name}: ${r.cls}` }, svg);
      const show = ev => {
        const [px, py] = pos(box, ev, sx(r.cls), y);
        tt.show(`<div class="tt-h">${s.name}</div>` +
          row(c, 'Closed-loop score', `${r.cls.toFixed(2)} ± ${r.sd.toFixed(2)}`) +
          row(css('--line-2'), 'No at-fault collision', r.coll + '%') +
          row(css('--line-2'), 'TTC compliance', r.ttc + '%') +
          row(css('--line-2'), 'Route progress', r.route + '%') +
          (r.ms ? row(css('--line-2'), 'Selection time', r.ms + ' ms') : ''), px, py);
      };
      hit.addEventListener('pointermove', show); hit.addEventListener('pointerleave', tt.hide);
      hit.addEventListener('focus', () => show()); hit.addEventListener('blur', tt.hide);
    });
  }

  // ---------- 2. Median selection time by candidate count (RTX 5080) ----------
  const SPEED = { ks: [4, 16, 64], pdm: [16.8, 30.6, 88.3], ours: [4.07, 4.27, 5.24] };

  function drawSpeed(host) {
    const barH = 14, gap = 2, groupGap = 20, L = 56, R = 56, T = 4, B = 26;
    const groupH = 2 * barH + gap;
    const { svg, W, H, box } = canvas(host, T + SPEED.ks.length * (groupH + groupGap) - groupGap + B + 8, 'Selection time by number of candidates');
    const max = 90, sx = v => L + v / max * (W - L - R);
    const g = el('g', { class: 'grid' }, svg);
    for (let v = 0; v <= max; v += 15) {
      el('line', { x1: sx(v), x2: sx(v), y1: T, y2: H - B, 'stroke-width': 1 }, g);
      text(svg, sx(v), H - 6, v + (v === max ? ' ms' : ''), { 'text-anchor': 'middle', class: 'tick' });
    }
    const tt = tooltip(box);
    SPEED.ks.forEach((k, i) => {
      const gy = T + i * (groupH + groupGap);
      text(svg, L - 12, gy + groupH / 2 + 4, `K = ${k}`, { 'text-anchor': 'end', class: 'lbl-strong' });
      [['pdm', SPEED.pdm[i]], ['ours', SPEED.ours[i]]].forEach(([key, v], j) => {
        const y = gy + j * (barH + gap), x1 = sx(v), r = Math.min(4, (x1 - L) / 2);
        el('path', { d: `M${L},${y}H${x1 - r}Q${x1},${y} ${x1},${y + r}V${y + barH - r}Q${x1},${y + barH} ${x1 - r},${y + barH}H${L}Z`, fill: css(SEL[key].color) }, svg);
        text(svg, x1 + 6, y + barH - 3, v.toFixed(v < 10 ? 2 : 1), { class: key === 'ours' ? 'lbl-strong' : '' });
      });
      const hit = el('rect', { x: 0, y: gy - 2, width: W, height: groupH + 4, fill: 'transparent' }, svg);
      hit.addEventListener('pointermove', ev => {
        const [px, py] = pos(box, ev, 0, gy);
        tt.show(`<div class="tt-h">${k} candidates</div>` + row(css(SEL.pdm.color), 'PDM+SL (rules)', SPEED.pdm[i] + ' ms') +
          row(css(SEL.ours.color), 'Learned verifier', SPEED.ours[i] + ' ms') +
          row(css('--line-2'), 'Speed-up', (SPEED.pdm[i] / SPEED.ours[i]).toFixed(1) + '×'), px, py);
      });
      hit.addEventListener('pointerleave', tt.hide);
    });
    el('line', { x1: L, x2: L, y1: T, y2: H - B, class: 'axis', 'stroke-width': 1 }, svg);
  }

  // ---------- 3. Candidate-count sweep, non-reactive screening set, 3 seeds ----------
  const KS = [4, 8, 16, 32, 64];
  const SWEEP = [
    { k: 'first', name: 'First sample', color: '--neutral', m: [74.95, 75.18, 75.13, 74.89, 75.32], sd: [1.09, 0.81, 0.68, 0.91, 1.67] },
    { k: 'pdm', name: 'PDM+SL (rules)', color: '--theirs', m: [77.09, 77.60, 78.52, 79.14, 79.35], sd: [0.30, 0.76, 0.51, 0.67, 0.09] },
    { k: 'ours', name: 'Learned verifier', color: '--ours', m: [77.90, 77.17, 77.45, 76.61, 76.97], sd: [1.08, 1.85, 1.96, 2.29, 1.03] },
  ];

  function drawSweep(host) {
    const L = 40, R = 128, T = 12, B = 40;
    const { svg, W, H, box } = canvas(host, w => Math.round(Math.min(340, Math.max(260, w * 0.42))), 'Closed-loop score by number of candidates');
    const lo = 72, hi = 82;
    const sx = i => L + i / (KS.length - 1) * (W - L - R);
    const sy = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const g = el('g', { class: 'grid' }, svg);
    for (let v = lo; v <= hi; v += 2) {
      el('line', { x1: L, x2: W - R, y1: sy(v), y2: sy(v), 'stroke-width': 1 }, g);
      text(svg, L - 8, sy(v) + 4, v, { 'text-anchor': 'end', class: 'tick' });
    }
    KS.forEach((k, i) => text(svg, sx(i), H - B + 20, k, { 'text-anchor': 'middle', class: 'tick' }));
    text(svg, L + (W - L - R) / 2, H - 4, 'Candidates per planning step (K)', { 'text-anchor': 'middle' });
    SWEEP.forEach(s => {
      const up = s.m.map((v, i) => `${i ? 'L' : 'M'}${sx(i)},${sy(v + s.sd[i])}`).join('');
      const dn = s.m.map((v, i) => [i, v - s.sd[i]]).reverse().map(([i, v]) => `L${sx(i)},${sy(v)}`).join('');
      el('path', { d: up + dn + 'Z', fill: css(s.color), opacity: 0.09 }, svg);
    });
    SWEEP.forEach(s => {
      const c = css(s.color);
      el('path', { d: s.m.map((v, i) => `${i ? 'L' : 'M'}${sx(i)},${sy(v)}`).join(''), fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
      s.m.forEach((v, i) => el('circle', { cx: sx(i), cy: sy(v), r: 4, fill: c, stroke: css('--surface'), 'stroke-width': 2 }, svg));
      const last = s.m[s.m.length - 1];
      el('rect', { x: W - R + 10, y: sy(last) - 5, width: 10, height: 10, rx: 3, fill: c }, svg);
      text(svg, W - R + 25, sy(last) + 4, s.name, { class: s.k === 'ours' ? 'lbl-strong' : '' });
    });
    const cross = el('line', { y1: T, y2: H - B, stroke: css('--axis'), 'stroke-width': 1, opacity: 0 }, svg);
    const tt = tooltip(box);
    const step = (W - L - R) / (KS.length - 1);
    KS.forEach((k, i) => {
      const hit = el('rect', { x: sx(i) - step / 2, y: T, width: step, height: H - T - B, fill: 'transparent', tabindex: 0, 'aria-label': `K = ${k}` }, svg);
      const show = ev => {
        cross.setAttribute('x1', sx(i)); cross.setAttribute('x2', sx(i)); cross.setAttribute('opacity', 1);
        const [, py] = pos(box, ev, 0, H * 0.3);
        tt.show(`<div class="tt-h">K = ${k}</div>` + SWEEP.map(s => row(css(s.color), s.name, `${s.m[i].toFixed(2)} ± ${s.sd[i].toFixed(2)}`)).join(''), sx(i), py);
      };
      const hide = () => { cross.setAttribute('opacity', 0); tt.hide(); };
      hit.addEventListener('pointermove', show); hit.addEventListener('pointerleave', hide);
      hit.addEventListener('focus', () => show()); hit.addEventListener('blur', hide);
    });
  }

  register(() => {
    const nr = document.getElementById('chart-nr'); if (nr) drawDots(nr, 'nr');
    const r = document.getElementById('chart-r'); if (r) drawDots(r, 'r');
    const sp = document.getElementById('chart-speed'); if (sp) drawSpeed(sp);
    const k = document.getElementById('chart-k'); if (k) drawSweep(k);
  });
})();
