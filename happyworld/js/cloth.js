// Cloth, wool, wood, glass: every surface in the programme. Scanned weaves are projected in the doll's rest pose, so they travel with it.
import * as T from 'three';
const L = new T.TextureLoader(), cache = {}, NC = T.NoColorSpace;
export const G = { boil: { value: 0 }, aniso: 8, shells: 14, strands: 1, all: [] };
export function tex(n, ext = 'webp') {
  return cache[n] ??= (() => { const t = L.load(`./tex/${n}.${ext}`, () => G.all.push(n), undefined, () => console.warn('tex', n)); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = NC; t.anisotropy = G.aniso; return t; })();
}
// s: tiles per unit. n: weave relief. r: roughness. len: fuzz length. st: loose strands per square unit. sh: how softly light wraps. uv: follow the pattern instead of projecting it.
const K = {
  felt: { t: 'felt', s: .80, n: 1.1, r: .96, len: .055, st: 560, sl: .125, sh: 1.0 }, tweed: { t: 'tweed', s: .46, n: 1.5, r: .92, len: .022, st: 110, sl: .08, sh: .6 },
  velvet: { t: 'velvet', s: .9, n: 1.0, r: .85, len: .030, st: 60, sl: .10, sh: 1.7 }, cord: { t: 'cord', s: 1.0, n: 1.6, r: .9, len: .016, st: 40, sl: .07, sh: .8 }, terry: { t: 'terry', s: 1.1, n: 1.6, r: .95, len: .045, st: 60, sl: .07, sh: .8 },
  denim: { t: 'denim', s: 1.2, n: 1.4, r: .9, len: .010, st: 45, sl: .07, sh: .4 }, gingham: { t: 'gingham', s: .85, n: 1.2, r: .9, len: .008, st: 30, sl: .07, sh: .4 }, jersey: { t: 'jersey', s: 1.3, n: 1.4, r: .92, len: .010, st: 40, sl: .07, sh: .5 },
  waffle: { t: 'waffle', s: 1.1, n: 1.6, r: .92, len: .008, st: 30, sl: .06, sh: .4 }, linen: { t: 'linen', s: 1.2, n: 1.5, r: .92, len: .008, st: 50, sl: .08, sh: .4 }, floral: { t: 'floral', s: .5, n: 1.2, r: .8, len: 0, st: 0, sh: .5 }, hessian: { t: 'hessian', s: .8, n: 1.8, r: .95, len: .012, st: 60, sl: .10, sh: .3 },
  knit: { t: 'knit', s: 1 / 8, n: 1.5, r: .95, len: .045, st: 230, sl: .16, sh: .7, uv: 1 }, curl: { t: 'curl', s: .8, n: 1.5, r: .95, len: .11, st: 520, sl: .24, sh: 1.0, lean: 2.4 },
  thread: { t: 0, n: 0, r: .78, sh: .5, ply: 1 }, wood: { t: 'wood', s: .55, n: .8, r: .62 }, paint: { t: 'brush', s: .5, n: .25, r: .30 }, plastic: { t: 0, r: .24 }, glass: { t: 0, r: .05 }, metal: { t: 0, r: .34, m: 1 }, brass: { t: 0, r: .30, m: 1 }, thimble: { t: 0, r: .36, m: 1, dim: 1 },
  // people: painted heads and the cloths that pass for skin. face: take the painted face from the front.
  mache: { t: 'brush', s: .55, n: .35, r: .46, face: 1, cc: .55, cr: .24 }, carved: { t: 'wood', s: .75, n: .55, r: .52, face: 1, cc: .35, cr: .34, mute: .55 }, gloss: { t: 0, r: .34, cc: .8, cr: .16 }, leather: { t: 'clay', s: .9, n: .8, r: .40, cc: .3, cr: .3 },
  hair: { t: 0, r: .55, sh: .7 }, skinJ: { t: 'jersey', s: 1.7, n: 1.3, r: .92, len: .010, st: 26, sl: .05, sh: .55, face: 1, mute: .35 }, skinL: { t: 'linen', s: 1.6, n: 1.4, r: .92, len: .008, st: 26, sl: .05, sh: .4, face: 1, mute: .4 }, skinG: { t: 'gingham', s: 1.1, n: 1.2, r: .9, len: .008, st: 20, sl: .05, sh: .4, face: 1 },
  skinK: { t: 'knit', s: 1 / 8, n: 1.25, r: .95, len: .012, st: 60, sl: .07, sh: .6, uv: 1, face: 1, mute: .3 }, skinV: { t: 'velvet', s: 1.1, n: 1.1, r: .85, len: .016, st: 24, sl: .06, sh: 1.0, face: 1, mute: .4 }, felt2: { t: 'felt', s: 1.4, n: 1.1, r: .95, len: .020, st: 200, sl: .06, sh: .8 },
  // television puppets
  fleece: { t: 'felt', s: 2.3, n: 1.35, r: .95, len: .024, st: 46, sl: .045, sh: .85, mute: .25 }, eyewhite: { t: 0, r: .34, cc: .35, cr: .25 }, pupil: { t: 0, r: .22, cc: .5, cr: .12 }, tooth: { t: 0, r: .30, cc: .5, cr: .15 }, realskin: { t: 'clay', s: 2.2, n: .35, r: .50, sh: .5, mute: .8 }, plaid: { t: 'gingham', s: .8, n: 1.2, r: .9, len: .008, st: 30, sl: .06, sh: .4 },
  wig: { t: 0, r: .5, sh: .3, wig: 1 },
  graph: { t: 0, img: 'graph', r: .9, us: 3.2 }, tape: { t: 0, img: 'tape', r: .42, us: 1, vs: -.62 }, tag: { t: 0, r: .8 }, clay: { t: 'clay', s: .5, n: .9, r: .42 }, card: { t: 'brush', s: .22, n: .5, r: .82 },
};
export const kinds = K;
const VH = `attribute vec4 col;attribute vec4 aux;varying vec3 vR,vRN;varying vec4 vC,vX;varying float vH;varying mat3 vM;uniform float len,boil;varying vec2 vT;attribute vec2 uvs;
#ifdef STRAND
attribute vec4 tan4;varying float vS;
#endif
#ifdef WIG
varying vec3 vTg;
#endif
`;
const FH = `varying vec3 vR,vRN;varying vec4 vC,vX;varying float vH;varying mat3 vM;varying vec2 vT;uniform sampler2D tC,tN,tF,tI;uniform float tS,nK,sheen,boil,lean,wet;uniform vec3 tint;
#ifdef FACE
uniform sampler2D tP;uniform vec3 fC,fB;uniform float fS;
#endif
float cav=1.,fT=0.;vec3 pN=vec3(0.);
#ifdef STRAND
varying float vS;
#endif
#ifdef WIG
varying vec3 vTg;
#endif
vec3 dec(vec3 c){return pow(c,vec3(2.2))*2.;}`;
const MAPF = `{
#ifdef SHELL
 {vec3 a=abs(vRN);vec2 q=a.x>a.y&&a.x>a.z?vR.zy:(a.y>a.z?vR.xz:vR.xy);vec2 fl=(texture2D(tF,q*.23+boil*.013).ba-.5)*2.;vec4 F=texture2D(tF,q*.92+fl*vH*(.35+.65*vH)*.075*lean,-.8);float h=F.r+.06*sin(F.g*40.+boil*5.);float e=h-vH*.97-.02,fw=max(fwidth(e),.02);diffuseColor.a=clamp(e/fw+.5,0.,1.);if(diffuseColor.a<.04)discard;fT=mix(.66,1.10,vH)*mix(.92,1.08,F.g);}
#endif
 vec3 c=vec3(1.);
#ifdef WEAVE
 #ifdef BYUV
 vec2 u=vT*tS;c=dec(texture2D(tC,u).rgb);vec3 n=texture2D(tN,u).rgb;cav=n.b;n.xy=(n.xy*2.-1.)*nK;
 vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(u),s1=dFdy(u);float dt=s0.x*s1.y-s1.x*s0.y;vec3 T0=normalize((q0*s1.y-q1*s0.y)*sign(dt)+1e-9),B0=normalize((q1*s0.x-q0*s1.x)*sign(dt)+1e-9);pN=T0*n.x+B0*n.y;
 #else
 vec3 w=pow(abs(vRN),vec3(7.));w/=w.x+w.y+w.z;vec2 ux=vR.zy*tS+.37,uy=vR.xz*tS+.11,uz=vR.xy*tS;
 c=dec(texture2D(tC,ux).rgb)*w.x+dec(texture2D(tC,uy).rgb)*w.y+dec(texture2D(tC,uz).rgb)*w.z;vec3 nx=texture2D(tN,ux).rgb,ny=texture2D(tN,uy).rgb,nz=texture2D(tN,uz).rgb;cav=nx.b*w.x+ny.b*w.y+nz.b*w.z;
 pN=vM*(vec3(0.,nx.y*2.-1.,nx.x*2.-1.)*w.x+vec3(ny.x*2.-1.,0.,ny.y*2.-1.)*w.y+vec3(nz.xy*2.-1.,0.)*w.z)*nK;
 #endif
#endif
#ifdef MUTE
 c=mix(vec3(dot(c,vec3(.33))),vec3(1.),MUTE)*mix(c,vec3(1.),MUTE*.6);
#endif
#ifdef FACE
 {vec2 f=(vR.xy-fC.xy)/fS+.5;float w=smoothstep(-.05,.30,vRN.z)*step(fC.z-fS*.35,vR.z)*step(abs(f.x-.5),.5)*step(abs(f.y-.5),.5);c*=mix(fB,pow(texture2D(tP,f).rgb,vec3(2.2)),w);}
#endif
#ifdef PLY
 {float p=vT.y*9.+vT.x*2.;float s=sin(p*6.283);cav=.55+.45*s;c*=.80+.26*s;}
#endif
#ifdef IMG
 c=pow(texture2D(tI,vT).rgb,vec3(2.2));
#endif
#ifdef DIMPLE
 {vec2 q=vec2(vT.x*22.+.5*floor(vT.y*16.),vT.y*16.);vec2 f=fract(q)-.5;float d=length(f);if(vT.y>.22){pN=-vM*vec3(f,0.)*smoothstep(.42,.1,d)*1.6;cav=.6+.4*smoothstep(.1,.45,d);}}
#endif
 diffuseColor.rgb*=c*vC.rgb*vC.rgb*1.6*tint;
#ifdef SHELL
 diffuseColor.rgb*=fT;
#endif
#ifdef STRAND
 #ifdef WIG
 diffuseColor.rgb*=mix(.30,1.12,smoothstep(0.,.55,vS));
#else
 diffuseColor.rgb*=mix(.75,1.12,vS);
#endif
#endif
}`;
const LITW = `
void RE_Direct_Wig(const in IncidentLight dl,const in vec3 P,const in vec3 N,const in vec3 Vw,const in vec3 cN,const in PhysicalMaterial m,inout ReflectedLight r){
 vec3 T0=normalize(vTg),H=normalize(dl.direction+Vw);float a=dot(T0,dl.direction),s=sqrt(max(0.,1.-a*a)),nl=saturate(dot(N,dl.direction)*.6+.4),h1=dot(normalize(T0+N*.10),H),h2=dot(normalize(T0-N*.12),H),e=smoothstep(-.2,.35,dot(N,dl.direction));
 float bk=pow(saturate(.5-.5*dot(Vw,dl.direction)),2.);
 r.directDiffuse+=dl.color*BRDF_Lambert(m.diffuseColor)*(s*nl*.9+bk*.7);
 r.directSpecular+=dl.color*e*(vec3(.05)*pow(sqrt(max(0.,1.-h1*h1)),90.)+m.diffuseColor*.40*pow(sqrt(max(0.,1.-h2*h2)),18.));}
#undef RE_Direct
#define RE_Direct RE_Direct_Wig
`;
const LIT = `
void RE_Direct_Cloth(const in IncidentLight dl,const in vec3 P,const in vec3 N,const in vec3 Vw,const in vec3 cN,const in PhysicalMaterial m,inout ReflectedLight r){
 float nl=dot(N,dl.direction),nv=saturate(dot(N,Vw)),w=.30;float d=pow(saturate((nl+w)/(1.+w)),1.25),rim=pow(1.-nv,2.6),bk=pow(saturate(.5-.5*dot(Vw,dl.direction)),2.5);
 #ifdef STRAND
 d=.18+.62*d+.75*bk;
 #endif
 r.directDiffuse+=dl.color*BRDF_Lambert(m.diffuseColor)*(d+sheen*rim*(.55*d+.8*bk));
 r.directSpecular+=dl.color*saturate(nl)*BRDF_GGX(dl.direction,Vw,N,m)*.5;}
#undef RE_Direct
#define RE_Direct RE_Direct_Cloth
`;
export function make(kind, mode = '', o = {}) {
  const k = K[kind], cloth = 'sh' in k, m = new T[k.cc ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ roughness: o.r ?? k.r, metalness: k.m ?? 0, envMapIntensity: o.env ?? 1, ...(k.cc ? { clearcoat: k.cc, clearcoatRoughness: k.cr } : {}) }), D = m.defines = {};
  if (k.t) D.WEAVE = 1; if (k.uv) D.BYUV = 1; if (k.ply) D.PLY = 1; if (k.dim) D.DIMPLE = 1; if (k.wig) D.WIG = 1; if (k.img || o.img) D.IMG = 1; if (mode) D[mode] = 1; if (cloth) D.CLOTH = 1; if (o.lm) D.BAKED = 1; if (k.mute) D.MUTE = k.mute.toFixed(3); const F = k.face && o.face; if (F) D.FACE = 1;
  const u = m.userData.u = { len: { value: k.len ?? 0 }, tS: { value: o.s ?? k.s ?? 1 }, nK: { value: o.n ?? k.n ?? 0 }, sheen: { value: k.sh ?? 0 }, lean: { value: k.lean ?? 1 }, wet: { value: 0 }, tint: { value: new T.Color(1, 1, 1) }, boil: { value: 0 }, tC: { value: k.t ? tex(k.t + '_c') : null }, tN: { value: k.t ? tex(k.t + '_n') : null }, tF: { value: tex('fuzz', 'png') }, tI: { value: o.img ?? (k.img ? tex(k.img) : null) }, uvk: { value: new T.Vector2(k.us ?? 1, k.vs ?? 1) } };
  if (F) Object.assign(u, { tP: { value: F.tex }, fC: { value: new T.Vector3(...F.c) }, fB: { value: new T.Vector3(...F.base) }, fS: { value: F.s } });
  if (mode === 'STRAND') m.side = T.DoubleSide; if (mode === 'SHELL') m.alphaToCoverage = true;
  if (kind === 'dome') { m.transparent = true; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uvk;' + VH)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
 vR=position;vRN=normal;vC=col;vX=aux;vH=0.;vT=uvs*uvk;vM=normalMatrix;
#ifdef SHELL
 vH=(float(gl_InstanceID)+1.)/float(NSH);
#endif
#ifdef STRAND
 vec3 tg=tan4.xyz;vS=uvs.y;
#endif`)
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
#ifdef USE_SKINNING
 vM=normalMatrix*mat3(skinMatrix);
#ifdef STRAND
 tg=mat3(skinMatrix)*tg;
#endif
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef SHELL
 transformed+=normal*len*aux.y*vH;
#endif
#ifdef STRAND
 {float q=fract(sin(uvs.x*91.7+boil*3.1)*4375.5);transformed+=tan4.xyz*0.+vec3(q-.5,fract(q*17.)-.5,fract(q*31.)-.5)*.018*uvs.y;}
#endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
#ifdef STRAND
 {vec3 sd=normalize(cross(normalize(mat3(modelViewMatrix)*tg),normalize(mvPosition.xyz)));float mw=-mvPosition.z*.00020;mvPosition.xyz+=sd*sign(tan4.w)*max(abs(tan4.w),mw);
#ifdef WIG
 vTg=normalize(mat3(modelViewMatrix)*tg);
#endif
 gl_Position=projectionMatrix*mvPosition;}
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FH).replace('#include <map_fragment>', MAPF)
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+pN);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+(.5-cav)*.12-vX.z*.0,.04,1.);')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + (k.wig ? LITW : cloth ? LIT : ''))
      .replace('#include <aomap_fragment>', `{float ao=vX.x*mix(1.,smoothstep(-.25,.75,cav),.45);vec3 b=pow(vec3(ao),1.-.45*clamp(material.diffuseColor,0.,1.));reflectedLight.indirectDiffuse*=b;reflectedLight.indirectSpecular*=ao;reflectedLight.directDiffuse*=mix(vec3(1.),b,.5);reflectedLight.directSpecular*=ao;
#ifdef CLOTH
 float nv=saturate(dot(geometryNormal,geometryViewDir));reflectedLight.indirectDiffuse*=1.+sheen*.55*pow(1.-nv,2.6);reflectedLight.indirectSpecular*=.35;
#endif
}`);
    if (mode === 'SHELL') s.vertexShader = s.vertexShader.replaceAll('NSH', String(G.shells));
  };
  m.customProgramCacheKey = () => kind + mode + (o.img ? 'i' : '') + (F ? 'f' : '') + G.shells;
  return m;
}
export const strandy = k => K[k].st ?? 0;
export const fuzzy = k => (K[k].len ?? 0) > .012;
// Loose fibres: a few hundred curved hairs per hand-span, rooted in the surface.
export function strands(g, kind, amount) {
  const k = K[kind], P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, X = g.attributes.aux, n = I.length / 3, A = new Float32Array(n); let sum = 0, sd = 1; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const a = I[i * 3] * 3, b = I[i * 3 + 1] * 3, c = I[i * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const f = X.getY(I[i * 3]); A[i] = sum += .5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * f * f; }
  const M = Math.min(16000, Math.round(sum * k.st * amount)); if (M < 4) return null; const S = 4, V = S * 2 + 1, o = { p: new Float32Array(M * V * 3), n: new Float32Array(M * V * 3), t: new Float32Array(M * V * 4), u: new Float32Array(M * V * 2), c: new Uint8Array(M * V * 4), x: new Uint8Array(M * V * 4), j: new Uint8Array(M * V * 4), w: new Uint8Array(M * V * 4), i: new Uint32Array(M * (S * 6 - 3)) }, C = g.attributes.col.array, J = g.attributes.skinIndex?.array, W = g.attributes.skinWeight?.array;
  for (let s = 0, q = 0; s < M; s++) {
    let r = R() * sum, lo = 0, hi = n - 1; while (lo < hi) { const m = lo + hi >> 1; A[m] < r ? lo = m + 1 : hi = m; } const v = [I[lo * 3], I[lo * 3 + 1], I[lo * 3 + 2]]; let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const c = 1 - a - b, G3 = (A, k) => A[v[0] * 3 + k] * c + A[v[1] * 3 + k] * a + A[v[2] * 3 + k] * b, p = [G3(P, 0), G3(P, 1), G3(P, 2)], nn = [G3(N, 0), G3(N, 1), G3(N, 2)];
    const L = k.sl * (.35 + 1.1 * R() ** 2.2), d = [nn[0] * .55 + (R() - .5) * 1.5, nn[1] * .55 + (R() - .5) * 1.5 - .1, nn[2] * .55 + (R() - .5) * 1.5]; let l = Math.hypot(...d); d.forEach((_, i) => d[i] /= l); const cu = [(R() - .5) * 7, (R() - .5) * 7, (R() - .5) * 7], wd = .0011 + .0014 * R(), id = R();
    for (let e = 0; e <= S; e++) {
      const t = e / S, tip = e === S; for (let z = 0; z < (tip ? 1 : 2); z++) { const y = s * V + e * 2 + z; for (let i = 0; i < 3; i++) { o.p[y * 3 + i] = p[i]; o.n[y * 3 + i] = nn[i]; o.t[y * 4 + i] = d[i]; } o.t[y * 4 + 3] = (z ? 1 : -1) * wd * (1 - .55 * t) * (tip ? .2 : 1); o.u[y * 2] = id; o.u[y * 2 + 1] = t; for (let i = 0; i < 4; i++) { o.c[y * 4 + i] = C[v[0] * 4 + i]; o.x[y * 4 + i] = X.array[v[0] * 4 + i]; if (J) { o.j[y * 4 + i] = J[v[0] * 4 + i]; o.w[y * 4 + i] = W[v[0] * 4 + i]; } } }
      const dn = nn[0] * d[0] + nn[1] * d[1] + nn[2] * d[2]; for (let i = 0; i < 3; i++) { p[i] += d[i] * L / S; d[i] += cu[i] * .5 / S + nn[i] * (dn < .1 ? .5 : 0); } l = Math.hypot(...d); d.forEach((_, i) => d[i] /= l);
    }
    const y = s * V; for (let e = 0; e < S; e++) { const a = y + e * 2; if (e < S - 1) { o.i.set([a, a + 1, a + 2, a + 2, a + 1, a + 3], q); q += 6; } else { o.i.set([a, a + 1, a + 2], q); q += 3; } }
  }
  const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(o.p, 3)); h.setAttribute('normal', new T.BufferAttribute(o.n, 3)); h.setAttribute('tan4', new T.BufferAttribute(o.t, 4)); h.setAttribute('uvs', new T.BufferAttribute(o.u, 2)); h.setAttribute('col', new T.BufferAttribute(o.c, 4, true)); h.setAttribute('aux', new T.BufferAttribute(o.x, 4, true)); if (J) { h.setAttribute('skinIndex', new T.BufferAttribute(o.j, 4)); h.setAttribute('skinWeight', new T.BufferAttribute(o.w, 4, true)); } h.setIndex(new T.BufferAttribute(o.i, 1)); return h;
}

