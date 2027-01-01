'use strict';
// Skrin Ubah plan dan Rancang trip. Kiraannya dalam trip.js, bentuk datanya dalam kira.js.
const tahun = d => dm(d) + (d.slice(0, 4) !== today().slice(0, 4) ? ' ' + d.slice(0, 4) : '');
const berapa = c => (c / 100).toFixed(2);
const lowText = m => L(`${rm(m.v)} pada ${tahun(m.d)}`, `${rm(m.v)} on ${tahun(m.d)}`);
// Tunjuk kesan pada Simpanan dahulu. Plan hanya berubah bila Simpan ditekan.
function confirmPlan(title, what, make, msg) {
  const t = today(), u = salin(C.ubah), a = outlook(C.ubah, t);
  make(u);
  const b = outlook(u, t), bad = b.min && b.min.v < b.low;
  open(el('div', { className: 'pop' }, dialogHead(title), el('div', {}, what.map(x => p('', x))),
    b.min && a.min && el('div', { className: 'kesan' }, el('h3', {}, L('Simpanan paling rendah', 'Lowest Savings')),
      el('dl', {}, el('dt', {}, L('Sekarang', 'Now')), el('dd', {}, lowText(a.min)), el('dt', {}, L('Selepas ubah', 'After the change')), el('dd', { className: bad ? 'bad' : '' }, el('b', {}, lowText(b.min)))),
      p(bad ? 'bad' : 'muted', bad ? L(`Kurang ${rm(b.low - b.min.v)} daripada had ${rm(b.low)}.`, `${rm(b.low - b.min.v)} below your ${rm(b.low)} limit.`) : L(`Kekal atas had ${rm(b.low)}.`, `Stays above your ${rm(b.low)} limit.`))),
    btn(L('Simpan', 'Save'), () => { shut(); commit(() => { C.ubah = u; }, msg); }, 'btn', { 'data-k': 'sah' }), btn(L('Batal', 'Cancel'), shut, 'btn ghost')));
}

/* ---------- Borang ---------- */
function budgetForm() {
  const t = today(), from = nextSunday(t), opts = PLAN.weeks.filter(w => w.d >= from).slice(0, 5);
  if (!opts.length) return toast(L('Tiada minggu lagi dalam plan. Sambung plan dahulu.', 'No weeks left in the plan. Extend it first.'));
  ask({ title: L('Ubah bajet seminggu', 'Change weekly budget'), ok: L('Tengok kesan', 'See the effect'), note: L('Minggu ini dan minggu lepas tak berubah.', 'This week and past weeks do not change.'), fields: [
    { id: 'c', label: L('Bajet baru seminggu', 'New weekly budget'), type: 'rm', huge: true, value: berapa(budgetAt(from)) },
    { id: 'd', label: L('Mula minggu', 'Starting week'), type: 'chips', value: from, options: opts.map(w => [w.d, tahun(w.d)]) }],
    go: v => confirmPlan(L('Ubah bajet seminggu', 'Change weekly budget'), [L(`${rm(v.c)} seminggu mulai ${tahun(v.d)}.`, `${rm(v.c)} a week from ${tahun(v.d)}.`)], u => setBudget(u, v.d, v.c), L('Bajet diubah.', 'Budget changed.')) });
}
// Tempat duit masuk pergi.
const KE = () => [['simpanan', L('Simpanan', 'Savings')], ['kunci', L('Kunci', 'Locked')], ['separuh', L('Separuh-separuh', 'Half and half')]];
const YANG = () => [['ini', L('Yang ini sahaja', 'This one only')], ['semua', L('Ini dan seterusnya', 'This and later ones')]];
const keAyat = (ke, c) => { const k = keKunci(ke, c); return !k ? L(`Semua ${rm(c)} masuk Simpanan.`, `All ${rm(c)} goes to Savings.`) : k === c ? L(`Semua ${rm(c)} masuk Kunci.`, `All ${rm(c)} goes to Locked.`) : L(`${rm(c - k)} masuk Simpanan, ${rm(k)} masuk Kunci.`, `${rm(c - k)} goes to Savings, ${rm(k)} to Locked.`); };
// Elaun atau gaji dalam plan yang dah masuk: pilih tempatnya, tengok kesan, kemudian simpan.
function keForm(x) {
  const t = today(), lagi = semua(C.ubah).some(y => y.sr === x.sr && y.od > x.od);
  ask({ title: `${x.n} ${rm(x.c)}`, ok: L('Tengok kesan', 'See the effect'), fields: [
    { id: 'ke', label: L('Nak letak mana', 'Where to put it'), type: 'chips', value: 'simpanan', options: KE() },
    lagi && { id: 'a', label: L('Untuk yang mana', 'For which ones'), type: 'chips', value: 'ini', options: YANG() }].filter(Boolean),
  go: v => confirmPlan(`${x.n} ${rm(x.c)}`, [keAyat(v.ke, x.c), v.a === 'semua' && L('Bulan seterusnya pun sama.', 'Later months do the same.'), L('Pindahkan di bank ikut jumlah ini.', 'Move the money in your bank to match.')].filter(Boolean),
    u => editTx(u, x, { n: x.n, c: x.c, d: x.d, ke: v.ke }, v.a === 'semua', t), L('Pilihan disimpan.', 'Choice saved.')) });
}
const masukCard = t => baruMasuk(t).map(x => card('c12 row salin', p('', L(`${x.n}, ${rm(x.c)}. Nak letak mana?`, `${x.n}, ${rm(x.c)}. Where should it go?`)), btn(L('Pilih', 'Choose'), () => keForm(x), 'btn small', { 'data-k': 'ke-' + x.id })));
function txForm(k, x) {
  const t = today(), bil = k === 'bil', min = x && x.d < t ? x.d : bil ? t : addDays(t, 1), lagi = x && semua(C.ubah).some(y => y.sr === x.sr && y.od > x.od);
  const title = x ? L('Ubah ', 'Edit ') + x.n : bil ? L('Tambah bil', 'Add a bill') : L('Tambah duit masuk', 'Add income');
  const fields = [
    { id: 'n', label: bil ? L('Nama bil', 'Bill name') : L('Duit dari mana', 'Where the money comes from'), type: 'text', max: 60, value: x?.n },
    { id: 'c', label: L('Jumlah', 'Amount'), type: 'rm', value: x && berapa(Math.abs(x.c)) },
    { id: 'd', label: bil ? L('Tarikh bayar', 'Due date') : L('Tarikh masuk', 'Date it arrives'), type: 'date', value: x?.d, min, maxDate: END },
    !x && { id: 'u', label: L('Berapa kerap', 'How often'), type: 'chips', value: 'sekali', options: [['sekali', L('Sekali', 'Once')], ['bulan', L('Setiap bulan', 'Every month')]] },
    !bil && { id: 'ke', label: L('Nak letak mana', 'Where to put it'), type: 'chips', value: x?.ke || 'simpanan', options: KE() },
    lagi && { id: 'a', label: L('Ubah yang mana', 'Which ones to change'), type: 'chips', value: 'ini', options: YANG() },
  ].filter(Boolean);
  const say = v => `${v.n}, ${rm(v.c)}, ${tahun(v.d)}`;
  ask({ title, ok: L('Tengok kesan', 'See the effect'), fields, go: v => {
    if (v.a === 'semua' && v.d.slice(0, 7) !== x.od.slice(0, 7)) return { d: L('Untuk ubah semua, pilih hari dalam bulan yang sama.', 'To change them all, pick a day in the same month.') };
    const val = { n: v.n, c: v.c, d: v.d, ...(!bil && { ke: v.ke }) };
    confirmPlan(title, [say(v) + (v.u === 'bulan' ? L(', setiap bulan.', ', every month.') : v.a === 'semua' ? L(', dan bulan seterusnya.', ', and later months.') : '.'), !bil && keAyat(v.ke, v.c)].filter(Boolean),
      u => x ? editTx(u, x, val, v.a === 'semua', t) : addTx(u, { k, ...val, ...(v.u === 'bulan' && { ulang: 1 }) }), x ? L(`${v.n} diubah.`, `${v.n} changed.`) : L(`${v.n} ditambah.`, `${v.n} added.`));
  }, after: x && el('div', { className: 'wrap' }, [[false, lagi ? L('Buang yang ini', 'Remove this one') : L('Buang', 'Remove')], lagi && [true, L('Buang ini dan seterusnya', 'Remove this and later ones')]].filter(Boolean).map(([all, label]) =>
    btn(label, () => confirmPlan(L('Buang ', 'Remove ') + x.n, [all ? L(`${x.n} dari ${tahun(x.d)} dan seterusnya.`, `${x.n} from ${tahun(x.d)} onwards.`) : say({ ...x, c: Math.abs(x.c) }) + '.'], u => editTx(u, x, { n: x.n, c: Math.abs(x.c), d: sameDay(x.od, x.d), off: 1 }, all, t), L(`${x.n} dibuang.`, `${x.n} removed.`)), 'text'))) });
}
const limitForm = () => ask({ title: L('Had amaran Simpanan', 'Savings warning limit'), ok: L('Simpan', 'Save'), note: L('App beri amaran bila Simpanan dijangka jatuh bawah jumlah ini.', 'The app warns you when Savings is expected to drop below this amount.'), fields: [{ id: 'c', label: L('Had', 'Limit'), type: 'rm', huge: true, zero: true, value: berapa(LOW) }],
  go: v => { shut(); commit(() => { if (v.c === HAD) delete C.ubah.had; else C.ubah.had = { t: 'had', c: v.c, at: Date.now() }; }, L(`Had sekarang ${rm(v.c)}.`, `Limit is now ${rm(v.c)}.`)); } });
