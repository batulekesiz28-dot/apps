"""Gürültü sahnesinin ham mikrofon sesi: sokak gürültüsü + iki cümle. python konusma.py <klasör> → ham.f32, merhaba.f32 (sesisle.js bunları uygulamanın ses zincirinden geçirir)
Kaynaklar (CC0): Common Voice 17 tr (validation 2197, 1897, 2318), freesound 212182 (sokak + korna; FSD50K)."""
import sys,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfiltfilt
D=sys.argv[1]+'/';SR=48000;N=int(6.2*SR)
def oku(f):
    y,s=sf.read(D+f);y=y if y.ndim==1 else y.mean(1);return resample_poly(y,SR//100,s//100) if s!=SR else y
rms=lambda y:np.sqrt((y**2).mean())
def soz(f,db=-19):
    y=sosfiltfilt(butter(2,90,'high',fs=SR,output='sos'),oku(f));e=np.convolve(y**2,np.ones(960)/960,'same')**.5;a=np.where(e>e.max()*.06)[0];y=y[max(0,a[0]-1500):a[-1]+3500].copy();y[:480]*=np.linspace(0,1,480);y[-2400:]*=np.linspace(1,0,2400);return y/rms(y)*10**(db/20)
g=oku('g212182.wav');g=g[int(2.25*SR):][:N];g=g/rms(g[:int(1.5*SR)])*10**(-21/20)
h=slice(int(1.7*SR),int(3.8*SR));print('korna/sokak dB',20*np.log10(rms(g[h])/rms(g[:int(1.5*SR)])))
x=g.copy();s1=soz('k2197.wav');s2=soz('k1897.wav')
for y,t in((s1,.62),(s2,3.35)):
    i=int(t*SR);x[i:i+len(y)]+=y;print('söz',t,round(len(y)/SR,2))
m=np.abs(x).max();print('tepe',m);x*=min(1,.95/m);x.astype(np.float32).tofile(D+'ham.f32');soz('k2318.wav').astype(np.float32).tofile(D+'merhaba.f32')
