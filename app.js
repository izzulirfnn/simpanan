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
// Ikon garis yang dilukis untuk app ini. Setiap satu menamakan benda yang ia buka.
const ICONS = {
  kiri: 'M15 5l-7 7 7 7', kanan: 'M9 5l7 7-7 7', tutup: 'M6 6l12 12M18 6L6 18', tambah: 'M12 5v14M5 12h14', cek: 'M5 13l5 5L19 7',
  utama: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', belanja: 'M5 20v-7M12 20V4M19 20v-11', bil: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  tabung: 'M8 4h8v3H8zM8 7c-2 1-3 3-3 5v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6c0-2-1-4-3-5M5 14h14', cabaran: 'M8 4h8v5a4 4 0 0 1-8 0zM8 5H4c0 4 2 5 4 5M16 5h4c0 4-2 5-4 5M12 13v4M8 20h8',
  data: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c0-4 3-6 7-6s7 2 7 6', kalendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', dompet: 'M4 7h15v12H4zM4 7l11-3v3M19 11h-4a2 2 0 0 0 0 4h4', kunci: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  amaran: 'M12 4l9 16H3zM12 10v4M12 17v.5', daun: 'M12 20v-9M12 13C6 13 4 9 4 5c5 0 8 3 8 8zM12 16c5 0 8-3 8-7-5 0-8 3-8 7z',
  makan: 'M7 3v7M4.500 3v4a2.500 2.500 0 0 0 5 0V3M7 10v11M17 3c-2 1-3 4-3 7 0 2 1 3 3 3zM17 13v8', minum: 'M6 8h12l-1.500 13h-9zM5 8h14M12 8l2-5h3', minyak: 'M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3 20h13M8 8h3M14 11h2a1 1 0 0 1 1 1v4a1.500 1.500 0 0 0 3 0V9l-3-3',
  kedai: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1', hiburan: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10', lain: 'M6 12h.5M12 12h.5M18 12h.5',
};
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
const catIcon = k => el('span', { className: 'bulat', style: `--w:var(--k-${k})` }, icon(k));
const iconBtn = (id, label, onclick, cls = '', more = {}) => btn(icon(id), onclick, 'icon ' + cls, { 'aria-label': label, 'data-k': id, ...more });
// Gambar hiasan. Teks alternatif kosong sebab ia tak membawa maklumat.
const photo = (name, cls, width, height) => el('img', { src: `gambar/${name}.jpg`, alt: '', className: 'photo ' + cls, width, height, decoding: 'sync', onerror: e => e.target.remove() });
// Bahagian yang dilipat. k: supaya ia kekal terbuka selepas halaman dilukis semula.
const fold = (k, title, ...kids) => el('details', { className: 'fold', 'data-f': k }, el('summary', { 'data-k': 'f-' + k }, el('span', {}, title)), ...kids);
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
$('dlg').addEventListener('close', () => { focusKey(back); if (!$('dlg').open) dropLink(); });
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
      const i = $('d-' + f.id) || form.querySelector(`[name=${f.id}]`); i?.setAttribute('aria-invalid', !!errs[f.id]);
      if (errs[f.id] && !first) first = i;
    }
    first?.focus(); Gerak.shake(first?.closest('.field'));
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
  mula: '<rect x="28" y="20" width="44" height="58" rx="6" fill="#fff" stroke="#174458"/><path d="M37 35h26M37 46h26M37 57h14" stroke="#2B7A8C"/><circle cx="66" cy="68" r="13" fill="#9CC7D3" stroke="#174458"/><path d="M60 68l4 4 8-8" stroke="#174458"/>',
  daun: '<path d="M50 84V46" stroke="#174458" stroke-width="5"/><path d="M50 52C28 52 22 38 22 24c18 0 28 8 28 28z" fill="#DCEBEF" stroke="#174458"/><path d="M50 62c18 0 26-10 27-26-18 0-27 9-27 26z" fill="#9CC7D3" stroke="#174458"/>',
  bajet: '<path d="M50 16l28 10v20c0 20-12 32-28 38-16-6-28-18-28-38V26z" fill="#9CC7D3" stroke="#174458"/><path d="M37 50l9 10 18-20" stroke="#174458" stroke-width="5"/>',
  api: '<path d="M52 14c4 14 24 22 24 44a26 26 0 0 1-52 0c0-12 7-18 11-26 4 4 6 8 6 12 8-6 12-16 11-30z" fill="#E08A6D" stroke="#174458"/><path d="M51 50c2 8 11 11 11 21a12 12 0 0 1-24 0c0-8 9-12 13-21z" fill="#FBE9DC" stroke="#174458"/>',
  balang: '<path d="M32 28c-6 4-10 10-10 18v26a10 10 0 0 0 10 10h36a10 10 0 0 0 10-10V46c0-8-4-14-10-18z" fill="#fff" stroke="#174458"/><path d="M23 48h54v24a9 9 0 0 1-9 9H32a9 9 0 0 1-9-9z" fill="#9CC7D3"/><rect x="29" y="16" width="42" height="12" rx="5" fill="#2B7A8C" stroke="#174458"/><circle cx="42" cy="63" r="8" fill="#EBC27A" stroke="#174458"/><circle cx="58" cy="68" r="8" fill="#EBC27A" stroke="#174458"/>',
  jam: '<path d="M30 18h40M30 82h40" stroke="#174458" stroke-width="6"/><path d="M34 20c0 16 12 20 12 30S34 64 34 80h32c0-16-12-20-12-30s12-14 12-30z" fill="#fff" stroke="#174458"/><path d="M39 32h22c-3 6-8 9-11 14-3-5-8-8-11-14zM37 79c1-10 8-13 13-13s12 3 13 13z" fill="#E08A6D"/>',
  piala: '<path d="M32 26H20c0 14 6 20 15 21M68 26h12c0 14-6 20-15 21" stroke="#174458"/><path d="M32 18h36v22c0 12-8 19-18 19s-18-7-18-19z" fill="#EBC27A" stroke="#174458"/><path d="M50 59v13" stroke="#174458" stroke-width="6"/><rect x="34" y="72" width="32" height="11" rx="4" fill="#2B7A8C" stroke="#174458"/>',
  resit: '<path d="M28 16h44v66l-7-5-7 5-8-5-8 5-7-5-7 5z" fill="#DCEBEF" stroke="#174458"/><path d="M38 32h24M38 43h24" stroke="#174458"/><path d="M39 58l7 7 14-14" stroke="#174458" stroke-width="5"/>',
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
function logSpend(d, from) {
  const t = today(), max = lastDay(t);
  if (t < PLAN.first) return toast(`Plan bermula ${dm(PLAN.first)}.`);
  const often = usual();
  const store = v => { shut(); commit(() => { just = 'sp' + addSpend(v); }, `${rm(v.c)} dicatat.`); };
  ask({ title: 'Catat belanja', ok: 'Simpan', fields: [
    { id: 'c', label: 'Jumlah', type: 'rm', huge: true, value: from && (from.c / 100).toFixed(2) },
    { id: 'k', label: 'Untuk apa', type: 'chips', value: from ? guessCat(from.n, from.text) : 'makan', options: Object.entries(CATS).map(([k, n]) => [k, n]) },
    { id: 'n', label: 'Nota (boleh kosong)', type: 'text', max: 60, optional: true, value: from?.n },
    { id: 'd', label: 'Tarikh', type: 'date', value: d || max, min: PLAN.first, maxDate: max },
  ], before: from ? noticeInfo(from, t) : often.length ? el('div', {}, p('muted', 'Ulang dengan satu tekan'), el('div', { className: 'strip' }, often.map(x =>
    btn(`${x.n || CATS[x.k]} ${rm(x.c)}`, () => store({ ...x, d: d || max }), 'chip')))) : null,
  go: v => store(v) });
  if (from) $('d-c').defaultValue = '';   // borang terisi dikira dah ditaip, jadi tekan di luar tak membuangnya
}
// Apa yang dibaca, dan amaran kalau jumlah itu mungkin dikira dua kali.
function noticeInfo(x, t) {
  const bill = BILLS.find(b => b.c === x.c && !S.paid[b.id] && Math.abs(diff(t, b.d)) <= 14), twin = daySpends(t).find(y => y.c === x.c);
  const warn = [x.inn && 'Ini nampak macam duit masuk, bukan belanja.', bill && `Sama jumlah dengan bil ${bill.n} (${dm(bill.d)}). Kalau ini bayaran bil, tanda di halaman Bil sahaja.`, twin && `Hari ini dah ada catatan ${rm(x.c)}${twin.n ? ` untuk ${twin.n}` : ''}.`].filter(Boolean);
  return el('div', {}, p('muted petik', `Dari notifikasi: ${x.text.length > 160 ? x.text.slice(0, 160) + '…' : x.text}`), warn.map(w => p('bad', w)));
}
function useNotice(raw) {
  const x = readNotice(raw), t = today();
  if (x.no) return toast(x.no, x.text && 'Isi sendiri', () => logSpend());
  if (t < PLAN.first) return toast(`Plan bermula ${dm(PLAN.first)}.`);
  logSpend(undefined, x);
}
// Pautan #catat?t=... : bahagian selepas # tak dihantar ke server. Borang dibuka sahaja, simpan tetap perlu ditekan.
const NOTICE = '#catat?t=';
function fromLink() {
  if (PLAN.none || !location.hash.startsWith(NOTICE)) return;
  useNotice(location.hash.slice(NOTICE.length));
  if (!$('dlg').open) dropLink();
}
const dropLink = () => { if (!PLAN.none && location.hash.startsWith(NOTICE)) history.replaceState(null, '', '#utama'); };
const pasteNotice = () => ask({ title: 'Cuba teks notifikasi', ok: 'Baca', note: 'Salin teks notifikasi bank dan tampal di sini. Belum ada apa-apa disimpan.', fields: [{ id: 't', label: 'Teks notifikasi', type: 'text', max: 500 }],
  go: v => { const x = readNotice(v.t); if (x.no) return { t: x.no }; shut(); useNotice(v.t); } });
