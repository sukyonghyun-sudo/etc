// Human heads: three blended faces with a real jaw, teeth and eyes, then small, wrong alterations. Also hands, hair and skulls.
import * as T from 'three';
import { thin } from './lod.js';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { canvas, tex, stroke, scrub, paintMat, rr, pick, R } from './paint.js';
const G = (x, s) => Math.exp(-(x * x) / (s * s)), ss = T.MathUtils.smoothstep;

// Head units: origin between the eyes, crown +1, chin -1, face toward +z. `_jaw` is 1 on the lower jaw.
const F = {}; export function setFlesh(scene, skin) { scene.traverse(o => { if (o.isMesh) (F[o.name] = o.geometry).computeVertexNormals(); }); skin.flipY = false; skin.colorSpace = T.SRGBColorSpace; skin.anisotropy = 4; F.skin = skin; }
const EYE = [.287, -.012, .652], CX = .2, MY = -.655;
export const TONES = ['#d0c0ae', '#c3bfb5', '#d8c8ae', '#b0aaa2', '#c0a58c', '#a1866f'];
export const HALF = [['#d6d0c4', '#8c857c'], ['#121015', '#3a3440'], ['#b5832a', '#5c3a0e'], ['#8c0a14', '#2c0206']];

// Every layer of the head shares one deformation: jaw, grin, and a slow slump of one side.
const VH = 'attribute float _jaw;uniform float uOpen,uSw,uGrin;';
const DEF = `{vec3 p=transformed;float fz=smoothstep(.45,.85,p.z),sd=sign(p.x),ax=abs(p.x);
  float g=exp(-pow(ax-.23,2.)/.022-pow(p.y+.67,2.)/.018)*fz;p+=vec3(sd*.11,.17-.06*uOpen,-.08)*g*uGrin;p.y+=.05*uGrin*exp(-pow(ax-.42,2.)/.03-pow(p.y+.32,2.)/.03)*fz;
  p.y-=abs(uSw)*.17*smoothstep(.02,.4,p.x*sign(uSw))*exp(-pow(p.y+.28,2.)*3.5)*smoothstep(.0,.5,p.z);
  p.y+=(.075*(1.-_jaw)-.05*_jaw)*max(uGrin,0.)*exp(-p.x*p.x/.07-pow(p.y+.655,2.)/.02)*fz;transformed=p;}`,
  JAW = `{vec3 p=transformed;float a=_jaw*uOpen*.46,c=cos(a),s=sin(a);vec2 q=p.yz-vec2(-.18,.02);p.yz=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+vec2(-.18,.02);transformed=p;}`;

