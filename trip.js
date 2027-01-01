'use strict';
// Kiraan untuk mengubah plan dan merancang trip. Tiada paparan di sini.
// Semua fungsi menerima u (salinan C.ubah) dan mengubah salinan itu sahaja. Data sebenar bertukar bila pengguna menyimpan.
const salin = u => structuredClone(u);
const nextSunday = t => addDays(t, 7 - new Date(utc(t)).getUTCDay());
const satOf = d => addDays(d, 6 - new Date(utc(d)).getUTCDay());
// Kira sesuatu seolah-olah ubahan u dah disimpan, kemudian pulangkan plan sebenar.
function cuba(u, fn) { try { pasang(u); return fn(); } finally { pasang(C.ubah); } }
const locked = (x, t) => x.k === 'bil' ? !!S.paid[x.id] : x.d <= t;
const billOf = x => ({ t: 'x', n: x.n, c: Math.abs(x.c), d: x.d, ...(x.ke && { ke: x.ke }), at: Date.now() });

/* ---------- Bajet ---------- */
function setBudget(u, from, b) {
  for (const k in u) if (u[k].t === 'bajet' && u[k].d >= from) delete u[k];
  u['bajet:' + from] = { t: 'bajet', d: from, b, at: Date.now() };
}
const bajetAsas = w => w.b - (w.x || 0);   // tanpa tambahan daripada duit tak tetap
const budgetAt = d => { const w = PLAN.weeks.filter(w => w.d <= d); return bajetAsas(w[w.length - 1] || PLAN.weeks[0]); };

