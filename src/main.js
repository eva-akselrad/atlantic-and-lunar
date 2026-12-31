import { track, sstep, clamp } from './scene/core.js';
import { createBoard, nextDeparture, clock } from './ui/board.js';
import { drawTicket, takeNumber, future, longDate } from './ui/ticket.js';
import { createRadio } from './ui/radio.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, frame = $('.frame'), canvas = $('#sky');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const locked = () => root.classList.contains('sm-lock');
const radio = createRadio();

/* ---------- Headlines are cut into fixed lines, so widening letters never re-wrap ---------- */
function setLines() {
  for (const h of $$('h2.wide')) {
    h.dataset.text ??= h.textContent; h.style.transition = 'none'; h.style.fontStretch = '200%'; h.textContent = '';
    const words = h.dataset.text.split(' ').map((w) => { const s = document.createElement('span'); s.textContent = w; h.append(s, ' '); return s; });
    const lines = []; let y = null; for (const s of words) { const top = s.offsetTop; if (y === null || Math.abs(top - y) > 6) { lines.push([]); y = top; } lines.at(-1).push(s.textContent); }
    h.innerHTML = ''; lines.forEach((l, i) => { const s = document.createElement('span'); s.className = 'line'; s.textContent = l.join(' ') + (i < lines.length - 1 ? ' ' : ''); h.append(s); }); h.style.fontStretch = ''; void h.offsetWidth; h.style.transition = '';
  }
}

/* ---------- Scroll position <-> point in the flight ---------- */
let marks = [], maxY = 1;
function measure() {
  if (locked()) return; const vh = innerHeight; maxY = Math.max(1, document.documentElement.scrollHeight - vh);
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  marks = [{ y: 0, t: 0 }]; for (const el of $$('.act[data-t]')) { const t = +el.dataset.t; if (t === 0) continue; marks.push({ y: top(el) + el.offsetHeight / 2 - vh / 2, t }); }
  marks.push({ y: top($('#tickets')) + vh * 0.02, t: 14 }, { y: maxY, t: 15 }); marks.sort((a, b) => a.t - b.t);
}
const hold = (a, b) => a >= 4 && b <= 8;
function toT(y) { let i = 0; while (i < marks.length - 2 && y > marks[i + 1].y) i++; const a = marks[i], b = marks[i + 1]; let u = clamp((y - a.y) / Math.max(1, b.y - a.y)); if (hold(a.t, b.t)) u = sstep(0.2, 0.8, u); return a.t + (b.t - a.t) * u; }
function toY(t) { const m = marks.find((k) => k.t === t); if (m) return m.y; let lo = 0, hi = maxY; for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; toT(c) < t ? (lo = c) : (hi = c); } return (lo + hi) / 2; }

/* ---------- Being flown: menu jumps and the autopilot ---------- */
let trip = null; const stopBtn = $('#auto-stop');
function cancel() { if (!trip) return; trip = null; stopBtn.hidden = true; }
function flyTo(t) { const y1 = toY(t), y0 = scrollY; cancel(); if (reduced) return scrollTo({ top: y1, behavior: 'instant' }); const dur = clamp(1.1 + Math.abs(toT(y0) - t) * 0.32, 1.2, 4.2), s = performance.now(); trip = (now) => { const u = clamp((now - s) / 1000 / dur), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; scrollTo({ top: y0 + (y1 - y0) * e, behavior: 'instant' }); if (u >= 1) cancel(); }; }
function autopilot() {
  if (reduced) return flyTo(3); cancel(); const y0 = scrollY, vh = innerHeight;
  // arrive, linger, move on: [stop, seconds to get there, seconds to look around]
  const plan = [[1, 7, 0], [1.4, 3.2, 4.2], [2.15, 3.4, 3.6], [3, 4, 4.4], [4, 4.2, 4.6], [5, 2.2, 4], [6, 2.2, 4.4], [7, 2.2, 4.6], [8, 2.2, 4.4], [9.3, 5, 5], [10.6, 5, 4.6], [12, 5, 0], [13, 4, 5.4], [14, 4, 0]];
  const keys = [[0, y0]]; let c = 0; for (const [t, go, stay] of plan) { const y = toY(t); if (y < y0 + 10) continue; c += go; keys.push([c, y - (stay ? vh * 0.14 : 0)]); if (stay) { c += stay; keys.push([c, y + vh * 0.14]); } }
  if (keys.length < 2) return; const path = track(keys), s = performance.now(); stopBtn.hidden = false; trip = (now) => { const e = (now - s) / 1000; scrollTo({ top: path(e), behavior: 'instant' }); if (e >= c) cancel(); };
}
for (const ev of ['wheel', 'touchstart']) addEventListener(ev, cancel, { passive: true });
addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'].includes(e.key)) cancel(); });
stopBtn.addEventListener('click', cancel); $('#launch').addEventListener('click', autopilot);
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-fly]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const t = +a.dataset.fly;
  if (a.closest('.sm-menu')) { e.stopPropagation(); StageMenu.instance.close({ restoreFocus: false }).then(() => { measure(); flyTo(t); }); } else flyTo(t);
}, true);
$('.skip').addEventListener('click', (e) => { e.preventDefault(); flyTo(14); $('#name').focus({ preventScroll: true }); });
StageMenu.init({ transitions: false });