// Sahkan bil dan duit masuk untuk bulan-bulan selepas plan asal. next(u) diteruskan dengan salinan ubahan.
function extendForm(u0, d, next, ok, trip) {
  const rows = monthly(u0), u = salin(u0), end = satOf(d), was = planEnd(u0);
  if (!rows.length) { extend(u, d); return next(u); }
  ask({ title: trip ? L('Semak bil dan duit masuk', 'Check bills and income') : L(`Sambung plan sampai ${tahun(end)}`, `Extend the plan to ${tahun(end)}`), ok, note: trip ? L(`${trip.n} selepas plan tamat pada ${tahun(was)}. Betulkan jumlah setiap bulan selepas itu, dan kosongkan yang dah tak ada.`, `${trip.n} is after your plan ends on ${tahun(was)}. Correct the monthly amounts after that, and clear any that no longer apply.`) : L(`Plan sekarang tamat ${tahun(was)}. Semak jumlah setiap bulan selepas itu. Kosongkan yang dah tak ada.`, `Your plan ends on ${tahun(was)}. Check the monthly amounts after that. Clear any that no longer apply.`),
    fields: rows.map((r, i) => ({ id: 'r' + i, label: r.k === 'bil' ? r.n : L(`${r.n} (duit masuk)`, `${r.n} (income)`), type: 'rm', optional: true, zero: true, value: r.same ? berapa(r.c) : '', hint: r.same ? L(`Setiap ${+r.day.slice(8)} hb`, `Day ${+r.day.slice(8)} of each month`) : L(`Jumlahnya berubah setiap bulan, terakhir ${rm(r.c)}. Kosong bermaksud dah habis.`, `The amount changed each month, last ${rm(r.c)}. Empty means it is finished.`) })),
    go: v => { const sah = rows.map((r, i) => ({ ...r, c: v['r' + i] })); extend(u, d, sah); next(u, sah); } });
}
const longerForm = () => ask({ title: L('Sambung plan', 'Extend the plan'), ok: L('Seterusnya', 'Next'), note: L(`Plan sekarang tamat ${tahun(END)}.`, `Your plan ends on ${tahun(END)}.`), fields: [{ id: 'd', label: L('Sambung sampai', 'Extend until'), type: 'date', min: addDays(END, 1), maxDate: addDays(today(), 1000) }],
  go: v => extendForm(C.ubah, v.d, u => confirmPlan(L('Sambung plan', 'Extend the plan'), [L(`Plan bersambung sampai ${tahun(satOf(v.d))}.`, `The plan continues until ${tahun(satOf(v.d))}.`)], w => { for (const k in w) delete w[k]; Object.assign(w, u); }, L('Plan disambung.', 'Plan extended.')), L('Tengok kesan', 'See the effect')) });
const resetForm = () => confirmPlan(L('Pulihkan plan asal', 'Restore the original plan'), [L('Bajet, bil, duit masuk dan had yang diubah balik kepada asal mulai hari ini. Trip dibatalkan juga. Bil yang dah dibayar, minggu lepas dan tabung tak disentuh.', 'Changed budget, bills, income and limit go back to the original from today. Trips are cancelled too. Paid bills, past weeks and jars are not touched.')], u => resetPlan(u, today()), L('Plan asal dipulihkan.', 'Original plan restored.'));

