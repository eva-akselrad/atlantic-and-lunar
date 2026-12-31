/* Cut a headline into fixed lines at its widest, so letters can stretch without re-wrapping. */
export function splitLines(h) {
  h.dataset.text ??= h.textContent; h.style.transition = 'none'; h.style.fontStretch = '200%'; h.textContent = '';
  const words = h.dataset.text.split(' ').map((w) => { const s = document.createElement('span'); s.style.display = 'inline'; s.textContent = w; h.append(s, ' '); return s; });
  const lines = []; let y = null; for (const s of words) { const top = s.offsetTop; if (y === null || Math.abs(top - y) > 6) { lines.push([]); y = top; } lines.at(-1).push(s.textContent); }
  h.innerHTML = ''; lines.forEach((l, i) => { const s = document.createElement('span'); s.className = 'line'; s.textContent = l.join(' ') + (i < lines.length - 1 ? ' ' : ''); h.append(s); });
  h.style.fontStretch = ''; void h.offsetWidth; h.style.transition = '';
}
