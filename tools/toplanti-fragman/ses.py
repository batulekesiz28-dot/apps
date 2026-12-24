"""Filmin sesi: müzik (Broke For Free – Night Owl, CC BY 3.0) + gerçek kayıtlar (freesound.org, CC0; FSD50K) + uygulamanın kendi bildirim notaları.
python ses.py <çalışma klasörü> <çıktı.wav>  — zamanlar kurgu.py ve sahneler.js ile aynı"""
import sys,os,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
sys.argv.append('');X=os.path.abspath(sys.argv[1])+'/';SR=48000;OL=60/129*4;D=22.327;olcu=lambda n:D+OL*n
S2,S3,S4,S5,S6,S7,S8,SON=8.0,olcu(4),olcu(9),olcu(12),olcu(16),olcu(21),olcu(27),olcu(32);UF=olcu(30)+.12;SURE=SON+7.4
N=int(SURE*SR);M=np.zeros((N,2));E=np.zeros((N,2));rng=np.random.default_rng(3)
def oku(a):
    y,sr=sf.read(X+f'ses/{a}.wav',always_2d=True)
    if sr!=SR:y=resample_poly(y,SR,sr,axis=0)
    return np.repeat(y,2,1) if y.shape[1]==1 else y[:,:2]
def suz(y,tip,f):return sosfilt(butter(2,f,tip,fs=SR,output='sos'),y,axis=0)
def koy(B,y,t,g=1.,pan=0.,gir=.004,cik=.03):
    y=y.copy();a,b=int(gir*SR),int(cik*SR);y[:a]*=np.linspace(0,1,a)[:,None];y[-b:]*=np.linspace(1,0,b)[:,None];i=int(t*SR);n=min(len(y),N-i)
    if n>0:B[i:i+n]+=y[:n]*g*np.array([min(1,1-pan),min(1,1+pan)])
tepe=lambda y:y/(np.abs(y).max()+1e-9)
# ── müzik: girişten önce sakin bölüm, D'de davul girer; gece yarısında (S7) parçanın durulan bölümüne ölçü başında geçilir ──
mu=oku('muzik');GIR=59.560
def parca(a,b):return mu[int(a*SR):int(b*SR)]
g1=parca(GIR-D,GIR+OL*21+.05);koy(M,g1,0,1,gir=2.2,cik=.05)
DUR=GIR+OL*30;koy(M,parca(DUR,DUR+(SURE-S7)),S7,1.04,gir=.02,cik=5.6)
t=np.arange(N)/SR;zar=np.interp(t,[0,2,S2,D-.45,D-.05,D,S4,S5,S6,S7,S8,UF-.2,UF+.5,SON,SURE],[.55,.85,.95,1.0,.86,.92,.92,.80,.95,.95,.92,.80,.72,.92,.75]);M*=zar[:,None]
# ── uygulama sesleri: notify.js S tablosundan (aynı frekans, süre, zarf) ──
def nota(f,sn,g,can=0):
    n=int((sn+.05)*SR);u=np.arange(n)/SR;z=lambda d,h,a:np.where(u<a,u/a*h,h*np.power(.0008/h,np.clip((u-a)/(d-a),0,1.2)));y=np.sin(6.2832*f*u)*z(sn,g,.012)+np.sin(6.2832*f*(2.76 if can else 4)*u)*z(sn*.35,g*(.22 if can else .12),.006);return np.stack([y,y],1)
TAB={'bildirim':[(880,0,.9,.4,1),(1318,.12,1.1,.3,1)],'gelen':[(988,0,.35,.28,0)],'giden':[(660,0,.16,.22,0),(880,.035,.2,.16,0)],'iki':[(784,0,.55,.5,0),(1175,.09,.7,.42,0)]}
def app(k,t,g=.42,pan=0):
    for f,d,sn,h,c in TAB[k]:koy(E,suz(nota(f,sn,h,c),'low',3800),t+d,g,pan)
# masa: telefon titrer (gerçek ahşap masa kaydı)
ti=suz(tepe(oku('titresim')),'high',55);koy(E,ti[int(.35*SR):int(1.45*SR)],3.33,.34,.05,.02,.08);app('bildirim',3.36,.26)
rt=suz(rng.normal(0,1,(int((S2+.3)*SR),2)),'low',420);koy(E,rt/np.abs(rt).max(),0,.016,gir=1.5,cik=.5) # oda uğultusu
# telefon sahnesi
for s,k in((2.1,'gelen'),(6.7,'gelen'),(9.35,'gelen'),(11.5,'gelen'),(12.15,'gelen'),(17.5,'gelen'),(19.3,'gelen'),(20.95,'gelen')):app(k,S2+s,.34)
yz=tepe(suz(oku('yazma'),'high',300));tik=yz[int(.28*SR):int(.42*SR)]
def yaz(t,metin,hiz):
    for i,h in enumerate(metin):
        if h!=' ':a=int((.30+.2*rng.integers(0,6))*SR);koy(E,yz[a:a+int(.11*SR)],t+i/hiz,.045+.02*rng.random(),0,.002,.03)
    app('giden',t+len(metin)/hiz+.36,.5)
yaz(S2+2.7,'10 gibi başlayalım mı',9)
z=tepe(oku('zippo'));koy(E,z[int(.25*SR):int(1.2*SR)],D-.42,.30,.05);al=tepe(suz(oku('tutusma'),'low',2600));koy(E,al,D-.03,.42,0,.01,.25)
kor=suz(rng.normal(0,1,(int(1.3*SR),2)),'band',[180,1500]);kor*=np.exp(-np.arange(len(kor))/SR*2.6)[:,None];koy(E,kor/np.abs(kor).max(),D,.10,0,.05,.2)
# gizli grup
for s in(.55,2.35,4.0,5.2):app('gelen',S3+s,.30)
yaz(S3+5.75,'görse uyuyamazdı. plan aynı',15)
# hava sahnesi: her ölçüde bir mesaj
for i in range(5):app('gelen',S6+i*OL+.45,.34)
# gece yarısı: mesajlar yağar, uzakta havai fişek
for s,k in((.05,'iki'),(.5,'iki'),(.95,'giden'),(1.4,'iki'),(4.6,'gelen'),(6.5,'gelen'),(8.45,'iki')):app(k,S7+s,.34)
hv=suz(tepe(oku('havai')),'low',900);koy(E,hv[int(1.5*SR):int(10.5*SR)],S7+.1,.20,-.1,.3,2.5)
# kapı çalınır (kapıyı aç'tan hemen sonra), mum üflenir
kp=tepe(oku('kapi'));koy(E,suz(kp[int(.38*SR):int(1.5*SR)],'low',2400),S7+9.75,.34,.2)
uf=tepe(suz(oku('ufle'),'high',160));koy(E,uf[int(1.9*SR):int(2.93*SR)],UF-.22,.24,-.05,.03,.2)
# küçük oda yankısı (sadece efektlere)
ir=rng.normal(0,1,(int(.9*SR),2))*np.exp(-np.arange(int(.9*SR))/SR*7.5)[:,None];ir=suz(suz(ir,'low',4200),'high',220);ir/=np.sqrt((ir**2).sum(0));E=E+.13*np.stack([fftconvolve(E[:,c],ir[:,c])[:N] for c in(0,1)],1)
Y=M*.62+E*.9;Y=np.tanh(Y*1.02)/np.tanh(1.02);Y*=np.interp(t,[0,.05,SURE-.35,SURE],[0,1,1,0])[:,None];sf.write(sys.argv[2],Y.astype(np.float32),SR);print('sure',round(SURE,2),'tepe',round(float(np.abs(Y).max()),3))
