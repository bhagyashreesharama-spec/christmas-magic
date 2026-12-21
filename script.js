/* A Little Christmas Magic — vanilla JS, no dependencies */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth < 820;
const store = { get(k){ try { return sessionStorage.getItem(k); } catch { return null; } },
                set(k,v){ try { sessionStorage.setItem(k,v); } catch {} } };

/* ---------- toast ---------- */
let toastT;
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}

/* ---------- FX: snow, stars, sparkles, bursts (one canvas, DPR capped) ---------- */
const FX = (() => {
  const cv = $('#fx'), ctx = cv.getContext('2d');
  let W, H, dpr, flakes = [], stars = [], sparks = [], last = 0, running = true, shoot = null;
  const glow = (size, color) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.25, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  };
  const sprites = { w: glow(32, 'rgba(255,255,255,.9)'), g: glow(32, 'rgba(255,214,120,.9)'), p: glow(32, 'rgba(255,150,180,.9)') };
  function resize(){
    dpr = Math.min(devicePixelRatio || 1, small() ? 1.5 : 2);
    W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const nF = reduce ? 20 : small() ? 45 : 90, nS = small() ? 40 : 80;
    flakes = Array.from({ length: nF }, () => mkFlake(true));
    stars = Array.from({ length: nS }, () => ({ x: rand(0, W), y: rand(0, H * .7), r: rand(.6, 1.8), p: rand(0, 6.28), s: rand(.6, 2.2) }));
  }
  function mkFlake(init){ const z = rand(.3, 1); return { x: rand(0, W), y: init ? rand(0, H) : -10, z, r: 1 + z * 3, vy: 18 + z * 55, ph: rand(0, 6.28), sw: rand(.4, 1.2) }; }
  function burst(x, y, n = 36, kind = 'g'){
    if (reduce) n = Math.min(n, 10);
    for (let i = 0; i < n; i++){
      const a = rand(0, 6.28), v = rand(60, 320);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, max: rand(.8, 1.8), s: rand(8, 20), k: Math.random() < .25 ? 'w' : kind, grav: 120 });
    }
  }
  function rain(n = 70){ for (let i = 0; i < n; i++) sparks.push({ x: rand(0, W), y: rand(-60, 0), vx: rand(-20, 20), vy: rand(60, 200), life: 0, max: rand(1.6, 3), s: rand(8, 18), k: Math.random() < .5 ? 'g' : 'p', grav: 0 }); }
  function frame(t){
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const s of stars){
      const a = .35 + .65 * Math.abs(Math.sin(t / 1000 * s.s + s.p));
      ctx.globalAlpha = a * .8; ctx.drawImage(sprites.w, s.x - s.r * 3, s.y - s.r * 3, s.r * 6, s.r * 6);
    }
    if (!shoot && !reduce && Math.random() < dt * .08) shoot = { x: rand(W * .3, W), y: rand(0, H * .3), l: 0 };
    if (shoot){
      shoot.l += dt; const k = shoot.l / .9;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath();
      const x = shoot.x - k * 260, y = shoot.y + k * 120; ctx.moveTo(x, y); ctx.lineTo(x + 70, y - 32); ctx.stroke();
      if (k >= 1) shoot = null;
    }
    ctx.globalAlpha = .9;
    for (const f of flakes){
      f.y += f.vy * dt; f.x += Math.sin(t / 1000 * f.sw + f.ph) * 14 * dt * f.z;
      if (f.y > H + 10){ Object.assign(f, mkFlake(false)); }
      ctx.globalAlpha = .35 + f.z * .55;
      ctx.drawImage(sprites.w, f.x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
    }
    for (let i = sparks.length - 1; i >= 0; i--){
      const p = sparks[i]; p.life += dt;
      if (p.life > p.max){ sparks.splice(i, 1); continue; }
      p.vy += p.grav * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.life / p.max; ctx.globalAlpha = k;
      ctx.drawImage(sprites[p.k], p.x - p.s * k, p.y - p.s * k, p.s * 2 * k, p.s * 2 * k);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  addEventListener('resize', (() => { let t; return () => { clearTimeout(t); t = setTimeout(resize, 200); }; })());
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running){ last = performance.now(); requestAnimationFrame(frame); } });
  resize(); requestAnimationFrame(frame);
  return { burst, rain };
})();

