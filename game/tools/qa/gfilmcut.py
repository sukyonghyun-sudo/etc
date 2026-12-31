# R252 (K254): from the mountain of the dead to the logo the film is one take: no picture may differ from the one
# before it far more than its neighbours do. python game/tools/qa/gfilmcut.py [folder with open_w/m/p.mp4]
import cv2,sys,numpy as np
D=sys.argv[1] if len(sys.argv)>1 else 'game/assets/film'; A,B=49.3,75.4; bad=0
for n in ('open_w','open_m','open_p'):
    c=cv2.VideoCapture(f'{D}/{n}.mp4'); fps=c.get(5); i=0; L=None; d=[]
    while 1:
        ok,x=c.read()
        if not ok or i>B*fps: break
        if i>=A*fps:
            g=cv2.GaussianBlur(cv2.resize(cv2.cvtColor(x,cv2.COLOR_BGR2GRAY),(320,320),interpolation=cv2.INTER_AREA),(5,5),0).astype(np.float32)
            if L is not None: d.append(float(np.abs(g-L).mean()))
            L=g
        i+=1
    d=np.array(d); r=[d[k]/(np.median(d[max(0,k-8):k+9])+.15) for k in range(len(d))]; k=int(np.argmax(r)); ok=len(d)>700 and r[k]<3
    bad+=not ok; print('ok  ' if ok else 'FAIL',n,f'{len(d)} pictures, greatest step {r[k]:.2f} times its neighbours at {A+(k+1)/fps:.2f} s')
print('PASS' if not bad else 'FAIL'); sys.exit(bad>0)
