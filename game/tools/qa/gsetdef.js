// Armour sets (R45). 12-24: in the game by default: every kind drops and loads; with ?nosets&notempl&nomail none of them does
const {open}=require('./lib');
(async()=>{for(const q of ['?fixed&hq','?fixed&hq&nosets&notempl&nomail']){const {b,p,errs,step}=await open({query:q,page:'game/index.html',width:960,height:540});
await step(5);await p.evaluate(()=>document.getElementById('tnew').click());await p.waitForTimeout(400);await p.evaluate(()=>{const c=document.getElementById('cfy');if(c&&c.offsetParent)c.click();});await step(20);
const r=await p.evaluate(()=>{const u=__dbg.ui,cnt={};for(let i=0;i<80;i++){u.give(12);for(const it of u.INV)if(it&&['helm','chest','gloves','boots'].includes(it.base)){const k=it.base+it.v;cnt[k]=(cnt[k]||0)+1;}for(let j=0;j<u.INV.length;j++)u.INV[j]=null;}
return JSON.stringify({mant:Object.keys(__dbg.MANT.m||{}),helm:Object.keys(__dbg.HELM.m||{}),cnt});});
const c=JSON.parse(r).cnt,n=['helm4','helm5','chest4','chest5','gloves3','gloves4','boots3','boots4'].filter(k=>c[k]).length,on=!/nosets/.test(q);console.log(q,r,'set kinds dropped',n+'/8',(on?n===8:n===0)&&!errs.length?'PASS':'FAIL','errs',errs.length);await b.close();}})();
