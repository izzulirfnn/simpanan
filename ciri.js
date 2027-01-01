'use strict';
// Data dan kiraan ciri baru: catatan belanja, tabung, cabaran, nak beli.
// spends: {id:{d,c,k,n,at,b?}}  b: jumlah lama yang ditukar jadi catatan, tiada hari sebenar
// zero: {tarikh:at}  goals: {id:{n,c,by,at}}  adds: {id:{g,c,d,at}}  wants: {id:{n,c,d,until,at,end?,on?}}  duels: {tarikhAhad:idCabaran}
const CKEY = 'plan-simpanan-ciri-v1';
// ubah: ubahan pada plan, bentuknya diterangkan dalam kira.js
const PARTS = ['spends', 'zero', 'goals', 'adds', 'wants', 'duels', 'ubah'];
const CATS = { makan: 'Makan', minum: 'Minuman', minyak: 'Minyak', kedai: 'Barang kedai', hiburan: 'Hiburan', lain: 'Lain-lain' };
const emptyC = () => ({ app: CKEY, ...Object.fromEntries(PARTS.map(p => [p, {}])) });
const isText = (s, n) => typeof s === 'string' && s.length <= n;
const isAmt = n => isSen(n) && n > 0 && n <= MAX;
const isKe = k => [undefined, 'simpanan', 'kunci', 'separuh'].includes(k);
const AKAUN = ['belanja', 'simpanan', 'kunci'];
const UBAH = {
  had: v => isSen(v.c) && v.c <= MAX,
  tamat: v => isDate(v.d) && v.d <= addDays(ASAL.end, 36525),   // 100 tahun: app ini untuk dipakai selamanya
  salin: v => (v.d === undefined || isDate(v.d)) && (v.n === undefined || isDate(v.n)),
  bajet: v => isDate(v.d) && isAmt(v.b),
  // Duit tak tetap yang dah diterima: c jumlah, m kos, s ke Simpanan, k ke Kunci, b tambah belanja minggu w
  masuk: v => isText(v.n, 60) && !!v.n && isDate(v.d) && isDate(v.w) && isAmt(v.c) && [v.m, v.s, v.k, v.b].every(isSen) && v.m + v.s + v.k + v.b === v.c,
  // Pindahan antara akaun pada hari d. w: minggu yang bajetnya berubah kalau Belanja terlibat.
  pindah: v => AKAUN.includes(v.dari) && AKAUN.includes(v.ke) && v.dari !== v.ke && isAmt(v.c) && isDate(v.d) && isDate(v.w),
  item: v => ['bil', 'elaun'].includes(v.k) && isText(v.n, 60) && !!v.n && isAmt(v.c) && isDate(v.d) && (v.to === undefined || isDate(v.to)) && (v.s === undefined || isText(v.s, 80)) && isKe(v.ke),
  x: v => isText(v.n, 60) && !!v.n && isAmt(v.c) && isDate(v.d) && isKe(v.ke),
  simpan: v => isText(v.n, 60) && !!v.n && isAmt(v.c) && isDate(v.d) && isDate(v.to) && isText(v.g, 40),
  trip: v => isText(v.g, 40) && isDate(v.d) && isDate(v.to) && isAmt(v.b) && isSen(v.m) && (v.v === 2 || Array.isArray(v.lama) && v.lama.length > 0 && v.lama.length < 200 && v.lama.every(x => Array.isArray(x) && isDate(x[0]) && isAmt(x[1]))),
};
const VALID = {
  spends: v => isDate(v?.d) && isAmt(v.c) && v.k in CATS && isText(v.n, 60) && Number.isFinite(v.at),
  zero: (v, k) => isDate(k) && Number.isFinite(v),
  goals: v => isText(v?.n, 40) && !!v.n && isAmt(v.c) && (v.by === '' || isDate(v.by)) && Number.isFinite(v.at),
  adds: v => isText(v?.g, 40) && Number.isInteger(v.c) && v.c !== 0 && Math.abs(v.c) <= MAX && isDate(v.d) && Number.isFinite(v.at),
  wants: v => isText(v?.n, 40) && !!v.n && isAmt(v.c) && isDate(v.d) && isDate(v.until) && Number.isFinite(v.at) && [undefined, 'beli', 'batal'].includes(v.end),
  duels: (v, k) => isDate(k) && v in DUELS,
  ubah: (v, k) => typeof v?.t === 'string' && Object.hasOwn(UBAH, v.t) && k.split(':')[0] === v.t && Number.isFinite(v.at) && UBAH[v.t](v),
};
function cleanC(raw) {
  if (!raw || raw.app !== CKEY) return null;
  const c = emptyC();
  for (const p of PARTS) for (const [k, v] of Object.entries(raw[p] || {})) if (VALID[p](v, k)) c[p][k] = v;
  for (const [k, a] of Object.entries(c.adds)) if (!c.goals[a.g]) delete c.adds[k];
  return c;
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sum = (list, f = x => x.c) => list.reduce((n, x) => n + f(x), 0);

/* ---------- Belanja ---------- */
const currentWeek = t => t <= END ? weekOf(t) : undefined;
const spendsIn = (a, b) => Object.entries(C.spends).map(([id, v]) => ({ id, ...v })).filter(x => x.d >= a && x.d <= b).sort((x, y) => x.d < y.d ? 1 : x.d > y.d ? -1 : y.at - x.at);
const weekSpends = w => spendsIn(w.d, w.s);
const daySpends = d => spendsIn(d, d).filter(x => !x.b);
// Jumlah minggu dalam data asal ikut catatan. Tanpa catatan, minggu hanya dianggap RM0 kalau semua hari ditanda.
function setWeek(w) {
  const list = weekSpends(w);
  if (list.length) S.weeks[w.d] = sum(list);
  else if (Array.from({ length: diff(w.d, w.s) + 1 }, (_, i) => addDays(w.d, i)).every(d => C.zero[d])) S.weeks[w.d] = 0;
  else delete S.weeks[w.d];
}
function addSpend(v) {
  const w = weekOf(v.d), was = (S.weeks[w.d] || 0) - sum(weekSpends(w));
  // Minggu ini dah ada jumlah tanpa catatan: simpan bezanya supaya tiada duit hilang.
  if (was > 0) C.spends[uid()] = { d: w.d, c: was, k: 'lain', n: 'Jumlah yang diisi sebelum ini', at: 0, b: 1 };
  const id = uid();
  C.spends[id] = { d: v.d, c: v.c, k: v.k, n: v.n || '', at: Date.now() };
  delete C.zero[v.d];
  setWeek(w);
  return id;
}
function removeSpend(id) {
  const w = weekOf(C.spends[id].d);
  delete C.spends[id];
  setWeek(w);
}
function markZero(d, on) {
  const w = weekOf(d), manual = logged(w) && !weekSpends(w).length && !fullZero(w);
  if (on) C.zero[d] = Date.now(); else delete C.zero[d];
  if (!manual) setWeek(w);
}
const fullZero = w => Array.from({ length: diff(w.d, w.s) + 1 }, (_, i) => addDays(w.d, i)).every(d => C.zero[d]);
const isZero = d => !!C.zero[d] && !daySpends(d).length;
// Berapa boleh dibelanja hari ini supaya baki cukup sampai hujung minggu.
function allowance(t) {
  const w = currentWeek(t);
  if (!w || t < PLAN.first) return null;
  const spent = sum(daySpends(t)), left = w.b - (S.weeks[w.d] || 0), days = diff(t, w.s) + 1;
  const day = Math.max(0, Math.floor((left + spent) / days));
  return { day, spent, left, days, can: Math.max(0, day - spent), over: Math.max(0, spent - day) };
}
function byCat(list) {
  const total = sum(list);
  return Object.keys(CATS).map(k => ({ k, c: sum(list.filter(x => x.k === k)) })).filter(x => x.c).sort((a, b) => b.c - a.c).map(x => ({ ...x, part: x.c / total }));
}
// Belanja yang selalu diulang, untuk catat dengan satu tekan.
function usual() {
  const m = new Map();
  for (const x of Object.values(C.spends)) {
    if (x.b) continue;
    const id = [x.k, x.n.toLowerCase(), x.c].join('|'), o = m.get(id) || { k: x.k, n: x.n, c: x.c, times: 0, at: 0 };
    o.times++; o.at = Math.max(o.at, x.at); m.set(id, o);
  }
  return [...m.values()].sort((a, b) => b.times - a.times || b.at - a.at).slice(0, 4);
}

/* ---------- Tabung ---------- */
// Tabung ialah bahagian duit Kunci yang ditanda. Baki akaun tak berubah.
const saved = g => sum(Object.values(C.adds).filter(a => a.g === g));
const reserved = () => sum(Object.values(C.adds));
const freeKunci = t => balances(t).kunci - reserved();
function goalPace(id, t) {
  const g = C.goals[id], left = Math.max(0, g.c - saved(id));
  if (!left || !g.by) return { left };
  const days = diff(t, g.by);
  if (days <= 0) return { left, late: true };
  const weeks = Math.ceil(days / 7), trip = typeof activeTrip === 'function' && activeTrip(id, t), late = trip ? behind(id, t) : 0;
  if (trip && !late) {   // tabung trip: ikut jumlah yang dah dipilih dalam plan
    const next = Object.values(C.ubah).filter(v => v.t === 'simpan' && v.g === id && v.to >= t).sort((a, b) => a.d < b.d ? -1 : 1)[0];
    return { left, weeks, week: next ? next.c : 0, plan: true, spare: !!trip.l && lebihan(trip.d, trip.to) > 0 };
  }
  if (trip) return { left, weeks, week: Math.ceil(left / weeks), behind: late };
  return { left, weeks, week: Math.ceil(left / weeks) };
}

/* ---------- Cabaran ---------- */
const DUELS = {
  tiga: { n: '3 hari tanpa belanja', how: 'Tanda 3 hari yang kau tak keluarkan duit langsung.' },
  enam: { n: 'Minggu RM60', how: 'Belanja paling banyak RM60.00 sampai Sabtu.' },
  catat: { n: 'Catat setiap hari', how: 'Catat belanja atau tanda tak belanja, setiap hari.' },
  tabung: { n: 'Isi tabung', how: 'Masukkan duit ke mana-mana tabung minggu ini.' },
};
const daysOf = w => Array.from({ length: diff(w.d, w.s) + 1 }, (_, i) => addDays(w.d, i));
function duel(w, id, t) {
  const days = daysOf(w), over = t > w.s, spent = S.weeks[w.d] || 0;
  const count = (now, goal) => ({ now, goal, state: now >= goal ? 'menang' : over || now + days.filter(d => d >= t).length < goal ? 'kalah' : 'jalan' });
  if (id === 'tiga') return count(days.filter(isZero).length, 3);
  if (id === 'catat') return count(days.filter(d => C.zero[d] || daySpends(d).length).length, days.length);
  if (id === 'tabung') { const n = sum(Object.values(C.adds).filter(a => a.d >= w.d && a.d <= w.s)) > 0 ? 1 : 0; return { now: n, goal: 1, state: n ? 'menang' : over ? 'kalah' : 'jalan' }; }
  return { now: spent, goal: 6000, money: true, state: spent > 6000 ? 'kalah' : over ? (logged(w) ? 'menang' : 'kalah') : 'jalan' };
}
// Minggu berturut-turut yang diisi dan tak melebihi bajet. Minggu yang sedang berjalan tak dikira lagi.
function weekStreak(t) {
  let n = 0;
  for (const w of PLAN.weeks.filter(w => w.s < t).reverse()) { if (!logged(w) || S.weeks[w.d] > w.b) break; n++; }
  return n;
}
function logStreak(t) {
  const has = d => !!C.zero[d] || daySpends(d).length > 0;
  let d = has(t) ? t : addDays(t, -1), n = 0;
  while (has(d)) { n++; d = addDays(d, -1); }
  return n;
}
function bestStreak(t) {
  let best = 0, n = 0;
  for (const w of PLAN.weeks.filter(w => w.s < t)) { n = logged(w) && S.weeks[w.d] <= w.b ? n + 1 : 0; best = Math.max(best, n); }
  return best;
}
function badges(t) {
  const past = PLAN.weeks.filter(w => w.s < t), wants = Object.values(C.wants);
  const month = t.slice(0, 7), bills = BILLS.filter(b => b.d.startsWith(month));
  return [
    { id: 'mula', n: 'Catatan pertama', how: 'Catat satu belanja.', done: Object.keys(C.spends).length > 0 },
    { id: 'daun', n: 'Tiga hari kosong', how: 'Kumpul 3 hari tanpa belanja.', done: Object.keys(C.zero).filter(isZero).length >= 3 },
    { id: 'bajet', n: 'Bawah bajet', how: 'Habiskan satu minggu tanpa lebih bajet.', done: past.some(w => logged(w) && S.weeks[w.d] <= w.b) },
    { id: 'api', n: 'Empat berturut', how: '4 minggu berturut-turut bawah bajet.', done: bestStreak(t) >= 4 },
    { id: 'balang', n: 'Tabung penuh', how: 'Capai sasaran satu tabung.', done: Object.keys(C.goals).some(g => saved(g) >= C.goals[g].c) },
    { id: 'jam', n: 'Sabar', how: 'Batalkan satu barang dalam senarai nak beli.', done: wants.some(x => x.end === 'batal') },
    { id: 'piala', n: 'Juara minggu', how: 'Menang satu cabaran minggu.', done: Object.entries(C.duels).some(([d, id]) => { const w = PLAN.weeks.find(x => x.d === d); return w && duel(w, id, t).state === 'menang'; }) },
    { id: 'resit', n: 'Bil selesai', how: 'Bayar semua bil bulan ini.', done: bills.length > 0 && bills.every(b => S.paid[b.id]) },
  ];
}

/* ---------- Nak beli ---------- */
function impact(c, t) {
  const a = allowance(t), low = t < END ? lowSpells(t).min : null;
  return { days: Math.ceil(c / ((weekOf(t)?.b || 8000) / 7)), belanja: a ? a.left - c : null, low: low ? low.v - c : null, lowDay: low?.d };
}
const notSpent = () => sum(Object.values(C.wants).filter(x => x.end === 'batal'));
