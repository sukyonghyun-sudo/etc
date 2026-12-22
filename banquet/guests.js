// Guests: gentlemen in tailcoats, ladies in evening gowns, all eight heads tall, two uninvited men, and the never-ending waltz.
import { thin } from './lod.js';
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { paintMat, rr, pick, R } from './paint.js';
import { head, wig, shroud, TONES } from './flesh.js';
import { FIST } from './fist.js';
import { LORDS, LADIES } from './case.js';
import { blobShadow, POOL } from './hall.js';
import { Rig, waltz } from './motion.js';

const GEO = {}; let NM;
export function setPeople(scene, cloth) { scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, a = g.attributes; g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(a._si.array), 4)); g.setAttribute('skinWeight', a._sw); g.deleteAttribute('_si'); g.deleteAttribute('_sw'); smooth(g); GEO[o.name] = g; }); cloth.flipY = false; cloth.wrapS = cloth.wrapT = T.RepeatWrapping; cloth.anisotropy = 4; NM = cloth; }
// Average normals across texture seams, but not across layers of clothing.
function smooth(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, q = g.attributes._part, M = {}, K = []; for (let i = 0; i < p.count; i++) { const k = K[i] = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2000)).join() + ',' + q.getX(i), m = M[k] ??= [0, 0, 0]; m[0] += n.getX(i); m[1] += n.getY(i); m[2] += n.getZ(i); } for (let i = 0; i < p.count; i++) { const [x, y, z] = M[K[i]], l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } }

// The body with one or both hands closed (1 right, 2 left), built the first time somebody holds something. A hand that holds nothing is not flat: its fingers bend a little.
const EASY = .38;
function gripped(kind, m, sk, bones) {
  const k = kind + m; if (GEO[k]) return GEO[k]; const src = GEO[kind], g = new T.BufferGeometry(), P = src.attributes.position.clone(), si = src.attributes.skinIndex, sw = src.attributes.skinWeight; for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.setIndex(src.index);
  for (const [h, bit] of [['rh', 1], ['lh', 2]]) { const b = sk.bones.indexOf(bones[h]), e = sk.boneInverses[b].elements, F = FIST[kind][h]; let n = 0; for (let i = 0; i < P.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (si.getComponent(i, j) == b) w += sw.getComponent(i, j); if (w > .02) { const q = m & bit ? 1 : EASY, d = (v, a) => v + (a - v) * q; P.setXYZ(i, d(P.getX(i), F[n] / 2e4 - e[12]), d(P.getY(i), F[n + 1] / 2e4 - e[13]), d(P.getZ(i), F[n + 2] / 2e4 - e[14])); n += 3; } } if (n != F.length) { console.warn('fist', kind, h, n, F.length); return GEO[k] = src; } }
  g.setAttribute('position', P); g.setAttribute('normal', src.attributes.normal.clone()); smooth(g); return GEO[k] = g;
}
// Every suspect has a readable headdress, mask and coat; no two share all three.
const COATC = [['#14265e', '#070c1e'], ['#5c0a12', '#1c0308'], ['#143a1e', '#07140c'], ['#36184f', '#100618'], ['#6a6762', '#2c2a28']];
const CAST = [['tall', 0, 0], ['bowl', 1, 1], ['long', 2, 2], ['bare', 3, 3], ['tall', 1, 4], ['bowl', 0, 3], ['long', 3, 0], ['bare', 2, 1], ['tall', 2, 3], ['bowl', 3, 2], ['long', 0, 1], ['bare', 1, 0]];
// What was done to each face: [alteration, woman/man/fat blend, complexion, hair].
const MEN = [['smile', [0, 1, 0], 0, '#2a2422'], ['sewn', [.2, .5, .3], 3, '#4b4640'], ['lidless', [.35, .65, 0], 1, '#15110f'], ['twin', [0, 1, 0], 0, '#2a201a'], ['hollow', [0, .75, .25], 2, '#8d8880'], ['smile', [.6, .4, 0], 4, '#14100f'], ['plain', [.2, .5, .3], 1, '#77706a'], ['sewn', [.1, .9, 0], 5, '#1a1614'], ['lidless', [0, .6, .4], 0, '#57524a'], ['twin', [0, 1, 0], 3, '#241c1a'], ['smile', [.3, .4, .3], 2, '#1a1412'], ['hollow', [.3, .7, 0], 1, '#0f0c0c'], ['smile', [.2, .8, 0], 3, null], ['lidless', [.5, .5, 0], 1, null]];
const WOMEN = [['hollow', 1], ['smile', 0], ['sewn', 3], ['lidless', 1], ['twin', 0], ['plain', 2], ['smile', 1], ['sewn', 0], ['lidless', 3]];
const GOWN = [['#1b1a20', '#07060a'], ['#6a0c16', '#1c0307'], ['#8f887c', '#3a3534'], ['#331a48', '#0c0712'], ['#1c3a33', '#070d0b'], ['#6f5a44', '#241210']];
const lathe = (P, n = 40) => { const g = new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n); return g; };

