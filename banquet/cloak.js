// What the killer wears over whatever he or she came in: a hooded cloak to the floor, cut so wide that nobody can tell who is walking inside it.
// Every piece hangs on the same bones as the body: a skirt that is pulled along by the knees, a cape over the shoulders, a deep hood, and sleeves that slide down to the elbow when an arm goes up.
import * as T from 'three';
import { paintMat } from './paint.js';
import { GORE, sway } from './people.js';

const ss = T.MathUtils.smoothstep, TAU = Math.PI * 2;
// A curve through a few measured heights: rows of [y, half width, front, back], read off at any height between them.
const cut = R => y => { let i = 0; while (i < R.length - 2 && y < R[i + 1][0]) i++; const a = R[i], b = R[i + 1], t = T.MathUtils.clamp((a[0] - y) / (a[0] - b[0]), 0, 1), k = t * t * (3 - 2 * t) * .35 + t * .65; return [1, 2, 3].map(n => a[n] + (b[n] - a[n]) * k); };
const GOWN = cut([[1.60, .085, .105, -.075], [1.565, .165, .130, -.105], [1.52, .232, .150, -.130], [1.44, .262, .168, -.152], [1.25, .262, .178, -.170], [1.05, .270, .190, -.190], [.80, .294, .216, -.224], [.50, .336, .254, -.276], [.20, .384, .298, -.334], [.03, .412, .322, -.366]]);
const CAPE = cut([[1.635, .096, .116, -.092], [1.592, .166, .142, -.124], [1.54, .246, .166, -.146], [1.47, .318, .196, -.182], [1.36, .356, .218, -.208], [1.20, .374, .232, -.228]]);
// Cloth falls in folds, none at the neck and deepest at the hem.
const fold = (a, y, k) => 1 + k * (.55 * Math.cos(a * 9 + 1.3 + y * .5) + .30 * Math.cos(a * 15 + .4 - y * .8) + .15 * Math.cos(a * 23 + 2.1));

