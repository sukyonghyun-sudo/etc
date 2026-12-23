// Painting tools: canvas textures, the living-paint material, and the brush-stroke post process.
import * as T from 'three';
export const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711);
export const rr = (a, b) => a + (b - a) * R();
export const pick = a => a[Math.floor(R() * a.length)];

export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h); return c;
}
export function tex(c, rx = 1, ry = 1) {
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
// One loaded brush stroke made of separate bristles.
export function stroke(g, x, y, a, len, w, col, alpha = .8) {
  const n = Math.max(3, w / 1.6 | 0), dx = Math.cos(a), dy = Math.sin(a), bend = rr(-.25, .25) * len;
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const o = (i / (n - 1) - .5) * w, s = rr(-.12, .08) * len, e = len * rr(.72, 1.1);
    g.globalAlpha = alpha * rr(.3, 1); g.lineWidth = rr(.6, 2.4);
    g.beginPath(); g.moveTo(x - dy * o + dx * s, y + dx * o + dy * s);
    g.quadraticCurveTo(x - dy * (o + bend) + dx * len * .5, y + dx * (o + bend) + dy * len * .5, x - dy * o + dx * e, y + dx * o + dy * e);
    g.stroke();
  }
  g.globalAlpha = 1;
}
export function scrub(g, x, y, w, h, cols, n, len, wid, ang = 0, spread = .3) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = cols[0]; g.fillRect(x, y, w, h);
  for (let i = 0; i < n; i++) stroke(g, x + rr(-.1, 1) * w, y + rr(0, 1) * h, ang + rr(-spread, spread), len * rr(.5, 1.4), wid * rr(.5, 1.4), pick(cols));
  g.restore();
}
export function splat(g, w, h, n, cols = ['#b8ac96', '#0a0608', '#5a0a0e', '#8a7a5c']) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = pick(cols); g.globalAlpha = rr(.6, 1); const x = R() * w, y = R() * h, r = Math.pow(R(), 4) * 4.5 + .5;
    g.beginPath(); g.ellipse(x, y, r, r * rr(.6, 1.6), R() * 3, 0, 7); g.fill();
    if (R() < .12) { g.strokeStyle = g.fillStyle; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-26, 26), y + rr(-20, 20)); g.stroke(); }
  }
  g.globalAlpha = 1;
}

// Tileable data texture: r = bristle streaks, g = soft blotches (peeling order), b = flecks.
function brushTexture() {
  const S = 512, c = canvas(S, S, g => {
    g.fillStyle = 'rgb(128,128,0)'; g.fillRect(0, 0, S, S);
    const wrap = f => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) { g.save(); g.translate(x, y); f(); g.restore(); } };
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 520; i++) {
      const x = R() * S, y = R() * S, a = rr(-.35, .35) + (R() < .2 ? 1.4 : 0), L = rr(40, 130), w = rr(7, 22), v = rr(30, 235) | 0;
      const lines = Array.from({ length: w / 1.5 | 0 }, () => [rr(-w / 2, w / 2), rr(0, .2) * L, rr(.7, 1.1) * L, rr(.25, .9), rr(.7, 2.2), rr(-22, 22)]);
      wrap(() => { g.translate(x, y); g.rotate(a); for (const l of lines) { g.globalAlpha = l[3]; g.lineWidth = l[4]; const q = Math.max(0, Math.min(255, v + l[5])) | 0; g.strokeStyle = `rgb(${q},${q},0)`; g.beginPath(); g.moveTo(l[1], l[0]); g.lineTo(l[2], l[0]); g.stroke(); } });
    }
    g.globalAlpha = 1;
  });
  const g = c.getContext('2d'), d = g.getImageData(0, 0, S, S), P = Math.PI * 2 / S, w = [];
  for (let i = 0; i < 26; i++) { const k = 1 + (i / 3 | 0); w.push([Math.round(rr(-k, k)), Math.round(rr(-k, k)) || 1, R() * 7, 1 / (1 + k * .55)]); }
  const V = new Float32Array(S * S); let lo = 9, hi = -9;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const q of w) v += Math.sin((x * q[0] + y * q[1]) * P + q[2]) * q[3]; V[y * S + x] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < S * S; i++) { const n = (V[i] - lo) / (hi - lo); d.data[i * 4 + 1] = Math.min(255, Math.max(0, n * 215 + (d.data[i * 4] - 128) * .28 + 20)); d.data[i * 4 + 2] = 0; d.data[i * 4 + 3] = 255; }
  for (let i = 0; i < 230; i++) { const x = R() * S, y = R() * S, r = Math.pow(R(), 5) * 5 + .7; for (let a = -r | 0; a <= r; a++) for (let b = -r | 0; b <= r; b++) if (a * a + b * b <= r * r) d.data[(((y + a + S | 0) % S) * S + ((x + b + S | 0) % S)) * 4 + 2] = 255; }
  g.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