// Hats in head units: the skull is .80 wide and about 1 deep. The bare head has nothing, the long hair is its own hat.
const felt = c => paintMat({ color: c, col2: '#2c2022', s: .5, streak: .4, fleck: .02, rough: .66, sheen: .4, relief: .03, side: T.DoubleSide }), band = c => paintMat({ color: c, s: 1, streak: .3, fleck: 0, rough: .36, relief: .03, side: T.DoubleSide });
const brim = (g, up) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), r = Math.hypot(x, z); if (r > .98) p.setY(k, p.getY(k) + up * (r - .98) * Math.pow(Math.sin(Math.atan2(x, z)), 2) * 2 - .1 * (r - .98)); } g.scale(.86, 1, 1.05).computeVertexNormals(); return g; };
const hats = {
  tall() { const o = new T.Group(); o.add(new T.Mesh(brim(lathe([[.95, .02], [1.38, .02], [1.41, .05], [1.38, .08], [1.0, .09], [.96, .3], [.95, .8], [.99, 1.3], [1.03, 1.42], [1.0, 1.46], [.001, 1.48]]), .5), felt('#131217')), new T.Mesh(lathe([[1.0, .1], [.975, .34]]).scale(.86, 1, 1.05), band('#3a3338'))); return o; },
  bowl() { const o = new T.Group(); o.add(new T.Mesh(brim(lathe([[.95, .02], [1.30, .03], [1.35, .09], [1.30, .1], [1.0, .08], [1.0, .35], [.93, .62], [.76, .82], [.45, .94], [.001, .98]]), .55), felt('#1d1715')), new T.Mesh(lathe([[1.02, .09], [1.02, .27]]).scale(.86, 1, 1.05), band('#0c0a0c'))); return o; },
  bare() { return new T.Group(); },
  long(c) { const o = new T.Group(); o.hair = true; const m = new T.Mesh(wig(190, 1.5), paintMat({ color: c, col2: '#0a0709', s: 2.6, streak: .8, fleck: .02, rough: .42, sheen: .4, side: T.DoubleSide })); o.add(m); return o; },
};
const GORE = 'float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));float gd=smoothstep(.0,.35,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.62,.30,.28),smoothstep(-.05,.0,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5))),mix(vec3(.105,.004,.005),vec3(.040,.0012,.002),gd)*(.55+.8*b1.r),gz);oR=mix(oR,mix(.34,.10,gd),gz);';
const VB = 'uniform vec3 uSway;attribute float _part;varying float vP;varying vec2 vQ;', VV = 'vP=_part;vQ=uv;';
const swing = k => `{float k=${k};float a=uSway.z*k;transformed.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*transformed.xz+uSway.xy*k;}`, TAILS = swing('step(_part,.5)*step(position.z,-.01)*step(abs(position.x),.19)*pow(clamp((1.0-position.y)/.42,0.,1.),1.4)'), HEM = swing('step(5.5,_part)*pow(clamp((.92-position.y)/.92,0.,1.),1.7)');
// Tailcoat: velvet in the wearer's colour, black satin lapels, white shirt front, black trousers with a satin stripe.
const SUIT = `{float P=floor(vP+.5),ax=abs(vO.x),y=vO.y,f=step(.0,vO.z);if(P==3.)discard;vec3 c;float n=b1.r;
  if(P<.5){c=mix(uCo,uCb,smoothstep(.35,.8,b2.g));float e=.010+.20*max(0.,y-1.19),lw=.012+.040*smoothstep(1.18,1.42,y)*(1.-.35*step(1.44,y));float lp=f*step(1.17,y)*step(ax,e+lw)*step(y,1.57);c=mix(c,vec3(.018,.016,.022)+.05*smoothstep(.55,.9,n),lp);
    float bt=smoothstep(.0085,.006,length(vec2(ax-.062-.10*max(0.,y-1.1),mod(y,.07)-.035)))*f*step(1.0,y)*step(y,1.21);c=mix(c,vec3(.42,.32,.14),bt);c*=.7+.4*smoothstep(.9,1.5,y);oR=mix(.86,.30,lp);oR=mix(oR,.3,bt);oM=bt;
    float bk=(1.-f)*step(ax,.2),sm=smoothstep(.0045,.001,ax)*step(y,1.56);sm=max(sm,smoothstep(.005,.0015,abs(ax-.055-.07*smoothstep(1.02,1.42,y)))*step(1.02,y)*step(y,1.45));sm=max(sm,smoothstep(.005,.0015,abs(y-1.02)));c=mix(c,c*.18,sm*bk*.9);c=mix(c,vec3(.40,.31,.14),smoothstep(.0105,.008,length(vec2(ax-.055,y-1.032)))*bk);c*=1.-bk*.55*smoothstep(.02,.0,ax)*step(y,1.02);
    vec2 q=vec2(vO.x-.122,y-1.352);float sq=f*step(abs(q.x),.021)*step(-.004,q.y)*step(q.y,.020-.55*abs(mod(q.x+.021,.014)-.007)+.004*sign(q.x));c=mix(c,vec3(.56,.54,.49)*(.7+.4*n),sq);
    vec2 r=vec2(vO.x-.074,y-1.415);float rd=length(r),ro=f*smoothstep(.0175,.0145,rd+.0025*sin(atan(r.y,r.x)*5.));c=mix(c,mix(vec3(.05,.0,.008),vec3(.36,.006,.02),smoothstep(-.4,.7,sin(rd*900.+atan(r.y,r.x)*2.))),ro);}
  else if(P<1.5){oR=.8;c=vec3(.020,.019,.023);c=mix(c,vec3(.075),smoothstep(.72,.95,abs(vON.x))*smoothstep(.03,.0,abs(vO.z+.01))*.8);}
  else if(P<2.5){oR=.62;c=vec3(.62,.60,.56);float st=smoothstep(.006,.004,length(vec2(vO.x,mod(y,.075)-.03)));c=mix(c,vec3(.05),st*f*step(1.1,y)*step(y,1.5));c*=.8+.3*n;c=mix(c,vec3(.24,.006,.012),smoothstep(.62,.72,b2.g+.25*(n-.5))*uSt);c=mix(c,vec3(.095,.007,.007)*(.45+1.1*n),step(y,1.05)*smoothstep(.40,.56,b2.r+.35*(n-.5))*uSt*.92);}
  else if(P<4.5){oR=.5;c=uSk*(.7+.35*n);c=mix(c,vec3(.10,.02,.035),smoothstep(.90,.76,y)*.85);c=mix(c,vec3(.10,.09,.14),smoothstep(.04,.0,abs(b2.r-.52))*.5);}
  else{oR=.16;c=vec3(.010,.009,.011);}
  if(oR<0.)oR=.7;diffuseColor.rgb=c;${GORE}if(uCut>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.0,.008),smoothstep(1.38,1.52,y+.05*(n-.5)));}`;
