import * as THREE from 'three';
import { feature } from 'topojson-client';
import topo from 'world-atlas/land-110m.json';

/* Real coastlines (Natural Earth, public domain), softened so the shader can paint them. */
export function landTexture() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath();
  for (const f of feature(topo, topo.objects.land).features) for (const poly of f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]) for (const ring of poly) {
    ring.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
  }
  g.fill('evenodd');
  const b = document.createElement('canvas'); b.width = W; b.height = H; const h = b.getContext('2d'); h.filter = 'blur(5px)'; h.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(b); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
