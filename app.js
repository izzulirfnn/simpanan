'use strict';
let C = cleanC(readJSON(CKEY)) || emptyC();
pasang(C.ubah); S = load();   // S disemak semula dengan plan yang dah diubah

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
  kiri: 'M15 5l-7 7 7 7', kanan: 'M9 5l7 7-7 7', tutup: 'M6 6l12 12M18 6L6 18', tambah: 'M12 5v14M5 12h14', tolak: 'M5 12h14', cek: 'M5 13l5 5L19 7',
  utama: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', belanja: 'M5 20v-7M12 20V4M19 20v-11', bil: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  tabung: 'M8 4h8v3H8zM8 7c-2 1-3 3-3 5v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6c0-2-1-4-3-5M5 14h14', cabaran: 'M8 4h8v5a4 4 0 0 1-8 0zM8 5H4c0 4 2 5 4 5M16 5h4c0 4-2 5-4 5M12 13v4M8 20h8',
  ubah: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', data: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c0-4 3-6 7-6s7 2 7 6', kalendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', dompet: 'M4 7h15v12H4zM4 7l11-3v3M19 11h-4a2 2 0 0 0 0 4h4', kunci: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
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
const weekName = w => L(`${dm(w.d)} hingga ${dm(w.s)}`, `${dm(w.d)} to ${dm(w.s)}`);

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
  pasang(C.ubah);
  try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(CKEY, JSON.stringify(C)); $('nostore').hidden = true; }
  catch { $('nostore').hidden = false; }
  render();
  if (syncOn() && auth) { touch(); clearTimeout(syncTimer); syncTimer = setTimeout(sync, 1200); }
}
// Satu perubahan: boleh dibatalkan, dan mungkin membuka pelekat baru.
function commit(fn, msg, undo = true) {
  const s = JSON.stringify(S), c = JSON.stringify(C), had = pelekat(today()).filter(b => b.done).map(b => b.id);
  fn(); save();
  if (msg) undo ? toast(msg, L('Batal', 'Undo'), () => { S = JSON.parse(s); C = JSON.parse(c); save(); }) : toast(msg);
  const won = pelekat(today()).find(b => b.done && !had.includes(b.id));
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
const dialogHead = t => el('div', { className: 'row dlg-bar' }, el('h2', { id: 'dlg-title' }, t), btn(icon('tutup'), shut, 'icon', { 'aria-label': L('Tutup', 'Close') }));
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
      if (f.type === 'rm') { if (!raw) { v[f.id] = null; if (!f.optional) errs[f.id] = L('Isi jumlah.', 'Enter an amount.'); } else { const r = readRM(raw); r.err ? errs[f.id] = mesej(r.err) : !r.c && !f.zero ? errs[f.id] = L('Jumlah mesti lebih daripada RM0.00.', 'The amount must be more than RM0.00.') : v[f.id] = r.c; } }
      else { v[f.id] = raw || ''; if (!raw && !f.optional) errs[f.id] = f.type === 'date' ? L('Pilih tarikh.', 'Pick a date.') : L('Isi bahagian ini.', 'Fill this in.');
        if (f.type === 'date' && raw && (!isDate(raw) || (f.min && raw < f.min) || (f.maxDate && raw > f.maxDate))) errs[f.id] = f.maxDate ? L(`Pilih tarikh antara ${dm(f.min)} dan ${dm(f.maxDate)}.`, `Pick a date between ${dm(f.min)} and ${dm(f.maxDate)}.`) : L(`Pilih tarikh selepas ${dm(addDays(f.min, -1))}.`, `Pick a date after ${dm(addDays(f.min, -1))}.`); }
    }
    if (!Object.keys(errs).length) {
      const wait = setTimeout(() => { send.ariaBusy = 'true'; send.textContent = L('Sekejap…', 'One moment…'); }, 0);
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
  open(el('div', { className: 'pop won' }, sticker(b.id), el('h2', { id: 'dlg-title' }, L('Pelekat baru: ', 'New sticker: ') + b.n), p('muted', b.how), btn(L('Tutup', 'Close'), shut)));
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
const dayText = (d, t) => d === t ? L('Hari ini', 'Today') : d === addDays(t, -1) ? L('Semalam', 'Yesterday') : `${dayName(d)}, ${dm(d)}`;
const lastDay = t => t > END ? END : t;
function logSpend(d, from) {
  const t = today(), max = lastDay(t);
  if (t < PLAN.first) return toast(L(`Plan bermula ${dm(PLAN.first)}.`, `The plan starts on ${dm(PLAN.first)}.`));
  const often = usual();
  const store = v => { shut(); commit(() => { just = 'sp' + addSpend(v); }, L(`${rm(v.c)} dicatat.`, `${rm(v.c)} logged.`)); };
  ask({ title: L('Catat belanja', 'Log spending'), ok: L('Simpan', 'Save'), fields: [
    { id: 'c', label: L('Jumlah', 'Amount'), type: 'rm', huge: true, value: from && (from.c / 100).toFixed(2) },
    { id: 'k', label: L('Untuk apa', 'What for'), type: 'chips', value: from ? guessCat(from.n, from.text) : 'makan', options: Object.entries(CATS).map(([k, n]) => [k, n]) },
    { id: 'n', label: L('Nota (boleh kosong)', 'Note (optional)'), type: 'text', max: 60, optional: true, value: from?.n },
    { id: 'd', label: L('Tarikh', 'Date'), type: 'date', value: d || max, min: PLAN.first, maxDate: max },
  ], before: from ? noticeInfo(from, t) : often.length ? el('div', {}, p('muted', L('Ulang dengan satu tekan', 'Repeat with one tap')), el('div', { className: 'strip' }, often.map(x =>
    btn(`${nota(x) || CATS[x.k]} ${rm(x.c)}`, () => store({ ...x, d: d || max }), 'chip')))) : null,
  go: v => store(v) });
  if (from) $('d-c').defaultValue = '';   // borang terisi dikira dah ditaip, jadi tekan di luar tak membuangnya
}
// Apa yang dibaca, dan amaran kalau jumlah itu mungkin dikira dua kali.
function noticeInfo(x, t) {
  const bill = BILLS.find(b => b.c === x.c && !S.paid[b.id] && Math.abs(diff(t, b.d)) <= 14), twin = daySpends(t).find(y => y.c === x.c);
  const warn = [x.inn && L('Ini nampak macam duit masuk, bukan belanja.', 'This looks like money coming in, not spending.'), bill && L(`Sama jumlah dengan bil ${bill.n} (${dm(bill.d)}). Kalau ini bayaran bil, tanda di halaman Bil sahaja.`, `Same amount as the bill ${bill.n} (${dm(bill.d)}). If this is that bill, just tick it on the Bills page.`), twin && L(`Hari ini dah ada catatan ${rm(x.c)}${twin.n ? ` untuk ${twin.n}` : ''}.`, `There is already a ${rm(x.c)} entry today${twin.n ? ` for ${twin.n}` : ''}.`)].filter(Boolean);
  return el('div', {}, p('muted petik', L(`Dari notifikasi: ${x.text.length > 160 ? x.text.slice(0, 160) + '…' : x.text}`, `From the notification: ${x.text.length > 160 ? x.text.slice(0, 160) + '…' : x.text}`)), warn.map(w => p('bad', w)));
}
function useNotice(raw) {
  const x = readNotice(raw), t = today();
  if (x.no) return toast(x.no, x.text && L('Isi sendiri', 'Fill in myself'), () => logSpend());
  if (t < PLAN.first) return toast(L(`Plan bermula ${dm(PLAN.first)}.`, `The plan starts on ${dm(PLAN.first)}.`));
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
const pasteNotice = () => ask({ title: L('Cuba teks notifikasi', 'Try a notification text'), ok: L('Baca', 'Read it'), note: L('Salin teks notifikasi bank dan tampal di sini. Belum ada apa-apa disimpan.', 'Copy the bank notification text and paste it here. Nothing is saved yet.'), fields: [{ id: 't', label: L('Teks notifikasi', 'Notification text'), type: 'text', max: 500 }],
  go: v => { const x = readNotice(v.t); if (x.no) return { t: x.no }; shut(); useNotice(v.t); } });
async function copyLink() {
  const url = location.origin + location.pathname.replace(/index\.html$/, '') + NOTICE + '{not_title} {notification}';
  try { await navigator.clipboard.writeText(url); toast(L('Pautan disalin.', 'Link copied.')); } catch { ask({ title: L('Salin pautan ini', 'Copy this link'), ok: L('Tutup', 'Close'), fields: [{ id: 'u', label: L('Pautan', 'Link'), type: 'text', max: 200, value: url }], go: () => shut() }); }
}
const noticeCard = () => card('', el('h2', {}, L('Notifikasi bank', 'Bank notifications')), p('muted', L('Di Android, app MacroDroid boleh hantar teks notifikasi bank ke borang Catat belanja. Kau semak dan tekan Simpan.', 'On Android, the MacroDroid app can send bank notification text to the Log spending form. You check it and press Save.')),
  el('div', { className: 'wrap', style: 'margin-top:12px' }, btn(L('Cuba teks', 'Try a text'), pasteNotice, 'btn small', { 'data-k': 'cuba-notis' }), btn(L('Salin pautan', 'Copy link'), copyLink, 'btn small ghost', { 'data-k': 'salin-pautan' })),
  fold('notis', L('Cara pasang', 'How to set it up'), el('ol', { className: 'cara' }, [L('Pasang MacroDroid dari Play Store dan buat satu macro baru.', 'Install MacroDroid from the Play Store and create a new macro.'), L('Trigger: Notification, kemudian Notification Received. Pilih app bank kau sahaja. Pada teks pilih Contains dan tulis RM.', 'Trigger: Notification, then Notification Received. Pick only your bank app. For the text choose Contains and type RM.'), L('Action: Open Website. Tampal pautan yang disalin dari sini. Jangan tanda HTTP GET.', 'Action: Open Website. Paste the link you copied here. Do not tick HTTP GET.'), L('Beri dua kebenaran bila diminta: Notification Access dan Display over other apps.', 'Allow two permissions when asked: Notification Access and Display over other apps.'), L('Simpan macro, kemudian cuba dengan satu bayaran kecil.', 'Save the macro, then try it with one small payment.')].map(x => el('li', {}, x)))));
function setTotal(w) {
  ask({ title: L('Jumlah belanja minggu', 'Total for the week'), note: weekName(w), ok: L('Simpan', 'Save'), fields: [{ id: 'c', label: L('Jumlah semua belanja', 'Total spending'), type: 'rm', huge: true, zero: true, value: logged(w) ? (S.weeks[w.d] / 100).toFixed(2) : '', hint: L('Untuk minggu yang tak dicatat satu-satu. Tulis 0 kalau tiada.', 'For a week you did not log one by one. Write 0 if you spent nothing.') }],
    go: v => { shut(); commit(() => { S.weeks[w.d] = v.c; }, L('Jumlah minggu disimpan.', 'Week total saved.')); } });
}
function newGoal(id) {
  const t = today(), g = C.goals[id];
  ask({ title: g ? L('Ubah tabung', 'Edit jar') : L('Tabung baru', 'New jar'), ok: L('Simpan', 'Save'), note: g ? null : L('Tabung menanda sebahagian duit Kunci untuk satu tujuan. Baki akaun tak berubah.', 'A jar sets aside part of your Locked money for one goal. The account balance does not change.'), fields: [
    { id: 'n', label: L('Simpan untuk apa', 'What are you saving for'), type: 'text', value: g?.n }, { id: 'c', label: L('Sasaran', 'Target'), type: 'rm', value: g && (g.c / 100).toFixed(2) },
    { id: 'by', label: L('Nak cukup sebelum (boleh kosong)', 'Reach it before (optional)'), type: 'date', optional: true, value: g?.by, min: g?.by && g.by < t ? g.by : addDays(t, 1) }],
    go: v => { shut(); commit(() => { C.goals[id || uid()] = { n: v.n, c: v.c, by: v.by, at: g?.at || Date.now() }; }, L('Tabung disimpan.', 'Jar saved.')); } });
}
function moveGoal(id, out) {
  const t = today(), g = C.goals[id], free = freeKunci(t), have = saved(id), pace = goalPace(id, t);
  ask({ title: L(`${out ? 'Keluarkan dari' : 'Masukkan ke'} ${g.n}`, `${out ? 'Take out of' : 'Add to'} ${g.n}`), ok: out ? L('Keluarkan', 'Take out') : L('Masukkan', 'Add money'),
    note: out ? L(`Dalam tabung ini ada ${rm(have)}.`, `This jar has ${rm(have)}.`) : L(`Duit Kunci yang belum ditanda: ${rm(Math.max(0, free))}.`, `Locked money not set aside yet: ${rm(Math.max(0, free))}.`),
    fields: [{ id: 'c', label: L('Jumlah', 'Amount'), type: 'rm', huge: true, hint: !out && pace.week ? L(`Ikut sasaran: ${rm(pace.week)} seminggu.`, `To stay on target: ${rm(pace.week)} a week.`) : null }],
    go: v => {
      if (out && v.c > have) return { c: L(`Paling banyak ${rm(have)}.`, `The most is ${rm(have)}.`) };
      if (!out && v.c > free) return { c: L(`Duit Kunci yang belum ditanda tinggal ${rm(Math.max(0, free))}.`, `Only ${rm(Math.max(0, free))} of Locked money is not set aside.`) };
      shut(); commit(() => { C.adds[uid()] = { g: id, c: out ? -v.c : v.c, d: t, at: Date.now() }; }, out ? L(`${rm(v.c)} dikeluarkan.`, `${rm(v.c)} taken out.`) : L(`${rm(v.c)} masuk ${g.n}.`, `${rm(v.c)} added to ${g.n}.`));
    } });
}
function dropGoal(id) {
  commit(() => { for (const a in C.adds) if (C.adds[a].g === id) delete C.adds[a]; delete C.goals[id]; cabut(C.ubah, id, today()); }, L('Tabung dibuang. Duitnya kekal dalam Kunci.', 'Jar removed. The money stays in Locked.'));
}
function newWant() {
  const t = today();
  ask({ title: L('Nak beli apa', 'What do you want to buy'), ok: L('Mula tunggu', 'Start waiting'), fields: [{ id: 'n', label: L('Barang', 'Item'), type: 'text' }, { id: 'c', label: L('Harga', 'Price'), type: 'rm' },
    { id: 'w', label: L('Fikir berapa lama', 'Think it over for'), type: 'chips', value: '7', options: [['1', L('1 hari', '1 day')], ['3', L('3 hari', '3 days')], ['7', L('7 hari', '7 days')], ['30', L('30 hari', '30 days')]] }],
    go: v => { shut(); commit(() => { C.wants[uid()] = { n: v.n, c: v.c, d: t, until: addDays(t, +v.w), at: Date.now() }; }, L(`Fikir dulu sampai ${dm(addDays(t, +v.w))}.`, `Think it over until ${dm(addDays(t, +v.w))}.`)); } });
}
function endWant(id, end) {
  const x = C.wants[id], t = today();
  commit(() => { C.wants[id] = { ...x, end, on: t }; }, end === 'batal' ? L(`${rm(x.c)} tak jadi dibelanja.`, `${rm(x.c)} not spent.`) : null);
  if (end === 'beli') toast(L(`${x.n} ditanda dah beli.`, `${x.n} marked as bought.`), currentWeek(t) && L('Catat belanja', 'Log spending'), currentWeek(t) && (() => commit(() => addSpend({ d: t, c: x.c, k: 'lain', n: x.n }), L(`${rm(x.c)} dicatat.`, `${rm(x.c)} logged.`))));
}
function setBalance() {
  const t = today();
  if (t < PLAN.first) return toast(L(`Plan bermula ${dm(PLAN.first)}.`, `The plan starts on ${dm(PLAN.first)}.`));
  ask({ title: L('Isi baki sebenar', 'Enter real balances'), note: L('Buka app bank dan salin baki. Isi selepas semua bil dan pindahan hari itu selesai.', "Open your bank app and copy the balances. Do it after that day's bills and transfers are done."), ok: L('Simpan', 'Save'), fields: [
    { id: 'simpanan', label: L('Baki Simpanan', 'Savings balance'), type: 'rm', optional: true, zero: true }, { id: 'kunci', label: L('Baki Kunci', 'Locked balance'), type: 'rm', optional: true, zero: true },
    { id: 'd', label: L('Tarikh semak', 'Date checked'), type: 'date', value: t, min: PLAN.first, maxDate: t }],
    go: v => {
      if (v.simpanan == null && v.kunci == null) return { simpanan: L('Isi sekurang-kurangnya satu baki.', 'Enter at least one balance.') };
      const r = { date: v.d, at: Date.now() };
      if (v.simpanan != null) r.simpanan = v.simpanan; if (v.kunci != null) r.kunci = v.kunci;
      shut(); commit(() => S.recs.push(r), L('Baki disimpan.', 'Balance saved.'));
    } });
}

/* ---------- Bil ---------- */
function tick(b, on) {
  const t = today();
  if (!on) return commit(() => { delete S.paid[b.id]; }, L(`${b.n} ditanda belum bayar.`, `${b.n} marked as not paid.`));
  const a = balanceToAsk(b, t), pay = inc => commit(() => { payBill(b, today(), inc); just = 'bil' + b.id; }, inc ? L('Baki Simpanan tak ditolak.', 'Savings balance not reduced.') : L(`Simpanan ditolak ${rm(b.c)}.`, `${rm(b.c)} taken from Savings.`));
  const same = anchor('simpanan', t);
  if (!a && (same.first || same.date !== t)) return pay(false);
  render();
  open(el('div', { className: 'pop' }, dialogHead(b.n), el('p', {}, L(`Baki Simpanan yang diisi pada ${dm((a || same).date)} dah termasuk bayaran ${rm(b.c)} ini?`, `Does the Savings balance you entered on ${dm((a || same).date)} already include this ${rm(b.c)} payment?`)),
    btn(L('Dah termasuk', 'Already included'), () => { shut(); pay(true); }), btn(L(`Belum, tolak ${rm(b.c)}`, `No, take off ${rm(b.c)}`), () => { shut(); pay(false); }, 'btn ghost')));
}
function billRow(b, t) {
  const paid = !!S.paid[b.id], n = diff(t, b.d), when = paid ? L('Dah bayar', 'Paid') : n < 0 ? L(`Lewat ${-n} hari`, `${many(-n, 'day')} late`) : n === 0 ? L('Hari ini', 'Today') : n === 1 ? L('Esok', 'Tomorrow') : n > 14 ? '' : L(`${n} hari lagi`, `In ${many(n, 'day')}`), late = n < 0 && !paid;
  return el('li', { className: 'bill' + (paid ? ' done' : late ? ' lewat' : '') }, el('label', {},
    el('span', { className: 'leaf' }, el('b', {}, +b.d.slice(8)), MONTHS[+b.d.slice(5, 7) - 1]),
    el('span', { className: 'grow name' }, b.n),
    el('span', { className: 'right' }, el('span', { className: 'amt' }, rm(b.c)), when && el('span', { className: paid ? 'cop' : late ? 'bad' : 'muted' }, when)),
    el('input', { type: 'checkbox', checked: paid, 'data-k': 'bil' + b.id, 'aria-label': L(`Dah bayar: ${b.n}, ${rm(b.c)}, ${dm(b.d)}`, `Paid: ${b.n}, ${rm(b.c)}, ${dm(b.d)}`), onchange: e => tick(b, e.target.checked) })));
}

/* ---------- Halaman ---------- */
let warnOpen = false;
const PAGES = { utama: [() => L('Utama', 'Home'), viewHome], belanja: [() => L('Belanja', 'Spending'), viewSpend], bil: [() => L('Bil', 'Bills'), viewBills], tabung: [() => L('Tabung', 'Jars'), viewJars], cabaran: [() => L('Cabaran', 'Challenges'), viewDuels], data: [() => 'Data', viewData], ubah: [() => L('Ubah plan', 'Edit plan'), viewPlan] };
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
    bills.filter(b => !now || S.paid[b.id]).map(b => { const paid = S.paid[b.id]; return p(paid || d >= t ? '' : 'lepas', `${b.n} ${rm(b.c)} ${paid ? L('dah dibayar', 'paid') : d < t ? L('belum dibayar', 'not paid yet') : L('kena bayar', 'due')}`); }),
    (PLAN.masuk || []).filter(x => x.d === d).map(x => p('', L(`${x.n} ${rm(x.c)} masuk`, `${x.n} ${rm(x.c)} in`))),
    AUTO.filter(x => x.d === d && x.k === 'elaun').map(x => p('', L(`${x.n} ${rm(x.c)}`, x.src && x.src !== 'asal' ? `${x.n} ${rm(x.c)}` : `Allowance in ${rm(x.c)}`))), AUTO.filter(x => x.d === d && x.k === 'simpan').map(x => p('', x.ke ? L(`Pindah ${rm(-x.c)} daripada ${x.n} ke Kunci.`, `Move ${rm(-x.c)} of ${x.n} to Locked.`) : L(`Pindah ${rm(-x.c)} ke Kunci untuk ${x.n}.`, `Move ${rm(-x.c)} to Locked for ${x.n}.`))));
  if (now && !a) return el('div', { id: 'sheet', className: 'sheet' }, el('h2', {}, t > END ? L('Plan dah tamat', 'The plan has ended') : L('Plan belum bermula', 'The plan has not started')), p('', t > END ? L(`Tempoh plan tamat pada ${dm(END)}. Tengok pelekat kau dalam Cabaran.`, `The plan ended on ${dm(END)}. See your stickers in Challenges.`) : L(`Mula catat pada ${dayName(PLAN.first)}, ${dm(PLAN.first)}.`, `Start logging on ${dayName(PLAN.first)}, ${dm(PLAN.first)}.`)));
  if (now) return sheet(L('Boleh belanja hari ini', 'You can spend today'), bigMoney(a.can), p('', a.left < 0 ? L(`Dah terlebih ${rm(-a.left)} daripada bajet minggu ini.`, `${rm(-a.left)} over this week's budget.`)
    : a.over ? L(`Lebih ${rm(a.over)} hari ini. Baki minggu ${rm(a.left)}.`, `${rm(a.over)} over today. ${rm(a.left)} left this week.`) : L(`Tinggal ${rm(a.left)} untuk ${a.days} hari.`, `${rm(a.left)} left for ${many(a.days, 'day')}.`)),
    track((S.weeks[w.d] || 0) / w.b, L(`Minggu ini ${rm(S.weeks[w.d] || 0)} daripada ${rm(w.b)}`, `This week ${rm(S.weeks[w.d] || 0)} of ${rm(w.b)}`)), p('kecil', L(`${rm(S.weeks[w.d] || 0)} daripada ${rm(w.b)} minggu ini`, `${rm(S.weeks[w.d] || 0)} of ${rm(w.b)} this week`)), a.spent > 0 && p('kecil', L(`Belanja hari ini ${rm(a.spent)} dah ditolak`, `Today's ${rm(a.spent)} is already taken off`)));
  if (d > t) return sheet(L('Bil pada hari itu', 'Bills that day'), bills.length ? bigMoney(sum(bills)) : p('num big kata', L('Tiada', 'None')));
  const only = w && logged(w) && !weekSpends(w).length && !fullZero(w);
  return sheet(L('Dibelanja hari itu', 'Spent that day'), c || isZero(d) ? bigMoney(c) : p('num big kata', only ? L('Tak dipecahkan', 'Not itemised') : L('Belum catat', 'Not logged')),
    p('', c ? list.map(x => nota(x) || CATS[x.k]).slice(0, 3).join(', ') + (list.length > 3 ? L(` dan ${list.length - 3} lagi`, ` and ${list.length - 3} more`) : '') : isZero(d) ? L('Hari tanpa belanja.', 'A no-spend day.') : only ? L(`Minggu itu diisi jumlah sahaja: ${rm(S.weeks[w.d])}.`, `That week only has a total: ${rm(S.weeks[w.d])}.`) : ''));
}
function heroCard(t) {
  const d = dayNow(t), stage = el('div', { className: 'stage' }, daySheet(t));
  Gerak.drag(stage, n => goDay(addDays(dayNow(today()), n)));
  const step = n => () => goDay(addDays(dayNow(today()), n));
  return el('section', { className: 'hero c5' }, stage, el('div', { className: 'langkah' }, iconBtn('kiri', L('Hari sebelum', 'Previous day'), step(-1), '', { disabled: d <= PLAN.first }), iconBtn('kanan', L('Hari selepas', 'Next day'), step(1), '', { disabled: d >= END })));
}
// Empat benda yang selalu dibuat, satu tekan.
function quick(t) {
  const a = allowance(t), d = dayNow(t), now = d === t, open = d >= PLAN.first && d <= lastDay(t), zero = !!C.zero[t];
  const tile = (ic, label, fn, k, more = {}) => btn([el('span', { className: 'petak' }, icon(ic)), el('span', {}, label)], fn, 'pantas', { 'data-k': k, ...more });
  return el('div', { className: 'empat c5' }, tile('tambah', L('Catat', 'Log'), () => logSpend(now ? undefined : d), 'catat', { disabled: !open }),
    now ? tile('cek', zero ? L('Batal tanda', 'Unmark') : L('Tak belanja', 'No spend'), () => zero ? commit(() => markZero(t, false), L('Tanda dibuang.', 'Mark removed.')) : commit(() => markZero(t, true), L('Bagus. Hari ini ditanda tanpa belanja.', 'Nice. Today is marked as a no-spend day.')), 'kosong', { disabled: !a || a.spent > 0, 'aria-pressed': String(zero) })
      : tile('utama', L('Hari ini', 'Today'), () => goDay(t), 'hari-ini'),
    tile('dompet', L('Isi baki', 'Set balance'), setBalance, 'baki'),
    el('a', { href: '#cabaran', className: 'pantas', 'data-k': 'ke-cabaran' }, el('span', { className: 'petak' }, icon('cabaran')), el('span', {}, L('Cabaran', 'Challenges'))));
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
  open(el('div', { className: 'pop' }, dialogHead(L('Pilih hari', 'Pick a day')), monthTabs(m, pickDay), monthGrid(t, m, { sel: d, pick: x => { shut(); goDay(x); } }),
    el('div', { className: 'petunjuk' }, el('span', {}, el('i', { className: 'p-bil' }), L('Bil belum dibayar', 'Bill not paid')), el('span', {}, el('i', { className: 'p-lunas' }), L('Dah dibayar', 'Paid')))));
  focusKey('bulan' + m); $('dlg').querySelector('.banyak [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (old) { Gerak.segment($('dlg'), old); Gerak.slide($('dlg').querySelector('.cal'), Math.sign(m.localeCompare(was))); }
}
// Lebih setahun: tunjuk satu tahun sahaja, dengan butang ke tahun sebelum dan selepas.
function monthTabs(m, go, all = planMonths()) {
  const y = m.slice(0, 4), many = all.length > 14, list = many ? all.filter(k => k.slice(0, 4) === y) : all, one = (k, label, on) => btn(label, () => go(k), '', { 'aria-pressed': String(on), 'data-k': 'bulan' + k });
  const prev = many && all.filter(k => k.slice(0, 4) < y).pop(), next = many && all.find(k => k.slice(0, 4) > y);
  return el('div', { className: 'mod' + (list.length > 5 ? ' banyak' : ''), role: 'group', 'aria-label': L('Pilih bulan', 'Pick a month') }, prev && one(prev, prev.slice(0, 4), false), list.map(k => one(k, MONTHS[+k.slice(5) - 1] + (!many && k.slice(0, 4) !== all[0].slice(0, 4) ? ' ' + k.slice(2, 4) : ''), k === m)), next && one(next, next.slice(0, 4), false));
}
function warnCard(t) {
  if (t >= END) return null;
  const { spells, min, from } = lowSpells(t);
  if (!spells.length) return card('tip warn c12', el('span', { className: 'bulat' }, icon('daun')), p('', L(`Simpanan dijangka kekal atas ${rm(LOW)}. Paling rendah ${rm(min.v)} pada ${dm(min.d)}.`, `Savings should stay above ${rm(LOW)}. Lowest is ${rm(min.v)} on ${dm(min.d)}.`)));
  return card('coral warn c12', el('span', { className: 'bulat', style: '--w:var(--bad)' }, icon('amaran')), el('details', { open: warnOpen, ontoggle: e => { warnOpen = e.target.open; } },
    el('summary', { 'data-k': 'amaran' }, el('span', {}, el('strong', {}, L(`Simpanan akan jatuh ke ${rm(min.v)}`, `Savings will drop to ${rm(min.v)}`)), L(`Tambah ${rm(LOW - min.v)} ${spells[0].from === from ? 'sekarang' : 'sebelum ' + dm(spells[0].from)}.`, `Add ${rm(LOW - min.v)} ${spells[0].from === from ? 'now' : 'before ' + dm(spells[0].from)}.`))),
    p('', L(`Paling rendah pada ${dm(min.d)}. Tambahan itu cukup untuk kekal atas ${rm(LOW)}.`, `Lowest on ${dm(min.d)}. That top-up is enough to stay above ${rm(LOW)}.`)),
    el('ul', {}, spells.map(s => el('li', {}, (s.from === s.to ? dm(s.from) : L(`${dm(s.from)} hingga ${dm(s.to)}`, `${dm(s.from)} to ${dm(s.to)}`)) + L(`: paling rendah ${rm(s.min)}`, `: lowest ${rm(s.min)}`))))));
}
// Peringatan bil: hari ini, atau kalau tiada, esok. Hilang bila semua dah ditanda. Kad biru tak mengulang bil hari ini.
function billCard(t) {
  const due = d => BILLS.filter(b => b.d === d && !S.paid[b.id]), now = due(t), list = now.length ? now : due(addDays(t, 1)), n = list.length;
  return n > 0 && card('row bilkad', el('p', {}, el('strong', {}, (now.length ? L('Hari ini', 'Today') : L('Esok', 'Tomorrow')) + `: ${L(`${n} bil`, many(n, 'bill'))}, ${rm(sum(list))}`), el('span', { className: 'muted' }, list.map(b => b.n).join(', '))), link(L('Semak bil', 'Check bills'), 'bil', 'btn small', { 'data-k': 'ke-bil' }));
}
const accountNote = (k, t) => {
  const b = balances(t), plan = planned(t), late = overdue(t).sum;
  return k === 'simpanan' ? heldForBills(t) ? L('Belum kosong sebab ada bil belum dibayar.', 'Not empty yet because a bill is not paid.') : late ? L(`Selepas bil lewat ${rm(b.simpanan - late)}.`, `After late bills ${rm(b.simpanan - late)}.`) : L(`Plan hari ini ${rm(plan.simpanan)}.`, `Plan for today ${rm(plan.simpanan)}.`)
    : waitingSweep(t) ? L('Baki minggu ini belum masuk. Isi belanja dahulu.', "This week's leftover is not in yet. Log your spending first.") : L(`Plan hari ini ${rm(plan.kunci)}.`, `Plan for today ${rm(plan.kunci)}.`);
};
// Maksud setiap akaun, dalam satu ayat. Ikut kiraan: elaun masuk Simpanan, bil dan bajet mingguan keluar darinya, baki minggu masuk Kunci.
const MAKSUD = { '': () => L('Duit guna minggu ini.', 'Money to use this week.'), simpanan: () => L('Untuk bil dan bajet minggu depan.', 'For bills and next week\'s budget.'), kunci: () => L('Duit simpan. Jangan usik.', 'Money you keep. Leave it alone.') };
function accounts(t) {
  const b = balances(t), one = (k, n, ic) => el('a', { href: '#belanja/' + k, className: 'card akaun', 'data-k': 'akaun-' + k }, el('span', { className: 'bulat' }, icon(ic)), el('span', {}, n), el('b', {}, rm(b[k])), el('span', {}, MAKSUD[k]()));
  return el('section', { className: 'c5' }, el('div', { className: 'row' }, el('div', {}, el('h2', {}, L('Akaun', 'Accounts')), p('muted', L(`Semua ${rm(b.belanja + b.simpanan + b.kunci)}`, `Total ${rm(b.belanja + b.simpanan + b.kunci)}`))), t >= PLAN.first && t < END && btn(L('Pindah', 'Move'), () => pindahForm(), 'btn small ghost', { 'data-k': 'pindah', 'aria-label': L('Pindah duit antara akaun', 'Move money between accounts') })), el('div', { className: 'dua' }, one('simpanan', L('Simpanan', 'Savings'), 'dompet'), one('kunci', L('Kunci', 'Locked'), 'kunci')),
    p('muted nota', L(`Belanja: duit guna minggu ini, tinggal ${rm(b.belanja)}. Dah dikira dalam Semua.`, `Spending: money to use this week, ${rm(b.belanja)} left. Already counted in the total.`)));
}
const part = (cls, title, more, body) => el('section', { className: cls }, head(title, more), el('div', { className: 'card' }, body));
const spendRow = (x, when, del) => el('li', { 'data-k': 'sp' + x.id }, catIcon(x.k), el('span', { className: 'grow' }, el('span', {}, nota(x) || CATS[x.k]), (x.n || when) && el('span', { className: 'muted' }, [x.n && CATS[x.k], when].filter(Boolean).join(', '))), el('span', { className: 'amt' }, rm(x.c)), del);
function viewHome(t) {
  const late = overdue(t).list, next = late.length ? late.slice(0, 2) : BILLS.filter(b => b.d >= t && !S.paid[b.id]).slice(0, 2), last = spendsIn(PLAN.first, t).filter(x => !x.b).slice(0, 4);
  return el('div', { className: 'grid home' }, el('div', { className: 'grid c5' }, heroCard(t), quick(t)), el('div', { className: 'grid c7' }, warnCard(t), billCard(t), accounts(t)), masukCard(t), t >= PLAN.first && t <= END && card('c12 row salin', p('', L('Dapat duit, contohnya Grab?', 'Got money, like from Grab?')), btn(L('Bahagikan', 'Split it'), () => dapatDuit(), 'btn small', { 'data-k': 'dapat' })), sambungCard(t), tripDue(t), !C.ubah.tamat?.baru && wantBackup(t) && backupCard(t),
    card('c12 row salin', p('', L('Ada perubahan atau nak trip?', 'Something changed, or a trip coming?')), link(L('Ubah plan', 'Edit plan'), 'ubah', 'btn small', { 'data-k': 'ke-ubah' })),
    syncErr && card('c12 row', p('bad', syncErr), btn(L('Cuba lagi', 'Try again'), sync, 'text', { 'data-k': 'sync2' })),
    part('c5', late.length ? L(`${late.length} bil lewat`, `${many(late.length, 'late bill')}`) : L('Bil seterusnya', 'Next bills'), link(L('Semua bil', 'All bills'), 'bil'), next.length ? el('ul', { className: 'list' }, next.map(b => billRow(b, t))) : p('muted', L('Semua bil dalam plan dah dibayar.', 'All bills in the plan are paid.'))),
    part('c7', L('Belanja terkini', 'Recent spending'), link(L('Semua', 'All'), 'belanja', 'text', { 'aria-label': L('Semua belanja', 'All spending') }), last.length ? el('ul', { className: 'list' }, last.map(x => spendRow(x, dayText(x.d, t)))) : p('muted', L('Belum ada belanja dicatat. Tekan Catat untuk mula.', 'Nothing logged yet. Tap Log to start.'))));
}

const maksud = k => p('muted nota', MAKSUD[k]());
const segs = k => el('nav', { className: 'mod', 'aria-label': L('Pilih graf', 'Pick a chart') }, [['', L('Belanja', 'Spending')], ['simpanan', L('Simpanan', 'Savings')], ['kunci', L('Kunci', 'Locked')]].map(([x, n]) => link(n, 'belanja' + (x && '/' + x), '', { 'aria-current': x === k ? 'page' : null, 'data-k': 'mod' + (x || 'belanja') })));
// Enam minggu di sekeliling yang dipilih, supaya setiap bar cukup lebar untuk jari.
const around = (i, last) => { const a = Math.max(0, Math.min(i - 3, last - 5)); return PLAN.weeks.slice(a, a + 6); };
function viewBalance(t, k) {
  const W = PLAN.weeks, f = levels(t), now = currentWeek(t) || W[t > END ? W.length - 1 : 0], w = W.find(x => x.d === balWeek) || now, i = W.indexOf(w), name = k === 'kunci' ? L('Kunci', 'Locked') : L('Simpanan', 'Savings'), b = balances(t);
  // Simpanan: hari paling rendah dalam minggu itu, tanpa hari akhir plan (duit dipindah keluar), sama seperti amaran. Kunci: hari terakhir minggu itu.
  const at = x => {
    const days = daysOf(x).map(d => d < PLAN.first ? PLAN.first : d);
    const d = k === 'kunci' ? x === now && t < x.s ? days.find(z => z === t) || x.s : x.s : days.filter(z => z < END).reduce((a, z) => f(z)[k] < f(a)[k] ? z : a);
    return { d, ...f(d) };
  };
  const pick = d => { balWeek = d; render(); }, x = at(w), low = k === 'simpanan' && x[k] < LOW, kind = x.real ? L('Sebenar', 'Actual') : k === 'kunci' ? 'Plan' : L('Jangkaan', 'Forecast');
  const items = around(i, W.length - 1).map(z => { const y = at(z), lo = k === 'simpanan' && y[k] < LOW; return { k: z.d, label: dm(z.d), v: y[k], tip: rm(y[k]), cls: [!y.real && 'depan', lo && 'rendah'].filter(Boolean).join(' '), say: L(`Minggu ${weekName(z)}: ${rm(y[k])} pada ${dm(y.d)}${lo ? ', bawah had' : ''}`, `Week ${weekName(z)}: ${rm(y[k])} on ${dm(y.d)}${lo ? ', below the limit' : ''}`) }; });
  return el('div', { className: 'grid' }, segs(k), maksud(k), el('div', { className: 'grid two' },
    card('', el('div', { className: 'row' }, el('div', {}, el('h2', { className: 'label' }, L(`${name} hari ini`, `${name} today`)), money(b[k], 'total')), btn(L('Isi baki', 'Set balance'), setBalance, 'btn small ghost', { 'data-k': 'baki' })), p('muted', accountNote(k, t)),
      fold('jadual', L('Semua baki dalam jadual', 'All balances in a table'), el('div', { className: 'scroll', tabIndex: 0, role: 'region', 'aria-label': L(`Jadual baki ${name}, plan dan sebenar`, `Table of ${name} balances, planned and actual`) }, el('table', { id: 'table' })))),
    card('', el('div', { className: 'row' }, el('h2', {}, k === 'kunci' ? L('Setiap minggu', 'Every week') : L('Paling rendah setiap minggu', 'Lowest point each week')), el('div', { className: 'row rapat' }, iconBtn('kiri', L('Minggu sebelum', 'Previous week'), () => pick(W[i - 1].d), '', { disabled: !i }), iconBtn('kanan', L('Minggu selepas', 'Next week'), () => pick(W[i + 1].d), '', { disabled: i === W.length - 1 }))),
      bars(items, w.d, { limit: k === 'simpanan' ? LOW : null, pick, label: L(`Baki ${name} mengikut minggu`, `${name} balance by week`) }),
      el('div', { className: 'baki row' }, el('span', {}, `${kind}, ${dm(x.d)}`), el('span', { className: 'right' }, el('b', { className: low ? 'bad' : '' }, rm(x[k])), x.real && x[k] !== x.plan[k] && el('span', { className: 'muted' }, `Plan ${rm(x.plan[k])}`))),
      el('div', { className: 'petunjuk' }, [['real', L('Sebenar', 'Actual')], ['next', k === 'kunci' ? L('Ikut plan', 'As planned') : L('Jangkaan', 'Forecast')], k === 'simpanan' && ['had', L('Bawah had', 'Below limit')], k === 'simpanan' && ['garis', L('Had ', 'Limit ') + rm(LOW)]].filter(Boolean).map(([c, n]) => el('span', {}, el('i', { className: 'p-' + c }), n))))));
}
function viewSpend(t) {
  if (subTab()) return viewBalance(t, subTab());
  const W = PLAN.weeks, w = W.find(x => x.d === weekAt() && x.d <= t) || currentWeek(t) || W[t > END ? W.length - 1 : 0], i = W.indexOf(w), prev = W[i - 1];
  const list = weekSpends(w), spent = S.weeks[w.d] || 0, cats = byCat(list), left = w.b - spent, empty = daysOf(w).filter(isZero).length, days = [...new Set(list.map(x => x.b ? 'b' : x.d))];
  const go = d => { location.hash = 'belanja/' + d; }, last = W.filter(x => x.d <= t).length - 1;
  const m = (w.d < PLAN.first ? PLAN.first : w.s).slice(0, 7);
  const items = around(i, Math.max(last, 5)).map(x => ({ k: x.d, label: dm(x.d), v: S.weeks[x.d] || 0, tip: logged(x) ? rm(S.weeks[x.d]) : L('Belum diisi', 'Not filled in'), off: x.d > t && x !== w, cls: (S.weeks[x.d] || 0) > x.b ? 'rendah' : '', say: L(`Minggu ${weekName(x)}: ${logged(x) ? rm(S.weeks[x.d]) : 'belum diisi'}`, `Week ${weekName(x)}: ${logged(x) ? rm(S.weeks[x.d]) : 'not filled in'}`) }));
  return el('div', { className: 'grid' }, segs(''), maksud(''), el('div', { className: 'grid two' },
    el('div', { className: 'grid' },
      card('', el('div', { className: 'row' }, iconBtn('kiri', L('Minggu sebelum', 'Previous week'), () => go(prev.d), '', { disabled: !i }), el('div', { className: 'pusat' }, el('h2', {}, L(`Minggu ${i + 1} dari ${W.length}`, `Week ${i + 1} of ${W.length}`)), p('muted', weekName(w))), iconBtn('kanan', L('Minggu selepas', 'Next week'), () => go(W[i + 1].d), '', { disabled: i === W.length - 1 || W[i + 1].d > t })),
        donut(cats, spent, w.b, [money(spent, spent >= 1000000 ? 'panjang' : ''), p('muted', L(`daripada ${rm(w.b)}`, `of ${rm(w.b)}`)), left < 0 && p('bad', L(`Lebih ${rm(-left)}`, `${rm(-left)} over`))].filter(Boolean)),
        cats.length > 0 && p('muted', L('Peratus daripada jumlah belanja', 'Share of total spending')),
        cats.length > 0 && el('ul', { className: 'lagenda', 'aria-label': L('Belanja ikut jenis', 'Spending by type') }, cats.map(x => el('li', {}, el('i', { style: `background:var(--k-${x.k})` }), el('span', { className: 'grow' }, CATS[x.k]), el('span', { className: 'muted' }, Math.round(x.part * 100) + '%'), el('b', {}, rm(x.c))))),
        el('div', { className: 'wrap gap' }, w.d <= t && btn(L('Catat belanja', 'Log spending'), () => logSpend(w === currentWeek(t) ? undefined : w.s < t ? w.s : t), 'btn', { 'data-k': 'catat2' }), !list.length && w.d <= t && btn(logged(w) ? L('Ubah jumlah', 'Change total') : L('Isi jumlah sahaja', 'Enter total only'), () => setTotal(w), 'btn ghost', { 'data-k': 'jumlah' }))),
      card(left < 0 ? 'coral tip' : 'tip', el('span', { className: 'bulat', style: left < 0 ? '--w:var(--bad)' : null }, icon(left < 0 ? 'amaran' : 'daun')), el('div', {},
        el('p', {}, el('b', {}, !logged(w) ? w.s < t ? L('Minggu ini belum diisi', 'This week is not filled in') : L('Belum ada belanja', 'No spending yet') : left < 0 ? L(`Terlebih ${rm(-left)}`, `${rm(-left)} over`) : L(`${rm(left)} ${swept(w, t) ? 'dah masuk Kunci' : 'masuk Kunci kalau tak diguna'}`, `${rm(left)} ${swept(w, t) ? 'moved to Locked' : 'goes to Locked if not used'}`))),
        !logged(w) && p('muted', w.s < t ? L(`Kunci guna anggaran ${rm(w.p)}.`, `Locked uses the estimate of ${rm(w.p)}.`) : L(`Bajet minggu ini ${rm(w.b)}.`, `This week's budget is ${rm(w.b)}.`)),
        logged(w) && prev && logged(prev) && w.s < t && p('muted', spent === S.weeks[prev.d] ? L('Sama dengan minggu sebelumnya.', 'Same as the week before.') : L(`${rm(Math.abs(spent - S.weeks[prev.d]))} ${spent < S.weeks[prev.d] ? 'kurang' : 'lebih'} daripada minggu sebelumnya.`, `${rm(Math.abs(spent - S.weeks[prev.d]))} ${spent < S.weeks[prev.d] ? 'less' : 'more'} than the week before.`)),
        empty > 0 && p('muted', L(`${empty} hari tanpa belanja.`, `${many(empty, 'no-spend day')}.`)))),
      card('', el('h2', {}, L('Setiap minggu', 'Every week')), bars(items, w.d, { limit: w.b, pick: go, label: L('Belanja mengikut minggu', 'Spending by week') }), el('div', { className: 'petunjuk' }, el('span', {}, el('i', { className: 'p-garis' }), L('Bajet ', 'Budget ') + rm(w.b))))),
    el('div', { className: 'grid' },
      card('', el('h2', {}, L('Catatan', 'Entries')), !list.length ? p('muted', logged(w) ? L('Minggu ini ada jumlah sahaja, tanpa catatan satu-satu.', 'This week only has a total, with no separate entries.') : L('Belum ada catatan minggu ini.', 'No entries this week yet.')) : days.map(d => {
        const rows = list.filter(x => d === 'b' ? x.b : !x.b && x.d === d);
        return el('div', {}, el('p', { className: 'day-head' }, el('span', {}, d === 'b' ? L('Jumlah lama', 'Earlier total') : dayText(d, t)), rows.length > 1 && el('span', {}, rm(sum(rows)))), el('ul', { className: 'list' }, rows.map(x => spendRow(x, '',
          btn(icon('tutup'), () => commit(() => removeSpend(x.id), L('Catatan dipadam.', 'Entry deleted.')), 'icon buang', { 'data-del': '', 'aria-label': L(`Padam ${nota(x) || CATS[x.k]} ${rm(x.c)}`, `Delete ${nota(x) || CATS[x.k]} ${rm(x.c)}`) })))));
      })),
      card('lipat', fold('kalendar', L(`Kalendar ${BULAN[+m.slice(5) - 1]}`, `${BULAN[+m.slice(5) - 1]} calendar`), p('muted', L('Tekan satu hari untuk catat.', 'Tap a day to log.')), monthGrid(t, m, { past: true, week: w.d, pick: d => logSpend(d) }))))));
}

function viewBills(t) {
  const late = overdue(t), next = BILLS.filter(b => b.d >= t && b.d <= addDays(t, 14)), far = BILLS.filter(b => b.d > addDays(t, 14)), done = BILLS.filter(b => b.d < t && S.paid[b.id]).reverse();
  const due = l => sum(l.filter(b => !S.paid[b.id]));
  const group = (title, list, cls = '', none) => card(cls, head(title, el('b', { className: 'amt' }, due(list) ? rm(due(list)) : '')), list.length ? el('ul', { className: 'list' }, list.map(b => billRow(b, t))) : p('muted', none));
  const later = (k, title, list) => card('lipat', fold(k, [title, due(list) ? el('span', { className: 'muted' }, rm(due(list))) : ''], el('ul', { className: 'list' }, list.map(b => billRow(b, t)))));
  return el('div', { className: 'grid' }, card('row salin', p('', L('Bil bertambah atau berubah?', 'A new or changed bill?')), link(L('Ubah bil', 'Edit bills'), 'ubah', 'btn small ghost', { 'data-k': 'ke-ubah' })), el('div', { className: 'grid two' }, el('div', { className: 'grid' }, late.list.length > 0 && group(L('Bil lewat', 'Late bills'), late.list, 'coral'), group(L('14 hari akan datang', 'Next 14 days'), next, '', L('Tiada bil dalam 14 hari ini.', 'No bills in the next 14 days.'))),
    el('div', { className: 'grid' }, far.length > 0 && later('jauh', L(`Selepas itu, ${far.length} bil`, `After that, ${many(far.length, 'bill')}`), far), done.length > 0 && later('selesai', L(`Dah selesai, ${done.length} bil`, `Done, ${many(done.length, 'bill')}`), done))));
}

function viewJars(t) {
  const ids = Object.keys(C.goals).sort((a, b) => C.goals[a].at - C.goals[b].at), free = freeKunci(t), all = Object.entries(C.wants).sort((a, b) => b[1].at - a[1].at), open = all.filter(([, x]) => !x.end), gone = all.filter(([, x]) => x.end);
  return el('div', { className: 'grid' },
    el('section', { className: 'hero penuh' }, el('div', {}, el('h2', { className: 'label' }, L('Duit Kunci yang belum ditanda', 'Locked money not set aside')), money(Math.max(0, free), 'total'),
      free < 0 ? p('bad', L(`Tabung melebihi baki Kunci sebanyak ${rm(-free)}. Keluarkan sedikit dari tabung.`, `Jars hold ${rm(-free)} more than the Locked balance. Take some out of a jar.`)) : p('muted', L(`${rm(balances(t).kunci)} dalam Kunci, ${rm(reserved())} ditanda untuk tabung.`, `${rm(balances(t).kunci)} in Locked, ${rm(reserved())} set aside for jars.`)),
      btn(L('Tabung baru', 'New jar'), () => newGoal(), 'btn gap', { 'data-k': 'tabung-baru' }))),
    ids.length > 0 && el('div', { className: 'jars' }, ids.map(id => {
      const g = C.goals[id], have = saved(id), x = goalPace(id, t);
      return card('', el('div', { className: 'jar' }, jarNow(id, have / g.c), el('div', { style: 'min-width:0' }, el('h2', { style: 'overflow-wrap:anywhere' }, g.n), money(have), p('muted', L(`daripada ${rm(g.c)}`, `of ${rm(g.c)}`)), tripStatus(id, t),
        p('', !x.left ? L('Dah cukup.', 'Target reached.') : x.late ? L(`Tarikh dah lepas. Kurang ${rm(x.left)}.`, `The date has passed. ${rm(x.left)} short.`) : x.behind ? L(`Ketinggalan ${rm(x.behind)}. Perlu ${rm(x.week)} seminggu untuk kejar.`, `${rm(x.behind)} behind. You need ${rm(x.week)} a week to catch up.`) : x.plan ? (x.week ? L(`${rm(x.week)} setiap Ahad`, `${rm(x.week)} every Sunday`) + (x.spare ? L(' dan lebihan bajet', ' plus the spare budget') : '') : x.spare ? L('Lebihan bajet setiap minggu', 'The spare budget each week') : L('Tiada simpanan minggu ini', 'Nothing to save this week')) + L(', ikut plan', ', as planned') : x.week ? L(`${rm(x.week)} seminggu sampai ${dm(g.by)}`, `${rm(x.week)} a week until ${dm(g.by)}`) : L(`Kurang ${rm(x.left)}`, `${rm(x.left)} to go`)))),
        el('div', { className: 'wrap acts' }, x.left > 0 && btn(L('Masukkan', 'Add money'), () => moveGoal(id), 'btn small ghost', { 'data-k': 'masuk' + id, 'aria-label': L('Masukkan duit ke ', 'Add money to ') + g.n }), x.behind > 0 && btn(L('Kira semula', 'Work it out again'), () => replan(id), 'btn small ghost', { 'data-k': 'kejar' + id }), fold('lagi' + id, L('Lagi', 'More'), el('div', { className: 'wrap' }, have > 0 && btn(L('Keluarkan', 'Take out'), () => moveGoal(id, true), 'text', { 'data-k': 'keluar' + id, 'aria-label': L('Keluarkan duit dari ', 'Take money out of ') + g.n }), btn(L('Ubah', 'Edit'), () => activeTrip(id, today()) ? tripForm({ id, n: g.n, c: g.c, d: g.by }) : newGoal(id), 'text', { 'data-k': 'ubah' + id, 'aria-label': L('Ubah ', 'Edit ') + g.n }), btn(L('Buang', 'Remove'), () => dropGoal(id), 'text', { 'data-del': '', 'aria-label': L('Buang ', 'Remove ') + g.n })))));
    })),
    card('', head(L('Fikir dulu sebelum beli', 'Think before you buy'), btn(L('Tambah', 'Add'), newWant, 'text', { 'data-k': 'nak' })), p('muted', L('Letak barang di sini, tunggu beberapa hari, kemudian putuskan.', 'Put an item here, wait a few days, then decide.')),
      notSpent() > 0 && p('', el('b', {}, rm(notSpent())), L(' tak jadi dibelanja setakat ini.', ' not spent so far.')),
      open.length > 0 && el('ul', { className: 'list' }, open.map(([id, x]) => {
        const f = impact(x.c, t), n = diff(t, x.until);
        return el('li', { style: 'flex-wrap:wrap' }, el('span', { className: 'grow', style: 'flex-basis:220px' }, el('span', {}, el('b', {}, x.n), ', ', rm(x.c)), el('span', { className: 'muted' }, L(`Sama dengan ${f.days} hari bajet belanja.`, `Equal to ${many(f.days, 'day')} of spending budget.`)),
          f.low != null && el('span', { className: f.low < LOW ? 'bad' : 'muted' }, L(`Kalau guna Simpanan, paling rendah jadi ${rm(f.low)} pada ${dm(f.lowDay)}.`, `If you use Savings, its lowest becomes ${rm(f.low)} on ${dm(f.lowDay)}.`)), el('span', { className: 'muted' }, n > 0 ? L(`Tunggu ${n} hari lagi, sampai ${dm(x.until)}.`, `Wait ${many(n, 'more day')}, until ${dm(x.until)}.`) : L('Masa menunggu dah habis. Masih nak?', 'The wait is over. Still want it?'))),
          el('span', { className: 'wrap' }, btn(L('Tak jadi', 'Skip it'), () => endWant(id, 'batal'), 'btn small ghost', { 'aria-label': L('Tak jadi beli ', 'Skip buying ') + x.n }), n <= 0 && btn(L('Beli', 'Buy'), () => endWant(id, 'beli'), 'btn small ghost', { 'aria-label': L('Beli ', 'Buy ') + x.n }), btn(L('Buang', 'Remove'), () => commit(() => { delete C.wants[id]; }, L('Dibuang dari senarai.', 'Removed from the list.')), 'text', { 'data-del': '', 'aria-label': L('Buang ', 'Remove ') + x.n })));
      })),
      gone.length > 0 && fold('putus', L('Yang dah diputuskan', 'Already decided'), el('ul', { className: 'list' }, gone.map(([id, x]) => el('li', {}, el('span', { className: 'grow' }, el('span', {}, x.n), el('span', { className: 'muted' }, x.end === 'batal' ? L('Tak jadi beli', 'Not bought') : L('Dah beli', 'Bought'))), el('span', { className: 'amt' }, rm(x.c)), btn(L('Buang', 'Remove'), () => commit(() => { delete C.wants[id]; }, L('Dibuang dari senarai.', 'Removed from the list.')), 'text', { 'data-del': '', 'aria-label': L('Buang ', 'Remove ') + x.n })))))));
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

// Cabaran "Catat setiap hari": hari lepas yang belum dicatat masih boleh diisi, jadi tunjuk harinya, bukan kata kalah.
const missedDays = (w, t) => daysOf(w).filter(d => d < t && !C.zero[d] && !daySpends(d).length);
const missedCard = days => [p('', L('Masih boleh disambung. Catat belanja pada hari yang tertinggal:', 'You can still catch up. Log spending for the days you missed:')),
  el('ul', { className: 'list' }, days.map(d => el('li', {}, el('span', { className: 'grow' }, `${dayName(d)}, ${dm(d)}`), btn(L('Catat', 'Log'), () => logSpend(d), 'btn small ghost', { 'data-k': 'isi' + d, 'aria-label': L(`Catat belanja ${dayName(d)}, ${dm(d)}`, `Log spending for ${dayName(d)}, ${dm(d)}`) })))),
  p('muted', L('Hari tanpa belanja hanya boleh ditanda pada hari itu sendiri.', 'A no-spend day can only be marked on the day itself.'))];
function viewDuels(t) {
  const w = currentWeek(t), d = w && t >= PLAN.first && C.duels[w.d], r = d && duel(w, d, t), missed = d === 'catat' ? missedDays(w, t) : [], all = pelekat(t), old = PLAN.weeks.filter(x => x.s < t && C.duels[x.d]).reverse(), ws = weekStreak(t), ls = logStreak(t);
  const won = all.filter(b => b.done), left = all.filter(b => !b.done), stick = l => el('ul', { className: 'stickers' }, l.map(b => el('li', { className: b.done ? '' : 'locked' }, sticker(b.id), el('h3', {}, b.n), !b.done && p('muted', b.how))));
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' },
    w && t >= PLAN.first ? card('', el('h2', {}, d ? DUELS[d].n : L('Pilih cabaran minggu ini', "Pick this week's challenge")), p('muted', d ? DUELS[d].how : L(`Untuk ${weekName(w)}. Satu sahaja.`, `For ${weekName(w)}. Only one.`)),
      d ? [track(r.now / r.goal, ''), p('', { menang: L('Menang! ', 'You won! '), kalah: L('Tak dapat minggu ini. Cuba lagi hari Ahad. ', 'Not this week. Try again on Sunday. '), jalan: '' }[missed.length ? 'jalan' : r.state], r.money ? L(`${rm(r.now)} daripada ${rm(r.goal)}`, `${rm(r.now)} of ${rm(r.goal)}`) : L(`${r.now} daripada ${r.goal}`, `${r.now} of ${r.goal}`)), missed.length > 0 && missedCard(missed), btn(L('Tukar cabaran', 'Change challenge'), () => commit(() => { delete C.duels[w.d]; }, L('Cabaran dibuang.', 'Challenge removed.')), 'text', { 'data-k': 'tukar' })]
        : el('div', { className: 'duels' }, Object.entries(DUELS).filter(([k]) => k !== 'enam' || w.b > 6000).map(([k, x]) => btn([el('b', {}, x.n), p('muted', x.how)], () => commit(() => { C.duels[w.d] = k; }, L('Cabaran bermula.', 'Challenge started.')), '', { 'data-k': 'duel' + k })))) : card('', el('h2', {}, L('Tiada cabaran sekarang', 'No challenge right now')), p('muted', t > END ? L('Plan dah tamat.', 'The plan has ended.') : L(`Cabaran pertama bermula ${dm(PLAN.first)}.`, `The first challenge starts on ${dm(PLAN.first)}.`))),
    card('stats', el('div', {}, el('p', { className: 'num' }, String(ws)), p('muted', L('minggu berturut bawah bajet', 'weeks in a row under budget'))), el('div', {}, el('p', { className: 'num' }, String(ls)), p('muted', L('hari berturut mencatat', 'days in a row logged')))),
    old.length > 0 && card('lipat', fold('lepas', L('Cabaran lepas', 'Past challenges'), el('ul', { className: 'list' }, old.map(x => el('li', {}, el('span', { className: 'grow' }, el('span', {}, DUELS[C.duels[x.d]].n), el('span', { className: 'muted' }, weekName(x))), el('b', {}, duel(x, C.duels[x.d], t).state === 'menang' ? L('Menang', 'Won') : L('Tak dapat', 'Missed')))))))),
    card('', head(L('Pelekat', 'Stickers'), el('span', { className: 'muted' }, L(`${all.filter(b => b.done).length} daripada ${all.length}`, `${all.filter(b => b.done).length} of ${all.length}`))), won.length ? stick(won) : p('muted', L('Belum ada pelekat.', 'No stickers yet.')), left.length > 0 && fold('pelekat', L(`Belum dapat, ${left.length} lagi`, `${left.length} more to earn`), stick(left))));
}

