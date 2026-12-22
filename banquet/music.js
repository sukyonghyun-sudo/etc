import { BEAT } from './motion.js';
// A small original waltz, synthesised live. It sours as the painting decays.
export class Music {
  constructor() { this.tense = 0; this.fire = 0; this.on = false; this.decay = 0; this.i = 0; }
  start() {
    if (this.ac) { this.ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ac = this.ac = new C(), m = this.m = ac.createGain(), cp = ac.createDynamicsCompressor(); m.gain.value = .5; m.connect(cp).connect(ac.destination);
    const L = ac.sampleRate * 2.6 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); }
    const cv = this.rv = ac.createConvolver(); cv.buffer = ir; const w = ac.createGain(); w.gain.value = .32; cv.connect(w).connect(m); this.next = ac.currentTime + .1; this.room(); setInterval(() => this.tick(), 40);
  }
  note(n, t, d, v, type = 'sawtooth', cut = 2400) {
    const ac = this.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), fq = 440 * Math.pow(2, (n - 69) / 12), wob = (Math.random() - .5) * 90 * this.decay;
    o.type = type; o2.type = 'triangle'; o.frequency.value = fq; o2.frequency.value = fq * 2.003; o.detune.value = wob - this.decay * 60; o2.detune.value = -wob;
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(260, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.m); g.connect(this.rv); o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05);
  }
  tick() {
    this.mur?.gain.setTargetAtTime(this.on ? .55 : 0, this.ac.currentTime, this.on ? 1.2 : .12);
    this.fb?.gain.setTargetAtTime(this.fire * .5, this.ac.currentTime, .8); if (this.ac.state == 'running') this.dread();
    if (!this.on || this.ac.state != 'running') { this.next = this.ac.currentTime + .08; return; }
    const CH = [[38, 57, 62, 65], [38, 57, 62, 65], [43, 58, 62, 67], [45, 57, 61, 64], [38, 57, 62, 65], [34, 58, 62, 65], [43, 58, 62, 67], [45, 57, 61, 67]];
    const ME = [[74, 77, 81], [82, 81, 77], [79, 82, 86], [85, 0, 81], [86, 81, 77], [74, 77, 82], [81, 79, 76], [73, 76, 79], [77, 76, 74], [81, 0, 86], [87, 86, 82], [81, 85, 88], [89, 86, 81], [82, 77, 74], [76, 79, 76], [74, 0, 0]];
    while (this.next < this.ac.currentTime + .15) {
      const b = this.i / 3 | 0, k = this.i % 3, c = CH[b % 8], t = this.next, m = ME[b % 16][k];
      if (!k) this.note(c[0], t, 1.1, .20, 'triangle', 900); else for (const n of c.slice(1)) this.note(n, t, .3, .045);
      if (m) { this.note(m, t, .7, .10, 'sawtooth', 3400); if ((b >> 4) % 2) this.note(m - 12, t, .6, .05); }
      this.next += (BEAT + (k == 1 ? .012 : -.006)) * (1 + this.decay * .3 * (Math.random() - .3)) * (this.rate || 1); this.i++;
    }
  }
  // Under the dark: 1 is a drone that never resolves, 2 is running. Three knocks of the old door keep time in both.
  dread() {
    const a = this.ac, now = a.currentTime; if (!this.tense) { this.tn = now + .05; this.ti = 0; return; }
    while (this.tn < now + .15) {
      const t = this.tn, i = this.ti++; if (this.tense == 1) { if (i % 4 == 0) { this.note(26, t, 3.4, .13, 'sawtooth', 240); this.note(32 + (i % 8 ? 1 : 0), t, 3.2, .06, 'sawtooth', 300); } if (i % 8 < 3) this.note(23, t, .20, .30, 'triangle', 170); if (i % 5 == 3) for (const n of [86, 87, 93]) this.note(n - (i % 3), t, 1.6, .010, 'sawtooth', 5200); this.tn += .62; }
      else { const P = [38, 38, 41, 38, 44, 43, 38, 37]; this.note(P[i % 8] - 12, t, .16, .15, 'sawtooth', 1100); if (i % 8 == 0 || i % 8 == 3 || i % 8 == 6) { this.note(22, t, .22, .42, 'triangle', 200); this.thud(t, .35); } if (i % 16 > 9) this.note(P[i % 8] + 36, t, .12, .045, 'sawtooth', 6500); this.tn += .158; }
    }
  }
  thud(t, v, f0 = 420) { const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.nb; f.type = 'lowpass'; f.frequency.value = f0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); s.connect(f).connect(g); g.connect(this.m); g.connect(this.rv); s.start(t, Math.random()); s.stop(t + .2); }
  // Breath: in or out. kind 0 quiet, 1 ragged, 2 his, close by.
  breath(inn, v, kind = 0, pan = 0) {
    const a = this.ac; if (!a || a.state != 'running') return; const t = a.currentTime, L = kind == 1 ? .5 : kind == 2 ? 1.5 : .95, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), p = a.createStereoPanner?.() ?? a.createGain(); if (p.pan) p.pan.value = Math.max(-1, Math.min(1, pan)); if (!v) v = .5;
    s.buffer = this.nb; f.type = 'bandpass'; f.Q.value = kind == 2 ? 2.4 : 1.1; const [x, y] = kind == 2 ? [420, 260] : inn ? [700, 1500] : [1100, 480]; f.frequency.setValueAtTime(x, t); f.frequency.linearRampToValueAtTime(y, t + L); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .6, t + L * .35); g.gain.linearRampToValueAtTime(0, t + L); s.connect(f).connect(g).connect(p); p.connect(this.m); s.start(t, Math.random()); s.stop(t + L + .05);
  }
  // A knife dragged along stone somewhere to one side.
  scrape(pan, v) {
    const a = this.ac; if (!a || a.state != 'running') return; const t = a.currentTime, L = 1.1 + Math.random() * .9, p = a.createStereoPanner?.() ?? a.createGain(); if (p.pan) p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.m); p.connect(this.rv); const e = a.createGain(); e.connect(p); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .12); for (let i = 1; i < 9; i++) e.gain.linearRampToValueAtTime(v * (.35 + .65 * Math.random()), t + L * i / 9); e.gain.linearRampToValueAtTime(0, t + L);
    for (const [q, k, Q] of [[3400, 1, 9], [5150, .8, 14], [7600, .5, 12]]) { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.nb; s.loop = true; f.type = 'bandpass'; f.Q.value = Q; f.frequency.setValueAtTime(q * .9, t); f.frequency.linearRampToValueAtTime(q * (1 + .2 * Math.random()), t + L); g.gain.value = k * 1.6; s.connect(f).connect(g).connect(e); s.start(t, Math.random()); s.stop(t + L); }
  }
  // Beats played so far, so the dancers' feet land with the music.
  pos() { return this.on && this.ac?.state == 'running' && this.next ? this.i - (this.next - this.ac.currentTime) / (BEAT * (this.rate || 1)) : null; }
  // Heels: a knock of wood, a tick of leather; water and blood answer differently.
  foot(k, v, pan = 0, lady = false) {
    const a = this.ac; if (!a || a.state != 'running' || v < .02) return; const t = a.currentTime; if ((this.nf = (this.nf || []).filter(q => q > t - .25)).length > 7) return; this.nf.push(t);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), p = a.createStereoPanner?.() ?? a.createGain(), o = a.createOscillator(), og = a.createGain(), L = k == 'water' ? .32 : k == 'wet' ? .14 : k == 'glass' ? .3 : .045, j = .9 + Math.random() * .2; if (p.pan) p.pan.value = Math.max(-1, Math.min(1, pan));
    s.buffer = this.nb; f.type = k == 'glass' ? 'highpass' : 'bandpass'; f.frequency.value = j * (k == 'water' ? 620 : k == 'wet' ? 950 : k == 'glass' ? 5200 : lady ? 2900 : 1500); f.Q.value = k == 'dry' ? 1.6 : .8; g.gain.setValueAtTime(v * (k == 'water' ? .5 : .8), t); g.gain.exponentialRampToValueAtTime(.0006, t + L); s.connect(f).connect(g).connect(p);
    o.frequency.setValueAtTime(j * (k == 'glass' ? 3100 : lady ? 330 : 165), t); if (k != 'glass') o.frequency.exponentialRampToValueAtTime(lady ? 180 : 78, t + .05); og.gain.setValueAtTime(v * (k == 'water' ? .08 : k == 'glass' ? .12 : .5), t); og.gain.exponentialRampToValueAtTime(.0006, t + (k == 'glass' ? .5 : .07)); o.connect(og).connect(p); p.connect(this.m); p.connect(this.rv); s.start(t, Math.random()); s.stop(t + L); o.start(t); o.stop(t + .55);
  }
  // The room itself: wind in the vault, and the murmur of guests that dies with the music.
  room() {
    const a = this.ac, L = a.sampleRate * 2, b = this.nb = a.createBuffer(1, L, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    const bed = (fr, Q, v, lfo, to) => { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = Q; g.gain.value = v; l.frequency.value = lfo; lg.gain.value = v * .7; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(to); s.start(0, Math.random()); l.start(); };
    this.mur = a.createGain(); this.mur.gain.value = 0; this.mur.connect(this.m); this.mur.connect(this.rv); bed(190, 1.2, .10, .07, this.m); bed(430, 4, .10, 3.1, this.mur); bed(720, 6, .07, 4.3, this.mur); bed(1150, 7, .035, 5.2, this.mur);
    this.fb = a.createGain(); this.fb.gain.value = 0; this.fb.connect(this.m); bed(130, .8, .5, .4, this.fb); bed(900, .7, .16, 7.3, this.fb); // fire: a low roar, and pops scattered over a loop
    const cb = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), q = cb.getChannelData(0); for (let i = 0; i < 90; i++) { const p = Math.random() * (q.length - 900) | 0, v = Math.pow(Math.random(), 3); for (let k = 0; k < 700; k++) q[p + k] += (Math.random() * 2 - 1) * v * Math.exp(-k / (40 + 160 * Math.random())); } const cs = a.createBufferSource(); cs.buffer = cb; cs.loop = true; cs.connect(this.fb); cs.start();
  }
  hit(kind) {
    if (!this.ac) return; const t = this.ac.currentTime + .02;
    if (kind == 'get') [74, 81, 86, 93].forEach((n, i) => this.note(n, t + i * .07, 1.4, .12, 'triangle', 6000));
    if (kind == 'warn' || kind == 'knock') for (let i = 0; i < 3; i++) { const q = t + .05 + i * .46; this.thud(q, 1.1, 300); this.note(29, q, .3, .5, 'triangle', 240); this.note(41, q, .1, .12, 'square', 500); } // three knocks on the old door
    if (kind == 'grunt') { this.thud(t, .5, 700); this.breath(0, .5, 1); }
    if (kind == 'grab') { this.thud(t, 1.2, 900); this.note(20, t, .6, .7, 'square', 300); }
    if (kind == 'shove') { this.thud(t, 1, 500); this.foot('dry', .8); }
    if (kind == 'creak') { const a = this.ac, o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); for (let i = 1; i < 12; i++) o.frequency.linearRampToValueAtTime(60 + 60 * Math.random(), t + i * .14); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .4); g.gain.linearRampToValueAtTime(0, t + 1.7); o.connect(f).connect(g); g.connect(this.m); g.connect(this.rv); o.start(t); o.stop(t + 1.8); }
    if (kind == 'crash') { this.thud(t, 2, 260); this.note(17, t, 1.6, .9, 'square', 240); for (let i = 0; i < 22; i++) { const q = t + Math.pow(Math.random(), 2) * 1.3; this.note(64 + Math.random() * 40, q, .5 + Math.random(), .05 + .06 * Math.random(), 'square', 9000); this.thud(q, .3, 6000); } }
    if (kind == 'bell') for (const [r, v, d] of [[1, .30, 6], [2, .20, 4.5], [2.4, .16, 3.8], [3, .10, 3], [4.2, .07, 2], [.5, .22, 7]]) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.frequency.value = 196 * r; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(this.m); g.connect(this.rv); o.start(t); o.stop(t + d); }
    if (kind == 'paper') { this.thud(t, .22, 5200); this.thud(t + .09, .15, 7000); this.thud(t + .2, .1, 6000); }
    if (kind == 'match') { this.thud(t, .5, 8000); this.breath(1, .3, 1); }
    if (kind == 'stop') [26, 32, 38, 39].forEach(n => this.note(n, t, 3, .2, 'sawtooth', 1400));
    if (kind == 'kill') { // a short falling scream, then the body hits the floor
      const a = this.ac, o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3; f.frequency.value = 1500; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(980, t + .12); o.frequency.exponentialRampToValueAtTime(300, t + .8); l.frequency.value = 27; lg.gain.value = 45; l.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .85); o.connect(f).connect(g); g.connect(this.rv); g.connect(this.m); o.start(t); l.start(t); o.stop(t + .9); l.stop(t + .9); this.note(24, t + 1, .7, .5, 'square', 260); }
    if (kind == 'gore') { const a = this.ac, n = a.createBufferSource(), bf = a.createBuffer(1, a.sampleRate, a.sampleRate), d = bf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5) * (.5 + .5 * Math.sin(i * .012 * (1 - i / d.length))); n.buffer = bf; const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 5; g.gain.value = .9; n.connect(f).connect(g).connect(this.m); g.connect(this.rv); n.start(t); }
    if (kind == 'heart') { this.note(28, t, .22, .5, 'triangle', 220); this.note(26, t + .2, .25, .38, 'triangle', 200); }
    if (kind == 'thunder') { const a = this.ac, n = a.createBufferSource(), L = a.sampleRate * 2, bf = a.createBuffer(1, L, a.sampleRate), d = bf.getChannelData(0); let y = 0; for (let i = 0; i < L; i++) { y += ((Math.random() * 2 - 1) - y) * .06; d[i] = y * 5 * Math.pow(1 - i / L, 2.2) * (i < 900 ? i / 900 : 1); } n.buffer = bf; const g = a.createGain(); g.gain.value = .8; n.connect(g).connect(this.m); g.connect(this.rv); n.start(t); }
    if (kind == 'swell') [38, 44, 50, 56, 62, 68].forEach((n, i) => { const a = this.ac, o = a.createOscillator(), g = a.createGain(), f = 440 * Math.pow(2, (n - 69) / 12); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + 5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + 2.5); g.gain.linearRampToValueAtTime(0, t + 6); o.connect(g); g.connect(this.m); g.connect(this.rv); o.start(t); o.stop(t + 6.1); });
    if (kind == 'shriek') [86, 87, 92, 93].forEach(n => this.note(n, t, 1.3, .13, 'sawtooth', 9000));
    if (kind == 'chop') { this.note(20, t, .5, .8, 'square', 400); this.note(96, t, .35, .16, 'square', 9000); this.hit('gore'); }
    if (kind == 'step') this.note(30, t, .12, .12, 'square', 300);
    if (kind == 'end') [38, 50, 57, 62, 66, 69, 74].forEach((n, i) => this.note(n, t + i * .22, 5, .13, 'triangle', 5000));
  }
}
