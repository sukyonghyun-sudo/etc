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
// The hall's bending field: nothing at the floor, stronger toward the ceiling. JS and GLSL must match.
export const WARP = `uniform float uMad,uT;vec3 warp(vec3 p){float k=uMad*smoothstep(0.,9.5,p.y);return p+k*vec3(1.15*sin(p.z*.19+uT*.55)+.35*sin(p.y*.8+uT*.9),.55*sin(p.z*.31+p.x*.23+uT*.8),.7*sin(p.x*.27+uT*.47));}`;
export const warpJS = (x, y, z, out) => { const s = Math.min(1, Math.max(0, y / 9.5)), k = U.uMad.value * s * s * (3 - 2 * s), t = U.uT.value; return out.set(x + k * (1.15 * Math.sin(z * .19 + t * .55) + .35 * Math.sin(y * .8 + t * .9)), y + k * .55 * Math.sin(z * .31 + x * .23 + t * .8), z + k * .7 * Math.sin(x * .27 + t * .47)); };
export const U = { uMad: { value: 0 }, uBr: { value: brushTexture() }, uBoil: { value: new T.Vector2() }, uDecay: { value: 0 }, uBlood: { value: 0 }, uT: { value: 0 } };

// Lambert light plus object-space bristles, colour drift, flecks, ink edge, and paint that peels to bare canvas.
export function paintMat(o = {}) {
  const { s = .5, col2 = null, fleck = .8, streak = .85, head = '', body = '', vhead = '', vert = '', uni = {}, ink = .8, ...rest } = o;
  const m = new T.MeshLambertMaterial(rest);
  const c2 = new T.Color(col2 ?? rest.color ?? '#ffffff');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, uni, { uS: { value: s }, uC2: { value: c2 }, uK: { value: new T.Vector3(fleck, streak, ink) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vON,vW;${WARP}${vhead}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vO=position; vON=normal; vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq; vO+=instanceMatrix[3].xyz;
      #endif
      vW=(modelMatrix*wq).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(warp(vW),1.);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO,vON,vW; uniform sampler2D uBr; uniform vec2 uBoil; uniform float uDecay,uBlood,uT,uS; uniform vec3 uC2,uK;
      vec4 tri(vec3 p,vec3 n){n=abs(n);return n.y>n.x&&n.y>n.z?texture2D(uBr,p.xz):n.x>n.z?texture2D(uBr,p.zy):texture2D(uBr,p.xy);}
      ${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 b1=tri(vO*uS+uBoil.xyx,vON), b2=tri(vO*uS*.31+.37,vON);
      ${body}
      diffuseColor.rgb=mix(diffuseColor.rgb,uC2*(.4+diffuseColor.g+.4*diffuseColor.r),smoothstep(.5,.85,b2.g)*${col2 ? '.75' : '0.'});
      diffuseColor.rgb*=mix(1.,.28+1.5*b1.r,uK.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.38,.32),b1.b*uK.x*step(.45,b2.r));`)
      .replace('#include <opaque_fragment>', `
      float rim=1.-abs(dot(normalize(vViewPosition),normal));
      outgoingLight*=1.-uK.z*smoothstep(.72,.95,rim+.25*(b1.r-.5));
      vec4 bd=tri(vW*vec3(.23,.09,.23)+.41,vON);float bw=bd.g+.22*(b1.r-.5);float bl=smoothstep(.0,.03,bw-(.98-.42*uBlood))*step(.01,uBlood);
      outgoingLight=mix(outgoingLight,vec3(.30,.002,.008)*(.35+1.1*b1.r)*(.35+1.6*clamp(dot(outgoingLight,vec3(.4)),0.,.8)),bl);
      vec4 pe=tri(vW*vec3(.13,.05,.13),vON); float pk=pe.g+.18*(b1.r-.5);
      float bare=1.-smoothstep(-.02,.012,pk-uDecay*1.25+.12);
      float edge=smoothstep(.10,.0,abs(pk-uDecay*1.25+.10))*step(.01,uDecay);
      float hatch=step(.62,tri(vW*.9,vON).r)*.35;
      vec3 raw=vec3(.62,.57,.49)*(.75+.35*b1.r)*(1.-hatch)*(1.-.85*smoothstep(.62,.8,rim));
      raw*=.45+.75*clamp(dot(outgoingLight,vec3(.33))*2.5,0.,1.);
      outgoingLight=mix(outgoingLight*(1.-.7*edge),raw,bare);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => head + body + vert + !!col2;
  return m;
}

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMMON = `varying vec2 v;uniform sampler2D a,b;uniform vec2 px;uniform float fr,melt,gone,deca,t,dark,gore;
float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
vec3 tone(vec3 c){c=max(c,0.);float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(m),smoothstep(.5,3.,m)*.45);c+=dot(c,vec3(.2,.6,.2))*vec3(.05,.045,.04);c=1.-exp(-c*1.12);return pow(c,vec3(1./2.2));}`;

export class Painter {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.sc = new T.Scene().add(this.q); this.q.frustumCulled = false;
    this.u = { a: { value: null }, b: { value: null }, br: U.uBr, px: { value: new T.Vector2() }, fr: { value: 0 }, melt: { value: 0 }, gone: { value: 0 }, dark: { value: 0 }, gore: { value: 0 }, deca: U.uDecay, t: U.uT, sz: { value: 1 } };
    const M = f => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: COMMON + f, uniforms: this.u, depthTest: false, depthWrite: false });
    // Local stroke direction from a smoothed structure tensor.
    this.mO = M(`float L(vec2 o){return dot(tone(texture2D(a,v+o*px*2.5).rgb),vec3(.35,.5,.15));}
    void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.2:1.2,i%2==0?-1.2:1.2);
     float x=L(o+vec2(1,0))-L(o-vec2(1,0)),y=L(o+vec2(0,1))-L(o-vec2(0,1));s+=vec3(x*x-y*y,2.*x*y,x*x+y*y);}
     float an=.5*atan(s.y,s.x)+1.5708;float k=clamp(s.z*9.,0.,1.);gl_FragColor=vec4(cos(an*2.)*.5+.5,sin(an*2.)*.5+.5,k,1.);}`);
    // Two layers of real strokes; every stroke takes the colour under its own centre.
    this.mS = M(`uniform sampler2D br;uniform float sz;
    void lay(float s,float seed,float keep,vec2 P,vec3 ref,inout vec3 col,inout float H){
     vec2 g=P/s,id=floor(g);float best=-1.;vec3 bc=col;float bh=H;
     for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=id+vec2(x,y);float k=h1(c+seed),k2=h1(c.yx+seed*1.7);
      float pr=h1(c*1.3+seed+7.);if(pr<best)continue;
      vec2 ce=(c+.5+.5*(vec2(k,k2)-.5)+.13*vec2(sin(t*(.7+k)+k2*6.28),cos(t*(.8+k2)+k*6.28)))*s;vec2 uv=ce*px;vec4 o=texture2D(b,uv);
      float an=.5*atan(o.y*2.-1.,o.x*2.-1.);an=mix(.35+.9*(k-.5),an,step(.06,o.z))+.35*(k2-.5)+.10*sin(t*(.6+k2)+k*9.);
      vec2 d=(P-ce)/s;vec2 e=vec2(cos(an)*d.x+sin(an)*d.y,-sin(an)*d.x+cos(an)*d.y);
      e.y+=.18*e.x*e.x*(k-.5)*4.;
      float bri=texture2D(br,vec2(e.x*.10+k,e.y*.16+k2)).r;
      float m=1.-max(abs(e.x)/(.98-.35*bri),abs(e.y)/(.36+.1*k));if(m<.02)continue;
      vec3 q=tone(texture2D(a,uv).rgb);if(distance(q,ref)>keep)continue;
      best=pr;bc=q*(.9+.24*bri)+.035*(k-.5);bh=.25+.75*bri*smoothstep(0.,.35,m);}
     col=bc;H=bh;}
    void main(){vec2 P=v/px;vec3 ref=tone(texture2D(a,v).rgb),c=ref;float H=.4;
     lay(19.*sz,3.,.22,P,ref,c,H);lay(7.5*sz,11.,.20,P,ref,c,H);gl_FragColor=vec4(c,H);}`);
    this.mF = M(`uniform sampler2D br;uniform float sz;
    void main(){vec2 uv=v;vec4 n=texture2D(br,vec2(v.x*1.3,.1));vec4 n2=texture2D(br,vec2(v.x*3.7,v.y*.2+.4));
     float dr=(n.g*.75+n2.g*.35);uv.y+=(melt*dr*dr*1.3+deca*.018*n2.g*sin(t*.7+v.x*30.))*(1.-.2*v.y);uv.x+=melt*.03*sin(v.y*18.+n.g*9.);
     uv=min(uv,vec2(.999));
     vec4 s=texture2D(a,uv);vec2 q=px*1.1;
     float hx=texture2D(a,uv+vec2(q.x,0)).a-texture2D(a,uv-vec2(q.x,0)).a,hy=texture2D(a,uv+vec2(0,q.y)).a-texture2D(a,uv-vec2(0,q.y)).a;
     vec3 c=s.rgb;float rel=(-hx+hy);c*=1.+.17*rel;c+=.10*max(rel-.3,0.);
     vec4 g1=texture2D(br,uv*vec2(1.7,1.)*1.1+.02*vec2(sin(t*.21),cos(t*.17)));c*=.80+.42*g1.r;c=mix(c,c*vec3(.62,.70,.86),smoothstep(.55,.8,g1.g)*.5);
     float l=dot(c,vec3(.3,.55,.15));float red=smoothstep(.04,.30,c.r-max(c.g,c.b*1.05));c=mix(vec3(l)*vec3(1.,.985,.95),c,.76+.26*red);c=mix(c,vec3(c.r*.66,c.g*.45,c.b*.5),red*.85*smoothstep(.10,.55,c.r));c=mix(c,c*c*(3.-2.*c),.7);
     // Copperplate: shadows are cut in crossed lines that swell with the dark.
     {vec2 hp=v/px/sz;float e1=sin((hp.x+hp.y)*.92+g1.r*2.+g1.g*11.),e2=sin((hp.x*.8-hp.y)*1.02+g1.r*2.-g1.g*9.);float a1=smoothstep(.36,.06,l)*.9,a2=smoothstep(.16,.02,l)*.9;
      c*=1.-.50*smoothstep(1.-1.5*a1,1.35-1.5*a1,e1)*a1;c*=1.-.40*smoothstep(1.-1.4*a2,1.35-1.4*a2,e2)*a2;c+=vec3(.055,.05,.045)*smoothstep(.55,1.,-e1)*smoothstep(.02,.12,l)*(1.-smoothstep(.3,.6,l));}
     c=mix(c,vec3(.018,.020,.034),(1.-smoothstep(0.,.16,l))*.4);
     vec2 w=v/px/sz;float cv=sin(w.x*2.1)*sin(w.y*2.1);c*=1.+.03*cv;
     vec2 e=v-.5;c*=1.-.88*smoothstep(.22,.95,dot(e,e)*1.9);
     {float lm=dot(c,vec3(.3,.5,.2));vec3 nc=vec3(.10,.17,.34)*lm*1.15+vec3(.45,.0,.015)*smoothstep(.30,.75,c.r-max(c.g,c.b))*.55;c=mix(c,nc*(1.-.5*smoothstep(.1,.5,dot(e,e)*2.)),dark);}
     {float gg=texture2D(br,vec2(v.x*.8,v.y*.35+.12*gore)).g+.5*texture2D(br,v*vec2(2.3,.5)).g-.9*dot(e,e)*2.4;float gm=smoothstep(.02,-.03,gg-.62*gore+.05)*step(.01,gore);c=mix(c,vec3(.19,.0,.008)*(.45+.9*n2.r),gm*.94);}
     vec3 paper=vec3(.20,.18,.155)*(.93+.05*cv+.09*n2.r);
     float g=smoothstep(gone*1.3-.18,gone*1.3,texture2D(br,v*vec2(1.1,.6)).g);c=mix(paper,c,gone<.001?1.:g);
     gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h) {
    this.rt?.forEach(t => t.dispose()); const o = { depthBuffer: false };
    this.rt = [new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType }), new T.WebGLRenderTarget(w >> 2, h >> 2, o), new T.WebGLRenderTarget(w, h, o)];
    this.u.px.value.set(1 / w, 1 / h); this.u.sz.value = Math.max(.42, Math.min(w, h * 1.5) / 1250);
  }
  pass(m, a, b, out) { this.q.material = m; this.u.a.value = a; this.u.b.value = b; this.r.setRenderTarget(out); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const [A, O, S] = this.rt; this.r.setRenderTarget(A); this.r.render(scene, cam);
    this.pass(this.mO, A.texture, null, O); this.pass(this.mS, A.texture, O.texture, S); this.pass(this.mF, S.texture, null, null);
  }
}
