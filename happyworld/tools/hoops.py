"""python tools/hoops.py band [folder] : Ben's striped jersey: next to the sleeves the stripes of the body ran out slantwise; they go straight on to the seam now. Once, right after seen.mjs and before wrist.py."""
import os, sys, json, numpy as np
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); n,D=sys.argv[1],(sys.argv[2] if len(sys.argv)>2 else os.path.join(HERE,'..','game','3d')); mat={'band':'sweater'}[n]; sys.argv=['x','x','none']
from drape import F, un
from pack import tight
f=f'{D}/{n}.json'; d=json.load(open(f)); a=np.frombuffer(un(d['v']),F).copy(); M=[m['name'] for m in d['mats']]; p=a['p'].astype(float)*(4/32767); st=a['st'].astype(float)/32767*8; m=a['m']&15; k=M.index(mat)
r=d['lay']['run']; A=np.repeat(np.arange(len(r))%2==1,r); A=np.r_[A,np.zeros(len(a)-len(A),bool)]; q=np.flatnonzero((m==k)&~A); d0=cKDTree(p[A&(m==k)]).query(p[q])[0]; out=st.copy(); ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
far=d0>.13; X=np.c_[np.ones(far.sum()),p[q[far]]]; c=np.linalg.lstsq(X,st[q[far]],rcond=None)[0]; res=st[q]-np.c_[np.ones(len(q)),p[q]]@c
ok=far&(np.abs(res)<.16); T=cKDTree(p[q[ok]]); R=res[ok]; near=np.flatnonzero(d0<.20)
dd,ii=T.query(p[q[near]],k=14); w=np.exp(-(dd/.10)**2)+1e-9; sm=(w*R[ii]).sum(1)/w.sum(1); want=np.c_[np.ones(len(near)),p[q[near]]]@c+sm; b=1-ss((d0[near]-.13)/.06); out[q[near]]=st[q[near]]*(1-b)+want*b
print(n,'moved',(np.abs(out-st)>.04).sum(),'by up to',np.abs(out-st).max().round(3)); a['st']=np.round(np.clip(out/8*32767,-32767,32767)); d['v']=tight(a.tobytes(),'v',32); json.dump(d,open(f,'w'),separators=(',',':'),ensure_ascii=False)
