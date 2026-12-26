"""Render the original 32-bar lounge score for the game. Run from the project root
with numpy, scipy and ffmpeg. No samples or online resources required."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import subprocess as sp

sr=32000
beat=60/96
rng=np.random.default_rng(519)
N=int(128*beat*sr)
bus=np.zeros((N+sr*5,2))
pi=np.pi
def hz(m):return 440*2**((m-69)/12)
def put(at,sig,gain,pan=0):
    k=int(sr*(at*beat+rng.uniform(.001,.013)))
    bus[k:k+len(sig)]+=sig[:,None]*gain*np.sqrt([1-pan,1+pan])
def clock(d):return np.arange(int(sr*d))/sr
def cut(t,d,rate=.055):
    return (1-np.exp(-t/.004))*np.clip((d-t)/rate,0,1)**1.7
def noise(t,f1,f2):
    x=sosfilt(butter(2,[f1,f2],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)))
    return x/max(.001,x.std())
def keys(at,m,d,g):
    d=d*beat+.32;t=clock(d);a=t*hz(m)*2*pi
    tine=np.sin(a+.69*np.exp(-9*t)*np.sin(2.993*a))+.25*np.sin(2.005*a+.15)*np.exp(-3*t)+.086*np.sin(4.015*a)*np.exp(-10*t)
    s=tine*cut(t,d,.285)*np.exp(-1.97*t)*(.91+.09*np.cos(t*32))
    put(at,s,g*rng.uniform(.85,1.05),-.25+(m-60)*.019)
def bell(at,m,d,g=1):
    d=d*beat+.82;t=clock(d);a=2*pi*hz(m)*t
    s=(np.sin(a+.0024*np.sin(33*t))+.21*np.sin(4.012*a)*np.exp(-13*t)+.055*np.sin(9.03*a)*np.exp(-22*t))
    s*=cut(t,d,.56)*np.exp(-2.56*t)*(.93+.07*np.cos(35*t))
    put(at,s,.105*g,.27)
def bass(at,m,d,g):
    d=d*beat;t=clock(d);a=2*pi*hz(m)*(t+.00065*(1-np.exp(-65*t)))
    x=np.zeros_like(t)
    for n,v in enumerate([.86,.68,.345,.182,.065,.03,.02,.03],1):
        x+=v*np.sin(n*a+.07*n*n)*np.exp(-t*(2.12+n**1.27*.58))
    x+=noise(t,360,1150)*.08*np.exp(-39*t)
    put(at,x*cut(t,d),.186*g,-.06)
def brush(at,vol):
    t=clock(.31)
    x=noise(t,900,5500)*np.exp(-17*t)+noise(t,190,400)*np.exp(-31*t)
    put(at,cut(t,.31)*x,.025*vol,-.29)
def hat(at,vol):
    t=clock(.24);put(at,noise(t,5100,13000)*np.exp(-30*t)*cut(t,.24),.023*vol,.34)
def drum(at,g):
    t=clock(.27);x=np.sin(2*pi*(62*t-1.27*np.exp(-35*t)))
    put(at,x*cut(t,.27)*np.exp(-14*t),.171*g)
# D minor, voiced without roots. The last dominant resolves into bar one.
harm=[
(38,[53,57,60,64]),(43,[53,57,59,64]),(36,[52,55,59,62]),(41,[52,55,57,60]),
(35,[53,57,62,64]),(40,[53,56,60,62]),(33,[52,55,59,60]),(45,[49,55,58,64]),
(38,[53,57,60,64]),(43,[53,57,59,64]),(36,[52,55,59,62]),(36,[52,55,58,62]),
(41,[52,55,57,60]),(34,[50,56,60,65]),(45,[48,52,55,59]),(38,[52,54,60,64]),
(43,[53,57,58,62]),(36,[52,55,58,62]),(41,[52,57,60,67]),(41,[51,57,60,62]),
(34,[50,53,57,60]),(39,[49,55,60,65]),(40,[50,55,58,62]),(33,[49,55,58,64]),
(38,[53,57,60,64]),(43,[53,57,59,64]),(36,[52,55,59,62]),(41,[52,55,57,60]),
(35,[53,57,62,64]),(40,[53,56,60,62]),(33,[52,55,59,60]),(45,[49,55,58,64])]
line={
0:[(.62,69,.5),(1.62,72,.38),(2,76,.86),(3.62,74,.35)],
1:[(0,71,1.5),(2.62,69,.5),(3,67,.52)],2:[(.62,64,.45),(1,67,1),(2.62,71,1.18)],
3:[(.02,69,1.62)],5:[(1.62,68,.38),(2,72,.77),(3,74,.62)],
6:[(.04,76,1.36),(1.62,72,.36),(2,71,.56),(2.62,69,1.05)],7:[(3,64,.48),(3.62,67,.3)],
8:[(0,69,.9),(1.62,72,.32),(2,76,.44),(2.62,77,.38),(3,81,.79)],
9:[(.62,79,1.33),(2.62,76,.35),(3,74,.69)],10:[(0,71,1.7),(2.62,67,.45),(3,64,.66)],
12:[(1.62,69,.34),(2,72,.68),(3,76,.59)],13:[(0,77,.84),(1.62,74,.37),(2,72,1.1)],
14:[(.62,71,.38),(1,69,1.18)],15:[(2.62,66,.4),(3,69,.72)],
16:[(0,70,.76),(1,74,1.1),(2.62,77,.52)],17:[(0,76,.9),(1.62,74,.34),(2,70,1.05)],
18:[(.62,69,.48),(1,67,.49),(1.62,65,1.67)],20:[(.62,65,.43),(1,69,.77),(2.62,72,.45),(3,74,.78)],
21:[(.62,73,.42),(1,72,.81),(2,67,1.31)],22:[(0,70,.74),(1.62,67,.38),(2,64,1.28)],
23:[(2.62,61,.41),(3,64,.52),(3.62,67,.3)],
24:[(0,69,.72),(1.62,72,.34),(2,76,.69),(3.62,74,.45)],25:[(.62,71,1.2),(2.62,69,.35),(3,67,.6)],
26:[(0,64,.77),(1.62,67,.4),(2,71,.9),(3,74,.63)],27:[(0,72,1.16),(1.62,69,.52)],
29:[(.62,68,.4),(1,71,.53),(1.62,74,.44),(2,72,1.21)],30:[(.62,69,1.8)],31:[(2.62,64,.37),(3,67,.42),(3.62,70,.33)]}
for j,(root,chord) in enumerate(harm):
    bar=4*j;bridge=16<=j<24
    if j in (3,7,11,15,19,23,27,31): pats=[(0,1.32),(1.62,.42),(3,.42)]
    elif j%2: pats=[(.62,.83),(2,1.47)]
    else:pats=[(0,1.12),(1.62,.7),(2.62,.57)]
    for b,d in pats:
        for k,n in enumerate(chord):keys(bar+b+.013*k,n,d,.050 if b==0 else .04)
    nxt=harm[(j+1)%32][0]
    fifth=root+7-(root in (35,) or j==22)
    bass(bar,root,1.29 if bridge else 1.63,1)
    bass(bar+1.62,fifth,.35,.58)
    bass(bar+2,root+12 if j%4==0 else fifth,1.44 if j%3==1 else .91,.86)
    if j%3!=1:bass(bar+3,nxt+(1 if j%2 else -1),.88,.7)
    for b in range(4):
        hat(bar+b,.7 if b%2 else .5)
        if b%2:brush(bar+b+.016,.93);hat(bar+b+.62,.54)
        if b==0 or b==2:drum(bar+b,1 if b==0 else .64)
    if j%2==0:drum(bar+2.62,.59)
    if j%4==3:brush(bar+3.62,.47)
    for b,n,d in line.get(j,[]):bell(bar+b,n,d,.88 if d<.5 else 1)
# A short diffuse stereo room, wrapped tails and a seamless downbeat.
for side in range(2):
    t=clock(1.17)
    impulse=noise(t,360,7100)*np.exp(-5.9*t)*(t>.019)
    impulse/=np.linalg.norm(impulse)
    dry=bus[:,side]
    dry+=.16*fftconvolve(dry,impulse)[:len(dry)]
bus[:len(bus)-N]+=bus[N:]
mix=np.tanh(bus[:N]*1.67)
mix*=.89/np.abs(mix).max()
sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','pipe:0','-map_metadata','-1','-b:a','128k','dist/midnight.mp3'],input=mix.astype('<f4').tobytes(),check=True)

