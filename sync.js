'use strict';
// Sync antara peranti. Setiap rekod dihantar berasingan; perubahan paling baru menang.
// Aktif hanya bila config.js menetapkan window.SYNC = { url, key }.
const SKEY = 'plan-simpanan-sync', AKEY = 'plan-simpanan-akaun';
const readJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let M = readJSON(SKEY) || { cursor: '', recs: {} };   // recs: {kunci:{h: isi atau null, t: masa ubah, dirty}}
let auth = readJSON(AKEY);   // {uid, email, access, refresh, exp}
// Susunan medan tetap: jsonb di pelayan menyusun semula medan, jadi perbandingan teks biasa tak boleh dipercayai.
const canon = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
const syncOn = () => !!window.SYNC;

function flatten() {
  const f = {};
  if (window.PLAN_SAYA) f.plan = ASAL;
  for (const k in S.paid) f['paid/' + k] = S.paid[k];
  for (const k in S.weeks) f['week/' + k] = S.weeks[k];
  for (const r of S.recs) f[`rec/${r.date}/${r.at}`] = r;
  for (const p of PARTS) for (const k in C[p]) f[p + '/' + k] = C[p][k];
  return f;
}
function rebuild() {
  const s = empty(), c = emptyC();
  for (const [k, r] of Object.entries(M.recs)) {
    if (r.h == null) continue;
    const i = k.indexOf('/'), part = k.slice(0, i), id = k.slice(i + 1), v = JSON.parse(r.h);
    if (part === 'paid') s.paid[id] = v;
    else if (part === 'week') s.weeks[id] = v;
    else if (part === 'rec') s.recs.push(v);
    else if (PARTS.includes(part)) c[part][id] = v;
  }
  C = cleanC(c); pasang(C.ubah); S = clean(s);   // bil dalam S disemak dengan plan yang dah diubah
  // Dua peranti boleh menambah belanja pada minggu yang sama: jumlah minggu ikut semua catatan.
  for (const w of PLAN.weeks) if (weekSpends(w).length) setWeek(w);
  // Rekod yang tak difahami peranti ini dibiarkan, jangan sesekali dianggap dipadam.
  const f = flatten();
  for (const k in M.recs) if (M.recs[k].h != null) k in f ? delete M.recs[k].skip : M.recs[k].skip = 1;
}
// Bandingkan data sekarang dengan yang terakhir direkod, tanda apa yang berubah.
function touch() {
  const f = flatten(), first = !Object.keys(M.recs).length, now = Date.now();
  for (const k in f) {
    const h = canon(f[k]);
    if (M.recs[k]?.h !== h) M.recs[k] = { h, t: first ? 1 : now, dirty: 1 };
  }
  for (const k in M.recs) if (!(k in f) && M.recs[k].h != null && k !== 'plan' && !M.recs[k].skip) M.recs[k] = { h: null, t: now, dirty: 1 };
  keepMeta();
}
const keepMeta = () => localStorage.setItem(SKEY, JSON.stringify(M));
const keepAuth = a => { auth = a; a ? localStorage.setItem(AKEY, JSON.stringify(a)) : localStorage.removeItem(AKEY); };

async function call(path, opt = {}, token) {
  const r = await fetch(window.SYNC.url + path, { ...opt, headers: { apikey: window.SYNC.key, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...opt.headers } });
  const body = await r.text();
  let data = null;
  try { data = body ? JSON.parse(body) : null; } catch { /* bukan JSON */ }
  if (!r.ok) throw Object.assign(new Error(data?.msg || data?.message || data?.error_description || 'Ralat ' + r.status), { status: r.status, code: data?.error_code });
  return data;
}
function takeSession(d) {
  if (!d?.access_token) return false;
  if (M.uid && M.uid !== d.user.id) throw new Error('Peranti ini ada data akaun lain. Log masuk dengan akaun yang sama.');
  M.uid = d.user.id;
  keepAuth({ uid: d.user.id, email: d.user.email, access: d.access_token, refresh: d.refresh_token, exp: Date.now() + (d.expires_in - 60) * 1000 });
  return true;
}
const signIn = async (email, password) => takeSession(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }));
const signUp = async (email, password) => takeSession(await call('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) }));
async function signOut() { const a = auth; keepAuth(null); try { await call('/auth/v1/logout', { method: 'POST' }, a.access); } catch { /* sesi di peranti ini dah tamat */ } }
async function token() {
  if (Date.now() > auth.exp) {
    try { takeSession(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: auth.refresh }) })); }
    catch (e) { if (e.status === 400 || e.status === 401) keepAuth(null); throw e; }
  }
  return auth.access;
}
// Pulangkan {changed, plan}: data tempatan berubah, atau plan baru diterima.
async function syncOnce() {
  touch();
  const k = await token(), out = { changed: false, plan: false };
  // Ubahan plan yang diterima semasa peranti ini masih guna versi lama.
  if (Object.entries(M.recs).some(([id, r]) => r.skip && r.h != null && id.startsWith('ubah/') && VALID.ubah(JSON.parse(r.h), id.slice(5)))) out.changed = true;
  for (let from = 0; ; from += 1000) {
    const q = M.cursor ? `&updated_at=gte.${encodeURIComponent(M.cursor)}` : '';
    const rows = await call(`/rest/v1/rekod?select=k,v,t,updated_at&order=updated_at,k&limit=1000&offset=${from}${q}`, {}, k);
    for (const r of rows) {
      const mine = M.recs[r.k], h = r.v == null ? null : canon(r.v);
      if (mine && (mine.t > r.t || (mine.t === r.t && mine.h === h))) continue;   // masa sama, isi berbeza: ikut pelayan
      if (r.k === 'plan') { if (window.PLAN_SAYA) continue; localStorage.setItem(PLAN_KEY, h); out.plan = out.plan || canon(ASAL) !== h; }
      else out.changed = true;
      M.recs[r.k] = { h, t: r.t };
    }
    if (rows.length) M.next = rows[rows.length - 1].updated_at;
    if (rows.length < 1000) break;
  }
  // Plan baru: rekod lain tak boleh dibaca dengan plan lama. Mula semula selepas halaman dimuat semula.
  if (out.plan) { M = { cursor: '', recs: {}, uid: M.uid }; keepMeta(); return out; }
  if (M.next) { M.cursor = M.next; delete M.next; }
  if (out.changed) { rebuild(); touch(); }
  const dirty = Object.entries(M.recs).filter(([, r]) => r.dirty);
  if (dirty.length) {
    await call('/rest/v1/rekod?on_conflict=user_id,k', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(dirty.map(([key, r]) => ({ user_id: auth.uid, k: key, v: r.h == null ? null : JSON.parse(r.h), t: r.t }))) }, k);
    for (const [key, r] of dirty) if (M.recs[key] === r) delete r.dirty;
  }
  keepMeta();
  return out;
}
