// Guests: gentlemen in tailcoats, ladies in evening gowns, all eight heads tall, two uninvited men, and the never-ending waltz.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { paintMat, rr, pick, R } from './paint.js';
import { head, wig, TONES } from './flesh.js';
import { LORDS, LADIES } from './case.js';
import { blobShadow, POOL } from './hall.js';

const q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler();
// Joints in metres; the figure faces +z and its left is +x. Order matches the baked skin indices.
const JO = ['pe', 'wa', 'sp', 'hd', 'lu', 'lf', 'lh', 'ru', 'rf', 'rh', 'lt', 'lc', 'lo', 'rt', 'rc', 'ro'], UP = { wa: 'pe', sp: 'wa', hd: 'sp', lu: 'sp', lf: 'lu', lh: 'lf', ru: 'sp', rf: 'ru', rh: 'rf', lt: 'pe', lc: 'lt', lo: 'lc', rt: 'pe', rc: 'rt', ro: 'rc' };
const RIG = {
  man: { pe: [0, 1.0, 0], wa: [0, 1.1, -.01], sp: [0, 1.28, -.02], hd: [0, 1.6, .0], lu: [.165, 1.49, -.01], lf: [.2, 1.185, -.035], lh: [.238, .95, -.013], lt: [.09, .97, 0], lc: [.1, .5, -.01], lo: [.108, .09, -.02] },
  lady: { pe: [0, 1.03, 0], wa: [0, 1.1, -.01], sp: [0, 1.28, -.02], hd: [0, 1.5, -.02], lu: [.175, 1.476, -.042], lf: [.334, 1.29, -.049], lh: [.517, 1.116, .074], lt: [.09, 1.0, 0], lc: [.1, .53, 0], lo: [.1, .09, 0] },
};
for (const r of Object.values(RIG)) for (const k in r) if (k[0] == 'l') r['r' + k[1]] = [-r[k][0], r[k][1], r[k][2]];
const GEO = {}, HANG = .58; let NM;
export function setPeople(scene, cloth) { scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, a = g.attributes; g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(a._si.array), 4)); g.setAttribute('skinWeight', a._sw); g.deleteAttribute('_si'); g.deleteAttribute('_sw'); smooth(g); GEO[o.name] = g; }); cloth.flipY = false; cloth.wrapS = cloth.wrapT = T.RepeatWrapping; cloth.anisotropy = 4; NM = cloth; }
// Average normals across texture seams, but not across layers of clothing.
function smooth(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, q = g.attributes._part, M = {}, K = []; for (let i = 0; i < p.count; i++) { const k = K[i] = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2000)).join() + ',' + q.getX(i), m = M[k] ??= [0, 0, 0]; m[0] += n.getX(i); m[1] += n.getY(i); m[2] += n.getZ(i); } for (let i = 0; i < p.count; i++) { const [x, y, z] = M[K[i]], l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } }

// Every suspect has a readable headdress, mask and coat; no two share all three.
const COATC = [['#1d3478', '#080e24'], ['#7c1019', '#24040a'], ['#24542e', '#0a1a10'], ['#4a2470', '#140820'], ['#86837e', '#34322f']];
const CAST = [['tall', 0, 0], ['bowl', 1, 1], ['long', 2, 2], ['bare', 3, 3], ['tall', 1, 4], ['bowl', 0, 3], ['long', 3, 0], ['bare', 2, 1], ['tall', 2, 3], ['bowl', 3, 2], ['long', 0, 1], ['bare', 1, 0]];
// What was done to each face: [alteration, woman/man/fat blend, complexion, hair].
const MEN = [['smile', [0, 1, 0], 0, '#2a2422'], ['sewn', [.2, .5, .3], 3, '#4b4640'], ['lidless', [.35, .65, 0], 1, '#15110f'], ['twin', [0, 1, 0], 0, '#2a201a'], ['hollow', [0, .75, .25], 2, '#8d8880'], ['smile', [.6, .4, 0], 4, '#14100f'], ['plain', [.2, .5, .3], 1, '#77706a'], ['sewn', [.1, .9, 0], 5, '#1a1614'], ['lidless', [0, .6, .4], 0, '#57524a'], ['twin', [0, 1, 0], 3, '#241c1a'], ['smile', [.3, .4, .3], 2, '#1a1412'], ['hollow', [.3, .7, 0], 1, '#0f0c0c'], ['smile', [.2, .8, 0], 3, null], ['lidless', [.5, .5, 0], 1, null]];
const WOMEN = [['hollow', 1], ['smile', 0], ['sewn', 3], ['lidless', 1], ['twin', 0], ['plain', 2], ['smile', 1], ['sewn', 0], ['lidless', 3]];
const GOWN = [['#1b1a20', '#07060a'], ['#6a0c16', '#1c0307'], ['#8f887c', '#3a3534'], ['#331a48', '#0c0712'], ['#1c3a33', '#070d0b'], ['#6f5a44', '#241210']];
const lathe = (P, n = 40) => { const g = new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n); return g; };