// Evening gown: satin body, black opera gloves, and a bare back laced shut down the spine.
const SILK = `{float P=floor(vP+.5),y=vO.y,ax=abs(vO.x),n=b1.r;vec3 c;vec3 cl=mix(uCo,uCb,smoothstep(.45,.85,b2.g));float sh=pow(clamp(.5+.5*sin(atan(vO.x,vO.z)*11.+y*4.+b2.g*3.),0.,1.),3.);
  bool skirt=P>5.5;bool body=!skirt&&vQ.x<.045&&y<vQ.y;
  if(skirt||body){oR=mix(.34,.52,n);c=cl*(.75+.4*n)+cl*sh*.25*float(skirt);if(body)c=mix(c,cl*.35,smoothstep(.012,.0,abs(y-vQ.y)));c=mix(c,vec3(.10,.002,.006),smoothstep(.30,.0,y+.22*(b2.g-.5))*.75*uSt);}
  else if(vQ.x>.135+.012*sin(atan(vO.z,vO.x)*3.)){oR=.42;c=vec3(.020,.018,.022);}
  else{oR=.5;c=uSk*(.7+.35*n);float bk=step(vO.z,.0);c=mix(c,vec3(.10,.05,.10),bk*smoothstep(.05,.0,ax)*.55);float sp=smoothstep(.018,.0,length(vec2(ax,mod(y,.034)-.017)))*bk*step(ax,.02);c=mix(c,vec3(.42,.36,.32),sp*.35);
    float cx=smoothstep(.005,.002,abs(ax-abs(mod(y,.05)-.025)*1.5))*bk*step(ax,.036)*step(y,1.46);c=mix(c,vec3(.10,.004,.01),smoothstep(.012,.002,ax)*bk*step(y,1.46)*.9);c=mix(c,vec3(.01),cx);
    float vn=smoothstep(.035,.0,abs(b2.r-.52))*smoothstep(.25,.6,b2.g);c=mix(c,vec3(.07,.07,.13),vn*.55);c=mix(c,uSk*.42,smoothstep(.014,.0,abs(y-1.462-.10*ax))*step(ax,.15)*step(0.,vO.z)*.0);}
  diffuseColor.rgb=c;${GORE}if(uCut>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.0,.008),smoothstep(1.34,1.5,y+.05*(n-.5)));}`;

