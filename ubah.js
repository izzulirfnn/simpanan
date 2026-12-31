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
function extendForm(d, next, ok) {
  const rows = monthly(C.ubah), u = salin(C.ubah), end = satOf(d);
  if (!rows.length) { extend(u, d); return next(u); }
  ask({ title: L(`Sambung plan sampai ${tahun(end)}`, `Extend the plan to ${tahun(end)}`), ok, note: L(`Plan sekarang tamat ${tahun(END)}. Semak jumlah setiap bulan selepas itu. Kosongkan yang dah tak ada.`, `Your plan ends on ${tahun(END)}. Check the monthly amounts after that. Clear any that no longer apply.`),
    fields: rows.map((r, i) => ({ id: 'r' + i, label: r.k === 'bil' ? r.n : L(`${r.n} (duit masuk)`, `${r.n} (income)`), type: 'rm', optional: true, zero: true, value: r.same ? berapa(r.c) : '', hint: r.same ? L(`Setiap ${+r.day.slice(8)} hb`, `Day ${+r.day.slice(8)} of each month`) : L(`Jumlahnya berubah setiap bulan, terakhir ${rm(r.c)}. Kosong bermaksud dah habis.`, `The amount changed each month, last ${rm(r.c)}. Empty means it is finished.`) })),
    go: v => { extend(u, d, rows.map((r, i) => ({ ...r, c: v['r' + i] }))); next(u); } });
}
const longerForm = () => ask({ title: L('Sambung plan', 'Extend the plan'), ok: L('Seterusnya', 'Next'), note: L(`Plan sekarang tamat ${tahun(END)}.`, `Your plan ends on ${tahun(END)}.`), fields: [{ id: 'd', label: L('Sambung sampai', 'Extend until'), type: 'date', min: addDays(END, 1), maxDate: addDays(ASAL.end, 1000) }],
  go: v => extendForm(v.d, u => confirmPlan(L('Sambung plan', 'Extend the plan'), [L(`Plan bersambung sampai ${tahun(satOf(v.d))}.`, `The plan continues until ${tahun(satOf(v.d))}.`)], w => { for (const k in w) delete w[k]; Object.assign(w, u); }, L('Plan disambung.', 'Plan extended.')), L('Tengok kesan', 'See the effect')) });
const resetForm = () => confirmPlan(L('Pulihkan plan asal', 'Restore the original plan'), [L('Bajet, bil, duit masuk dan had yang diubah balik kepada asal mulai hari ini. Bil yang dah dibayar, minggu lepas dan tabung tak disentuh.', 'Changed budget, bills, income and limit go back to the original from today. Paid bills, past weeks and jars are not touched.')], u => resetPlan(u, today()), L('Plan asal dipulihkan.', 'Original plan restored.'));

