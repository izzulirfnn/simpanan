'use strict';
// Baca teks notifikasi bank supaya borang Catat belanja terisi. Tiada apa disimpan atau dihantar dari sini.
const JENIS_KEDAI = {
  minyak: /petronas|petron|\bshell\b|caltex|\bbhp\b|\bsetel\b|minyak/i,
  minum: /tealive|zus\b|starbucks|coffee|kopi|chagee|gigi|luckin|\bteh\b|\btea\b/i,
  makan: /mcd|mcdonald|\bkfc\b|restoran|restaurant|\bnasi\b|mamak|foodpanda|grabfood|cafe|burger|pizza|warung|kitchen|bakery|\bmee\b|satay|catering/i,
  kedai: /speed ?mart|7[- ]?eleven|kk ?(super)?mart|family ?mart|mydin|lotus|\baeon\b|econsave|watsons|guardian|mr\.? ?diy|shopee|lazada|pasar ?raya|farmasi|pharmacy/i,
  hiburan: /\bgsc\b|\btgv\b|netflix|spotify|steam|cinema|youtube/i,
};
const WANG = '(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d{1,2})?';
// Nombor akaun, kad dan rujukan tak patut masuk nota.
const tutupNombor = s => s.replace(/[*xX•.]{2,}\s?\d{3,}/g, '').replace(/\d[\d -]{6,}\d/g, '').replace(/\s{2,}/g, ' ').trim();
function readNotice(raw) {
  let s = String(raw || '');
  try { s = decodeURIComponent(s); } catch { s = s.replace(/%20/g, ' '); }   // MacroDroid boleh hantar teks yang belum dikod
  if (!/\s/.test(s) && s.includes('+')) s = s.replace(/\+/g, ' ');
  s = s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (!s) return { no: L('Notifikasi itu kosong.', 'That notification is empty.') };
  if (/\b(tac|otp|secure ?tac)\b|one[- ]time|kod (pengesahan|keselamatan)|verification code|do not share|jangan kongsi/i.test(s)) return { no: L('Itu kod keselamatan bank, bukan belanja. Teksnya tak dibaca.', 'That is a bank security code, not spending. The text was not read.') };
  const text = tutupNombor(s);
  if (/\b(failed|declined|unsuccessful|rejected|not successful|gagal|ditolak|tidak berjaya|tak berjaya)\b/i.test(s)) return { no: L('Transaksi itu gagal, jadi tak perlu dicatat.', 'That transaction failed, so there is nothing to log.') };
  // Ambil jumlah pertama yang bukan baki, had atau caj.
  const re = new RegExp(`(?:\\b(?:RM|MYR)\\s*(${WANG})(?![.,]?\\d))|(?:(?<![\\d.,])(${WANG})\\s*(?:RM|MYR)\\b)`, 'gi');
  let hit;
  for (const m of s.matchAll(re)) {
    const c = parseRM(m[1] || m[2]), pre = s.slice(Math.max(0, m.index - 28), m.index);
    if (!c || c > MAX || /\b(balance|baki|available|limit|had|fee|caj|points?)\b[^.;,]*$/i.test(pre)) continue;
    hit = { c, end: m.index + m[0].length }; break;
  }
  if (!hit) return { no: L('Tak jumpa jumlah RM dalam notifikasi itu.', 'No RM amount found in that notification.'), text };
  const inn = /\b(credited|dikreditkan|refund(ed)?|bayaran balik|cashback)\b/i.test(s) || /\b(received|terima|diterima|menerima)\b.{0,60}\b(from|dari|daripada)\b/i.test(s);
  // Nama kedai: selepas "at", "to", "di", "kepada" dan sebagainya, sampai perkataan sambungan atau tanda baca.
  let n = '';
  const at = /(?:\b(?:at|to|kepada|di|ke|merchant|payee|peniaga|penerima)\b:?|@)\s*(.+?)(?=\s+(?:on|pada|via|using|with|from|dari|daripada|menggunakan|melalui|was|is|has|have|telah|berjaya|successful(?:ly)?|successfully|ref|reference|rujukan|dated|dengan|at|for|untuk|rm|myr|to|kepada)\b|\s*[;,(!|]|\.(?:\s|$)|\s+\d{1,2}[\/:-]\d|\s*$)/gi;
  for (const part of [s.slice(hit.end), s]) {
    for (const m of part.matchAll(at)) {
      const x = tutupNombor(m[1]).replace(/^[\s:.-]+|[\s:.-]+$/g, '');
      if (x.length < 2 || !/\p{L}/u.test(x) || /^(your|akaun|account|a\/c|acc|card|kad|bank|the|view|check|semak|lihat|anda|you|rm|myr)\b/i.test(x)) continue;
      n = x; break;
    }
    if (n) break;
  }
  if (n && n === n.toUpperCase() && n.length > 4) n = n.toLowerCase().replace(/(^|[\s(&-])\p{L}/gu, x => x.toUpperCase());
  return { c: hit.c, n: n.slice(0, 60), inn, text };
}
// Jenis: ikut catatan lama untuk nama sama, kemudian nama yang biasa. Kosong kalau tak pasti, supaya pengguna pilih sendiri.
function guessCat(n, text) {
  const old = n && Object.values(C.spends).filter(x => !x.b && x.n?.toLowerCase() === n.toLowerCase()).sort((a, b) => b.at - a.at)[0];
  return old ? old.k : Object.keys(JENIS_KEDAI).find(k => JENIS_KEDAI[k].test(n || text)) || '';
}
