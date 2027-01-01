'use strict';
// Kiraan duit. Sama dengan index.html yang asal. Semua duit dalam sen.
// ASAL ialah plan asal dan tak pernah diubah. PLAN ialah ASAL campur ubahan pengguna (lihat pasang). Tanpa ubahan, PLAN === ASAL.
const PLAN_KEY = 'plan-simpanan-plan';   // plan yang diterima melalui sync
const ASAL = window.PLAN_SAYA || (() => { try { return JSON.parse(localStorage.getItem(PLAN_KEY)); } catch { return null; } })()
  || { none: true, first: '2026-12-27', end: '2027-04-16', start: { d: '2026-12-26', simpanan: 0, kunci: 0 }, weeks: [], tx: [] };
const KEY = 'plan-simpanan-v1';
const BACKUP_KEY = 'plan-simpanan-salinan';   // tarikh salinan terakhir sahaja
const MAX = 999999999;
const HAD = 40000;
let PLAN, LOW, END, BILLS, AUTO;   // AUTO: duit mingguan, elaun dan simpanan trip
function guna(plan, low) {
  PLAN = plan; LOW = low; END = plan.end;
  BILLS = plan.tx.filter(x => x.k === 'bil').map(x => ({ ...x, id: x.id || x.d + '|' + x.n, c: -x.c }));
  AUTO = plan.tx.filter(x => x.k !== 'bil');
}
guna(ASAL, HAD);

/* ---------- Tarikh dan duit ---------- */
const DAYS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
const utc = d => Date.parse(d + 'T00:00:00Z');
const addDays = (d, n) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);
const diff = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const dm = d => +d.slice(8) + ' ' + MONTHS[+d.slice(5, 7) - 1];
const dayName = d => DAYS[new Date(utc(d)).getUTCDay()];
function today() {
  const n = new Date();
  return [n.getFullYear(), String(n.getMonth() + 1).padStart(2, '0'), String(n.getDate()).padStart(2, '0')].join('-');
}
const rm = c => (c < 0 ? '-' : '') + 'RM' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// '1,234.50' -> 123450. Pulangkan null kalau bukan jumlah yang sah.
function parseRM(s) {
  s = s.trim().replace(/^rm\s*/i, '');
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s.replace(/,/g, '')) * 100);
}
function readRM(s) {
  const c = parseRM(s);
  if (c == null) return { err: 'Tulis jumlah macam 60 atau 60.50.' };
  return c > MAX ? { err: `Jumlah terlalu besar. Paling banyak ${rm(MAX)}.` } : { c };
}

/* ---------- Simpanan data ---------- */
// paid:  { idBil: {date, at} }   weeks: { tarikhAhad: sen }   recs: [{date, at, simpanan?, kunci?}]
const empty = () => ({ app: KEY, paid: {}, weeks: {}, recs: [] });
const isDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(utc(d));
const isSen = n => Number.isInteger(n) && n >= 0;
function clean(raw) {
  if (!raw || raw.app !== KEY) return null;
  const s = empty();
  for (const b of BILLS) { const p = raw.paid?.[b.id]; if (p && isDate(p.date) && Number.isFinite(p.at)) s.paid[b.id] = { date: p.date, at: p.at }; }
  for (const w of PLAN.weeks) { const v = raw.weeks?.[w.d]; if (isSen(v)) s.weeks[w.d] = v; }
  for (const r of Array.isArray(raw.recs) ? raw.recs : []) {
    if (!r || !isDate(r.date) || !Number.isFinite(r.at)) continue;
    const o = { date: r.date, at: r.at };
    if (isSen(r.simpanan)) o.simpanan = r.simpanan;
    if (isSen(r.kunci)) o.kunci = r.kunci;
    if ('simpanan' in o || 'kunci' in o) s.recs.push(o);
  }
  return s;
}
// Salinan dari fail: satu nilai tak sah, seluruh fail ditolak.
function checkBackup(raw, t) {
  const obj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const day = d => isDate(d) && addDays(d, 0) === d && d >= PLAN.start.d && d <= t;
  const sen = n => isSen(n) && n <= MAX;
  const time = n => Number.isFinite(n) && n >= 0;
  if (!obj(raw) || raw.app !== KEY || !obj(raw.paid) || !obj(raw.weeks) || !Array.isArray(raw.recs)) return null;
  const ok = Object.entries(raw.paid).every(([id, p]) => BILLS.some(b => b.id === id) && obj(p) && day(p.date) && time(p.at))
    && Object.entries(raw.weeks).every(([d, v]) => PLAN.weeks.some(w => w.d === d) && sen(v))
    && raw.recs.every(r => obj(r) && day(r.date) && time(r.at) && ('simpanan' in r || 'kunci' in r)
      && ['simpanan', 'kunci'].every(k => !(k in r) || sen(r[k])));
  return ok ? clean(raw) : null;
}
function load() {
  try { return clean(JSON.parse(localStorage.getItem(KEY))) || empty(); }
  catch { return empty(); }
}
let S = load();

