import { BEAT } from './motion.js';
// A small original waltz, synthesised live. It sours as the painting decays.
export class Music {
  constructor() { this.on = false; this.decay = 0; this.i = 0; }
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
  }
  hit(kind) {
    if (!this.ac) return; const t = this.ac.currentTime + .02;
    if (kind == 'get') [74, 81, 86, 93].forEach((n, i) => this.note(n, t + i * .07, 1.4, .12, 'triangle', 6000));
    if (kind == 'warn') for (let i = 0; i < 14; i++) this.note(33, t + i * .1, .16, .06 + i * .014, 'square', 500);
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
