/* Corre y Anda · entrenamiento por intervalos
   El cronómetro va dentro de una pista de audio generada al empezar: los pitidos
   siguen sonando con la pantalla bloqueada y el tiempo se lee de esa pista. */
{
const $ = id => document.getElementById(id);
const DEF = {run:60, walk:120, reps:8, warm:300, cool:300, voice:true, vib:true};
const KEY = 'corre-anda-cfg';
let cfg = {...DEF};
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

const LIM = {run:[15,1800], walk:[15,1800], reps:[1,30]};
const PRE = [
  {n:'Iniciación',  run:60,  walk:120, reps:8},
  {n:'Paso a paso', run:120, walk:60,  reps:6},
  {n:'Fondo',       run:300, walk:60,  reps:5},
  {n:'Ritmo corto', run:30,  walk:30,  reps:12}];
const COL  = {warm:'var(--easy)', cool:'var(--easy)', run:'var(--run)', walk:'var(--walk)'};
const NAME = {warm:'CALIENTA', cool:'A LA CALMA', run:'CORRE', walk:'ANDA'};
const fmt = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60;
  return (h ? h + ':' + String(m).padStart(2,'0') : m) + ':' + String(x).padStart(2,'0'); };

/* ---------- plan de la sesión ---------- */
function plan() {
  const p = [];
  if (cfg.warm) p.push({t:'warm', d:cfg.warm, r:0});
  for (let i = 1; i <= cfg.reps; i++) {
    p.push({t:'run', d:cfg.run, r:i});
    if (i < cfg.reps || !cfg.cool) p.push({t:'walk', d:cfg.walk, r:i});
  }
  if (cfg.cool) p.push({t:'cool', d:cfg.cool, r:0});
  let acc = 0; for (const s of p) { s.s = acc; acc += s.d; }
  return p;
}
const total = p => p.reduce((a, b) => a + b.d, 0);
const barHTML = (p, cur) => { const T = total(p);
  return p.map((s, i) => `<i class="${i === cur ? 'cur' : ''}" style="width:${s.d/T*100}%;background:${cur != null && i < cur ? 'rgba(255,255,255,.55)' : COL[s.t]}"></i>`).join(''); };

/* ---------- pantalla de configuración ---------- */
function render() {
  for (const k of ['run','walk']) $('v-'+k).textContent = fmt(cfg[k]);
  $('v-reps').textContent = cfg.reps;
  const p = plan();
  $('total').textContent = fmt(total(p));
  $('runsum').textContent = `${fmt(cfg.run*cfg.reps)} corriendo en total`;
  $('plan').innerHTML = barHTML(p);
  document.querySelectorAll('.chips[data-c]').forEach(c => { const k = c.dataset.c;
    c.innerHTML = [0,180,300,600].map(v => `<button data-v="${v}" aria-pressed="${cfg[k] === v}">${v ? v/60 + ' min' : 'No'}</button>`).join(''); });
  document.querySelectorAll('#alerts button').forEach(b => b.setAttribute('aria-pressed', !!cfg[b.dataset.a]));
  $('presets').innerHTML = PRE.map((x, i) => `<button data-p="${i}"><b>${x.n}</b><span>${fmt(x.run)} corre · ${fmt(x.walk)} anda · ×${x.reps}</span></button>`).join('');
  save();
}
document.querySelector('main').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.k) {
    const k = b.dataset.k, [lo, hi] = LIM[k]; let d = +b.dataset.d;
    if (k !== 'reps' && (cfg[k] > 300 || (cfg[k] === 300 && d > 0))) d *= 4;   // de minuto en minuto por encima de 5:00
    cfg[k] = Math.min(hi, Math.max(lo, cfg[k] + d)); render();
  } else if (b.dataset.v != null) { cfg[b.closest('.chips').dataset.c] = +b.dataset.v; render(); }
  else if (b.dataset.a) { cfg[b.dataset.a] = !cfg[b.dataset.a]; render(); }
  else if (b.dataset.p) { const x = PRE[b.dataset.p]; Object.assign(cfg, {run:x.run, walk:x.walk, reps:x.reps}); render(); }
  else if (b.id === 'test') testSounds();
});