/* ---------- Data ---------- */
// Tarikh salinan dikongsi melalui sync, supaya satu salinan sebulan cukup untuk semua peranti.
const lastBackup = () => { let d = null; try { d = localStorage.getItem(BACKUP_KEY); } catch { /* tiada storan */ } return [d, C.ubah.salin?.d].filter(isDate).sort().pop() || null; };
const wantBackup = t => needBackup(lastBackup(), t, syncOn() && auth ? 30 : 14) && !(C.ubah.salin?.n > t);
const markBackup = v => { C.ubah.salin = { ...C.ubah.salin, t: 'salin', ...v, at: Date.now() }; save(); };
const backupCard = t => card('c12', el('h2', {}, L('Simpan satu salinan data', 'Keep a copy of your data')),
  p('', (lastBackup() ? L(`Salinan terakhir ${tahun(lastBackup())}. `, `Last copy ${tahun(lastBackup())}. `) : '') + L('Kalau data terpadam atau telefon hilang, salinan ini boleh pulihkan semuanya.', 'If data is deleted or your phone is lost, this copy can restore everything.')),
  el('div', { className: 'wrap acts' }, btn(L('Muat turun', 'Download'), download, 'btn small', { 'aria-label': L('Muat turun salinan data', 'Download a data backup'), 'data-k': 'salin' }), btn(L('Minggu depan', 'Next week'), () => { markBackup({ n: addDays(t, 7) }); toast(L('Aku ingatkan minggu depan.', 'I will remind you next week.')); }, 'btn small ghost', { 'data-k': 'salin-nanti' })));
