// how much of the hero is under the damage numbers while the autopilot fights in a crowd. W V S as gheroscr.js; EXTRA=&numhero = as before K142
const { open } = require('./lib');
const W=+(process.env.W||9),S=+(process.env.S||40),X=process.env.EXTRA||'';
(async()=>{ let bad=0; for(const V of (process.env.V||'2,12,20').split(',').map(Number)){ const {b,p,errs}=await open({query:'?fixed&auto'+X,width:1280,height:720});
 const r=await p.evaluate(([W,V,S])=>{const D=__dbg,P=D.player; D.setWave(W-1); D.ui.EQ.weapon={base:'weapon',v:V,rar:2,name:'x',aff:[],ilvl:5}; D.ui.recalc();
  const cam=D.camera, v=P.pos.clone(), o=[]; const pr=(x,y,z)=>{v.set(x,y,z).project(cam);return [(v.x+1)*640,(1-v.y)*360]};
  for(let k=0;k<S*30;k++){ if(P.hp<P.maxHp*.35)P.hp=P.maxHp*.8; __step(1); if(k<240||k%3||P.st==='dead') continue; cam.updateMatrixWorld();
   const f=pr(P.pos.x,P.pos.y+.05,P.pos.z), h=pr(P.pos.x,P.pos.y+1.85,P.pos.z), H=f[1]-h[1], w=H*.38, A=[f[0]-w/2,h[1],f[0]+w/2,f[1]]; let c=0,n=0,far=0;
   for(const s of D.numScene.children){ const q=s.userData.dn; if(!q||!s.visible||s.material.opacity<.05) continue; if(q[0]&&s.userData.own) continue; n++;
    const e=cam.matrixWorld.elements,a=pr(s.position.x-e[0]*q[0]/2-e[4]*q[1]/2,s.position.y-e[1]*q[0]/2-e[5]*q[1]/2,s.position.z-e[2]*q[0]/2-e[6]*q[1]/2),d=pr(s.position.x+e[0]*q[0]/2+e[4]*q[1]/2,s.position.y+e[1]*q[0]/2+e[5]*q[1]/2,s.position.z+e[2]*q[0]/2+e[6]*q[1]/2);
    const ox=Math.min(A[2],d[0])-Math.max(A[0],a[0]),oy=Math.min(A[3],a[1])-Math.max(A[1],d[1]); if(ox>0&&oy>0) c+=ox*oy*s.material.opacity; }
   o.push([c/((A[2]-A[0])*(A[3]-A[1])),n]); } return o; },[W,V,S]);
 const c=r.map(a=>a[0]).sort((a,b)=>a-b), m=c.reduce((a,b)=>a+b,0)/c.length, over=c.filter(x=>x>.1).length/c.length; if(over>.06||errs.length) bad++;
 console.log(X||'now','v',V,'frames',c.length,'numbers',(r.reduce((a,b)=>a+b[1],0)/r.length).toFixed(1),'hero covered mean',(m*100).toFixed(1)+'%','p95',(c[Math.floor(c.length*.95)]*100).toFixed(0)+'%','frames >10%',(over*100).toFixed(1)+'%','err',errs.length); await b.close(); }
 if(!X) console.log(bad?'FAIL':'PASS'); })();
