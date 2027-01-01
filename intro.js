'use strict';
// Intro: hujan syiling, enam masuk ayam tabung makin laju, skrin penuh sikit-sikit, ayam melompat dan syiling memancut, kemudian terbuka ke app. Setiap kali app dibuka (pengguna minta, 2 Jan 2027).
// Hiasan sahaja: app dan data siap di belakangnya. Tekan di mana-mana atau apa-apa kekunci untuk langkau.
// Tak keluar bila "kurangkan gerakan" hidup, atau bila app dibuka terus ke satu halaman (contohnya borang dari notifikasi bank).
// Bunyi dijana di sini, tiada fail. Masa (ms) sama dengan gerakan. Kalau pelayar tak benarkan bunyi automatik, intro jalan senyap.
function mainBunyi(jatuh, akhir) {
  let c, tutup = false, keluar = null; const mula = performance.now();
  try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  const henti = () => { if (tutup) return; tutup = true; try { keluar?.gain.setTargetAtTime(0, c.currentTime, .03); } catch { /* dah senyap */ } setTimeout(() => c.close().catch(() => {}), 200); };
  const susun = () => {
    const lewat = (performance.now() - mula) / 1000, asal = c.currentTime - lewat, had = c.createDynamicsCompressor();
    keluar = c.createGain(); keluar.gain.value = .5; keluar.connect(had); had.connect(c.destination);
    // Satu nada: naik cepat, kemudian pudar. Nada yang masanya dah lepas dibuang supaya tak berbunyi serentak.
    const nada = (ms, f, kuat, lama, jenis = 'sine', f2 = 0) => {
      const t = asal + ms / 1000; if (t < c.currentTime) return;
      const o = c.createOscillator(), g = c.createGain(); o.type = jenis; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + lama * .6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + lama);
      o.connect(g); g.connect(keluar); o.start(t); o.stop(t + lama);
    };
    const ting = (ms, f, kuat) => { nada(ms, f, kuat, .22); nada(ms + 55, f * 1.335, kuat, .42); nada(ms + 55, f * 3.68, kuat * .18, .16); };
    const desir = (ms, lama, dari, ke, kuat) => {
      const t = asal + ms / 1000; if (t < c.currentTime) return;
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * lama), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = c.createBufferSource(), p = c.createBiquadFilter(), g = c.createGain(); n.buffer = b; p.type = 'lowpass'; p.frequency.setValueAtTime(dari, t); p.frequency.exponentialRampToValueAtTime(ke, t + lama);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + lama * .5); g.gain.linearRampToValueAtTime(0, t + lama);
      n.connect(p); p.connect(g); g.connect(keluar); n.start(t);
    };
    nada(60, 300, .16, .22, 'sine', 620);                                                           // ayam masuk
    jatuh.forEach((ms, i) => ting(ms, [784, 880, 1047, 1175, 1319, 1568][i], .2 + i * .02));          // syiling, makin tinggi
    desir(700, 1.3, 260, 900, .22);                                                                 // air naik
    nada(akhir + 110, 200, .3, .34, 'triangle', 640);                                                // lompat
    [523, 659, 784, 1047].forEach((f, i) => nada(akhir + 120 + i * 45, f, .13, 1.1, 'triangle'));     // kemuncak
    [2093, 2637, 2349, 3136, 2794].forEach((f, i) => nada(akhir + 240 + i * 85, f, .05, .3));         // syiling memancut
    nada(akhir + 600, 150, .4, .2, 'sine', 60);                                                      // mendarat
    desir(2400, .4, 1400, 300, .2); nada(2960, 520, .16, .12, 'sine', 980);                          // terbuka ke app
  };
  // Hanya susun bila bunyi betul-betul dibenarkan, dan bukan selepas intro habis atau dilangkau.
  const cuba = () => { if (!tutup && !keluar && c.state === 'running') susun(); };
  c.onstatechange = cuba; c.resume().then(cuba, () => {}); cuba();
  return { tutup: henti };
}
function mainIntro() {
  const TAMAT = 3100;
  let en = false, senyap = false;
  if (document.getElementById('intro') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { en = localStorage.getItem('plan-simpanan-bahasa') === 'en'; senyap = localStorage.getItem('plan-simpanan-bunyi') === 'tutup'; } catch { /* tiada storan */ }
  const box = document.createElement('div');
  box.id = 'intro'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `${'<i class="hujan"></i>'.repeat(14)}<div class="air"><svg viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0 20Q75 0 150 20T300 20T450 20T600 20T750 20T900 20T1050 20T1200 20V41H0Z"/></svg></div>
<div class="tengah"><i class="gelang"></i><i class="gelang"></i><i class="gelang"></i>${'<i class="pancut"></i>'.repeat(18)}<svg class="ayam" viewBox="72 68 380 380">
<g fill="#EDC57C">${'<circle class="duit" cx="216" cy="176" r="50"/>'.repeat(6)}</g>
<g class="badan"><g fill="#F0A583"><circle cx="306" cy="136" r="22"/><circle cx="340" cy="120" r="25"/><circle cx="374" cy="138" r="21"/><path d="M386 166L436 190L386 212Z"/><ellipse cx="394" cy="234" rx="15" ry="24"/></g>
<g fill="#FFFFFD"><path d="M104 160C152 172 178 240 234 240C272 240 288 214 288 182A52 52 0 0 1 392 182V276C392 352 338 398 256 398C164 398 104 332 104 240Z"/><path d="M200 390H312V420H200Z"/></g>
<circle cx="348" cy="178" r="16" fill="#174458"/><path fill="none" stroke="#174458" stroke-width="24" stroke-linecap="round" d="M176 300C192 346 252 350 278 306"/></g></svg>
<p><span>${en ? 'Save bit by bit,' : 'Simpan sikit-sikit,'}</span><span>${en ? 'watch it fill up.' : 'lama-lama penuh.'}</span></p></div>`;
  document.body.prepend(box);
  const q = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)], OUT = 'cubic-bezier(.2, 0, 0, 1)';
  const go = (e, frames, duration, delay = 0, easing = OUT) => e.animate(frames, { duration, delay, easing, fill: 'both' });
  const metas = [...document.querySelectorAll('meta[name=theme-color]')], warna = metas.map(m => m.content);
  const latar = getComputedStyle(box).backgroundColor; metas.forEach(m => { m.content = latar; });   // bar atas telefon ikut warna intro
  let siap = false, bunyi = null;
  const buang = () => { if (siap) return; siap = true; bunyi?.tutup(); box.remove(); metas.forEach((m, i) => { m.content = warna[i]; }); removeEventListener('keydown', langkau, true); removeEventListener('hashchange', langkau); };
  const langkau = () => { bunyi?.tutup(); go(box, [{ opacity: 1 }, { opacity: 0 }], 160); setTimeout(buang, 160); };
  box.addEventListener('pointerdown', langkau); addEventListener('keydown', langkau, true); addEventListener('hashchange', langkau);
  setTimeout(buang, TAMAT);   // tetap dibuang walaupun gerakan gagal

  const ayam = q('.ayam'), badan = q('.badan'), air = q('.air'), ombak = q('.air svg'), jatuh = [720, 950, 1140, 1300, 1430, 1540], paras = [86, 70, 52, 34, 16, -8], akhir = 1540;
  const r = ayam.getBoundingClientRect(), atas = Math.ceil((r.top + r.height) / r.width * 380);   // syiling bermula di luar skrin
  go(ayam, [{ opacity: 0, transform: 'translateY(24px) scale(.8)' }, { opacity: 1, transform: 'translateY(-6px) scale(1.05)', offset: .6 }, { opacity: 1, transform: 'none' }], 460);
  // Hujan di belakang air, jadi setiap syiling tenggelam bila sampai ke permukaan. Kedudukan tetap, bukan rawak.
  all('.hujan').forEach((h, i) => {
    const saiz = [26, 40, 18, 32, 22][i % 5], kiri = (i * 37 + 9) % 96;
    h.style.cssText = `left:${kiri}%;width:${saiz}px;height:${saiz}px`;
    go(h, [{ transform: `translateY(-${saiz + 8}px) rotateY(0)` }, { transform: `translateY(${innerHeight}px) rotateY(${i % 2 ? 540 : -720}deg)` }], 1500 - saiz * 14, 160 + i * 75, 'cubic-bezier(.4, 0, .9, .7)');
  });
  jatuh.forEach((t, i) => {
    const dalam = i === 5 ? 0 : 130;   // yang terakhir tinggal di atas badan, sama macam pada ikon
    go(all('.duit')[i], [{ transform: `translateY(${-atas}px)` }, { transform: `translateY(${dalam}px)` }], 320, t - 320, 'cubic-bezier(.5, 0, .9, .6)');
    badan.animate([{ transform: 'none' }, { transform: `scale(${1.05 + i * .012}, ${.93 - i * .012})`, offset: .3 }, { transform: 'scale(.98, 1.03)', offset: .65 }, { transform: 'none' }], { duration: 260, delay: t, easing: 'ease-out' });
    air.animate([{ transform: `translateY(${i ? paras[i - 1] : 104}%)` }, { transform: `translateY(${paras[i]}%)` }], { duration: 420, delay: t, easing: OUT, fill: i ? 'forwards' : 'both' });
    ombak.animate([{ scale: '1 1' }, { scale: '1 2.2', offset: .35 }, { scale: '1 1' }], { duration: 420, delay: t, easing: 'ease-out' });
  });
  go(ombak, [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], TAMAT, 0, 'linear');
  // Kemuncak: ayam melompat, syiling memancut dari belakangnya, gelang merebak.
  ayam.animate([{ transform: 'none', easing: OUT }, { transform: 'translateY(6px) scale(1.08, .88)', offset: .14, easing: OUT }, { transform: 'translateY(-34%) rotate(-9deg) scale(.96, 1.06)', offset: .46, easing: 'cubic-bezier(.5, 0, .9, .6)' }, { transform: 'translateY(4px) scale(1.12, .86)', offset: .78, easing: 'ease-out' }, { transform: 'translateY(-3px) scale(.98, 1.03)', offset: .9 }, { transform: 'none' }], { duration: 720, delay: akhir + 40 });
  all('.pancut').forEach((e, i) => {
    const sisi = i % 2 ? 1 : -1, jauh = sisi * (30 + (i * 53) % 170), tinggi = 130 + (i * 71) % 170, saiz = [16, 24, 12, 20][i % 4];
    e.style.cssText = `width:${saiz}px;height:${saiz}px`;
    e.animate([{ opacity: 1, transform: 'translate(0, 0) rotateY(0) scale(.6)', easing: 'cubic-bezier(.1, .6, .4, 1)' }, { opacity: 1, transform: `translate(${jauh * .6}px, ${-tinggi}px) rotateY(${sisi * 360}deg)`, offset: .42, easing: 'cubic-bezier(.5, 0, .9, .6)' }, { opacity: 1, transform: `translate(${jauh}px, ${innerHeight * .7}px) rotateY(${sisi * 900}deg)` }], { duration: 1050 + (i % 5) * 60, delay: akhir + 120 + (i % 6) * 25 });
  });
  all('.gelang').forEach((g, i) => g.animate([{ opacity: .8, transform: 'scale(.5)' }, { opacity: 0, transform: `scale(${2.6 + i * .5})` }], { duration: 800, delay: akhir + i * 130, easing: OUT }));
  const [satu, dua] = all('p span');
  go(satu, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 320, 520);
  go(dua, [{ opacity: 0, transform: 'translateY(18px) scale(.7)' }, { opacity: 1, transform: 'translateY(-4px) scale(1.1)', offset: .6 }, { opacity: 1, transform: 'none' }], 420, akhir + 60);
  // Skrin mengecil jadi bulatan di sekeliling ayam, terhenti sekejap, kemudian hilang ke dalamnya.
  const x = r.left + r.width / 2, y = r.top + r.height / 2, jauh = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))), bulat = Math.round(r.width * .68), c = (n, easing = 'ease-in-out') => ({ clipPath: `circle(${n}px at ${x}px ${y}px)`, easing });
  if (!senyap) bunyi = mainBunyi(jatuh, akhir);
  go(q('p'), [{ opacity: 1 }, { opacity: 0 }], 160, 2380, 'ease-out');
  go(box, [c(jauh, 'cubic-bezier(.77, 0, .175, 1)'), { ...c(bulat), offset: .55 }, { ...c(bulat * 1.12, 'cubic-bezier(.6, 0, .9, .4)'), offset: .74 }, c(0)], 680, 2400, 'linear');
}
(() => {
  if (['', '#', '#utama'].includes(location.hash)) mainIntro();
  // Telefon biasanya simpan app di belakang, jadi menekan ikon tak memuat halaman semula. Keluar 1 minit atau lebih dikira buka semula.
  // Keluar sekejap (contohnya tengok app bank) atau borang yang masih terbuka tak diganggu. Di laptop, menukar tab bukan membuka app.
  let pergi = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pergi = Date.now(); return; }
    if (pergi && Date.now() - pergi >= 60000 && !document.querySelector('dialog[open]') && matchMedia('(pointer: coarse), (display-mode: standalone)').matches) mainIntro();
    pergi = 0;
  });
})();
