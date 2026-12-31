import { sstep, clamp } from './scene/core.js';
import { makeFlip, makeCells } from './ui/board.js';
import { drawTicket, takeNumber } from './ui/ticket.js';
import { createRadio } from './ui/radio.js';
import { splitLines } from './ui/lines.js';
import { gpu, quality } from './ui/gfx.js';

const $ = (s, r = document) => r.querySelector(s), root = document.documentElement, frame = $('.frame');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, locked = () => root.classList.contains('sm-lock'), radio = createRadio();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const pocket = 500, most = 4;

/* Same order as the jars on the carousel */
const GOODS = [
  { id: 'harbor', name: 'Once around the harbor', price: 40, text: 'Up, one lap, down. For people who would like to say they have been, and also have a dentist appointment at four.', say: 'Good for nervous flyers. I am told I am one.', seat: 'Any you like', stub: '#cb3a20', small: 'Back before the kettle boils.' },
  { id: 'halfway', name: 'Halfway and back', price: 120, text: 'A day on the wheel. Walk all the way around, meet yourself coming the other way, and be home by supper.', say: 'Sit on the rim. The hub makes people giddy.', seat: 'Rim side', stub: '#1f6f76', small: 'Please hold on to your coffee.' },
  { id: 'tranquility', name: 'Tranquility return', price: 340, text: 'Three nights at the hotel with all of Earth in the window. Breakfast is included. Sunset is not, as it is up to two weeks away.', say: 'I went once. I pressed my own shirt.', seat: 'Window', stub: '#b3760c', small: 'Breakfast is at nine, Earth time.' },
  { id: 'farside', name: 'Far Side, one way', price: 90, text: 'The quietest place anyone has ever been. We used to sell a return as well, but nobody was using it.', say: 'I have never sold two of these to the same person.', seat: 'The chair', stub: '#0f3440', small: 'No calls. There is no signal.' },
  { id: 'car', name: 'A bed for your car', price: 160, text: 'Your car rides in the hold with a blanket and a night light. Eleven miles of lunar road are waiting for it.', say: 'Does it have a name? I will need it for the blanket.', seat: 'Parked', stub: '#c24a2c', small: 'Handbrake on, please.' },
  { id: 'carol', name: 'Front row for Carol', price: 210, text: 'A chair at the big window for all four minutes of the bright part. Sunglasses are provided. Explanations are not.', say: 'She likes it when you wave.', seat: 'Front row', stub: '#5b2f4c', small: 'Do not adjust your eyes.' },
];
const ADDED = ['Excellent. I will wrap it.', 'A fine choice. They are all fine choices.', 'In the bag. I love saying that.', 'Another one! You have the face of a traveler.'];

/* ---------- Walter ---------- */
const say = $('#say'); let sayT = 0; function speak(t, ms = 4600) { say.classList.remove('on'); clearTimeout(sayT); sayT = setTimeout(() => { say.textContent = t; say.classList.add('on'); sayT = setTimeout(() => say.classList.remove('on'), ms); }, 160); }

