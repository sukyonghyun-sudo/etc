# R261 (K263): the title's loop has the print of the film and the game: cold darks, ivory lights, nothing burnt white; no seam where it turns over, the still shown while loading is its first picture.   python gtitletone.py [folder with other title_*.mp4]
import subprocess,sys,os,numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/'); A=(sys.argv[1]+'/') if len(sys.argv)>1 else R+'film/'; bad=0
for v,s,w,h in (('w','w',480,270),('m','l',480,270),('p','p',270,585)):
    r=subprocess.run(['ffmpeg','-v','error','-i',A+f'title_{v}.mp4','-vf',f'scale={w}:{h}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout; F=np.frombuffer(r,np.uint8).reshape(-1,h,w,3).astype(np.float32); n=len(F); x=F[::24].reshape(-1,3); l=x@np.array([.2126,.7152,.0722],np.float32)
    d=x[l<np.percentile(l,50)].mean(0); q=x[l>np.percentile(l,97)].mean(0); burnt=float((l>235).mean()*100); low=F.reshape(n,h//15,15,w//30,30,3).mean((2,4)) if v!='p' else F.reshape(n,h//15,15,w//15,15,3).mean((2,4)); step=[float(np.abs(low[(i+1)%n]-low[i]).mean()) for i in range(n)]; seam=step[-1]/max(step[:-1])   # against the liveliest moment of the candles; single grains differ by one step of 255 and are not seen
    m=F.reshape(n,-1).mean(1); fl=float(np.abs(np.diff(m)).max()/m.mean()*100); still=np.asarray(Image.open(R+f'ui/title_{s}.webp').convert('RGB').resize((w,h),Image.BOX)).astype(np.float32); st=float(np.abs(still-F[0]).mean())
    ok={'384 pictures':n==384,'darks cold':d[2]>d[0]*1.25,'lights ivory':q[0]>q[2]*1.15,'nothing burnt':burnt<.05,'no seam':seam<1.1,'no flicker':fl<2,'still is the first picture':st<3.2}; f=[k for k,z in ok.items() if not z]; bad+=len(f)
    print('FAIL' if f else 'ok  ',v,', '.join(f),f'darks {d.round(1)} lights {q.round(0)} burnt {burnt:.2f}% seam {seam:.2f} flicker {fl:.2f}% still {st:.2f}')
print('FAIL' if bad else 'PASS')