function shape(o) { // blend three people, then alter
  const [a, b, c] = o.mix, W = F.woman.attributes.position, M = F.man.attributes.position, B = F.fat.attributes.position, g = new T.BufferGeometry(), n = W.count, P = new Float32Array(n * 3), k = o.kind;
  const lg = o.long ?? rr(-.02, .12), ga = o.gaunt ?? rr(.3, 1), off = .045 * pick([-1, 1]);
  for (let i = 0; i < n; i++) {
    let w = a, m = b, f = c; if (k == 'twin') { const t = ss(W.getX(i), -.025, .025); w = 1 - t; m = t * .55; f = t * .45; }
    let x = W.getX(i) * w + M.getX(i) * m + B.getX(i) * f, y = W.getY(i) * w + M.getY(i) * m + B.getY(i) * f, z = W.getZ(i) * w + M.getZ(i) * m + B.getZ(i) * f; const ax = Math.abs(x), sx = Math.sign(x), fr = ss(z, .2, .6);
    if (k == 'twin' && x > 0) y += off * ss(z, -.1, .5) * (y > -1.2 ? 1 : 0);
    const hc = G(ax - .5, .16) * G(y + .48, .2) * fr; x -= sx * .10 * ga * hc; z -= .10 * ga * hc; x -= sx * .05 * ga * G(y - .22, .16) * ss(ax, .5, .7); const eb = G(ax - .29, .2) * G(y - .13, .07) * fr; z += .03 * ga * eb; z -= .035 * ga * G(ax - .28, .16) * G(y + .15, .07) * fr;
    if (k == 'lidless') { const dx = ax - EYE[0], dy = y - EYE[1], d = Math.hypot(dx, dy) || 1, q = .062 * G(d - .09, .10) * ss(z, .4, .7); x += sx * dx / d * q; y += dy / d * q * 1.15; }
    if (y < -.25 && y > -1.3) y -= lg * ss(-y, .25, .7); else if (y <= -1.3) y -= lg;
    if (o.neck && y < -1) { const t = ss(-y, 1.05, 1.45), q = 1 - .30 * t; x *= q; z = -.22 + (z + .22) * q; }
    P.set([x, y, z], i * 3);
  }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', F.woman.attributes.uv); g.setAttribute('_jaw', F.woman.attributes._jaw); g.setIndex(F.woman.index); g.computeVertexNormals(); return g;
}
const surf = (g, x, y) => { const p = g.attributes.position, j = g.attributes._jaw; let b = 9, r = [.9, 0]; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < .25 || g.attributes.uv.getX(i) < .02) continue; const d = Math.hypot(p.getX(i) - x, p.getY(i) - y) - p.getZ(i) * .02; if (d < b) { b = d; r = [p.getZ(i), j.getX(i)]; } } return r; };
// One stitch: a thread from a to b, each end moving with the skin it pierces.
function stitch(g, ax, ay, bx, by, r = .011) {
  const [az, aj] = surf(g, ax, ay), [bz, bj] = surf(g, bx, by), mz = surf(g, (ax + bx) / 2, (ay + by) / 2 + .03)[0], t = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(ax, ay, az - .02), new T.Vector3((ax * 2 + bx) / 3, (ay * 2 + by) / 3, Math.max(az, bz, mz) + .035), new T.Vector3((ax + bx * 2) / 3, (ay + by * 2) / 3, Math.max(az, bz, mz) + .035), new T.Vector3(bx, by, bz - .02)]), 6, r, 4), n = t.attributes.position.count, J = new Float32Array(n), u = t.attributes.uv; for (let i = 0; i < n; i++) J[i] = aj + (bj - aj) * u.getX(i); t.setAttribute('_jaw', new T.BufferAttribute(J, 1)); return t;
}
const eyeTex = (iris, pr) => tex(canvas(512, 256, g => { scrub(g, 0, 0, 512, 256, ['#c9c0ac', '#d8d0be', '#b5a58e'], 90, 40, 9, 0, 3); g.lineWidth = 1.3; for (let i = 0; i < 70; i++) { const a = R() * 6.3; let q = 92, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q; g.strokeStyle = pick(['#8a0a12', '#a3202a', '#6a0a10']); g.beginPath(); g.moveTo(x, y); while (q > 44) { q -= 9; x = 128 + Math.cos(a) * q + rr(-6, 6); y = 128 + Math.sin(a) * q + rr(-6, 6); g.lineTo(x, y); } g.stroke(); } for (const [r, c] of [[37, '#1a1614'], [33, iris]]) { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); } for (let i = 0; i < 50; i++) { const a = R() * 6.3; stroke(g, 128 + Math.cos(a) * 22, 128 + Math.sin(a) * 22, a, 15, 3, pick(['#e8e4d8', '#3a3a3e', iris]), .6); } g.fillStyle = '#020102'; g.beginPath(); g.arc(128, 128, pr, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(137, 117, 4.5, 0, 7); g.fill(); }));
let ET; const eyeMat = (i, uni) => { ET ??= [eyeTex('#9fb4bd', 7), eyeTex('#8a7a4a', 17), eyeTex('#b9bcc0', 5)]; return paintMat({ map: ET[i], emissive: '#ffffff', emissiveMap: ET[i], emissiveIntensity: .035, s: 1, streak: 0, fleck: 0, rough: .06, relief: 0, uni, vhead: 'attribute vec3 aC;uniform vec2 uGaze;', vert: '{vec3 p=transformed-aC;float w=aC.x>0.?1.:.72;float a=uGaze.x*w,b=-uGaze.y*w;p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;transformed=p+aC;}' }); };