/* ---------- The ticket in front ---------- */
let hall = null, idx = 0, swapT = 0; const pitch = $('#pitch'), nameEl = $('#p-name');
function present(i, { quiet = false } = {}) {
  idx = ((i % 6) + 6) % 6; const g = GOODS[idx]; pitch.classList.remove('on'); clearTimeout(swapT); $('#p-count').textContent = `${idx + 1} of 6`;
  swapT = setTimeout(() => { nameEl.dataset.text = g.name; splitLines(nameEl); $('#p-text').textContent = g.text; $('#p-price').textContent = g.price; void pitch.offsetWidth; pitch.classList.add('on'); }, reduced || quiet ? 0 : 170);
  if (!quiet) { speak(g.say); radio.ding(idx); }
}
const go = (d) => { hall?.turn(d); present(idx + d); };
$('#prev').addEventListener('click', () => go(-1)); $('#next').addEventListener('click', () => go(1));
addEventListener('keydown', (e) => { if (e.target.matches('input') || locked() || scrollY > innerHeight * 0.6) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
{ // drag to spin, tap a jar to bring it round
  const hit = $('#hit'); let x0 = 0, lx = 0, vx = 0, on = false;
  hit.addEventListener('pointerdown', (e) => { on = true; x0 = lx = e.clientX; vx = 0; hit.setPointerCapture(e.pointerId); });
  hit.addEventListener('pointermove', (e) => { if (!on || !hall) return; const dx = e.clientX - lx; lx = e.clientX; vx = vx * 0.6 + dx * 0.4; hall.spin(dx * 0.0062); });
  const up = (e) => { if (!on) return; on = false; if (!hall) return; if (Math.abs(e.clientX - x0) < 7) { hall.settle(); const p = hall.pick(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (p !== null && p !== idx) { hall.show(p); present(p); } } else { const n = hall.settle(vx * 0.05); if (n !== idx) present(n); } };
  hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up);
}

/* ---------- The bag ---------- */
let bag = {}; try { bag = JSON.parse(store.get('al-bag')) || {}; } catch { bag = {}; } for (const k of Object.keys(bag)) { const n = Math.floor(Number(bag[k])); if (!GOODS.some((g) => g.id === k) || !(n > 0)) delete bag[k]; else bag[k] = Math.min(n, most); }
const flip = makeFlip(() => radio.click(), reduced), tEl = $('#total'), cells = makeCells(tEl, 10), sum = () => GOODS.reduce((a, g) => a + g.price * (bag[g.id] || 0), 0), count = () => Object.values(bag).reduce((a, b) => a + b, 0);
const lines = $('#lines'); const moon = $('.moons').outerHTML;
function renderBag() {
  store.set('al-bag', JSON.stringify(bag)); const n = count(), s = sum(); root.classList.toggle('has-bag', n > 0); $('#bag-count').textContent = n; $('#bag-link').setAttribute('aria-label', `Your bag, ${n} ${n === 1 ? 'ticket' : 'tickets'}`);
  const had = document.activeElement?.dataset?.k; lines.innerHTML = ''; for (const g of GOODS) { const q = bag[g.id]; if (!q) continue; const li = document.createElement('li'); li.innerHTML = `<strong>${g.name}</strong><span class="qty"><button type="button" data-k="${g.id}-" aria-label="One fewer: ${g.name}">&minus;</button><b>${q}</b><button type="button" data-k="${g.id}+" aria-label="One more: ${g.name}"${q >= most ? ' disabled' : ''}>+</button></span><span class="cost">${moon}${g.price * q}</span>`; lines.append(li); }
  if (had) lines.querySelector(`[data-k="${had}"]`)?.focus({ preventScroll: true });
  [...`${s} MOONS`.padStart(10)].forEach((c, i) => flip(cells[i], c, i * 24)); tEl.setAttribute('aria-label', `${s} moons`); hall?.total(s); $('#how-moons').textContent = s > pocket ? 'All 500 moons and a promise' : `The ${pocket} moons in your pocket`;
}
lines.addEventListener('click', (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; const id = k.slice(0, -1); bag[id] = clamp((bag[id] || 0) + (k.endsWith('+') ? 1 : -1), 0, most); if (!bag[id]) delete bag[id]; renderBag(); });
let added = 0; $('#add').addEventListener('click', () => { const g = GOODS[idx]; showBag(); if ((bag[g.id] || 0) >= most) return speak('Four of those is my limit. House rules.'); bag[g.id] = (bag[g.id] || 0) + 1; store.set('al-bag', JSON.stringify(bag)); hall?.sell(); setTimeout(() => { renderBag(); radio.ding(5); }, hall && !reduced ? 900 : 0); speak(ADDED[added++ % ADDED.length]); });

/* ---------- Paying a robot ---------- */
const desk = $('#bag-desk'), done = $('#done'), roll = $('#roll'), rc = $('#roll-canvas'), save = $('#save'); function showBag() { desk.hidden = false; done.hidden = true; }
const THANKS = { moons: (s) => s > pocket ? `Walter took your 500 moons and wrote down the promise. You owe him ${s - pocket}.` : `That leaves ${pocket - s} moons in your pocket. Do not spend them all on the wheel.`, joke: () => 'Walter has filed the joke under favorites. He will be telling it all week.', tab: () => 'It is on Walter\'s tab. He has not been told how tabs work.' };
$('#pay').addEventListener('submit', async (e) => {
  e.preventDefault(); const n = count(), s = sum(); if (!n) return; const f = new FormData(e.target), name = (f.get('name') || '').trim() || 'A mystery guest', btn = $('#pay-btn'); btn.disabled = true;
  const stored = Number(store.get('al-passenger')) || null, number = stored ?? await takeNumber(); if (number && !stored) store.set('al-passenger', number);
  await Promise.all([document.fonts.load('600 40px "Science Gothic"'), document.fonts.load('400 28px "Jost"')]);
  // every ticket is drawn at full size, then laid on one long roll
  const one = document.createElement('canvas'); one.width = 1680; one.height = 720; const W = 1120, H = 480, gap = 18; rc.width = W; rc.height = n * H + (n - 1) * gap; const g = rc.getContext('2d'); g.imageSmoothingQuality = 'high'; let y = 0; const names = [];
  for (const p of GOODS) for (let i = 0; i < (bag[p.id] || 0); i++) { drawTicket(one, { name, to: p.name, seat: p.seat, number, title: p.name, art: p.id, stubColor: p.stub, small: p.small }); g.drawImage(one, 0, y, W, H); y += H + gap; names.push(p.name); }
  rc.setAttribute('aria-label', `${n} ${n === 1 ? 'ticket' : 'tickets'} for ${name}: ${names.join(', ')}`);
  $('#done-title').dataset.text = `Thank you${(f.get('name') || '').trim() ? `, ${name}` : ''}`; $('#done-text').textContent = `${number ? `You are passenger ${number.toLocaleString('en-US')}. ` : ''}${THANKS[f.get('how')](s)}`;
  desk.hidden = true; done.hidden = false; splitLines($('#done-title')); roll.style.setProperty('--print', `${clamp(1.2 + n * 0.8, 2, 6)}s`); roll.classList.remove('printing'); void roll.offsetWidth; roll.classList.add('printing');
  rc.toBlob((b) => { if (save.href.startsWith('blob:')) URL.revokeObjectURL(save.href); save.href = URL.createObjectURL(b); }); hall?.cheer(); speak(`Thank you${(f.get('name') || '').trim() ? `, ${name}` : ''}. That felt very real.`, 6000); radio.ding(0); setTimeout(() => radio.ding(7), 260);
  bag = {}; renderBag(); btn.disabled = false; $('#done-title').focus({ preventScroll: true }); const r = done.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * 0.5) scrollTo({ top: scrollY + r.top - 110, behavior: reduced ? 'instant' : 'smooth' });
});
$('#again').addEventListener('click', () => { showBag(); scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' }); });
const toTill = () => scrollTo({ top: $('#till').offsetTop, behavior: reduced ? 'instant' : 'smooth' }); for (const a of [$('#bag-link'), $('.skip')]) a.addEventListener('click', (e) => { e.preventDefault(); toTill(); }); $('[data-top]').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' }); });

StageMenu.init({ transitions: false }); $('#radio').addEventListener('click', async (e) => e.currentTarget.setAttribute('aria-pressed', String(await radio.toggle())));

/* ---------- The loop ---------- */
let t = 0, target = 0, last = performance.now(), T0 = last, slow = 0, frames = 0, atTill = false;
function loop(now) {
  requestAnimationFrame(loop); const raw = now - last, dt = Math.min(raw / 1000, 0.05); last = now; if (!locked()) target = sstep(0.12, 0.92, scrollY / Math.max(1, $('#till').offsetTop)); t += (target - t) * (reduced ? 1 : 1 - Math.exp(-dt * 6)); if (!hall || document.hidden) return;
  if (t > 0.8 !== atTill) { atTill = t > 0.8; if (atTill && done.hidden) speak(count() ? 'Will that be everything? There is no rush. I do not sleep.' : 'Take your time. I have a very long warranty.'); }
  hall.frame(t, reduced ? 20 : 20 + (now - T0) / 1000, dt, reduced); const [mx, my] = hall.mouth(), w = innerWidth, sw = say.offsetWidth, left = mx < w * 0.5; say.classList.toggle('left', left); const x = clamp(left ? mx + 6 : mx - sw - 6, 12, w - sw - 12); const y = Math.max(84, my - say.offsetHeight); say.style.transform = `translate(${x}px, ${y}px)`; const r = (done.hidden ? desk : done).getBoundingClientRect(); say.classList.toggle('hush', r.top < y + say.offsetHeight && r.left < x + sw); frame.classList.toggle('away', r.top < 72);
  if (raw < 200) { slow += raw; if (++frames === 50) { if (slow / 50 > 24 && hall.dpr > 0.7) fit(hall.dpr * 0.82); slow = frames = 0; } }
}
let cap = 1; function fit(d) { const b = $('.backdrop'), w = b.clientWidth, h = b.clientHeight; cap = d ?? cap; hall.resize(w, h, Math.min(cap, Math.sqrt(3.4e6 / (w * h)))); }
let lw = innerWidth, lh = innerHeight; addEventListener('resize', () => { if (innerWidth === lw && Math.abs(innerHeight - lh) < 140) return; lw = innerWidth; lh = innerHeight; if (locked()) return; splitLines(nameEl); if (hall) fit(); });
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && !reduced) hall?.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });

(async function boot() {
  const curtain = $('#curtain'); await Promise.race([Promise.all([document.fonts.load('600 40px "Science Gothic"'), document.fonts.load('400 20px "Jost"')]), new Promise((r) => setTimeout(r, 2500))]); present(0, { quiet: true }); renderBag(); const g = gpu();
  if (g) try { const q = quality(g), { createHall } = await import('./scene/hall.js'); hall = await createHall($('#sky'), { quality: q, step: (v) => curtain.style.setProperty('--load', v) }); fit(Math.min(devicePixelRatio || 1, q === 'high' ? 1.75 : 1.5)); await hall.warm(); hall.total(sum()); hall.show(idx, true); } catch (err) { console.error('The hall could not open, showing the still picture instead.', err); hall = null; }
  if (!hall) root.classList.add('no-gl'); last = T0 = performance.now(); requestAnimationFrame(loop); requestAnimationFrame(() => requestAnimationFrame(() => { curtain.classList.add('open'); setTimeout(() => curtain.classList.add('gone'), reduced ? 0 : 1600); setTimeout(() => speak('Welcome in. Everything spins, please touch it.', 5200), 1500); }));
  window.__al = { ready: true, seek: (v) => { if (v >= 10) scrollTo({ top: $('#till').offsetTop, behavior: 'instant' }); else { scrollTo({ top: 0, behavior: 'instant' }); if (v !== idx) { hall?.show(v, true); present(v); } } }, stats: () => ({ dpr: hall?.dpr }) };
})();