async function copyLink() {
  const url = location.origin + location.pathname.replace(/index\.html$/, '') + NOTICE + '{not_title} {notification}';
  try { await navigator.clipboard.writeText(url); toast('Pautan disalin.'); } catch { ask({ title: 'Salin pautan ini', ok: 'Tutup', fields: [{ id: 'u', label: 'Pautan', type: 'text', max: 200, value: url }], go: () => shut() }); }
}
const noticeCard = () => card('', el('h2', {}, 'Notifikasi bank'), p('muted', 'Di Android, app MacroDroid boleh hantar teks notifikasi bank ke borang Catat belanja. Kau semak dan tekan Simpan.'),
  el('div', { className: 'wrap', style: 'margin-top:12px' }, btn('Cuba teks', pasteNotice, 'btn small', { 'data-k': 'cuba-notis' }), btn('Salin pautan', copyLink, 'btn small ghost', { 'data-k': 'salin-pautan' })),
  fold('notis', 'Cara pasang', el('ol', { className: 'cara' }, ['Pasang MacroDroid dari Play Store dan buat satu macro baru.', 'Trigger: Notification, kemudian Notification Received. Pilih app bank kau sahaja. Pada teks pilih Contains dan tulis RM.', 'Action: Open Website. Tampal pautan yang disalin dari sini. Jangan tanda HTTP GET.', 'Beri dua kebenaran bila diminta: Notification Access dan Display over other apps.', 'Simpan macro, kemudian cuba dengan satu bayaran kecil.'].map(x => el('li', {}, x)))));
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
  const paid = !!S.paid[b.id], n = diff(t, b.d), when = paid ? 'Dah bayar' : n < 0 ? `Lewat ${-n} hari` : n === 0 ? 'Hari ini' : n === 1 ? 'Esok' : n > 14 ? '' : `${n} hari lagi`, late = n < 0 && !paid;
  return el('li', { className: 'bill' + (paid ? ' done' : late ? ' lewat' : '') }, el('label', {},
    el('span', { className: 'leaf' }, el('b', {}, +b.d.slice(8)), MONTHS[+b.d.slice(5, 7) - 1]),
    el('span', { className: 'grow name' }, b.n),
    el('span', { className: 'right' }, el('span', { className: 'amt' }, rm(b.c)), when && el('span', { className: paid ? 'cop' : late ? 'bad' : 'muted' }, when)),
    el('input', { type: 'checkbox', checked: paid, 'data-k': 'bil' + b.id, 'aria-label': `Dah bayar: ${b.n}, ${rm(b.c)}, ${dm(b.d)}`, onchange: e => tick(b, e.target.checked) })));
}