/* ---------- Music: optional file, else generated music-box lullaby. Never autoplays ---------- */
const Music = (() => {
  const CUSTOM = 'assets/music/christmas-instrumental.mp3';
  const btn = $('#music-btn'), mute = $('#mute-btn'), icon = $('#music-icon'), label = $('#music-label'), status = $('#music-status');
  let state = 'off', muted = false, mode = null, audio = null, ac, master, delay, timer, step = 0, nextT = 0;
  const NOTE = n => 261.63 * Math.pow(2, n / 12);
  const CH = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];            // C  Am  F  G
  const MEL = [[12, 16, 19, 16, 24, 19, 16, 19], [12, 16, 19, 16, 21, 19, 16, 12],
               [9, 12, 16, 12, 21, 16, 12, 16], [14, 19, 23, 19, 26, 23, 19, 14]];
  function ui(){
    const on = state === 'playing';
    btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    label.textContent = on ? 'Pause Music' : state === 'paused' ? 'Play Music' : 'Play Music';
    icon.textContent = on ? '❚❚' : '▶';
    mute.textContent = muted ? '🔇' : '🔊'; mute.setAttribute('aria-pressed', muted);
    mute.setAttribute('aria-label', muted ? 'Unmute music' : 'Mute music');
    status.textContent = state === 'off' ? 'Music is off — tap Play Music 🎵'
      : muted ? 'Music muted 🔇' : on ? 'Now playing: Christmas lullaby 🎶' : 'Music paused ⏸';
  }
  function bell(f, t, v, len){
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 3.01;
    const g2 = ac.createGain(); g2.gain.value = .18; o2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(master); g.connect(delay); o.start(t); o2.start(t); o.stop(t + len + .1); o2.stop(t + len + .1);
  }
  function pad(f, t, len){
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .6); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len + .1);
  }
  function schedule(){
    const beat = .42;
    while (nextT < ac.currentTime + .6){
      const bar = Math.floor(step / 8) % 4, i = step % 8;
      bell(NOTE(MEL[bar][i]), nextT, .16, 1.8);
      if (i === 0) CH[bar].forEach(n => pad(NOTE(n - 12), nextT, beat * 8));
      if (i === 0 || i === 4) bell(NOTE(CH[bar][0] - 12), nextT, .12, 2.4);
      nextT += beat; step++;
    }
  }
  function startSynth(){
    if (!ac){
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      delay = ac.createDelay(); delay.delayTime.value = .38;
      const fb = ac.createGain(); fb.gain.value = .35; const wet = ac.createGain(); wet.gain.value = .5;
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
    }
    ac.resume(); nextT = ac.currentTime + .1;
    master.gain.cancelScheduledValues(ac.currentTime); master.gain.linearRampToValueAtTime(muted ? 0 : .5, ac.currentTime + 1.2);
    clearInterval(timer); timer = setInterval(schedule, 150); schedule();
  }
  function stopSynth(){
    if (!ac) return; master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.linearRampToValueAtTime(0, ac.currentTime + .5); clearInterval(timer);
    setTimeout(() => { if (state !== 'playing' && ac) ac.suspend(); }, 700);
  }
  async function play(){
    if (mode === null){
      // try the optional real track first
      try {
        const a = new Audio(); a.loop = true; a.preload = 'auto'; a.src = CUSTOM;
        await new Promise((res, rej) => { a.addEventListener('canplay', res, { once: true }); a.addEventListener('error', rej, { once: true }); a.load(); setTimeout(rej, 2500); });
        audio = a; mode = 'file';
      } catch { mode = 'synth'; }
    }
    state = 'playing';
    if (mode === 'file'){ audio.muted = muted; try { await audio.play(); } catch { mode = 'synth'; startSynth(); } }
    else startSynth();
    ui();
  }
  function pause(){ state = 'paused'; if (mode === 'file') audio.pause(); else stopSynth(); ui(); }
  btn.addEventListener('click', () => (state === 'playing' ? pause() : play()));
  mute.addEventListener('click', () => {
    muted = !muted;
    if (mode === 'file') audio.muted = muted;
    else if (ac) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.linearRampToValueAtTime(muted ? 0 : (state === 'playing' ? .5 : 0), ac.currentTime + .3); }
    ui();
  });
  ui();
  return { isPlaying: () => state === 'playing' };
})();

