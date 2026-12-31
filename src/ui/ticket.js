import { nextDeparture, clock } from './board.js';

const INK = '#0c2831', IVORY = '#fff4dc', RED = '#cb3a20', GOLD = '#f2a62c', SKY = '#a5d2d8', TEAL = '#2f8288';
export const future = (d = new Date()) => { const f = new Date(d); f.setFullYear(d.getFullYear() + 100); return f; };
export const longDate = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const SHIP = new Path2D('M16 1.500c3.600 4 5.200 8.600 5.200 13.300 0 1.500-.2 3-.5 4.400 3.600 2.200 6 5.500 6.800 10.300-2.700-2.600-5.300-3.900-8.300-4.300L17.500 30h-3l-1.700-4.800c-3 .4-5.600 1.700-8.300 4.300.8-4.800 3.200-8.100 6.800-10.300-.3-1.400-.5-2.900-.5-4.400C10.800 10.100 12.400 5.500 16 1.500Z');
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, sky = (g, w, c) => { g.fillStyle = c; g.fillRect(0, 0, w, 330); };
const ship = (g, x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.translate(-16, -16); g.fillStyle = RED; g.fill(SHIP); disc(g, 16, 13.5, 2.7, IVORY); g.restore(); };
const trail = (g, x0, y0, cx, cy, x1, y1) => { g.strokeStyle = IVORY; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); };
const moonDisc = (g, x, y, r) => { disc(g, x, y, r, '#f3ead2'); [[-60, -60, 38], [70, 20, 52], [-40, 60, 24], [30, -85, 18], [100, -70, 14]].forEach(([a, b, c]) => disc(g, x + a * r / 168, y + b * r / 168, c * r / 168, '#d9d3bd')); };
const stars = (g, w, n, seed) => { for (let i = 0; i < n; i++) { const q = Math.abs(Math.sin(i * 91.7 + seed) * 43758.5) % 1, r = Math.abs(Math.sin(i * 47.3 + seed) * 24634.6) % 1; disc(g, q * w, r * 330, 1.5 + ((i * 7) % 5) * 0.8, i % 5 ? IVORY : GOLD); } };
const town = (g) => [[30, 120, 60], [96, 180, 34], [150, 90, 84], [250, 150, 46], [310, 210, 30], [370, 110, 70], [470, 170, 40], [540, 120, 62], [640, 196, 36], [700, 140, 50]].forEach(([x, h, w], i) => { g.fillStyle = [TEAL, '#e9a184', IVORY][i % 3]; g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 330 - h * 0.7); g.quadraticCurveTo(x + w / 2, 330 - h * 1.25, x + w, 330 - h * 0.7); g.lineTo(x + w, 330); g.fill(); if (i % 2) { g.beginPath(); g.ellipse(x + w / 2, 330 - h * 0.86, w * 1.05, 11, 0, 0, 7); g.fillStyle = RED; g.fill(); } });
/* The picture on the front depends on where you are going */
const ART = {
  moon: (g, w) => { sky(g, w, SKY); moonDisc(g, 970, 190, 168); town(g); trail(g, 560, 360, 700, 190, 806, 142); ship(g, 850, 118, 1.12, 4.1); },
  harbor: (g, w) => { sky(g, w, SKY); disc(g, 1010, 330, 150, GOLD); disc(g, 1010, 330, 112, IVORY); town(g); g.strokeStyle = IVORY; g.lineWidth = 22; g.setLineDash([2, 40]); g.lineCap = 'round'; g.beginPath(); g.ellipse(520, 300, 420, 220, 0, Math.PI * 1.02, Math.PI * 1.86); g.stroke(); g.setLineDash([]); ship(g, 930, 214, 2.5, 3.6); },
  halfway: (g, w) => { sky(g, w, INK); stars(g, w, 70, 3); const x = 860, y = 168; g.strokeStyle = IVORY; g.lineWidth = 34; g.beginPath(); g.arc(x, y, 118, 0, 7); g.stroke(); g.strokeStyle = RED; g.lineWidth = 8; g.beginPath(); g.arc(x, y, 143, 0, 7); g.stroke(); g.strokeStyle = IVORY; g.lineWidth = 12; for (let i = 0; i < 3; i++) { const a = i * 1.047 + 0.3; g.beginPath(); g.moveTo(x - Math.cos(a) * 110, y - Math.sin(a) * 110); g.lineTo(x + Math.cos(a) * 110, y + Math.sin(a) * 110); g.stroke(); } disc(g, x, y, 34, IVORY); disc(g, x, y, 14, GOLD); for (let i = 0; i < 18; i++) disc(g, x + Math.cos(i * 0.349) * 118, y + Math.sin(i * 0.349) * 118, 5, GOLD); trail(g, 60, 350, 330, 300, 520, 206); ship(g, 566, 186, 1.18, 4); },
  tranquility: (g, w) => { sky(g, w, INK); stars(g, w, 60, 8); disc(g, 1050, 96, 66, TEAL); disc(g, 1030, 80, 26, '#7b8a4e'); g.fillStyle = '#d9d3bd'; g.beginPath(); g.ellipse(615, 372, 900, 132, 0, 0, 7); g.fill(); g.fillStyle = IVORY; g.beginPath(); g.moveTo(560, 300); g.lineTo(586, 130); g.lineTo(634, 130); g.lineTo(660, 300); g.fill(); g.beginPath(); g.ellipse(610, 126, 220, 42, 0, 0, 7); g.fill(); g.fillStyle = RED; g.beginPath(); g.ellipse(610, 106, 214, 34, 0, Math.PI, 0); g.fill(); for (let i = 0; i < 13; i++) disc(g, 430 + i * 30, 128, 7, GOLD); g.fillStyle = TEAL; g.beginPath(); g.ellipse(610, 78, 92, 20, 0, Math.PI, 0); g.fill(); g.fillRect(606, 24, 8, 40); disc(g, 610, 22, 9, RED); [[230, 74], [930, 88]].forEach(([x, r]) => { g.fillStyle = SKY; g.beginPath(); g.arc(x, 300, r, Math.PI, 0); g.fill(); g.fillStyle = '#7b8a4e'; g.fillRect(x - r, 296, r * 2, 10); }); },
  farside: (g, w) => { sky(g, w, '#071a21'); stars(g, w, 170, 5); g.fillStyle = '#7f8788'; g.beginPath(); g.ellipse(615, 372, 900, 112, 0, 0, 7); g.fill(); g.strokeStyle = IVORY; g.lineWidth = 8; g.beginPath(); g.moveTo(560, 292); g.lineTo(596, 118); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? IVORY : TEAL; g.beginPath(); g.moveTo(598, 104); g.arc(598, 186, 124, Math.PI * (1.17 + i * 0.111), Math.PI * (1.17 + (i + 1) * 0.111)); g.closePath(); g.fill(); } g.strokeStyle = RED; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(640, 226); g.lineTo(684, 276); g.lineTo(790, 268); g.stroke(); disc(g, 652, 214, 15, '#c98d63'); g.strokeStyle = GOLD; g.lineWidth = 20; g.beginPath(); g.moveTo(662, 236); g.lineTo(694, 262); g.stroke(); },
  car: (g, w) => { sky(g, w, '#f8d684'); disc(g, 960, 120, 84, IVORY); g.fillStyle = '#d3cabb'; g.fillRect(0, 262, w, 80); g.fillStyle = INK; g.fillRect(0, 284, w, 22); g.fillStyle = GOLD; for (let i = 0; i < 16; i++) g.fillRect(20 + i * 80, 292, 44, 6); g.fillStyle = SKY; g.beginPath(); g.ellipse(590, 178, 96, 84, 0, Math.PI, 0); g.fill(); g.fillStyle = RED; g.beginPath(); g.moveTo(330, 210); g.quadraticCurveTo(420, 166, 600, 168); g.lineTo(770, 168); g.lineTo(870, 96); g.lineTo(862, 200); g.quadraticCurveTo(740, 250, 560, 246); g.quadraticCurveTo(380, 246, 330, 210); g.fill(); g.strokeStyle = IVORY; g.lineWidth = 9; g.beginPath(); g.moveTo(352, 212); g.lineTo(850, 206); g.stroke(); disc(g, 356, 206, 14, IVORY); g.strokeStyle = IVORY; g.lineWidth = 10; g.lineCap = 'round'; [[60, 150, 200], [120, 200, 170], [40, 238, 230]].forEach(([x, y, l]) => { g.beginPath(); g.moveTo(1230 - x - l, y); g.lineTo(1230 - x, y); g.stroke(); }); },
  carol: (g, w) => { const cs = [RED, GOLD, '#f8d684', TEAL, INK, '#8c2350']; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + 0.1; g.fillStyle = cs[(i * 5) % 6]; g.beginPath(); g.moveTo(820, 160); g.lineTo(820 + Math.cos(a) * 1100, 160 + Math.sin(a) * 1100); g.lineTo(820 + Math.cos(a + 0.26) * 1100, 160 + Math.sin(a + 0.26) * 1100); g.fill(); } for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 120 + i * 17; disc(g, 820 + Math.cos(a) * r, 160 + Math.sin(a) * r * 0.62, 9 + (i * 13) % 34, '#071a21'); } disc(g, 820, 160, 78, IVORY); trail(g, 150, 360, 280, 300, 402, 250); ship(g, 446, 228, 1.2, 4); },
};

