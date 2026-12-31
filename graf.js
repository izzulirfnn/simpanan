'use strict';
// Graf dan kalendar.
const sunday = d => addDays(d, -DAYS.indexOf(dayName(d)));
const inPlan = d => d < PLAN.first ? PLAN.first : d > END ? END : d;
// Bulan pertama dibuang kalau harinya dah nampak dalam baris pertama bulan berikutnya.
const planMonths = () => {
  const out = [];
  for (let m = PLAN.first.slice(0, 7); m <= END.slice(0, 7); m = addDays(m + '-28', 5).slice(0, 7)) out.push(m);
  if (out[1] && PLAN.first >= sunday(out[1] + '-01')) out.shift();
  return out;
};
const monthOf = d => { const m = inPlan(d).slice(0, 7); const all = planMonths(); return all.includes(m) ? m : all[0]; };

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
// Baki setiap hari: sebenar sampai hari ini, kemudian jangkaan Simpanan dan plan Kunci.
function levels(t) {
  const next = ahead(t), from = t < PLAN.first ? PLAN.first : t;
  return d => {
    const plan = planned(d);
    if (d <= t) return { ...balances(d), plan, real: true };
    return { simpanan: next[diff(from, d)] ?? plan.simpanan, kunci: plan.kunci, plan, real: false };
  };
}
// Kalendar bulan untuk pilih satu hari. past: hari depan ditutup. week: minggu yang digariskan.
function monthGrid(t, m, { sel, pick, past, week }) {
  const start = m + '-01', end = addDays(addDays(start, 31).slice(0, 7) + '-01', -1), rows = [];
  const open = d => d >= PLAN.first && d <= END && (!past || d <= t);
  const cell = d => {
    const bills = BILLS.filter(b => b.d === d), owe = bills.some(b => !S.paid[b.id]), c = sum(daySpends(d)), z = isZero(d);
    const cls = [d === t && 'now', d === sel && 'sel', d.slice(0, 7) !== m && 'luar', bills.length && (owe ? d < t ? 'lewat' : 'bil' : 'lunas')].filter(Boolean).join(' ');
    const say = [dayName(d) + ', ' + dm(d), z ? L('tak belanja', 'no spending') : c ? L('belanja ', 'spent ') + rm(c) : d <= t && L('tiada catatan', 'nothing logged'), ...bills.map(b => L(`bil ${b.n} ${rm(b.c)}${S.paid[b.id] ? ' dah bayar' : ''}`, `bill ${b.n} ${rm(b.c)}${S.paid[b.id] ? ' paid' : ''}`))].filter(Boolean).join(', ');
    const text = z ? 'RM0' : !c ? '' : c < 10000 ? (c / 100).toFixed(2) : Math.round(c / 100).toLocaleString('en-US');
    return el('td', {}, el('button', { type: 'button', className: cls, disabled: !open(d), 'data-k': 'hari' + d, tabIndex: -1, 'aria-label': say, 'aria-current': d === t ? 'date' : null, 'aria-pressed': sel ? String(d === sel) : null, onclick: () => pick(d) },
      el('b', {}, +d.slice(8)), el('span', {}, text)));
  };
  for (let r = sunday(start); r <= end; r = addDays(r, 7)) rows.push(el('tr', { className: r === week ? 'minggu' : '' }, Array.from({ length: 7 }, (_, i) => cell(addDays(r, i)))));
  const table = el('table', { className: 'cal', onkeydown: e => {
    const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], at = e.target.dataset?.k?.slice(4);
    if (!n || !at) return;
    e.preventDefault(); table.querySelector(`[data-k="hari${addDays(at, n)}"]:enabled`)?.focus();
  } }, el('caption', { className: 'vh' }, `${BULAN[+m.slice(5) - 1]} ${m.slice(0, 4)}. ${L('Guna anak panah untuk ke hari lain.', 'Use the arrow keys to move between days.')}`),
    el('thead', {}, el('tr', {}, L(['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']).map(x => el('th', { scope: 'col' }, x)))), el('tbody', {}, rows));
  // Satu hentian Tab untuk seluruh kalendar.
  const stop = ['.sel', '.now', ''].map(c => table.querySelector(`button${c}:enabled`)).find(Boolean);
  if (stop) stop.tabIndex = 0;
  return table;
}
// Donat: bahagian bajet yang dah diguna, dipecah ikut jenis. Trek kosong ialah baki. Lebih bajet: gelang penuh.
// Jumlah minggu yang tiada catatan satu-satu dilukis sebagai satu bahagian tanpa jenis.
function donut(cats, spent, budget, mid) {
  const full = Math.max(spent, budget, 1), rest = spent - sum(cats);
  cats = [...cats, ...(rest > 0 ? [{ k: 'jumlah', c: rest }] : [])].map(x => ({ ...x, part: x.c / full }));
  const s = svg('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' }), ring = (o, cls) => svg('circle', { cx: 100, cy: 100, r: 82, pathLength: 100, class: cls, ...o });
  s.append(ring({}, 'kosong'));
  let at = 0;
  for (const x of cats) {
    const part = x.part * 100, gap = cats.length > 1 ? 1.2 : 0;
    s.append(ring({ 'stroke-dasharray': `${Math.max(.6, part - gap)} 100`, 'stroke-dashoffset': -at, 'data-k': x.k, style: `stroke:var(--k-${x.k}, var(--ink-2))` }, ''));
    at += part;
  }
  return el('div', { className: 'donat' }, s, el('div', { className: 'tengah' }, mid));
}
// Bar mingguan. items: {k, label, v, say, tip, cls, off}. Satu bar dipilih dan nilainya ditulis di atasnya.
function bars(items, sel, { limit, pick, label }) {
  const max = Math.max(limit || 0, ...items.map(x => x.v), 1) * 1.05, high = v => `${Math.max(0, v) / max * 100}%`;
  return el('div', { className: 'bar', role: 'group', 'aria-label': label, style: `--n:${items.length}` },
    limit != null && el('div', { className: 'had', 'aria-hidden': 'true' }, el('i', { style: 'bottom:' + high(limit) })),
    items.map((x, i) => el('button', { type: 'button', className: [x.cls, i === 0 && 'mula', i === items.length - 1 && 'akhir'].filter(Boolean).join(' '), disabled: x.off, 'aria-pressed': String(x.k === sel), 'aria-label': x.say, 'data-k': 'bar' + x.k, onclick: () => pick(x.k) },
      el('span', { className: 'tiang' }, el('i', { style: 'height:' + high(x.v) }), x.k === sel && el('em', { style: 'bottom:' + high(x.v) }, x.tip)), el('span', { className: 'nama' }, x.label))));
}
// Satu akaun sahaja: k ialah 'simpanan' atau 'kunci'.
function renderTable(t, k) {
  const dates = [...new Set([PLAN.first, ...PLAN.tx.map(x => x.d), ...PLAN.weeks.map(w => w.s), END])].sort();
  const row = (tag, ...c) => el('tr', {}, ...c.map(v => el(tag, tag === 'th' ? { scope: 'col' } : {}, v)));
  $('table').replaceChildren(
    el('thead', {}, row('th', ...L(['Tarikh', 'Plan', 'Sebenar'], ['Date', 'Plan', 'Actual']))),
    el('tbody', {}, ...dates.map(d => {
      const p = planned(d), r = d <= t ? balances(d) : null;
      return row('td', dm(d), rm(p[k]), r ? rm(r[k]) : '');
    })));
}