// Hats in head units: the skull is .80 wide and about 1 deep. The bare head has nothing, the long hair is its own hat.
const felt = c => paintMat({ color: c, col2: '#2c2022', s: .5, streak: .7, fleck: .05, side: T.DoubleSide }), band = c => paintMat({ color: c, s: 1, streak: .4, fleck: 0, side: T.DoubleSide });
const brim = (g, up) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), r = Math.hypot(x, z); if (r > .98) p.setY(k, p.getY(k) + up * (r - .98) * Math.pow(Math.sin(Math.atan2(x, z)), 2) * 2 - .1 * (r - .98)); } g.scale(.86, 1, 1.05).computeVertexNormals(); return g; };
const hats = {
  tall() { const o = new T.Group(); o.add(new T.Mesh(brim(lathe([[.95, .02], [1.38, .02], [1.41, .05], [1.38, .08], [1.0, .09], [.96, .3], [.95, .8], [.99, 1.3], [1.03, 1.42], [1.0, 1.46], [.001, 1.48]]), .5), felt('#131217')), new T.Mesh(lathe([[1.0, .1], [.975, .34]]).scale(.86, 1, 1.05), band('#3a3338'))); return o; },
  bowl() { const o = new T.Group(); o.add(new T.Mesh(brim(lathe([[.95, .02], [1.30, .03], [1.35, .09], [1.30, .1], [1.0, .08], [1.0, .35], [.93, .62], [.76, .82], [.45, .94], [.001, .98]]), .55), felt('#1d1715')), new T.Mesh(lathe([[1.02, .09], [1.02, .27]]).scale(.86, 1, 1.05), band('#0c0a0c'))); return o; },
  bare() { return new T.Group(); },
  long(c) { const o = new T.Group(), m = new T.Mesh(wig(190, 1.5), paintMat({ color: c, col2: '#0a0709', s: 2.6, streak: 1, fleck: .05, side: T.DoubleSide })); o.add(m); return o; },
};
const GORE = 'float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.002,.012)*(.4+.9*b1.r),gz);';
const VB = 'attribute float _part;varying float vP;varying vec2 vQ;', VV = 'vP=_part;vQ=uv;';
// Tailcoat: velvet in the wearer's colour, black satin lapels, white shirt front, black trousers with a satin stripe.
const SUIT = `{float P=floor(vP+.5),ax=abs(vO.x),y=vO.y,f=step(.0,vO.z);if(P==3.)discard;vec3 c;float n=b1.r;
  if(P<.5){c=mix(uCo,uCb,smoothstep(.35,.8,b2.g));float e=.010+.20*max(0.,y-1.19),lw=.012+.040*smoothstep(1.18,1.42,y)*(1.-.35*step(1.44,y));float lp=f*step(1.17,y)*step(ax,e+lw)*step(y,1.57);c=mix(c,vec3(.018,.016,.022)+.05*smoothstep(.55,.9,n),lp);
    float bt=smoothstep(.0085,.006,length(vec2(ax-.062-.10*max(0.,y-1.1),mod(y,.07)-.035)))*f*step(1.0,y)*step(y,1.21);c=mix(c,vec3(.42,.32,.14),bt);c*=.55+.6*smoothstep(.9,1.5,y);}
  else if(P<1.5){c=vec3(.028,.026,.032);c=mix(c,vec3(.075),smoothstep(.72,.95,abs(vON.x))*smoothstep(.03,.0,abs(vO.z+.01))*.8);}
  else if(P<2.5){c=vec3(.62,.60,.54);float st=smoothstep(.006,.004,length(vec2(vO.x,mod(y,.075)-.03)));c=mix(c,vec3(.05),st*f*step(1.1,y)*step(y,1.5));c*=.8+.3*n;c=mix(c,vec3(.24,.006,.012),smoothstep(.62,.72,b2.g+.25*(n-.5))*uSt);c=mix(c,vec3(.25,.006,.01),step(y,1.05)*smoothstep(.35,.6,b2.r)*uSt);}
  else if(P<4.5){c=uSk*(.55+.6*n);c=mix(c,vec3(.10,.02,.035),smoothstep(.90,.76,y)*.85);c=mix(c,vec3(.10,.09,.14),smoothstep(.04,.0,abs(b2.r-.52))*.5);}
  else c=vec3(.016,.014,.018)+.09*smoothstep(.6,.95,n)*step(.03,y);
  diffuseColor.rgb=c;${GORE}if(uCut>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.0,.01),smoothstep(1.38,1.52,y+.05*(n-.5)));}`;
