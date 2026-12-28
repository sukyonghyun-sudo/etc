// where the hero stands on the screen while the autopilot fights. W V S as run.js; EXTRA=&query ; node gheroscr.js
const { open } = require('./lib');
const W=+(process.env.W||9),V=+(process.env.V||23),S=+(process.env.S||60),X=process.env.EXTRA||'',PH=process.env.PH;
(async()=>{ const {b,p,errs}=await open({query:'?fixed&auto'+X+(PH?'&touch':''),width:PH?844:1280,height:PH?390:720,ctxOpts:PH?{deviceScaleFactor:1,isMobile:true,hasTouch:true}:{}});
 const r=await p.evaluate(([W,V,S])=>{const D=__dbg,P=D.player; if(W>1)D.setWave(W-1); if(V){D.ui.EQ.weapon={base:'weapon',v:V,rar:2,name:'x',aff:[],ilvl:5};D.ui.recalc();}
  const o=[]; const cam=D.camera; const v=P.pos.clone(); let nf=0,off=0;
  for(let k=0;k<S*30;k++){ if(P.hp<P.maxHp*.35)P.hp=P.maxHp*.8; __step(1); if(k%6||k<240) continue; if(P.st==='dead') continue; cam.updateMatrixWorld(); v.copy(P.pos); v.y+=1; v.project(cam); const x=(v.x+1)/2,y=(1-v.y)/2;
   let a=0,q=0; for(const e of D.enemies){ if(!e.alive||e.st==='spawn'||e.pos.distanceTo(P.pos)>6) continue; a++; const w=e.pos.clone(); w.y+=1; w.project(cam); if(Math.abs(w.x)>1||Math.abs(w.y)>1) q++; }
   o.push([x,y,a,q]); } return o; },[W,V,S]);
 const y=r.map(a=>a[1]).sort((a,b)=>a-b),x=r.map(a=>a[0]).sort((a,b)=>a-b),pc=(a,q)=>+(a[Math.floor(a.length*q)]*100).toFixed(0);
 let a=0,q=0; r.forEach(e=>{a+=e[2];q+=e[3]}); const c=r.filter(e=>e[2]>=5);
 console.log(X||'now','n',r.length,'y% 5/50/90/98',pc(y,.05),pc(y,.5),pc(y,.9),pc(y,.98),'x% 2/50/98',pc(x,.02),pc(x,.5),pc(x,.98),'below66',(r.filter(e=>e[1]>.66).length/r.length*100).toFixed(1)+'%','below70',(r.filter(e=>e[1]>.7).length/r.length*100).toFixed(0)+'%','foes<6m off screen',(q/a*100).toFixed(1)+'%','mean',(a/r.length).toFixed(1),'err',errs.length); await b.close(); })();
