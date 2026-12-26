from kit import *
for n in ('bang','band','nubi','chuk','yeong','nugu','oks','dani'):
    J=json.load(open(f'{G}/{n}.json')); a,ix=load(J); P=a['p']/32767.*4; R=a['r']/32767.*4; mt=np.array([m['name'] for m in J['mats']])[a['m']]; L=pieces(a,ix)
    print('==',n,'eye',J.get('eye'),'pupil',J.get('pupil'),'axis',J.get('axis'),'jaw',J['jaw'],'brow',J.get('brow'),'spots',len(J.get('spots') or []),'blush',J.get('blush'),'strands',J['strands'],'knots',J['knots'],'thin',J.get('thin'),'long',J.get('long'),'ring',J.get('ring'),'root',J.get('root'),'tip',J.get('tip'))
    h=np.isin(a['b'][:,0],(2,3,9,10,11))
    for l in np.unique(L[h]):
        q=L==l; X=P[q]
        if q.sum()<60: continue
        print('  ',q.sum(),mt[q][0],'b',np.unique(a['b'][q][:,0]),X.min(0).round(2),X.max(0).round(2),'|P-R|',np.abs(P[q]-R[q]).max().round(3)) if n in('bang','oks','band') else None
