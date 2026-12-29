'use strict';
// Bahasa paparan: L('Melayu', 'English') pulangkan teks ikut pilihan. Hanya paparan yang bertukar.
// Data, kiraan, nama bil dan nota yang ditaip pengguna kekal seperti asal.
const LKEY = 'plan-simpanan-bahasa';
let EN = false;
const L = (ms, en) => EN ? en : ms;
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const TEKS = {
  ms: { days: [...DAYS], months: [...MONTHS], bulan: [...BULAN], cats: { ...CATS }, duels: structuredClone(DUELS) },
  en: {
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    bulan: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    cats: { makan: 'Food', minum: 'Drinks', minyak: 'Petrol', kedai: 'Shopping', hiburan: 'Fun', lain: 'Other' },
    duels: {
      tiga: { n: '3 no-spend days', how: 'Mark 3 days when you spend nothing at all.' },
      enam: { n: 'RM60 week', how: 'Spend at most RM60.00 until Saturday.' },
      catat: { n: 'Log every day', how: 'Log spending or mark no spending, every day.' },
      tabung: { n: 'Fill a jar', how: 'Put money into any jar this week.' },
    },
  },
};
const PELEKAT_EN = {
  mula: { n: 'First entry', how: 'Log one expense.' }, daun: { n: 'Three quiet days', how: 'Collect 3 no-spend days.' },
  bajet: { n: 'Under budget', how: 'Finish a week without going over budget.' }, api: { n: 'Four in a row', how: '4 weeks in a row under budget.' },
  balang: { n: 'Full jar', how: 'Reach the target of one jar.' }, jam: { n: 'Patient', how: 'Cancel one item on your want-to-buy list.' },
  piala: { n: 'Weekly champion', how: 'Win one weekly challenge.' }, resit: { n: 'Bills done', how: "Pay all of this month's bills." },
};
const pelekat = t => badges(t).map(b => EN ? { ...b, ...PELEKAT_EN[b.id] } : b);
// Mesej daripada fail kiraan dan sync, yang ditulis dalam Bahasa Melayu.
const mesej = s => !EN ? s : { 'Tulis jumlah macam 60 atau 60.50.': 'Write an amount like 60 or 60.50.', 'Peranti ini ada data akaun lain. Log masuk dengan akaun yang sama.': 'This device has data from another account. Log in with the same account.' }[s]
  || s.replace(/^Jumlah terlalu besar\. Paling banyak (.+)\.$/, 'That amount is too large. The most is $1.').replace(/^Ralat (\d+)$/, 'Error $1');
// Nota belanja. Catatan "jumlah lama" ditulis oleh app, jadi ia boleh diterjemah. Nota pengguna tidak.
const nota = x => x.b ? L(x.n, 'Amount entered earlier') : x.n;
function setLang(k) {
  EN = k === 'en';
  const x = TEKS[EN ? 'en' : 'ms'];
  DAYS.splice(0, 7, ...x.days); MONTHS.splice(0, 12, ...x.months); BULAN.splice(0, 12, ...x.bulan);
  Object.assign(CATS, x.cats);
  for (const d in DUELS) Object.assign(DUELS[d], x.duels[d]);
  document.documentElement.lang = EN ? 'en' : 'ms';
  document.getElementById('nostore').textContent = L('Pelayar ini tak benarkan data disimpan. Apa yang diisi akan hilang bila halaman ditutup.', 'This browser does not allow data to be saved. What you enter will be lost when the page is closed.');
  document.querySelector('.skip').textContent = L('Terus ke kandungan', 'Skip to content');
  document.getElementById('nav').setAttribute('aria-label', L('Halaman', 'Pages'));
}
try { setLang(localStorage.getItem(LKEY)); } catch { setLang('ms'); }
