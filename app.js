'use strict';
let C = cleanC(readJSON(CKEY)) || emptyC();

/* ---------- Alat ---------- */
const $ = id => document.getElementById(id);
function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) if (v != null) k in n ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.flat(3).filter(k => k != null && k !== false));
  return n;
}
function svg(tag, attrs, text) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  return n;
}
const ICONS = { kiri: 'M16 3l-9 9 9 9', kanan: 'M8 3l9 9-9 9', tutup: 'M5 5l14 14M19 5L5 19' };
function icon(k) { const s = svg('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }); s.append(svg('path', { d: ICONS[k] })); return s; }
const btn = (label, onclick, cls = 'btn', more = {}) => el('button', { type: 'button', className: cls, onclick, ...more }, label);
const link = (label, k, cls = 'text', more = {}) => el('a', { href: '#' + k, className: cls, ...more }, label);
const p = (cls, ...t) => el('p', { className: cls }, ...t);
function money(c, cls = '') {
  const [r, s] = rm(Math.abs(c)).slice(2).split('.');
  return el('p', { className: 'num ' + cls }, c < 0 ? '-' : '', el('span', { className: 'rm' }, 'RM'), r, el('span', { className: 'rm' }, '.' + s));
}
const card = (cls, ...k) => el('section', { className: 'card ' + cls }, ...k);
const head = (t, ...right) => el('div', { className: 'row' }, el('h2', {}, t), ...right);
const track = (part, label) => el('div', { className: 'track', role: 'img', 'aria-label': label }, el('i', { style: `width:${Math.max(0, Math.min(1, part)) * 100}%` }));
// Gambar hiasan. Teks alternatif kosong sebab ia tak membawa maklumat.
const photo = (name, cls, width, height) => el('img', { src: `gambar/${name}.jpg`, alt: '', className: 'photo ' + cls, width, height, decoding: 'sync', onerror: e => e.target.remove() });
const weekName = w => `${dm(w.d)} hingga ${dm(w.s)}`;

let toastTimer;
function toast(msg, label, fn) {
  const t = $('toast');
  t.replaceChildren(el('span', {}, msg), ...(label ? [btn(label, () => { t.hidden = true; fn(); }, '')] : []));
  t.hidden = false; clearTimeout(toastTimer);
  const hide = () => { t.matches(':hover') || t.contains(document.activeElement) ? toastTimer = setTimeout(hide, 2000) : t.hidden = true; };
  toastTimer = setTimeout(hide, label ? 10000 : 4000);
}

/* ---------- Simpan ---------- */
let syncTimer;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(CKEY, JSON.stringify(C)); $('nostore').hidden = true; }
  catch { $('nostore').hidden = false; }
  render();
  if (syncOn() && auth) { touch(); clearTimeout(syncTimer); syncTimer = setTimeout(sync, 1200); }
}
// Satu perubahan: boleh dibatalkan, dan mungkin membuka pelekat baru.
function commit(fn, msg, undo = true) {
  const s = JSON.stringify(S), c = JSON.stringify(C), had = badges(today()).filter(b => b.done).map(b => b.id);
  fn(); save();
  if (msg) undo ? toast(msg, 'Batal', () => { S = JSON.parse(s); C = JSON.parse(c); save(); }) : toast(msg);
  const won = badges(today()).find(b => b.done && !had.includes(b.id));
  if (won) celebrate(won);
}

