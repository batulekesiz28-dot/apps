"""Filmin sesi: müzik (Tours – Enthusiast, CC BY 3.0) + uygulamanın kendi bildirim notaları + birkaç gerçek kayıt (freesound.org, CC0; FSD50K).
python ses.py <müzik.wav> <ses klasörü> <çıktı.wav>  — zamanlar ölçü cinsinden, kurgu.html ve sahneler.js ile aynı (B = 2.2505 sn)"""
import sys,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
SR=48000;B=2.2505;ILK=.594;SURE=33*B+3.2;N=int(SURE*SR);M=np.zeros((N,2));E=np.zeros((N,2));rng=np.random.default_rng(3);t=np.arange(N)/SR
def oku(f):
    y,sr=sf.read(f,always_2d=True)
    if sr!=SR:y=resample_poly(y,SR//300,sr//300,axis=0)
    return np.repeat(y,2,1) if y.shape[1]==1 else y[:,:2]
def suz(y,tip,f):return sosfilt(butter(2,f,tip,fs=SR,output='sos'),y,axis=0)
def koy(K,y,s,g=1.,pan=0.,gir=.004,cik=.03):
    y=y.copy();a,b=max(1,int(gir*SR)),max(1,int(cik*SR));y[:a]*=np.sin(np.linspace(0,np.pi/2,a))[:,None];y[-b:]*=np.cos(np.linspace(0,np.pi/2,b))[:,None];i=int(round(s*SR))
    if i<0:y=y[-i:];i=0
    n=min(len(y),N-i)
    if n>0:K[i:i+n]+=y[:n]*g*np.array([min(1,1-pan),min(1,1+pan)])
tepe=lambda y:y/(np.abs(y).max()+1e-9)
ir=rng.normal(0,1,(int(1.6*SR),2))*np.exp(-np.arange(int(1.6*SR))/SR*4.2)[:,None];ir=suz(suz(ir,'low',3600),'high',200);ir/=np.sqrt((ir**2).sum(0))
yanki=lambda y:np.stack([fftconvolve(y[:,c],ir[:,c]) for c in(0,1)],1)
# ── müzik: (film ölçüsü, parça ölçüsü, uzunluk). Ekler hep ölçü başında: giriş+groove, durulan yer, büyük dönüş, final akoru
mu=oku(sys.argv[1]);X=.012
for f,n,l in((0,1,18),(18,32,13),(31,67,2+3.4/B)):
    a=int((ILK+n*B-(X if f else 0))*SR);y=mu[a:int((ILK+(n+l)*B+X)*SR)];koy(M,y,f*B-(X if f else 0),1,0,.9 if f==0 else X*2,X*2 if f<31 else .9)
# groove durunca havada kalan kuyruk
k=mu[int((ILK+18.6*B)*SR):int((ILK+19*B)*SR)];koy(M,yanki(k)[len(k):],18*B,.55,0,.002,.4)
M=M+.55*suz(M,'high',4200)-.12*suz(M,'low',60) # tizleri biraz aç
# sessiz yerleri biraz öne al (giriş ve durulan bölüm)
M*=np.interp(t/B,[0,3.9,4,17.99,18.05,22.6,23,40],[1.15,1.15,1,1,1.15,1.2,1.06,1])[:,None]
# ── uygulama sesleri: notify.js S tablosu (aynı frekans, süre, zarf) ──
def nota(f,sn,g,can=0):
    n=int((sn+.05)*SR);u=np.arange(n)/SR;z=lambda d,h,a:np.where(u<a,u/a*h,h*np.power(.0008/h,np.clip((u-a)/(d-a),0,1.2)));y=np.sin(6.2832*f*u)*z(sn,g,.012)+np.sin(6.2832*f*(2.76 if can else 4)*u)*z(sn*.35,g*(.22 if can else .12),.006);return np.stack([y,y],1)
TAB={'gelen':[(988,0,.35,.28,0)],'giden':[(660,0,.16,.22,0),(880,.035,.2,.16,0)],'iki':[(784,0,.55,.5,0),(1175,.09,.7,.42,0)]}
def app(k,b,g=.3,pan=0):
    for f,d,sn,h,c in TAB[k]:koy(E,suz(nota(f,sn,h,c),'low',4200),b*B+d,g,pan)
S=sys.argv[2]+'/';yz=tepe(suz(oku(S+'410427.wav'),'high',300))
def yaz(sn,metin,hiz,g=.05):
    for i,h in enumerate(metin):
        if h!=' ':a=int((.30+.2*rng.integers(0,6))*SR);koy(E,yz[a:a+int(.11*SR)],sn+i/hiz,g*(.8+.5*rng.random()),0,.002,.03)
yaz(.45,'Bu akşam film?',9,.075);yaz(12.2/4*B,'9’da arıyorum',10,.045);app('giden',1,.42);app('giden',4,.3)
for b,g in((2,.36),(2.75,.36),(5,.22),(5.5,.22),(6.03,.2),(6.75,.2),(7.4,.2),(9.5,.16)):app('gelen',b,g)
for b in(10.375,10.75):app('iki',b,.2)
# taşların düşüşü: kısa, tok
for i,b in enumerate((8.25,8.5,8.75,9)):
    u=np.arange(int(.09*SR))/SR;y=(np.sin(6.2832*(310+20*i)*u)*np.exp(-u*55)+.3*np.sin(6.2832*1450*u)*np.exp(-u*160));koy(E,np.stack([y,y],1),b*B+.3,.16,.12)
# kamera hareketleri: hava (çok alçak)
def hava(b0,b1,g=.06,f0=300,f1=2400):
    n=int((b1-b0)*B*SR);w=rng.normal(0,1,(n,2));p=np.linspace(0,1,n);z=np.sin(np.pi*p**1.25)**2;a=suz(w,'band',[f0,f1*.5]);h=suz(w,'band',[f0*2,f1*1.6]);y=(a*(1-z)[:,None]*.8+h*z[:,None]);koy(E,y/np.abs(y).max()*z[:,None],b0*B,g,0,.01,.01)
for a,b,g in((3.0,3.95,.05),(5.8,6.4,.06),(7.8,8.25,.06),(9.8,10.2,.08),(10.8,11.5,.05),(13.3,14.0,.05),(16.3,17.1,.05),(22.5,23.02,.13),(29.9,30.7,.08)):hava(a,b,g)
# çakmak ve ateş
c=tepe(oku(S+'378644.wav'));koy(E,c[int(.25*SR):int(1.2*SR)],(18+1.6/4)*B+.30,.30,.1);al=tepe(suz(oku(S+'398448.wav'),'low',3000));koy(E,al,(18+1.6/4)*B+.95,.34,.1,.01,.25)
n=int(1.5*SR);kor=suz(rng.normal(0,1,(n,2)),'band',[180,1700])*np.exp(-np.arange(n)/SR*2.1)[:,None];koy(E,tepe(kor),(18+1.6/4)*B+1.05,.10,.1,.12,.2)
E=E+.16*yanki(E)[:N]
Y=M*.56+E*.5;tep=np.abs(Y).max();Y=np.tanh(Y*.9)/np.tanh(.9);Y*=np.interp(t,[0,.03,SURE-.6,SURE],[0,1,1,0])[:,None];sf.write(sys.argv[3],Y.astype(np.float32),SR);print('süre',round(SURE,2),'tepe (sınırlamadan önce)',round(float(tep),3))
