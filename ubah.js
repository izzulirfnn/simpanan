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
function txForm(k, x) {
  const t = today(), bil = k === 'bil', min = x && x.d < t ? x.d : bil ? t : addDays(t, 1), lagi = x && semua(C.ubah).some(y => y.sr === x.sr && y.od > x.od);
  const title = x ? L('Ubah ', 'Edit ') + x.n : bil ? L('Tambah bil', 'Add a bill') : L('Tambah duit masuk', 'Add income');
  const fields = [
    { id: 'n', label: bil ? L('Nama bil', 'Bill name') : L('Duit dari mana', 'Where the money comes from'), type: 'text', max: 60, value: x?.n },
    { id: 'c', label: L('Jumlah', 'Amount'), type: 'rm', value: x && berapa(Math.abs(x.c)) },
    { id: 'd', label: bil ? L('Tarikh bayar', 'Due date') : L('Tarikh masuk', 'Date it arrives'), type: 'date', value: x?.d, min, maxDate: END },
    !x && { id: 'u', label: L('Berapa kerap', 'How often'), type: 'chips', value: 'sekali', options: [['sekali', L('Sekali', 'Once')], ['bulan', L('Setiap bulan', 'Every month')]] },
    lagi && { id: 'a', label: L('Ubah yang mana', 'Which ones to change'), type: 'chips', value: 'ini', options: [['ini', L('Yang ini sahaja', 'This one only')], ['semua', L('Ini dan seterusnya', 'This and later ones')]] },
  ].filter(Boolean);
  const say = v => `${v.n}, ${rm(v.c)}, ${tahun(v.d)}`;
  ask({ title, ok: L('Tengok kesan', 'See the effect'), fields, go: v => {
    if (v.a === 'semua' && v.d.slice(0, 7) !== x.od.slice(0, 7)) return { d: L('Untuk ubah semua, pilih hari dalam bulan yang sama.', 'To change them all, pick a day in the same month.') };
    const val = { n: v.n, c: v.c, d: v.d };
    confirmPlan(title, [say(v) + (v.u === 'bulan' ? L(', setiap bulan.', ', every month.') : v.a === 'semua' ? L(', dan bulan seterusnya.', ', and later months.') : '.')],
      u => x ? editTx(u, x, val, v.a === 'semua', t) : addTx(u, { k, ...val, ...(v.u === 'bulan' && { ulang: 1 }) }), x ? L(`${v.n} diubah.`, `${v.n} changed.`) : L(`${v.n} ditambah.`, `${v.n} added.`));
  }, after: x && el('div', { className: 'wrap' }, [[false, lagi ? L('Buang yang ini', 'Remove this one') : L('Buang', 'Remove')], lagi && [true, L('Buang ini dan seterusnya', 'Remove this and later ones')]].filter(Boolean).map(([all, label]) =>
    btn(label, () => confirmPlan(L('Buang ', 'Remove ') + x.n, [all ? L(`${x.n} dari ${tahun(x.d)} dan seterusnya.`, `${x.n} from ${tahun(x.d)} onwards.`) : say({ ...x, c: Math.abs(x.c) }) + '.'], u => editTx(u, x, { n: x.n, c: Math.abs(x.c), d: sameDay(x.od, x.d), off: 1 }, all, t), L(`${x.n} dibuang.`, `${x.n} removed.`)), 'text'))) });
}
const limitForm = () => ask({ title: L('Had amaran Simpanan', 'Savings warning limit'), ok: L('Simpan', 'Save'), note: L('App beri amaran bila Simpanan dijangka jatuh bawah jumlah ini.', 'The app warns you when Savings is expected to drop below this amount.'), fields: [{ id: 'c', label: L('Had', 'Limit'), type: 'rm', huge: true, zero: true, value: berapa(LOW) }],
  go: v => { shut(); commit(() => { if (v.c === HAD) delete C.ubah.had; else C.ubah.had = { t: 'had', c: v.c, at: Date.now() }; }, L(`Had sekarang ${rm(v.c)}.`, `Limit is now ${rm(v.c)}.`)); } });