const GORE = 'float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));float gd=smoothstep(.0,.35,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.62,.30,.28),smoothstep(-.05,.0,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5))),mix(vec3(.105,.004,.005),vec3(.040,.0012,.002),gd)*(.55+.8*b1.r),gz);oR=mix(oR,mix(.34,.10,gd),gz);';
// kind: smile (cut to the ears and sewn back), sewn (lips), lidless, twin (two people, one seam), hollow (no eyes), plain.
export function head(o = {}) {
  o = { kind: 'plain', mix: [.2, .6, .2], tone: 0, half: null, ...o }; const g = new T.Group(), k = o.kind, geo = shape(o), fx = g.fx = { open: { value: 0 }, sw: { value: 0 }, grin: { value: 0 }, gaze: { value: new T.Vector2() } }, gore = o.gore || { value: 0 };
  const U = { uOpen: fx.open, uSw: fx.sw, uGrin: fx.grin, uGore: gore }, layer = { uni: U, vhead: VH, vert: DEF + JAW }; g.lim = k == 'sewn' ? .16 : 1; const KI = { plain: 0, smile: 1, sewn: 2, lidless: 3, twin: 4, hollow: 5 }[k];
  g.geo = geo; const skin = g.skin = new T.Mesh(geo, paintMat({ map: F.skin, s: 2.4, streak: .16, fleck: .02, rough: .5, flesh: 1, relief: .35, ...layer, uni: { ...U, uTa: { value: new T.Color(TONES[o.tone % 6]) }, uTb: { value: new T.Color(TONES[(o.tone + (k == 'twin' ? 4 : 0)) % 6]) }, uKi: { value: KI }, uNk: { value: o.neck ?? -9 } }, head: 'uniform vec3 uTa,uTb;uniform float uKi,uGore,uNk;', body: `{if(vO.y<uNk+step(-5.,uNk)*max(.42*smoothstep(.15,-.35,vO.z),.75*smoothstep(.52,.62,abs(vO.x))))discard;
    float inn=step(vMapUv.x,.03)*step(vMapUv.y,.03);vec3 t0=diffuseColor.rgb;float L=dot(t0,vec3(.4,.4,.2)),rd=(t0.r-t0.g)/max(t0.r,.02),ax=abs(vO.x),fz=smoothstep(.2,.55,vO.z);
    vec3 c=mix(uTa,uTb,uKi==4.?smoothstep(-.01,.01,vO.x):0.)*(.25+1.75*L);c=mix(c,vec3(.20,.022,.032),smoothstep(.47,.62,rd)*fz*.85*smoothstep(-.42,-.5,vO.y));
    vec2 e=vec2(ax-.287,vO.y+.03);float d=length(e*vec2(1.,1.15));c=mix(c,vec3(.085,.028,.045),smoothstep(.34,.12,d+.10*(b1.r-.5))*fz*(uKi==3.?.95:.78));
    c=mix(c,vec3(.10,.05,.06),.7*fz*exp(-pow(ax-.46,2.)/.02-pow(vO.y+.5,2.)/.05));
    float vn=smoothstep(.035,.0,abs(b2.r-.52))*smoothstep(.25,.6,b2.g);c=mix(c,vec3(.055,.05,.10),vn*.6);
    if(uKi==1.){float ln=vO.y+.655-.78*(ax-.2)-.5*(ax-.2)*(ax-.2),w=.05*smoothstep(.72,.3,ax)+.006;float gs=smoothstep(w,w*.55,abs(ln))*smoothstep(.17,.21,ax)*smoothstep(.72,.68,ax)*fz;c=mix(c,vec3(.16,.004,.012),smoothstep(w*2.6,w,abs(ln+.02))*smoothstep(.15,.21,ax)*smoothstep(.76,.68,ax)*fz*.8);c=mix(c,mix(vec3(.012,.0,.002),vec3(.42,.34,.20),smoothstep(.3,.42,abs(fract(ax*17.)-.5))*step(ax,.5)*smoothstep(w*.7,w*.3,abs(ln))),gs);}
    if(uKi==5.||uKi==3.){float tr=0.;for(int i=0;i<3;i++){float x0=.20+.085*float(i);tr=max(tr,smoothstep(.026,.010,abs(ax-x0-.012*sin(vO.y*19.+float(i)*2.)))*smoothstep(-1.05+.22*float(i),-.7+.2*float(i),vO.y)*step(vO.y,-.05));}c=mix(c,vec3(.13,.002,.008),tr*fz);}
    if(uKi==4.)c=mix(c,vec3(.10,.004,.012),smoothstep(.05,.0,abs(vO.x)-.004)*step(-1.4,vO.y)*step(.0,vO.z+.3));
    if(uKi==2.)c=mix(c,vec3(.12,.004,.012),smoothstep(.16,.05,abs(vO.y+.66))*smoothstep(.30,.2,ax)*fz*.8);
    c=mix(c,vec3(.09,.003,.008),smoothstep(-1.0,-1.45,vO.y+.4*(b1.r-.5))*.35);diffuseColor.rgb=mix(c,vec3(.045,.003,.006),inn);oR=mix(.36,.60,b1.r)-.10*smoothstep(.25,.0,ax)*step(-.4,vO.y);${GORE}}` })); skin.castShadow = true; if (!o.fine) thin(skin, 'head'); g.add(skin);
  const mouth = new T.Mesh(F.mouth, paintMat({ color: '#ffffff', vertexColors: true, s: 3, streak: .3, fleck: 0, rough: .18, relief: 0, ...layer, vert: JAW })); g.add(mouth); g.fine = [mouth];
  if (k == 'hollow') { const L = [-1, 1].map(s => new T.SphereGeometry(.165, 12, 9).translate(s * EYE[0], EYE[1], EYE[2] - .045)); g.add(new T.Mesh(mergeGeometries(L), new T.MeshBasicMaterial({ color: '#050102' }))); }
  else { const r = k == 'lidless' ? .182 : .162, L = [-1, 1].map(s => { const q = new T.SphereGeometry(r, 16, 12).translate(s * EYE[0], EYE[1], EYE[2]); q.setAttribute('aC', new T.BufferAttribute(new Float32Array(q.attributes.position.count * 3).map((_, i) => [s * EYE[0], EYE[1], EYE[2]][i % 3]), 3)); return q; }); g.eyes = new T.Mesh(mergeGeometries(L), eyeMat(k == 'lidless' ? 0 : o.iris ?? pick([0, 1, 2]), { uGaze: fx.gaze })); g.add(g.eyes);
    if (k != 'lidless') { const l = [-1, 1].map(s => new T.SphereGeometry(r * 1.07, 14, 7, 0, 6.2832, 0, 1.75).rotateX(.35).translate(s * EYE[0], 0, 0)), m = g.lid = new T.Mesh(mergeGeometries(l), paintMat({ color: new T.Color(TONES[o.tone % 6]).multiplyScalar(.42), col2: '#2a1016', s: 5, streak: .3, fleck: 0, rough: .5 })); m.position.set(0, EYE[1], EYE[2]); m.visible = false; g.add(m); } }
  const L = [];
  if (k == 'sewn') for (let i = 0; i < 8; i++) { const x = -.21 + i * .06; L.push(stitch(geo, x + rr(-.012, .012), -.55 + rr(-.015, .015), x + rr(-.02, .02), -.77 + rr(-.015, .015), .012)); }
  if (k == 'smile') for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = .29 + i * .085, y = MY + .78 * (x - .2) + .5 * (x - .2) ** 2; L.push(stitch(geo, s * (x - .035), y + .085, s * (x + .035), y - .085, .010)); }
  if (k == 'twin') for (let i = 0; i < 15; i++) { const y = .78 - i * .125; if (Math.abs(y + .38) < .14) continue; L.push(stitch(geo, -.075, y + rr(-.02, .03), .075, y + rr(-.03, .02), .012)); }
  if (L.length) { const m = new T.Mesh(mergeGeometries(L), paintMat({ color: '#0c0708', s: 4, streak: .6, fleck: .1, ...layer })); g.add(m); g.fine.push(m); }
  if (o.half != null) { g.add(g.half = halfMask(geo, o.half, layer)); g.fine.push(g.half.children[1]); }
  if (o.scalp) { const h = scalp(geo, o.vol ?? .03, o.scalp, layer); g.add(h); }
  if (o.beard) g.add(g.beard = beard(geo, o.beard, o.beardC || o.scalp, layer));
  if (o.hair) { const h = g.hair = new T.Mesh(wig(o.hairN || 80, o.fall ?? 1), paintMat({ color: o.hair, col2: '#0a0709', s: 2.6, streak: .8, fleck: .02, rough: .42, sheen: .4, side: T.DoubleSide })); h.castShadow = true; g.add(h); }
  return g;
}
// A half mask moulded on the wearer's own face, open below the cheekbones, nailed on.
function halfMask(geo, c, layer) {
  const p = geo.attributes.position, N = geo.attributes.normal, u = geo.attributes.uv, id = geo.index, I = [], g = new T.BufferGeometry(), P = new Float32Array(p.count * 3), ok = i => p.getZ(i) > -.05 && p.getY(i) > -.72 && p.getY(i) < .98 && u.getX(i) > .03;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .038 + .02 * ss(Math.abs(x), .4, .8); P.set([x + N.getX(i) * n, y + N.getY(i) * n, z + N.getZ(i) * n + .012], i * 3); }
  for (let t = 0; t < id.count; t += 3) { const a = id.getX(t), b = id.getX(t + 1), d = id.getX(t + 2); if (ok(a) && ok(b) && ok(d)) I.push(a, b, d); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('_jaw', geo.attributes._jaw); g.setIndex(I); g.computeVertexNormals();
  const o = new T.Group(), body = `{float ax=abs(vO.x),x=vO.x,y=vO.y;float top=uC==0.?.62-.2*ax*ax:uC==1.?.36+.42*exp(-pow(ax-.52,2.)/.02):uC==2.?.50+.20*abs(cos(x*13.))*(1.-ax):.58+.10*x;
    float bot=uC==0.?-.44-.10*ax+.10*exp(-ax*ax/.012):uC==1.?-.16-.34*exp(-pow(ax-.40,2.)/.018)-.12*exp(-ax*ax/.02):uC==2.?-.26-.10*cos(ax*9.):x>0.?-.58+.2*x:-.10-.12*exp(-ax*ax/.02);
    vec2 e=vec2(ax-.287,y+.01);e=mat2(.97,-.24,.24,.97)*e;float eye=(length(e/vec2(.172,.118))-1.)*.12;float ed=min(min(top-y,y-bot),min(eye,(.80-ax)*1.));if(ed<0.)discard;
    vec3 c=mix(uCa,uCb,smoothstep(.45,.8,b2.g));if(uC==2.)c*=.65+.6*smoothstep(-.2,.5,sin(atan(y+.1,x)*26.));if(uC==0.){float k=smoothstep(.012,.0,abs(x*.8+y*.5-.16+.10*sin(y*11.)+.05*sin(x*23.+y*17.)))+smoothstep(.010,.0,abs(y*.9-x*.55-.22+.07*sin(x*13.)))*step(.05,x)+smoothstep(.008,.0,abs(x+.42+.06*sin(y*14.)));c=mix(c,vec3(.02),min(k,1.)*.9);}if(uC==1.)c+=vec3(.10,.09,.11)*smoothstep(.03,.0,abs(fract((ax+y*.6)*5.)-.5)-.02);
    c=mix(uC==2.?vec3(.10,.05,.01):uC==1.?vec3(.30,.27,.22):vec3(.16,.09,.03),c,smoothstep(.012,.028,ed));c=mix(c,vec3(.15,.003,.008),smoothstep(.07,.0,eye)*step(y,.0)*.6);diffuseColor.rgb=c;oR=roughness*(.8+.5*b1.r);${GORE}}`;
  const m = new T.Mesh(g, paintMat({ color: '#ffffff', s: 2.6, streak: .2, fleck: .02, rough: [.22, .12, .3, .16][c], metal: c == 2 ? 1 : 0, relief: .15, side: T.DoubleSide, ...layer, uni: { ...layer.uni, uC: { value: c }, uCa: { value: new T.Color(HALF[c][0]) }, uCb: { value: new T.Color(HALF[c][1]) } }, head: 'uniform float uC,uGore;uniform vec3 uCa,uCb;', body })); o.add(m);
  const nails = [[-.6, .2], [.6, .2], [0, .4], [-.55, -.12], [.55, -.12]].map(([x, y]) => { const [z] = surf(geo, x, y), n = new T.SphereGeometry(.032, 7, 5); n.translate(x * 1.04, y, z + .055); n.setAttribute('_jaw', new T.BufferAttribute(new Float32Array(n.attributes.position.count), 1)); return n; }); o.add(new T.Mesh(mergeGeometries(nails), paintMat({ color: '#3a3438', col2: '#5a1408', s: 5, ...layer }))); return o;
}
// Short hair combed hard against the skull, cut along a hairline.
function scalp(geo, n, c, layer) {
  const p = geo.attributes.position, N = geo.attributes.normal, id = geo.index, I = [], g = new T.BufferGeometry(), P = new Float32Array(p.count * 3), ok = i => p.getY(i) > -.75 && p.getZ(i) < .8 && (p.getY(i) > .1 || p.getZ(i) < .3);
  for (let i = 0; i < p.count; i++) { const k = n * (1 + .8 * ss(p.getY(i), .5, 1) + ss(-p.getZ(i), .3, .9)); P.set([p.getX(i) + N.getX(i) * k, p.getY(i) + N.getY(i) * k, p.getZ(i) + N.getZ(i) * k], i * 3); }
  for (let t = 0; t < id.count; t += 3) { const a = id.getX(t), b = id.getX(t + 1), d = id.getX(t + 2); if (ok(a) && ok(b) && ok(d)) I.push(a, b, d); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('_jaw', geo.attributes._jaw); g.setIndex(I); g.computeVertexNormals();
  return new T.Mesh(g, paintMat({ color: c, col2: '#0a0709', s: 2, streak: .6, fleck: .02, rough: .4, sheen: .4, side: T.DoubleSide, ...layer, head: 'uniform float uGore;', body: `{float hl=mix(-.52,.60,smoothstep(-.02,.50,vO.z))-.10*smoothstep(.25,.55,abs(vO.x))*smoothstep(.3,.6,vO.z)+.05*(b1.r-.5);if(vO.y<hl)discard;float st=.5+.5*sin(vO.x*70.+6.*b2.r);diffuseColor.rgb*=.55+.8*st*st;oR=.42;${GORE}}` }));
}
// Beards grow out of the skin itself: strands rooted where hair would be, lying the way it is combed, moving with the jaw.
const LIP = (ax, y) => ax < .30 && y > -.585 + .10 * ax && y < -.47 - .10 * ax, CHIN = (ax, y) => ax < .24 && y < -.80 + .3 * ax && y > -1.12, SIDE = (ax, y) => ax > .50 - .06 * ss(-y, .2, .7) && y < -.02 && y > -.86, JAWL = (ax, y) => y < -.62 - .30 * Math.max(0, .42 - ax) && y > -1.14 && ax > .13;
const BEARD = { // where it grows, how long, how many, how wide the strand, how far it spreads sideways
  walrus: [LIP, .26, 330, .016, .35], goatee: [(a, y) => LIP(a, y) || CHIN(a, y), .24, 420, .012, .2], chops: [SIDE, .22, 520, .016, .35],
  full: [(a, y) => LIP(a, y) || CHIN(a, y) || SIDE(a, y) || JAWL(a, y), .34, 1100, .017, .15], stubble: [(a, y) => LIP(a, y) || CHIN(a, y) || SIDE(a, y) || JAWL(a, y), .05, 900, .008, .2],
};
// Two horns of waxed hair, swept out from under the nose and curled up at the tips.
function waxed(geo, c, layer) {
  const L = []; for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const u = k / 10 - .5, P = [[.02, -.50], [.14, -.525], [.27, -.565], [.40, -.545], [.50, -.45], [.51, -.355], [.455, -.325]].map(([x, y], i) => { const f = [1, 1.15, .95, .6, .35, .2, .1][i], z = surf(geo, s * Math.min(x, .42), y)[0]; return new T.Vector3(s * (x + .02 * u * f), y + .085 * u * f + rr(-.004, .004), z + .055 + .03 * f * (1 - 4 * u * u) + (x > .42 ? .02 : 0)); }); L.push(new T.TubeGeometry(new T.CatmullRomCurve3(P), 22, .0125, 4)); }
  const g = mergeGeometries(L); g.setAttribute('_jaw', new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return new T.Mesh(g, paintMat({ color: c, col2: new T.Color(c).multiplyScalar(.4), s: 6, streak: .8, fleck: 0, rough: .38, ...layer }));
}
function beard(geo, kind, c, layer) {
  if (kind == 'waxed') return waxed(geo, c, layer);
  const [ok, len, n, w, out] = BEARD[kind], p = geo.attributes.position, N = geo.attributes.normal, J = geo.attributes._jaw, u = geo.attributes.uv, id = geo.index, T3 = [], P = [], Q = [], I = [], S = 4;
  for (let t = 0; t < id.count; t += 3) { const a = id.getX(t), b = id.getX(t + 1), d = id.getX(t + 2), x = (p.getX(a) + p.getX(b) + p.getX(d)) / 3, y = (p.getY(a) + p.getY(b) + p.getY(d)) / 3, z = (p.getZ(a) + p.getZ(b) + p.getZ(d)) / 3; if (z < -.12 || u.getX(a) < .03 && u.getY(a) < .03 || !ok(Math.abs(x), y) || N.getZ(a) < -.2) continue; const ar = Math.hypot((p.getY(b) - p.getY(a)) * (p.getZ(d) - p.getZ(a)) - (p.getZ(b) - p.getZ(a)) * (p.getY(d) - p.getY(a)), (p.getZ(b) - p.getZ(a)) * (p.getX(d) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(d) - p.getZ(a)), (p.getX(b) - p.getX(a)) * (p.getY(d) - p.getY(a)) - (p.getY(b) - p.getY(a)) * (p.getX(d) - p.getX(a))); T3.push([a, b, d, ar + (T3.at(-1)?.[3] || 0)]); }
  if (!T3.length) return new T.Group(); const all = T3.at(-1)[3], r = new T.Vector3(), m = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const h = (i + R()) / n * all, t = T3.find(q => q[3] >= h) || T3[0]; let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const W = [a, b, 1 - a - b]; r.set(0, 0, 0); m.set(0, 0, 0); let jw = 0; for (let k = 0; k < 3; k++) { const q = t[k]; r.addScaledVector(e.fromBufferAttribute(p, q), W[k]); m.addScaledVector(e.fromBufferAttribute(N, q), W[k]); jw += J.getX(q) * W[k]; }
    const lip = r.y > -.64 && Math.abs(r.x) < .32, sx = Math.sign(r.x) || 1, L = len * rr(.7, 1.15) * (lip ? .55 : 1), o = P.length / 3; if (lip) jw = 0; m.normalize();
    d.set(sx * out * (lip ? .5 + 2 * Math.abs(r.x) : .5) + rr(-.12, .12), -1, .10 + rr(0, .15)).normalize(); const X = r.x, Y = r.y, Z = r.z;
    for (let k = 0; k <= S; k++) { const v = k / S, q = L * v, lift = .012 + .05 * Math.sin(Math.min(1, v * 1.6) * 1.57) * Math.min(1, len * 4) * (1 - .4 * v); const x = X + d.x * q + m.x * lift, y = Y + d.y * q + m.y * lift, z = Z + d.z * q + m.z * lift, ww = w * (1 - .75 * v * v); P.push(x - ww, y, z, x + ww, y, z + .004); Q.push(jw, jw); if (k < S) { const c0 = o + k * 2; I.push(c0, c0 + 2, c0 + 1, c0 + 1, c0 + 2, c0 + 3); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('_jaw', new T.Float32BufferAttribute(Q, 1)); g.setIndex(I); g.computeVertexNormals();
  return new T.Mesh(g, paintMat({ color: c, col2: new T.Color(c).multiplyScalar(.45), s: 5, streak: .7, fleck: .02, rough: .62, side: T.DoubleSide, ...layer }));
}
// Lank hair: thin ribbons from the crown past the jaw.
export function wig(n, fall) {
  const P = [], I = [], S = 7; for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - .5) * 4.9 + Math.PI + rr(-.05, .05), r0 = rr(.0, .5), len = rr(1.5, 2.3) * fall, w = rr(.035, .085), ph = R() * 6, b = P.length / 3;
    for (let k = 0; k <= S; k++) { const t = k / S, u = Math.min(1, t * 2.6), q = Math.sin(u * 1.57), rad = r0 * .3 + (1 - r0 * .3) * q, x = Math.sin(a) * (.80 * rad + .05 * t), z = Math.cos(a) * (.98 * rad + .04 * t) - .02, y = .98 - .55 * (1 - Math.cos(u * 1.57)) - Math.max(0, t - .3) * len, wv = .05 * Math.sin(t * 7 + ph) * t, ww = w * (1 - .75 * t * t); P.push(x + Math.cos(a) * (ww + wv), y, z - Math.sin(a) * (ww + wv), x + Math.cos(a) * (wv - ww), y, z - Math.sin(a) * (wv - ww)); if (k < S) { const c = b + k * 2; I.push(c, c + 2, c + 1, c + 1, c + 2, c + 3); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// A human skull with its hollows baked into vertex colours, cheap enough to stack by the hundred.
export function skullGeo(n = 40, h = 30) {
  let g = new T.SphereGeometry(1, n, h, -Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = v.fromBufferAttribute(p, i), ax = Math.abs(x), f = ss(z, 0, .5); let X = x * .76, Y = y * (y > 0 ? .86 : .98), Z = z * .95;
    if (y < -.1) { X *= 1 - .36 * ss(-y, .1, .75); if (z < 0) Z *= 1 - .6 * ss(-y, .15, .7); }
    const sock = f * G(ax - .34, .17) * G(y - .0, .17), nose = f * G(x, .1) * G(y + .3, .12), tb = f * ss(.5 - ax, 0, .1) * ss(.17 - Math.abs(y + .62), 0, .05);
    Z += -.26 * sock - .24 * nose + f * (.11 * G(ax - .5, .13) * G(y + .24, .1) + .1 * G(y - .25, .08) * G(ax - .3, .26) + .12 * G(y + .62, .2) * G(x, .34));
    let k = 1 - .97 * Math.min(1, sock * 1.7 + nose * 1.6); k *= 1 - .5 * f * G(ax - .45, .1) * G(y + .48, .12); if (tb > .4) k *= (Math.cos(x * 44) > -.35 ? 1 : .2) * (Math.abs(y + .62) < .03 ? .1 : 1); k *= .75 + .25 * ss(y, -1, .4);
    c.set([k, k * .94, k * .84], i * 3); p.setXYZ(i, X, Y, Z);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
  // Hollows and teeth as real pieces, so the face reads from across the hall.
  const far = n < 10, lo = n < 20, L = [g], put = (q, k) => { q.setAttribute('color', new T.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(k), 3)); L.push(q); };
  for (const s of [-1, 1]) { put(new T.SphereGeometry(1, far ? 5 : lo ? 7 : 12, far ? 3 : lo ? 4 : 8).scale(.215, .2, .13).rotateZ(s * -.25).rotateY(s * .3).translate(s * .31, 0, .74), .012); if (!far) put(new T.SphereGeometry(1, lo ? 4 : 6, lo ? 3 : 5).scale(.055, .13, .07).rotateZ(s * .35).translate(s * .06, -.32, .85), .012); }
  put(new T.SphereGeometry(1, far ? 5 : lo ? 7 : 10, far ? 3 : lo ? 4 : 6).scale(.31, .13, .16).translate(0, -.63, .7), .03); const nt = far ? 0 : lo ? 5 : 7; for (let i = 0; i < nt; i++) { const a = (i - (nt - 1) / 2) * (lo ? .36 : .28); for (const u of lo ? [0] : [-1, 1]) put(lo ? new T.PlaneGeometry(.085, .17) : new T.BoxGeometry(.062, .1, .05).translate(Math.sin(a) * .33, -.63 + u * .058, (lo ? .6 : .56) + Math.cos(a) * .31), .85); }
  return mergeGeometries(L);
}

// Grave linen drawn over a whole head and corded at the throat. Taut over brow, nose and cheekbones, creased in the hollows,
// and sucked into the mouth with every breath. Worn through over one eye.
export function shroud(geo, gore) {
  const NU = 112, UP = 20, LO = 58, NV = UP + LO, CY = .1, CZ = -.02, BOT = -1.62, H = new Float32Array(NU * NV).fill(-1), at = (i, j) => (i + NU) % NU + j * NU, p = geo.attributes.position, uv = geo.attributes.uv, id = geo.index;
  // The head seen from inside: how far out the skin lies in each direction (above CY) or at each height (below).
  const hit = (x, y, z) => { z -= CZ; const h = Math.hypot(x, z), up = y > CY, r = up ? Math.hypot(h, y - CY) : h, j = up ? (1 - Math.atan2(y - CY, h) / 1.5708) * UP : UP + (CY - y) / (CY - BOT) * LO, k = at(Math.round((Math.atan2(x, z) / 6.2832 + 1) * NU) % NU, Math.min(NV - 1, Math.max(0, Math.round(j)))); if (r > H[k]) H[k] = r; };
  for (let t = 0; t < id.count; t += 3) { const q = [0, 1, 2].map(k => id.getX(t + k)); if (q.some(i => uv.getX(i) < .03 && uv.getY(i) < .03) || q.every(i => p.getY(i) < -1.45)) continue; for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) { const w = [a / 6, b / 6, 1 - (a + b) / 6]; hit(...[0, 1, 2].map(c => q.reduce((v, i, n) => v + w[n] * p.array[i * 3 + c], 0))); } }
  for (let n = 0; n < 40; n++) for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) if (H[at(i, j)] < 0) { let v = 0, c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (j + b >= 0 && j + b < NV && H[at(i + a, j + b)] > 0) { v += H[at(i + a, j + b)]; c++; } if (c) H[at(i, j)] = v / c; }
  // Skin under a taut sheet: relax toward the neighbours, never pass inside the head.
  const yo = j => CY - (j - UP) / LO * (CY - BOT), TIE = -1.20; let r = H.map(v => v + .022), q = new Float32Array(r.length); for (let n = 0; n < 26; n++) { for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const k = at(i, j), u = r[at(i, Math.max(0, j - 1))], d = r[at(i, Math.min(NV - 1, j + 1))]; q[k] = Math.max(H[k] + .022, .25 * (r[at(i + 1, j)] + r[at(i - 1, j)] + u + d)); if (j > UP && yo(j) < TIE + .05) q[k] = Math.max(H[k] + .022, Math.min(q[k], .47)); } [r, q] = [q, r]; }
  const P = [], C = [], M = [], I = []; for (let j = 0; j < NV; j++) for (let i = 0; i <= NU; i++) {
    const k = at(i, j), a = i / NU * 6.2832, up = j < UP, ph = up ? (1 - j / UP) * 1.5708 : 0, y0 = up ? CY : yo(j), f = Math.max(0, Math.cos(a)); let R = r[k]; const drop = Math.max(0, TIE - y0), fold = Math.sin(a * 13 + 2 * Math.sin(a * 3)) * .6 + Math.sin(a * 29 + 1.3) * .4;
    const x = Math.sin(a) * R, m = up || f < .3 ? 0 : Math.exp(-(x * x) / .032 - (y0 + .69) ** 2 / .012); R -= .13 * m; R += fold * (.034 * Math.exp(-((y0 - TIE) ** 2) / .05) * (up ? 0 : 1) + .10 * drop) + drop * .42 - .03 * Math.exp(-((y0 - TIE) ** 2) / .0012);
    const c = Math.cos(ph), Y = y0 + Math.sin(ph) * R + (up ? 0 : -drop * .1 * Math.sin(a * 5)); P.push(Math.sin(a) * c * R, Y, Math.cos(a) * c * R + CZ); C.push(Math.min(1, Math.max(0, (r[k] - H[k] - .022) / .05))); M.push(m); if (j < NV - 1 && i < NU) { const n = i + j * (NU + 1); I.push(n, n + NU + 1, n + 1, n + 1, n + NU + 1, n + NU + 2); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 1)); g.setAttribute('aM', new T.Float32BufferAttribute(M, 1)); g.setIndex(I); g.computeVertexNormals();
  { const n = g.attributes.normal; for (let j = 0; j < NV; j++) { const a = j * (NU + 1), b = a + NU, v = [0, 1, 2].map(c => n.array[a * 3 + c] + n.array[b * 3 + c]), l = Math.hypot(...v) || 1; n.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } } // no seam at the back
  const uB = { value: 0 }, m = new T.Mesh(g, paintMat({ color: '#ffffff', s: 3, streak: .2, fleck: 0, rough: .9, sheen: .12, relief: .03, side: T.DoubleSide, uni: { uB, uGore: gore }, vhead: 'attribute float aC,aM;uniform float uB;varying float vC,vM;', vert: 'vC=aC;vM=aM;transformed.z-=aM*uB*.085;', head: 'varying float vC,vM;uniform float uB,uGore;', body: `{
    vec2 e=vec2(vO.x-.292,vO.y+.006);float ho=length(e/vec2(.128,.078))-1.+.55*(b1.r-.5)+.25*(b2.g-.5);if(vO.z>.3&&ho<0.)discard;
    float an=atan(vO.x,vO.z),fr=step(.0,vO.z);vec3 c=mix(vec3(.40,.365,.295),vec3(.225,.190,.140),smoothstep(.38,.72,b2.g+.25*(b1.r-.5)))*(.86+.28*b1.g);
    float wx=sin(an*240.),wy=sin(vO.y*250.),wv=.5+.5*wx*wy,nr=smoothstep(.020,.005,fwidth(vO.y));c*=mix(1.,.66+.46*wv,nr);
    float cr=pow(.5+.5*sin(an*9.+vO.y*15.+5.*b2.r),7.)+.8*pow(.5+.5*sin(an*17.-vO.y*11.+6.*b1.r),9.);cr*=.35+.65*vC;c*=1.-.40*cr*smoothstep(.9,.2,vO.y+.2);hgt=.0004*sin(an*37.+4.*b2.r)*smoothstep(-.75,-1.15,vO.y);
    float tie=smoothstep(.036,.022,abs(vO.y+1.19+.014*sin(vO.x*9.)));c=mix(c,vec3(.10,.072,.045)*(.55+.6*pow(.5+.5*sin(vO.x*70.+vO.y*110.),2.)),tie);c*=1.-.45*smoothstep(.10,.03,abs(vO.y+1.19))*(1.-tie);
    c*=1.-.35*smoothstep(.55,.0,ho)*step(.3,vO.z);c=mix(c,vec3(.10,.018,.014),smoothstep(.40,.02,ho+.3*(b1.r-.5))*step(.3,vO.z)*.85);
    // Coarse thread standing out of the weave, a crooked seam sewn by hand, and the eye he sewed shut.
    float s1=sin(vO.y*92.+3.*b1.r)*sin(an*31.+6.*b2.r),s2=sin(an*84.+3.*b1.g)*sin(vO.y*23.+6.*b2.g);c*=1.+.22*smoothstep(.45,.95,s1)+.20*smoothstep(.45,.95,s2)-.20*smoothstep(-.4,-.95,s1)-.16*smoothstep(-.4,-.95,s2);
    if(vO.z>.05){float px=-.105+.035*sin(vO.y*5.+1.)+.012*sin(vO.y*17.),d=vO.x-px,ad=abs(d),on=smoothstep(-1.12,-1.04,vO.y),k=floor(vO.y/.105),q=vO.y/.105-k-.5+d*(3.4+1.6*sin(k*7.3))+.16*sin(k*3.1),L=.052+.014*sin(k*5.7);
      c*=1.-on*(.62*smoothstep(.022,.002,ad)+.30*smoothstep(.10,.02,ad));hgt-=.0016*on*smoothstep(.03,.0,ad);
      float th=on*smoothstep(.20,.10,abs(q))*smoothstep(L+.006,L-.004,ad);vec2 x=vec2(vO.x+.300,vO.y+.02);float X=min(abs(x.x*.8+x.y+.01*sin(x.x*40.)),abs(x.x*.9-x.y))*.74,R=max(abs(x.x),abs(x.y));
      c*=1.-.55*smoothstep(.19,.02,length(x*vec2(.8,1.3)));float ex=smoothstep(.0145,.0085,X)*smoothstep(.118,.108,R);ex=max(ex,smoothstep(.0145,.0085,abs(x.x-.02))*smoothstep(.085,.075,abs(x.y+.01)));th=max(th,ex);
      c=mix(c,vec3(.022,.016,.013)*(1.+1.4*pow(.5+.5*sin((vO.x+vO.y)*330.),2.)),th);hgt+=.0022*th;}
    float w=smoothstep(.02,.45,vM);c=mix(c,vec3(.030,.010,.009),smoothstep(.12,.80,vM)*.96);oR=mix(.90,.42,w);
    float dr=fr*smoothstep(.20,.05,abs(vO.x-.05+.05*sin(vO.y*7.))+.16*(b1.r-.5))*smoothstep(-1.28,-.80,vO.y)*step(vO.y,-.60);float bl=max(dr,smoothstep(.735,.765,b2.g+.20*(b1.r-.5)+.09*uGore)*smoothstep(.22,.40,length(vec2(vO.x,vO.y+.28))));c=mix(c,vec3(.125,.012,.010)*(.6+.7*b1.r),bl*.92);oR=mix(oR,.46,bl);diffuseColor.rgb=c;}` })); m.castShadow = true; m.breath = uB;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > .2) p.setZ(i, p.getZ(i) - .24 * Math.exp(-((p.getX(i) / .30) ** 2) - ((p.getY(i) + .69) / .24) ** 2)); // the lips stay behind the cloth
  return m;
}
