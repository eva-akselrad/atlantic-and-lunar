/* Cabin radio. Everything is synthesised: vibraphone, bass, brushes, a warm pad and a theremin. */
const BPM = 100, BEAT = 60 / BPM, BARS = 16, hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CH = { Dm9: [38, [53, 57, 60, 64]], G13: [43, [53, 57, 59, 64]], CM9: [36, [52, 55, 59, 62]], A7: [45, [55, 58, 61, 64]], Em7: [40, [55, 59, 62, 66]], FM9: [41, [57, 60, 64, 67]], Bb13: [46, [56, 60, 62, 67]], C69: [36, [52, 57, 62, 67]] };
const TUNE = ['Dm9', 'G13', 'CM9', 'A7', 'Dm9', 'G13', 'Em7', 'A7', 'FM9', 'Bb13', 'Em7', 'A7', 'Dm9', 'G13', 'C69', 'C69'];
const LEAD = [[[0.5, 76, 1.4], [2, 74, 0.5], [2.5, 72, 1.5]], [[0.5, 71, 1], [1.5, 72, 0.5], [2, 74, 2]], [[0.5, 67, 0.5], [1, 71, 0.5], [1.5, 74, 1], [2.5, 76, 1.5]], [[0, 73, 2.5], [3, 69, 1]], [[0.5, 77, 1.4], [2, 76, 0.5], [2.5, 74, 1.5]], [[0.5, 72, 0.5], [1, 74, 0.5], [1.5, 76, 2.4]], [[0.5, 79, 1.4], [2, 78, 0.5], [2.5, 74, 1.5]], [[0, 73, 1], [1, 76, 1], [2, 79, 2]], [[0, 81, 3], [3, 79, 1]], [[0, 77, 1.5], [1.5, 74, 2.4]], [[0, 79, 2], [2, 76, 1], [3, 74, 1]], [[0, 73, 3]], [[0.5, 77, 1], [1.5, 76, 1], [2.5, 74, 1.5]], [[0, 71, 1.5], [1.5, 69, 0.5], [2, 71, 2]], [[0, 72, 3.6]], []];