// Sahkan bil dan duit masuk untuk bulan-bulan selepas plan asal. next(u) diteruskan dengan salinan ubahan.
function extendForm(u0, d, next, ok) {
  const rows = monthly(u0), u = salin(u0), end = satOf(d), was = planEnd(u0);
  if (!rows.length) { extend(u, d); return next(u); }
  ask({ title: L(`Sambung plan sampai ${tahun(end)}`, `Extend the plan to ${tahun(end)}`), ok, note: L(`Plan sekarang tamat ${tahun(was)}. Semak jumlah setiap bulan selepas itu. Kosongkan yang dah tak ada.`, `Your plan ends on ${tahun(was)}. Check the monthly amounts after that. Clear any that no longer apply.`),
    fields: rows.map((r, i) => ({ id: 'r' + i, label: r.k === 'bil' ? r.n : L(`${r.n} (duit masuk)`, `${r.n} (income)`), type: 'rm', optional: true, zero: true, value: r.same ? berapa(r.c) : '', hint: r.same ? L(`Setiap ${+r.day.slice(8)} hb`, `Day ${+r.day.slice(8)} of each month`) : L(`Jumlahnya berubah setiap bulan, terakhir ${rm(r.c)}. Kosong bermaksud dah habis.`, `The amount changed each month, last ${rm(r.c)}. Empty means it is finished.`) })),
    go: v => { extend(u, d, rows.map((r, i) => ({ ...r, c: v['r' + i] }))); next(u); } });
}
const longerForm = () => ask({ title: L('Sambung plan', 'Extend the plan'), ok: L('Seterusnya', 'Next'), note: L(`Plan sekarang tamat ${tahun(END)}.`, `Your plan ends on ${tahun(END)}.`), fields: [{ id: 'd', label: L('Sambung sampai', 'Extend until'), type: 'date', min: addDays(END, 1), maxDate: addDays(ASAL.end, 1000) }],
  go: v => extendForm(C.ubah, v.d, u => confirmPlan(L('Sambung plan', 'Extend the plan'), [L(`Plan bersambung sampai ${tahun(satOf(v.d))}.`, `The plan continues until ${tahun(satOf(v.d))}.`)], w => { for (const k in w) delete w[k]; Object.assign(w, u); }, L('Plan disambung.', 'Plan extended.')), L('Tengok kesan', 'See the effect')) });