/* ---------- Altimeter ---------- */
const miles = track([[0, 0], [0.6, 0], [1, 0.4], [1.4, 3], [2.15, 14], [3, 248], [8.2, 252], [9.3, 119428], [10.6, 158900], [12, 238700], [12.6, 238855], [15, 238855]]);
const placeOf = (t) => t < 0.8 ? 'New York harbor' : t < 1.9 ? 'Climbing' : t < 2.6 ? 'Above the weather' : t < 8.6 ? 'Low orbit' : t < 9.9 ? 'Halfway' : t < 11.4 ? 'The bright part' : t < 12.6 ? 'Landing' : 'Tranquility';
const gauge = $('#gauge'), gShip = $('.gauge-ship'), mEl = $('#miles'), pEl = $('#place'); let lastMiles = -1, lastPlace = '';
[[0, 'The harbor'], [4, 'On board'], [9.3, 'Halfway'], [10.6, 'The bright part'], [13, 'Tranquility'], [14, 'Ticket counter']].forEach(([t, l]) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.dataset.fly = t; b.style.bottom = `${t / 14 * 100}%`; b.innerHTML = `<span>${l}</span>`; gauge.append(b); });

/* ---------- Clock on the wall ---------- */
const nt = $('#next-time'), today = $('#today');
function tellTime() { const d = nextDeparture(), s = Math.max(0, Math.round((d - Date.now()) / 1000)); const c = clock(d); if (nt.textContent !== c) nt.textContent = c; nt.dateTime = d.toTimeString().slice(0, 5); const m = Math.floor(s / 60), txt = `It is ${longDate(future())}. Rockets leave New York harbor every fifteen minutes, and yours boards in ${m}:${String(s % 60).padStart(2, '0')}. Press Launch and sit back, or scroll to fly it yourself.`; if (today.textContent !== txt) today.textContent = txt; }
tellTime(); setInterval(tellTime, 1000);