/* ---------- tree lights (twinkling dots over the tree artwork) ---------- */
(function lights(){
  const box = $('#lights'); const cols = ['#ffe08a', '#ff7a8c', '#fff', '#9fd6ff', '#ffb35c'];
  const n = small() ? 34 : 60; const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++){
    const t = Math.random() * .92 + .06, cx = .135 + (.37 - .135) * Math.min(t / .66, 1.2), hw = .06 + t * .78 * .55;
    const x = cx + rand(-hw, hw) * (t < .66 ? 1 : .8), y = .05 + t * .92 * .65;
    const d = document.createElement('i');
    d.style.cssText = `left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(1)}%;--c:${cols[i % cols.length]};--d:${rand(.8, 2.4).toFixed(2)}s;--l:-${rand(0, 3).toFixed(2)}s`;
    frag.appendChild(d);
  }
  box.appendChild(frag);
})();

/* ---------- navigation ---------- */
const screens = $$('.screen'), navLinks = $$('.nav-link'), veil = $('.veil');
const nameInput = $('#name-input'), hint = $('#name-hint'), field = $('.field');
let current = 0, busy = false, userName = store.get('lcm-name') || '';

function niceName(s){
  return s.trim().replace(/\s+/g, ' ').split(' ').map(w => w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase()).join(' ');
}
function validName(s){
  const v = s.trim();
  if (!v) return 'Please tell us your name first 💕';
  if (v.length < 2) return 'Your name looks a little short — try again ✨';
  if (!/^[\p{L}][\p{L}\p{M}\s'.\-]*$/u.test(v)) return 'Please use only letters in your name 🎄';
  return '';
}
function applyName(n){ $$('[data-name]').forEach(e => e.textContent = n); }
function needName(){
  hint.textContent = 'Enter your name first, then the magic begins ✨';
  field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake'); nameInput.focus({ preventScroll: true });
}
function navHighlight(i){
  const m = i === 1 ? 2 : i; navLinks.forEach(b => b.classList.toggle('on', +b.dataset.go === m));
}
function goTo(i, opts = {}){
  if (busy || i === current) { closeMenu(); return; }
  if (i > 0 && !userName){ closeMenu(); if (current !== 0) goTo(0); setTimeout(needName, current === 0 ? 0 : 900); return; }
  busy = true; closeMenu(); veil.classList.add('on');
  setTimeout(() => {
    screens.forEach((s, k) => {
      const on = k === i; s.classList.toggle('active', on); s.setAttribute('aria-hidden', !on);
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    current = i; navHighlight(i);
    const sc = screens[i]; sc.scrollTop = 0;
    if (i === 2) Gift.reset();
    if (i === 3) revealSetup(sc);
    if (i === 1 || i === 5) FX.burst(innerWidth / 2, innerHeight * .4, 40);
    if (i === 5) FX.rain(60);
    if (i === 4) Letter.reset();
    veil.classList.remove('on'); setTimeout(() => { busy = false; }, 500);
  }, 450);
}
$$('[data-go]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); goTo(+el.dataset.go); }));

/* burger */
const burger = $('#burger'), nav = $('#nav');
function closeMenu(){ nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
burger.addEventListener('click', e => { e.stopPropagation(); const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
document.addEventListener('click', e => { if (!nav.contains(e.target)) closeMenu(); });
addEventListener('keydown', e => { if (e.key === 'Escape'){ closeMenu(); closeLightbox(); } });

/* name form */
$('#name-form').addEventListener('submit', e => {
  e.preventDefault();
  const err = validName(nameInput.value);
  if (err){ hint.textContent = err; field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake'); nameInput.focus(); return; }
  hint.textContent = '';
  userName = niceName(nameInput.value); store.set('lcm-name', userName); applyName(userName);
  const r = $('.cta', e.target).getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 50);
  goTo(1);
});
nameInput.addEventListener('input', () => { hint.textContent = ''; });
if (userName){ nameInput.value = userName; applyName(userName); }

/* ---------- gift ---------- */
const Gift = (() => {
  const btn = $('#gift'), stage = $('.gift-stage'), card = $('#gift-card'), hintEl = $('#gift-hint');
  let opened = false, busyG = false;
  function open(){
    if (opened || busyG) return; busyG = true; hintEl.textContent = '✨ Opening… ✨';
    btn.classList.add('shake');
    setTimeout(() => {
      btn.classList.remove('shake'); btn.classList.add('open'); opened = true;
      const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .35;
      FX.burst(x, y, 90, 'g'); setTimeout(() => FX.burst(x, y, 60, 'p'), 250); setTimeout(() => FX.rain(70), 400);
      setTimeout(() => { stage.classList.add('opened'); card.setAttribute('aria-hidden', 'false'); busyG = false; }, 1100);
    }, 650);
  }
  btn.addEventListener('click', open);
  $('#to-memories').addEventListener('click', () => goTo(3));
  function reset(){ opened = false; busyG = false; btn.classList.remove('open', 'shake'); stage.classList.remove('opened'); card.setAttribute('aria-hidden', 'true'); hintEl.textContent = 'Tap the gift to open it 🎁'; }
  return { reset };
})();

/* ---------- magic letter ---------- */
const Letter = (() => {
  const env = $('#envelope'), stage = $('#letter-stage'), paper = $('#paper'), typed = $('#typed'), sign = $('#sign'), skip = $('#skip-type'), next = $('#to-love'), hintEl = $('#letter-hint');
  let timer = null, full = '', opened = false;
  const text = n => `Dear ${n},

Some people walk into our lives and quietly turn ordinary days into little miracles. Christmas is the time to say thank you for that.

I hope the lights around you feel a little warmer this year, that your laughter comes easily, and that your heart feels held by everyone who loves you.

Whatever this year has asked of you, you carried it with such grace. Tonight, just breathe, smile, and let the snow fall softly over every worry.

May every little dream in your heart find its way to you. You deserve all the magic in the world.

Merry Christmas, ${n}. ❤️`;
  function finish(){
    clearInterval(timer); timer = null; typed.textContent = full; typed.classList.remove('writing');
    sign.classList.add('show'); skip.hidden = true; next.hidden = false; typed.parentElement.scrollTop = 0;
  }
  function write(){
    full = text(userName || 'friend'); let k = 0; typed.textContent = ''; typed.classList.add('writing');
    const step = reduce ? 6 : 2;
    timer = setInterval(() => {
      k += step; typed.textContent = full.slice(0, k);
      typed.parentElement.scrollTop = typed.parentElement.scrollHeight;
      if (k >= full.length) finish();
    }, 38);
  }
  function open(){
    if (opened) return; opened = true; env.classList.add('open'); hintEl.textContent = '✨';
    const r = env.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height * .5, 70, 'g');
    setTimeout(() => FX.burst(r.left + r.width / 2, r.top, 50, 'p'), 300);
    setTimeout(() => { stage.classList.add('opened'); paper.setAttribute('aria-hidden', 'false'); write(); }, 1300);
  }
  function reset(){
    clearInterval(timer); timer = null; opened = false; env.classList.remove('open'); stage.classList.remove('opened');
    paper.setAttribute('aria-hidden', 'true'); typed.textContent = ''; typed.classList.remove('writing');
    sign.classList.remove('show'); skip.hidden = false; next.hidden = true; hintEl.textContent = 'Tap the envelope to break the seal 💌';
  }
  env.addEventListener('click', open); skip.addEventListener('click', finish);
  return { reset };
})();

/* ---------- memories: reveal on scroll + lightbox ---------- */
let io;
function revealSetup(sc){
  if (io) io.disconnect();
  const items = $$('.reveal', sc); items.forEach(i => i.classList.remove('in'));
  io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } }), { root: sc, threshold: .12 });
  items.forEach((el, k) => { el.style.transitionDelay = ((k % 3) * 0.12) + 's'; io.observe(el); });
}
const lb = $('#lightbox');
function openLightbox(fig){ const im = $('img', fig); $('img', lb).src = im.src; $('img', lb).alt = im.alt; $('p', lb).textContent = $('figcaption', fig).textContent; lb.hidden = false; $('.lb-close', lb).focus(); }
function closeLightbox(){ lb.hidden = true; }
$$('.shot').forEach(f => { f.addEventListener('click', () => openLightbox(f)); f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openLightbox(f); } }); });
lb.addEventListener('click', e => { if (e.target !== $('img', lb)) closeLightbox(); });