const Sundays = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 7)) out.push(d); return out; };
// Tetapkan bajet minggu demi minggu mulai from. fn(d, sekarang) memulangkan bajet minggu itu, dan perubahan yang sama digabungkan.
function aturBajet(u, from, fn) {
  const polos = () => Object.fromEntries(Object.entries(u).filter(([, v]) => v.v !== 2));   // bajet tanpa trip
  const list = cuba(polos(), () => Sundays(from, addDays(END, 14)).map(d => [d, budgetAt(d)])).map(([d, was]) => [d, fn(d, was)]);
  for (const k in u) if (u[k].t === 'bajet' && u[k].d >= from) delete u[k];
  const base = cuba(polos(), () => list.map(([d]) => budgetAt(d)));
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

// Elaun atau gaji yang baru masuk (7 hari terakhir) dan belum dipilih tempatnya. Kalau baki dah diisi selepas itu, duitnya dah termasuk dan tak ditanya.
function baruMasuk(t) {
  return semua(C.ubah).filter(x => x.k === 'elaun' && !x.ke && x.d <= t && diff(x.d, t) < 7 && x.d >= PLAN.first && x.d < END
    && ['simpanan', 'kunci'].every(a => { const y = anchor(a, t); return y.first || y.date < x.d; }));
}

/* ---------- Duit tak tetap (Grab dan sebagainya) ---------- */
// Minggu yang menerima tambahan belanja. Hari Sabtu minggu dah habis, jadi ia masuk minggu depan.
const mingguTambah = t => weekOf(t === satOf(t) ? addDays(t, 1) : t);
// Cadangan untuk net (selepas kos): Simpanan sampai had (bil lewat dikira sekali), trip yang ketinggalan, kemudian bakinya separuh Simpanan, separuh Kunci.
// Belanja tak ditambah melainkan pengguna isi sendiri dalam Ubah jumlah.
function bahagi(net, t) {
  const s = Math.min(net, t < END ? Math.max(0, LOW - lowSpells(t).min.v) : 0), trips = [];
  let rest = net - s, free = Math.max(0, freeKunci(t));
  for (const id of Object.keys(C.goals).filter(g => activeTrip(g, t)).sort((a, b) => C.goals[a].by < C.goals[b].by ? -1 : 1)) {
    const lack = Math.min(behind(id, t, addDays(t, 1)), Math.max(0, C.goals[id].c - saved(id))), ada = Math.min(free, lack), c = Math.min(rest, lack - ada);   // ada: duit Kunci yang belum ditanda
    free -= ada; rest -= c;
    if (c) trips.push({ id, c });
  }
  const separuh = Math.floor(rest / 2);
  return { s: s + separuh, trips, b: 0, k: rest - separuh };
}
// Berapa daripada bahagian Kunci masuk tabung pilihan x.g. Tak melebihi sasaran tabung itu; lebihannya kekal dalam Kunci.
const kurangTabung = (g, trips = []) => C.goals[g] ? Math.max(0, C.goals[g].c - saved(g) - sum(trips.filter(y => y.id === g))) : 0;
const keTabung = x => x.g ? Math.min(x.k, kurangTabung(x.g, x.trips)) : 0;
// x: hasil bahagi() atau jumlah yang dah diubah pengguna. Bahagian trip berada dalam Kunci dan ditanda dalam tabungnya.
function terima(v, x, t) {
  const id = uid(), at = Date.now(), tabung = keTabung(x);
  C.ubah['masuk:' + id] = { t: 'masuk', n: v.n, d: t, w: (mingguTambah(t) || weekOf(t) || PLAN.weeks[0]).d, c: v.c, m: v.m, s: x.s, k: x.k + sum(x.trips), b: x.b, at };
  x.trips.forEach((y, i) => { if (y.c) C.adds[`masuk-${id}-${i}`] = { g: y.id, c: y.c, d: t, at }; });
  if (tabung) C.adds[`masuk-${id}-g`] = { g: x.g, c: tabung, d: t, at };
  return id;
}
function buangMasuk(id) {
  delete C.ubah['masuk:' + id];
  for (const k in C.adds) if (k.startsWith(`masuk-${id}-`)) delete C.adds[k];
}

/* ---------- Pindah duit antara akaun ---------- */
// Berapa boleh keluar dari satu akaun. Duit Kunci yang dah ditanda untuk tabung tak dikira.
const ada = (akaun, t) => Math.max(0, akaun === 'kunci' ? freeKunci(t) : balances(t)[akaun]);
const pindahan = (dari, ke, c, t) => ({ t: 'pindah', dari, ke, c, d: t, w: ((ke === 'belanja' ? mingguTambah(t) : weekOf(t)) || weekOf(t)).d, at: Date.now() });
function pindah(dari, ke, c, t) {
  const id = uid();
  C.ubah['pindah:' + id] = pindahan(dari, ke, c, t);
  return id;
}
const buangPindah = id => { delete C.ubah['pindah:' + id]; };
// Duit yang masuk Belanja (b, minggu d) mungkin dah dipindah lagi. Membuang yang asal akan mencipta duit yang tak wujud.
// Kalau tiada pindahan keluar, ia boleh dibuang walaupun dah dibelanja: minggu itu memang terlebih.
const bajetCukup = (d, b) => { const w = PLAN.weeks.find(w => w.d === d); return !w || !Object.values(C.ubah).some(v => v.t === 'pindah' && v.dari === 'belanja' && v.w === d) || w.b - b >= (S.weeks[d] || 0); };
const bolehBuang = id => { const v = C.ubah['pindah:' + id]; return v.ke !== 'belanja' || bajetCukup(v.w, v.c); };

/* ---------- Sambung plan ---------- */
// Bil dan duit masuk bulanan yang dah ada dalam plan, untuk disahkan sebelum plan disambung.
function monthly(u) {
  // Ubahan pada satu bulan sahaja tak menentukan bulan seterusnya, jadi hanya ubahan "ini dan seterusnya" dikira.
  const w = Object.fromEntries(Object.entries(u).filter(([, v]) => v.t !== 'x' || v.terus)), out = [], all = semua(w), asal = semua({});
  for (const sr of new Set(all.map(x => x.sr))) {
    const l = all.filter(x => x.sr === sr), last = l[l.length - 1], prev = l[l.length - 2], akhir = asal.filter(x => x.sr === sr).pop();
    if (akhir && !all.some(x => x.id === akhir.id)) continue;   // pengguna dah buang siri ini
    if (!prev || last.ulang || diff(last.od, planEnd(u)) > 45) continue;   // sekali sahaja, dah berulang sendiri, atau dah berhenti
    out.push({ sr, n: last.n, k: last.k, c: Math.abs(last.c), same: last.c === prev.c || !!w['x:' + last.id], d: addMonths(last.od, 1), day: last.d, ...(last.ke && { ke: last.ke }) });
  }
  return out;
}
function extend(u, d, rows = []) {
  const end = satOf(d);
  if (end > (u.tamat?.d || ASAL.end)) u.tamat = { ...u.tamat, t: 'tamat', d: end, at: Date.now() };
  for (const r of rows) if (r.c) u['item:sambung|' + r.sr] = { t: 'item', k: r.k, n: r.n, c: r.c, d: sameDay(r.d, r.day), ulang: 1, s: r.sr, ...(r.ke && { ke: r.ke }), at: Date.now() };   // kunci tetap, supaya dua peranti tak menambah dua kali
}
// Plan bersambung sendiri: bila tinggal kurang 45 hari, sambung sampai hujung bulan ketiga dari sekarang. Pulangkan null kalau belum perlu.
const SAMBUNG = 45;
function sambung(u0, t) {
  if (ASAL.none || diff(t, planEnd(u0)) >= SAMBUNG) return null;
  const rows = monthly(u0), u = panjang(u0, addDays(addMonths(t.slice(0, 7) + '-01', 4), -1));
  if (rows.length) Object.assign(u.tamat, { baru: planEnd(u0) }, rows.some(r => !r.same) && { habis: rows.filter(r => !r.same).map(r => r.n) });
  return u;
}

/* ---------- Pulihkan plan asal ---------- */
// Yang dah berlaku kekal: minggu lepas, bil dibayar, duit masuk. Hanya hari akan datang balik kepada asal.
function resetPlan(u, t) {
  for (const g of new Set(Object.values(u).filter(v => v.t === 'trip' || v.t === 'simpan').map(v => v.g))) cabut(u, g, t);
  const next = nextSunday(t), all = semua(u), keep = all.filter(x => locked(x, t));
  for (const k in u) {
    const v = u[k];
    if (v.t === 'had' || v.t === 'x' || (v.t === 'bajet' && v.d >= next)) delete u[k];
    else if (v.t === 'item') { const mine = keep.filter(x => x.src === k), last = mine.map(x => x.od).sort().pop(); if (!last) delete u[k]; else if (!v.s) v.to = last; }
  }
  for (const x of keep) if (!semua(u).some(y => y.id === x.id && y.d === x.d && y.c === x.c && y.n === x.n && y.ke === x.ke)) u['x:' + x.id] = billOf(x);
  // Yang asalnya jatuh pada masa lepas tapi dah dibuang atau dilewatkan: jangan hidupkan balik.
  for (const y of semua(u)) if (y.d <= t && !keep.some(x => x.id === y.id)) { const x = all.find(x => x.id === y.id); if (!x) u['x:' + y.id] = { ...billOf(y), off: 1 }; else if (x.d !== y.d || x.c !== y.c || x.n !== y.n || x.ke !== y.ke) u['x:' + y.id] = billOf(x); }
  if (t <= ASAL.end && !keep.some(x => x.d > ASAL.end)) delete u.tamat;
  const base = (ASAL.weeks.filter(w => w.d <= next).pop() || ASAL.weeks[0]).b;
  if (cuba(u, () => budgetAt(next)) !== base) setBudget(u, next, base);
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
// trip: {id, n, c, d, have: dah ada dalam tabung, g: tambahan dari Kunci, l: kira lebihan bajet}
function tripAt(u0, trip, b, t) {
  const u = salin(u0), from = nextSunday(t), last = addDays(nextSunday(addDays(trip.d, -1)), -7), n = Math.floor(diff(from, last) / 7) + 1, mula = trip.have + trip.g;
  u[`trip:${trip.id}:${from}`] = { t: 'trip', v: 2, g: trip.id, d: from, to: last, b, l: trip.l ? 1 : 0, m: mula, at: Date.now() };
  const spare = trip.l ? cuba(u, () => lebihan(from, last, trip.d)) : 0;
  const parts = rates(room(u, from, n, t), n, Math.max(0, trip.c - mula - spare)), saved = parts.reduce((m, x) => m + x.s * x.n, 0), fund = mula + saved + spare;
  let d = from;
  for (const x of parts) { if (x.s) u['simpan:' + trip.id + ':' + d] = { t: 'simpan', g: trip.id, n: trip.n, c: x.s, d, to: addDays(d, (x.n - 1) * 7), at: Date.now() }; x.d = d; d = addDays(d, x.n * 7); }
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
// Plan yang cukup panjang untuk tarikh d. Kalau perlu disambung, bil dan duit masuk bulanan dianggap sama.
function panjang(u0, d) {
  const u = salin(u0);
  if (d > planEnd(u)) extend(u, d, monthly(u).map(r => ({ ...r, c: r.same ? r.c : null })));
  return u;
}
// Tarikh yang boleh dicuba, seminggu sekali sampai 18 bulan. Dipakai satu demi satu supaya skrin tak tersekat.
const tryDates = t => Array.from({ length: 78 }, (_, i) => addDays(nextSunday(t), i * 7 + 8));

/* ---------- Trip yang dah disimpan ---------- */
// Rekod terkini trip. Trip dari v28 tiada rekod, jadi ia dibina daripada pindahan dan tabungnya.
function tripRec(u, id) {
  const all = Object.values(u).filter(v => v.t === 'trip' && v.g === id).sort((a, b) => a.d < b.d ? 1 : -1);
  if (all.length) return all[0];
  const l = Object.values(u).filter(v => v.t === 'simpan' && v.g === id).sort((a, b) => a.d < b.d ? -1 : 1);
  if (!l.length) return null;
  const g = C.goals[id], d = l[0].d, m = g ? Object.values(C.adds).filter(a => a.g === id && Math.abs(a.at - g.at) < 1000).reduce((s, a) => s + a.c, 0) : 0;
  return cuba(u, () => ({ g: id, d, to: l[l.length - 1].to, b: budgetAt(d), l: 0, m, lama: [[d, budgetAt(addDays(d, -7))]], v28: true }));
}
// Trip aktif sampai tarikhnya, bukan sampai pindahan terakhir, supaya kekurangan pada minggu akhir masih nampak.
const activeTrip = (id, t) => { const r = tripRec(C.ubah, id), by = C.goals[id]?.by; return !r || r.henti ? null : (r.v28 ? r.to > t : t <= (by > r.to ? by : r.to)) ? r : null; };
// Rekod v29 menulis bajet terus ke dalam plan. Tukar kepada rekod v2, yang terbaru dahulu, supaya setiap trip berdiri sendiri.
function naikTaraf(u, t) {
  const next = nextSunday(t), old = Object.entries(u).filter(([, v]) => v.t === 'trip' && v.v !== 2).sort((a, b) => b[1].at - a[1].at);
  for (const [k, r] of old) {
    if (r.to >= next) aturBajet(u, next, (d, was) => was !== r.b || d > r.to ? was : (r.lama.filter(x => x[0] <= d).pop() || r.lama[0])[1]);
    const { lama, ...v } = r; delete u[k]; u[`trip:${r.g}:${r.d}`] = { ...v, v: 2 };
  }
}
// Buang trip daripada plan: pindahan akan datang berhenti, dan bajet balik kepada asal. Minggu yang dah lepas kekal.
function cabut(u, id, t) {
  naikTaraf(u, t);
  const r = tripRec(u, id), next = nextSunday(t), last = addDays(next, -7);
  for (const k in u) {
    const v = u[k]; if (v.g !== id) continue;
    if (v.t === 'simpan') stopSaving(u, k, t);
    else if (v.t === 'trip') { if (v.d > last) delete u[k]; else { v.henti = 1; if (v.to > last) v.to = last; } }
  }
  if (r?.v28) aturBajet(u, next, (d, was) => was === r.b ? r.lama[0][1] : was);
}
// Berapa kurang tabung ini berbanding plan sebelum hari cut. Biasanya ada dua hari kelonggaran selepas setiap Ahad.
function behind(id, t, cut = addDays(t, -1)) {
  const r = activeTrip(id, t); return r ? Math.max(0, patut(id, r, cut) - saved(id)) : 0;
}
// Jumlah yang patut ada dalam tabung sebelum hari cut, ikut plan yang disimpan.
function patut(id, r, cut) {
  let due = r.m;
  for (const v of Object.values(C.ubah)) if (v.t === 'simpan' && v.g === id) for (let d = v.d; d <= v.to && d < cut; d = addDays(d, 7)) if (d >= r.d) due += v.c;
  if (r.l) due += lebihan(r.d, r.to, C.goals[id].by < cut ? C.goals[id].by : cut);
  return due;
}
// Berapa kurang pada tarikh trip kalau plan yang disimpan diikut. Sama dengan "Kurang" dalam skrin trip semasa ia disimpan.
function kurangTrip(id, t) {
  const r = activeTrip(id, t), g = C.goals[id]; if (!r) return null;
  const extra = Math.max(0, saved(id) - patut(id, r, addDays(t, 1)));
  return Math.max(0, g.c - (patut(id, r, g.by) + extra - behind(id, t)));
}
