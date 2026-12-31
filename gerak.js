'use strict';
// Gerakan: hanya selepas pengguna menekan sesuatu, dan hanya menunjukkan apa yang berubah.
// Angka dan data sentiasa sudah betul sebelum gerakan bermula. Tiada gerakan bila app dibuka, sync, atau "kurang gerakan" dihidupkan.
const Gerak = (() => {
  const OUT = 'cubic-bezier(.2, 0, 0, 1)', INOUT = 'cubic-bezier(.77, 0, .175, 1)', ORDER = ['utama', 'belanja', 'bil', 'tabung', 'cabaran', 'ubah', 'data'];
  let acted = -1e9;
  for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, () => { acted = performance.now(); }, true);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), on = () => !calm.matches && performance.now() - acted < 1000;
  const go = (n, from, to, duration = 200, more = {}) => n?.animate([from, to], { duration, easing: OUT, fill: 'backwards', ...more });
  const each = (root, q, fn) => root.querySelectorAll(q).forEach(fn);
  const rowKey = li => li.dataset.k || li.querySelector('[data-k]')?.dataset.k;
  const sub = () => { const x = location.hash.split('/')[1]; return ['simpanan', 'kunci'].includes(x) ? x : ''; };
  function before(root = $('main')) {
    if (!on() || !root.firstChild) return null;
    const p = { page: shownPage, sub: root.dataset.sub || '', day, rows: new Map(), lists: new Set(), bars: new Map(), arcs: new Map(), nums: [], segs: new Map(), tracks: [] };
    each(root, '.list', ul => { p.lists.add(ul.previousElementSibling?.textContent || ''); const y = ul.getBoundingClientRect().top; for (const li of ul.children) { const k = rowKey(li); if (k) p.rows.set(k, li.getBoundingClientRect().top - y); } });
    each(root, '.bar button', b => p.bars.set(b.dataset.k, b.querySelector('.tiang i').getBoundingClientRect().height));
    each(root, '.donat circle[data-k]', c => p.arcs.set(c.dataset.k, [c.getAttribute('stroke-dasharray'), c.getAttribute('stroke-dashoffset')]));
    each(root, '.mod', m => { const a = m.querySelector('[aria-current], [aria-pressed=true]'); if (a) p.segs.set(m.getAttribute('aria-label'), a.getBoundingClientRect().left - m.getBoundingClientRect().left); });
    p.nums = [...root.querySelectorAll('.num')].map(n => n.textContent);
    p.tracks = [...root.querySelectorAll('.track i')].map(i => parseFloat(i.style.width));
    return p;
  }
  function segment(root, p) {
    each(root, '.mod', m => {
      const a = m.querySelector('[aria-current], [aria-pressed=true]'), was = p.segs.get(m.getAttribute('aria-label'));
      const dx = a && was != null ? was - (a.getBoundingClientRect().left - m.getBoundingClientRect().left) : 0;
      if (Math.abs(dx) <= 1) return;
      go(a, { transform: `translateX(${dx}px)` }, { transform: 'none' }, 220, { pseudoElement: '::before', easing: INOUT });
      // Warna huruf bertukar serentak dengan pil, supaya kedua-duanya sentiasa boleh dibaca.
      const x = m.getBoundingClientRect().left + was, old = [...m.children].find(n => Math.abs(n.getBoundingClientRect().left - x) < 2), c = getComputedStyle(a).color, d = old && getComputedStyle(old).color;
      if (old) { go(a, { color: d }, { color: c }, 220, { easing: INOUT }); go(old, { color: c }, { color: d }, 220, { easing: INOUT }); }
    });
  }
  // Donat dan bar bertukar daripada nilai lama kepada nilai baru. Bila halaman baru dibuka, ia tumbuh dari kosong.
  function charts(root, p, fresh) {
    each(root, '.donat circle[data-k]', c => {
      const [d0, o0] = (!fresh && p.arcs.get(c.dataset.k)) || ['0 100', fresh ? 0 : c.getAttribute('stroke-dashoffset')], d1 = c.getAttribute('stroke-dasharray'), o1 = c.getAttribute('stroke-dashoffset');
      if (d0 !== d1 || o0 !== o1) go(c, { strokeDasharray: d0, strokeDashoffset: o0 }, { strokeDasharray: d1, strokeDashoffset: o1 }, fresh ? 420 : 320);
    });
    each(root, '.bar button', (b, i) => {
      const bar = b.querySelector('.tiang i'), h = bar.getBoundingClientRect().height, was = fresh ? 0 : p.bars.get(b.dataset.k), wait = fresh ? i * 30 : 0;
      if (h && was !== undefined && Math.abs(was - h) > 1) { go(bar, { transform: `scaleY(${was / h})` }, { transform: 'none' }, 300, { delay: wait }); }
      const tip = b.querySelector('em');
      if (tip) go(tip, { opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }, 180, { delay: wait });
    });
  }
  function after(p, root = $('main')) {
    root.dataset.sub = sub();
    if (!p) return;
    const page = p.page !== shownPage, seg = !page && p.sub !== root.dataset.sub, body = root.firstElementChild;
    segment(root, p);
    if (page || seg) {
      const dir = page ? Math.sign(ORDER.indexOf(shownPage) - ORDER.indexOf(p.page)) : ['', 'simpanan', 'kunci'].indexOf(root.dataset.sub) > ['', 'simpanan', 'kunci'].indexOf(p.sub) ? 1 : -1;
      const from = { opacity: 0, transform: `translateX(${dir * 16}px)` }, to = { opacity: 1, transform: 'none' };
      if (page) { go(body, from, to); go(document.querySelector('#nav a[aria-current] svg'), { transform: 'scale(.8)' }, { transform: 'none' }); }
      else [...body.children].slice(1).forEach(n => go(n, from, to));
      charts(root, p, true);
      if (page) each(root, '.cair', c => go(c, { transform: 'translateY(74px)' }, { transform: 'none' }, 420));
      return;
    }
    charts(root, p, false);
    each(root, '.track i', (i, n) => { const a = p.tracks[n], b = parseFloat(i.style.width); if (p.day === day && a != null && b && a !== b) go(i, { transform: `scaleX(${a / b})` }, { transform: 'none' }, 320); });
    if (p.day === day) each(root, '.num', (n, i) => { if (p.nums[i] != null && p.nums[i] !== n.textContent) go(n, { opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }); });
    // Baris baru masuk, baris lain bergerak ke tempatnya. Hanya yang ada di skrin.
    each(root, '.list', ul => {
      const y = ul.getBoundingClientRect().top;
      for (const li of ul.children) {
        const k = rowKey(li), r = li.getBoundingClientRect(); if (!k || r.bottom < 0 || r.top > innerHeight) continue;
        const was = p.rows.get(k);
        if (was == null) go(li, { opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }, 220);
        else if (Math.abs(was - (r.top - y)) > 1) go(li, { transform: `translateY(${was - (r.top - y)}px)` }, { transform: 'none' }, 240);
      }
    });
  }
  // Ralat borang: gegar kecil sekali pada medan yang salah.
  const shake = n => { if (on()) n?.animate({ transform: ['none', 'translateX(-5px)', 'translateX(4px)', 'translateX(-2px)', 'none'] }, { duration: 240, easing: 'ease-out' }); };
  const slide = (n, dir) => { if (on() && dir) go(n, { opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }); };
  // Kad utama ikut jari semasa leret, dan balik ke tempatnya kalau leretan pendek.
  function drag(stage, pick) {
    let x0 = null, y0 = 0;
    const back = dx => { const s = stage.firstElementChild; if (!s) return; s.style.transform = ''; if (dx && !calm.matches) go(s, { transform: `translateX(${dx}px)` }, { transform: 'none' }); };
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
    stage.addEventListener('pointermove', e => { if (x0 == null || calm.matches) return; if (!e.buttons) { x0 = null; return back(0); } const dx = e.clientX - x0; if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) stage.firstElementChild.style.transform = `translateX(${dx * .4}px)`; });
    stage.addEventListener('pointercancel', () => { x0 = null; back(0); });
    stage.addEventListener('pointerleave', () => { if (x0 != null) { x0 = null; back(0); } });
    stage.addEventListener('pointerup', e => { const dx = x0 == null ? 0 : e.clientX - x0; x0 = null; back(Math.abs(dx) > 8 ? dx * .4 : 0); if (Math.abs(dx) > 50) pick(-Math.sign(dx)); });
  }
  return { before, after, shake, slide, segment, drag };
})();
