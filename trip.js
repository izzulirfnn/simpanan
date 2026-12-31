'use strict';
// Kiraan untuk mengubah plan dan merancang trip. Tiada paparan di sini.
// Semua fungsi menerima u (salinan C.ubah) dan mengubah salinan itu sahaja. Data sebenar bertukar bila pengguna menyimpan.
const salin = u => structuredClone(u);
const nextSunday = t => addDays(t, 7 - new Date(utc(t)).getUTCDay());
const satOf = d => addDays(d, 6 - new Date(utc(d)).getUTCDay());
// Kira sesuatu seolah-olah ubahan u dah disimpan, kemudian pulangkan plan sebenar.
function cuba(u, fn) { try { pasang(u); return fn(); } finally { pasang(C.ubah); } }
const locked = (x, t) => x.k === 'bil' ? !!S.paid[x.id] : x.d <= t;
const billOf = x => ({ t: 'x', n: x.n, c: Math.abs(x.c), d: x.d, at: Date.now() });

/* ---------- Bajet ---------- */
function setBudget(u, from, b) {
  for (const k in u) if (u[k].t === 'bajet' && u[k].d >= from) delete u[k];
  u['bajet:' + from] = { t: 'bajet', d: from, b, at: Date.now() };
}
const budgetAt = d => { const w = PLAN.weeks.filter(w => w.d <= d); return (w[w.length - 1] || PLAN.weeks[0]).b; };

/* ---------- Bil dan duit masuk ---------- */
// all: ubah yang ini dan semua selepasnya. Bil yang dah dibayar dan duit yang dah masuk tak disentuh.
function editTx(u, x, v, all, t) {
  const at = Date.now(), put = y => { u['x:' + y.id] = { t: 'x', ...v, at, ...(all && { terus: 1 }) }; };
  if (!all) {
    const old = u['x:' + x.id];
    // Kejadian ini mungkin membawa ubahan "seterusnya": pindahkan ke kejadian berikutnya supaya ia tak hilang.
    if (old?.terus) { const y = semua(u).find(y => y.sr === x.sr && y.od > x.od && y.src === x.src && !u['x:' + y.id]); if (y) u['x:' + y.id] = { ...old, d: sameDay(y.od, old.d), at }; }
    return put(x);
  }
  const rest = semua(u).filter(y => y.sr === x.sr && y.od >= x.od), src = new Set();
  for (const y of rest) {
    if (y.id !== x.id && locked(y, t)) { u['x:' + y.id] = billOf(y); continue; }
    delete u['x:' + y.id];
    if (src.has(y.src)) continue;
    src.add(y.src); put(y);
    if (y.id !== x.id) u['x:' + y.id].d = sameDay(y.od, v.d);
  }
}
const addTx = (u, v) => { u['item:' + uid()] = { t: 'item', ...v, at: Date.now() }; };

/* ---------- Sambung plan ---------- */
// Bil dan duit masuk bulanan yang dah ada dalam plan, untuk disahkan sebelum plan disambung.
function monthly(u) {
  const out = [], all = semua(u);
  for (const sr of new Set(all.map(x => x.sr))) {
    const l = all.filter(x => x.sr === sr), last = l[l.length - 1], prev = l[l.length - 2];
    if (!prev || last.ulang || diff(last.od, planEnd(u)) > 45) continue;   // sekali sahaja, dah berulang sendiri, atau dah berhenti
    out.push({ sr, n: last.n, k: last.k, c: Math.abs(last.c), same: last.c === prev.c, d: addMonths(last.od, 1), day: last.d });
  }
  return out;
}
function extend(u, d, rows = []) {
  const end = satOf(d);
  if (end > (u.tamat?.d || ASAL.end)) u.tamat = { t: 'tamat', d: end, at: Date.now() };
  for (const r of rows) if (r.c) addTx(u, { k: r.k, n: r.n, c: r.c, d: sameDay(r.d, r.day), ulang: 1, s: r.sr });
}

/* ---------- Pulihkan plan asal ---------- */
// Yang dah berlaku kekal: minggu lepas, bil dibayar, duit masuk. Hanya hari akan datang balik kepada asal.
function resetPlan(u, t) {
  const next = nextSunday(t), was = budgetAt(t), all = semua(u), keep = all.filter(x => locked(x, t));
  for (const k in u) {
    const v = u[k];
    if (v.t === 'had' || v.t === 'x' || (v.t === 'bajet' && v.d >= next)) delete u[k];
    else if (v.t === 'simpan') stopSaving(u, k, t);
    else if (v.t === 'item') { const mine = keep.filter(x => x.src === k), last = mine.map(x => x.od).sort().pop(); if (!last) delete u[k]; else v.to = last; }
  }
  for (const x of keep) if (!semua(u).some(y => y.id === x.id && y.d === x.d && y.c === x.c && y.n === x.n)) u['x:' + x.id] = billOf(x);
  if (t <= ASAL.end) delete u.tamat;
  const base = (ASAL.weeks.filter(w => w.d <= next).pop() || ASAL.weeks[0]).b;
  if (was !== base) setBudget(u, next, base);
}
// Hentikan pindahan mingguan ke Kunci. Minggu yang dah lepas kekal dalam kiraan.
function stopSaving(u, k, t) {
  const v = u[k], last = addDays(nextSunday(t), -7);
  if (v.d > last) delete u[k]; else if (v.to > last) v.to = last;
}