/* ---------- Trip ---------- */
function tripForm(v = {}) {
  const t = today(), free = Math.max(0, freeKunci(t)), now = budgetAt(nextSunday(t));
  if (t < PLAN.first) return toast(L(`Plan bermula ${dm(PLAN.first)}.`, `The plan starts on ${dm(PLAN.first)}.`));
  ask({ title: L('Rancang trip', 'Plan a trip'), ok: L('Kira pilihan', 'Work out options'), note: L('Boleh juga untuk apa-apa sasaran besar. Bajet kau belum berubah.', 'Works for any big goal too. Your budget does not change yet.'), fields: [
    { id: 'n', label: L('Ke mana atau untuk apa', 'Where to, or what for'), type: 'text', value: v.n },
    { id: 'c', label: L('Jumlah kos', 'Total cost'), type: 'rm', value: v.c && berapa(v.c) },
    { id: 'd', label: L('Duit perlu cukup sebelum', 'Money needed by'), type: 'date', value: v.d, min: addDays(nextSunday(t), 1), maxDate: addDays(t, 900) },
    { id: 'g', label: L('Guna duit Kunci (boleh kosong)', 'Use Locked money (optional)'), type: 'rm', optional: true, zero: true, value: v.g ? berapa(v.g) : '', hint: L(`Yang belum ditanda untuk tabung: ${rm(free)}.`, `Not set aside for a jar: ${rm(free)}.`) },
    { id: 'f', label: L('Bajet paling rendah kau sanggup seminggu', 'Lowest weekly budget you can live with'), type: 'rm', value: berapa(v.f || Math.round(now / 200) * 100), hint: L(`Sekarang ${rm(now)}. App tak akan cadang kurang daripada ini.`, `Now ${rm(now)}. The app will not suggest less than this.`) }],
    go: x => {
      const g = x.g || 0;
      if (g > free) return { g: L(`Paling banyak ${rm(free)}.`, `The most is ${rm(free)}.`) };
      if (g >= x.c) return { g: L('Duit Kunci dah cukup. Buat tabung biasa sahaja.', 'Locked money already covers it. Just make a normal jar.') };
      const trip = { ...x, g, id: uid() };
      if (x.d > END) extendForm(x.d, u => tripResult(trip, u), L('Kira pilihan', 'Work out options'));
      else tripResult(trip, salin(C.ubah));
    } });
}
function tripResult(trip, u0) {
  const t = today(), r = tripPlans(u0, trip, t), low = outlook(u0, t).low;
  const name = (x, i) => x.b === r.now ? L('Kekalkan bajet', 'Keep the budget') : r.ok ? i === 0 ? L('Cukup-cukup', 'Just enough') : x.short ? L('Lebih longgar', 'Looser') : L('Lebih ketat', 'Tighter') : i === 0 ? L('Paling ketat', 'Tightest') : L('Sederhana', 'Middle');
  const later = !r.ok && u0.tamat ? laterDate(u0, trip, t) : null;
  const pick = x => { shut(); commit(() => {
    C.ubah = x.u; C.goals[trip.id] = { n: trip.n, c: trip.c, by: trip.d, at: Date.now() };
    if (trip.g) C.adds[uid()] = { g: trip.id, c: trip.g, d: t, at: Date.now() };
  }, L(`${trip.n} masuk dalam plan.`, `${trip.n} is in your plan.`)); };
  open(el('div', { className: 'pop' }, dialogHead(trip.n), p('', L(`${rm(trip.c)} sebelum ${tahun(trip.d)}`, `${rm(trip.c)} by ${tahun(trip.d)}`) + (trip.g ? L(`, ${rm(trip.g)} daripadanya dari Kunci.`, `, ${rm(trip.g)} of it from Locked.`) : '.')),
    !r.ok && el('div', { className: 'kesan' }, el('h3', { className: 'bad' }, L(`Belum cukup walaupun bajet ${rm(r.best.b)}`, `Not enough even at ${rm(r.best.b)} a week`)), p('', L(`Dengan bajet itu kau kumpul ${rm(r.best.fund)}, kurang ${rm(r.best.short)}.`, `At that budget you collect ${rm(r.best.fund)}, ${rm(r.best.short)} short.`)),
      p('muted', later ? L(`Dengan bajet ${rm(r.best.b)}, duit cukup kalau trip pada ${tahun(later)}.`, `At ${rm(r.best.b)} a week, you would have enough by ${tahun(later)}.`) : L('Cuba kos lebih rendah, tarikh lebih lewat, atau tambah duit Kunci.', 'Try a lower cost, a later date, or more Locked money.'))),
    el('ul', { className: 'pilihan' }, r.plans.map((x, i) => el('li', {}, el('div', { className: 'row' }, el('h3', {}, name(x, i)), el('b', { className: x.short ? 'bad' : 'cop' }, x.short ? L(`Kurang ${rm(x.short)}`, `${rm(x.short)} short`) : L('Cukup', 'Enough'))),
      el('dl', {}, el('dt', {}, L('Boleh pakai seminggu', 'To spend each week')), el('dd', {}, el('b', {}, rm(x.b))), x.parts.map((y, j) => [el('dt', {}, j ? L(`Mulai ${tahun(y.d)}, setiap Ahad`, `From ${tahun(y.d)}, every Sunday`) : L('Simpan setiap Ahad', 'Save every Sunday')), el('dd', {}, el('b', {}, rm(y.s)), L(`, ${y.n} kali`, `, ${many(y.n, 'time')}`))]), x.min && el('dt', {}, L('Simpanan paling rendah', 'Lowest Savings')), x.min && el('dd', { className: x.min.v < low ? 'bad' : '' }, lowText(x.min))),
      x.fund > 0 ? btn(L('Guna pilihan ini', 'Use this option'), () => pick(x), 'btn small' + (i ? ' ghost' : ''), { 'data-k': 'guna' + i, 'aria-label': L(`Guna pilihan ${name(x, i)}, ${rm(x.b)} seminggu`, `Use ${name(x, i)}, ${rm(x.b)} a week`) }) : p('muted', L('Tiada lebihan untuk disimpan dengan bajet ini.', 'Nothing left to save with this budget.'))))),
    p('muted', L(`Kiraan mengekalkan Simpanan atas had ${rm(low)} kalau boleh. Baki bajet yang tak diguna tak dikira, jadi itu lebihan untuk kau.`, `This keeps Savings above your ${rm(low)} limit where possible. Unspent budget is not counted, so that is extra for you.`)),
    btn(L('Ubah butiran trip', 'Change trip details'), () => tripForm(trip), 'btn ghost', { 'data-k': 'trip-ubah' })));
}

