// The floor as a dark mirror: windows, wall candles and chandeliers traced along the reflected ray, broken by the stone.
// `water` is the same for the pool: a whole surface, bent by its waves (`wv`) and not by scratches.
export const MIRROR = { head: 'uniform sampler2D g0,g1,g2,g3,gr;uniform float uMir;', body: `{vec3 V=normalize(vW-cameraPosition);vec3 Rf=normalize(vec3(V.x+.05*(b1.r-.5)+.03*(b2.r-.5),-V.y,V.z+.05*(b1.g-.5)));
  float sx=sign(Rf.x),sz=sign(Rf.z),tx=(sx*11.94-vW.x)/(Rf.x+sx*1e-4),tz=(sz*20.94-vW.z)/(Rf.z+sz*1e-4),tt=min(tx,tz);vec3 h=vW+Rf*tt;vec3 e=vec3(.010,.010,.014);
  if(tx<tz){float zi=floor((h.z+21.)/7.),zc=zi*7.-17.5;vec2 u=vec2((h.z-zc)*sx/2.3+.5,(h.y-7.2)/5.5);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float n=mod(zi+(sx>0.?6.:0.),4.);vec3 c=n<.5?textureLod(g0,u,2.5).rgb:n<1.5?textureLod(g1,u,2.5).rgb:n<2.5?textureLod(g2,u,2.5).rgb:textureLod(g3,u,2.5).rgb;e+=c*2.4*smoothstep(1.,.86,u.y+abs(u.x-.5)*.55);}
    float cz=h.z-floor(h.z/7.+.5)*7.;e+=vec3(1.5,.62,.16)*exp(-cz*cz*9.)*exp(-pow((h.y-4.5)/.75,2.))*step(abs(h.z),16.);}
  else{vec2 u=vec2((abs(h.x)-4.9)/2.+.5,(h.y-3.)/6.2);if(sz<0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)e+=2.2*(h.x>0.?textureLod(g1,u,2.5).rgb:textureLod(g0,u,2.5).rgb)*smoothstep(1.,.86,u.y+abs(u.x-.5)*.55);vec2 r=vec2(h.x,h.y-(sz<0.?10.9:10.4))/5.4;if(length(r)<.5)e+=2.*textureLod(gr,r+.5,2.5).rgb;}
  float ty=6.9/max(Rf.y,.02);if(ty<tt){vec2 c=vW.xz+Rf.xz*ty;for(int k=0;k<2;k++){vec2 o=c-vec2(0.,k==0?-3.5:10.5);float r=length(o),an=atan(o.y,o.x)*10./6.2832;e+=vec3(2.6,1.1,.3)*exp(-pow((r-1.7)/.22,2.))*exp(-pow((fract(an+.5)-.5)/.13,2.));}}
  float tc=(sx*7.6-vW.x)/(Rf.x+sx*1e-4);if(tc>0.&&tc<tt){float cz=mod(vW.z+Rf.z*tc+3.5,7.)-3.5;e=mix(e,vec3(.016,.015,.018),smoothstep(.75,.6,abs(cz)));}
  float fr=.07+.93*pow(1.-clamp(-V.y,0.,1.),3.);float wear=smoothstep(.75,.35,b2.g)*(.35+.65*smoothstep(.2,.75,b1.r));emi+=e*fr*wear*uMir;}` };
const turn = (s, a, b) => { if (!s.includes(a)) throw new Error('mirror'); return s.replace(a, b); };
MIRROR.water = turn(turn(MIRROR.body, 'vec3(V.x+.05*(b1.r-.5)+.03*(b2.r-.5),-V.y,V.z+.05*(b1.g-.5))', 'vec3(V.x+wv.x,-V.y,V.z+wv.y)'),
  'float fr=.07+.93*pow(1.-clamp(-V.y,0.,1.),3.);float wear=smoothstep(.75,.35,b2.g)*(.35+.65*smoothstep(.2,.75,b1.r));emi+=e*fr*wear*uMir;', 'float fr=.05+.95*pow(1.-clamp(-V.y,0.,1.),4.);emi+=e*fr*uMir;');