export function cloakGeometry(J, ix) {
  const P = [], I = [], W = [], S = [], put = (p, w, s = [0, 0, 0]) => { P.push(...p); const q = w.filter(e => e[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), t = q.reduce((v, e) => v + e[1], 0); while (q.length < 4) q.push(['pe', 0]); W.push(q.map(e => [ix(e[0]), e[1] / t])); S.push(...s); return P.length / 3 - 1; };
  // A tube of rings: `at(j, a)` gives a point and its bones; `flip` for rings that run the other way round, so the outside stays the outside.
  const tube = (rows, n, at, flip) => { const o = P.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) put(...at(j / rows, i / n * TAU)); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = o + j * n + i, b = o + j * n + (i + 1) % n, c = a + n, d = b + n; flip ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); } };
  const oval = ([w, f, b], a, e) => { const s = Math.sin(a), c = Math.cos(a), k = Math.pow(Math.pow(Math.abs(s), e) + Math.pow(Math.abs(c), e), -1 / e); return [s * k * w, .012 + c * k * (c > 0 ? f - .012 : .012 - b)]; };
  tube(34, 108, (t, a) => {
    const y = 1.60 - 1.57 * Math.pow(t, .92), [x, z] = oval(GOWN(y), a, 2.35 - .35 * ss(1.3 - y, 0, .5)), k = fold(a, y, .085 * Math.pow(ss(1.45 - y, 0, 1.45), 1.3)), X = x * k, Z = z * k;
    const leg = .66 * ss(1.0 - y, 0, .5), c = .80 * ss(.66 - y, 0, .34), l = ss(X, -.13, .13), up = ss(y, 1.06, 1.30), hip = (1 - up) * (1 - leg);
    return [[X, y, Z], [['sp', up], ['pe', hip * ss(1.24 - y, 0, .12)], ['wa', hip * (1 - ss(1.24 - y, 0, .12))], ['lt', (1 - up) * leg * l * (1 - c)], ['lc', (1 - up) * leg * l * c], ['rt', (1 - up) * leg * (1 - l) * (1 - c)], ['rc', (1 - up) * leg * (1 - l) * c]]];
  });
  tube(14, 96, (t, a) => {
    const y = 1.625 - .425 * t, [x, z] = oval(CAPE(y), a, 2.2), k = fold(a, y + 2, .045 * t * t), X = x * k, Z = z * k, q = .78 * ss(Math.abs(X), .09, .34) * (.45 + .55 * ss(t, .15, .8)), s = X > 0 ? 'l' : 'r', e = .25 + .45 * ss(t, .3, 1);
    return [[X, y - .02 * Math.cos(a) * t, Z], [['sp', 1 - q], [s + 's', q * (1 - e)], [s + 'u', q * e]]];
  });
  // Sleeves. `S` is where each point goes when the arm is raised: down the forearm, in a heap about the elbow.
  for (const g of [1, -1]) {
    const s = g > 0 ? 'l' : 'r', A = J(s + 'u').clone().add(new T.Vector3(-.035 * g, .012, 0)), E = J(s + 'f'), H = J(s + 'h'), d2 = H.clone().sub(E), lf = d2.length(), dir = [E.clone().sub(A).normalize(), d2.clone().normalize()], end = lf + .045, dn = new T.Vector3(0, -1, 0);
    const ring = (c, d, r, a, drop) => { const n = dn.clone().addScaledVector(d, -dn.dot(d)).normalize(), b = new T.Vector3().crossVectors(d, n); return c.clone().addScaledVector(n, Math.cos(a) * r * (1 + drop * 2.2 * (Math.cos(a) > 0 ? 1 : 0)) + drop * .06).addScaledVector(b, Math.sin(a) * r * .92); };
    tube(22, 28, (t, a) => {
      const up = t < .42, u = up ? t / .42 : (t - .42) / .58, m = ss(t, .30, .56), d = dir[0].clone().lerp(dir[1], m).normalize(), c = up ? A.clone().lerp(E, u) : E.clone().addScaledVector(dir[1], u * end), r = (up ? .040 + .066 * ss(u, 0, .30) - .018 * ss(u, .3, 1) : .088 + .062 * u * u) * fold(a, t, .05 + .05 * t), p = ring(c, d, r, a, up ? 0 : .30 * u), e = ss(t, .33, .51), w = up ? ss(u, .0, .35) : 1;
      let q = [0, 0, 0]; if (!up) { const v = E.clone().addScaledVector(dir[1], .05 + u * end * .16 - .10 * u * u), h = ring(v, dir[1], .092 + .052 * u, a, 0); q = [h.x - p.x, h.y - p.y, h.z - p.z]; }
      return [[p.x, p.y, p.z], [[s + 's', (1 - w) * .6], ['sp', (1 - w) * .4], [s + 'u', w * (1 - e)], [s + 'f', w * e]], q];
    }, 1);
  }
  // The hood: rings from a soft point behind the crown forward over the brow, open at the face.
  const C = [0, 1.752, .046], HN = 56, HR = 24;
  tube(HR, HN, (t, a) => {
    const c = Math.cos(a), s = Math.sin(a), th = Math.min(1, t / .56) * Math.PI / 2, f = Math.max(0, (t - .56) / .44), r = Math.sin(th) * (1 - .10 * f * f), z0 = -.178 * Math.cos(th), rim = .035 + .125 * ss(s, -.85, .55), up = s > 0 ? .182 : .215;
    let x = c * r * .150, y = s * r * up, z = z0 + f * rim; const pt = Math.exp(-((t - .30) ** 2) / .020) * Math.max(0, s) ** 2; y += .034 * pt - .016 * f * f * Math.max(0, s); z -= .030 * pt; x *= 1 + .10 * ss(-s, .1, .9) + .012 * Math.cos(a * 11 + 1) * r; // a little wider where it lies on the shoulders
    const Y = C[1] + y, w = ss(Y, 1.565, 1.70); return [[C[0] + x, Y, C[2] + z], [['hd', w], ['sp', 1 - w]]];
  }, 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aSl', new T.Float32BufferAttribute(S, 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(W.flatMap(w => w.map(e => e[0])), 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(W.flatMap(w => w.map(e => e[1])), 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Black wool, dull, soaked at the hem. `up`: how far each sleeve has slid (left, right); `U` carries the sway and the blood.
export const cloakMaterial = (U, up) => paintMat({ color: '#0b0a0d', s: 2.6, soft: 1, streak: .12, fleck: 0, rough: .92, sheen: .28, relief: .03, side: T.DoubleSide, uni: { uSway: U.uSway, uGore: U.uGore, uSl: up }, vhead: 'attribute vec3 aSl;uniform vec2 uSl;uniform vec3 uSway;',
  vert: 'transformed+=aSl*(position.x>0.?uSl.x:uSl.y);{float k=pow(clamp((1.05-position.y)/1.05,0.,1.),2.);float a=atan(position.x,position.z);transformed.xz*=1.+k*.035*sin(uT*1.1+a*3.)+k*.02*sin(uT*1.9-a*5.);}' + sway('step(position.y,1.05)*pow(clamp((1.05-position.y)/1.05,0.,1.),1.5)*1.3'),
  head: 'uniform float uGore;', body: `{float y=vO.y,a=atan(vO.x,vO.z);if(y<.115&&abs(vO.x)<.6){float h=.030+.050*b2.g+.030*abs(fract(a*5.1+b1.r*.7)-.5)+.022*sin(a*17.);if(y<h)discard;}diffuseColor.rgb*=.75+.5*b1.r;if(!gl_FrontFacing)diffuseColor.rgb*=.12;{float uG=uGore*.72;${GORE.replaceAll('uGore', 'uG')}}}` });