/* ---------- Dialog ---------- */
let back;
function open(node, label) {
  const d = $('dlg');
  if (!d.open) back = document.activeElement?.dataset?.k;
  d.className = ''; d.replaceChildren(node);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
const shut = () => $('dlg').close();
$('dlg').addEventListener('close', () => { focusKey(back); });
// Tekan di luar menutup dialog, kecuali kalau ada sesuatu yang dah ditaip.
$('dlg').addEventListener('click', e => { if (e.target === $('dlg') && ![...$('dlg').querySelectorAll('input:not([type=radio])')].some(i => i.value !== i.defaultValue)) shut(); });
const dialogHead = t => el('div', { className: 'row dlg-bar' }, el('h2', { id: 'dlg-title' }, t), btn(icon('tutup'), shut, 'icon', { 'aria-label': 'Tutup' }));
// fields: {id,label,type:'rm'|'text'|'date'|'chips',value,options,hint,huge,...}. go(nilai) pulangkan {id: ralat} atau tiada.
function ask({ title, note, before, fields, ok, go, after }) {
  const get = f => f.type === 'chips' ? form.querySelector(`[name=${f.id}]:checked`)?.value : $('d-' + f.id).value.trim();
  const make = f => {
    const err = el('p', { className: 'bad', id: 'e-' + f.id, hidden: true }), hint = f.hint && p('muted', f.hint);
    if (f.type === 'chips') return el('fieldset', { className: 'field' }, el('legend', {}, f.label), el('div', { className: 'wrap' }, f.options.map(([v, l]) =>
      el('label', { className: 'chip' }, el('input', { type: 'radio', name: f.id, value: v, checked: v === f.value }), l))), hint, err);
    const input = el('input', { id: 'd-' + f.id, type: f.type === 'rm' ? 'text' : f.type, value: f.value || '', name: f.id, autocomplete: f.auto || 'off', spellcheck: f.type === 'text', 'aria-describedby': 'e-' + f.id });
    input.defaultValue = input.value;
    if (f.type === 'rm') input.inputMode = 'decimal';
    input.enterKeyHint = 'done';
    if (f.type === 'text') input.maxLength = f.max || 40;
    if (f.min) input.min = f.min; if (f.maxDate) input.max = f.maxDate;
    return el('div', { className: 'field' }, el('label', { for: 'd-' + f.id }, f.label), f.type === 'rm' ? el('div', { className: 'money' + (f.huge ? ' huge' : '') }, el('span', { 'aria-hidden': 'true' }, 'RM'), input) : input, hint, err);
  };
  const send = el('button', { className: 'btn', type: 'submit' }, ok);
  const form = el('form', { noValidate: true, onsubmit: async e => {
    e.preventDefault();
    if (send.ariaBusy === 'true') return;
    const v = {}, errs = {};
    for (const f of fields) {
      const raw = get(f);
      if (f.type === 'rm') { if (!raw) { v[f.id] = null; if (!f.optional) errs[f.id] = 'Isi jumlah.'; } else { const r = readRM(raw); r.err ? errs[f.id] = r.err : !r.c && !f.zero ? errs[f.id] = 'Jumlah mesti lebih daripada RM0.00.' : v[f.id] = r.c; } }
      else { v[f.id] = raw || ''; if (!raw && !f.optional) errs[f.id] = f.type === 'date' ? 'Pilih tarikh.' : 'Isi bahagian ini.';
        if (f.type === 'date' && raw && (!isDate(raw) || (f.min && raw < f.min) || (f.maxDate && raw > f.maxDate))) errs[f.id] = f.maxDate ? `Pilih tarikh antara ${dm(f.min)} dan ${dm(f.maxDate)}.` : `Pilih tarikh selepas ${dm(addDays(f.min, -1))}.`; }
    }
    if (!Object.keys(errs).length) {
      const wait = setTimeout(() => { send.ariaBusy = 'true'; send.textContent = 'Sekejap…'; }, 0);
      send.ariaBusy = 'true';
      try { Object.assign(errs, await go(v) || {}); }
      finally { clearTimeout(wait); send.ariaBusy = 'false'; send.textContent = ok; }
    }
    let first;
    for (const f of fields) {
      const x = $('e-' + f.id); if (!x) return;
      x.textContent = errs[f.id] || ''; x.hidden = !errs[f.id];
      const i = $('d-' + f.id); i?.setAttribute('aria-invalid', !!errs[f.id]);
      if (errs[f.id] && !first) first = i;
    }
    first?.focus();
  } }, dialogHead(title), note && p('muted', note), before, fields.map(make), send, after);
  open(form);
  if (matchMedia('(min-width: 640px)').matches || fields[0].huge) form.querySelector('input:not([type=radio])')?.focus();
}
function celebrate(b) {
  const now = $('dlg').open;
  if (now) shut();
  open(el('div', { className: 'pop won' }, sticker(b.id), el('h2', { id: 'dlg-title' }, 'Pelekat baru: ' + b.n), p('muted', b.how), btn('Tutup', shut)));
}

/* ---------- Pelekat dan balang ---------- */
const ART = {
  mula: '<rect x="28" y="20" width="44" height="58" rx="6" fill="#fff" stroke="#22315A"/><path d="M37 35h26M37 46h26M37 57h14" stroke="#5C72AE"/><circle cx="66" cy="68" r="13" fill="#A9BCE6" stroke="#22315A"/><path d="M60 68l4 4 8-8" stroke="#22315A"/>',
  daun: '<path d="M50 84V46" stroke="#22315A" stroke-width="5"/><path d="M50 52C28 52 22 38 22 24c18 0 28 8 28 28z" fill="#CBD6F0" stroke="#22315A"/><path d="M50 62c18 0 26-10 27-26-18 0-27 9-27 26z" fill="#A9BCE6" stroke="#22315A"/>',
  bajet: '<path d="M50 16l28 10v20c0 20-12 32-28 38-16-6-28-18-28-38V26z" fill="#A9BCE6" stroke="#22315A"/><path d="M37 50l9 10 18-20" stroke="#22315A" stroke-width="5"/>',
  api: '<path d="M52 14c4 14 24 22 24 44a26 26 0 0 1-52 0c0-12 7-18 11-26 4 4 6 8 6 12 8-6 12-16 11-30z" fill="#C05A4C" stroke="#22315A"/><path d="M51 50c2 8 11 11 11 21a12 12 0 0 1-24 0c0-8 9-12 13-21z" fill="#F3DCD5" stroke="#22315A"/>',
  balang: '<path d="M32 28c-6 4-10 10-10 18v26a10 10 0 0 0 10 10h36a10 10 0 0 0 10-10V46c0-8-4-14-10-18z" fill="#fff" stroke="#22315A"/><path d="M23 48h54v24a9 9 0 0 1-9 9H32a9 9 0 0 1-9-9z" fill="#A9BCE6"/><rect x="29" y="16" width="42" height="12" rx="5" fill="#5C72AE" stroke="#22315A"/><circle cx="42" cy="63" r="8" fill="#DDA79D" stroke="#22315A"/><circle cx="58" cy="68" r="8" fill="#DDA79D" stroke="#22315A"/>',
  jam: '<path d="M30 18h40M30 82h40" stroke="#22315A" stroke-width="6"/><path d="M34 20c0 16 12 20 12 30S34 64 34 80h32c0-16-12-20-12-30s12-14 12-30z" fill="#fff" stroke="#22315A"/><path d="M39 32h22c-3 6-8 9-11 14-3-5-8-8-11-14zM37 79c1-10 8-13 13-13s12 3 13 13z" fill="#C05A4C"/>',
  piala: '<path d="M32 26H20c0 14 6 20 15 21M68 26h12c0 14-6 20-15 21" stroke="#22315A"/><path d="M32 18h36v22c0 12-8 19-18 19s-18-7-18-19z" fill="#DDA79D" stroke="#22315A"/><path d="M50 59v13" stroke="#22315A" stroke-width="6"/><rect x="34" y="72" width="32" height="11" rx="4" fill="#5C72AE" stroke="#22315A"/>',
  resit: '<path d="M28 16h44v66l-7-5-7 5-8-5-8 5-7-5-7 5z" fill="#CBD6F0" stroke="#22315A"/><path d="M38 32h24M38 43h24" stroke="#22315A"/><path d="M39 58l7 7 14-14" stroke="#22315A" stroke-width="5"/>',
};
function sticker(id) {
  const s = svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true', class: 'stick-shadow', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  s.innerHTML = `<g stroke="#fff" stroke-width="13" style="--w:1">${ART[id].replace(/ (stroke|stroke-width|fill)="[^"]*"/g, '')}</g><g stroke-width="3">${ART[id]}</g>`;
  return s;
}
const JAR = 'var(--c-kunci)';
let jarNo = 0;   // id potongan mesti unik: logo dalam menu pun sebuah balang
function jar(part) {
  const h = 74 * Math.max(0, Math.min(1, part)), id = 'j' + ++jarNo;
  const s = svg('svg', { viewBox: '0 0 88 108', 'aria-hidden': 'true' });
  s.innerHTML = `<clipPath id="${id}"><path d="M22 22C12 28 8 36 8 46v40a14 14 0 0 0 14 14h44a14 14 0 0 0 14-14V46c0-10-4-18-14-24z"/></clipPath>
    <g clip-path="url(#${id})"><rect width="88" height="108" fill="var(--surface)" opacity=".6"/><g class="cair"><rect y="${100 - h}" width="88" height="108" fill="${JAR}"/>${h ? `<path d="M0 ${100 - h}h88" stroke="var(--ink)" stroke-width="2"/>` : ''}</g></g>
    <path d="M22 22C12 28 8 36 8 46v40a14 14 0 0 0 14 14h44a14 14 0 0 0 14-14V46c0-10-4-18-14-24z" fill="none" stroke="var(--ink)" stroke-width="3"/><rect x="18" y="8" width="52" height="14" rx="6" fill="var(--ink)"/>`;
  return s;
}

/* ---------- Borang ---------- */
const dayText = (d, t) => d === t ? 'Hari ini' : d === addDays(t, -1) ? 'Semalam' : `${dayName(d)}, ${dm(d)}`;
const lastDay = t => t > END ? END : t;
function logSpend(d) {
  const t = today(), max = lastDay(t);
  if (t < PLAN.first) return toast(`Plan bermula ${dm(PLAN.first)}.`);
  const often = usual();
  const store = v => { shut(); commit(() => { addSpend(v); just = 'hari' + v.d; }, `${rm(v.c)} dicatat.`); };
  ask({ title: 'Catat belanja', ok: 'Simpan', fields: [
    { id: 'c', label: 'Jumlah', type: 'rm', huge: true },
    { id: 'k', label: 'Untuk apa', type: 'chips', value: 'makan', options: Object.entries(CATS).map(([k, n]) => [k, n]) },
    { id: 'n', label: 'Nota (boleh kosong)', type: 'text', max: 60, optional: true },
    { id: 'd', label: 'Tarikh', type: 'date', value: d || max, min: PLAN.first, maxDate: max },
  ], before: often.length ? el('div', {}, p('muted', 'Ulang dengan satu tekan'), el('div', { className: 'strip' }, often.map(x =>
    btn(`${x.n || CATS[x.k]} ${rm(x.c)}`, () => store({ ...x, d: d || max }), 'chip')))) : null,
  go: v => store(v) });
}
function setTotal(w) {
  ask({ title: 'Jumlah belanja minggu', note: weekName(w), ok: 'Simpan', fields: [{ id: 'c', label: 'Jumlah semua belanja', type: 'rm', huge: true, zero: true, value: logged(w) ? (S.weeks[w.d] / 100).toFixed(2) : '', hint: 'Untuk minggu yang tak dicatat satu-satu. Tulis 0 kalau tiada.' }],
    go: v => { shut(); commit(() => { S.weeks[w.d] = v.c; }, 'Jumlah minggu disimpan.'); } });
}
function newGoal(id) {
  const t = today(), g = C.goals[id];
  ask({ title: g ? 'Ubah tabung' : 'Tabung baru', ok: 'Simpan', note: g ? null : 'Tabung menanda sebahagian duit Kunci untuk satu tujuan. Baki akaun tak berubah.', fields: [
    { id: 'n', label: 'Simpan untuk apa', type: 'text', value: g?.n }, { id: 'c', label: 'Sasaran', type: 'rm', value: g && (g.c / 100).toFixed(2) },
    { id: 'by', label: 'Nak cukup sebelum (boleh kosong)', type: 'date', optional: true, value: g?.by, min: g?.by && g.by < t ? g.by : addDays(t, 1) }],
    go: v => { shut(); commit(() => { C.goals[id || uid()] = { n: v.n, c: v.c, by: v.by, at: g?.at || Date.now() }; }, 'Tabung disimpan.'); } });
}
function moveGoal(id, out) {
  const t = today(), g = C.goals[id], free = freeKunci(t), have = saved(id), pace = goalPace(id, t);
  ask({ title: `${out ? 'Keluarkan dari' : 'Masukkan ke'} ${g.n}`, ok: out ? 'Keluarkan' : 'Masukkan',
    note: out ? `Dalam tabung ini ada ${rm(have)}.` : `Duit Kunci yang belum ditanda: ${rm(Math.max(0, free))}.`,
    fields: [{ id: 'c', label: 'Jumlah', type: 'rm', huge: true, hint: !out && pace.week ? `Ikut sasaran: ${rm(pace.week)} seminggu.` : null }],
    go: v => {
      if (out && v.c > have) return { c: `Paling banyak ${rm(have)}.` };
      if (!out && v.c > free) return { c: `Duit Kunci yang belum ditanda tinggal ${rm(Math.max(0, free))}.` };
      shut(); commit(() => { C.adds[uid()] = { g: id, c: out ? -v.c : v.c, d: t, at: Date.now() }; }, out ? `${rm(v.c)} dikeluarkan.` : `${rm(v.c)} masuk ${g.n}.`);
    } });
}
function dropGoal(id) {
  commit(() => { for (const a in C.adds) if (C.adds[a].g === id) delete C.adds[a]; delete C.goals[id]; }, 'Tabung dibuang. Duitnya kekal dalam Kunci.');
}
function newWant() {
  const t = today();
  ask({ title: 'Nak beli apa', ok: 'Mula tunggu', fields: [{ id: 'n', label: 'Barang', type: 'text' }, { id: 'c', label: 'Harga', type: 'rm' },
    { id: 'w', label: 'Fikir berapa lama', type: 'chips', value: '7', options: [['1', '1 hari'], ['3', '3 hari'], ['7', '7 hari'], ['30', '30 hari']] }],
    go: v => { shut(); commit(() => { C.wants[uid()] = { n: v.n, c: v.c, d: t, until: addDays(t, +v.w), at: Date.now() }; }, `Fikir dulu sampai ${dm(addDays(t, +v.w))}.`); } });
}
function endWant(id, end) {
  const x = C.wants[id], t = today();
  commit(() => { C.wants[id] = { ...x, end, on: t }; }, end === 'batal' ? `${rm(x.c)} tak jadi dibelanja.` : null);
  if (end === 'beli') toast(`${x.n} ditanda dah beli.`, currentWeek(t) && 'Catat belanja', currentWeek(t) && (() => commit(() => addSpend({ d: t, c: x.c, k: 'lain', n: x.n }), `${rm(x.c)} dicatat.`)));
}
function setBalance() {
  const t = today();
  if (t < PLAN.first) return toast(`Plan bermula ${dm(PLAN.first)}.`);
  ask({ title: 'Isi baki sebenar', note: 'Buka app bank dan salin baki. Isi selepas semua bil dan pindahan hari itu selesai.', ok: 'Simpan', fields: [
    { id: 'simpanan', label: 'Baki Simpanan', type: 'rm', optional: true, zero: true }, { id: 'kunci', label: 'Baki Kunci', type: 'rm', optional: true, zero: true },
    { id: 'd', label: 'Tarikh semak', type: 'date', value: t, min: PLAN.first, maxDate: t }],
    go: v => {
      if (v.simpanan == null && v.kunci == null) return { simpanan: 'Isi sekurang-kurangnya satu baki.' };
      const r = { date: v.d, at: Date.now() };
      if (v.simpanan != null) r.simpanan = v.simpanan; if (v.kunci != null) r.kunci = v.kunci;
      shut(); commit(() => S.recs.push(r), 'Baki disimpan.');
    } });
}

/* ---------- Bil ---------- */
function tick(b, on) {
  const t = today();
  if (!on) return commit(() => { delete S.paid[b.id]; }, `${b.n} ditanda belum bayar.`);
  const a = balanceToAsk(b, t), pay = inc => commit(() => { payBill(b, today(), inc); just = 'bil' + b.id; }, inc ? 'Baki Simpanan tak ditolak.' : `Simpanan ditolak ${rm(b.c)}.`);
  const same = anchor('simpanan', t);
  if (!a && (same.first || same.date !== t)) return pay(false);
  render();
  open(el('div', { className: 'pop' }, dialogHead(b.n), el('p', {}, `Baki Simpanan yang diisi pada ${dm((a || same).date)} dah termasuk bayaran ${rm(b.c)} ini?`),
    btn('Dah termasuk', () => { shut(); pay(true); }), btn(`Belum, tolak ${rm(b.c)}`, () => { shut(); pay(false); }, 'btn ghost')));
}
function billRow(b, t) {
  const paid = !!S.paid[b.id], n = diff(t, b.d), when = paid ? 'Dah bayar' : n < 0 ? `Lewat ${-n} hari` : n === 0 ? 'Hari ini' : n === 1 ? 'Esok' : `${n} hari lagi`, late = n < 0 && !paid;
  return el('li', { className: 'bill' + (paid ? ' done' : late ? ' lewat' : '') }, el('label', {},
    el('span', { className: 'leaf' }, el('b', {}, +b.d.slice(8)), MONTHS[+b.d.slice(5, 7) - 1]),
    el('span', { className: 'grow' }, el('span', { className: 'name' }, b.n), el('span', { className: 'muted' }, dayName(b.d))),
    el('span', { className: 'right' }, el('span', { className: 'amt' }, rm(b.c)), el('span', { className: paid ? 'cop' : late ? 'bad' : 'muted' }, when)),
    el('input', { type: 'checkbox', checked: paid, 'data-k': 'bil' + b.id, 'aria-label': `Dah bayar: ${b.n}, ${rm(b.c)}, ${dm(b.d)}`, onchange: e => tick(b, e.target.checked) })));
}

/* ---------- Halaman ---------- */
let warnOpen = false;
const PAGES = { utama: ['Utama', viewHome], belanja: ['Belanja', viewSpend], bil: ['Bil', viewBills], tabung: ['Tabung', viewJars], cabaran: ['Cabaran', viewDuels], data: ['Data', viewData] };
// Alamat: #halaman, atau #belanja/2027-01-10 untuk satu minggu.
const weekAt = () => location.hash.split('/')[1];
const page = () => { const h = location.hash.slice(1).split('/')[0]; return h in PAGES ? h : 'utama'; };

let day = null, month = null, calMode = 'belanja', just = null;   // day: hari yang dilihat, null = hari ini
const dayNow = t => day || t;
function bigMoney(c) { const n = Math.abs(c); return money(c, 'big' + (n >= 1000000 ? ' xlong' : n >= 100000 ? ' long' : '')); }
// Helaian kalendar untuk satu hari: jawapan besar, kemudian apa yang berlaku pada hari itu.
function daySheet(t) {
  const d = dayNow(t), a = allowance(t), list = daySpends(d), c = sum(list), bills = BILLS.filter(b => b.d === d), w = weekOf(d), now = d === t;
  const sheet = (title, big, ...notes) => el('div', { id: 'sheet', className: 'sheet' }, el('h2', {}, title), big, notes,
    bills.map(b => { const paid = S.paid[b.id]; return p(paid || d >= t ? '' : 'lepas', `${b.n} ${rm(b.c)} ${paid ? 'dah dibayar' : d < t ? 'belum dibayar' : now ? 'kena bayar hari ini' : 'kena bayar'}`); }),
    AUTO.filter(x => x.d === d && x.k === 'elaun').map(x => p('', `${x.n} ${rm(x.c)}`)));
  if (now && !a) return el('div', { id: 'sheet', className: 'sheet' }, el('h2', {}, t > END ? 'Plan dah tamat' : 'Plan belum bermula'), p('', t > END ? `Tempoh plan tamat pada ${dm(END)}. Tengok pelekat dan kalendar kau di bawah.` : `Mula catat pada ${dayName(PLAN.first)}, ${dm(PLAN.first)}.`));
  if (now) return sheet('Boleh belanja hari ini', bigMoney(a.can), p('', a.left < 0 ? `Dah terlebih ${rm(-a.left)} daripada bajet minggu ini.`
    : a.over ? `Lebih ${rm(a.over)} hari ini. Baki minggu ${rm(a.left)}.` : `Tinggal ${rm(a.left)} untuk ${a.days} hari${a.spent ? `. Dah guna ${rm(a.spent)} hari ini` : ''}.`));
  if (d > t) return sheet('Bil pada hari itu', bills.length ? bigMoney(sum(bills)) : p('num big kata', 'Tiada'));
  const only = w && logged(w) && !weekSpends(w).length && !fullZero(w);
  return sheet('Dibelanja hari itu', c || isZero(d) ? bigMoney(c) : p('num big kata', only ? 'Tak dipecahkan' : 'Belum catat'),
    p('', c ? list.map(x => x.n || CATS[x.k]).slice(0, 3).join(', ') + (list.length > 3 ? ` dan ${list.length - 3} lagi` : '') : isZero(d) ? 'Hari tanpa belanja.' : only ? `Minggu itu diisi jumlah sahaja: ${rm(S.weeks[w.d])}.` : ''));
}
function todayCard(t) {
  const a = allowance(t), d = dayNow(t), now = d === t, open = d >= PLAN.first && d <= lastDay(t);
  const stage = el('div', { className: 'stage' }, daySheet(t));
  let x0 = null;
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
  stage.addEventListener('pointerup', e => { const dx = x0 == null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) goDay(addDays(dayNow(today()), -Math.sign(dx))); });
  return card('today c5', stage, el('div', { className: 'wrap' }, open && btn('Catat belanja', () => logSpend(now ? undefined : d), 'btn', { 'data-k': 'catat' }),
    now && a && !a.spent && (C.zero[t] ? btn('Hari ini kosong. Batal', () => commit(() => markZero(t, false), 'Tanda dibuang.'), 'btn ghost', { 'data-k': 'kosong' })
      : btn('Tak belanja hari ini', () => commit(() => { markZero(t, true); just = 'hari' + t; }, 'Bagus. Hari ini ditanda tanpa belanja.'), 'btn ghost', { 'data-k': 'kosong' })),
    !now && btn('Balik ke hari ini', () => goDay(t), 'btn ghost', { 'data-k': 'hari-ini' })));
}
// Tukar hari. Maju: helaian lama koyak dan jatuh. Undur: helaian lama dipasang semula dari atas.
function goDay(d) {
  const t = today(), was = dayNow(t), old = $('sheet');
  d = d === t ? t : inPlan(d);
  const dir = Math.sign(diff(was, d));
  if (!dir) return;
  day = d === t ? null : d; month = monthOf(d); render();
  const now = $('sheet');
  if (!old || !now || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const off = dir > 0 ? old : now.cloneNode(true);
  off.removeAttribute('id'); off.classList.add('off'); off.inert = true; now.parentElement.append(off);
  off.animate(dir > 0 ? [{ transform: 'none' }, { transform: 'translateY(108%) rotate(7deg)' }] : [{ transform: 'translateY(-104%)' }, { transform: 'none' }],
    { duration: 300, easing: dir > 0 ? 'cubic-bezier(.5, 0, .9, .6)' : 'cubic-bezier(.2, 0, 0, 1)', fill: 'forwards' }).onfinish = () => off.remove();
}
function calCard(t) {
  const d = inPlan(dayNow(t)), m = month || monthOf(d), x = levels(t)(d), bal = calMode !== 'belanja';
  const key = (k, n) => el('span', {}, el('i', { className: 'p-' + k }), n);
  const part = (k, n) => el('div', {}, el('dt', {}, `${x.real ? n : k === 'kunci' ? 'Plan ' + n : 'Jangkaan ' + n}, ${dm(d)}`), el('dd', {}, money(x[k], k === 'simpanan' && x[k] < LOW ? 'bad' : ''), x.real && x[k] !== x.plan[k] && p('muted', `Plan ${rm(x.plan[k])}`)));
  return card('kal c7', el('div', { className: 'row' }, el('h2', {}, `${BULAN[+m.slice(5) - 1]} ${m.slice(0, 4)}`), el('div', { className: 'bulan', role: 'group', 'aria-label': 'Pilih bulan' }, PLAN_MONTHS.map(k =>
      btn(MONTHS[+k.slice(5) - 1], () => { month = k; render(); }, '', { 'aria-pressed': String(k === m), 'data-k': 'bulan' + k })))),
    el('div', { className: 'mod', role: 'group', 'aria-label': 'Tunjuk dalam kalendar' }, [['belanja', 'Belanja'], ['simpanan', 'Simpanan'], ['kunci', 'Kunci']].map(([k, n]) => btn(n, () => { calMode = k; render(); }, '', { 'aria-pressed': String(k === calMode), 'data-k': 'mod' + k }))),
    monthGrid(t, m, { mode: calMode, sel: d, pick: goDay }),
    el('div', { className: 'petunjuk' }, bal ? [key('real', 'Sebenar'), key('next', calMode === 'kunci' ? 'Akan datang ikut plan' : 'Jangkaan'), key('plan', 'Plan'), calMode === 'simpanan' && key('had', 'Had ' + rm(LOW))] : [key('bil', 'Bil belum dibayar'), key('lunas', 'Dah dibayar'), el('span', {}, 'RM0: tak belanja')]),
    el('dl', { className: 'baki' }, part('simpanan', 'Simpanan'), part('kunci', 'Kunci')),
    el('details', { className: 'fold' }, el('summary', {}, 'Semua baki dalam jadual'), el('div', { className: 'scroll', tabIndex: 0, role: 'region', 'aria-label': 'Jadual baki plan dan sebenar' }, el('table', { id: 'table' }))));
}
function warnCard(t) {
  if (t >= END) return null;
  const { spells, min, from } = lowSpells(t);
  if (!spells.length) return card('c12', p('muted', `Simpanan dijangka kekal atas ${rm(LOW)}. Paling rendah ${rm(min.v)} pada ${dm(min.d)}.`));
  return card('coral warn c12', el('details', { open: warnOpen, ontoggle: e => { warnOpen = e.target.open; } },
    el('summary', { 'data-k': 'amaran' }, el('span', {}, el('strong', {}, `Simpanan akan jatuh ke ${rm(min.v)}`), `${dm(min.d)}. Tambah ${rm(LOW - min.v)} ${spells[0].from === from ? 'sekarang' : 'sebelum ' + dm(spells[0].from)} untuk kekal atas ${rm(LOW)}.`)),
    el('ul', {}, spells.map(s => el('li', {}, (s.from === s.to ? dm(s.from) : `${dm(s.from)} hingga ${dm(s.to)}`) + `: paling rendah ${rm(s.min)}`)))));
}
function accountCard(t) {
  const b = balances(t), plan = planned(t), all = b.belanja + b.simpanan + b.kunci, late = overdue(t).sum;
  const rows = [['belanja', 'Belanja', 'var(--c-belanja)', 'Makan dan minyak minggu ini'], ['simpanan', 'Simpanan', 'var(--c-simpanan)', heldForBills(t) ? 'Belum kosong sebab ada bil belum dibayar' : late ? `Selepas bil lewat ${rm(b.simpanan - late)}` : `Plan hari ini ${rm(plan.simpanan)}`], ['kunci', 'Kunci', 'var(--c-kunci)', waitingSweep(t) ? 'Baki minggu ini belum masuk. Isi belanja dahulu' : `Plan hari ini ${rm(plan.kunci)}`]];
  return card('c5', photo('utama', 'top', 880, 1320), el('h2', {}, 'Jumlah semua akaun'), money(all, 'total'),
    el('div', { className: 'share', 'aria-hidden': 'true' }, rows.filter(r => b[r[0]] > 0).map(r => el('i', { style: `background:${r[2]};flex:${b[r[0]]}` }))),
    el('ul', { className: 'accounts' }, rows.map(([k, n, c, s]) => el('li', {}, el('div', { className: 'row' }, el('span', {}, el('i', { className: 'sw', style: 'background:' + c }), n), el('b', {}, rm(b[k]))), p('muted', s)))),
    btn('Isi baki sebenar', setBalance, 'text', { 'data-k': 'baki' }));
}
function viewHome(t) {
  const late = overdue(t).list, next = [...late, ...BILLS.filter(b => b.d >= t && !S.paid[b.id])].slice(0, 3);
  const goals = Object.keys(C.goals).sort((a, b) => C.goals[a].at - C.goals[b].at), g = goals.find(x => saved(x) < C.goals[x].c) || goals[0];
  const w = currentWeek(t), d = w && C.duels[w.d], r = d && duel(w, d, t);
  return el('div', { className: 'grid home' }, todayCard(t), warnCard(t), calCard(t), accountCard(t), syncErr && card('c12 row', p('bad', syncErr), btn('Cuba lagi', sync, 'text', { 'data-k': 'sync2' })), needBackup(lastBackup(), t) && !(syncOn() && auth) && backupCard(t),
    card('c6', head(late.length ? `${late.length} bil lewat` : 'Bil seterusnya', link('Semua bil', 'bil')), next.length ? el('ul', { className: 'list' }, next.map(b => billRow(b, t))) : p('muted', 'Semua bil dalam plan dah dibayar.')),
    el('div', { className: 'grid c6', style: 'align-content:start' },
      card('', head(g ? C.goals[g].n : 'Tabung pertama', g ? link('Semua tabung', 'tabung') : btn('Buat tabung', () => newGoal(), 'text', { 'data-k': 'tabung' })),
        g ? [track(saved(g) / C.goals[g].c, `${Math.floor(saved(g) / C.goals[g].c * 100)} peratus`), p('', `${rm(saved(g))} daripada ${rm(C.goals[g].c)}`)] : p('muted', 'Tanda duit untuk sesuatu yang kau tunggu, dan tengok balangnya penuh.')),
      card('', head(d ? DUELS[d].n : 'Cabaran minggu ini', link(d ? 'Lihat cabaran' : 'Pilih cabaran', 'cabaran')), d ? duelBar(r) : p('muted', 'Pilih satu cabaran kecil untuk minggu ini.'))));
}
function duelBar(r) {
  const say = r.money ? `${rm(r.now)} daripada ${rm(r.goal)}` : `${r.now} daripada ${r.goal}`;
  return el('div', { className: 'cats' }, track(r.now / r.goal, say), p('muted', { menang: 'Menang. ', kalah: 'Tak dapat minggu ini. ', jalan: '' }[r.state] + say));
}

function viewSpend(t) {
  const w = PLAN.weeks.find(x => x.d === weekAt() && x.d <= t) || currentWeek(t) || PLAN.weeks[t > END ? PLAN.weeks.length - 1 : 0], i = PLAN.weeks.indexOf(w), prev = PLAN.weeks[i - 1];
  const list = weekSpends(w), spent = S.weeks[w.d] || 0, cats = byCat(list), left = w.b - spent, empty = daysOf(w).filter(isZero).length;
  const move = n => { location.hash = 'belanja/' + PLAN.weeks[i + n].d; };
  const nav = el('div', { className: 'row' }, btn(icon('kiri'), () => move(-1), 'icon', { disabled: !i, 'aria-label': 'Minggu sebelum', 'data-k': 'kiri' }), el('div', { style: 'text-align:center' }, el('h2', {}, `Minggu ${i + 1} dari ${PLAN.weeks.length}`), p('muted', weekName(w))),
    btn(icon('kanan'), () => move(1), 'icon', { disabled: i === PLAN.weeks.length - 1 || PLAN.weeks[i + 1].d > t, 'aria-label': 'Minggu selepas', 'data-k': 'kanan' }));
  const days = [...new Set(list.map(x => x.b ? 'b' : x.d))];
  return el('div', { className: 'grid two' },
    el('div', { className: 'grid' },
      card('', photo('belanja', 'top', 1400, 560), nav, money(spent, 'total'), track(spent / w.b, `${rm(spent)} daripada ${rm(w.b)}`),
        p('', !logged(w) ? w.s < t ? `Belum diisi. Kunci guna anggaran ${rm(w.p)}.` : `Belum ada belanja. Bajet ${rm(w.b)}.` : left < 0 ? `Terlebih ${rm(-left)} daripada ${rm(w.b)}.` : `${rm(left)} ${swept(w, t) ? 'dah masuk Kunci' : 'masuk Kunci kalau tak diguna'}.`),
        logged(w) && prev && logged(prev) && w.s < t && p('muted', spent === S.weeks[prev.d] ? 'Sama dengan minggu sebelumnya.' : `${rm(Math.abs(spent - S.weeks[prev.d]))} ${spent < S.weeks[prev.d] ? 'kurang' : 'lebih'} daripada minggu sebelumnya.`),
        empty > 0 && p('muted', `${empty} hari tanpa belanja.`),
        el('div', { className: 'wrap', style: 'margin-top:12px' }, w.d <= t && btn('Catat', () => logSpend(w === currentWeek(t) ? undefined : w.s < t ? w.s : t), 'btn', { 'data-k': 'catat2' }), !list.length && w.d <= t && btn(logged(w) ? 'Ubah jumlah' : 'Isi jumlah sahaja', () => setTotal(w), 'btn ghost', { 'data-k': 'jumlah' }))),
      calendar(w, t)),
    el('div', { className: 'grid' },
      cats.length > 0 && card('', el('h2', {}, 'Paling banyak ke mana'), el('ul', { className: 'cats' }, cats.map(x => el('li', {}, el('div', { className: 'row' }, el('span', {}, CATS[x.k]), el('b', {}, rm(x.c))), track(x.part, Math.round(x.part * 100) + ' peratus'))))),
      card('', el('h2', {}, 'Catatan'), !list.length ? el('div', { className: 'empty' }, p('muted', logged(w) ? 'Minggu ini ada jumlah sahaja, tanpa catatan satu-satu.' : 'Belum ada catatan minggu ini.')) : days.map(d => {
        const rows = list.filter(x => d === 'b' ? x.b : !x.b && x.d === d);
        return el('div', {}, el('p', { className: 'day-head' }, el('span', {}, d === 'b' ? 'Jumlah lama' : dayText(d, t)), el('span', {}, rm(sum(rows)))), el('ul', { className: 'list' }, rows.map(x => el('li', {}, el('span', { className: 'grow' }, el('span', {}, x.n || CATS[x.k]), x.n ? el('span', { className: 'muted' }, CATS[x.k]) : null), el('span', { className: 'amt' }, rm(x.c)),
          btn('Padam', () => commit(() => removeSpend(x.id), 'Catatan dipadam.'), 'text', { 'aria-label': `Padam ${x.n || CATS[x.k]} ${rm(x.c)}` })))));
      }))));
}
function calendar(w, t) {
  const m = (w.d < PLAN.first ? PLAN.first : w.s).slice(0, 7);
  return card('kal', el('div', { className: 'row' }, el('h2', {}, `${BULAN[+m.slice(5) - 1]} ${m.slice(0, 4)}`), p('muted', 'Tekan satu hari untuk catat')), monthGrid(t, m, { past: true, week: w.d, pick: d => logSpend(d) }),
    el('div', { className: 'petunjuk' }, el('span', {}, 'Garis tebal: minggu yang kau tengok'), el('span', {}, 'RM0: tak belanja')));
}

function viewBills(t) {
  const late = overdue(t), next = BILLS.filter(b => b.d >= t && b.d <= addDays(t, 14)), far = BILLS.filter(b => b.d > addDays(t, 14)), done = BILLS.filter(b => b.d < t && S.paid[b.id]).reverse();
  const due = l => sum(l.filter(b => !S.paid[b.id]));
  const group = (title, list, cls = '', none) => card(cls, head(title, el('b', { className: 'amt' }, due(list) ? rm(due(list)) : '')), list.length ? el('ul', { className: 'list' }, list.map(b => billRow(b, t))) : p('muted', none));
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' }, late.list.length > 0 && group('Bil lewat', late.list, 'coral'), group('14 hari akan datang', next, '', 'Tiada bil dalam 14 hari ini.')),
    el('div', { className: 'grid' }, far.length > 0 && group('Selepas itu', far), done.length > 0 && group('Dah selesai', done)));
}