/* ---------- final: share ---------- */
async function copyText(t){
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok;
}
$('#share').addEventListener('click', async () => {
  const data = { title: 'A Little Christmas Magic 🎄', text: 'Sending you love, warmth and endless Christmas magic! ❤️', url: location.href.split('#')[0] };
  const r = $('#share').getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top, 40, 'p');
  if (navigator.share){
    try { await navigator.share(data); toast('Christmas love sent ❤️'); return; } catch (e){ if (e && e.name === 'AbortError') return; }
  }
  const ok = await copyText(data.url);
  toast(ok ? 'Link copied — share the Christmas love ❤️' : 'Copy this link: ' + data.url);
});
$('#replay').addEventListener('click', () => goTo(0));
$('#wish').addEventListener('click', e => {
  const r = e.currentTarget.getBoundingClientRect();
  FX.burst(r.left + r.width / 2, r.top, 60, 'g'); FX.rain(110);
  const wishes = ['Wish sent to the stars ⭐ may it come true!', 'A shooting star carried your wish away ✨', 'Close your eyes… the Christmas stars heard you 🌟'];
  toast(wishes[Math.floor(Math.random() * wishes.length)]);
});

/* ---------- parallax (gentle, cheap) ---------- */
(function parallax(){
  const g = $('.art-girl'), t = $('.art-tree'); let tx = 0, ty = 0, cx = 0, cy = 0, on = false;
  if (reduce) return;
  const loop = () => {
    cx += (tx - cx) * .06; cy += (ty - cy) * .06;
    const tm = performance.now() / 1000, dx = Math.sin(tm * .4) * 4, dy = Math.cos(tm * .5) * 3;
    g.style.transform = `translate3d(${(cx * -14 + dx).toFixed(1)}px,${(cy * -8 + dy).toFixed(1)}px,0) scale(1.02)`;
    t.style.transform = `translate3d(${(cx * 22 - dx).toFixed(1)}px,${(cy * 10 - dy).toFixed(1)}px,0) scale(1.02)`;
    requestAnimationFrame(loop);
  };
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; tx = Math.max(-.5, Math.min(.5, e.gamma / 60)); ty = Math.max(-.5, Math.min(.5, (e.beta - 45) / 90)); }, { passive: true });
  if (!on){ on = true; requestAnimationFrame(loop); }
})();

/* sparkle on any CTA press */
document.addEventListener('pointerdown', e => { const b = e.target.closest('.cta, .ghost'); if (b) FX.burst(e.clientX, e.clientY, 18); });

navHighlight(0);
})();
