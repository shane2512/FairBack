import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt
r=48000
a=np.zeros((21*r,2))
rng=np.random.default_rng(19)
def put(start,d,vol,kind='bell',note=69,pan=0):
    i=round(start*r)
    t=np.arange(min(int(d*r),len(a)-i))/r
    p=2*np.pi*440*2**((note-69)/12)*t
    z=t/d
    if kind=='kick': x=np.sin(2*np.pi*(47*t+3*(1-np.exp(-t*51))))*np.exp(-10*t)
    elif kind=='bass': x=np.tanh(1.45*np.sin(p)+.32*np.sin(2*p))*np.exp(-2*z)
    elif kind in ('hat','swipe','snap'):
        x=sosfilt(butter(2,[.07,.34] if kind=='swipe' else [.22,.68],btype='bandpass',output='sos'),rng.standard_normal(t.size))
        x*=np.sin(z*np.pi)**3 if kind=='swipe' else np.exp(-6*z)
    elif kind=='pad': x=(np.sin(p)+np.sin(p*1.004))*.5*np.sin(z*np.pi)**.6
    else: x=np.sin(p+.8*np.exp(-18*t)*np.sin(2*p))*np.exp(-5*z)
    x*=np.minimum(1,t*450)*np.minimum(1,(d-t)*90)
    a[i:i+len(t)]+=vol*x[:,None]*np.array([1-pan,1+pan])
for j in range(11):
    b=j*2
    root,*ch=[[35,54,57,62,73],[31,54,59,62,69],[38,54,57,61,64],[33,52,59,61,66]][j%4] if j<9 else [38,54,57,61,64]
    for k,n in enumerate(ch):
        put(b,2.55,.084,'pad',n,(k-1.5)*.39)
    for k in range(8):
        at=b+k*.25
        if at>=19.9 or 14.55<at<15 or 17.55<at<18:continue
        if k in [0,3,5,6]:put(at,.37,.23,'bass',root+12*(k==5))
        if k in [0,3,6] or (k==4 and j%2):put(at,.34,.48,'kick')
        if k in [2,6]:
            put(at,.17,.21,'snap')
            put(at,.10,.16,'bell',53)
        if k%2:put(at,.12,.095,'hat',pan=(-1)**(k//2)*.4)
        if k in ([0,2,3,5,7] if j%2==0 else [1,4,6]):
            n=ch[[3,1,2,0,1,2,3,1][k]]+12
            put(at,.62,.12,'bell',n,-.25)
            put(at+.375,.5,.055,'bell',n,.65)
for at in [3,6,10,15,18]:put(at-.24,.41,.105,'swipe')
for at in [3.42+i*.046 for i in range(9)]+[4.95,12.5,14.42]:
    put(at,.055,.25,'snap')
    put(at,.063,.15,'bell',82 if at<4 else 72)
for at in [5.16,8.05,15.6,18.16]:
    for k,n in enumerate([78,85,90]): put(at+k*.083,.71,.125,'bell',n)
for i in range(13):put(15+i*.027,.03,.12,'snap')
a[-48000:]*=np.linspace(1,0,48000)[:,None]
assert np.isfinite(a).all()
write('composition/assets/score.wav',r,(np.tanh(a*1.43)*29300).astype('int16'))