// Evening gown: satin body, black opera gloves, and a bare back laced shut down the spine.
const SILK = `{float P=floor(vP+.5),y=vO.y,ax=abs(vO.x),n=b1.r;vec3 c;vec3 cl=mix(uCo,uCb,smoothstep(.45,.85,b2.g));float sh=pow(clamp(.5+.5*sin(atan(vO.x,vO.z)*11.+y*4.+b2.g*3.),0.,1.),3.);
  bool skirt=P>5.5;bool body=!skirt&&vQ.x<.045&&y<vQ.y;
  if(skirt||body){c=cl*(.55+.75*n)+cl*sh*.55*float(skirt);if(body)c=mix(c,cl*.35,smoothstep(.012,.0,abs(y-vQ.y)));c=mix(c,vec3(.10,.002,.006),smoothstep(.30,.0,y+.22*(b2.g-.5))*.75*uSt);}
  else if(vQ.x>.135+.012*sin(atan(vO.z,vO.x)*3.)){c=vec3(.022,.02,.027)+.07*smoothstep(.62,.95,n);}
  else{c=uSk*(.55+.6*n);float bk=step(vO.z,.0);c=mix(c,vec3(.10,.05,.10),bk*smoothstep(.05,.0,ax)*.55);float sp=smoothstep(.018,.0,length(vec2(ax,mod(y,.034)-.017)))*bk*step(ax,.02);c=mix(c,vec3(.42,.36,.32),sp*.35);
    float cx=smoothstep(.005,.002,abs(ax-abs(mod(y,.05)-.025)*1.5))*bk*step(ax,.036)*step(y,1.46);c=mix(c,vec3(.10,.004,.01),smoothstep(.012,.002,ax)*bk*step(y,1.46)*.9);c=mix(c,vec3(.01),cx);
    float vn=smoothstep(.035,.0,abs(b2.r-.52))*smoothstep(.25,.6,b2.g);c=mix(c,vec3(.07,.07,.13),vn*.55);c=mix(c,uSk*.42,smoothstep(.014,.0,abs(y-1.462-.10*ax))*step(ax,.15)*step(0.,vO.z)*.0);}
  diffuseColor.rgb=c;${GORE}if(uCut>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.0,.01),smoothstep(1.34,1.5,y+.05*(n-.5)));}`;