/* ---------- pista de audio (WAV 8 kHz, 8 bits) ---------- */
const SR = 8000;
function wav(seconds, cues) {
  const n = Math.ceil(seconds * SR), buf = new Uint8Array(44 + n), v = new DataView(buf.buffer);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) buf[o+i] = s.charCodeAt(i); };
  str(0,'RIFF'); v.setUint32(4, 36+n, true); str(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true);
  v.setUint16(22,1,true); v.setUint32(24,SR,true); v.setUint32(28,SR,true); v.setUint16(32,1,true); v.setUint16(34,8,true);
  str(36,'data'); v.setUint32(40, n, true);
  buf.fill(128, 44);
  for (const [t, f, d, vol = 1] of cues) {
    const a = Math.floor(t*SR), len = Math.floor(d*SR), fade = Math.floor(.006*SR);
    for (let i = 0; i < len && a+i < n; i++) {
      if (a + i < 0) continue;
      const env = Math.min(1, i/fade, (len-i)/fade);
      buf[44+a+i] = 128 + Math.round(118 * vol * env * Math.sin(2*Math.PI*f*i/SR));
    }
  }
  return new Blob([buf], {type:'audio/wav'});
}
const cueFor = (type, t) => ({
  run:  [[t,880,.13],[t+.18,1100,.13],[t+.36,1320,.2]],
  walk: [[t,520,.42],[t+.6,520,.42]],
  warm: [[t,660,.6,.8]],
  cool: [[t,660,.6,.8]],
  end:  [[t,880,.18],[t+.22,1100,.18],[t+.44,1320,.18],[t+.7,1760,.6]]
}[type]);
const ticks = b => [[b-3,1000,.08,.7],[b-2,1000,.08,.7],[b-1,1000,.08,.7]];
function sessionCues(p) {
  const c = [], T = total(p);
  p.forEach((s, i) => { c.push(...cueFor(s.t, s.s)); if (i) c.push(...ticks(s.s)); });
  c.push(...ticks(T), ...cueFor('end', T));
  return c;
}
function testSounds() {
  try {
    const a = new Audio(URL.createObjectURL(wav(6.5, [...cueFor('run', .1), ...ticks(3.2), ...cueFor('walk', 3.2), ...cueFor('end', 4.8)])));
    a.play().catch(() => {});
  } catch (e) {}
}