const resetForm = () => confirmPlan(L('Pulihkan plan asal', 'Restore the original plan'), [L('Bajet, bil, duit masuk dan had yang diubah balik kepada asal mulai hari ini. Bil yang dah dibayar, minggu lepas dan tabung tak disentuh.', 'Changed budget, bills, income and limit go back to the original from today. Paid bills, past weeks and jars are not touched.')], u => resetPlan(u, today()), L('Plan asal dipulihkan.', 'Original plan restored.'));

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
// Bina plan tanpa trip ini, sahkan bulan tambahan kalau perlu, kemudian buka skrin tolak tambah.
function planTrip(trip) {
  const t = today();
  let u = trip.base;
  if (!u) { u = salin(C.ubah); cabut(u, trip.id, t); }
  const go = w => tripPlanner({ ...trip, base: w });
  trip.d > planEnd(u) ? extendForm(u, trip.d, go, L('Kira', 'Work it out')) : go(salin(u));
}
// Buka terus dari tabung atau kad, dengan duit yang memang ada sekarang.
function replan(id) {
  const g = C.goals[id], t = today(), r = activeTrip(id, t), trip = { id, n: g.n, c: g.c, d: g.by, g: 0, have: saved(id), b: r?.b, l: r ? !!r.l : undefined };
  g.by > nextSunday(t) && trip.have < g.c ? planTrip(trip) : tripForm(trip);
}
function tripPlanner(trip) {
  const t = today(), u0 = trip.base, from = nextSunday(t), stop = addDays(nextSunday(addDays(trip.d, -1)), -7);
  // Lebihan bajet hanya boleh dikira untuk satu trip pada satu masa.
  const taken = Object.values(u0).some(v => v.t === 'trip' && v.g !== trip.id && v.l && v.to >= from), canSpare = !taken;
  trip.l = canSpare && trip.l !== false;
  let tip = suggest(u0, trip, t), b = Math.min(trip.b || tip.best.b, tip.now), x, job = 0;
  const box = el('div', { className: 'hasil' }), more = el('div', { className: 'laras' }), num = el('b', { className: 'angka', 'aria-live': 'polite' });
  const step = (n, k, label) => btn(icon(k), () => { b = Math.max(500, Math.min(tip.now, n < 0 ? Math.ceil(b / 500) * 500 - 500 : Math.floor(b / 500) * 500 + 500)); draw(); }, 'icon plusminus', { 'data-k': 'b' + k, 'aria-label': label });
  const less = step(-1, 'tolak', L('Kurangkan bajet RM5', 'Lower the budget by RM5')), plus = step(1, 'tambah', L('Tambah bajet RM5', 'Raise the budget by RM5'));
  const row = (a, v, bad) => [el('dt', {}, a), el('dd', { className: bad ? 'bad' : '' }, v)], change = y => tripPlanner({ ...trip, b, ...y });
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
    box.replaceChildren(...[
      el('div', { className: 'kesan' }, el('h3', { className: x.short ? 'bad' : 'cop' }, x.short ? L(`Kurang ${rm(x.short)}`, `${rm(x.short)} short`) : L('Cukup', 'Enough')),
        el('div', { className: 'track', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.min(100, Math.floor(x.fund / trip.c * 100))}%` })),
        p('', L(`Terkumpul ${rm(Math.min(x.fund, trip.c))} daripada ${rm(trip.c)}`, `${rm(Math.min(x.fund, trip.c))} of ${rm(trip.c)} collected`))),
      el('dl', {}, trip.have > 0 && row(L('Dah ada dalam tabung', 'Already in the jar'), rm(trip.have)), trip.g > 0 && row(L('Dari Kunci sekarang', 'From Locked now'), rm(trip.g)),
        x.parts.map((y, j) => row(j ? L(`Mulai ${tahun(y.d)}, setiap Ahad`, `From ${tahun(y.d)}, every Sunday`) : L('Simpan setiap Ahad', 'Save every Sunday'), [el('b', {}, rm(y.s)), L(`, ${y.n} kali`, `, ${many(y.n, 'time')}`)])),
        x.spare > 0 && row(L('Lebihan bajet', 'Spare budget'), rm(x.spare)),
        x.min && row(L('Simpanan paling rendah', 'Lowest Savings'), lowText(x.min), !x.safe)),
      !x.safe && p('bad', L(`Simpanan jatuh bawah had ${rm(x.low)}.`, `Savings drops below your ${rm(x.low)} limit.`)),
      b !== tip.best.b && btn(L(`Balik ke cadangan ${rm(tip.best.b)}`, `Back to the suggested ${rm(tip.best.b)}`), () => { b = tip.best.b; draw(); $('dlg').querySelector('[data-k=btolak]').focus(); }, 'text', { 'data-k': 'cadang' })].filter(Boolean));
    use.disabled = !x.saved && !x.spare && !trip.g && !trip.have;
    use.textContent = x.short ? L('Guna walaupun kurang', 'Use even if short') : L('Guna plan ini', 'Use this plan');
    use.className = 'btn' + (x.short ? ' ghost' : '');
    levers(++job);
  }
  // Tarikh paling awal dan cara menampung kekurangan. Dikira sedikit demi sedikit selepas pengguna berhenti menekan.
  function levers(me) {
    const live = () => me === job && box.isConnected, at = { ...trip }, bb = b, when = p('', L('Tarikh paling awal: mengira...', 'Earliest date: working it out...')), ways = el('div', { className: 'wrap' });
    if (x.short && x.fund > trip.have + trip.g) ways.append(btn(L(`Kurangkan kos ke ${rm(x.fund)}`, `Lower the cost to ${rm(x.fund)}`), () => change({ c: x.fund }), 'btn small ghost', { 'data-k': 'l-kos' }));
    more.replaceChildren(el('div', { className: 'kesan' }, x.short > 0 && el('h3', {}, L('Cara untuk cukup', 'Ways to reach it')), when, ways));
    const dates = tryDates(t); let i = 0;
    const next = () => {
      if (!live()) return;
      if (!i) limit();
      const d = dates[i++];
      if (!d) { when.textContent = L('Dalam 18 bulan pun belum cukup dengan bajet ini.', 'Not enough within 18 months at this budget.'); return; }
      if (tripAt(panjang(u0, d), { ...at, d }, bb, t).short) return setTimeout(next);
      const tukar = x.short > 0 || d < trip.d;
      when.textContent = (d > planEnd(u0) ? L(`Tarikh paling awal: ${tahun(d)}, kalau elaun dan bil kekal sama.`, `Earliest date: ${tahun(d)}, if your income and bills stay the same.`) : L(`Tarikh paling awal: ${tahun(d)}.`, `Earliest date: ${tahun(d)}.`));
      if (tukar) ways.prepend(btn(L(`Tukar ke ${tahun(d)}`, `Change to ${tahun(d)}`), () => planTrip({ ...trip, b: bb, d }), 'btn small ghost', { 'data-k': 'l-tarikh' }));
    };
    const limit = () => {
      if (!x.short || !live()) return;
      if (tip.best.b < bb && !tip.best.short) ways.append(btn(L(`Turunkan bajet ke ${rm(tip.best.b)}`, `Lower the budget to ${rm(tip.best.b)}`), () => { b = tip.best.b; draw(); less.focus(); }, 'btn small ghost', { 'data-k': 'l-bajet' }));
      const h = lowerLimit(u0, at, bb, t);
      if (h !== null && live()) ways.append(btn(L(`Turunkan had Simpanan ke ${rm(h)}`, `Lower the Savings limit to ${rm(h)}`), () => change({ had: h }), 'btn small ghost', { 'data-k': 'l-had' }));
    };
    setTimeout(next, 250);
  }
  const use = btn('', () => { const y = x, now = Date.now(); job++; shut(); commit(() => {
    const old = C.goals[trip.id];
    C.ubah = y.u; C.goals[trip.id] = { n: trip.n, c: trip.c, by: trip.d, at: old?.at || now };
    if (trip.g) C.adds[uid()] = { g: trip.id, c: trip.g, d: t, at: now };
  }, C.goals[trip.id] ? L(`Plan ${trip.n} diubah.`, `${trip.n} plan updated.`) : L(`${trip.n} masuk dalam plan.`, `${trip.n} is in your plan.`)); }, 'btn', { 'data-k': 'guna' });
  open(el('div', { className: 'pop' }, dialogHead(trip.n), p('', L(`${rm(trip.c)} sebelum ${tahun(trip.d)}`, `${rm(trip.c)} by ${tahun(trip.d)}`)),
    trip.had !== undefined && p('muted', L(`Had Simpanan akan jadi ${rm(trip.had)}.`, `Your Savings limit will become ${rm(trip.had)}.`)),
    el('div', { className: 'muat' }, el('div', { className: 'tolaktambah', role: 'group', 'aria-label': L('Bajet seminggu', 'Weekly budget') }, less, el('div', {}, el('span', {}, L('Bajet seminggu', 'Weekly budget')), num, el('span', { className: 'muted' }, L(`Sekarang ${rm(tip.now)}`, `Now ${rm(tip.now)}`))), plus)),
    box, spareRow, more, use, p('muted', L(`Bajet ini sampai minggu ${tahun(stop)}, kemudian balik macam biasa.`, `This budget runs until the week of ${tahun(stop)}, then goes back to normal.`)),
    btn(L('Ubah butiran trip', 'Change trip details'), () => tripForm({ ...trip, b }), 'btn ghost', { 'data-k': 'trip-ubah' })));
  draw(); less.focus({ preventScroll: true });
}

/* ---------- Halaman ---------- */
function viewPlan(t) {
  const u = C.ubah, from = nextSunday(t), now = budgetAt(t < PLAN.first ? PLAN.first : t), steps = Object.values(u).filter(v => v.t === 'bajet' && v.d >= from).sort((a, b) => a.d < b.d ? -1 : 1);
  const save = Object.values(u).filter(v => v.t === 'simpan' && v.to >= from).sort((a, b) => a.d < b.d ? -1 : 1), trips = Object.keys(C.goals).filter(g => activeTrip(g, t)).map(g => ({ g, n: C.goals[g].n, r: activeTrip(g, t), l: save.filter(v => v.g === g) })), rows = semua(u).filter(x => x.d <= END);
  // Satu baris untuk setiap siri: yang seterusnya sahaja, supaya senarai kekal pendek.
  const list = k => {
    const seen = new Map();
    for (const x of rows.filter(x => x.k === k && !locked(x, t)).sort((a, b) => a.d < b.d ? -1 : 1)) seen.has(x.sr) ? seen.get(x.sr).more++ : seen.set(x.sr, { x, more: 0 });
    return seen.size ? el('ul', { className: 'list' }, [...seen.values()].map(({ x, more }) => el('li', { 'data-k': 'ub' + x.sr }, el('span', { className: 'grow' }, el('span', {}, x.n), el('span', { className: 'muted' }, tahun(x.d) + (more ? L(`, dan ${more} lagi`, `, and ${more} more`) : ''))), el('span', { className: 'amt' }, rm(Math.abs(x.c))), btn(L('Ubah', 'Edit'), () => txForm(k, x), 'text', { 'data-k': 'ubah' + x.id, 'aria-label': L('Ubah ', 'Edit ') + x.n })))) : p('muted', k === 'bil' ? L('Tiada bil akan datang.', 'No upcoming bills.') : L('Tiada duit masuk akan datang.', 'No upcoming income.'));
  };
  const change = (fn, k, label) => btn(L('Ubah', 'Change'), fn, 'btn small ghost', { 'data-k': k, 'aria-label': label });
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' },
    el('section', { className: 'hero penuh' }, el('h2', {}, L('Ada trip atau benda besar?', 'A trip or something big?')), p('gap2', L('Isi kos dan tarikh. App kira berapa boleh pakai dan simpan setiap minggu.', 'Enter the cost and date. The app works out what you can spend and save each week.')), btn(L('Rancang trip', 'Plan a trip'), () => tripForm(), 'btn', { 'data-k': 'trip' })),
    trips.length > 0 && card('', el('h2', {}, L('Sedang disimpan', 'Saving for')), el('ul', { className: 'list' }, trips.map(v => el('li', { className: 'trip-baris' }, el('span', { className: 'grow' }, el('span', {}, v.n), v.l.map(y => el('span', { className: 'muted' }, L(`${rm(y.c)} setiap Ahad, ${tahun(y.d)} hingga ${tahun(y.to)}`, `${rm(y.c)} every Sunday, ${tahun(y.d)} to ${tahun(y.to)}`))),
      v.r.l > 0 && lebihan(v.r.d, v.r.to) > 0 && el('span', { className: 'muted' }, L('Campur lebihan bajet setiap minggu', 'Plus the spare budget each week')),
      behind(v.g, t) > 0 && el('span', { className: 'bad' }, L(`Ketinggalan ${rm(behind(v.g, t))}`, `${rm(behind(v.g, t))} behind`))), el('div', { className: 'wrap' }, C.goals[v.g] && btn(behind(v.g, t) ? L('Kira semula', 'Work it out again') : L('Ubah', 'Edit'), () => replan(v.g), 'text', { 'data-k': 'kira' + v.g, 'aria-label': L('Ubah plan ', 'Edit plan for ') + v.n }), btn(L('Henti', 'Stop'), () => confirmPlan(L('Henti simpan untuk ', 'Stop saving for ') + v.n, [L('Pindahan setiap Ahad berhenti dan bajet balik macam sebelum trip. Tabung dan duit yang dah disimpan kekal.', 'The Sunday transfer stops and your budget goes back to what it was before the trip. The jar and money already saved stay.')], w => cabut(w, v.g, t), L('Simpanan mingguan dihentikan.', 'Weekly saving stopped.')), 'text', { 'data-k': 'henti' + v.g, 'aria-label': L('Henti simpan untuk ', 'Stop saving for ') + v.n }))))),
      p('muted', L('Setiap Ahad, pindahkan jumlah ini ke Kunci, kemudian masukkan ke tabung bersama lebihan minggu lepas kalau ada. Kalau tak sempat pindah, betulkan baki di Isi baki dahulu.', 'Every Sunday, move this amount to Locked, then add it to the jar with last week\'s spare if any. If you missed a transfer, correct it in Set balance first.'))),
    card('', head(L('Bajet seminggu', 'Weekly budget'), change(budgetForm, 'u-bajet', L('Ubah bajet seminggu', 'Change weekly budget'))), money(now), steps.map(v => p('muted', L(`${rm(v.b)} mulai ${tahun(v.d)}`, `${rm(v.b)} from ${tahun(v.d)}`)))),
    card('', head(L('Had amaran Simpanan', 'Savings warning limit'), change(limitForm, 'u-had', L('Ubah had amaran', 'Change the warning limit'))), money(LOW)),
    card('', head(L('Tempoh plan', 'Plan length'), btn(L('Sambung', 'Extend'), longerForm, 'btn small ghost', { 'data-k': 'u-tamat' })), p('', L(`Sampai ${tahun(END)}`, `Until ${tahun(END)}`)), t >= END && p('muted', L('Plan dah tamat. Selepas sambung, isi baki sebenar supaya kiraan betul.', 'The plan has ended. After extending, set your real balances so the numbers are right.')))),
  el('div', { className: 'grid' },
    card('', head(L('Bil', 'Bills'), btn(L('Tambah', 'Add'), () => txForm('bil'), 'btn small ghost', { 'data-k': 't-bil', 'aria-label': L('Tambah bil', 'Add a bill') })), list('bil')),
    card('', head(L('Duit masuk', 'Income'), btn(L('Tambah', 'Add'), () => txForm('elaun'), 'btn small ghost', { 'data-k': 't-masuk', 'aria-label': L('Tambah duit masuk', 'Add income') })), list('elaun')),
    Object.keys(u).length > 0 && card('', p('muted', L('Plan asal kau masih disimpan.', 'Your original plan is still saved.')), btn(L('Pulihkan plan asal', 'Restore the original plan'), resetForm, 'text', { 'data-k': 'u-asal' }))));
}
