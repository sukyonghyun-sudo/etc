from kit import *
for n in ('bang','band','nubi','chuk','yeong','nugu','oks','dani'):
    J=json.load(open(f'{G}/{n}.json')); K=J['knots']; hs=np.frombuffer(un(J['hs']),'<i2').reshape(-1,K,4); hc=np.frombuffer(un(J['hc']),'u1').reshape(-1,4); hb=np.frombuffer(un(J['hb']),'u1').reshape(-1,2); X=hs[...,:3]/32767.*4; ln=np.linalg.norm(np.diff(X,axis=1),axis=2).sum(1); w=hc[:,3]/255.*.064; c=(hc[:,:3]/255.)**2
    print('==',n,len(hs),'K',K,'bones',dict(zip(*np.unique(hb[:,0],return_counts=True))),'film',J.get('film'),'wool',J.get('wool'),'wool_',J.get('wool_'),'fine',J.get('fine'),'shine',J.get('shine'),'wig',str(J.get('wig'))[:80],'most',J.get('most'),'hv',len(J.get('hv') or ''))
    for k in np.unique(hb[:,1]):
        q=hb[:,1]==k
        if q.sum()>12: print('   kind',k,q.sum(),'width',np.percentile(w[q],[5,50,95]).round(4),'len',np.percentile(ln[q],[5,50,95]).round(2),'col',c[q].mean(0).round(3),'dark',(hs[q][...,3]/32767.).mean().round(2))