export const U = { uBr: { value: brushTexture() }, uBlood: { value: 0 }, uT: { value: 0 }, uStl: { value: 0 }, uFlat: { value: 0 }, uBoil: { value: 1 } };

// Photoscanned stone and wood (Poly Haven, CC0): colour, and a second image holding normal x, normal y, roughness.
// The published copy names every file by its content (window.asset, written by the upload script), so that a phone never mixes an old file with a new one.
if (globalThis.asset) T.DefaultLoadingManager.setURLModifier(globalThis.asset);
export const SURF = {}; export async function loadSurf(L, aniso = 8) { await Promise.all(['wall', 'floor', 'stone', 'wood'].map(async k => { const [a, b] = await Promise.all([L.loadAsync(`./models/${k}.jpg`), L.loadAsync(`./models/${k}_n.jpg`)]); for (const t of [a, b]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; } a.colorSpace = T.SRGBColorSpace; SURF[k] = [a, b]; })); }

// The moving painting: every surface covered in visible strokes and specks of white that are laid afresh six times a second, a little beside where they were.
const STROKES = (pal, own) => `if(uStl>3.5){float fr=floor(uT*6.)*uBoil;vec3 j=fract(sin(vec3(fr*12.9898,fr*78.233,fr*37.719))*43758.5453)-.5,pp=vO*uPk;vec4 q1=tri(pp*1.15+.5+j.yzx*.030,vON),q2=tri(pp*.80+.2+j.zxy*.012,vON);
        ${own ? '' : `vec4 q0=tri(pp*.36+j*.022,vON);float st=q0.r*.60+q1.r*.40,L=dot(diffuseColor.rgb,vec3(.3,.5,.2));vec3 c;
        ${pal ? 'c=mix(uP1,uP0,smoothstep(.24,.66,st*.85+L*.45));c=mix(c,uP2,smoothstep(.60,.70,q0.g)*smoothstep(.45,.62,q1.r)*.85);c*=.40+.85*smoothstep(.01,.16,L);' : 'c=max(vec3(0.),mix(vec3(L),diffuseColor.rgb,1.7))*(.30+2.5*st*st+.7*st)*1.45+vec3(.004);c*=.62/max(.62,max(c.r,max(c.g,c.b)));'}
        diffuseColor.rgb=c;oR=mix(oR,.40+.35*q1.r,.75);oM=(oM<0.?metalness:oM)*.22;hgt+=.0022*(st-.5)/max(uPk,.3);pOff*=.5;`}
        float sp=smoothstep(.45,.8,q2.b)*step(.42,q1.g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.76),sp*.9);emi+=diffuseColor.rgb*uFlat*(1.-.6*smoothstep(.25,.6,dot(diffuseColor.rgb,vec3(.33))));}`;