/* ---------- Plan yang boleh diubah ---------- */
// masuk:id ialah duit tak tetap yang dah diterima, pindah:id ialah duit yang dipindah antara akaun. Bentuknya dalam ciri.js
// u: {had:{t,c}, tamat:{t,d,baru?,habis?}, salin:{t,d?,n?} (tarikh salinan data dan tarikh ingatkan semula), 'bajet:tarikhAhad':{t,d,b}, 'item:id':{t,k,n,c,d,ulang?,to?,s?}, 'x:idKejadian':{t,n,c,d,off?,terus?}, 'simpan:...':{t,g,n,c,d,to}, 'trip:idTabung:tarikh':{t,v:2,g,d,to,b,l,m,henti?}}
// Bajet trip (b) hanya menurunkan bajet minggu d hingga to, jadi bajet asal kembali sendiri. Rekod v29 tiada v dan ada lama.
const addMonths = (d, n) => {
  const m = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n, y = Math.floor(m / 12), k = String(m % 12 + 1).padStart(2, '0');
  return `${y}-${k}-${String(Math.min(+d.slice(8), new Date(Date.UTC(y, m % 12 + 1, 0)).getUTCDate())).padStart(2, '0')}`;
};
// Hari yang sama seperti `day`, dalam bulan `od`.
const sameDay = (od, day) => { const last = +addDays(addMonths(od.slice(0, 7) + '-01', 1), -1).slice(8); return od.slice(0, 8) + String(Math.min(+day.slice(8), last)).padStart(2, '0'); };
const planEnd = u => u.tamat && u.tamat.d > ASAL.end ? u.tamat.d : ASAL.end;
// Semua bil dan duit masuk selepas ubahan. od: tarikh asal, sr: siri bulanan yang sama, src: sumbernya.
function semua(u) {
  const end = planEnd(u), rows = ASAL.tx.filter(x => x.k !== 'pindah').map(x => ({ ...x, id: x.d + '|' + x.n, od: x.d, sr: x.k + '|' + x.n, src: 'asal' }));
  for (const [k, v] of Object.entries(u)) if (v.t === 'item')
    for (let i = 0, d = v.d; d <= end && d <= (v.to || end); d = addMonths(v.d, ++i)) {
      rows.push({ d, n: v.n, k: v.k, c: v.k === 'bil' ? -v.c : v.c, id: k.slice(5) + '|' + d.slice(0, 7), od: d, sr: v.s || k, src: k, ulang: !!v.ulang, ke: v.ke });
      if (!v.ulang) break;
    }
  const out = [], bawa = new Map();   // ubahan "ini dan seterusnya" dibawa ke bulan berikutnya
  for (const r of rows.sort((a, b) => a.od < b.od ? -1 : a.od > b.od ? 1 : 0)) {
    const own = u['x:' + r.id], key = r.sr + '>' + r.src;
    if (own?.terus) bawa.set(key, own);
    const v = own || bawa.get(key);
    if (!v) { out.push(r); continue; }
    if (v.off) continue;
    out.push({ ...r, n: v.n, c: r.c < 0 ? -v.c : v.c, d: own ? v.d : sameDay(r.od, v.d), ke: v.ke });
  }
  return out;
}
// ke: 'simpanan', 'kunci' atau 'separuh'. Tiada ke bermaksud pengguna belum pilih, dan duit kekal dalam Simpanan.
const keKunci = (ke, c) => ke === 'kunci' ? c : ke === 'separuh' ? c - Math.floor(c / 2) : 0;
function susun(u) {
  const end = planEnd(u), trips = Object.values(u).filter(v => v.t === 'trip' && v.v === 2), steps = Object.values(u).filter(v => v.t === 'bajet').sort((a, b) => a.d < b.d ? -1 : 1), weeks = [];
  let base = ASAL.weeks[0];
  for (let d = ASAL.weeks[0].d, i = 0; d <= end; d = addDays(d, 7), i++) {
    base = ASAL.weeks[i] || base;
    const step = steps.filter(v => v.d <= d).pop(), b = Math.min(step ? step.b : base.b, ...trips.filter(v => v.d <= d && d <= v.to).map(v => v.b)), s = addDays(d, 6);
    weeks.push({ d, s: s < end ? s : end, b, p: Math.min(base.p, b) });
  }
  const tx = semua(u).filter(x => x.d <= end);
  for (const w of weeks) {
    const x = ASAL.tx.find(x => x.k === 'pindah' && x.d === w.d);
    if (x || w.d > ASAL.end) tx.push({ d: w.d, n: 'Pindah ke Belanja', k: 'pindah', c: -w.b });
    for (const v of Object.values(u)) if (v.t === 'simpan' && v.d <= w.d && w.d <= v.to) tx.push({ d: w.d, n: v.n, k: 'simpan', c: -v.c });
  }
  // Elaun atau gaji yang pengguna pilih masuk Kunci (ke): masuk Simpanan dahulu, kemudian bahagiannya pindah ke Kunci pada hari yang sama.
  for (const x of tx.filter(x => x.k === 'elaun')) { const c = keKunci(x.ke, x.c); if (c) tx.push({ d: x.d, n: x.n, k: 'simpan', c: -c, ke: x.ke }); }
  // Duit tak tetap (masuk:): b menambah bajet minggu w. Anggaran belanja naik sama, jadi lebihan yang plan jangka ke Kunci tak berubah.
  // Pindahan (pindah:) ditulis dalam bentuk yang sama: tolak dari satu akaun, tambah pada satu lagi. Bajet minggu tak pernah di bawah RM0.
  const masuk = Object.values(u).filter(v => v.t === 'masuk'), sisi = (v, a) => v.ke === a ? v.c : v.dari === a ? -v.c : 0;
  const alih = Object.values(u).filter(v => v.t === 'pindah').map(v => ({ d: v.d, at: v.at, w: v.w, s: sisi(v, 'simpanan'), k: sisi(v, 'kunci'), b: sisi(v, 'belanja') }));
  for (const w of weeks) {
    const x = [...masuk, ...alih].reduce((m, v) => m + (v.w === w.d ? v.b : 0), 0), b = Math.max(0, w.b + x);
    if (x) Object.assign(w, { b, p: Math.min(b, Math.max(0, w.p + x)), x: b - w.b });
  }
  return { ...ASAL, end, weeks, masuk, alih, tx: tx.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0) };
}
function pasang(u) {
  if (ASAL.none || !u || !Object.keys(u).length) return guna(ASAL, HAD);
  guna(susun(u), u.had ? u.had.c : HAD);
}

