import cv2,sys,subprocess,json
import numpy as np
path=sys.argv[1]
streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',path]))['streams']
for s in streams: print(s['codec_name'],s.get('duration'),s.get('nb_frames'),s.get('pix_fmt'))
assert {s['codec_name'] for s in streams}=={'h264','aac'}
v=next(s for s in streams if s['codec_type']=='video')
assert (v['width'],v['height'],int(v['nb_frames']))==(1920,1080,630)
cap=cv2.VideoCapture(path)
shots=[]
times=[0,.4,1.36,2.6,3.85,5.55,6.76,7.6,8.85,11.6,14.25,16.5,18.7,20.9,20.966]
for t in times:
 cap.set(cv2.CAP_PROP_POS_FRAMES,round(t*30))
 ok,frame=cap.read()
 assert ok
 shots.append(cv2.resize(frame,(432,243),interpolation=cv2.INTER_AREA))
if path=='brag.mp4':
 ref=cv2.resize(cv2.imread('brag.jpg'),(432,243),interpolation=cv2.INTER_AREA)
 assert cv2.absdiff(ref,shots[0]).mean()<4
cv2.imwrite('sheet.jpg',np.vstack([np.hstack(shots[i:i+3]) for i in range(0,15,3)]))