// One skinned figure, man or woman, with a human head on top.
class Guest extends Rig {
  constructor(kind) { super(kind); this.gore = { value: 0 }; this.cut = { value: 0 }; this.sway = { value: new T.Vector3() }; const b = this.b; this.face = new T.Group(); b.hd.add(this.face); this.hands = [b.rh, b.lh, b.hd]; this.sh = blobShadow(this.lord ? .5 : .62); this.o.add(this.sh); }
  skin(kind, mat) { const m = new T.SkinnedMesh(gripped(kind, 0, this.sk, this.b), mat); m.bind(this.sk, new T.Matrix4()); m.castShadow = true; m.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2.4); thin(m, kind); this.o.add(m); this.kd = kind; this.fm = 0; return this.body = m; }
  // Close or open a hand.
  fist(right, on) { const b = right ? 1 : 2, m = on ? this.fm | b : this.fm & ~b; if (m != this.fm) { this.fm = m; this.body.geometry = gripped(this.kd, m, this.sk, this.b); } }
  // Lay `o` in a closed hand, its own +y along the grip: toward the thumb, or out past the little finger when `under`.
  put(o, right, under = false, at = 0) {
    const { at: c, ax: a } = FIST[this.kd], s = right ? 1 : -1, y = new T.Vector3(a[0] * s, a[1], a[2]).multiplyScalar(under ? -1 : 1), x = new T.Vector3(0, -1, 0).addScaledVector(y, y.y).normalize(), z = new T.Vector3().crossVectors(x, y); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); o.position.set(c[0] * s, c[1], c[2]).addScaledVector(y, -at); this.b[right ? 'rh' : 'lh'].add(o);
  }
  arms(on) { if (this.blade) { this.blade.visible = on; if (on && this.cup) this.cup.visible = false; this.fist(true, on || !!(this.cup?.visible && this.hand)); } }
  // A coupe of something dark, held in whichever hand the case says they use.
  glass() { const g = this.cup = new T.Group(), P = [[.001, 0], [.03, .002], [.004, .008], [.004, .075], [.03, .092], [.042, .115], [.044, .13], [.041, .13], [.028, .097], [.001, .088]]; g.add(new T.Mesh(lathe(P, 16), paintMat({ color: '#d8d4c8', s: 6, streak: .1, fleck: 0, rough: .08, metal: .6, relief: 0, side: T.DoubleSide })), new T.Mesh(new T.CircleGeometry(.039, 16).rotateX(-1.571).translate(0, .117, 0), paintMat({ color: '#2a0106', s: 6, streak: 0, fleck: 0, rough: .05, relief: 0 }))); this.grab(); }
  grab() { if (!this.cup) return; const g = this.cup; g.scale.setScalar(1); this.put(g, !!this.hand, false, .046); this.fist(true, !!this.hand); this.fist(false, !this.hand); }
}
const neckwear = () => { if (neckwear.g) return neckwear.g; const L = [], put = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => c[i % 3]), 3)); L.push(g); }; put(lathe([[.079, 0], [.071, .035], [.070, .072]], 28).scale(.96, 1, 1.06).rotateX(.14).translate(0, 1.545, .012), [.56, .54, .48]); for (const s of [-1, 1]) put(new T.CylinderGeometry(.026, .008, .058, 10, 3).scale(1, 1, .5).rotateZ(-s * 1.57).translate(s * .034, 1.556, .094), [.012, .011, .015]); put(new T.SphereGeometry(.012, 8, 6).translate(0, 1.556, .098), [.02, .018, .024]); return neckwear.g = mergeGeometries(L).translate(0, -1.28, .02); };
const tailcoat = (g, coat, sk, st) => paintMat({ soft: 1, normalMap: NM, s: 3.2, streak: .35, fleck: .02, rough: .8, sheen: .8, relief: .25, uni: { uGore: g.gore, uCut: g.cut, uSway: g.sway, uCo: { value: new T.Color(coat[0]) }, uCb: { value: new T.Color(coat[1]) }, uSk: { value: new T.Color(sk) }, uSt: { value: st } }, vhead: VB, vert: VV + TAILS, head: 'varying float vP;varying vec2 vQ;uniform vec3 uCo,uCb,uSk;uniform float uGore,uCut,uSt;', body: SUIT });
const collar = () => new T.Mesh(neckwear(), neckwear.m ??= paintMat({ color: '#ffffff', vertexColors: true, s: 5, streak: .2, fleck: 0, rough: .5, side: T.DoubleSide }));
export class Lord extends Guest {
  constructor(i) {
    super('man'); const [hatN, faceN, coatN] = this.id = CAST[i % 12], N = MEN[i % MEN.length], beast = i == 12 || i == 13, coat = beast ? ['#0d0c10', '#040406'] : COATC[coatN];
    this.skin('man', tailcoat(this, coat, TONES[N[2]], i % 3 == 1 || beast ? 1 : .25));
    const f = this.mask = head({ kind: N[0], mix: N[1], tone: N[2], scalp: N[3], neck: -1.75, half: beast ? null : faceN, gore: this.gore, long: beast ? .22 : rr(.02, .12) }); this.face.position.set(0, .163, .022); this.face.scale.setScalar(.118); this.face.add(f); this.half = f.half;
    const hat = this.hat = hats[beast ? 'bare' : hatN](N[3]); if (hatN == 'tall' || hatN == 'bowl') { hat.position.set(0, .40, -.08); hat.rotation.x = -.10; } hat.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.face.add(hat);
    this.b.sp.add(collar());
  }
}
// The killer at work: black evening dress, leather gloves, and grave linen corded tight over his mask, so that only the hat is his.
export class Shade extends Guest {
  constructor() {
    super('man'); this.skin('man', tailcoat(this, ['#19181e', '#08080b'], '#1c1512', 1)); this.sh.visible = false; this.gore.value = .5; this.b.sp.add(collar());
    const f = this.mask = head({ kind: 'plain', mix: [0, .8, .2], tone: 1, neck: -1.75, long: .08, gaunt: .9, iris: 0, gore: this.gore }); this.face.position.set(0, .163, .022); this.face.scale.setScalar(.118); this.face.add(f, this.cloth = shroud(f.geo, this.gore)); f.remove(f.fine[0]); f.fine = []; this.fist(true, true);
  }
  // Hat or hair as it is, except that hair tells no colour in the dark.
  wear(h) { if (this.hat) this.face.remove(this.hat); this.hat = h.clone(); this.hat.traverse(o => { if (o.isMesh) { o.castShadow = true; if (h.hair) o.material = this.hm ??= paintMat({ color: '#2b211c', col2: '#0a0709', s: 2.6, streak: .8, fleck: .02, rough: .42, sheen: .4, side: T.DoubleSide }); } }); this.face.add(this.hat); }
}
export class Lady extends Guest {
  constructor(i) {
    super('lady'); const N = WOMEN[i % 9], c = GOWN[i % 6], hair = ['#120d0c', '#4a423c', '#241410'][i % 3];
    this.skin('lady', paintMat({ soft: 1, s: 2.6, streak: .3, fleck: .02, rough: .42, sheen: .5, relief: .2, side: T.DoubleSide, uni: { uGore: this.gore, uCut: this.cut, uSway: this.sway, uCo: { value: new T.Color(c[0]) }, uCb: { value: new T.Color(c[1]) }, uSk: { value: new T.Color(TONES[N[1]]) }, uSt: { value: 1 } }, vhead: VB, vert: VV + HEM, head: 'varying float vP;varying vec2 vQ;uniform vec3 uCo,uCb,uSk;uniform float uGore,uCut,uSt;', body: SILK }));
    const f = this.mask = head({ kind: N[0], mix: [1, 0, 0].map((v, j) => v * .8 + [[.2, 0, 0], [0, .2, 0], [0, 0, .2]][i % 3][j]), tone: N[1], scalp: hair, vol: .07, hair: i % 3 == 1 ? hair : null, hairN: 70, fall: 1.15, gaunt: rr(.6, 1.3), gore: this.gore }); this.face.position.set(0, .17, .03); this.face.scale.setScalar(.111); this.face.add(f);
    const hm = paintMat({ color: hair, col2: '#0a0709', s: 1.6, streak: .8, fleck: .02, rough: .38, sheen: .4 }), L = [];
    if (i % 3 != 1) { for (let k = 0; k < 7; k++) L.push(new T.TorusGeometry(.20 + .02 * (k % 2), .085, 6, 16).rotateY(k * .45).rotateX(1.2 + .3 * Math.sin(k * 2)).translate(0, -.02, -1.02)); L.push(new T.SphereGeometry(.26, 12, 9).translate(0, -.02, -1.0)); const o = new T.Mesh(mergeGeometries(L), hm); o.castShadow = true; this.face.add(o); }
    // A short net veil that hides nothing.
    if (i % 3 == 2) { const v = new T.SphereGeometry(1, 26, 18, .55, Math.PI - 1.1, .55, 1.35).scale(.98, 1.05, 1.12).translate(0, .02, .0), o = new T.Mesh(v, paintMat({ color: '#08070a', s: 1, streak: 0, fleck: 0, side: T.DoubleSide, body: '{vec2 q=vec2(atan(vO.x,vO.z)*9.,vO.y*8.);vec2 a=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);float w=min(a.x,a.y),k=smoothstep(.13,.05,length(a));if(w>.055&&k<.5&&vO.y>-.42+.03*sin(vO.x*30.))discard;}' })); this.face.add(o); }
    const pearl = new T.Mesh(mergeGeometries(Array.from({ length: 26 }, (_, k) => { const a = k / 26 * 6.283; return new T.SphereGeometry(.0095, 7, 5).translate(Math.sin(a) * .066, -.012 + .014 * -Math.cos(a), Math.cos(a) * .066 + .004); })), i % 2 ? paintMat({ color: '#d8cdb8', s: 9, streak: .1, fleck: 0, rough: .18, relief: 0 }) : paintMat({ color: '#6a0410', s: 9, streak: .1, fleck: 0, rough: .08, relief: 0 })); this.b.sp.add(pearl); pearl.position.set(0, .262, .004); pearl.rotation.x = .16;
  }
}

