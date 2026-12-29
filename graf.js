'use strict';
// Graf baki dan jadualnya, dari index.html yang asal.
let hover = null;
const pen = document.createElement('canvas').getContext('2d');
function textWidth(s, weight) {
  pen.font = `${weight || 400} 14px ${getComputedStyle(document.body).fontFamily}`;
  return pen.measureText(s).width;
}
// Jangkaan Simpanan setiap hari dari hari ini, peraturan sama dengan amaran (lowSpells).
function ahead(t) {
  const from = t < PLAN.first ? PLAN.first : t, out = [];
  let v = balances(from).simpanan;
  for (const b of BILLS) if (b.d <= from && !S.paid[b.id]) v -= b.c;
  for (let d = from; d < END; d = addDays(d, 1)) {
    if (d > from) {
      for (const x of AUTO) if (x.d === d) v += x.c;
      for (const b of BILLS) if (b.d === d && !S.paid[b.id]) v -= b.c;
    }
    out.push(v);
  }
  return out;
}
function renderChart() {
  const box = $('chart'), W = box.clientWidth;
  if (!W) return;
  const t = today(), H = W < 600 ? 196 : W < 900 ? 260 : 288, T = 8, B = 22;
  const n = diff(PLAN.first, END), days = Array.from({ length: n + 1 }, (_, i) => addDays(PLAN.first, i));
  const plan = days.map(planned), real = days.filter(d => d <= t).map(balances), next = ahead(t), from = days.length - 1 - next.length;
  const all = plan.concat(real).flatMap(p => [p.simpanan, p.kunci]).concat(next);
  const max = Math.max(...all) * 1.04, low = Math.min(0, ...all);
  const x = i => i / (PLAN.weeks.length * 7) * W, y = v => T + (max - v) / (max - low) * (H - T - B);
  const line = (vals, i0 = 0) => vals.map((v, i) => i ? `H${x(i0 + i).toFixed(1)}V${y(v).toFixed(1)}` : `M${x(i0).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const area = (vals, i0, end) => `${line(vals, i0)}H${x(end).toFixed(1)}V${y(0).toFixed(1)}H${x(i0).toFixed(1)}Z`;
  const lowest = t < END ? lowSpells(t).min : null;
  const s = svg('svg', { height: H, viewBox: `0 0 ${W} ${H}`, tabindex: 0, role: 'img', 'aria-label': 'Graf baki Simpanan dan Kunci, plan dan sebenar. Guna anak panah kiri dan kanan untuk lihat setiap hari.' + (lowest ? ` Simpanan paling rendah dijangka ${rm(lowest.v)} pada ${dm(lowest.d)}.` : '') });
  const txt = (X, Y, str, o) => svg('text', { x: X, y: Y, 'font-size': 14, fill: 'var(--hero-2)', ...o }, str);
  const C = { simpanan: 'var(--l-simpanan)', kunci: 'var(--l-kunci)' };
  if (next.length) s.append(svg('path', { d: area(next, from, n), fill: 'var(--ahead)', class: 'ahead' }));
  if (real.length) s.append(svg('path', { d: area(real.map(p => p.simpanan), 0, Math.min(n, real.length - 1)), fill: 'var(--land)' }));
  days.forEach((d, i) => { if (d.endsWith('-01')) s.append(txt(Math.max(x(i), textWidth(dm(d)) / 2 + 1), H - 5, dm(d), { 'text-anchor': 'middle' })); });
  s.append(svg('line', { x1: 0, x2: W, y1: y(0), y2: y(0), stroke: 'var(--next)', 'shape-rendering': 'crispEdges' }),
    svg('line', { x1: 0, x2: W, y1: y(LOW), y2: y(LOW), stroke: 'var(--l-low)', 'shape-rendering': 'crispEdges' }));
  for (const k in C) s.append(svg('path', { d: line(plan.map(p => p[k])), fill: 'none', stroke: C[k], 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
  if (real.length) for (const k in C) {
    s.append(svg('path', { d: line(real.map(p => p[k])), fill: 'none', stroke: C[k], 'stroke-width': 2.5, 'stroke-linejoin': 'round' }),
      svg('circle', { cx: Math.max(5, x(real.length - 1)), cy: y(real[real.length - 1][k]), r: 4, fill: C[k] }));
  }
  // Cari tempat kosong untuk label: jauh dari semua garis, dekat dengan bendanya sendiri.
  const lines = Object.keys(C).flatMap(k => [plan, real].filter(a => a.length).map(a => ({ k, i0: 0, ys: a.map(p => y(p[k])) })));
  if (next.length) lines.push({ k: 'simpanan', i0: from, ys: next.map(y) });
  const reach = (l, x0, x1) => {
    const at = X => X / x(1) - l.i0;
    const part = l.ys.slice(Math.max(0, Math.floor(at(x0))), Math.max(0, Math.ceil(at(x1)) + 1));
    return part.length ? [Math.min(...part), Math.max(...part)] : null;
  };
  const lx = lowest && x(diff(PLAN.first, lowest.d)), ly = lowest && y(lowest.v);
  let tag = null;   // ruang label titik terendah
  if (lowest) {
    const text = `${dm(lowest.d)}, ${rm(lowest.v)}`, w = textWidth(text, 600), x0 = Math.max(2, Math.min(W - w - 2, lx - w / 2)), x1 = x0 + w;
    for (let top = T; top + 14 < H - B - 2; top += 4) {
      const bottom = top + 14;
      if (top < ly + 8 && bottom > ly - 8) continue;
      const cuts = lines.filter(l => { const r = reach(l, x0, x1); return r && r[0] < bottom + 3 && r[1] > top - 3; }).length
        + (y(LOW) > top - 3 && y(LOW) < bottom + 3);
      const score = cuts * 200 + Math.abs(top + 7 - ly);
      if (!tag || score < tag.score) tag = { score, text, x0, x1, top, bottom };
    }
    if (tag) s.append(svg('line', { x1: lx, x2: lx, y1: ly, y2: tag.top > ly ? tag.top : tag.bottom + 2, stroke: 'var(--gold)' }));
    s.append(svg('circle', { cx: lx, cy: ly, r: 5, fill: 'var(--gold)', stroke: 'var(--hero)', 'stroke-width': 2, class: 'low-point' }));
    if (tag) s.append(txt((tag.x0 + tag.x1) / 2, tag.bottom - 2, tag.text, { 'font-weight': 600, 'text-anchor': 'middle', fill: 'var(--gold)', stroke: 'var(--hero)', 'stroke-width': 3, 'paint-order': 'stroke', class: 'low-label' }));
  }
  const names = [];
  for (const [k, name, fill] of [['simpanan', 'Simpanan', 'var(--ink)'], ['kunci', 'Kunci', 'var(--n-kunci)']]) {
    const half = textWidth(name, 600) / 2 + 4;
    let best = null;
    for (let i = 0; i <= n; i++) {
      const cx = x(i), x0 = cx - half, x1 = cx + half;
      if (x0 < 0 || x1 > W) continue;
      const near = lines.map(l => ({ k: l.k, r: reach(l, x0 - 6, x1 + 6) })).filter(o => o.r), own = near.filter(o => o.k === k);
      const hi = Math.min(...own.map(o => o.r[0])), lo = Math.max(...own.map(o => o.r[1]));
      for (const top of [hi - 20, lo + 7]) {
        const bottom = top + 14;
        if (top < 0 || bottom > H - B - 2) continue;
        if (y(LOW) > top - 3 && y(LOW) < bottom + 3) continue;
        if (tag && tag.x0 < x1 + 6 && tag.x1 > x0 - 6 && tag.top < bottom + 4 && tag.bottom > top - 4) continue;
        if (lowest && lx > x0 - 4 && lx < x1 + 4) continue;
        if (names.some(o => o.x0 < x1 + 6 && o.x1 > x0 - 6 && o.top < bottom + 4 && o.bottom > top - 4)) continue;
        // Garis akaun lain tak boleh melintas, dan nama mesti lebih dekat dengan garisnya sendiri.
        const other = near.filter(o => o.k !== k);
        if (other.some(o => o.r[1] > top - 3 && o.r[0] < bottom + 3)) continue;
        const gap = Math.min(99, ...other.map(o => Math.max(o.r[0] - bottom, top - o.r[1])));
        const score = Math.abs(y(plan[i][k]) - (top + 7)) + Math.max(0, 14 - gap) * 4 + Math.abs(i / n - 0.4) * 8;
        if (!best || score < best.score) best = { score, cx, x0, x1, top, bottom };
      }
    }
    if (best) { names.push(best); s.append(txt(best.cx, best.bottom - 2, name, { 'font-weight': 600, 'text-anchor': 'middle', fill, class: 'line-name' })); }
  }

  const cross = svg('line', { y1: T, y2: H - B, stroke: 'var(--ink)', visibility: 'hidden' });
  const tip = el('div', { id: 'tip', hidden: true });
  s.append(cross);
  function show(i) {
    hover = i;
    if (i == null) { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; return; }
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
    const row = (cls, v, name) => el('div', {}, el('i', { className: 'key ' + cls }), el('b', {}, rm(v)), el('span', {}, name));
    tip.replaceChildren(el('div', {}, `${dayName(days[i])}, ${dm(days[i])}`),
      ...(real[i] ? [row('s', real[i].simpanan, 'Simpanan'), row('k', real[i].kunci, 'Kunci')] : []),
      row('s dash', plan[i].simpanan, 'Simpanan (plan)'), row('k dash', plan[i].kunci, 'Kunci (plan)'));
    tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(W - w, x(i) < W / 2 ? x(i) + 12 : x(i) - w - 12)) + 'px';
  }
  const at = e => show(Math.max(0, Math.min(n, Math.round((e.clientX - s.getBoundingClientRect().left) / x(1)))));
  s.addEventListener('pointermove', at); s.addEventListener('pointerdown', at);
  s.addEventListener('pointerleave', () => show(null));
  s.addEventListener('blur', () => show(null));
  s.addEventListener('keydown', e => {
    const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!m) return;
    e.preventDefault();
    show(Math.max(0, Math.min(n, (hover ?? Math.max(0, real.length - 1)) + m)));
  });
  box.replaceChildren(s, tip);
}
function renderTable(t) {
  const dates = [...new Set([PLAN.first, ...PLAN.tx.map(x => x.d), ...PLAN.weeks.map(w => w.s), END])].sort();
  const row = (tag, ...c) => el('tr', {}, ...c.map(v => el(tag, tag === 'th' ? { scope: 'col' } : {}, v)));
  $('table').replaceChildren(
    el('thead', {}, row('th', 'Tarikh', 'Simpanan plan', 'Simpanan sebenar', 'Kunci plan', 'Kunci sebenar')),
    el('tbody', {}, ...dates.map(d => {
      const p = planned(d), r = d <= t ? balances(d) : null;
      return row('td', dm(d), rm(p.simpanan), r ? rm(r.simpanan) : '', rm(p.kunci), r ? rm(r.kunci) : '');
    })));
}