/* The number is real: one shared counter, one ticket at a time. Offline, the machine makes do. */
export async function takeNumber() {
  try { const r = await fetch('/api/passenger', { method: 'POST' }); if (r.ok) return (await r.json()).number; } catch { /* no signal at the counter */ }
  return null;
}

export function drawTicket(canvas, { name, to, seat, number, title = `New York to ${to}`, art = 'moon', stubColor = RED, small = 'Arrive in good spirits.' }) {
  const g = canvas.getContext('2d'), W = 1680, H = 720, stub = 1230, F = (w, s, st = 'normal') => { g.font = `${w} ${s}px "Science Gothic"`; g.fontStretch = st; }, T = (w, s) => { g.font = `${w} ${s}px "Jost"`; g.fontStretch = 'normal'; };
  g.clearRect(0, 0, W, H); g.save();
  // the card, with bites out of the perforation
  g.beginPath(); g.roundRect(0, 0, W, H, [48, 48, 48, 14]); g.clip(); g.fillStyle = IVORY; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.rect(0, 0, stub, 330); g.clip(); (ART[art] || ART.moon)(g, stub); g.restore();
  // words
  const dep = nextDeparture(), fit = (s, w, size, wt = 500) => { let z = size; do { F(wt, z, 'expanded'); z -= 2; } while (g.measureText(s).width > w && z > 18); };
  g.textBaseline = 'alphabetic'; g.fillStyle = INK; fit(title, stub - 120, 74, 600); g.fillText(title, 60, 434);
  const cell = (l, v, x, y, w) => { T(400, 28); g.fillStyle = '#3c5a62'; g.fillText(l, x, y); g.fillStyle = INK; fit(v, w, 40); g.fillText(v, x, y + 48); };
  cell('Passenger', name, 60, 510, 560); cell('Leaves', clock(dep), 680, 510, 200); cell('Seat', seat, 900, 510, 290);
  T(400, 28); g.fillStyle = '#3c5a62'; g.fillText(`${longDate(future())}. ${small}`, 60, 664);
  // stub
  g.fillStyle = stubColor; g.fillRect(stub, 0, W - stub, H); g.strokeStyle = IVORY; g.lineWidth = 6; g.setLineDash([2, 18]); g.lineCap = 'round'; g.beginPath(); g.moveTo(stub, 40); g.lineTo(stub, H - 30); g.stroke(); g.setLineDash([]);
  g.fillStyle = IVORY; F(600, 38, 'expanded'); g.fillText('Atlantic', stub + 48, 92); g.fillText('& Lunar', stub + 48, 138);
  T(400, 28); g.fillText('Passenger number', stub + 48, 530); const num = number ? number.toLocaleString('en-US') : 'Standby'; fit(num, W - stub - 96, 92, 600); g.fillText(num, stub + 48, 618); T(400, 28); g.fillText('evaakselrad.com', stub + 48, 672);
  // punch pattern: the number, in binary, as portholes
  const bits = (number || 1965).toString(2).padStart(20, '0').slice(-20); for (let i = 0; i < 20; i++) { const x = stub + 72 + (i % 5) * 76, y = 210 + Math.floor(i / 5) * 68; g.beginPath(); g.arc(x, y, 23, 0, 7); g.fillStyle = bits[i] === '1' ? GOLD : 'rgba(12,40,49,.28)'; g.fill(); }
  g.restore(); g.globalCompositeOperation = 'destination-out'; for (const y of [0, H]) { g.beginPath(); g.arc(stub, y, 26, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  canvas.setAttribute('aria-label', `Ticket for ${name}, ${title}, ${longDate(future())}, leaving ${clock(dep)}, ${seat} seat, passenger number ${num}`);
}