// Physically lit material. Hooks: `body` edits diffuseColor and may set oR (roughness), oM (metalness), hgt (bump height), hG (how a height read from a picture changes from one pixel to the next) and emi (emission).
// `pbr` names a photoscanned surface projected along the object's own axes: `ps` tiles per unit, `pn` normal strength, `turn` rotates it on floors.
// `soft` blends the pattern where cloth turns from front to side, instead of cutting it.
// `cap` holds back how bright a lamp's glint may get: running liquid would sparkle otherwise.
// `lit` replaces how one lamp lights the surface: skin and hair do not take light the way stone does.
// `pal`: what the moving-painting style (uStl 4) paints a surface with [colour, its shadow, a second colour in dabs]; without it the surface keeps its own colour, only louder. `pk`: strokes per metre there; `own`: it only adds flecks, the surface paints itself.
// Older options: `s` scale of the wear pattern, `streak` its strength, `col2` a second colour in blotches, `fleck` dust.
export function paintMat(o = {}) {
  const { s = .5, col2 = null, fleck = .3, streak = .85, head = '', body = '', vhead = '', vert = '', uni = {}, rough = .72, metal = 0, pbr = null, ps = .5, pn = 1, pg = 2.4, turn = 0, relief = .5, sheen = 0, flesh = 0, soft = 0, lit = '', cap = 0, pal = null, pk = pbr ? 1 : 3.2, own = 0, ...rest } = o;
  const m = new T.MeshStandardMaterial({ roughness: rough, metalness: metal, ...rest }), c2 = new T.Color(col2 ?? rest.color ?? '#ffffff');
  const P = pbr ? SURF[pbr] : null, key = [pbr ? 1 : 0, !!col2, sheen > 0, flesh > 0, soft, metal > .6, cap, !!pal, own, !!rest.transparent].join();
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, uni, { uS: { value: s }, uC2: { value: c2 }, uK: { value: new T.Vector4(fleck, streak, relief, sheen) }, uPk: { value: pk } }, pal ? { uP0: { value: new T.Color(pal[0]) }, uP1: { value: new T.Color(pal[1]) }, uP2: { value: new T.Color(pal[2]) } } : {}); if (P) Object.assign(sh.uniforms, { uPA: { value: P[0] }, uPN: { value: P[1] }, uPS: { value: new T.Vector4(ps, pn, pg, turn) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vON,vW;uniform float uT;${vhead}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vO=position; vON=normal; vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq; vO+=instanceMatrix[3].xyz;
      #endif
      vW=(modelMatrix*wq).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO,vON,vW; uniform sampler2D uBr; uniform float uBlood,uT,uS,uStl,uFlat,uBoil,uPk; ${pal ? 'uniform vec3 uP0,uP1,uP2;' : ''} uniform vec3 uC2; uniform vec4 uK; ${pbr ? 'uniform sampler2D uPA,uPN; uniform vec4 uPS; uniform mat3 normalMatrix;' : ''}
      vec4 tri(vec3 p,vec3 n){vec3 a=abs(n),dx=dFdx(p),dy=dFdy(p);${soft == 2 ? 'a=a*a*a;a/=a.x+a.y+a.z;return textureGrad(uBr,p.xy,dx.xy,dy.xy)*a.z+textureGrad(uBr,p.zy+.23,dx.zy,dy.zy)*a.x+textureGrad(uBr,p.xz+.57,dx.xz,dy.xz)*a.y;' : soft ? 'float k=smoothstep(.32,.68,a.x/(a.x+a.z+1e-4));return mix(textureGrad(uBr,p.xy,dx.xy,dy.xy),textureGrad(uBr,p.zy+.23,dx.zy,dy.zy),k);' : ''}return a.y>a.x&&a.y>a.z?textureGrad(uBr,p.xz,dx.xz,dy.xz):a.x>a.z?textureGrad(uBr,p.zy,dx.zy,dy.zy):textureGrad(uBr,p.xy,dx.xy,dy.xy);}
      ${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 b1=tri(vO*uS,vON), b2=tri(vO*uS*.31+.37,vON); float oR=-1.,oM=-1.,hgt=0.; vec2 hG=vec2(0.); vec3 emi=vec3(0.),pOff=vec3(0.); float dust=1.;
      ${pbr ? `{vec3 w=pow(abs(vON),vec3(5.));w/=w.x+w.y+w.z;vec2 ux=vO.zy*uPS.x,uy=vO.xz*uPS.x,uz=vO.xy*uPS.x;float tc=cos(uPS.w),ts=sin(uPS.w);uy=mat2(tc,-ts,ts,tc)*uy;
        vec3 A=w.x*texture2D(uPA,ux).rgb+w.y*texture2D(uPA,uy).rgb+w.z*texture2D(uPA,uz).rgb,nx=texture2D(uPN,ux).rgb,ny=texture2D(uPN,uy).rgb,nz=texture2D(uPN,uz).rgb;
        diffuseColor.rgb*=A*uPS.z;vec2 a=(nx.rg*2.-1.)*w.x,b=mat2(tc,ts,-ts,tc)*((ny.rg*2.-1.)*w.y),c=(nz.rg*2.-1.)*w.z;pOff=uPS.y*(vec3(0.,a.y,a.x)+vec3(b.x,0.,b.y)+vec3(c.x,c.y,0.));oR=(nx.b*w.x+ny.b*w.y+nz.b*w.z)*roughness*1.15;}` : ''}
      ${body}
      ${col2 ? 'diffuseColor.rgb=mix(diffuseColor.rgb,uC2*(.4+diffuseColor.g+.4*diffuseColor.r),smoothstep(.45,.9,b2.g)*.75);' : ''}
      diffuseColor.rgb*=mix(1.,.62+.76*b1.r,uK.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.27,.23),b1.b*uK.x*step(.45,b2.r));
      {vec2 bq=(abs(vON.y)>.7?vW.xz*.16:vec2((vW.x+vW.z)*.30,vW.y*.055))+.41+(b1.rg-.5)*vec2(.012,.006),bz=vec2(textureSize(uBr,2)),bf;bq=bq*bz+.5;bf=fract(bq);bf=bf*bf*bf*(bf*(bf*6.-15.)+10.);vec4 bd=textureLod(uBr,(floor(bq)+bf-.5)/bz,2.);float bl=smoothstep(.0,.035,bd.g-(.99-.40*uBlood))*step(.01,uBlood);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.002,.003)*(.5+.8*b1.r),bl);if(oR<0.)oR=roughness*(.80+.36*b1.r);oR=mix(oR,.13,bl);pOff*=1.-.7*bl;}
      ${rest.transparent ? '' : STROKES(pal, own)}`)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + lit)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(oR,.05,1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(oM>=0.)metalnessFactor=oM;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${pbr ? 'normal=normalize(normal+normalMatrix*pOff*faceDirection);' : ''}
      {float h=uK.z*.0035*(b1.r-.5)/max(uS*.4,.2)+hgt;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*((dFdx(h)+hG.x)*r1+(dFdy(h)+hG.y)*r2);float q=length(gr)/max(abs(dt),1e-9);if(q>1.2)gr*=1.2/q;normal=normalize(abs(dt)*normal-gr*faceDirection);}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emi;')
      .replace('#include <opaque_fragment>', `${sheen > 0 ? '{float rm=1.-abs(dot(normalize(vViewPosition),normal));outgoingLight+=reflectedLight.directDiffuse*uK.w*pow(rm,2.)*2.2+diffuseColor.rgb*uK.w*pow(rm,4.)*.10;}' : ''}
      ${flesh > 0 ? '{vec3 q=reflectedLight.directDiffuse;float l=dot(q,vec3(.33));outgoingLight+=vec3(.55,.12,.05)*q*exp(-l*9.)*1.2;}' : ''}
      ${cap ? `outgoingLight-=max(reflectedLight.directSpecular-${cap.toFixed(2)},vec3(0.));` : pbr ? 'outgoingLight-=max(reflectedLight.directSpecular-.9,vec3(0.));' : metal > .6 ? 'outgoingLight-=.9*max(reflectedLight.directSpecular-.7,vec3(0.));' : ''}
      outgoingLight=min(outgoingLight,vec3(40.));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key + head + body + vert + lit;
  return m;
}
