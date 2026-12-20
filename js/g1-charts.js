// Chart for the G1 page: feet-only climb success by stair pitch (64 simulated robots per level).
(function () {
  const { el, text, css, tooltip, row, canvas, pos, register } = window.Charts;

  // Levels of the 24-level curriculum whose pitch is recorded. L15–L19 (between 38° and 63.9°) also
  // climbed 64/64 but their exact pitches aren't recorded, so they are not plotted.
  const PTS = [
    { lvl: 'L3', deg: 14.9, ok: 58 },
    { lvl: 'L11', deg: 38.0, ok: 64 },
    { lvl: 'L20', deg: 63.9, ok: 64 },
    { lvl: 'L21', deg: 65.1, ok: 62 },
    { lvl: 'L22', deg: 66.25, ok: 56, note: 'ship stair, shallowest' },
    { lvl: 'L23', deg: 70.0, ok: 14, note: 'ship stair, steepest' },
  ];

  function draw(host) {
    const L = 44, R = 20, T = 14, B = 44;
    const { svg, W, H, box } = canvas(host, w => Math.round(Math.min(320, Math.max(250, w * 0.4))), 'Climb success by stair pitch');
    const sx = d => L + (d - 10) / (72 - 10) * (W - L - R);
    const sy = v => T + (1 - v / 100) * (H - T - B);
    const g = el('g', { class: 'grid' }, svg);
    [0, 25, 50, 75, 100].forEach(v => {
      el('line', { x1: L, x2: W - R, y1: sy(v), y2: sy(v), 'stroke-width': 1 }, g);
      text(svg, L - 8, sy(v) + 4, v === 100 ? '100%' : v, { 'text-anchor': 'end', class: 'tick' });
    });
    [10, 20, 30, 40, 50, 60, 70].forEach(d => text(svg, sx(d), H - B + 20, d + '°', { 'text-anchor': 'middle', class: 'tick' }));
    text(svg, L + (W - L - R) / 2, H - 6, 'Stair pitch', { 'text-anchor': 'middle' });
    // ship-stair band
    el('rect', { x: sx(66), y: T, width: sx(70) - sx(66), height: H - T - B, fill: css('--theirs'), opacity: 0.10 }, svg);
    text(svg, sx(66) - 8, sy(6), 'Ship stair 66–70° →', { 'text-anchor': 'end', class: 'lbl-strong' });
    const c = css('--ours');
    el('path', { d: PTS.map((p, i) => `${i ? 'L' : 'M'}${sx(p.deg)},${sy(p.ok / 64 * 100)}`).join(''), fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
    const tt = tooltip(box);
    PTS.forEach(p => {
      const x = sx(p.deg), y = sy(p.ok / 64 * 100);
      el('circle', { cx: x, cy: y, r: 4.5, fill: c, stroke: css('--surface'), 'stroke-width': 2 }, svg);
      if (p.deg >= 66) text(svg, x + (p.deg === 70 ? -8 : 8), y + (p.deg === 70 ? 4 : 16), `${p.ok}/64`, { 'text-anchor': p.deg === 70 ? 'end' : 'start', class: 'lbl-strong' });
      const hit = el('circle', { cx: x, cy: y, r: 14, fill: 'transparent', tabindex: 0, 'aria-label': `${p.deg}°: ${p.ok} of 64` }, svg);
      const show = ev => {
        const [px, py] = pos(box, ev, x, y);
        tt.show(`<div class="tt-h">${p.lvl} · ${p.deg}°${p.note ? ' · ' + p.note : ''}</div>` + row(c, 'Reached the platform', `${p.ok}/64`), px, py);
      };
      hit.addEventListener('pointermove', show); hit.addEventListener('pointerleave', tt.hide);
      hit.addEventListener('focus', () => show()); hit.addEventListener('blur', tt.hide);
    });
  }

  register(() => { const h = document.getElementById('chart-pitch'); if (h) draw(h); });
})();
