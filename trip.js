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

const Sundays = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 7)) out.push(d); return out; };
// Tetapkan bajet minggu demi minggu mulai from. fn(d, sekarang) memulangkan bajet minggu itu, dan perubahan yang sama digabungkan.
function aturBajet(u, from, fn) {
  const list = cuba(u, () => Sundays(from, addDays(END, 14)).map(d => [d, budgetAt(d)])).map(([d, was]) => [d, fn(d, was)]);
  for (const k in u) if (u[k].t === 'bajet' && u[k].d >= from) delete u[k];
  const base = cuba(u, () => list.map(([d]) => budgetAt(d)));
  let last = null;
  list.forEach(([d, b], i) => { if (b !== (last ?? base[i])) { u['bajet:' + d] = { t: 'bajet', d, b, at: Date.now() }; last = b; } });
}
// Lebihan bajet yang plan jangka masuk Kunci, untuk minggu yang bermula from hingga to (dan tamat sebelum cut).
const lebihan = (from, to, cut = '9999') => PLAN.weeks.filter(w => w.d >= from && w.d <= to && w.s < cut).reduce((m, w) => m + w.b - w.p, 0);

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
    if (v.t === 'had' || v.t === 'x' || v.t === 'trip' || (v.t === 'bajet' && v.d >= next)) delete u[k];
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
// Satu cadangan: bajet b seminggu, dan simpanan yang Simpanan mampu. u0 ialah plan tanpa trip ini (lihat cabut).
// trip: {id, n, c, d, have: dah ada dalam tabung, g: tambahan dari Kunci, l: kira lebihan bajet, had?: had Simpanan baru}
function tripAt(u0, trip, b, t) {
  const u = salin(u0), from = nextSunday(t), last = addDays(nextSunday(addDays(trip.d, -1)), -7), n = Math.floor(diff(from, last) / 7) + 1, mula = trip.have + trip.g;
  if (trip.had !== undefined) u.had = { t: 'had', c: trip.had, at: Date.now() };
  const lama = [];
  for (const d of Sundays(from, last)) { const v = cuba(u0, () => budgetAt(d)); if (!lama.length || lama[lama.length - 1][1] !== v) lama.push([d, v]); }
  aturBajet(u, from, (d, was) => d <= last ? b : was);
  const spare = trip.l ? cuba(u, () => lebihan(from, last, trip.d)) : 0;
  const parts = rates(room(u, from, n, t), n, Math.max(0, trip.c - mula - spare)), saved = parts.reduce((m, x) => m + x.s * x.n, 0), fund = mula + saved + spare;
  let d = from;
  for (const x of parts) { if (x.s) u['simpan:' + trip.id + ':' + d] = { t: 'simpan', g: trip.id, n: trip.n, c: x.s, d, to: addDays(d, (x.n - 1) * 7), at: Date.now() }; x.d = d; d = addDays(d, x.n * 7); }
  u['trip:' + trip.id] = { t: 'trip', g: trip.id, d: from, to: last, b, l: trip.l ? 1 : 0, m: mula, lama, at: Date.now() };
  const o = outlook(u, t), short = Math.max(0, trip.c - fund);
  return { b, parts, n, from, last, saved, spare, fund, short, min: o.min, low: o.low, safe: !o.min || o.min.v >= o.low, u };
}
// Bajet paling longgar yang cukup, tak kurang daripada separuh bajet sekarang. Yang mengekalkan had Simpanan didahulukan.
function suggest(u0, trip, t) {
  const now = cuba(u0, () => budgetAt(nextSunday(t))), floor = Math.max(500, Math.ceil(now / 1000) * 500), all = [];
  for (let b = now; b > floor; b -= 500) all.push(tripAt(u0, trip, b, t));
  all.push(tripAt(u0, trip, Math.min(now, floor), t));
  return { now, best: all.find(x => !x.short && x.safe) || all.find(x => !x.short) || all[all.length - 1] };
}
// Had Simpanan tertinggi (kelipatan RM10.00) yang membuat trip cukup dengan bajet ini.
function lowerLimit(u0, trip, b, t) {
  let lo = 0, hi = Math.ceil(cuba(u0, () => LOW) / 1000) - 1;
  if (hi < 0 || tripAt(u0, { ...trip, had: 0 }, b, t).short) return null;
  while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (tripAt(u0, { ...trip, had: m * 1000 }, b, t).short) hi = m - 1; else lo = m; }
  return lo * 1000;
}
// Plan yang cukup panjang untuk tarikh d. Kalau perlu disambung, bil dan duit masuk bulanan dianggap sama.
function panjang(u0, d) {
  const u = salin(u0);
  if (d > planEnd(u)) extend(u, d, monthly(u).map(r => ({ ...r, c: r.same ? r.c : null })));
  return u;
}
// Tarikh yang boleh dicuba, seminggu sekali sampai 18 bulan. Dipakai satu demi satu supaya skrin tak tersekat.
const tryDates = t => Array.from({ length: 78 }, (_, i) => addDays(nextSunday(t), i * 7 + 8));

/* ---------- Trip yang dah disimpan ---------- */
// Rekod trip. Trip dari v28 tiada rekod, jadi ia dibina daripada pindahan dan tabungnya.
function tripRec(u, id) {
  if (u['trip:' + id]) return u['trip:' + id];
  const l = Object.values(u).filter(v => v.t === 'simpan' && v.g === id).sort((a, b) => a.d < b.d ? -1 : 1);
  if (!l.length) return null;
  const g = C.goals[id], d = l[0].d, m = g ? Object.values(C.adds).filter(a => a.g === id && Math.abs(a.at - g.at) < 1000).reduce((s, a) => s + a.c, 0) : 0;
  return cuba(u, () => ({ g: id, d, to: l[l.length - 1].to, b: budgetAt(d), l: 0, m, lama: [[d, budgetAt(addDays(d, -7))]], v28: true }));
}
const activeTrip = (id, t) => { const r = tripRec(C.ubah, id); return r && r.to >= t ? r : null; };
// Buang trip daripada plan: pindahan akan datang berhenti, dan bajet yang ditukar untuk trip balik kepada asal.
function cabut(u, id, t) {
  const r = tripRec(u, id), next = nextSunday(t);
  for (const k in u) if (u[k].t === 'simpan' && u[k].g === id) stopSaving(u, k, t);
  delete u['trip:' + id];
  if (!r || (r.to < next && !r.v28)) return;
  aturBajet(u, next, (d, was) => was !== r.b || (d > r.to && !r.v28) ? was : (r.lama.filter(x => x[0] <= d).pop() || r.lama[0])[1]);
}
// Berapa kurang tabung ini berbanding plan. Ada dua hari kelonggaran selepas setiap Ahad.
function behind(id, t) {
  const r = activeTrip(id, t); if (!r) return 0;
  const cut = addDays(t, -2); let due = r.m;
  for (const v of Object.values(C.ubah)) if (v.t === 'simpan' && v.g === id && v.to >= r.d) for (let d = v.d; d <= v.to && d <= cut; d = addDays(d, 7)) if (d >= r.d) due += v.c;
  if (r.l) due += lebihan(r.d, r.to, cut);
  return Math.max(0, due - saved(id));
}