// A wig: guides from the maker, grown into strands here. dens thins it for small machines.
export function wig(h, dens = 1) {
  const S = h.k - 1, per = Math.max(2, Math.round(h.per * dens)), M = h.n * per, V = S * 2 + 1, N = M * V, o = { p: new Float32Array(N * 3), n: new Float32Array(N * 3), t: new Float32Array(N * 4), u: new Float32Array(N * 2), c: new Uint8Array(N * 4).fill(255), x: new Uint8Array(N * 4).fill(255), j: new Uint8Array(N * 4), w: new Uint8Array(N * 4), i: new Uint32Array(M * (S * 6 - 3)) }; let sd = 7, q = 0; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, B = [0, 0, 0], W = h.w / Math.sqrt(dens);
  h.g.reduce((b, x, i) => (b[i % 3] += x, b), B); for (let i = 0; i < 3; i++) B[i] /= h.n * h.k;
  for (let g = 0, s = 0; g < h.n; g++) {
    const P = h.g.subarray(g * h.k * 3, (g + 1) * h.k * 3), ax = [P[S * 3] - P[0], P[S * 3 + 1] - P[1], P[S * 3 + 2] - P[2]];
    for (let z = 0; z < per; z++, s++) {
      const r = Math.sqrt(R()) * h.s, a = R() * 6.283, of = [Math.cos(a) * r, (R() - .5) * 1.2 * r, Math.sin(a) * r], ph = [R() * 6, R() * 6, R() * 6], fr = h.f * (.4 + 1.4 * R() * R()), fq = 3 + 5 * R(), cut = .72 + .28 * R(), wd = W * (.7 + .6 * R()), sh = .72 + .5 * R(), id = R();
      for (let e = 0; e <= S; e++) {
        const t = e / S, tt = t * cut * S, i0 = Math.min(S - 1, tt | 0), f = tt - i0, k = 1 - (1 - h.tip) * t, tip = e === S, p = [0, 1, 2].map(i => P[i0 * 3 + i] * (1 - f) + P[i0 * 3 + 3 + i] * f + of[i] * k + fr * Math.sin(ph[i] + t * fq * (1 + i * .3)) * t), d = [0, 1, 2].map(i => P[i0 * 3 + 3 + i] - P[i0 * 3 + i]), l = Math.hypot(...d) || 1, nn = [p[0] - B[0], p[1] - B[1], p[2] - B[2] + .001], nl = Math.hypot(...nn);
        for (let y2 = 0; y2 < (tip ? 1 : 2); y2++) { const y = s * V + e * 2 + y2; for (let i = 0; i < 3; i++) { o.p[y * 3 + i] = p[i]; o.n[y * 3 + i] = nn[i] / nl; o.t[y * 4 + i] = d[i] / l; o.c[y * 4 + i] = Math.min(255, h.c[g * 3 + i] * Math.sqrt(sh)); } o.t[y * 4 + 3] = (y2 ? 1 : -1) * wd * (tip ? .15 : 1 - .45 * t * t); o.u[y * 2] = id; o.u[y * 2 + 1] = t; o.j[y * 4] = h.bone; o.w[y * 4] = 255; }
      }
      const y = s * V; for (let e = 0; e < S; e++) { const b = y + e * 2; if (e < S - 1) { o.i.set([b, b + 1, b + 2, b + 2, b + 1, b + 3], q); q += 6; } else { o.i.set([b, b + 1, b + 2], q); q += 3; } }
    }
  }
  const G3 = new T.BufferGeometry(), A = (n, a, k, z) => G3.setAttribute(n, new T.BufferAttribute(a, k, z)); A('position', o.p, 3); A('normal', o.n, 3); A('tan4', o.t, 4); A('uvs', o.u, 2); A('col', o.c, 4, true); A('aux', o.x, 4, true); A('skinIndex', o.j, 4); A('skinWeight', o.w, 4, true); G3.setIndex(new T.BufferAttribute(o.i, 1)); return G3;
}
