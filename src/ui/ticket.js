import { nextDeparture, clock } from './board.js';

const INK = '#0c2831', IVORY = '#fff4dc', RED = '#cb3a20', GOLD = '#f2a62c', SKY = '#a5d2d8', TEAL = '#2f8288';
export const future = (d = new Date()) => { const f = new Date(d); f.setFullYear(d.getFullYear() + 100); return f; };
export const longDate = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

/* The number is real: one shared counter, one ticket at a time. Offline, the machine makes do. */
export async function takeNumber() {
  try { const r = await fetch('/api/passenger', { method: 'POST' }); if (r.ok) return (await r.json()).number; } catch { /* no signal at the counter */ }
  return null;
}

export function drawTicket(canvas, { name, to, seat, number }) {
  const g = canvas.getContext('2d'), W = 1680, H = 720, stub = 1230, F = (w, s, st = 'normal') => { g.font = `${w} ${s}px "Science Gothic"`; g.fontStretch = st; }, T = (w, s) => { g.font = `${w} ${s}px "Jost"`; g.fontStretch = 'normal'; };
  g.clearRect(0, 0, W, H); g.save();
  // the card, with bites out of the perforation
  g.beginPath(); g.roundRect(0, 0, W, H, [48, 48, 48, 14]); g.clip(); g.fillStyle = IVORY; g.fillRect(0, 0, W, H);
  // scene: harbour sky, a big Moon, the ship on its way
  g.save(); g.beginPath(); g.rect(0, 0, stub, 330); g.clip(); g.fillStyle = SKY; g.fillRect(0, 0, stub, 330);
  g.fillStyle = '#f3ead2'; g.beginPath(); g.arc(970, 190, 168, 0, 7); g.fill(); g.fillStyle = '#d9d3bd'; [[910, 130, 38], [1040, 210, 52], [930, 250, 24], [1000, 105, 18], [1070, 120, 14]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  const tw = [[30, 120, 60], [96, 180, 34], [150, 90, 84], [250, 150, 46], [310, 210, 30], [370, 110, 70], [470, 170, 40], [540, 120, 62], [640, 196, 36], [700, 140, 50]];
  tw.forEach(([x, h, w], i) => { g.fillStyle = [TEAL, '#e9a184', IVORY][i % 3]; g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 330 - h * 0.7); g.quadraticCurveTo(x + w / 2, 330 - h * 1.25, x + w, 330 - h * 0.7); g.lineTo(x + w, 330); g.fill(); if (i % 2) { g.beginPath(); g.ellipse(x + w / 2, 330 - h * 0.86, w * 1.05, 11, 0, 0, 7); g.fillStyle = RED; g.fill(); } });
  g.strokeStyle = IVORY; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(560, 360); g.quadraticCurveTo(700, 190, 806, 142); g.stroke();
  g.translate(850, 118); g.rotate(1.12); g.scale(4.1, 4.1); g.translate(-16, -16); g.fillStyle = RED; g.fill(new Path2D('M16 1.500c3.600 4 5.200 8.600 5.200 13.300 0 1.500-.2 3-.5 4.400 3.600 2.200 6 5.500 6.800 10.300-2.700-2.600-5.300-3.900-8.300-4.300L17.500 30h-3l-1.700-4.800c-3 .4-5.600 1.700-8.300 4.300.8-4.800 3.200-8.100 6.800-10.300-.3-1.400-.5-2.900-.5-4.400C10.800 10.100 12.400 5.500 16 1.500Z')); g.fillStyle = IVORY; g.beginPath(); g.arc(16, 13.500, 2.700, 0, 7); g.fill(); g.restore();
  // words
  const dep = nextDeparture(), fit = (s, w, size, wt = 500) => { let z = size; do { F(wt, z, 'expanded'); z -= 2; } while (g.measureText(s).width > w && z > 18); };
  g.textBaseline = 'alphabetic'; g.fillStyle = INK; fit(`New York to ${to}`, stub - 120, 74, 600); g.fillText(`New York to ${to}`, 60, 434);
  const cell = (l, v, x, y, w) => { T(400, 28); g.fillStyle = '#3c5a62'; g.fillText(l, x, y); g.fillStyle = INK; fit(v, w, 40); g.fillText(v, x, y + 48); };
  cell('Passenger', name, 60, 510, 560); cell('Leaves', clock(dep), 680, 510, 200); cell('Seat', seat, 900, 510, 290);
  T(400, 28); g.fillStyle = '#3c5a62'; g.fillText(`${longDate(future())}. Arrive in good spirits.`, 60, 664);
  // stub
  g.fillStyle = RED; g.fillRect(stub, 0, W - stub, H); g.strokeStyle = IVORY; g.lineWidth = 6; g.setLineDash([2, 18]); g.lineCap = 'round'; g.beginPath(); g.moveTo(stub, 40); g.lineTo(stub, H - 30); g.stroke(); g.setLineDash([]);
  g.fillStyle = IVORY; F(600, 38, 'expanded'); g.fillText('Atlantic', stub + 48, 92); g.fillText('& Lunar', stub + 48, 138);
  T(400, 28); g.fillText('Passenger number', stub + 48, 530); const num = number ? number.toLocaleString('en-US') : 'Standby'; fit(num, W - stub - 96, 92, 600); g.fillText(num, stub + 48, 618); T(400, 28); g.fillText('evaakselrad.com', stub + 48, 672);
  // punch pattern: the number, in binary, as portholes
  const bits = (number || 1965).toString(2).padStart(20, '0').slice(-20); for (let i = 0; i < 20; i++) { const x = stub + 72 + (i % 5) * 76, y = 210 + Math.floor(i / 5) * 68; g.beginPath(); g.arc(x, y, 23, 0, 7); g.fillStyle = bits[i] === '1' ? GOLD : '#a82c15'; g.fill(); }
  g.restore(); g.globalCompositeOperation = 'destination-out'; for (const y of [0, H]) { g.beginPath(); g.arc(stub, y, 26, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  canvas.setAttribute('aria-label', `Ticket for ${name}, New York to ${to}, ${longDate(future())}, leaving ${clock(dep)}, ${seat} seat, passenger number ${num}`);
}