/* ---------- Halaman ---------- */
function viewPlan(t) {
  const u = C.ubah, from = nextSunday(t), now = budgetAt(t < PLAN.first ? PLAN.first : t), steps = Object.values(u).filter(v => v.t === 'bajet' && v.d >= from).sort((a, b) => a.d < b.d ? -1 : 1);
  const save = Object.values(u).filter(v => v.t === 'simpan' && v.to >= from).sort((a, b) => a.d < b.d ? -1 : 1), trips = [...new Set(save.map(v => v.g))].map(g => save.filter(v => v.g === g)), rows = semua(u).filter(x => x.d <= END);
  // Satu baris untuk setiap siri: yang seterusnya sahaja, supaya senarai kekal pendek.
  const list = k => {
    const seen = new Map();
    for (const x of rows.filter(x => x.k === k && !locked(x, t)).sort((a, b) => a.d < b.d ? -1 : 1)) seen.has(x.sr) ? seen.get(x.sr).more++ : seen.set(x.sr, { x, more: 0 });
    return seen.size ? el('ul', { className: 'list' }, [...seen.values()].map(({ x, more }) => el('li', { 'data-k': 'ub' + x.sr }, el('span', { className: 'grow' }, el('span', {}, x.n), el('span', { className: 'muted' }, tahun(x.d) + (more ? L(`, dan ${more} lagi`, `, and ${more} more`) : ''))), el('span', { className: 'amt' }, rm(Math.abs(x.c))), btn(L('Ubah', 'Edit'), () => txForm(k, x), 'text', { 'data-k': 'ubah' + x.id, 'aria-label': L('Ubah ', 'Edit ') + x.n })))) : p('muted', k === 'bil' ? L('Tiada bil akan datang.', 'No upcoming bills.') : L('Tiada duit masuk akan datang.', 'No upcoming income.'));
  };
  const change = (fn, k, label) => btn(L('Ubah', 'Change'), fn, 'btn small ghost', { 'data-k': k, 'aria-label': label });
  return el('div', { className: 'grid two' }, el('div', { className: 'grid' },
    el('section', { className: 'hero penuh' }, el('h2', {}, L('Ada trip atau benda besar?', 'A trip or something big?')), p('gap2', L('Isi kos dan tarikh. App kira berapa boleh pakai dan simpan setiap minggu.', 'Enter the cost and date. The app works out what you can spend and save each week.')), btn(L('Rancang trip', 'Plan a trip'), () => tripForm(), 'btn', { 'data-k': 'trip' })),
    save.length > 0 && card('', el('h2', {}, L('Sedang disimpan', 'Saving for')), el('ul', { className: 'list' }, trips.map(([v, ...more]) => el('li', {}, el('span', { className: 'grow' }, el('span', {}, v.n), [v, ...more].map(y => el('span', { className: 'muted' }, L(`${rm(y.c)} setiap Ahad, ${tahun(y.d)} hingga ${tahun(y.to)}`, `${rm(y.c)} every Sunday, ${tahun(y.d)} to ${tahun(y.to)}`)))),
      btn(L('Henti', 'Stop'), () => confirmPlan(L('Henti simpan untuk ', 'Stop saving for ') + v.n, [L('Pindahan setiap Ahad berhenti. Tabung, duit yang dah disimpan dan bajet seminggu kekal.', 'The Sunday transfer stops. The jar, money already saved and weekly budget stay.')], w => stopTrip(w, v.g, t), L('Simpanan mingguan dihentikan.', 'Weekly saving stopped.')), 'text', { 'data-k': 'henti' + v.g, 'aria-label': L('Henti simpan untuk ', 'Stop saving for ') + v.n })))),
      p('muted', L('Pindahkan jumlah ini ke Kunci setiap Ahad, kemudian tekan Masukkan dalam Tabung.', 'Move this amount to Locked every Sunday, then tap Add money in Jars.'))),
    card('', head(L('Bajet seminggu', 'Weekly budget'), change(budgetForm, 'u-bajet', L('Ubah bajet seminggu', 'Change weekly budget'))), money(now), steps.map(v => p('muted', L(`${rm(v.b)} mulai ${tahun(v.d)}`, `${rm(v.b)} from ${tahun(v.d)}`)))),
    card('', head(L('Had amaran Simpanan', 'Savings warning limit'), change(limitForm, 'u-had', L('Ubah had amaran', 'Change the warning limit'))), money(LOW)),
    card('', head(L('Tempoh plan', 'Plan length'), btn(L('Sambung', 'Extend'), longerForm, 'btn small ghost', { 'data-k': 'u-tamat' })), p('', L(`Sampai ${tahun(END)}`, `Until ${tahun(END)}`)), t >= END && p('muted', L('Plan dah tamat. Selepas sambung, isi baki sebenar supaya kiraan betul.', 'The plan has ended. After extending, set your real balances so the numbers are right.')))),
  el('div', { className: 'grid' },
    card('', head(L('Bil', 'Bills'), btn(L('Tambah', 'Add'), () => txForm('bil'), 'btn small ghost', { 'data-k': 't-bil', 'aria-label': L('Tambah bil', 'Add a bill') })), list('bil')),
    card('', head(L('Duit masuk', 'Income'), btn(L('Tambah', 'Add'), () => txForm('elaun'), 'btn small ghost', { 'data-k': 't-masuk', 'aria-label': L('Tambah duit masuk', 'Add income') })), list('elaun')),
    Object.keys(u).length > 0 && card('', p('muted', L('Plan asal kau masih disimpan.', 'Your original plan is still saved.')), btn(L('Pulihkan plan asal', 'Restore the original plan'), resetForm, 'text', { 'data-k': 'u-asal' }))));
}