/* ---------- Trip ---------- */
const sameName = n => Object.keys(C.goals).find(k => C.goals[k].n.trim().toLowerCase() === n.trim().toLowerCase());
// Borang butiran. v ialah trip yang sedang dirancang; id ialah tabung yang dah ada.
function tripForm(v = {}) {
  const t = today(), free = Math.max(0, freeKunci(t)), have = v.id && C.goals[v.id] ? saved(v.id) : 0;
  if (t < PLAN.first) return toast(L(`Plan bermula ${dm(PLAN.first)}.`, `The plan starts on ${dm(PLAN.first)}.`));
  const min = addDays(nextSunday(t), 1);
  ask({ title: v.id && C.goals[v.id] ? L('Ubah trip', 'Edit trip') : L('Rancang trip', 'Plan a trip'), ok: L('Kira', 'Work it out'), note: L('Boleh juga untuk apa-apa sasaran besar. Bajet kau belum berubah.', 'Works for any big goal too. Your budget does not change yet.'), fields: [
    { id: 'n', label: L('Ke mana atau untuk apa', 'Where to, or what for'), type: 'text', value: v.n },
    { id: 'c', label: L('Jumlah kos', 'Total cost'), type: 'rm', value: v.c && berapa(v.c) },
    { id: 'd', label: L('Duit perlu cukup sebelum', 'Money needed by'), type: 'date', value: v.d >= min ? v.d : '', min, maxDate: addDays(t, 900) },
    { id: 'g', label: have ? L('Tambah dari Kunci sekarang (boleh kosong)', 'Add from Locked now (optional)') : L('Guna duit Kunci (boleh kosong)', 'Use Locked money (optional)'), type: 'rm', optional: true, zero: true, value: v.g ? berapa(v.g) : '', hint: (have ? L(`Tabung dah ada ${rm(have)}. `, `The jar has ${rm(have)}. `) : '') + L(`Kunci yang belum ditanda: ${rm(free)}.`, `Locked money not set aside: ${rm(free)}.`) }],
    go: x => {
      // Nama yang sama bermaksud tabung yang sama, supaya trip tak jadi dua.
      const id = v.id || sameName(x.n) || uid(), had = C.goals[id] ? saved(id) : 0, g = x.g || 0;
      if (g > free) return { g: L(`Paling banyak ${rm(free)}.`, `The most is ${rm(free)}.`) };
      if (g + had >= x.c) return { g: L('Duit dah cukup. Buat tabung biasa sahaja.', 'You already have enough. Just make a normal jar.') };
      planTrip({ ...v, ...x, g, id, have: had });
    } });
}
// Bina plan tanpa trip ini, kemudian buka skrin tolak tambah. Kalau trip melepasi hujung plan, bil dan duit masuk disahkan dahulu, sekali sahaja (sah).
function planTrip(trip) {
  const t = today();
  let u = trip.base;
  if (!u) { u = salin(C.ubah); cabut(u, trip.id, t); }
  if (trip.d <= planEnd(u)) return tripPlanner({ ...trip, base: salin(u) });
  const asal = trip.asal || { u, end: planEnd(u) }, buka = (base, sah) => tripPlanner({ ...trip, base, sah, asal: sah && asal });
  if (trip.sah) { const base = salin(u); extend(base, trip.d, trip.sah); return buka(base, trip.sah); }
  extendForm(u, trip.d, buka, L('Kira', 'Work it out'), trip);
}
// Buka terus dari tabung atau kad, dengan duit yang memang ada sekarang.
function replan(id) {
  const g = C.goals[id], t = today(), r = activeTrip(id, t), trip = { id, n: g.n, c: g.c, d: g.by, g: 0, have: saved(id), b: r?.b, l: r ? !!r.l : undefined };
  g.by > nextSunday(t) && trip.have < g.c ? planTrip(trip) : tripForm(trip);
}
// Plan trip dalam satu dua ayat. parts: [{s: simpan, d: mula}]
function ayat(b, parts, spare) {
  const [a, z] = parts.filter(x => x.s), out = [];
  out.push(!a ? L(`Belanja ${rm(b)} seminggu.`, `Spend ${rm(b)} a week.`) : a === parts[0] ? L(`Belanja ${rm(b)} seminggu dan simpan ${rm(a.s)} setiap Ahad.`, `Spend ${rm(b)} a week and save ${rm(a.s)} every Sunday.`) : L(`Belanja ${rm(b)} seminggu. Mulai ${tahun(a.d)}, simpan ${rm(a.s)} setiap Ahad.`, `Spend ${rm(b)} a week. From ${tahun(a.d)}, save ${rm(a.s)} every Sunday.`));
  if (z) out.push(L(`Mulai ${tahun(z.d)}, naik ke ${rm(z.s)}.`, `From ${tahun(z.d)}, raise it to ${rm(z.s)}.`));
  if (spare) out.push(L('Lebihan bajet masuk sekali.', 'Spare budget goes in too.'));
  return out.join(' ');
}
function tripPlanner(trip) {
  const t = today(), u0 = trip.base, from = nextSunday(t), stop = addDays(nextSunday(addDays(trip.d, -1)), -7);
  // Lebihan bajet hanya boleh dikira untuk satu trip pada satu masa.
  const canSpare = !Object.values(u0).some(v => v.t === 'trip' && v.g !== trip.id && !v.henti && v.l && v.to >= from);
  trip.l = canSpare && trip.l !== false;
  let tip = suggest(u0, trip, t), b = Math.min(trip.b || tip.best.b, tip.now), x, job = 0;
  const box = el('div', { className: 'kesan hasil' }), more = el('div', { className: 'wrap' }), num = el('b', { className: 'angka', 'aria-live': 'polite' }), dl = el('dl');
  const step = (n, k, label) => btn(icon(k), () => { b = Math.max(500, Math.min(tip.now, n < 0 ? Math.ceil(b / 500) * 500 - 500 : Math.floor(b / 500) * 500 + 500)); draw(); }, 'icon plusminus', { 'data-k': 'b' + k, 'aria-label': label });
  const less = step(-1, 'tolak', L('Kurangkan bajet RM5', 'Lower the budget by RM5')), plus = step(1, 'tambah', L('Tambah bajet RM5', 'Raise the budget by RM5'));
  const row = (a, v, bad) => [el('dt', {}, a), el('dd', { className: bad ? 'bad' : '' }, v)], change = y => planTrip({ ...trip, b, ...y });
  const spareNow = el('input', { type: 'checkbox', id: 'd-l', checked: trip.l });
  spareNow.addEventListener('change', () => { trip.l = spareNow.checked; tip = suggest(u0, trip, t); draw(); });
  const spareRow = el('label', { className: 'pilih', for: 'd-l' }, spareNow, el('span', {}));
  function draw() {
    x = tripAt(u0, trip, b, t);
    num.textContent = rm(b);
    less.setAttribute('aria-disabled', b <= 500); plus.setAttribute('aria-disabled', b >= tip.now);
    const per = cuba(x.u, () => { const w = PLAN.weeks.find(w => w.d >= from); return w ? w.b - w.p : 0; });
    spareRow.hidden = !canSpare || !per;
    spareRow.lastChild.textContent = L(`Kira lebihan ${rm(per)} seminggu. Plan kau anggar belanja ${rm(b - per)}, dan bakinya masuk Kunci.`, `Count the spare ${rm(per)} a week. Your plan expects you to spend ${rm(b - per)}, and the rest goes to Locked.`);
    box.replaceChildren(...[el('h3', { className: x.short ? 'bad' : 'cop' }, x.short ? L(`Kurang ${rm(x.short)}`, `${rm(x.short)} short`) : L('Cukup', 'Enough')),
      p('', ayat(b, x.parts, x.spare > 0)),
      !x.safe && p('bad', L(`Tapi Simpanan jatuh ke ${lowText(x.min)}.`, `But Savings drops to ${lowText(x.min)}.`)), more].filter(Boolean));
    dl.replaceChildren(...[trip.have > 0 && row(L('Dah ada dalam tabung', 'Already in the jar'), rm(trip.have)), trip.g > 0 && row(L('Dari Kunci sekarang', 'From Locked now'), rm(trip.g)),
      ...x.parts.filter(y => y.s).map(y => row(L(`Simpan mulai ${tahun(y.d)}`, `Save from ${tahun(y.d)}`), L(`${rm(y.s)}, ${y.n} kali`, `${rm(y.s)}, ${many(y.n, 'time')}`))),
      x.spare > 0 && row(L('Lebihan bajet', 'Spare budget'), rm(x.spare)), row(L('Jumlah terkumpul', 'Total collected'), el('b', {}, rm(x.fund))),
      x.min && row(L('Simpanan paling rendah', 'Lowest Savings'), lowText(x.min), !x.safe)].filter(Boolean).flat());
    use.disabled = !x.saved && !x.spare && !trip.g && !trip.have;
    use.textContent = x.short ? L('Guna walaupun kurang', 'Use even if short') : L('Guna plan ini', 'Use this plan');
    use.className = 'btn' + (x.short ? ' ghost' : '');
    help(++job);
  }
  // Satu jalan keluar sahaja bila tak cukup: bajet yang cukup, kalau tiada tarikh yang cukup, kalau tiada kos yang mampu.
  function help(me) {
    const live = () => me === job && box.isConnected, bb = b, offer = (label, go, k) => more.replaceChildren(btn(label, go, 'btn small', { 'data-k': k }));
    more.replaceChildren();
    if (!x.short) return;
    if (tip.best.b !== bb && !tip.best.short) return offer(L(`Cuba bajet ${rm(tip.best.b)}`, `Try ${rm(tip.best.b)} a week`), () => { b = tip.best.b; draw(); less.focus(); }, 'cadang');
    more.replaceChildren(p('muted', L('Mencari tarikh yang cukup...', 'Looking for a date that works...')));
    const dates = tryDates(t).filter(d => d > trip.d); let i = 0;
    const next = () => {
      if (!live()) return;
      const d = dates[i++];
      if (!d) return x.fund > trip.have + trip.g ? offer(L(`Cuba kos ${rm(x.fund)}`, `Try a cost of ${rm(x.fund)}`), () => change({ c: x.fund }), 'l-kos') : more.replaceChildren(p('', L('Bajet ini belum boleh menampung trip. Cuba bajet lebih rendah atau tambah duit Kunci.', 'This budget cannot cover the trip yet. Try a lower budget or more Locked money.')));
      if (tripAt(panjang(u0, d), { ...trip, d }, bb, t).short) return setTimeout(next);
      offer(L(`Cukup kalau ${tahun(d)}. Tukar tarikh`, `Enough by ${tahun(d)}. Change date`), () => change({ d }), 'l-tarikh');
    };
    setTimeout(next, 250);
  }
  const use = btn('', () => { const y = x, now = Date.now(); job++; shut(); commit(() => {
    const old = C.goals[trip.id];
    C.ubah = y.u; C.goals[trip.id] = { n: trip.n, c: trip.c, by: trip.d, at: old?.at || now };
    if (trip.g) C.adds[uid()] = { g: trip.id, c: trip.g, d: t, at: now };
  }, C.goals[trip.id] ? L(`Plan ${trip.n} diubah.`, `${trip.n} plan updated.`) : L(`${trip.n} masuk dalam plan.`, `${trip.n} is in your plan.`)); }, 'btn', { 'data-k': 'guna' });
  open(el('div', { className: 'pop' }, dialogHead(trip.n), p('', L(`${rm(trip.c)} sebelum ${tahun(trip.d)}`, `${rm(trip.c)} by ${tahun(trip.d)}`)),
    el('div', { className: 'muat' }, el('div', { className: 'tolaktambah', role: 'group', 'aria-label': L('Bajet seminggu', 'Weekly budget') }, less, el('div', {}, el('span', {}, L('Bajet seminggu', 'Weekly budget')), num, el('span', { className: 'muted' }, L(`Sekarang ${rm(tip.now)}`, `Now ${rm(tip.now)}`))), plus)),
    box, use,
    el('div', { className: 'lipat-trip' }, fold('butiran', L('Butiran', 'Details'), dl, spareRow, p('muted', L(`Bajet balik macam biasa selepas minggu ${tahun(stop)}.`, `Your budget goes back to normal after the week of ${tahun(stop)}.`)),
      trip.asal && btn(L(`Semak semula bil selepas ${tahun(trip.asal.end)}`, `Check bills after ${tahun(trip.asal.end)} again`), () => planTrip({ ...trip, b, base: trip.asal.u, sah: null }), 'text', { 'data-k': 'semak' }),
      btn(L('Ubah kos, tarikh atau nama', 'Change cost, date or name'), () => tripForm({ ...trip, b }), 'text', { 'data-k': 'trip-ubah' })))));
  draw(); less.focus({ preventScroll: true });
}

