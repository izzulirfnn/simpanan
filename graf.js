'use strict';
// Kalendar bulan. Ia juga graf: petak diisi ikut baki hari itu, jadi garis atas petak ialah garis baki.
const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const sunday = d => addDays(d, -DAYS.indexOf(dayName(d)));
const inPlan = d => d < PLAN.first ? PLAN.first : d > END ? END : d;
// Bulan pertama dibuang kalau harinya dah nampak dalam baris pertama bulan berikutnya.
const PLAN_MONTHS = (() => {
  const out = [];
  for (let m = PLAN.first.slice(0, 7); m <= END.slice(0, 7); m = addDays(m + '-28', 5).slice(0, 7)) out.push(m);
  if (out[1] && PLAN.first >= sunday(out[1] + '-01')) out.shift();
  return out;
})();
const monthOf = d => { const m = inPlan(d).slice(0, 7); return PLAN_MONTHS.includes(m) ? m : PLAN_MONTHS[0]; };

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
// mode: belanja, simpanan atau kunci. pick(hari) dipanggil bila petak ditekan. past: hari depan ditutup.
function monthGrid(t, m, { mode = 'belanja', sel, pick, past, week }) {
  const start = m + '-01', end = addDays(addDays(start, 31).slice(0, 7) + '-01', -1), first = sunday(start), rows = [];
  const open = d => d >= PLAN.first && d <= END && (!past || d <= t);
  const lv = mode !== 'belanja' && levels(t);
  let max = LOW;
  if (lv) for (let d = PLAN.first; d <= END; d = addDays(d, 1)) { const x = lv(d); max = Math.max(max, x[mode], x.plan[mode]); }
  const high = v => `${Math.max(0, v) / max * 100}%`;
  const cell = d => {
    const bills = BILLS.filter(b => b.d === d), owe = bills.some(b => !S.paid[b.id]), c = sum(daySpends(d)), z = isZero(d), x = lv && open(d) && lv(d), low = x && mode === 'simpanan' && x.simpanan < LOW;
    const cls = [d === t && 'now', d === sel && 'sel', d.slice(0, 7) !== m && 'luar', x && (x.real ? 'real' : 'next'), low && 'low', bills.length && (owe ? d < t ? 'lewat' : 'bil' : 'lunas')].filter(Boolean).join(' ');
    const say = [dayName(d) + ', ' + dm(d), x ? `${x.real ? 'baki' : mode === 'kunci' ? 'plan' : 'jangkaan'} ${rm(x[mode])}${low ? ', bawah had' : ''}` : z ? 'tak belanja' : c ? 'belanja ' + rm(c) : d <= t && 'tiada catatan', ...bills.map(b => `bil ${b.n} ${rm(b.c)}${S.paid[b.id] ? ' dah bayar' : ''}`)].filter(Boolean).join(', ');
    const text = x ? Math.round(x[mode] / 100).toLocaleString('en-US') : z ? 'RM0' : !c ? '' : c < 10000 ? (c / 100).toFixed(2) : Math.round(c / 100).toLocaleString('en-US');
    return el('td', {}, el('button', { type: 'button', className: cls, disabled: !open(d), 'data-k': 'hari' + d, tabIndex: -1, 'aria-label': say, 'aria-current': d === t ? 'date' : null, 'aria-pressed': sel ? String(d === sel) : null, onclick: () => pick(d) },
      x && el('i', { className: 'aras-petak' }, el('i', { className: 'isi', style: 'height:' + high(x[mode]) }), mode === 'simpanan' && el('i', { className: 'had', style: 'bottom:' + high(LOW) }), el('i', { className: 'plan', style: 'bottom:' + high(x.plan[mode]) })),
      el('b', {}, +d.slice(8)), el('span', {}, text)));
  };
  for (let r = first; r <= end; r = addDays(r, 7)) rows.push(el('tr', { className: r === week ? 'minggu' : '' }, Array.from({ length: 7 }, (_, i) => cell(addDays(r, i)))));
  const table = el('table', { className: 'cal' + (lv ? ' aras' : ''), onkeydown: e => {
    const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], at = e.target.dataset?.k?.slice(4);
    if (!n || !at) return;
    e.preventDefault(); table.querySelector(`[data-k="hari${addDays(at, n)}"]:enabled`)?.focus();
  } }, el('caption', { className: 'vh' }, `${BULAN[+m.slice(5) - 1]} ${m.slice(0, 4)}. Guna anak panah untuk ke hari lain.`),
    el('thead', {}, el('tr', {}, ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'].map(x => el('th', { scope: 'col' }, x)))), el('tbody', {}, rows));
  // Satu hentian Tab untuk seluruh kalendar.
  const stop = ['.sel', '.now', ''].map(c => table.querySelector(`button${c}:enabled`)).find(Boolean);
  if (stop) stop.tabIndex = 0;
  return table;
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