/* ---------- Halaman ---------- */
let warnOpen = false;
const PAGES = { utama: ['Utama', viewHome], belanja: ['Belanja', viewSpend], bil: ['Bil', viewBills], tabung: ['Tabung', viewJars], cabaran: ['Cabaran', viewDuels], data: ['Data', viewData] };
// Alamat: #halaman, #belanja/2027-01-10 untuk satu minggu, #belanja/simpanan atau #belanja/kunci untuk satu akaun.
const weekAt = () => location.hash.split('/')[1];
const page = () => { const h = location.hash.slice(1).split(/[/?]/)[0]; return h in PAGES ? h : 'utama'; };

let day = null, balWeek = null, just = null;   // day: hari yang dilihat, null = hari ini
const dayNow = t => day || t;
function bigMoney(c) { const n = Math.abs(c); return money(c, 'big' + (n >= 1000000 ? ' xlong' : n >= 100000 ? ' long' : '')); }
// Kad utama: jawapan untuk satu hari.
function daySheet(t) {
  const d = dayNow(t), a = allowance(t), list = daySpends(d), c = sum(list), bills = BILLS.filter(b => b.d === d), w = weekOf(d), now = d === t;
  const sheet = (title, big, ...notes) => el('div', { id: 'sheet', className: 'sheet' }, el('h2', {}, title), big, notes,
    bills.map(b => { const paid = S.paid[b.id]; return p(paid || d >= t ? '' : 'lepas', `${b.n} ${rm(b.c)} ${paid ? 'dah dibayar' : d < t ? 'belum dibayar' : now ? 'kena bayar hari ini' : 'kena bayar'}`); }),
    AUTO.filter(x => x.d === d && x.k === 'elaun').map(x => p('', `${x.n} ${rm(x.c)}`)));
  if (now && !a) return el('div', { id: 'sheet', className: 'sheet' }, el('h2', {}, t > END ? 'Plan dah tamat' : 'Plan belum bermula'), p('', t > END ? `Tempoh plan tamat pada ${dm(END)}. Tengok pelekat kau dalam Cabaran.` : `Mula catat pada ${dayName(PLAN.first)}, ${dm(PLAN.first)}.`));
  if (now) return sheet('Boleh belanja hari ini', bigMoney(a.can), p('', a.left < 0 ? `Dah terlebih ${rm(-a.left)} daripada bajet minggu ini.`
    : a.over ? `Lebih ${rm(a.over)} hari ini. Baki minggu ${rm(a.left)}.` : `Tinggal ${rm(a.left)} untuk ${a.days} hari.`),
    track((S.weeks[w.d] || 0) / w.b, `Minggu ini ${rm(S.weeks[w.d] || 0)} daripada ${rm(w.b)}`), p('kecil', `${rm(S.weeks[w.d] || 0)} daripada ${rm(w.b)} minggu ini`));
  if (d > t) return sheet('Bil pada hari itu', bills.length ? bigMoney(sum(bills)) : p('num big kata', 'Tiada'));
  const only = w && logged(w) && !weekSpends(w).length && !fullZero(w);
  return sheet('Dibelanja hari itu', c || isZero(d) ? bigMoney(c) : p('num big kata', only ? 'Tak dipecahkan' : 'Belum catat'),
    p('', c ? list.map(x => x.n || CATS[x.k]).slice(0, 3).join(', ') + (list.length > 3 ? ` dan ${list.length - 3} lagi` : '') : isZero(d) ? 'Hari tanpa belanja.' : only ? `Minggu itu diisi jumlah sahaja: ${rm(S.weeks[w.d])}.` : ''));
}
function heroCard(t) {
  const d = dayNow(t), stage = el('div', { className: 'stage' }, daySheet(t));
  Gerak.drag(stage, n => goDay(addDays(dayNow(today()), n)));
  const step = n => () => goDay(addDays(dayNow(today()), n));
  return el('section', { className: 'hero c5' }, stage, el('div', { className: 'langkah' }, iconBtn('kiri', 'Hari sebelum', step(-1), '', { disabled: d <= PLAN.first }), iconBtn('kanan', 'Hari selepas', step(1), '', { disabled: d >= END })));
}
// Empat benda yang selalu dibuat, satu tekan.
function quick(t) {
  const a = allowance(t), d = dayNow(t), now = d === t, open = d >= PLAN.first && d <= lastDay(t), zero = !!C.zero[t];
  const tile = (ic, label, fn, k, more = {}) => btn([el('span', { className: 'petak' }, icon(ic)), el('span', {}, label)], fn, 'pantas', { 'data-k': k, ...more });
  return el('div', { className: 'empat c5' }, tile('tambah', 'Catat', () => logSpend(now ? undefined : d), 'catat', { disabled: !open }),
    now ? tile('cek', zero ? 'Batal tanda' : 'Tak belanja', () => zero ? commit(() => markZero(t, false), 'Tanda dibuang.') : commit(() => markZero(t, true), 'Bagus. Hari ini ditanda tanpa belanja.'), 'kosong', { disabled: !a || a.spent > 0, 'aria-pressed': String(zero) })
      : tile('utama', 'Hari ini', () => goDay(t), 'hari-ini'),
    tile('dompet', 'Isi baki', setBalance, 'baki'),
    el('a', { href: '#cabaran', className: 'pantas', 'data-k': 'ke-cabaran' }, el('span', { className: 'petak' }, icon('cabaran')), el('span', {}, 'Cabaran')));
}
// Tukar hari: kad baru masuk dari arah yang ditekan.
function goDay(d) {
  const t = today(), was = dayNow(t);
  d = d === t ? t : inPlan(d);
  const dir = Math.sign(diff(was, d));
  if (!dir) return;
  day = d === t ? null : d; render();
  if ($('sheet') && !matchMedia('(prefers-reduced-motion: reduce)').matches) $('sheet').animate([{ transform: `translateX(${dir * 32}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2, 0, 0, 1)' });
}
function pickDay(m) {
  const t = today(), d = inPlan(dayNow(t)), was = m && $('dlg').querySelector('.mod [aria-pressed=true]')?.dataset.k.slice(5), old = m && Gerak.before($('dlg')); m = m || monthOf(d);
  open(el('div', { className: 'pop' }, dialogHead('Pilih hari'), monthTabs(m, pickDay), monthGrid(t, m, { sel: d, pick: x => { shut(); goDay(x); } }),
    el('div', { className: 'petunjuk' }, el('span', {}, el('i', { className: 'p-bil' }), 'Bil belum dibayar'), el('span', {}, el('i', { className: 'p-lunas' }), 'Dah dibayar'))));
  focusKey('bulan' + m);
  if (old) { Gerak.segment($('dlg'), old); Gerak.slide($('dlg').querySelector('.cal'), Math.sign(m.localeCompare(was))); }
}
const monthTabs = (m, go) => el('div', { className: 'mod', role: 'group', 'aria-label': 'Pilih bulan' }, PLAN_MONTHS.map(k => btn(MONTHS[+k.slice(5) - 1], () => go(k), '', { 'aria-pressed': String(k === m), 'data-k': 'bulan' + k })));
function warnCard(t) {
  if (t >= END) return null;
  const { spells, min, from } = lowSpells(t);
  if (!spells.length) return card('tip warn c12', el('span', { className: 'bulat' }, icon('daun')), p('', `Simpanan dijangka kekal atas ${rm(LOW)}. Paling rendah ${rm(min.v)} pada ${dm(min.d)}.`));
  return card('coral warn c12', el('span', { className: 'bulat', style: '--w:var(--bad)' }, icon('amaran')), el('details', { open: warnOpen, ontoggle: e => { warnOpen = e.target.open; } },
    el('summary', { 'data-k': 'amaran' }, el('span', {}, el('strong', {}, `Simpanan akan jatuh ke ${rm(min.v)}`), `Tambah ${rm(LOW - min.v)} ${spells[0].from === from ? 'sekarang' : 'sebelum ' + dm(spells[0].from)}.`)),
    p('', `Paling rendah pada ${dm(min.d)}. Tambahan itu cukup untuk kekal atas ${rm(LOW)}.`),
    el('ul', {}, spells.map(s => el('li', {}, (s.from === s.to ? dm(s.from) : `${dm(s.from)} hingga ${dm(s.to)}`) + `: paling rendah ${rm(s.min)}`)))));
}
const accountNote = (k, t) => {
  const b = balances(t), plan = planned(t), late = overdue(t).sum;
  return k === 'simpanan' ? heldForBills(t) ? 'Belum kosong sebab ada bil belum dibayar.' : late ? `Selepas bil lewat ${rm(b.simpanan - late)}.` : `Plan hari ini ${rm(plan.simpanan)}.`
    : waitingSweep(t) ? 'Baki minggu ini belum masuk. Isi belanja dahulu.' : `Plan hari ini ${rm(plan.kunci)}.`;
};
function accounts(t) {
  const b = balances(t), one = (k, n, ic) => el('a', { href: '#belanja/' + k, className: 'card akaun', 'data-k': 'akaun-' + k }, el('span', { className: 'bulat' }, icon(ic)), el('span', {}, n), el('b', {}, rm(b[k])));
  return el('section', { className: 'c5' }, head('Akaun', el('span', { className: 'muted' }, `Semua ${rm(b.belanja + b.simpanan + b.kunci)}`)), el('div', { className: 'dua' }, one('simpanan', 'Simpanan', 'dompet'), one('kunci', 'Kunci', 'kunci')));
}
const part = (cls, title, more, body) => el('section', { className: cls }, head(title, more), el('div', { className: 'card' }, body));
const spendRow = (x, when, del) => el('li', { 'data-k': 'sp' + x.id }, catIcon(x.k), el('span', { className: 'grow' }, el('span', {}, x.n || CATS[x.k]), (x.n || when) && el('span', { className: 'muted' }, [x.n && CATS[x.k], when].filter(Boolean).join(', '))), el('span', { className: 'amt' }, rm(x.c)), del);
function viewHome(t) {
  const late = overdue(t).list, next = late.length ? late.slice(0, 2) : BILLS.filter(b => b.d >= t && !S.paid[b.id]).slice(0, 2), last = spendsIn(PLAN.first, t).filter(x => !x.b).slice(0, 4);
  return el('div', { className: 'grid home' }, el('div', { className: 'grid c5' }, heroCard(t), quick(t)), el('div', { className: 'grid c7' }, warnCard(t), accounts(t)),
    syncErr && card('c12 row', p('bad', syncErr), btn('Cuba lagi', sync, 'text', { 'data-k': 'sync2' })),
    part('c5', late.length ? `${late.length} bil lewat` : 'Bil seterusnya', link('Semua bil', 'bil'), next.length ? el('ul', { className: 'list' }, next.map(b => billRow(b, t))) : p('muted', 'Semua bil dalam plan dah dibayar.')),
    part('c7', 'Belanja terkini', link('Semua', 'belanja', 'text', { 'aria-label': 'Semua belanja' }), last.length ? el('ul', { className: 'list' }, last.map(x => spendRow(x, dayText(x.d, t)))) : p('muted', 'Belum ada belanja dicatat. Tekan Catat untuk mula.')),
    needBackup(lastBackup(), t) && !(syncOn() && auth) && backupCard(t));
}

const segs = k => el('nav', { className: 'mod', 'aria-label': 'Pilih graf' }, [['', 'Belanja'], ['simpanan', 'Simpanan'], ['kunci', 'Kunci']].map(([x, n]) => link(n, 'belanja' + (x && '/' + x), '', { 'aria-current': x === k ? 'page' : null, 'data-k': 'mod' + (x || 'belanja') })));
// Enam minggu di sekeliling yang dipilih, supaya setiap bar cukup lebar untuk jari.
const around = (i, last) => { const a = Math.max(0, Math.min(i - 3, last - 5)); return PLAN.weeks.slice(a, a + 6); };
function viewBalance(t, k) {
  const W = PLAN.weeks, f = levels(t), now = currentWeek(t) || W[t > END ? W.length - 1 : 0], w = W.find(x => x.d === balWeek) || now, i = W.indexOf(w), name = k === 'kunci' ? 'Kunci' : 'Simpanan', b = balances(t);
  // Simpanan: hari paling rendah dalam minggu itu, tanpa hari akhir plan (duit dipindah keluar), sama seperti amaran. Kunci: hari terakhir minggu itu.
  const at = x => {
    const days = daysOf(x).map(d => d < PLAN.first ? PLAN.first : d);
    const d = k === 'kunci' ? x === now && t < x.s ? days.find(z => z === t) || x.s : x.s : days.filter(z => z < END).reduce((a, z) => f(z)[k] < f(a)[k] ? z : a);
    return { d, ...f(d) };
  };
  const pick = d => { balWeek = d; render(); }, x = at(w), low = k === 'simpanan' && x[k] < LOW, kind = x.real ? 'Sebenar' : k === 'kunci' ? 'Plan' : 'Jangkaan';
  const items = around(i, W.length - 1).map(z => { const y = at(z), lo = k === 'simpanan' && y[k] < LOW; return { k: z.d, label: dm(z.d), v: y[k], tip: rm(y[k]), cls: [!y.real && 'depan', lo && 'rendah'].filter(Boolean).join(' '), say: `Minggu ${weekName(z)}: ${rm(y[k])} pada ${dm(y.d)}${lo ? ', bawah had' : ''}` }; });
  return el('div', { className: 'grid' }, segs(k), el('div', { className: 'grid two' },
    card('', el('div', { className: 'row' }, el('div', {}, el('h2', { className: 'label' }, `${name} hari ini`), money(b[k], 'total')), btn('Isi baki', setBalance, 'btn small ghost', { 'data-k': 'baki' })), p('muted', accountNote(k, t)),
      fold('jadual', 'Semua baki dalam jadual', el('div', { className: 'scroll', tabIndex: 0, role: 'region', 'aria-label': 'Jadual baki plan dan sebenar' }, el('table', { id: 'table' })))),
    card('', el('div', { className: 'row' }, el('h2', {}, k === 'kunci' ? 'Setiap minggu' : 'Paling rendah setiap minggu'), el('div', { className: 'row rapat' }, iconBtn('kiri', 'Minggu sebelum', () => pick(W[i - 1].d), '', { disabled: !i }), iconBtn('kanan', 'Minggu selepas', () => pick(W[i + 1].d), '', { disabled: i === W.length - 1 }))),
      bars(items, w.d, { limit: k === 'simpanan' ? LOW : null, pick, label: `Baki ${name} mengikut minggu` }),
      el('div', { className: 'baki row' }, el('span', {}, `${kind}, ${dm(x.d)}`), el('span', { className: 'right' }, el('b', { className: low ? 'bad' : '' }, rm(x[k])), x.real && x[k] !== x.plan[k] && el('span', { className: 'muted' }, `Plan ${rm(x.plan[k])}`))),
      el('div', { className: 'petunjuk' }, [['real', 'Sebenar'], ['next', k === 'kunci' ? 'Ikut plan' : 'Jangkaan'], k === 'simpanan' && ['had', 'Bawah had'], k === 'simpanan' && ['garis', 'Had ' + rm(LOW)]].filter(Boolean).map(([c, n]) => el('span', {}, el('i', { className: 'p-' + c }), n))))));
}
function viewSpend(t) {
  if (['simpanan', 'kunci'].includes(weekAt())) return viewBalance(t, weekAt());
  const W = PLAN.weeks, w = W.find(x => x.d === weekAt() && x.d <= t) || currentWeek(t) || W[t > END ? W.length - 1 : 0], i = W.indexOf(w), prev = W[i - 1];
  const list = weekSpends(w), spent = S.weeks[w.d] || 0, cats = byCat(list), left = w.b - spent, empty = daysOf(w).filter(isZero).length, days = [...new Set(list.map(x => x.b ? 'b' : x.d))];
  const go = d => { location.hash = 'belanja/' + d; }, last = W.filter(x => x.d <= t).length - 1;
  const m = (w.d < PLAN.first ? PLAN.first : w.s).slice(0, 7);
  const items = around(i, Math.max(last, 5)).map(x => ({ k: x.d, label: dm(x.d), v: S.weeks[x.d] || 0, tip: logged(x) ? rm(S.weeks[x.d]) : 'Belum diisi', off: x.d > t && x !== w, cls: (S.weeks[x.d] || 0) > x.b ? 'rendah' : '', say: `Minggu ${weekName(x)}: ${logged(x) ? rm(S.weeks[x.d]) : 'belum diisi'}` }));
  return el('div', { className: 'grid' }, segs(''), el('div', { className: 'grid two' },
    el('div', { className: 'grid' },
      card('', el('div', { className: 'row' }, iconBtn('kiri', 'Minggu sebelum', () => go(prev.d), '', { disabled: !i }), el('div', { className: 'pusat' }, el('h2', {}, `Minggu ${i + 1} dari ${W.length}`), p('muted', weekName(w))), iconBtn('kanan', 'Minggu selepas', () => go(W[i + 1].d), '', { disabled: i === W.length - 1 || W[i + 1].d > t })),
        donut(cats, [money(spent, spent >= 1000000 ? 'panjang' : ''), p('muted', `daripada ${rm(w.b)}`)]),
        cats.length > 0 && el('ul', { className: 'lagenda', 'aria-label': 'Belanja ikut jenis' }, cats.map(x => el('li', {}, el('i', { style: `background:var(--k-${x.k})` }), el('span', { className: 'grow' }, CATS[x.k]), el('span', { className: 'muted' }, Math.round(x.part * 100) + '%'), el('b', {}, rm(x.c))))),
        el('div', { className: 'wrap gap' }, w.d <= t && btn('Catat belanja', () => logSpend(w === currentWeek(t) ? undefined : w.s < t ? w.s : t), 'btn', { 'data-k': 'catat2' }), !list.length && w.d <= t && btn(logged(w) ? 'Ubah jumlah' : 'Isi jumlah sahaja', () => setTotal(w), 'btn ghost', { 'data-k': 'jumlah' }))),
      card(left < 0 ? 'coral tip' : 'tip', el('span', { className: 'bulat', style: left < 0 ? '--w:var(--bad)' : null }, icon(left < 0 ? 'amaran' : 'daun')), el('div', {},
        el('p', {}, el('b', {}, !logged(w) ? w.s < t ? 'Minggu ini belum diisi' : 'Belum ada belanja' : left < 0 ? `Terlebih ${rm(-left)}` : `${rm(left)} ${swept(w, t) ? 'dah masuk Kunci' : 'masuk Kunci kalau tak diguna'}`)),
        !logged(w) && p('muted', w.s < t ? `Kunci guna anggaran ${rm(w.p)}.` : `Bajet minggu ini ${rm(w.b)}.`),
        logged(w) && prev && logged(prev) && w.s < t && p('muted', spent === S.weeks[prev.d] ? 'Sama dengan minggu sebelumnya.' : `${rm(Math.abs(spent - S.weeks[prev.d]))} ${spent < S.weeks[prev.d] ? 'kurang' : 'lebih'} daripada minggu sebelumnya.`),
        empty > 0 && p('muted', `${empty} hari tanpa belanja.`))),
      card('', el('h2', {}, 'Setiap minggu'), bars(items, w.d, { limit: w.b, pick: go, label: 'Belanja mengikut minggu' }), el('div', { className: 'petunjuk' }, el('span', {}, el('i', { className: 'p-garis' }), 'Bajet ' + rm(w.b))))),
    el('div', { className: 'grid' },
      card('', el('h2', {}, 'Catatan'), !list.length ? p('muted', logged(w) ? 'Minggu ini ada jumlah sahaja, tanpa catatan satu-satu.' : 'Belum ada catatan minggu ini.') : days.map(d => {
        const rows = list.filter(x => d === 'b' ? x.b : !x.b && x.d === d);
        return el('div', {}, el('p', { className: 'day-head' }, el('span', {}, d === 'b' ? 'Jumlah lama' : dayText(d, t)), rows.length > 1 && el('span', {}, rm(sum(rows)))), el('ul', { className: 'list' }, rows.map(x => spendRow(x, '',
          btn(icon('tutup'), () => commit(() => removeSpend(x.id), 'Catatan dipadam.'), 'icon buang', { 'aria-label': `Padam ${x.n || CATS[x.k]} ${rm(x.c)}` })))));
      })),
      card('lipat', fold('kalendar', `Kalendar ${BULAN[+m.slice(5) - 1]}`, p('muted', 'Tekan satu hari untuk catat.'), monthGrid(t, m, { past: true, week: w.d, pick: d => logSpend(d) }))))));
}

function viewBills(t) {
  const late = overdue(t), next = BILLS.filter(b => b.d >= t && b.d <= addDays(t, 14)), far = BILLS.filter(b => b.d > addDays(t, 14)), done = BILLS.filter(b => b.d < t && S.paid[b.id]).reverse();
  const due = l => sum(l.filter(b => !S.paid[b.id]));
  const group = (title, list, cls = '', none) => card(cls, head(title, el('b', { className: 'amt' }, due(list) ? rm(due(list)) : '')), list.length ? el('ul', { className: 'list' }, list.map(b => billRow(b, t))) : p('muted', none));
  const later = (k, title, list) => card('lipat', fold(k, [title, due(list) ? el('span', { className: 'muted' }, rm(due(list))) : ''], el('ul', { className: 'list' }, list.map(b => billRow(b, t)))));
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' }, late.list.length > 0 && group('Bil lewat', late.list, 'coral'), group('14 hari akan datang', next, '', 'Tiada bil dalam 14 hari ini.')),
    el('div', { className: 'grid' }, far.length > 0 && later('jauh', `Selepas itu, ${far.length} bil`, far), done.length > 0 && later('selesai', `Dah selesai, ${done.length} bil`, done)));
}

function viewJars(t) {
  const ids = Object.keys(C.goals).sort((a, b) => C.goals[a].at - C.goals[b].at), free = freeKunci(t), all = Object.entries(C.wants).sort((a, b) => b[1].at - a[1].at), open = all.filter(([, x]) => !x.end), gone = all.filter(([, x]) => x.end);
  return el('div', { className: 'grid' },
    el('section', { className: 'hero penuh' }, el('div', {}, el('h2', { className: 'label' }, 'Duit Kunci yang belum ditanda'), money(Math.max(0, free), 'total'),
      free < 0 ? p('bad', `Tabung melebihi baki Kunci sebanyak ${rm(-free)}. Keluarkan sedikit dari tabung.`) : p('muted', `${rm(balances(t).kunci)} dalam Kunci, ${rm(reserved())} ditanda untuk tabung.`),
      btn('Tabung baru', () => newGoal(), 'btn gap', { 'data-k': 'tabung-baru' }))),
    ids.length > 0 && el('div', { className: 'jars' }, ids.map(id => {
      const g = C.goals[id], have = saved(id), x = goalPace(id, t);
      return card('', el('div', { className: 'jar' }, jarNow(id, have / g.c), el('div', { style: 'min-width:0' }, el('h2', { style: 'overflow-wrap:anywhere' }, g.n), money(have), p('muted', `daripada ${rm(g.c)}`),
        p('', !x.left ? 'Dah cukup.' : x.late ? `Tarikh dah lepas. Kurang ${rm(x.left)}.` : x.week ? `${rm(x.week)} seminggu sampai ${dm(g.by)}` : `Kurang ${rm(x.left)}`))),
        el('div', { className: 'wrap acts' }, x.left > 0 && btn('Masukkan', () => moveGoal(id), 'btn small ghost', { 'data-k': 'masuk' + id, 'aria-label': 'Masukkan duit ke ' + g.n }), fold('lagi' + id, 'Lagi', el('div', { className: 'wrap' }, have > 0 && btn('Keluarkan', () => moveGoal(id, true), 'text', { 'data-k': 'keluar' + id, 'aria-label': 'Keluarkan duit dari ' + g.n }), btn('Ubah', () => newGoal(id), 'text', { 'data-k': 'ubah' + id, 'aria-label': 'Ubah ' + g.n }), btn('Buang', () => dropGoal(id), 'text', { 'aria-label': 'Buang ' + g.n })))));
    })),
    card('', head('Fikir dulu sebelum beli', btn('Tambah', newWant, 'text', { 'data-k': 'nak' })), p('muted', 'Letak barang di sini, tunggu beberapa hari, kemudian putuskan.'),
      notSpent() > 0 && p('', el('b', {}, rm(notSpent())), ' tak jadi dibelanja setakat ini.'),
      open.length > 0 && el('ul', { className: 'list' }, open.map(([id, x]) => {
        const f = impact(x.c, t), n = diff(t, x.until);
        return el('li', { style: 'flex-wrap:wrap' }, el('span', { className: 'grow', style: 'flex-basis:220px' }, el('span', {}, el('b', {}, x.n), ', ', rm(x.c)), el('span', { className: 'muted' }, `Sama dengan ${f.days} hari bajet belanja.`),
          f.low != null && el('span', { className: f.low < LOW ? 'bad' : 'muted' }, `Kalau guna Simpanan, paling rendah jadi ${rm(f.low)} pada ${dm(f.lowDay)}.`), el('span', { className: 'muted' }, n > 0 ? `Tunggu ${n} hari lagi, sampai ${dm(x.until)}.` : 'Masa menunggu dah habis. Masih nak?')),
          el('span', { className: 'wrap' }, btn('Tak jadi', () => endWant(id, 'batal'), 'btn small ghost', { 'aria-label': 'Tak jadi beli ' + x.n }), n <= 0 && btn('Beli', () => endWant(id, 'beli'), 'btn small ghost', { 'aria-label': 'Beli ' + x.n }), btn('Buang', () => commit(() => { delete C.wants[id]; }, 'Dibuang dari senarai.'), 'text', { 'aria-label': 'Buang ' + x.n })));
      })),
      gone.length > 0 && fold('putus', 'Yang dah diputuskan', el('ul', { className: 'list' }, gone.map(([id, x]) => el('li', {}, el('span', { className: 'grow' }, el('span', {}, x.n), el('span', { className: 'muted' }, x.end === 'batal' ? 'Tak jadi beli' : 'Dah beli')), el('span', { className: 'amt' }, rm(x.c)), btn('Buang', () => commit(() => { delete C.wants[id]; }, 'Dibuang dari senarai.'), 'text', { 'aria-label': 'Buang ' + x.n })))))));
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
  const won = all.filter(b => b.done), left = all.filter(b => !b.done), stick = l => el('ul', { className: 'stickers' }, l.map(b => el('li', { className: b.done ? '' : 'locked' }, sticker(b.id), el('h3', {}, b.n), !b.done && p('muted', b.how))));
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' },
    w && t >= PLAN.first ? card('', el('h2', {}, d ? DUELS[d].n : 'Pilih cabaran minggu ini'), p('muted', d ? DUELS[d].how : `Untuk ${weekName(w)}. Satu sahaja.`),
      d ? [track(r.now / r.goal, ''), p('', { menang: 'Menang! ', kalah: 'Tak dapat minggu ini. Cuba lagi hari Ahad. ', jalan: '' }[r.state], r.money ? `${rm(r.now)} daripada ${rm(r.goal)}` : `${r.now} daripada ${r.goal}`), btn('Tukar cabaran', () => commit(() => { delete C.duels[w.d]; }, 'Cabaran dibuang.'), 'text', { 'data-k': 'tukar' })]
        : el('div', { className: 'duels' }, Object.entries(DUELS).map(([k, x]) => btn([el('b', {}, x.n), p('muted', x.how)], () => commit(() => { C.duels[w.d] = k; }, 'Cabaran bermula.'), '', { 'data-k': 'duel' + k })))) : card('', el('h2', {}, 'Tiada cabaran sekarang'), p('muted', t > END ? 'Plan dah tamat.' : `Cabaran pertama bermula ${dm(PLAN.first)}.`)),
    card('stats', el('div', {}, el('p', { className: 'num' }, String(ws)), p('muted', 'minggu berturut bawah bajet')), el('div', {}, el('p', { className: 'num' }, String(ls)), p('muted', 'hari berturut mencatat'))),
    old.length > 0 && card('lipat', fold('lepas', 'Cabaran lepas', el('ul', { className: 'list' }, old.map(x => el('li', {}, el('span', { className: 'grow' }, el('span', {}, DUELS[C.duels[x.d]].n), el('span', { className: 'muted' }, weekName(x))), el('b', {}, duel(x, C.duels[x.d], t).state === 'menang' ? 'Menang' : 'Tak dapat'))))))),
    card('', head('Pelekat', el('span', { className: 'muted' }, `${all.filter(b => b.done).length} daripada ${all.length}`)), won.length ? stick(won) : p('muted', 'Belum ada pelekat.'), left.length > 0 && fold('pelekat', `Belum dapat, ${left.length} lagi`, stick(left))));
}

/* ---------- Data ---------- */
const lastBackup = () => { try { const d = localStorage.getItem(BACKUP_KEY); return isDate(d) ? d : null; } catch { return null; } };
const backupCard = () => card('c12 row salin', p('muted', lastBackup() ? `Salinan terakhir ${dm(lastBackup())}` : 'Belum ada salinan data'), btn('Muat turun', download, 'text', { 'aria-label': 'Muat turun salinan data', 'data-k': 'salin' }));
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
    noticeCard(), p('muted credit', 'Gambar: micheile henderson, Mockuuups dan Joshua Kettle, dari Unsplash. Fon: Outfit.'));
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
    return $('main').replaceChildren(el('section', { className: 'login' }, el('h1', {}, 'Simpan sikit-sikit,', el('span', {}, 'lama-lama penuh.')), p('', syncOn() ? auth ? syncSay() : 'Log masuk untuk buka plan kau.' : 'Tiada plan di peranti ini.'), syncOn() && !auth && btn('Log masuk', () => login()), photo('tabung', 'penuh', 1400, 800)));
  }
  const item = (x, n, cls) => el('a', { href: '#' + x, className: cls, 'aria-current': x === k ? 'page' : null, 'data-k': 'nav-' + x }, icon(x), el('span', {}, n));
  $('nav').replaceChildren(item('utama', 'Utama'), item('belanja', 'Belanja'), btn([icon('tambah'), el('span', {}, 'Catat belanja')], () => logSpend(), 'tambah', { 'data-k': 'catat-nav' }), item('bil', 'Bil'), item('tabung', 'Tabung'), item('cabaran', 'Cabaran', 'lebar'), item('data', 'Data', 'lebar'));
  const h = new Date().getHours(), d = dayNow(t), sub = k === 'cabaran' || k === 'data';
  $('top').replaceChildren(...[sub && el('a', { href: '#utama', className: 'icon bulatan', 'aria-label': 'Balik ke Utama', 'data-k': 'balik' }, icon('kiri')),
    el('div', { className: 'grow' }, el('h1', { id: 'title', tabIndex: -1 }, k === 'utama' ? 'Selamat ' + (h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam') : PAGES[k][0]), k === 'utama' && p('muted', `${dayName(d)}, ${+d.slice(8)} ${BULAN[+d.slice(5, 7) - 1]}`)),
    k === 'utama' && iconBtn('kalendar', 'Pilih hari dalam kalendar', () => pickDay(), 'bulatan'),
    k !== 'data' && el('a', { href: '#data', className: 'icon bulatan', 'aria-label': 'Data dan akaun', 'data-k': 'data' }, icon('data'))].filter(Boolean));
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = getComputedStyle($('top')).backgroundColor;
  document.title = k === 'utama' ? 'Plan simpanan' : `${PAGES[k][0]}, Plan simpanan`;
  const folds = [...$('main').querySelectorAll('details.fold[open]')].map(d => d.dataset.f);
  const old = Gerak.before();
  $('main').replaceChildren(PAGES[k][1](t));
  if (shownPage === k) [...$('main').querySelectorAll('details.fold')].forEach(d => { d.open = folds.includes(d.dataset.f); });
  shownPage = k;
  if ($('table')) renderTable(t);
  if (just) { [...$('main').querySelectorAll('[data-k]')].find(x => x.dataset.k === just)?.closest('td, li')?.classList.add('just'); just = null; }
  Gerak.after(old);
  if (key || inside) focusKey(key) || (at >= 0 && (dels()[at] || dels()[at - 1])?.focus({ preventScroll: true })) || document.activeElement !== document.body || $('title').focus({ preventScroll: true });
}
addEventListener('hashchange', () => {
  const same = shownPage === page();
  if ($('dlg').open) shut();
  render();
  if (!same) { scrollTo(0, 0); $('title')?.focus({ preventScroll: true }); }
  fromLink();
});
addEventListener('storage', e => { if (e.key === KEY || e.key === CKEY) { S = load(); C = cleanC(readJSON(CKEY)) || emptyC(); if (!$('dlg').open) render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (!$('dlg').open) render(); sync(); } });
addEventListener('online', sync);
try { localStorage.setItem(KEY + '-uji', '1'); localStorage.removeItem(KEY + '-uji'); } catch { $('nostore').hidden = false; }
render(); fromLink(); sync();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});   // di laptop (localhost) sengaja tak dipasang