// One skinned figure, man or woman, with a human head on top.
class Guest {
  constructor(kind) {
    this.o = new T.Group(); this.t = R() * 9; this.lord = kind == 'man'; this.gore = { value: 0 }; this.cut = { value: 0 }; const g = RIG[kind], b = this.b = {}; this.rest = {};
    for (const k of JO) { const n = b[k] = new T.Bone(), u = UP[k]; n.position.set(...g[k]); if (u) { n.position.sub(new T.Vector3(...g[u])); b[u].add(n); } }
    this.sk = new T.Skeleton(JO.map(k => b[k]), JO.map(k => new T.Matrix4().makeTranslation(...g[k].map(v => -v)))); this.o.add(b.pe); this.ease = 1; this.neckY = g.hd[1];
    for (const k of JO) { const s = k[0] == 'l' ? -1 : 1, arm = /^[lr][ufh]$/.test(k) && !this.lord, h = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), s * HANG), I = new T.Quaternion(), p = arm && k[1] != 'u' ? h : I; this.rest[k] = { p, pi: p.clone().invert(), q: arm && k[1] == 'u' ? h : I }; b[k].quaternion.copy(this.rest[k].q); }
    this.face = new T.Group(); b.hd.add(this.face); this.hands = [b.rh, b.lh, b.hd]; this.sh = blobShadow(this.lord ? .5 : .62); this.o.add(this.sh);
  }
  skin(kind, mat) { const m = new T.SkinnedMesh(GEO[kind], mat); m.bind(this.sk, new T.Matrix4()); m.castShadow = true; m.frustumCulled = false; this.o.add(m); return m; }
  // Ease a joint toward a rotation about the figure's axes: x = forward, y = up, z = its right.
  set(k, x, y, z) { const r = this.rest[k]; q1.setFromEuler(e1.set(x, y, z, 'YZX')); q1.set(-q1.z, q1.y, q1.x, q1.w); q2.copy(r.pi).multiply(q1).multiply(r.p).multiply(r.q); this.b[k].quaternion.slerp(q2, this.ease); }
  pose(kind, t, look, dt = .016) {
    this.ease = 1 - Math.exp(-dt * (kind == 'die' ? 7 : 5)); const s = Math.sin, w = t * 2.5 + this.t, slow = s(t * .31 + this.t * 3), st = s(w), late = s(w - .7), later = s(w - 1.5);
    this.wrists(/waltz|x|laugh|stalk|bow|puppet|unison|die/.test(kind));
    // The spine moves as one long wave; the hands arrive last.
    const dip = Math.pow(Math.max(0, s(t * .62 + (this.couple || 0))), 6); if (kind == 'waltz' && !this.lord) { this.set('ru', -.95 - .14 * st, 0, .35 + .1 * late); this.set('rf', -.2 - .25 * later, 0, .3 + .2 * late); this.set('lu', .55 + .1 * late, 0, 1.15 + .12 * st); this.set('lf', .1 * later, -.35, .5 + .2 * late); this.set('lt', 0, 0, -.22 * st); this.set('rt', 0, 0, .22 * st); this.set('wa', .2 * s(w * .5), .15 * late, .16 * Math.max(0, slow) + .42 * dip); this.set('sp', .22 * s(w * .5 - .8), 0, .10 + .1 * slow + .34 * dip); }
    else if (kind == 'x') { const h = Math.pow(Math.max(0, s(t * .33 + this.t)), 3); this.set('lu', .12, 0, .22 + .05 * late); this.set('lf', 0, -.95, 1.25 + .1 * later); this.set('ru', -.12 - .2 * h, 0, .22 + .9 * h); this.set('rf', 0, .95 - .2 * h, 1.2 + 1.1 * h); this.set('wa', .12 * s(w * .5), .1 * late, .04 * s(w * .31)); this.set('sp', .16 * s(w * .5 - .9), 0, -.08 + .12 * h); this.set('lt', 0, 0, .05 * st); this.set('rt', 0, 0, -.05 * st); this.set('lc', 0, 0, 0); this.set('rc', 0, 0, 0); }
    else if (kind == 'waltz') { this.set('lu', .95 + .14 * st, 0, .35 + .1 * late); this.set('lf', .2 + .25 * later, 0, .3 + .2 * late); this.set('ru', -.45 - .1 * late, 0, .85 + .12 * st); this.set('rf', -.2 * later, .5, .9 + .2 * late); this.set('lt', .1 * late, 0, .42 * st); this.set('rt', -.1 * late, 0, -.42 * st); this.set('lc', 0, 0, -.7 * Math.max(0, -late)); this.set('rc', 0, 0, -.7 * Math.max(0, late)); this.set('wa', .2 * s(w * .5), .15 * late, -.12 - .10 * Math.max(0, slow) - .30 * dip); this.set('sp', .2 * s(w * .5 - .8), 0, -.08 * slow - .18 * dip); }
    else if (kind == 'toast') { this.set('ru', -2.1 + .3 * s(w * .5), 0, .5 + .2 * late); this.set('rf', -.4 + .4 * later, 0, .5 + .35 * late); this.set('lu', 1.2 + .8 * s(w * .37), 0, .3); this.set('lf', .5 + .5 * s(w * .37 - .9), 0, .9 + .5 * s(w * .6)); this.set('wa', .3 * s(w * .5), .5 * s(w * .23), .28 * s(w * .31)); this.set('sp', .28 * s(w * .5 - .9), .2 * late, -.15); this.set('lt', .05, 0, .1 * st); this.set('rt', -.05, 0, -.1 * st); }
    else if (kind == 'laugh') { const h = Math.pow(Math.abs(s(w * .45)), 2); this.set('lu', .35, 0, .5 + .2 * late); this.set('lf', .5, 0, 1.6 + .2 * later); this.set('ru', -.35, 0, .5 + .2 * st); this.set('rf', -.5, 0, 1.6 + .2 * late); this.set('wa', .1 * slow, 0, .5 * h - .2); this.set('sp', .15 * late, 0, .35 * h - .1); this.set('lt', 0, 0, .08 * st); this.set('rt', 0, 0, .05 * late); }
    else if (kind == 'die') { const c = Math.exp(-t * .55), p = t % 7.3, tw = c + .28 * Math.exp(-p * 2.2) * (t > 5 ? 1 : 0), j = s(t * 17 + this.t) * tw, j2 = s(t * 13.3) * tw; this.set('lu', 1.1 + .5 * j, 0, .5 + .4 * j2); this.set('ru', -1.5 + .5 * j2, 0, .9 * c + .2 + .4 * j); this.set('lf', .5 * j2, .4, .7 + .5 * j); this.set('rf', -.9, 0, .4 + .5 * j2); this.set('lt', .35, 0, .5 * c + .3 * j); this.set('rt', -.25, 0, .25 + .35 * j2); this.set('lc', 0, 0, -.9 + .3 * j); this.set('rc', 0, 0, -.35 + .3 * j2); this.set('wa', .15 * j, .3, -.55 * c - .15 * j2); this.set('sp', 0, -.3, -.35 * c); this.set('hd', .9, .6 + .2 * j, -.6); this.neck(.15); return; }
    else if (kind == 'puppet') { const q = t * 2.6 + this.t, a = s(q), b = s(q - .9); this.ease = 1 - Math.exp(-dt * 6); this.set('lu', 1.9 + .55 * a, 0, .3 + .3 * b); this.set('ru', -1.9 + .55 * a, 0, .3 - .3 * b); this.set('lf', -.5 + .4 * b, 0, .2); this.set('rf', .5 + .4 * b, 0, .2); this.set('wa', .3 * b, .3 * a, -.25); this.set('sp', -.3 * a, 0, -.3); this.set('lt', .15 + .25 * b, 0, .3 * a); this.set('rt', -.15 + .25 * b, 0, -.3 * a); this.set('lc', 0, 0, -.4 + .3 * b); this.set('rc', 0, 0, -.4 - .3 * b); this.set('hd', .7 + .3 * b, .5 * a, -.75); this.neck(.5); return; }
    else if (kind == 'unison') { const q = t * 3.1, a = Math.pow(Math.abs(s(q * .5)), .35) * Math.sign(s(q * .5)), b = Math.sign(s(q)) * Math.pow(Math.abs(s(q)), .4); this.ease = 1 - Math.exp(-dt * 9); this.set('lu', 1.5 + .9 * a, 0, .3); this.set('ru', -1.5 + .9 * a, 0, .3); this.set('lf', .9 * b, 0, .3); this.set('rf', .9 * b, 0, .3); this.set('wa', .45 * a, 0, .1 * b); this.set('sp', -.4 * a, .3 * b, -.1); this.set('lt', .3 + .3 * a, 0, .35); this.set('rt', -.3 + .3 * a, 0, .35); this.set('lc', 0, 0, -.7); this.set('rc', 0, 0, -.7); }
    else if (kind == 'reach') { this.set('lu', .25 + .1 * s(w), .2, 1.65 + .12 * late); this.set('ru', -.25 - .1 * late, -.2, 1.65 + .12 * s(w)); this.set('lf', 0, 0, .15 + .2 * later); this.set('rf', 0, 0, .15 + .2 * late); this.set('wa', .1 * slow, 0, -.45); this.set('sp', 0, 0, -.2); this.set('lt', .05, 0, .35); this.set('rt', -.05, 0, -.25); this.set('lc', 0, 0, -.2); this.set('rc', 0, 0, -.5); }
    else if (kind == 'stalk') { const q = t * 1.9 + this.t, a = s(q), b = s(q - .8), T = s(this.t * 7) > 0 ? 1 : -1; this.set('lu', .10 + .04 * b, 0, .10 + .06 * a); this.set('ru', -.10 + .04 * b, 0, .10 - .06 * a); this.set('lf', 0, .6, .12); this.set('rf', 0, -.6, .12); this.set('lt', 0, 0, .20 * a); this.set('rt', 0, 0, -.20 * a); this.set('lc', 0, 0, -.30 * Math.max(0, -b)); this.set('rc', 0, 0, -.30 * Math.max(0, b)); this.set('wa', .05 * a, 0, -.10); this.set('sp', .06 * b, 0, -.14); this.set('hd', T * (.62 + .05 * b), look || 0, .10); this.neck(.3); return; }
    else if (kind == 'bow') { this.ease = 1 - Math.exp(-dt * 3); this.set('lu', .15, 0, .95); this.set('ru', -.15, 0, .95); this.set('lf', 0, .2, .3); this.set('rf', 0, -.2, .3); this.set('wa', 0, 0, -.85); this.set('sp', 0, 0, -.45); this.set('lt', .04, 0, .45); this.set('rt', -.04, 0, .25); this.set('lc', 0, 0, -.45); this.set('rc', 0, 0, -.35); this.set('hd', look != null ? .5 * s(this.t * 7) : 0, look || 0, look != null ? .95 : -.4); this.neck(.2); return; }
    else if (kind == 'march') { const m = t * 5.2 + this.t, a = s(m), b = s(m - .7); this.set('lt', 0, 0, .5 * a); this.set('rt', 0, 0, -.5 * a); this.set('lc', 0, 0, -.75 * Math.max(0, -b)); this.set('rc', 0, 0, -.75 * Math.max(0, b)); this.set('ru', -.35, 0, 2.3 + .15 * b); this.set('rf', 0, 0, .5); this.set('lu', .3, 0, .9 + .2 * a); this.set('lf', 0, 0, .5); this.set('wa', .12 * a, 0, -.25); this.set('sp', .1 * b, 0, -.1); }
    else if (kind == 'prowl') { const q = t * 3.4, a = s(q), b = s(q - .8), u = this.up ?? 0; this.ease = 1 - Math.exp(-dt * 12); this.set('ru', -.2, 0, .1 + 2.5 * u); this.set('rf', 0, 0, .15 + .8 * u); this.set('lu', .25, 0, .1 + .12 * a); this.set('lf', 0, 0, .35); this.set('lt', 0, 0, .34 * a); this.set('rt', 0, 0, -.34 * a); this.set('lc', 0, 0, -.45 * Math.max(0, -b)); this.set('rc', 0, 0, -.45 * Math.max(0, b)); this.set('wa', .06 * a, 0, -.10); this.set('sp', 0, .1 * a, -.12); this.set('hd', .38, 0, -.05); return; }
    else if (kind == 'stab') { this.ease = 1 - Math.exp(-dt * 16); const u = this.up ?? 1, lo = this.low || 0; this.set('ru', -.2, 0, .75 + 2.0 * u - .3 * lo); this.set('rf', 0, 0, .25 + .85 * u); this.set('lu', .35, 0, 1.2 - .3 * u); this.set('lf', 0, 0, .5); this.set('wa', .12 * s(this.t * 5), .25 * (u - .5), .18 * u - .32 * (1 - u) - .75 * lo); this.set('sp', 0, .2 * (u - .5), .15 * u - .3 * (1 - u) - .35 * lo); this.set('lt', 0, 0, .4 + .7 * lo); this.set('lc', 0, 0, -.5 - .7 * lo); this.set('rt', 0, 0, -.3 + .5 * lo); this.set('rc', 0, 0, -.25 - .6 * lo); }
    else if (kind == 'torn') { const j = this.jolt || 0, a = s(t * 9 + this.t), b = s(t * 7.3); this.ease = 1 - Math.exp(-dt * 13); this.set('lu', 1.3 + .5 * a, 0, .7 + .5 * b); this.set('ru', -1.3 - .5 * b, 0, .7 + .5 * a); this.set('lf', .5 * a, 0, 1); this.set('rf', .5 * b, 0, 1); this.set('wa', .35 * j * a, .5 * j * b, .3 - .75 * j); this.set('sp', .3 * j * b, 0, .3 - .4 * j); this.set('lt', .1, 0, .25 + .3 * j); this.set('rt', -.1, 0, -.1); this.set('lc', 0, 0, -.35 - .5 * j); this.set('rc', 0, 0, -.3 - .5 * j); this.set('hd', .5 * a * j, .4 * b, .7 - 1.0 * j); this.neck(.5); return; }
    // Heads loll, stretch, and turn further than necks allow.
    if (look != null) { this.set('hd', .55 * s(this.t * 7) * Math.min(1, Math.abs(look)), look, .05); this.neck(.9); }
    else { this.set('hd', .65 * slow + .15 * late, .5 * s(w * .21), kind == 'laugh' ? .55 : .15 + .2 * later); this.neck(.12 + .22 * Math.max(0, s(t * .5 + this.t))); }
  }
  // One hand of each guest hangs from a wrist that no longer holds it.
  wrists(on) { const s = Math.sin(this.t * 11) > 0, a = on ? 1.35 : 0, e = this.ease; this.ease *= .6; this.set('lh', s ? -a : -.1 * a, 0, 0); this.set('rh', s ? .1 * a : a, 0, 0); this.ease = e; }
  neck(v) { this.nk = (this.nk || 0) + (v - (this.nk || 0)) * this.ease * .6; const b = this.b.hd; b.p0 ??= b.position.clone(); b.position.copy(b.p0); b.position.y += this.nk * .02; }
}
// The killer in the dark: a tailcoat cut out of black.
export function figure(mat) { const f = new Guest('man'); f.skin('man', mat).castShadow = false; f.sh.visible = false; f.face.position.set(0, .163, .022); f.face.scale.setScalar(.118); const h = new T.Mesh(new T.SphereGeometry(1, 18, 14).scale(.78, 1, .95), mat), n = new T.Mesh(new T.CylinderGeometry(.5, .6, .9, 12).translate(0, -1.1, -.15), mat); f.face.add(h, n); return f; }
const neckwear = () => { if (neckwear.g) return neckwear.g; const L = [], put = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => c[i % 3]), 3)); L.push(g); }; put(lathe([[.079, 0], [.071, .035], [.070, .072]], 28).scale(.96, 1, 1.06).rotateX(.14).translate(0, 1.545, .012), [.56, .54, .48]); for (const s of [-1, 1]) put(new T.CylinderGeometry(.026, .008, .058, 10, 3).scale(1, 1, .5).rotateZ(-s * 1.57).translate(s * .034, 1.556, .094), [.012, .011, .015]); put(new T.SphereGeometry(.012, 8, 6).translate(0, 1.556, .098), [.02, .018, .024]); return neckwear.g = mergeGeometries(L).translate(0, -1.28, .02); };
export class Lord extends Guest {
  constructor(i) {
    super('man'); const [hatN, faceN, coatN] = this.id = CAST[i % 12], N = MEN[i % MEN.length], beast = i == 12 || i == 13, coat = beast ? ['#0d0c10', '#040406'] : COATC[coatN];
    this.skin('man', paintMat({ normalMap: NM, s: 3.2, streak: .55, fleck: .06, uni: { uGore: this.gore, uCut: this.cut, uCo: { value: new T.Color(coat[0]) }, uCb: { value: new T.Color(coat[1]) }, uSk: { value: new T.Color(TONES[N[2]]) }, uSt: { value: i % 3 == 1 || beast ? 1 : .25 } }, vhead: VB, vert: VV, head: 'varying float vP;varying vec2 vQ;uniform vec3 uCo,uCb,uSk;uniform float uGore,uCut,uSt;', body: SUIT }));
    const f = this.mask = head({ kind: N[0], mix: N[1], tone: N[2], scalp: N[3], neck: -1.75, half: beast ? null : faceN, gore: this.gore, long: beast ? .22 : rr(.02, .12) }); this.face.position.set(0, .163, .022); this.face.scale.setScalar(.118); this.face.add(f); this.half = f.half;
    const hat = this.hat = hats[beast ? 'bare' : hatN](N[3]); if (hatN == 'tall' || hatN == 'bowl') { hat.position.set(0, .40, -.08); hat.rotation.x = -.10; } hat.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.face.add(hat);
    this.b.sp.add(new T.Mesh(neckwear(), neckwear.m ??= paintMat({ color: '#ffffff', vertexColors: true, s: 5, streak: .4, fleck: 0, side: T.DoubleSide }))); this.b.lf.scale.setScalar(1.1); this.b.rf.scale.setScalar(1.1);
  }
}
export class Lady extends Guest {
  constructor(i) {
    super('lady'); const N = WOMEN[i % 9], c = GOWN[i % 6], hair = ['#120d0c', '#4a423c', '#241410'][i % 3];
    this.skin('lady', paintMat({ s: 2.6, streak: .55, fleck: .05, side: T.DoubleSide, uni: { uGore: this.gore, uCut: this.cut, uCo: { value: new T.Color(c[0]) }, uCb: { value: new T.Color(c[1]) }, uSk: { value: new T.Color(TONES[N[1]]) }, uSt: { value: 1 } }, vhead: VB, vert: VV, head: 'varying float vP;varying vec2 vQ;uniform vec3 uCo,uCb,uSk;uniform float uGore,uCut,uSt;', body: SILK }));
    const f = this.mask = head({ kind: N[0], mix: [1, 0, 0].map((v, j) => v * .8 + [[.2, 0, 0], [0, .2, 0], [0, 0, .2]][i % 3][j]), tone: N[1], scalp: hair, vol: .07, hair: i % 3 == 1 ? hair : null, hairN: 70, fall: 1.15, gaunt: rr(.6, 1.3), gore: this.gore }); this.face.position.set(0, .17, .03); this.face.scale.setScalar(.111); this.face.add(f);
    const hm = paintMat({ color: hair, col2: '#0a0709', s: 1.6, streak: 1, fleck: .05 }), L = [];
    if (i % 3 != 1) { for (let k = 0; k < 7; k++) L.push(new T.TorusGeometry(.20 + .02 * (k % 2), .085, 6, 16).rotateY(k * .45).rotateX(1.2 + .3 * Math.sin(k * 2)).translate(0, -.02, -1.02)); L.push(new T.SphereGeometry(.26, 12, 9).translate(0, -.02, -1.0)); const o = new T.Mesh(mergeGeometries(L), hm); o.castShadow = true; this.face.add(o); }
    // A short net veil that hides nothing.
    if (i % 3 == 2) { const v = new T.SphereGeometry(1, 26, 18, .55, Math.PI - 1.1, .55, 1.35).scale(.98, 1.05, 1.12).translate(0, .02, .0), o = new T.Mesh(v, paintMat({ color: '#08070a', s: 1, streak: 0, fleck: 0, ink: 0, side: T.DoubleSide, body: '{vec2 q=vec2(atan(vO.x,vO.z)*9.,vO.y*8.);vec2 a=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);float w=min(a.x,a.y),k=smoothstep(.13,.05,length(a));if(w>.055&&k<.5&&vO.y>-.42+.03*sin(vO.x*30.))discard;}' })); this.face.add(o); }
    const pearl = new T.Mesh(mergeGeometries(Array.from({ length: 26 }, (_, k) => { const a = k / 26 * 6.283; return new T.SphereGeometry(.0095, 7, 5).translate(Math.sin(a) * .066, -.012 + .014 * -Math.cos(a), Math.cos(a) * .066 + .004); })), i % 2 ? paintMat({ color: '#b8ad9a', s: 9, streak: .2, fleck: 0 }) : paintMat({ color: '#5a0610', s: 9, streak: .3, fleck: 0, emissive: '#200103' })); this.b.sp.add(pearl); pearl.position.set(0, .262, .004); pearl.rotation.x = .16; this.b.lf.scale.setScalar(1.06); this.b.rf.scale.setScalar(1.06);
  }
}