// Cukup atau kurang pada tarikh trip, untuk kad di Tabung dan Ubah plan. Yang ketinggalan ada ayatnya sendiri, jadi "Cukup" tak ditulis.
function tripStatus(id, t) {
  const c = kurangTrip(id, t), by = tahun(C.goals[id].by);
  return c == null || saved(id) >= C.goals[id].c ? null : c ? p('bad', el('b', {}, L(`Kurang ${rm(c)} pada ${by}`, `${rm(c)} short by ${by}`))) : behind(id, t) ? null : p('', el('b', {}, L('Cukup', 'Enough')));
}

/* ---------- Pindahan minggu ini ---------- */
const tripsNow = t => Object.keys(C.goals).filter(g => activeTrip(g, t));
// Satu tekan selepas duit dipindah di bank: jumlah yang patut ada terus masuk tabung.
function tripDue(t) {
  return tripsNow(t).map(id => {
    const c = behind(id, t, addDays(t, 1)), n = C.goals[id].n; if (!c) return null;
    return card('c12', el('h2', {}, L(`Simpan untuk ${n}`, `Save for ${n}`)), p('', L(`Pindahkan ${rm(c)} ke Kunci, kemudian tekan Dah pindah.`, `Move ${rm(c)} to Locked, then tap Done.`)),
      el('div', { className: 'wrap acts' }, btn(L('Dah pindah', 'Done'), () => c > freeKunci(t) ? moveGoal(id) : commit(() => { C.adds[uid()] = { g: id, c, d: t, at: Date.now() }; }, L(`${rm(c)} masuk ${n}.`, `${rm(c)} added to ${n}.`)), 'btn small', { 'data-k': 'dah' + id }),
        btn(L('Tak mampu', "Can't afford it"), () => replan(id), 'btn small ghost', { 'data-k': 'tak' + id })));
  }).filter(Boolean);
}