/* ---------- Radio, board, tickets ---------- */
const rBtn = $('#radio'); rBtn.addEventListener('click', async () => rBtn.setAttribute('aria-pressed', String(await radio.toggle())));
const board = createBoard($('#board'), () => radio.click(), reduced);
const ticket = $('#ticket'), tCan = $('#ticket-canvas'), save = $('#save'), note = $('#note');
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault(); const f = new FormData(e.target), btn = $('button[type=submit]', e.target), name = (f.get('name') || '').trim() || 'A mystery guest'; btn.disabled = true; note.textContent = 'Printing.';
  const stored = Number(localStorage.getItem('al-passenger')) || null, number = stored ?? await takeNumber(); if (number && !stored) try { localStorage.setItem('al-passenger', number); } catch { /* private window */ }
  await Promise.all([document.fonts.load('600 40px "Science Gothic"'), document.fonts.load('400 28px "Jost"')]); drawTicket(tCan, { name, to: f.get('to'), seat: f.get('seat'), number });
  ticket.hidden = false; ticket.classList.remove('printing'); void ticket.offsetWidth; ticket.classList.add('printing'); if (radio.on) { let i = 0; const z = setInterval(() => { radio.click(); if (++i > 24) { clearInterval(z); radio.ding(); } }, 80); }
  tCan.toBlob((b) => { if (save.href.startsWith('blob:')) URL.revokeObjectURL(save.href); save.href = URL.createObjectURL(b); save.hidden = false; }); measure();
  setTimeout(() => { btn.disabled = false; btn.textContent = 'Print it again'; note.textContent = number ? `You are passenger ${number.toLocaleString('en-US')}. Have a good flight.` : 'The number machine is out to lunch, so you are on standby. Have a good flight.'; }, reduced ? 0 : 2100);
});
if (matchMedia('(hover: hover)').matches && !reduced) { const tray = $('.tray'); tray.addEventListener('pointermove', (e) => { const r = ticket.getBoundingClientRect(); if (!r.width) return; const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; ticket.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`; ticket.style.setProperty('--sx', `${50 - x * 90}%`); }); tray.addEventListener('pointerleave', () => { ticket.style.transform = ''; }); }

/* ---------- The loop ---------- */
const acts = $$('.act:not(.gap)'), lift = $('.lift'), liftBtns = $$('button', lift), aboard = $('#aboard'), tickets = $('#tickets'), heading = $('h2', tickets), desk = $('.desk'); let deckNow = 0, t = 0, target = 0, world = null, wfade = 0;
function furniture() {
  const vh = innerHeight; for (const a of acts) { const r = a.getBoundingClientRect(); a.classList.toggle('on', r.top < vh * 0.42 && r.bottom > vh * 0.60); }
  const ab = aboard.getBoundingClientRect(), in1 = ab.top < vh * 0.4 && ab.bottom > vh * 0.6; lift.classList.toggle('on', in1); root.classList.toggle('aboard-on', in1); const dk = Math.round(clamp(t, 4, 8)); liftBtns.forEach((b, i) => b.setAttribute('aria-current', String(i === dk - 4))); if (dk !== deckNow) { if (deckNow && in1) radio.ding((8 - dk) * 1); deckNow = dk; }
  const tk = tickets.getBoundingClientRect(); if (tk.top < vh * 0.7) board.show(); frame.classList.toggle('desk-on', desk.getBoundingClientRect().top < vh - 40); frame.classList.toggle('away', heading.getBoundingClientRect().top < 96);
  frame.classList.toggle('light', t > 1.95); frame.classList.toggle('boxed', t > 9.95 && t < 11.45);
  const p = clamp(t / 14); gauge.style.setProperty('--p', p); gShip.style.transform = `translateY(${-p * gauge.clientHeight}px)`; const m = miles(t), r = m < 10 ? Math.round(m * 10) / 10 : Math.round(m); if (r !== lastMiles) { mEl.textContent = r.toLocaleString('en-US'); lastMiles = r; } const pl = placeOf(t); if (pl !== lastPlace) { pEl.textContent = pl; lastPlace = pl; }
}
let last = performance.now(), T0 = last, slow = 0, frames = 0;
const thrustOf = track([[0, 0], [0.36, 0], [0.62, 1], [2.2, 1], [2.8, 0.45], [3.1, 0], [8.4, 0], [8.8, 0.35], [10.2, 0.7], [11.5, 0.5], [12.45, 0.55], [12.62, 0], [15, 0]]);
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, 0.05), raw = now - last; last = now; if (trip && !locked()) trip(now); if (!locked()) target = toT(scrollY);
  if (reduced) { const near = marks.reduce((a, b) => Math.abs(b.t - target) < Math.abs(a.t - target) ? b : a).t; if (near !== t) { wfade = Math.min(1, wfade + dt * 5); if (wfade >= 1) t = near; } else wfade = Math.max(0, wfade - dt * 5); } else { t += (target - t) * (1 - Math.exp(-dt * 5)); if (Math.abs(target - t) < 1e-4) t = target; }
  furniture(); radio.scene(t, thrustOf(t)); if (!world || document.hidden) return; world.post.lens.uniforms.uFade.value = wfade; world.frame(t, reduced ? 20 : 20 + (now - T0) / 1000, dt);
  // if the machine is struggling, draw fewer pixels rather than fewer frames
  if (raw < 200) { slow += raw; if (++frames === 50) { const ms = slow / 50; if (ms > 24 && world.dpr > 0.7) fit(world.dpr * 0.82); slow = frames = 0; } }
}

let cap = 0; const gpu = () => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const x = g.getExtension('WEBGL_debug_renderer_info'), s = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return s || 'unknown'; } catch { return null; } };
function fit(d) { const b = $('.backdrop'), w = b.clientWidth, h = b.clientHeight; cap = d ?? cap; world.resize(w, h, Math.min(cap, Math.sqrt(3.4e6 / (w * h)))); }
let lw = innerWidth, lh = innerHeight; addEventListener('resize', () => { if (innerWidth === lw && Math.abs(innerHeight - lh) < 140) return; lw = innerWidth; lh = innerHeight; if (locked()) return; setLines(); measure(); if (world) fit(); });
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && !reduced) world?.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });

async function boot() {
  const curtain = $('#curtain'), load = (v) => curtain.style.setProperty('--load', v), open = () => { curtain.classList.add('open'); setTimeout(() => curtain.classList.add('gone'), reduced ? 0 : 1600); };
  await Promise.race([Promise.all([document.fonts.load('600 40px "Science Gothic"', 'AL&'), document.fonts.load('400 20px "Jost"')]), new Promise((r) => setTimeout(r, 2500))]);
  setLines(); measure(); target = t = toT(scrollY); const g = gpu();
  if (g) try {
    const q = new URLSearchParams(location.search).get('q') || (matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4 || /swiftshader|llvmpipe|basic render|intel.*(hd|uhd) graphics|mali|adreno/i.test(g) ? 'low' : 'high');
    const { createWorld } = await import('./scene/world.js'); world = await createWorld(canvas, { quality: q, step: load }); cap = Math.min(devicePixelRatio || 1, q === 'high' ? 1.75 : 1.5); fit(); await world.warm();
  } catch (err) { console.error('The scene could not start, showing the still picture instead.', err); world = null; }
  if (!world) root.classList.add('no-gl'); last = T0 = performance.now(); requestAnimationFrame(loop); requestAnimationFrame(() => requestAnimationFrame(open));
  window.__al = { ready: true, seek: (v) => { cancel(); scrollTo({ top: toY(v), behavior: 'instant' }); t = v; }, get t() { return t; }, stats: () => ({ dpr: world?.dpr, maxY, marks: marks.length }) };
}
boot();