export function buildGuests(S) {
  let nl = 0, nd = 0; const G = []; let li = 0, la = 0; const lord = () => new Lord(li++), lady = () => new Lady(la++);
  const add = (a, kind, f) => { S.add(a.o); a.kind = kind; a.f = f; a.i = a.id_ = G.length; a.name = a.lord ? LORDS[nl++] : LADIES[nd++]; a.head = a.face; a.dancing = kind == 'waltz'; a.owl = a.i % 3 != 1; G.push(a); return a; };
  // Couples orbit the pool on a rounded track.
  const X = POOL.x + 1.5, Z0 = POOL.z0 - 1.6, Z1 = POOL.z1 + .9, zc = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2;
  const track = a => { const c = Math.cos(a), s = Math.sin(a), n = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(s), 6), -1 / 6); return [c * n * X, zc + s * n * hz]; };
  const N = 6; for (let i = 0; i < N; i++) {
    const spd = .075, a0 = i / N * 6.283 + .35; const L = lord(), D = lady(); L.couple = D.couple = i;
    const at = (t, s) => { const [x, z] = track(a0 + t * spd), r = -t * 1.15 + i + .75 * Math.sin(t * .62 + i); return [x + Math.sin(r) * .36 * s, 0, z + Math.cos(r) * .36 * s, s > 0 ? r + Math.PI : r]; };
    add(L, 'waltz', t => at(t, 1)); add(D, 'waltz', t => at(t, -1));
  }
  const still = (a, kind, x, y, z, r) => add(a, kind, t => [x, y + (y < -.1 ? .05 * Math.sin(t * 2 + x) : 0), z, r + .15 * Math.sin(t * .4 + z)]);
  still(lord(), 'toast', -1.9, -.72, 6.6, .5); still(lord(), 'laugh', 2.4, -.72, -2.6, -.6); still(lord(), 'toast', -2.6, -.72, -4.2, .9); still(lady(), 'x', 2.5, -.55, 7.4, -.5);
  const [k1, k2] = [lady(), lord()]; still(k1, 'x', -4.6, .25, -16.2, .7); still(k2, 'laugh', 4.5, .25, -16.3, -.7); k2.o.scale.setScalar(1.06);
  still(lady(), 'x', 7.0, 0, 16.2, -2.2);
  // Two bareheaded men nobody invited. They are not suspects; they only stand nearer each time.
  for (const s of [-1, 1]) { const f = new Lord(s < 0 ? 12 : 13); f.beast = true; f.o.scale.set(.96, 1.12, .96); f.b.lf.scale.setScalar(1.3); f.b.rf.scale.setScalar(1.3); add(f, 'stalk', () => [s * 9.4, 0, s * 9, s > 0 ? Math.PI : 0]); }
  // The player's own body, seen only once.
  G.you = new Lord(18); G.you.name = '당신'; G.you.i = 40; G.you.head = G.you.face; G.you.o.visible = false; S.add(G.you.o);
  return G;
}
