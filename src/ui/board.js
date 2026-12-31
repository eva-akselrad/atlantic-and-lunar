/* Split-flap departures, driven by the visitor's real clock. */
const SET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:';
const TO = ['TRANQUILITY', 'HALFWAY', 'TRANQUILITY', 'FAR SIDE', 'TYCHO', 'TRANQUILITY', 'HALFWAY'];
const STATUS = ['FUELING', 'ON TIME', 'ON TIME', 'CREW LUNCH', 'ON TIME', 'POLISHING', 'ON TIME', 'ON TIME', 'WASHING', 'ON TIME'];
export const nextDeparture = (from = new Date(), k = 0) => { const d = new Date(from); d.setSeconds(0, 0); d.setMinutes((Math.floor(d.getMinutes() / 15) + 1 + k) * 15); return d; };
export const clock = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
/* One flap that riffles through letters until it lands on the right one */
export const makeFlip = (onClick, reduced) => (cell, to, delay) => {
  if (cell.dataset.to === to) return; cell.dataset.to = to; if (reduced) { cell.textContent = to; return; } let n = 4 + Math.floor(Math.random() * 7);
  const step = () => { if (cell.dataset.to !== to) return; n--; cell.textContent = n <= 0 ? to : SET[1 + Math.floor(Math.random() * (SET.length - 1))]; cell.classList.remove('go'); void cell.offsetWidth; cell.classList.add('go'); if (Math.random() < 0.2) onClick(); if (n > 0) setTimeout(step, 62); };
  setTimeout(step, delay);
};
export const makeCells = (el, n) => Array.from({ length: n }, () => { const f = document.createElement('i'); f.className = 'flap'; f.setAttribute('aria-hidden', 'true'); f.style.fontStyle = 'normal'; f.textContent = ' '; el.append(f); return f; });
const COLS = [['time', 5, 'Leaves'], ['to', 11, 'For'], ['gate', 2, 'Pad'], ['status', 10, 'Status']];

export function createBoard(el, onClick, reduced) {
  const rows = []; let shown = false;
  el.innerHTML = `<div class="row head" role="row">${COLS.map(([k, n, l]) => `<span class="${k}" role="columnheader" style="--n:${n}">${l}</span>`).join('')}</div>`;
  for (let r = 0; r < 5; r++) {
    const row = document.createElement('div'); row.className = 'row'; row.setAttribute('role', 'row'); const cols = {};
    for (const [k, n] of COLS) { const c = document.createElement('span'); c.className = `flaps ${k}`; c.setAttribute('role', 'cell'); const cells = makeCells(c, n); cols[k] = { c, cells }; row.append(c); }
    el.append(row); rows.push({ row, cols });
  }
  const flip = makeFlip(onClick, reduced);
  function refresh() {
    if (!shown) return; const now = new Date();
    rows.forEach(({ row, cols }, r) => {
      const d = nextDeparture(now, r), slot = Math.floor(d.getTime() / 9e5), mins = (d - now) / 6e4;
      const v = { time: clock(d).padStart(5), to: TO[slot % TO.length], gate: String(1 + (slot * 5) % 9), status: r === 0 ? (mins < 4 ? 'BOARDING' : 'FUELING') : STATUS[slot % STATUS.length === 0 ? 1 : slot % STATUS.length] };
      row.classList.toggle('lit', r === 0 && mins < 4);
      for (const [k, n] of COLS) { const s = v[k].padEnd(n); cols[k].c.setAttribute('aria-label', v[k].trim()); cols[k].cells.forEach((c, i) => flip(c, s[i], r * 110 + i * 22 + (k === 'to' ? 90 : k === 'status' ? 260 : 0))); }
    });
  }
  setInterval(refresh, 5000);
  return { show() { if (!shown) { shown = true; refresh(); } } };
}