export function buildBand(ac, out) {
  const now = ac.currentTime, master = ac.createGain(), comp = ac.createDynamicsCompressor(), tone = ac.createBiquadFilter(); comp.threshold.value = -16; comp.ratio.value = 3; tone.type = 'lowpass'; tone.frequency.value = 12000; master.gain.value = 1.15; tone.connect(master); master.connect(comp); comp.connect(out);
  const len = Math.floor(ac.sampleRate * 2.6), ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  const rev = ac.createConvolver(); rev.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.2; rev.connect(wet); wet.connect(tone); const dl = ac.createDelay(1.5), fb = ac.createGain(), dw = ac.createGain(); dl.delayTime.value = BEAT * 0.75; fb.gain.value = 0.36; dw.gain.value = 0.22; dl.connect(fb); fb.connect(dl); dl.connect(dw); dw.connect(tone);
  const nl = ac.sampleRate, nb = ac.createBuffer(1, nl, nl), nd = nb.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
  const bus = (g, r = 0, d = 0, pan = 0) => { const n = ac.createGain(), p = ac.createStereoPanner(); n.gain.value = g; p.pan.value = pan; n.connect(p); p.connect(tone); if (r) { const s = ac.createGain(); s.gain.value = r; p.connect(s); s.connect(rev); } if (d) { const s = ac.createGain(); s.gain.value = d; p.connect(s); s.connect(dl); } return n; };
  const vib = bus(0.15, 0.7, 0.2, 0.22), bass = bus(0.36), perc = bus(0.1, 0.15, 0, -0.25), kick = bus(0.34), pad = bus(0.05, 0.9), lead = bus(0.085, 1.1, 0.5, -0.1), blip = bus(0.028, 0.6, 1, 0.5), fx = bus(0.5, 0.4);
  const trem = ac.createOscillator(), tg = ac.createGain(); trem.frequency.value = 5.2; tg.gain.value = 0.04; trem.connect(tg); tg.connect(vib.gain); trem.start(now);
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const osc = (type, f, t, dur, dest) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(t + dur); return o; };
  const noise = (t, dur, type, f, peak, dest) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = type; b.frequency.value = f; env(g, t, 0.004, peak, dur); s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5, dur + 0.05); };
  const bell = (m, t, v, dest = vib, dur = 1.9) => { const g = ac.createGain(), mg = ac.createGain(), f = hz(m); env(g, t, 0.004, v, dur); mg.gain.setValueAtTime(f * 1.7 * v, t); mg.gain.exponentialRampToValueAtTime(0.01, t + 0.5); osc('sine', f * 4, t, dur + 0.1, mg); const c = osc('sine', f, t, dur + 0.1, g); mg.connect(c.frequency); g.connect(dest); };
  // theremin: one voice that never lets go of the note
  const th = ac.createOscillator(), th2 = ac.createOscillator(), tgn = ac.createGain(), vb = ac.createOscillator(), vbg = ac.createGain(), t2g = ac.createGain(); th.type = 'sine'; th2.type = 'triangle'; t2g.gain.value = 0.25; vb.frequency.value = 5.7; vbg.gain.value = 0; tgn.gain.value = 0; vb.connect(vbg); vbg.connect(th.detune); vbg.connect(th2.detune); th.connect(tgn); th2.connect(t2g); t2g.connect(tgn); tgn.connect(lead); [th, th2, vb].forEach((o) => o.start(now));
  function bar(b, t, first) {
    const [root, notes] = CH[TUNE[b]], B = BEAT, odd = b % 2;
    [[0, 0, 1], [1.5, 7, 0.75], [2, 7, 0.8], [3.5, 0, 0.7]].forEach(([q, iv, v]) => { const g = ac.createGain(); env(g, t + q * B, 0.012, v, 0.5); osc('triangle', hz(root + (iv && root > 42 ? iv - 12 : iv)), t + q * B, 0.7, g); g.connect(bass); });
    (odd ? [0.5, 2, 3.5] : [0, 1.5, 3]).forEach((q, i) => notes.forEach((n, j) => bell(n + 12, t + q * B + j * 0.008, (i ? 0.5 : 0.8) * (0.8 + Math.random() * 0.3))));
    for (let i = 0; i < 8; i++) noise(t + i * B / 2, 0.055, 'highpass', 7200, i % 2 ? 0.7 : 0.4, perc); [0, 2].forEach((q) => { const g = ac.createGain(); env(g, t + q * B, 0.003, 0.8, 0.16); const o = osc('sine', 112, t + q * B, 0.25, g); o.frequency.exponentialRampToValueAtTime(48, t + q * B + 0.09); g.connect(kick); }); (odd ? [1, 2.5] : [0, 1.5, 3]).forEach((q) => { const g = ac.createGain(); env(g, t + q * B, 0.002, 0.7, 0.035); osc('triangle', 1720, t + q * B, 0.06, g); g.connect(perc); });
    notes.forEach((n) => [-6, 6].forEach((dt) => { const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 850; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + B); g.gain.linearRampToValueAtTime(0.0001, t + 4.4 * B); const o = osc('sawtooth', hz(n), t, 4.5 * B, f); o.detune.value = dt; f.connect(g); g.connect(pad); }));
    if (!first) LEAD[b].forEach(([q, m, d], i) => { const s = t + q * B, e = s + d * B; [th.frequency, th2.frequency].forEach((p) => p.setTargetAtTime(hz(m), s, 0.045)); if (i === 0) tgn.gain.setTargetAtTime(0.9, s, 0.07); vbg.gain.setTargetAtTime(3, s, 0.02); vbg.gain.setTargetAtTime(26, s + 0.22, 0.16); if (i === LEAD[b].length - 1) tgn.gain.setTargetAtTime(0.0, e - 0.08, 0.11); });
    if (b % 4 === 3 || first) for (let i = 0; i < 6; i++) { const g = ac.createGain(), s = t + (2 + i * 0.25) * B; env(g, s, 0.002, 0.8, 0.07); osc('square', hz(notes[(i * 3) % 4] + 36), s, 0.1, g); g.connect(blip); }
    if (b === 15) [60, 64, 67, 69, 74, 76, 79, 84].forEach((n, i) => bell(n, t + i * B / 2, 0.6));
  }
  // engine
  const eng = ac.createBufferSource(), ef = ac.createBiquadFilter(), eg = ac.createGain(); eng.buffer = nb; eng.loop = true; ef.type = 'lowpass'; ef.frequency.value = 90; ef.Q.value = 0.6; eg.gain.value = 0; eng.connect(ef); ef.connect(eg); eg.connect(comp); eng.start(now);
  return { bar, tone, wet, ding(n = 0) { bell(76 + n, ac.currentTime + 0.01, 0.7, fx, 1.4); bell(72 + n, ac.currentTime + 0.2, 0.6, fx, 1.7); }, click() { noise(ac.currentTime, 0.02, 'bandpass', 2400 + Math.random() * 900, 0.5, perc); }, engine(v, f) { eg.gain.setTargetAtTime(v, ac.currentTime, 0.15); ef.frequency.setTargetAtTime(f, ac.currentTime, 0.2); } };
}

export function createRadio() {
  let ac = null, band = null, on = false, next = 0, n = 0, timer = 0;
  const tick = () => { while (next < ac.currentTime + 0.5) { band.bar(n % BARS, next, n < 2); next += 4 * BEAT; n++; } };
  return {
    get on() { return on; },
    async toggle() {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); band = buildBand(ac, ac.destination); }
      on = !on; clearInterval(timer);
      if (on) { await ac.resume(); if (next < ac.currentTime) { next = ac.currentTime + 0.08; n = 0; } tick(); timer = setInterval(tick, 120); } else await ac.suspend();
      return on;
    },
    scene(t, thrust) { if (!on) return; const ground = t < 2.2 ? 1 : 0.16; band.engine(thrust * 1.5 * ground, 70 + thrust * 240); band.tone.frequency.setTargetAtTime(t > 10 && t < 11.4 ? 15000 : t > 2.6 && t < 3.4 ? 1500 : 12000, ac.currentTime, 0.4); band.wet.gain.setTargetAtTime(t > 10 && t < 11.4 ? 0.6 : 0.2, ac.currentTime, 0.4); },
    ding(k) { if (on) band.ding(k); }, click() { if (on) band.click(); },
  };
}