/* ---------- avisos en primer plano ---------- */
function say(txt) { if (!cfg.voice || document.hidden) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-ES'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {} }
function vib(p) { if (!cfg.vib) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
let lock = null;
async function wake(on) { try { if (on && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (lock) { await lock.release(); lock = null; } } catch (e) {} }
// Respaldo por si el navegador no deja reproducir la pista
let ac = null;
function beep(f = 880, ms = 140) { if (!ac) return; try { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = f; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + ms/1000);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + ms/1000 + .02); } catch (e) {} }

/* ---------- motor ---------- */
const track = $('track');
let P = [], T = 0, idx = -1, url = null, useAudio = true, finished = true, timer = null;
let t0 = 0, mPaused = false, mPauseEl = 0, lastSec = -1;

const elapsed = () => useAudio ? track.currentTime : (mPaused ? mPauseEl : (Date.now() - t0) / 1000);
const isPaused = () => useAudio ? track.paused : mPaused;
const segAt = el => { let i = 0; while (i < P.length - 1 && el >= P[i+1].s) i++; return i; };

function announce(s) {
  const msg = {warm:'Calentamiento. Anda suave', cool:'Muy bien. Vuelta a la calma',
    run: s.r === cfg.reps ? 'Último intervalo. ¡A correr!' : '¡A correr!', walk:'Anda y recupera'}[s.t];
  say(msg); vib(s.t === 'run' ? [300,120,300] : [600]);
  if (!useAudio) beep(s.t === 'run' ? 1320 : 520, 380);
  if ('mediaSession' in navigator) try {
    navigator.mediaSession.metadata = new MediaMetadata({title: NAME[s.t] + (s.r ? ` · ${s.r}/${cfg.reps}` : ''),
      artist:'Corre y Anda', artwork:[{src:'corre-512.png', sizes:'512x512', type:'image/png'}]});
  } catch (e) {}
}
function show(el) {
  const s = P[idx], inSeg = el - s.s, left = s.d - inSeg;
  $('run').style.setProperty('--phase', COL[s.t]);
  $('r-phase').textContent = NAME[s.t];
  $('r-time').textContent = fmt(Math.ceil(left));
  $('arc').setAttribute('stroke-dashoffset', (339.3 * Math.min(1, inSeg / s.d)).toFixed(1));
  $('r-int').textContent = s.r ? `Intervalo ${s.r} de ${cfg.reps}` : (s.t === 'warm' ? 'Calentamiento' : 'Vuelta a la calma');
  $('r-left').textContent = fmt(T - el) + ' restantes';
  const n = P[idx+1]; $('r-next').textContent = n ? `Después: ${NAME[n.t].toLowerCase()} ${fmt(n.d)}` : 'Último tramo';
  $('b-pause').textContent = isPaused() ? 'SEGUIR' : 'PAUSA';
  return left;
}
function tick() {
  if (finished) return;
  const el = elapsed();
  if (el >= T) { finish(); return; }
  const i = segAt(el);
  if (i !== idx) { idx = i; lastSec = -1; announce(P[idx]); $('r-bar').innerHTML = barHTML(P, idx); }
  const left = show(el), sec = Math.ceil(left);
  if (sec <= 3 && sec >= 1 && sec !== lastSec) { lastSec = sec; if (!useAudio) beep(1000, 100); if (!document.hidden) vib(80); }
}
function start() {
  P = plan(); T = total(P); idx = -1; finished = false; mPaused = false;
  $('stage').innerHTML = STAGE; $('ctl').innerHTML = CTL;
  $('run').classList.add('on');
  if (url) URL.revokeObjectURL(url);
  useAudio = true;
  try {
    url = URL.createObjectURL(wav(T + 3, sessionCues(P)));
    track.src = url; track.currentTime = 0;
    track.play().catch(fallback);
  } catch (e) { fallback(); }
  if ('mediaSession' in navigator) try {
    navigator.mediaSession.setActionHandler('play', () => track.play());
    navigator.mediaSession.setActionHandler('pause', () => track.pause());
  } catch (e) {}
  wake(true); tick();
  clearInterval(timer); timer = setInterval(tick, 200);
}
function fallback() {
  if (!useAudio) return;
  useAudio = false; t0 = Date.now() - track.currentTime * 1000;
  try { track.pause(); } catch (e) {}
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
  $('r-mode').textContent = 'Sin sonido en segundo plano: deja la pantalla encendida';
  if (P[idx]) beep(P[idx].t === 'run' ? 1320 : 520, 380);
}
function finish() {
  finished = true; clearInterval(timer); wake(false);
  $('run').style.setProperty('--phase', 'var(--run)');
  $('stage').innerHTML = `<div class="phase">¡SESIÓN COMPLETADA!</div><p style="font-size:20px;margin:8px 0">${cfg.reps} intervalos · ${fmt(cfg.run*cfg.reps)} corriendo · ${fmt(T)} en total</p><p style="opacity:.9">Estira un poco y bebe agua.</p>`;
  $('r-bar').innerHTML = barHTML(P, P.length); $('r-left').textContent = 'Completado'; $('r-int').textContent = 'Sesión terminada';
  $('ctl').innerHTML = '<button class="main" id="b-close" style="grid-column:1/-1">VOLVER</button>';
  say('Sesión terminada. ¡Enhorabuena!'); vib([200,100,200,100,400]);
  if (!useAudio) { beep(1320, 500); }
}
const STAGE = $('stage').innerHTML, CTL = $('ctl').innerHTML;
function close() {
  clearInterval(timer); finished = true; wake(false);
  try { speechSynthesis.cancel(); } catch (e) {}
  try { track.pause(); track.removeAttribute('src'); track.load(); } catch (e) {}
  if (url) { URL.revokeObjectURL(url); url = null; }
  $('run').classList.remove('on'); $('ask').classList.remove('on');
}
function togglePause() {
  if (useAudio) { if (track.paused) { track.play().catch(() => {}); say('Seguimos'); } else { track.pause(); say('Pausa'); } }
  else { if (mPaused) { t0 = Date.now() - mPauseEl * 1000; mPaused = false; say('Seguimos'); } else { mPauseEl = elapsed(); mPaused = true; say('Pausa'); } }
  setTimeout(tick, 50);
}
function skip() {
  const target = Math.min(T, P[idx].s + P[idx].d);
  if (useAudio) track.currentTime = target;
  else { if (mPaused) mPauseEl = target; else t0 = Date.now() - target * 1000; }
  setTimeout(tick, 50);
}

$('start').addEventListener('click', start);
$('run').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'b-pause') togglePause();
  else if (b.id === 'b-skip') skip();
  else if (b.id === 'b-stop') $('ask').classList.add('on');
  else if (b.id === 'a-no') $('ask').classList.remove('on');
  else if (b.id === 'a-yes' || b.id === 'b-close') close();
});
track.addEventListener('play', () => setTimeout(tick, 30));
track.addEventListener('pause', () => setTimeout(tick, 30));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && $('run').classList.contains('on') && !finished) { wake(true); tick(); }
});

render();

/* ---------- instalación como app (PWA) ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('service-worker.js').catch(() => {}); });
}
}