function viewJars(t) {
  const ids = Object.keys(C.goals).sort((a, b) => C.goals[a].at - C.goals[b].at), free = freeKunci(t), all = Object.entries(C.wants).sort((a, b) => b[1].at - a[1].at), open = all.filter(([, x]) => !x.end), gone = all.filter(([, x]) => x.end);
  return el('div', { className: 'grid' },
    card('split', photo('tabung', 'top', 1400, 800), el('div', {}, el('h2', {}, 'Duit Kunci yang belum ditanda'), money(Math.max(0, free), 'total'),
      free < 0 ? p('bad', `Tabung melebihi baki Kunci sebanyak ${rm(-free)}. Keluarkan sedikit dari tabung.`) : p('muted', `${rm(balances(t).kunci)} dalam Kunci, ${rm(reserved())} ditanda untuk tabung.`),
      btn('Tabung baru', () => newGoal(), 'btn gap', { 'data-k': 'tabung-baru' }))),
    ids.length > 0 && el('div', { className: 'jars' }, ids.map(id => {
      const g = C.goals[id], have = saved(id), x = goalPace(id, t);
      return card('', el('div', { className: 'jar' }, jarNow(id, have / g.c), el('div', { style: 'min-width:0' }, el('h2', { style: 'overflow-wrap:anywhere' }, g.n), money(have), p('muted', `daripada ${rm(g.c)}`),
        p('', !x.left ? 'Dah cukup.' : x.late ? `Tarikh dah lepas. Kurang ${rm(x.left)}.` : x.week ? `${rm(x.week)} seminggu sampai ${dm(g.by)}` : `Kurang ${rm(x.left)}`))),
        el('div', { className: 'wrap acts' }, x.left > 0 && btn('Masukkan', () => moveGoal(id), 'btn small', { 'data-k': 'masuk' + id, 'aria-label': 'Masukkan duit ke ' + g.n }), have > 0 && btn('Keluarkan', () => moveGoal(id, true), 'btn small ghost', { 'data-k': 'keluar' + id, 'aria-label': 'Keluarkan duit dari ' + g.n }), el('span', {}, btn('Ubah', () => newGoal(id), 'text', { 'data-k': 'ubah' + id, 'aria-label': 'Ubah ' + g.n }), btn('Buang', () => dropGoal(id), 'text', { 'aria-label': 'Buang ' + g.n }))));
    })),
    card('', head('Fikir dulu sebelum beli', btn('Tambah', newWant, 'btn small', { 'data-k': 'nak' })), p('muted', 'Letak barang di sini, tunggu beberapa hari, kemudian putuskan.'),
      notSpent() > 0 && p('', el('b', {}, rm(notSpent())), ' tak jadi dibelanja setakat ini.'),
      open.length > 0 && el('ul', { className: 'list' }, open.map(([id, x]) => {
        const f = impact(x.c, t), n = diff(t, x.until);
        return el('li', { style: 'flex-wrap:wrap' }, el('span', { className: 'grow', style: 'flex-basis:220px' }, el('span', {}, el('b', {}, x.n), ', ', rm(x.c)), el('span', { className: 'muted' }, `Sama dengan ${f.days} hari bajet belanja.`),
          f.low != null && el('span', { className: f.low < LOW ? 'bad' : 'muted' }, `Kalau guna Simpanan, paling rendah jadi ${rm(f.low)} pada ${dm(f.lowDay)}.`), el('span', { className: 'muted' }, n > 0 ? `Tunggu ${n} hari lagi, sampai ${dm(x.until)}.` : 'Masa menunggu dah habis. Masih nak?')),
          el('span', { className: 'wrap' }, btn('Tak jadi', () => endWant(id, 'batal'), 'btn small', { 'aria-label': 'Tak jadi beli ' + x.n }), n <= 0 && btn('Beli', () => endWant(id, 'beli'), 'btn small ghost', { 'aria-label': 'Beli ' + x.n }), btn('Buang', () => commit(() => { delete C.wants[id]; }, 'Dibuang dari senarai.'), 'text', { 'aria-label': 'Buang ' + x.n })));
      })),
      gone.length > 0 && el('details', { className: 'fold' }, el('summary', {}, 'Yang dah diputuskan'), el('ul', { className: 'list' }, gone.map(([id, x]) => el('li', {}, el('span', { className: 'grow' }, el('span', {}, x.n), el('span', { className: 'muted' }, x.end === 'batal' ? 'Tak jadi beli' : 'Dah beli')), el('span', { className: 'amt' }, rm(x.c)), btn('Buang', () => commit(() => { delete C.wants[id]; }, 'Dibuang dari senarai.'), 'text', { 'aria-label': 'Buang ' + x.n })))))));
}
// Paras balang naik atau turun dari paras lama bila duit dimasukkan atau dikeluarkan.
const jarWas = {};
function jarNow(id, part) {
  part = Math.max(0, Math.min(1, part));
  const s = jar(part), was = jarWas[id]; jarWas[id] = part;
  if (was != null && was !== part && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    s.querySelector('.cair').animate([{ transform: `translateY(${(part - was) * 74}px)` }, { transform: 'none' }], { duration: 600, delay: 120, fill: 'backwards', easing: 'cubic-bezier(.23, 1, .32, 1)' });
  return s;
}

function viewDuels(t) {
  const w = currentWeek(t), d = w && t >= PLAN.first && C.duels[w.d], r = d && duel(w, d, t), all = badges(t), old = PLAN.weeks.filter(x => x.s < t && C.duels[x.d]).reverse(), ws = weekStreak(t), ls = logStreak(t);
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' },
    w && t >= PLAN.first ? card('', photo('cabaran', 'top', 1400, 560), el('h2', {}, d ? DUELS[d].n : 'Pilih cabaran minggu ini'), p('muted', d ? DUELS[d].how : `Untuk ${weekName(w)}. Satu sahaja.`),
      d ? [track(r.now / r.goal, ''), p('', { menang: 'Menang! ', kalah: 'Tak dapat minggu ini. Cuba lagi hari Ahad. ', jalan: '' }[r.state], r.money ? `${rm(r.now)} daripada ${rm(r.goal)}` : `${r.now} daripada ${r.goal}`), btn('Tukar cabaran', () => commit(() => { delete C.duels[w.d]; }, 'Cabaran dibuang.'), 'text', { 'data-k': 'tukar' })]
        : el('div', { className: 'duels' }, Object.entries(DUELS).map(([k, x]) => btn([el('b', {}, x.n), p('muted', x.how)], () => commit(() => { C.duels[w.d] = k; }, 'Cabaran bermula.'), '', { 'data-k': 'duel' + k })))) : card('', el('h2', {}, 'Tiada cabaran sekarang'), p('muted', t > END ? 'Plan dah tamat.' : `Cabaran pertama bermula ${dm(PLAN.first)}.`)),
    card('stats', el('div', {}, el('p', { className: 'num' }, String(ws)), p('muted', 'minggu berturut bawah bajet')), el('div', {}, el('p', { className: 'num' }, String(ls)), p('muted', 'hari berturut mencatat'))),
    old.length > 0 && card('', el('h2', {}, 'Cabaran lepas'), el('ul', { className: 'list' }, old.map(x => el('li', {}, el('span', { className: 'grow' }, el('span', {}, DUELS[C.duels[x.d]].n), el('span', { className: 'muted' }, weekName(x))), el('b', {}, duel(x, C.duels[x.d], t).state === 'menang' ? 'Menang' : 'Tak dapat')))))),
    card('', head('Pelekat', el('span', { className: 'muted' }, `${all.filter(b => b.done).length} daripada ${all.length}`)), el('ul', { className: 'stickers' }, all.map(b => el('li', { className: b.done ? '' : 'locked' }, sticker(b.id), el('h3', {}, b.n), p('muted', b.done ? 'Dah dapat' : b.how))))));
}