/* ---------- Dapat duit ---------- */
const masukAll = () => Object.entries(C.ubah).filter(([, v]) => v.t === 'masuk').sort((a, b) => b[1].at - a[1].at);
function dapatDuit(v = {}) {
  ask({ title: L('Dapat duit', 'Money in'), ok: L('Tengok pembahagian', 'See the split'), fields: [
    { id: 'c', label: L('Berapa kau dapat', 'How much you got'), type: 'rm', huge: true, value: v.c && berapa(v.c) },
    { id: 'm', label: L('Minyak dan kos lain', 'Petrol and other costs'), type: 'rm', optional: true, zero: true, value: v.m && berapa(v.m), hint: L('Ditolak dulu. Kosongkan kalau tiada.', 'Taken off first. Leave empty if none.') },
    { id: 'n', label: L('Dari mana', 'Where from'), type: 'text', max: 60, value: v.n || masukAll()[0]?.[1].n || 'Grab' },
    { id: 'ke', label: L('Nak letak mana', 'Where to put it'), type: 'chips', value: 'cadang', options: [['cadang', L('Ikut cadangan', 'Suggest for me')], ...KE()] }],
  go: x => {
    const m = x.m || 0;
    if (m >= x.c) return { m: L('Kos mesti kurang daripada duit yang kau dapat.', 'Costs must be less than what you got.') };
    const w = { n: x.n, c: x.c, m }, net = x.c - m, k = keKunci(x.ke, net); bahagiKe(w, x.ke === 'cadang' ? bahagi(net, today()) : { s: net - k, trips: [], b: 0, k });
  } });
}
// Satu cadangan dengan sebabnya. Jumlah hanya boleh diubah selepas tekan Ubah jumlah.
function bahagiKe(v, x) {
  const t = today(), net = v.c - v.m, late = overdue(t), depan = mingguTambah(t) !== weekOf(t), sama = ['simpanan', 'kunci'].some(a => { const y = anchor(a, t); return !y.first && y.date === t; });
  const tabung = keTabung(x), row = (n, c, why) => c > 0 && el('li', {}, el('span', { className: 'grow' }, el('span', {}, n), el('span', { className: 'muted' }, why)), el('b', { className: 'amt' }, rm(c)));
  // Sebab ikut peraturan bahagi(). Kalau pengguna ubah, sebab lama tak lagi benar.
  const o = bahagi(net, t), min = t < END ? lowSpells(t).min : null, need = min ? Math.max(0, LOW - min.v) : 0, tr = sum(o.trips), sama0 = x.s === o.s && x.b === o.b && x.k === o.k && x.trips.every(y => o.trips.some(z => z.id === y.id && z.c === y.c));
  const pilih = L('Pilihan kau', 'Your choice');
  const sebab = !sama0 ? L('Pilihan kau.', 'Your choice.') + (x.s < need ? L(` Simpanan masih kurang ${rm(need - x.s)} daripada had ${rm(LOW)}.`, ` Savings is still ${rm(need - x.s)} below your ${rm(LOW)} limit.`) : '') : [
    need ? L(`Simpanan dijangka jatuh ke ${lowText(min)}, bawah had ${rm(LOW)}${late.sum ? `, termasuk bil lewat ${rm(late.sum)}` : ''}. ${o.s < need ? 'Jadi semua masuk Simpanan dulu.' : 'Jadi Simpanan dicukupkan dulu.'}`, `Savings is expected to drop to ${lowText(min)}, below your ${rm(LOW)} limit${late.sum ? `, including ${rm(late.sum)} of late bills` : ''}. ${o.s < need ? 'So it all goes to Savings first.' : 'So Savings is topped up first.'}`) : L('Simpanan dah cukup.', 'Savings has enough.'),
    tr && L('Trip yang ketinggalan ditampung.', 'The trip that is behind is caught up.'),
    o.k > 0 && (need || tr ? L('Bakinya dibahagi dua antara Simpanan dan Kunci.', 'The rest is split between Savings and Locked.') : L('Jadi duit ini dibahagi dua antara Simpanan dan Kunci.', 'So this money is split between Savings and Locked.'))].filter(Boolean).join(' ');
  const kenapa = x.s !== o.s ? pilih : o.s < need ? L(`Masih kurang ${rm(need - o.s)} selepas ini`, `Still ${rm(need - o.s)} short after this`) : !need ? L('Untuk bil akan datang', 'For upcoming bills') : o.s > need ? L(`Cukup sampai had ${rm(LOW)}, dan separuh baki`, `Reaches your ${rm(LOW)} limit, plus half the rest`) : L(`Cukup sampai had ${rm(LOW)}`, `Reaches your ${rm(LOW)} limit`);
  open(el('div', { className: 'pop' }, dialogHead(L(`Bahagikan ${rm(net)}`, `Split ${rm(net)}`)), p('', sebab),
    el('ul', { className: 'list' }, row(L('Simpanan', 'Savings'), x.s, kenapa), x.trips.map(y => row(L(`Kunci, untuk ${C.goals[y.id].n}`, `Locked, for ${C.goals[y.id].n}`), y.c, o.trips.some(z => z.id === y.id && z.c === y.c) ? L('Tampung yang ketinggalan', 'To catch up') : pilih)),
      tabung > 0 && row(L(`Kunci, untuk ${C.goals[x.g].n}`, `Locked, for ${C.goals[x.g].n}`), tabung, tabung < x.k ? L('Pilihan kau. Tabung ini jadi penuh', 'Your choice. This fills the jar') : L('Pilihan kau', 'Your choice')),
      row(L('Kunci', 'Locked'), x.k - tabung, x.k === o.k ? L('Duit simpan', 'Money you keep') : pilih), row(L('Belanja', 'Spending'), x.b, (x.b === o.b ? '' : pilih + '. ') + (depan ? L('Tambah bajet minggu depan, mulai esok', "Added to next week's budget, from tomorrow") : L('Tambah bajet minggu ini', "Added to this week's budget")))),
    v.m > 0 && p('muted', L(`Kos ${rm(v.m)} dah ditolak. Jangan catat lagi dalam Belanja.`, `${rm(v.m)} of costs is already taken off. Don't log it again as spending.`)),
    sama && p('muted', L('Kau dah isi baki hari ini. Kalau duit ni dah termasuk, tak perlu simpan lagi.', 'You already set a balance today. If it includes this money, no need to save it again.')),
    p('', L('Pindahkan di bank ikut jumlah ini, kemudian tekan Simpan.', 'Move the money in your bank to match, then tap Save.')),
    btn(L('Simpan', 'Save'), () => { shut(); commit(() => terima(v, x, t), L(`${rm(v.c)} dicatat.`, `${rm(v.c)} recorded.`)); }, 'btn', { 'data-k': 'masuk-simpan' }),
    btn(L('Ubah jumlah', 'Change the amounts'), () => ubahBahagi(v, x), 'btn ghost', { 'data-k': 'masuk-ubah' })));
}
function ubahBahagi(v, x) {
  // Baki Kunci dikira semula setiap kali menaip.
  const baki = p('', ''), kira = () => {
    const l = [...document.querySelectorAll('#dlg .money input')].map(i => i.value.trim() ? readRM(i.value.trim()) : { c: 0 }), k = v.c - v.m - l.reduce((m, r) => m + (r.c || 0), 0), silap = l.some(r => r.err);
    baki.className = silap || k < 0 ? 'bad' : ''; baki.replaceChildren(el('b', {}, silap ? L('Semak jumlah yang ditaip.', 'Check the amounts you typed.') : k < 0 ? L(`Lebih ${rm(-k)}`, `${rm(-k)} too much`) : L(`Masuk Kunci ${rm(k)}`, `${rm(k)} goes to Locked`)));
  };
  const net = v.c - v.m, tabung = Object.keys(C.goals).filter(g => kurangTabung(g) > 0), f = (id, label, c) => ({ id, label, type: 'rm', optional: true, zero: true, value: berapa(c) });
  ask({ title: L('Ubah jumlah', 'Change the amounts'), note: L(`Jumlah ${rm(net)}. Yang selebihnya masuk Kunci.`, `Total ${rm(net)}. Whatever is left goes to Locked.`), before: el('div', { className: 'kesan', role: 'status' }, baki), ok: L('Tengok semula', 'Review'), fields: [
    f('s', L('Simpanan', 'Savings'), x.s), ...x.trips.map((y, i) => f('t' + i, L(`Trip ${C.goals[y.id].n}`, `${C.goals[y.id].n} trip`), y.c)), mingguTambah(today()) && f('b', L('Belanja', 'Spending'), x.b),
    tabung.length && { id: 'g', label: L('Bahagian Kunci masuk mana', 'Where the Locked part goes'), type: 'chips', optional: true, value: x.g || '', options: [['', L('Kunci sahaja', 'Just Locked')], ...tabung.map(g => [g, C.goals[g].n])] }].filter(Boolean),
  go: y => {
    const s = y.s || 0, b = y.b || 0, trips = x.trips.map((z, i) => ({ id: z.id, c: y['t' + i] || 0 })), k = net - s - b - sum(trips);
    if (k < 0) return { [mingguTambah(today()) ? 'b' : 's']: L(`Lebih ${rm(-k)}. Kurangkan salah satu.`, `${rm(-k)} too much. Lower one of them.`) };
    bahagiKe(v, { s, b, trips, k, g: y.g || '' });
  } });
  document.querySelector('#dlg form').addEventListener('input', kira); kira();
}
function masukList() {
  const l = masukAll().slice(0, 10); if (!l.length) return null;
  return fold('dah-dapat', L('Duit yang dah dapat', 'Money already in'), el('ul', { className: 'list' }, l.map(([k, v]) => el('li', {}, el('span', { className: 'grow' }, el('span', {}, v.n), el('span', { className: 'muted' }, tahun(v.d))), el('span', { className: 'amt' }, rm(v.c)),
    btn(L('Buang', 'Remove'), () => !bajetCukup(v.w, v.b) ? toast(SEKAT()) : commit(() => buangMasuk(k.slice(6)), L(`${v.n} dibuang.`, `${v.n} removed.`)), 'text', { 'data-k': 'buang-' + k, 'aria-label': L(`Buang ${v.n} ${tahun(v.d)}`, `Remove ${v.n} ${tahun(v.d)}`) })))));
}

