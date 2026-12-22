// Original papier-mache faces: sculpted by formula, painted on canvas.
import * as T from 'three';
import { canvas, tex, stroke, scrub, splat, paintMat, rr, pick, R } from './paint.js';
const G = (x, s) => Math.exp(-(x * x) / (s * s));

export function headGeo(k = {}) {
  const { nose = 1, chin = 1, brow = 1, cheek = 1, jaw = 1 } = k, g = new T.SphereGeometry(1, 72, 60, -Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const { x, y, z } = v, f = Math.max(0, z), ax = Math.abs(x);
    uv.setXY(i, z > -.1 ? x * .5 + .5 : (x > 0 ? .995 : .005), y * .5 + .5);
    let X = x * .77 * (1 + .1 * G(y + .25, .35) * jaw - .12 * Math.max(0, -y - .5)), Y = y, Z = z * .86;
    const nb = T.MathUtils.smoothstep(y, -.27, -.12) * (1 - T.MathUtils.smoothstep(y, -.12, .4));
    Z += f * nose * .62 * G(x, .085 + .09 * nb) * nb; Y -= f * nose * .2 * G(x, .12) * nb;
    Z += f * .06 * nose * G(ax - .13, .07) * G(y + .16, .07);
    Z += f * brow * .13 * G(y - .37 - .12 * ax, .09) * G(ax - .28, .26);
    Z -= f * .16 * G(ax - .3, .15) * G(y - .16, .13);
    Z += f * cheek * .17 * G(ax - .42, .15) * G(y + .13, .15);
    const m = y + .44 - .75 * x * x;
    Z += f * .1 * (G(m - .1, .045) + G(m + .1, .05)) * G(x, .42); Z -= f * .05 * G(m, .05) * G(x, .4);
    Z += f * chin * .3 * G(x, .2) * G(y + .8, .16); Y -= chin * .1 * G(x, .24) * f * G(y + .8, .2);
    p.setXYZ(i, X, Y, Z);
  }
  g.computeVertexNormals(); return g;
}
export function faceCanvas(o = {}) {
  const { skin = ['#f3dcc6', '#fff3e2', '#e9b79f', '#d98d78'], shade = '#3a1620', lip = '#c3122c', iris = '#2389c9', eyes = true, S = 512, side = '#d9c8b4' } = o;
  return canvas(S, S, g => {
    const X = x => (x * .5 + .5) * S, Y = y => (.5 - y * .5) * S, u = S / 2;
    scrub(g, 0, 0, S, S, skin, 420, 46, 13, 1.3, 1.1);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 34; i++) stroke(g, X(s * .43 + rr(-.13, .08)), Y(-.14 + rr(-.12, .12)), rr(-.8, .8), 26, 9, pick(['#e2374a', '#d9576a', '#c21f3b']), .55);
      for (let i = 0; i < 46; i++) { const a = R() * 7, q = rr(.7, 1.15); stroke(g, X(s * .3 + Math.cos(a) * .19 * q), Y(.16 + Math.sin(a) * .15 * q), a + 1.57, 20, 9, pick([shade, '#1d1420', '#5b2440', '#24505c']), .75); }
      if (eyes) {
        g.fillStyle = '#fffbee'; g.beginPath(); g.ellipse(X(s * .3), Y(.16), .135 * u, .085 * u, s * -.12, 0, 7); g.fill();
        g.fillStyle = iris; g.beginPath(); g.arc(X(s * .3 + .015), Y(.165), .068 * u, 0, 7); g.fill();
        g.fillStyle = '#0a0a10'; g.beginPath(); g.arc(X(s * .3 + .015), Y(.165), .034 * u, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(X(s * .3 - .01), Y(.19), .014 * u, 0, 7); g.fill();
        g.strokeStyle = '#120a10'; g.lineWidth = 4; g.beginPath(); g.ellipse(X(s * .3), Y(.16), .14 * u, .09 * u, s * -.12, 3.0, 6.4); g.stroke();
      }
      for (let i = 0; i < 9; i++) stroke(g, X(s * (.13 + i * .038)), Y(.33 + i * .02 + rr(-.01, .01)), s * -.45 + (s < 0 ? 3.14 : 0), 20, 9, pick(['#1b1012', '#3a2018']), .95);
      stroke(g, X(s * .14), Y(-.06), 1.9 - s * .5, 60, 7, shade, .5);
    }
    const my = x => -.44 + .75 * x * x;
    for (const [w, c] of [[.15, lip], [.1, '#7d0a1c'], [.062, '#fff4d8']]) { g.strokeStyle = c; g.lineWidth = w * u; g.lineCap = 'round'; g.beginPath(); for (let x = -.39; x <= .39; x += .03) g.lineTo(X(x), Y(my(x))); g.stroke(); }
    g.strokeStyle = '#4a1016'; g.lineWidth = 2; for (let x = -.38; x < .39; x += .055) { g.beginPath(); g.moveTo(X(x), Y(my(x) + .035)); g.lineTo(X(x + .005), Y(my(x) - .035)); g.stroke(); }
    g.beginPath(); for (let x = -.39; x <= .39; x += .03) g.lineTo(X(x), Y(my(x))); g.stroke();
    for (let i = 0; i < 16; i++) { g.strokeStyle = pick([shade, '#8c4038']); g.globalAlpha = .55; g.lineWidth = rr(.8, 2.2); let x = rr(-.5, .5), y = rr(-.7, .8); g.beginPath(); g.moveTo(X(x), Y(y)); for (let j = 0; j < 5; j++) g.lineTo(X(x += rr(-.06, .06)), Y(y -= rr(.02, .07))); g.stroke(); }
    g.globalAlpha = 1;
    for (const x of [0, S]) for (let i = 0; i < 40; i++) stroke(g, x + rr(-24, 14), R() * S, 1.57, 40, 12, side, .9);
    splat(g, S, S, 46);
  });
}
export function mask(o = {}) {
  // open: the jaw unhinges along the smile. sw: the features spiral around the nose.
  const fx = { open: { value: 0 }, sw: { value: 0 } };
  const m = new T.Mesh(o.geo || headGeo(o), paintMat({ map: tex(faceCanvas(o)), s: o.s ?? 2.4, streak: .35, fleck: .5, ink: .55, uni: { uOpen: fx.open, uSw: fx.sw }, vhead: 'uniform float uOpen,uSw;', head: 'uniform float uOpen;',
    vert: `{float fz=smoothstep(-.1,.35,position.z),mx=position.x/.77,ml=position.y+.44-.75*mx*mx;float lo=smoothstep(.015,-.05,ml)*fz;
      transformed.y-=lo*uOpen*(.62-.25*mx*mx);transformed.z-=lo*uOpen*.10;transformed.x*=1.-.16*lo*uOpen;transformed.y+=.12*uOpen*fz*smoothstep(.0,.3,position.y);
      float an=uSw*exp(-dot(position.xy,position.xy)*2.6)*fz;float ca=cos(an),sa=sin(an);transformed.xy=mat2(ca,sa,-sa,ca)*transformed.xy;}`,
    body: `{float mx=vO.x/.77,ml=vO.y+.44-.75*mx*mx;float gap=smoothstep(.02,.004,ml)*smoothstep(-.056,-.044,ml)*smoothstep(.02,.12,uOpen)*smoothstep(-.05,.15,vO.z)*smoothstep(.62,.5,abs(mx));
      float tooth=smoothstep(.25,.4,abs(fract(vO.x*15.)-.5))*(smoothstep(.0,.012,ml)+smoothstep(-.038,-.046,ml));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.0,.008),vec3(.8,.7,.45),clamp(tooth,0.,1.)),gap);}` }));
  m.fx = fx; return m;
}