const stopTrip = (u, g, t) => { for (const k in u) if (u[k].t === 'simpan' && u[k].g === g) stopSaving(u, k, t); };

/* ---------- Kesan ---------- */
function outlook(u, t) {
  return cuba(u, () => ({ min: t < END ? lowSpells(t).min : null, low: LOW, end: END }));
}

/* ---------- Trip ---------- */
const BULAT = 100;   // simpanan mingguan dibundarkan ke atas kepada RM1.00
// room[k]: jumlah paling banyak boleh dipindah sampai Ahad ke-k tanpa Simpanan jatuh bawah had pada mana-mana hari selepasnya.
// Bila plan dah disambung, lima minggu selepas trip dikira juga, supaya elaun bulan itu tak dihabiskan untuk trip.
function room(u, from, n, t) {
  const w = salin(u);
  if (w.tamat) w.tamat.d = addDays(w.tamat.d, 35);
  return cuba(w, () => {
    const v = ahead(t), start = t < PLAN.first ? PLAN.first : t, m = Array(n + 1).fill(Infinity);
    v.forEach((x, i) => { const d = addDays(start, i), k = d < from ? 0 : Math.min(n, Math.floor(diff(from, d) / 7) + 1); m[k] = Math.min(m[k], x - LOW); });
    for (let k = n - 1; k > 0; k--) m[k] = Math.min(m[k], m[k + 1]);
    return m;
  });
}
// Simpanan sama rata kalau cukup. Kalau tak, dua kadar: rendah semasa bulan ketat, kemudian lebih tinggi.
function rates(m, n, need) {
  const down = x => Math.max(0, Math.floor(x / BULAT) * BULAT), up = x => Math.ceil(x / BULAT) * BULAT;
  let even = Infinity;
  for (let k = 1; k <= n; k++) even = Math.min(even, m[k] / k);
  if (down(even) >= up(need / n)) return [{ s: up(need / n), n }];
  let best = { total: down(even) * n, s2: 0, parts: [{ s: down(even), n }] }, low = Infinity;
  for (let j = 1; j <= n - 4; j++) {   // kadar kedua sekurang-kurangnya empat minggu
    low = Math.min(low, m[j] / j);
    const a = down(low); let c = Infinity;
    for (let k = j + 1; k <= n; k++) c = Math.min(c, (m[k] - a * j) / (k - j));
    const b = Math.min(down(c), up(Math.max(0, need - a * j) / (n - j))), total = a * j + b * (n - j), got = Math.min(total, need), was = Math.min(best.total, need);
    if (b > a && (got > was || (got === was && b < best.s2))) best = { total, s2: b, parts: [{ s: a, n: j }, { s: b, n: n - j }] };
  }
  return best.parts;
}
// Satu pilihan: bajet b seminggu, dan simpanan yang Simpanan mampu.
function tripAt(u0, trip, b, t) {
  const u = salin(u0), from = nextSunday(t), last = addDays(nextSunday(addDays(trip.d, -1)), -7), n = Math.floor(diff(from, last) / 7) + 1, need = Math.max(0, trip.c - trip.g);
  stopTrip(u, trip.id, t);
  if (b !== cuba(u, () => budgetAt(from)) || Object.values(u).some(v => v.t === 'bajet' && v.d > from)) setBudget(u, from, b);
  const parts = rates(room(u, from, n, t), n, need), fund = trip.g + parts.reduce((m, x) => m + x.s * x.n, 0);
  let d = from;
  for (const x of parts) { if (x.s) u['simpan:' + trip.id + ':' + d] = { t: 'simpan', g: trip.id, n: trip.n, c: x.s, d, to: addDays(d, (x.n - 1) * 7), at: Date.now() }; x.d = d; d = addDays(d, x.n * 7); }
  return { b, parts, n, from, last, fund, short: Math.max(0, trip.c - fund), min: outlook(u, t).min, u };
}
// Pilihan untuk dipilih pengguna. Bajet paling longgar yang cukup didahulukan.
function tripPlans(u0, trip, t) {
  const now = cuba(u0, () => budgetAt(nextSunday(t))), list = [];
  for (let b = now; b > trip.f; b -= 500) list.push(b);
  list.push(Math.min(trip.f, now));
  const all = [...new Set(list)].map(b => tripAt(u0, trip, b, t)), ok = all.findIndex(x => !x.short), last = all.length - 1;
  const pick = ok >= 0 ? [ok, ok > 0 ? Math.floor(ok / 2) : -1, Math.min(last, ok + 2)] : [last, Math.floor(last / 2), 0];
  return { now, ok: ok >= 0, plans: [...new Set(pick)].filter(i => i >= 0).map(i => all[i]), best: all[last] };
}
// Bila trip tak cukup: tarikh paling awal yang cukup dengan bajet paling rendah.
function laterDate(u0, trip, t) {
  for (let i = 1; i <= 18; i++) {
    const d = addMonths(trip.d, i), u = salin(u0);
    extend(u, d);
    if (!tripAt(u, { ...trip, d }, trip.f, t).short) return d;
  }
  return null;
}