/* ---------- Pindah duit ---------- */
const SEKAT = () => L('Duit ini dah dipindah keluar dari Belanja. Buang pindahan itu dahulu.', 'This money was already moved out of Spending. Remove that transfer first.');
const NAMA = () => ({ belanja: L('Belanja', 'Spending'), simpanan: L('Simpanan', 'Savings'), kunci: L('Kunci', 'Locked') });
// Mana-mana arah antara tiga akaun. Kesannya dikira dengan plan sebenar sebelum disimpan.
function pindahForm() {
  const t = today(), nama = NAMA(), pilihan = Object.entries(nama), depan = mingguTambah(t) !== weekOf(t), mula = AKAUN.find(a => ada(a, t)) || 'belanja';
  const kesan = el('div', { className: 'kesan', role: 'status' }), baris = (n, c) => [el('dt', {}, n), el('dd', {}, el('b', {}, rm(c)))];
  const lebih = (dari, max) => L(`Paling banyak ${rm(max)}.`, `The most is ${rm(max)}.`) + (dari === 'kunci' && reserved() > 0 ? L(` ${rm(reserved())} dalam Kunci dah ditanda untuk tabung.`, ` ${rm(reserved())} of Locked is set aside for jars.`) : '');
  ask({ title: L('Pindah duit', 'Move money'), ok: L('Simpan', 'Save'), note: L('App hanya mencatat. Pindahkan juga duitnya dalam app bank.', 'The app only keeps a record. Move the money in your bank app too.'), fields: [
    { id: 'dari', label: L('Dari', 'From'), type: 'chips', value: mula, options: pilihan },
    { id: 'ke', label: L('Ke', 'To'), type: 'chips', value: AKAUN.find(a => a !== mula), options: pilihan },
    { id: 'c', label: L('Jumlah', 'Amount'), type: 'rm', huge: true }], after: pindahList(t),
  go: v => {
    const max = ada(v.dari, t);
    if (v.c > max) return { c: lebih(v.dari, max) };
    shut(); commit(() => pindah(v.dari, v.ke, v.c, t), L(`${rm(v.c)} dipindah dari ${nama[v.dari]} ke ${nama[v.ke]}.`, `${rm(v.c)} moved from ${nama[v.dari]} to ${nama[v.ke]}.`));
  } });
  const form = document.querySelector('#dlg form'), dipilih = n => form.querySelector(`[name=${n}]:checked`).value;
  form.querySelector('[type=submit]').before(kesan);
  const kira = () => {
    const dari = dipilih('dari');
    // Akaun yang sama tak boleh jadi destinasi, jadi ia disembunyikan.
    for (const i of form.querySelectorAll('[name=ke]')) i.closest('label').hidden = i.value === dari;
    if (dipilih('ke') === dari) form.querySelector(`[name=ke][value=${AKAUN.find(a => a !== dari)}]`).checked = true;
    const ke = dipilih('ke'), raw = $('d-c').value.trim(), c = raw ? readRM(raw).c || 0 : 0, max = ada(dari, t);
    if (!c || c > max) return kesan.replaceChildren(p(c ? 'bad' : '', c ? lebih(dari, max) : max ? L(`${nama[dari]} ada ${rm(max)} yang boleh dipindah.`, `${nama[dari]} has ${rm(max)} you can move.`) : L(`Tiada duit ${nama[dari]} yang boleh dipindah.`, `There is no ${nama[dari]} money to move.`)));
    const x = cuba({ ...C.ubah, 'pindah:cuba': pindahan(dari, ke, c, t) }, () => ({ b: balances(t), can: allowance(t)?.can, low: lowSpells(t).min, next: mingguTambah(t).b })), nanti = ke === 'belanja' && depan;
    const sama = [dari, ke].filter(a => { if (a === 'belanja') return false; const y = anchor(a, t); return !y.first && y.date === t; }).map(a => nama[a]).join(L(' dan ', ' and '));
    kesan.replaceChildren(...[p('', L('Selepas pindah', 'After moving')), el('dl', {}, baris(nama[dari], x.b[dari]), nanti ? baris(L('Bajet minggu depan', "Next week's budget"), x.next) : baris(nama[ke], x.b[ke]), !nanti && (dari === 'belanja' || ke === 'belanja') && baris(L('Boleh belanja hari ini', 'You can spend today'), x.can)),
      dari === 'simpanan' && x.low.v < LOW && p('bad', L(`Simpanan dijangka jatuh ke ${lowText(x.low)}, bawah had ${rm(LOW)}.`, `Savings is expected to drop to ${lowText(x.low)}, below your ${rm(LOW)} limit.`)),
      sama && p('', L(`Kau dah isi baki ${sama} hari ini. Kalau baki itu dah termasuk pindahan ini, jangan simpan lagi.`, `You already set the ${sama} balance today. If it includes this transfer, don't save it again.`))].filter(Boolean));
  };
  form.addEventListener('input', kira); kira();
}
function pindahList(t) {
  const nama = NAMA(), l = Object.entries(C.ubah).filter(([, v]) => v.t === 'pindah').sort((a, b) => b[1].at - a[1].at).slice(0, 10); if (!l.length) return null;
  return fold('dah-pindah', L('Pindahan lepas', 'Past transfers'), el('ul', { className: 'list' }, l.map(([k, v]) => { const n = L(`${nama[v.dari]} ke ${nama[v.ke]}`, `${nama[v.dari]} to ${nama[v.ke]}`); return el('li', {}, el('span', { className: 'grow' }, el('span', {}, n), el('span', { className: 'muted' }, dayText(v.d, t))), el('span', { className: 'amt' }, rm(v.c)),
    btn(L('Buang', 'Remove'), () => { shut(); if (!bolehBuang(k.slice(7))) return toast(SEKAT()); commit(() => buangPindah(k.slice(7)), L(`Pindahan ${rm(v.c)} dibuang.`, `The ${rm(v.c)} transfer was removed.`)); }, 'text', { 'data-k': 'buang-' + k, 'aria-label': L(`Buang ${n}, ${rm(v.c)}, ${dayText(v.d, t)}`, `Remove ${n}, ${rm(v.c)}, ${dayText(v.d, t)}`) })); })));
}