/* ---------- Kiraan ---------- */
const weekOf = d => PLAN.weeks.find(w => d >= w.d && d <= addDays(w.d, 6));
const logged = w => w.d in S.weeks;
const leftOf = w => Math.max(0, w.b - (logged(w) ? S.weeks[w.d] : w.p));
// Baki Belanja masuk Kunci hari Sabtu. Kalau minggu itu belum diisi, tunggu esoknya dan guna anggaran.
const swept = (w, d) => d > w.s || (d === w.s && logged(w));

// Baki sebenar terakhir yang diisi untuk akaun ini, sehingga tarikh d.
function anchor(acc, d) {
  let a = { date: PLAN.start.d, at: 0, v: PLAN.start[acc], first: true };
  for (const r of S.recs) {
    if (!(acc in r) || r.date > d) continue;
    if (r.date > a.date || (r.date === a.date && r.at > a.at)) a = { date: r.date, at: r.at, v: r[acc] };
  }
  return a;
}
// Duit tak tetap dan pindahan yang masuk atau keluar dari akaun f ('s' Simpanan, 'k' Kunci) selepas baki terakhir a, sehingga tarikh d.
const masukSince = (f, a, d) => [...(PLAN.masuk || []), ...(PLAN.alih || [])].reduce((m, x) => m + (x.d <= d && (x.d > a.date || (x.d === a.date && x.at > a.at)) ? x[f] : 0), 0);
function simpananSince(a, d) {
  let v = a.v + masukSince('s', a, d);
  for (const x of AUTO) if (x.d > a.date && x.d <= d) v += x.c;
  for (const b of BILLS) {
    const p = S.paid[b.id];
    if (p && p.date <= d && (p.date > a.date || (p.date === a.date && p.at > a.at))) v -= b.c;
  }
  return v;
}
// Lebihan yang dipindah pada 16 Apr, tolak bil yang belum dibayar.
function finalMove(d) {
  const owed = BILLS.reduce((t, b) => t + (S.paid[b.id] ? 0 : b.c), 0);
  return Math.max(0, simpananSince(anchor('simpanan', addDays(END, -1)), d) - owed);
}
function balances(d) {
  const as = anchor('simpanan', d), ak = anchor('kunci', d), w = weekOf(d);
  let simpanan = simpananSince(as, d), kunci = ak.v + masukSince('k', ak, d);
  for (const x of PLAN.weeks) if (x.s > ak.date && x.s <= d && swept(x, d)) kunci += leftOf(x);
  for (const x of AUTO) if (x.k === 'simpan' && x.d > ak.date && x.d <= d) kunci -= x.c;
  if (d >= END) {
    if (as.date < END) simpanan -= finalMove(d);
    if (ak.date < END) kunci += finalMove(d);
  }
  const belanja = w && !swept(w, d) ? Math.max(0, w.b - (S.weeks[w.d] || 0)) : 0;
  return { belanja, simpanan, kunci };
}
// Bil sebelum hari ini yang belum dibayar.
function overdue(t) {
  const list = BILLS.filter(b => b.d < t && !S.paid[b.id]);
  return { list, sum: list.reduce((n, b) => n + b.c, 0) };
}
// Rekod baki pada atau selepas tarikh bil: tak pasti sama ada bil dah termasuk, jadi perlu tanya.
function balanceToAsk(b, t) {
  const a = anchor('simpanan', t);
  return !a.first && a.date >= b.d ? a : null;
}
function payBill(b, t, included) {
  const a = anchor('simpanan', t);
  S.paid[b.id] = included ? { date: a.date, at: a.at - 1 } : { date: t, at: Date.now() };
}
// Hari pindahan ke Kunci, tapi belanja minggu itu belum diisi.
const waitingSweep = d => PLAN.weeks.some(w => w.s === d && !logged(w));
// Duit yang masih dalam Simpanan selepas tamat plan sebab ada bil belum dibayar.
function heldForBills(d) {
  if (d < END || anchor('simpanan', d).date >= END) return 0;
  return BILLS.reduce((n, b) => n + (S.paid[b.id] ? 0 : b.c), 0);
}
// Satu lajur setiap minggu. part: bahagian bajet yang tinggal untuk Kunci.
function weekBars(t) {
  const now = t <= END ? weekOf(t) : null;
  return PLAN.weeks.map(w => {
    const state = w === now ? 'now' : w.d > t ? 'next' : 'past', spent = S.weeks[w.d] || 0;
    const left = state === 'now' ? Math.max(0, w.b - spent) : state === 'past' ? leftOf(w) : 0;
    return { state, known: logged(w), part: w.b ? left / w.b : 0, over: spent > w.b };
  });
}
function needBackup(last, t, days = 14) {
  const any = Object.keys(S.paid).length || Object.keys(S.weeks).length || S.recs.length;
  return !!any && (!isDate(last) || diff(last, t) > days);
}
function planned(d) {
  let simpanan = PLAN.start.simpanan, kunci = PLAN.start.kunci;
  for (const x of PLAN.tx) if (x.d <= d) { simpanan += x.c; if (x.k === 'simpan') kunci -= x.c; }
  for (const w of PLAN.weeks) if (w.s <= d) kunci += w.b - w.p;
  if (d >= END) { kunci += simpanan; simpanan = 0; }
  return { simpanan, kunci };
}
// Jangkaan Simpanan dari baki hari ini hingga sehari sebelum pindahan akhir.
function lowSpells(t) {
  const from = t < PLAN.first ? PLAN.first : t, spells = [];
  let v = balances(from).simpanan, min = { v: Infinity };
  for (const b of BILLS) if (b.d <= from && !S.paid[b.id]) v -= b.c;
  for (let d = from; d < END; d = addDays(d, 1)) {
    if (d > from) {
      for (const x of AUTO) if (x.d === d) v += x.c;
      for (const b of BILLS) if (b.d === d && !S.paid[b.id]) v -= b.c;
    }
    if (v < min.v) min = { v, d };
    if (v < LOW) {
      const last = spells[spells.length - 1];
      if (last && addDays(last.to, 1) === d) { last.to = d; last.min = Math.min(last.min, v); }
      else spells.push({ from: d, to: d, min: v });
    }
  }
  return { spells, min, from };
}