/* ---------- Data ---------- */
const lastBackup = () => { try { const d = localStorage.getItem(BACKUP_KEY); return isDate(d) ? d : null; } catch { return null; } };
const backupCard = () => card('c12 row', p('', lastBackup() ? `Salinan terakhir ${dm(lastBackup())}.` : 'Data ini belum ada salinan.'), btn('Muat turun salinan', download, 'text', { 'data-k': 'salin' }));
function download() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'plan-simpanan-salinan-v2', asal: S, ciri: C }, null, 1)], { type: 'application/json' }));
  el('a', { href: url, download: `simpanan-${today()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  try { localStorage.setItem(BACKUP_KEY, today()); } catch { /* peringatan kekal */ }
  render(); toast('Salinan dimuat turun.');
}
// Fail lama (data asal sahaja) dan fail baru diterima. Satu bahagian rosak, seluruh fail ditolak.
function readBackup(raw) {
  if (raw?.app === KEY) { const s = checkBackup(raw, today()); return s && { s, c: null }; }
  if (raw?.app !== 'plan-simpanan-salinan-v2') return null;
  const s = checkBackup(raw.asal, today()), c = cleanC(raw.ciri);
  return s && c && PARTS.every(k => Object.keys(c[k]).length === Object.keys(raw.ciri[k] || {}).length) ? { s, c } : null;
}
async function importFile(f) {
  let next = null;
  try { next = readBackup(JSON.parse(await f.text())); } catch { /* bukan JSON */ }
  if (!next) return toast('Fail ini rosak atau bukan salinan plan simpanan. Data tak berubah.');
  const total = s => { const mine = S; S = s; const b = balances(today()); S = mine; return rm(b.belanja + b.simpanan + b.kunci); };
  open(el('div', { className: 'pop' }, dialogHead('Ganti data sekarang?'), el('table', {}, el('thead', {}, el('tr', {}, ['', 'Sekarang', 'Salinan'].map(x => el('th', { scope: 'col' }, x)))), el('tbody', {},
    [['Jumlah hari ini', total(S), total(next.s)], ['Minggu diisi', Object.keys(S.weeks).length, Object.keys(next.s.weeks).length], ['Bil dibayar', Object.keys(S.paid).length, Object.keys(next.s.paid).length], ['Catatan belanja', Object.keys(C.spends).length, next.c ? Object.keys(next.c.spends).length : 'Kekal'], ['Tabung', Object.keys(C.goals).length, next.c ? Object.keys(next.c.goals).length : 'Kekal']].map(r => el('tr', {}, r.map(x => el('td', {}, String(x))))))),
    btn('Ganti dengan salinan', () => { shut(); commit(() => { S = next.s; if (next.c) C = next.c; }, 'Data dari salinan dah dibuka.'); }), btn('Kekalkan data sekarang', shut, 'btn ghost')));
}
function viewData(t) {
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); } });
  const recs = [...S.recs].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at);
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' },
    card('', el('h2', {}, 'Telefon dan laptop'), syncOn() ? auth ? [p('', `Log masuk sebagai ${auth.email}.`), p(syncErr ? 'bad' : 'muted', syncSay()), el('div', { className: 'wrap', style: 'margin-top:12px' }, btn('Sync sekarang', sync, 'btn small', { 'data-k': 'sync' }), btn('Log keluar', async () => { await signOut(); render(); toast('Dah log keluar. Data kekal di peranti ini.'); }, 'text'))]
      : [sentTo ? p('', `Email pengesahan dah dihantar ke ${sentTo}. Tekan pautan dalam email itu, kemudian log masuk di sini.`) : p('muted', 'Kali pertama, buat akaun dulu. Lepas itu log masuk di setiap peranti.'), el('div', { className: 'wrap', style: 'margin-top:12px' }, !sentTo && btn('Buat akaun', () => login(true), 'btn', { 'data-k': 'daftar' }), btn('Log masuk', () => login(), sentTo ? 'btn' : 'btn ghost', { 'data-k': 'masuk' }))] : p('muted', 'Sync belum disambung. Sekarang data disimpan dalam pelayar ini sahaja.')),
    card('', el('h2', {}, 'Salinan data'), p('muted', lastBackup() ? `Salinan terakhir: ${dm(lastBackup())} ${lastBackup().slice(0, 4)}.` : 'Belum ada salinan dimuat turun dari pelayar ini.'), el('div', { className: 'wrap', style: 'margin-top:12px' }, btn('Muat turun salinan', download, 'btn small', { 'data-k': 'muat' }), btn('Buka salinan', () => file.click(), 'btn small ghost', { 'data-k': 'buka' }), file))),
    card('', head('Baki sebenar', btn('Isi baki', setBalance, 'btn small', { 'data-k': 'baki2' })), p('muted', 'Baki dari app bank yang kau pernah isi. Yang terbaru dipakai dalam kiraan.'), recs.length ? el('ul', { className: 'list' }, recs.map(r => el('li', {}, el('span', { className: 'grow' }, el('span', {}, [r.simpanan != null && `Simpanan ${rm(r.simpanan)}`, r.kunci != null && `Kunci ${rm(r.kunci)}`].filter(Boolean).join(', ')), el('span', { className: 'muted' }, dm(r.date))),
      btn('Padam', () => commit(() => { S.recs = S.recs.filter(x => x.at !== r.at || x.date !== r.date); }, 'Rekod baki dipadam.'), 'text', { 'aria-label': `Padam baki ${dm(r.date)}` })))) : null),
    p('muted credit', 'Gambar: micheile henderson, Mockuuups dan Joshua Kettle, dari Unsplash.'));
}

/* ---------- Sync ---------- */
let syncErr = '', syncAt = 0, busy = false;
const syncSay = () => busy ? 'Sedang sync…' : syncErr || (syncAt ? 'Semua dah sync.' : 'Belum sync lagi.');
async function sync() {
  if (!syncOn() || !auth || busy) return;
  busy = true;
  for (const b of document.querySelectorAll('[data-k^=sync]')) { b.ariaBusy = 'true'; b.textContent = 'Sedang sync…'; }
  try {
    const r = await syncOnce();
    syncErr = ''; syncAt = Date.now();
    if (r.plan) return location.reload();
    if (r.changed) { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(CKEY, JSON.stringify(C)); }
  } catch (e) { syncErr = !auth ? 'Sesi dah tamat. Log masuk semula.' : navigator.onLine && e.status ? `Sync gagal. ${e.status >= 500 ? 'Pelayan ada masalah.' : e.message}` : 'Tak dapat sambung. Data disimpan di peranti ini dan akan sync nanti.'; }
  finally { busy = false; if (!$('dlg').open) render(); }
}
let sentTo = '';   // email yang menunggu pengesahan
function login(create = false) {
  const fields = [{ id: 'email', label: 'Email', type: 'email', auto: 'username' }, { id: 'pass', label: 'Kata laluan', type: 'password', auto: 'current-password' }];
  const form = make => ask({ title: make ? 'Buat akaun' : 'Log masuk', ok: make ? 'Buat akaun' : 'Log masuk', fields, go: async v => {
    if (make && v.pass.length < 10) return { pass: 'Guna sekurang-kurangnya 10 aksara.' };
    try {
      if (!await (make ? signUp : signIn)(v.email, v.pass)) { sentTo = v.email; shut(); render(); return void toast('Semak email kau untuk sahkan akaun.'); }
      sentTo = ''; shut(); render(); sync();
    } catch (e) { return { pass: !e.status ? navigator.onLine && !(e instanceof TypeError) ? e.message : 'Tak dapat sambung. Semak internet dan cuba lagi.' : e.code === 'email_not_confirmed' ? 'Buka email kau dan tekan pautan pengesahan dulu.' : e.code === 'email_address_not_authorized' ? 'Guna email yang sama dengan akaun Supabase kau.' : e.code === 'signup_disabled' ? 'Pendaftaran dah ditutup.' : e.code === 'weak_password' ? 'Kata laluan terlalu mudah. Guna yang lebih panjang.': e.status === 400 && !make ? 'Email atau kata laluan tak betul.' : e.status === 429 ? 'Terlalu banyak cubaan. Tunggu beberapa minit.' : e.status >= 500 ? 'Pelayan ada masalah. Cuba lagi sekejap lagi.' : e.message }; }
  }, after: btn(make ? 'Dah ada akaun' : 'Buat akaun baru', () => form(!make), 'text') });
  form(create);
}

/* ---------- Paparan ---------- */
let shownPage;
const focusKey = k => { const n = k && [...document.querySelectorAll('[data-k]')].find(x => x.dataset.k === k); if (n) n.focus({ preventScroll: true }); return !!n && document.activeElement === n; };
function render() {
  const t = today(), k = page(), was = document.activeElement, key = was?.dataset?.k, inside = $('main').contains(was), dels = () => [...$('main').querySelectorAll('[aria-label^=Padam], [aria-label^=Buang]')], at = dels().indexOf(was);
  if (PLAN.none) {
    $('nav').hidden = $('top').hidden = true;
    return $('main').replaceChildren(card('login', photo('tabung', 'top', 1400, 800), el('h1', {}, 'Plan simpanan'), p('', syncOn() ? auth ? syncSay() : 'Log masuk untuk buka plan kau.' : 'Tiada plan di peranti ini.'), syncOn() && !auth && btn('Log masuk', () => login())));
  }
  const d = k === 'utama' ? dayNow(t) : t, go = (n, id, label) => btn(icon(id), () => goDay(addDays(dayNow(today()), n)), 'icon', { 'aria-label': label, 'data-k': id, disabled: n < 0 ? d <= PLAN.first : d >= END });
  $('nav').replaceChildren(el('div', { className: 'brand', 'aria-hidden': 'true' }, dayName(t), el('b', {}, +t.slice(8)), BULAN[+t.slice(5, 7) - 1]), ...Object.entries(PAGES).filter(([x]) => x !== 'data').map(([x, [n]]) => link(n, x, '', { 'aria-current': x === k ? 'page' : null, 'data-k': 'nav-' + x })));
  $('top').className = k === 'utama' && dayName(d) === 'Ahad' ? 'ahad' : '';
  $('top').replaceChildren(el('div', {}, el('h1', { id: 'title', tabIndex: -1 }, k === 'utama' ? `${dayName(d)}, ${+d.slice(8)} ${BULAN[+d.slice(5, 7) - 1]}` : PAGES[k][0]), k !== 'utama' && el('p', {}, `${dayName(t)}, ${dm(t)} ${t.slice(0, 4)}`)),
    el('div', { className: 'row' }, k === 'utama' && [go(-1, 'kiri', 'Hari sebelum'), go(1, 'kanan', 'Hari selepas')], k !== 'utama' && k !== 'belanja' && currentWeek(t) && t >= PLAN.first && btn('Catat', () => logSpend(), 'btn small', { 'data-k': 'catat-atas' }), link('Data', 'data', 'text', { 'aria-label': 'Data dan akaun', 'data-k': 'data', 'aria-current': k === 'data' ? 'page' : null })));
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = getComputedStyle($('top')).backgroundColor;
  document.title = k === 'utama' ? 'Plan simpanan' : `${PAGES[k][0]}, Plan simpanan`;
  const folds = [...$('main').querySelectorAll('details.fold')].map(d => d.open);
  $('main').replaceChildren(PAGES[k][1](t));
  if (shownPage === k) [...$('main').querySelectorAll('details.fold')].forEach((d, i) => { d.open = !!folds[i]; });
  shownPage = k;
  if ($('table')) renderTable(t);
  if (just) { [...$('main').querySelectorAll('[data-k]')].find(x => x.dataset.k === just)?.closest('td, li')?.classList.add('just'); just = null; }
  if (key || inside) focusKey(key) || (at >= 0 && (dels()[at] || dels()[at - 1])?.focus({ preventScroll: true })) || document.activeElement !== document.body || $('title').focus({ preventScroll: true });
}
addEventListener('hashchange', () => {
  const same = shownPage === page();
  if ($('dlg').open) shut();
  render();
  if (!same) { scrollTo(0, 0); $('title')?.focus({ preventScroll: true }); }
});
addEventListener('storage', e => { if (e.key === KEY || e.key === CKEY) { S = load(); C = cleanC(readJSON(CKEY)) || emptyC(); if (!$('dlg').open) render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (!$('dlg').open) render(); sync(); } });
addEventListener('online', sync);
try { localStorage.setItem(KEY + '-uji', '1'); localStorage.removeItem(KEY + '-uji'); } catch { $('nostore').hidden = false; }
render(); sync();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});   // di laptop (localhost) sengaja tak dipasang