/* ---------- Halaman ---------- */
function viewPlan(t) {
  const u = C.ubah, from = nextSunday(t), now = budgetAt(t < PLAN.first ? PLAN.first : t), rows = semua(u).filter(x => x.d <= END), trips = tripsNow(t);
  const later = PLAN.weeks.filter((w, i, a) => i && w.d >= from && bajetAsas(w) !== bajetAsas(a[i - 1])), holds = trips.find(g => { const r = activeTrip(g, t); return r.d <= from && from <= r.to && r.b <= budgetAt(from); });
  // Satu baris untuk setiap siri: yang seterusnya sahaja, supaya senarai kekal pendek.
  const list = k => {
    const seen = new Map();
    for (const x of rows.filter(x => x.k === k && !locked(x, t)).sort((a, b) => a.d < b.d ? -1 : 1)) seen.has(x.sr) ? seen.get(x.sr).more++ : seen.set(x.sr, { x, more: 0 });
    return seen.size ? el('ul', { className: 'list' }, [...seen.values()].map(({ x, more }) => el('li', { 'data-k': 'ub' + x.sr }, el('span', { className: 'grow' }, el('span', {}, x.n), el('span', { className: 'muted' }, tahun(x.d) + (x.ke === 'kunci' ? L(', ke Kunci', ', to Locked') : x.ke === 'separuh' ? L(', separuh ke Kunci', ', half to Locked') : '') + (more ? L(`, dan ${more} lagi`, `, and ${more} more`) : ''))), el('span', { className: 'amt' }, rm(Math.abs(x.c))), btn(L('Ubah', 'Edit'), () => txForm(k, x), 'text', { 'data-k': 'ubah' + x.id, 'aria-label': L('Ubah ', 'Edit ') + x.n })))) : p('muted', k === 'bil' ? L('Tiada bil akan datang.', 'No upcoming bills.') : L('Tiada duit masuk akan datang.', 'No upcoming income.'));
  };
  const change = (fn, k, label) => btn(L('Ubah', 'Change'), fn, 'btn small ghost', { 'data-k': k, 'aria-label': label });
  const tripCard = g => {
    const r = activeTrip(g, t), x = C.goals[g], have = saved(g), late = behind(g, t), parts = Object.values(u).filter(v => v.t === 'simpan' && v.g === g && v.to >= t).sort((a, b) => a.d < b.d ? -1 : 1).map(v => ({ s: v.c, d: v.d }));
    if (parts[0]?.d > from) parts.unshift({ s: 0 });
    return card('', el('h2', {}, x.n), money(have), p('muted', L(`daripada ${rm(x.c)}, sebelum ${tahun(x.by)}`, `of ${rm(x.c)}, by ${tahun(x.by)}`)), el('div', { className: 'track', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.min(100, Math.floor(have / x.c * 100))}%` })),
      tripStatus(g, t), p(late ? 'bad' : '', late ? L(`Ketinggalan ${rm(late)}. Kira semula supaya plan betul.`, `${rm(late)} behind. Work it out again to fix the plan.`) : t > r.to ? L('Semua simpanan untuk trip ini dah dibuat.', 'All the saving for this trip is done.') : ayat(r.b, parts, r.l && lebihan(r.d, r.to) > 0)),
      el('div', { className: 'wrap acts' }, btn(late ? L('Kira semula', 'Work it out again') : L('Ubah', 'Edit'), () => replan(g), 'btn small' + (late ? '' : ' ghost'), { 'data-k': 'kira' + g, 'aria-label': L('Ubah plan ', 'Edit plan for ') + x.n }),
        btn(L('Batalkan trip', 'Cancel trip'), () => confirmPlan(L('Batalkan ', 'Cancel ') + x.n, [L('Simpanan setiap Ahad berhenti dan bajet balik macam biasa. Tabung dan duitnya kekal.', 'Sunday saving stops and your budget goes back to normal. The jar and its money stay.')], w => cabut(w, g, t), L('Trip dibatalkan.', 'Trip cancelled.')), 'text', { 'data-k': 'henti' + g, 'aria-label': L('Batalkan ', 'Cancel ') + x.n })));
  };
  const line = (label, v, b) => el('li', {}, el('span', { className: 'grow' }, el('span', {}, label), el('span', { className: 'muted' }, v)), b);
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' }, trips.map(tripCard),
    trips.length ? btn(L('Rancang trip lain', 'Plan another trip'), () => tripForm(), 'btn ghost', { 'data-k': 'trip' }) :
      el('section', { className: 'hero penuh' }, el('h2', {}, L('Ada trip atau benda besar?', 'A trip or something big?')), p('gap2', L('Isi kos dan tarikh. App kira berapa boleh belanja dan simpan setiap minggu.', 'Enter the cost and date. The app works out what you can spend and save each week.')), btn(L('Rancang trip', 'Plan a trip'), () => tripForm(), 'btn', { 'data-k': 'trip' })),
    card('', head(L('Bajet seminggu', 'Weekly budget'), change(holds ? () => replan(holds) : budgetForm, 'u-bajet', L('Ubah bajet seminggu', 'Change weekly budget'))), money(now), later.slice(0, 2).map(w => p('muted', L(`${rm(bajetAsas(w))} mulai ${tahun(w.d)}`, `${rm(bajetAsas(w))} from ${tahun(w.d)}`))), holds && p('muted', L(`Bajet ini ikut trip ${C.goals[holds].n}.`, `This budget follows your ${C.goals[holds].n} trip.`)))),
  el('div', { className: 'grid' },
    card('', head(L('Bil', 'Bills'), btn(L('Tambah', 'Add'), () => txForm('bil'), 'btn small ghost', { 'data-k': 't-bil', 'aria-label': L('Tambah bil', 'Add a bill') })), list('bil')),
    card('', head(L('Duit masuk', 'Income'), btn(L('Tambah', 'Add'), () => txForm('elaun'), 'btn small ghost', { 'data-k': 't-masuk', 'aria-label': L('Tambah duit masuk', 'Add income') })), list('elaun'), masukList()),
    card('lipat', fold('tetapan', L('Tetapan lain', 'Other settings'), el('ul', { className: 'list' },
      line(L('Had amaran Simpanan', 'Savings warning limit'), rm(LOW), btn(L('Ubah', 'Change'), limitForm, 'text', { 'data-k': 'u-had', 'aria-label': L('Ubah had amaran', 'Change the warning limit') })),
      line(L('Plan bersambung sendiri', 'The plan extends itself'), L(`Sekarang sampai ${tahun(END)}`, `Now until ${tahun(END)}`), btn(L('Sambung', 'Extend'), longerForm, 'text', { 'data-k': 'u-tamat', 'aria-label': L('Sambung plan', 'Extend the plan') })),
      t <= ASAL.end && Object.values(u).some(v => !['salin', 'tamat', 'masuk', 'pindah'].includes(v.t)) && line(L('Plan asal', 'Original plan'), L('Masih disimpan', 'Still saved'), btn(L('Pulihkan', 'Restore'), resetForm, 'text', { 'data-k': 'u-asal', 'aria-label': L('Pulihkan plan asal', 'Restore the original plan') }))))),
    t >= END && card('', p('muted', L('Plan dah tamat. Selepas sambung, isi baki sebenar supaya kiraan betul.', 'The plan has ended. After extending, set your real balances so the numbers are right.')))));
}