export function buildGuests(S) {
  let nl = 0, nd = 0; const G = []; let li = 0, la = 0; const lord = () => new Lord(li++), lady = () => new Lady(la++);
  const add = (a, kind, f) => { S.add(a.o); a.kind = kind; a.f = f; a.i = a.id_ = G.length; a.name = a.lord ? LORDS[nl++] : LADIES[nd++]; a.head = a.face; a.dancing = kind == 'waltz'; if (a.lord && /toast|laugh/.test(kind)) a.glass(); G.push(a); return a; };
  // Couples orbit the pool on a rounded track.
  const X = POOL.x + 1.5, Z0 = POOL.z0 - 1.6, Z1 = POOL.z1 + .9, zc = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2;
  const track = a => { const c = Math.cos(a), s = Math.sin(a), n = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(s), 6), -1 / 6); return [c * n * X, zc + s * n * hz]; };
  const N = 6; for (let i = 0; i < N; i++) {
    const L = lord(), D = lady(), cp = waltz(track, i, i / N * 6.283 + .35); L.couple = D.couple = i; L.mate = D; D.mate = L; L.cp = D.cp = cp;
    add(L, 'waltz', (t, tr) => cp.at(t, tr, true)); add(D, 'waltz', (t, tr) => cp.at(t, tr, false));
  }
  const still = (a, kind, x, y, z, r) => add(a, kind, () => [x, y, z, r]);
  still(lord(), 'toast', -1.9, -.72, 6.6, .5); still(lord(), 'laugh', 2.4, -.72, -2.6, -.6); still(lord(), 'toast', -2.6, -.72, -4.2, .9); still(lady(), 'x', 2.5, -.55, 7.4, -.5);
  const [k1, k2] = [lady(), lord()]; still(k1, 'x', -4.6, .75, -16.2, .7); still(k2, 'laugh', 4.5, .75, -16.3, -.7); k2.o.scale.setScalar(1.06);
  still(lady(), 'x', 7.0, 0, 16.2, -2.2);
  // Two bareheaded men nobody invited. They are not suspects; they only stand nearer each time.
  for (const s of [-1, 1]) { const f = new Lord(s < 0 ? 12 : 13); f.beast = true; f.o.scale.set(.96, 1.12, .96); f.b.lf.scale.setScalar(1.18); f.b.rf.scale.setScalar(1.18); add(f, 'stalk', () => [s * 9.4, 0, s * 9, s > 0 ? Math.PI : 0]); }
  // The player's own body, seen only once.
  G.you = new Lord(18); G.you.name = '당신'; G.you.i = 40; G.you.head = G.you.face; G.you.o.visible = false; S.add(G.you.o);
  return G;
}