function download() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'plan-simpanan-salinan-v2', asal: S, ciri: C, plan: ASAL }, null, 1)], { type: 'application/json' }));
  el('a', { href: url, download: `simpanan-${today()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  try { localStorage.setItem(BACKUP_KEY, today()); } catch { /* peringatan kekal */ }
  markBackup({ d: today() }); toast(L('Salinan dimuat turun. Letak satu di Google Drive atau pendrive.', 'Copy downloaded. Put one in Google Drive or on a USB drive.'));
}
// Peranti kosong (tiada plan): salinan membawa plan sekali, jadi semuanya boleh dipulihkan tanpa akaun.
const planOk = x => !!x && !x.none && isDate(x.first) && isDate(x.end) && isDate(x.start?.d) && Number.isInteger(x.start.simpanan) && Number.isInteger(x.start.kunci) && Array.isArray(x.weeks) && x.weeks.length > 0 && x.weeks.every(w => isDate(w?.d) && isDate(w.s) && isSen(w.b) && isSen(w.p)) && Array.isArray(x.tx) && x.tx.every(v => isDate(v?.d) && isText(v.n, 80) && isText(v.k, 20) && Number.isInteger(v.c));
function restoreAll(raw) {
  if (raw?.app !== 'plan-simpanan-salinan-v2' || raw.asal?.app !== KEY || raw.ciri?.app !== CKEY || !planOk(raw.plan)) return false;
  localStorage.setItem(PLAN_KEY, JSON.stringify(raw.plan)); localStorage.setItem(KEY, JSON.stringify(raw.asal)); localStorage.setItem(CKEY, JSON.stringify(raw.ciri));
  location.reload(); return true;
}
const filePick = () => el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); } });
/* ---------- Plan bersambung sendiri ---------- */
// Peranti yang dah log masuk tunggu sync dahulu, supaya ubahan dari peranti lain tak ditindih. Tanpa internet, tunggu sampai tinggal 14 hari.
function autoSambung(synced) {
  if (syncOn() && auth && !synced && diff(today(), END) >= 14) return;
  if ($('dlg').open) return;   // jangan ubah plan di bawah borang yang sedang diisi
  const u = sambung(C.ubah, today()); if (!u) return;
  C.ubah = u; save();
}
function sambungCard(t) {
  const x = C.ubah.tamat; if (!x?.baru) return null;
  return card('c12', el('h2', {}, L('Plan dah disambung', 'Your plan was extended')), p('', L(`Selepas ${tahun(x.baru)}, elaun dan bil bulanan dianggap sama.`, `After ${tahun(x.baru)}, monthly income and bills are assumed the same.`) + (x.habis?.length ? L(` ${x.habis.join(', ')} dianggap habis.`, ` ${x.habis.join(', ')} is assumed finished.`) : '') + (x.baru < t ? L(' Isi baki sebenar supaya kiraan betul.', ' Set your real balances so the numbers are right.') : '')),
    el('div', { className: 'wrap acts' }, btn(L('Betul', 'Correct'), () => { const { baru, habis, ...v } = C.ubah.tamat; C.ubah.tamat = { ...v, at: Date.now() }; save(); }, 'btn small', { 'data-k': 'sambung-ok' }), link(L('Ada yang berubah', 'Something changed'), 'ubah', 'btn small ghost', { 'data-k': 'sambung-ubah' })));
}
// Fail lama (data asal sahaja) dan fail baru diterima. Satu bahagian rosak, seluruh fail ditolak.
function readBackup(raw) {
  const ubah = cleanC(raw?.ciri)?.ubah;
  if (raw?.app === KEY) { const s = checkBackup(raw, today()); return s && { s, c: null }; }
  if (raw?.app !== 'plan-simpanan-salinan-v2') return null;
  const s = cuba(ubah, () => checkBackup(raw.asal, today())), c = cleanC(raw.ciri);
  return s && c && PARTS.every(k => Object.keys(c[k]).length === Object.keys(raw.ciri[k] || {}).length) ? { s, c } : null;
}
async function importFile(f) {
  let next = null, raw = null;
  try { raw = JSON.parse(await f.text()); if (PLAN.none) { if (restoreAll(raw)) return; } else next = readBackup(raw); } catch { /* bukan JSON */ }
  if (!next) return toast(L('Fail ini rosak atau bukan salinan plan simpanan. Data tak berubah.', 'This file is damaged or is not a savings plan backup. Your data has not changed.'));
  const total = s => { const mine = S; S = s; const b = cuba(s === next.s && next.c ? next.c.ubah : C.ubah, () => balances(today())); S = mine; return rm(b.belanja + b.simpanan + b.kunci); };
  open(el('div', { className: 'pop' }, dialogHead(L('Ganti data sekarang?', 'Replace current data?')), el('table', {}, el('thead', {}, el('tr', {}, ['', L('Sekarang', 'Current'), L('Salinan', 'Backup')].map(x => el('th', { scope: 'col' }, x)))), el('tbody', {},
    [[L('Jumlah hari ini', 'Total today'), total(S), total(next.s)], [L('Minggu diisi', 'Weeks filled in'), Object.keys(S.weeks).length, Object.keys(next.s.weeks).length], [L('Bil dibayar', 'Bills paid'), Object.keys(S.paid).length, Object.keys(next.s.paid).length], [L('Catatan belanja', 'Spending entries'), Object.keys(C.spends).length, next.c ? Object.keys(next.c.spends).length : L('Kekal', 'Kept')], [L('Tabung', 'Jars'), Object.keys(C.goals).length, next.c ? Object.keys(next.c.goals).length : L('Kekal', 'Kept')]].map(r => el('tr', {}, r.map(x => el('td', {}, String(x))))))),
    btn(L('Ganti dengan salinan', 'Replace with backup'), () => { shut(); commit(() => { S = next.s; if (next.c) C = next.c; }, L('Data dari salinan dah dibuka.', 'Data from the backup is open.')); }), btn(L('Kekalkan data sekarang', 'Keep current data'), shut, 'btn ghost')));
}
// Pilihan bahasa disimpan pada peranti ini sahaja.
function pickLang(k) {
  try { localStorage.setItem(LKEY, k); } catch { /* kekal sampai halaman ditutup */ }
  $('toast').hidden = true; setLang(k); syncErr = ''; render();
}
const langTabs = () => el('div', { className: 'mod', role: 'group', 'aria-label': 'Bahasa / Language' }, [['ms', 'Bahasa Melayu'], ['en', 'English']].map(([k, n]) => btn(n, () => pickLang(k), '', { lang: k, 'aria-pressed': String((k === 'en') === EN), 'data-k': 'bahasa-' + k })));
// Bunyi intro: pilihan peranti ini sahaja. Kunci yang sama dibaca oleh intro.js.
const bunyiTutup = () => { try { return localStorage.getItem('plan-simpanan-bunyi') === 'tutup'; } catch { return false; } };
const bunyiTabs = () => el('div', { className: 'mod', role: 'group', 'aria-label': L('Bunyi intro', 'Intro sound') }, [['hidup', L('Hidup', 'On')], ['tutup', L('Tutup', 'Off')]].map(([k, n]) => btn(n, () => { try { localStorage.setItem('plan-simpanan-bunyi', k); } catch { /* tiada storan */ } render(); }, '', { 'aria-pressed': String((k === 'tutup') === bunyiTutup()), 'data-k': 'bunyi-' + k })));
function viewData(t) {
  const file = filePick();
  const recs = [...S.recs].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at);
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' },
    card('', el('h2', {}, L('Bahasa', 'Language')), langTabs()), card('', el('h2', {}, L('Bunyi intro', 'Intro sound')), bunyiTabs()),
    card('', el('h2', {}, L('Telefon dan laptop', 'Phone and laptop')), syncOn() ? auth ? [p('', L(`Log masuk sebagai ${auth.email}.`, `Logged in as ${auth.email}.`)), p(syncErr ? 'bad' : 'muted', syncSay()), el('div', { className: 'wrap', style: 'margin-top:12px' }, btn(L('Sync sekarang', 'Sync now'), sync, 'btn small', { 'data-k': 'sync' }), btn(L('Log keluar', 'Log out'), async () => { await signOut(); render(); toast(L('Dah log keluar. Data kekal di peranti ini.', 'Logged out. Your data stays on this device.')); }, 'text'))]
      : [sentTo ? p('', L(`Email pengesahan dah dihantar ke ${sentTo}. Tekan pautan dalam email itu, kemudian log masuk di sini.`, `A confirmation email was sent to ${sentTo}. Tap the link in it, then log in here.`)) : p('muted', L('Kali pertama, buat akaun dulu. Lepas itu log masuk di setiap peranti.', 'First time, create an account. After that, log in on each device.')), el('div', { className: 'wrap', style: 'margin-top:12px' }, !sentTo && btn(L('Buat akaun', 'Create account'), () => login(true), 'btn', { 'data-k': 'daftar' }), btn(L('Log masuk', 'Log in'), () => login(), sentTo ? 'btn' : 'btn ghost', { 'data-k': 'masuk' }))] : p('muted', L('Sync belum disambung. Sekarang data disimpan dalam pelayar ini sahaja.', 'Sync is not connected. For now your data is saved in this browser only.'))),
    card('', el('h2', {}, L('Salinan data', 'Data backup')), p('muted', lastBackup() ? L(`Salinan terakhir: ${dm(lastBackup())} ${lastBackup().slice(0, 4)}.`, `Last backup: ${dm(lastBackup())} ${lastBackup().slice(0, 4)}.`) : L('Belum ada salinan dimuat turun dari pelayar ini.', 'No backup downloaded from this browser yet.')), el('div', { className: 'wrap', style: 'margin-top:12px' }, btn(L('Muat turun salinan', 'Download backup'), download, 'btn small', { 'data-k': 'muat' }), btn(L('Buka salinan', 'Open backup'), () => file.click(), 'btn small ghost', { 'data-k': 'buka' }), file))),
    card('', head(L('Baki sebenar', 'Real balances'), btn(L('Isi baki', 'Set balance'), setBalance, 'btn small', { 'data-k': 'baki2' })), p('muted', L('Baki dari app bank yang kau pernah isi. Yang terbaru dipakai dalam kiraan.', 'Balances you entered from your bank app. The latest one is used in the calculations.')), recs.length ? el('ul', { className: 'list' }, recs.map(r => el('li', {}, el('span', { className: 'grow' }, el('span', {}, [r.simpanan != null && L(`Simpanan ${rm(r.simpanan)}`, `Savings ${rm(r.simpanan)}`), r.kunci != null && L(`Kunci ${rm(r.kunci)}`, `Locked ${rm(r.kunci)}`)].filter(Boolean).join(', ')), el('span', { className: 'muted' }, dm(r.date))),
      btn(L('Padam', 'Delete'), () => commit(() => { S.recs = S.recs.filter(x => x.at !== r.at || x.date !== r.date); }, L('Rekod baki dipadam.', 'Balance record deleted.')), 'text', { 'data-del': '', 'aria-label': L(`Padam baki ${dm(r.date)}`, `Delete balance ${dm(r.date)}`) })))) : null),
    noticeCard(), p('muted credit', L('Gambar: micheile henderson, Mockuuups dan Joshua Kettle, dari Unsplash. Fon: Outfit.', 'Photos: micheile henderson, Mockuuups and Joshua Kettle, from Unsplash. Font: Outfit.')));
}

/* ---------- Sync ---------- */
let syncErr = '', syncAt = 0, busy = false;
const syncSay = () => busy ? L('Sedang sync…', 'Syncing…') : syncErr || (syncAt ? L('Semua dah sync.', 'Everything is synced.') : L('Belum sync lagi.', 'Not synced yet.'));
async function sync() {
  if (!syncOn() || !auth || busy) return;
  busy = true;
  for (const b of document.querySelectorAll('[data-k^=sync]')) { b.ariaBusy = 'true'; b.textContent = L('Sedang sync…', 'Syncing…'); }
  try {
    const r = await syncOnce();
    syncErr = ''; syncAt = Date.now();
    if (r.plan) return location.reload();
    if (r.changed) { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(CKEY, JSON.stringify(C)); }
    autoSambung(true);
  } catch (e) { syncErr = !auth ? L('Sesi dah tamat. Log masuk semula.', 'Your session has ended. Log in again.') : navigator.onLine && e.status ? L(`Sync gagal. ${e.status >= 500 ? 'Pelayan ada masalah.' : e.message}`, `Sync failed. ${e.status >= 500 ? 'The server has a problem.' : mesej(e.message)}`) : L('Tak dapat sambung. Data disimpan di peranti ini dan akan sync nanti.', 'Could not connect. Your data is saved on this device and will sync later.'); }
  finally { busy = false; if (!$('dlg').open) render(); }
}
let sentTo = '';   // email yang menunggu pengesahan
function login(create = false) {
  const fields = [{ id: 'email', label: 'Email', type: 'email', auto: 'username' }, { id: 'pass', label: L('Kata laluan', 'Password'), type: 'password', auto: 'current-password' }];
  const form = make => ask({ title: make ? L('Buat akaun', 'Create account') : L('Log masuk', 'Log in'), ok: make ? L('Buat akaun', 'Create account') : L('Log masuk', 'Log in'), fields, go: async v => {
    if (make && v.pass.length < 10) return { pass: L('Guna sekurang-kurangnya 10 aksara.', 'Use at least 10 characters.') };
    try {
      if (!await (make ? signUp : signIn)(v.email, v.pass)) { sentTo = v.email; shut(); render(); return void toast(L('Semak email kau untuk sahkan akaun.', 'Check your email to confirm the account.')); }
      sentTo = ''; shut(); render(); sync();
    } catch (e) { return { pass: !e.status ? navigator.onLine && !(e instanceof TypeError) ? mesej(e.message) : L('Tak dapat sambung. Semak internet dan cuba lagi.', 'Could not connect. Check your internet and try again.') : e.code === 'email_not_confirmed' ? L('Buka email kau dan tekan pautan pengesahan dulu.', 'Open your email and tap the confirmation link first.') : e.code === 'email_address_not_authorized' ? L('Guna email yang sama dengan akaun Supabase kau.', 'Use the same email as your Supabase account.') : e.code === 'signup_disabled' ? L('Pendaftaran dah ditutup.', 'Sign-ups are closed.') : e.code === 'weak_password' ? L('Kata laluan terlalu mudah. Guna yang lebih panjang.', 'That password is too easy. Use a longer one.'): e.status === 400 && !make ? L('Email atau kata laluan tak betul.', 'Wrong email or password.') : e.status === 429 ? L('Terlalu banyak cubaan. Tunggu beberapa minit.', 'Too many attempts. Wait a few minutes.') : e.status >= 500 ? L('Pelayan ada masalah. Cuba lagi sekejap lagi.', 'The server has a problem. Try again in a moment.') : mesej(e.message) }; }
  }, after: btn(make ? L('Dah ada akaun', 'I have an account') : L('Buat akaun baru', 'Create a new account'), () => form(!make), 'text') });
  form(create);
}

/* ---------- Paparan ---------- */
let shownPage, shownTab;
// Sub-tab dalam Belanja: 'simpanan', 'kunci', atau kosong untuk belanja (termasuk bila satu minggu dipilih).
const subTab = () => ['simpanan', 'kunci'].includes(weekAt()) ? weekAt() : '';
const focusKey = k => { const n = k && [...document.querySelectorAll('[data-k]')].find(x => x.dataset.k === k); if (n) n.focus({ preventScroll: true }); return !!n && document.activeElement === n; };
function render() {
  const t = today(), k = page(), was = document.activeElement, key = was?.dataset?.k, inside = $('main').contains(was), dels = () => [...$('main').querySelectorAll('[data-del]')], at = dels().indexOf(was);
  if (PLAN.none) {
    const pick = filePick();
    $('nav').hidden = $('top').hidden = true;
    document.title = L('Plan simpanan', 'Savings plan');
    $('main').replaceChildren(el('section', { className: 'login' }, el('h1', {}, L('Simpan sikit-sikit,', 'Save bit by bit,'), el('span', {}, L('lama-lama penuh.', 'watch it fill up.'))), p('', syncOn() ? auth ? syncSay() : L('Log masuk untuk buka plan kau.', 'Log in to open your plan.') : L('Tiada plan di peranti ini.', 'There is no plan on this device.')), syncOn() && !auth && btn(L('Log masuk', 'Log in'), () => login(), 'btn', { 'data-k': 'masuk' }), pick, btn(L('Buka salinan data', 'Open a data backup'), () => pick.click(), 'text', { 'data-k': 'buka-salinan' }), langTabs(), photo('tabung', 'penuh', 1400, 800)));
    return void focusKey(key);
  }
  const item = (x, n, cls) => el('a', { href: '#' + x, className: cls, 'aria-current': x === k ? 'page' : null, 'data-k': 'nav-' + x }, icon(x), el('span', {}, n));
  $('nav').replaceChildren(item('utama', L('Utama', 'Home')), item('belanja', L('Belanja', 'Spending')), btn([icon('tambah'), el('span', {}, L('Catat belanja', 'Log spending'))], () => logSpend(), 'tambah', { 'data-k': 'catat-nav' }), item('bil', L('Bil', 'Bills')), item('tabung', L('Tabung', 'Jars')), item('cabaran', L('Cabaran', 'Challenges'), 'lebar'), item('ubah', L('Ubah plan', 'Edit plan'), 'lebar'), item('data', 'Data', 'lebar'));
  const h = new Date().getHours(), d = dayNow(t), sub = ['cabaran', 'data', 'ubah'].includes(k);
  $('top').replaceChildren(...[sub && el('a', { href: '#utama', className: 'icon bulatan', 'aria-label': L('Balik ke Utama', 'Back to Home'), 'data-k': 'balik' }, icon('kiri')),
    el('div', { className: 'grow' }, el('h1', { id: 'title', tabIndex: -1 }, k === 'utama' ? L('Selamat ' + (h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam'), 'Good ' + (h < 12 ? 'morning' : h < 19 ? 'afternoon' : 'evening')) : PAGES[k][0]()), k === 'utama' && p('muted', `${dayName(d)}, ${+d.slice(8)} ${BULAN[+d.slice(5, 7) - 1]}`)),
    k === 'utama' && iconBtn('kalendar', L('Pilih hari dalam kalendar', 'Pick a day in the calendar'), () => pickDay(), 'bulatan'),
    k !== 'data' && el('a', { href: '#data', className: 'icon bulatan', 'aria-label': L('Data dan akaun', 'Data and account'), 'data-k': 'data' }, icon('data'))].filter(Boolean));
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = getComputedStyle($('top')).backgroundColor;
  document.title = k === 'utama' ? L('Plan simpanan', 'Savings plan') : L(`${PAGES[k][0]()}, Plan simpanan`, `${PAGES[k][0]()}, Savings plan`);
  const folds = [...$('main').querySelectorAll('details.fold[open]')].map(d => d.dataset.f);
  const old = Gerak.before();
  $('main').replaceChildren(PAGES[k][1](t));
  if (shownPage === k) [...$('main').querySelectorAll('details.fold')].forEach(d => { d.open = folds.includes(d.dataset.f); });
  shownPage = k; shownTab = subTab();
  if ($('table')) renderTable(t, subTab());
  if (just) { [...$('main').querySelectorAll('[data-k]')].find(x => x.dataset.k === just)?.closest('td, li')?.classList.add('just'); just = null; }
  Gerak.after(old);
  if (key || inside) focusKey(key) || (at >= 0 && (dels()[at] || dels()[at - 1])?.focus({ preventScroll: true })) || document.activeElement !== document.body || $('title').focus({ preventScroll: true });
}
addEventListener('hashchange', () => {
  const same = shownPage === page(), sameTab = shownTab === subTab();
  if ($('dlg').open) shut();
  render();
  if (!same) { scrollTo(0, 0); $('title')?.focus({ preventScroll: true }); }
  else if (!sameTab) scrollTo(0, 0);   // fokus kekal pada tab yang ditekan
  fromLink();
});
addEventListener('storage', e => { if (e.key === KEY || e.key === CKEY) { C = cleanC(readJSON(CKEY)) || emptyC(); pasang(C.ubah); S = load(); if (!$('dlg').open) render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { autoSambung(); if (!$('dlg').open) render(); sync(); } });
addEventListener('online', sync);
try { localStorage.setItem(KEY + '-uji', '1'); localStorage.removeItem(KEY + '-uji'); } catch { $('nostore').hidden = false; }
autoSambung(); render(); fromLink(); sync();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});   // di laptop (localhost) sengaja tak dipasang
