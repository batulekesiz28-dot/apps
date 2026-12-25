"""Filmin sesi: müzik (Peter Fancher – Your Redemption Is Nigh, CC BY-NC 3.0, tam 120 vuruş) + gerçek kayıtlar (freesound, CC0; FSD50K) + gerçek konuşmalar (Common Voice tr, CC0).
python ses.py <müzik.wav> <ses klasörü> <konuşma klasörü> <çıktı.wav>  — zamanlar film saniyesi, cekimler.js ile aynı"""
import sys,subprocess,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly,fftconvolve
from scipy.ndimage import maximum_filter1d,uniform_filter1d
SR=48000;SURE=96;N=SURE*SR;t=np.arange(N)/SR;rng=np.random.default_rng(5);M,E,V,R=(np.zeros((N,2)) for _ in range(4)) # müzik, efekt, söz, yankıya giden
def oku(f):
    y,sr=sf.read(f,always_2d=True)
    if sr!=SR:g=np.gcd(SR,sr);y=resample_poly(y,SR//g,sr//g,axis=0)
    return np.repeat(y,2,1) if y.shape[1]==1 else y[:,:2]
sz=lambda y,tip,f:sosfilt(butter(2,f,tip,fs=SR,output='sos'),y,axis=0)
db=lambda x:10**(x/20);tepe=lambda y:y/(np.abs(y).max()+1e-9)
def koy(K,y,s,g=0.,pan=0.,gir=.003,cik=.03,yan=None):
    y=y.copy();a,b=max(1,int(gir*SR)),max(1,int(cik*SR));y[:a]*=np.sin(np.linspace(0,np.pi/2,a))[:,None];y[-b:]*=np.cos(np.linspace(0,np.pi/2,b))[:,None];i=int(round(s*SR))
    if i<0:y=y[-i:];i=0
    n=min(len(y),N-i)
    if n>0:
        q=y[:n]*db(g)*np.array([min(1,1-pan),min(1,1+pan)]);K[i:i+n]+=q
        if yan is not None:R[i:i+n]+=q*db(yan)
def hiz(y,k):n=int(len(y)/k);x=np.linspace(0,len(y)-1,n);return np.stack([np.interp(x,np.arange(len(y)),y[:,c]) for c in(0,1)],1)
u=np.arange(int(2.6*SR))/SR;ir=rng.normal(0,1,(len(u),2))*np.exp(-u*2.4)[:,None];ir=sz(sz(ir,'low',5200),'high',180);ir[:int(.018*SR)]=0;ir/=np.sqrt((ir**2).sum(0))
yanki=lambda y:np.stack([fftconvolve(y[:,c],ir[:,c])[:len(y)] for c in(0,1)],1)
# ── müzik: (film sn, parça sn, uzunluk). Ekler hep ölçü başında
mu=oku(sys.argv[1]);X=.012
for f,s,l in((3,8,40),(43,72,8),(56,82,8),(64,138,12),(76,158,20)):
    y=mu[int((s-X)*SR):int((s+l+X)*SR)];koy(M,y,f-X,0,0,.8 if f==3 else X*2,X*2 if f<76 else 1.2)
# sert tizleri yumuşat, altı biraz doldur
M=M-.30*sosfiltfilt(butter(2,[3200,7500],'band',fs=SR,output='sos'),M,axis=0);M+=.08*sz(M,'low',95)
M*=db(np.interp(t,[0,3,6,10.9,11,43,43.1,50.9,51,56,71.9,72.2,76,84,84.3,92,93.4,96],[4,4,4,3,-1,-1,-2,-.5,0,0,0,1,0,0,1,1,-9,-12]))[:,None]
M[int(50.985*SR):int(55.98*SR)]=0
# ── gerçek kayıtlar
S=sys.argv[2]+'/';o=lambda n:tepe(oku(f'{S}{n}.wav'));tit,pat,dus,yel,isl,wa,wb,wh,cak,kib,ates,yag,kar_,kapi=(o(n) for n in(369839,430977,361592,425701,60002,425704,425694,395264,378644,398448,386379,398737,413854,406197))
k=lambda y,a,b:y[int(a*SR):int(b*SR)]
# titreşim: kaydın ilk vuruşu + masadan gelen alçak uğultu
e=np.sqrt(uniform_filter1d((tit**2).mean(1),int(.02*SR)));p0=int(np.argmax(e>e.max()*.35)) if (e>e.max()*.35).any() else 0;tv=tepe(tit[max(0,p0-400):p0+int(.42*SR)])
def titre(s,g=-15,n=.42):
    w=np.arange(int(n*SR))/SR;b=np.sin(2*np.pi*172*w)*(.6+.4*np.sign(np.sin(2*np.pi*43*w)))*np.minimum(1,w*60)*np.minimum(1,(n-w)*40);koy(E,sz(np.stack([b,b],1),'low',900),s,g-4,.08,yan=-14);koy(E,tv,s,g,.08,yan=-14)
def bum(s,g=-7,h=1.,alt=-9):koy(E,hiz(pat,h),s-.004,g,0,.001,.6,yan=-12);koy(E,k(dus,.19,1.6),s,alt,0,.002,.9)
def vin(s,g=-16,pan=0,y=None):
    y=wa if y is None else y;e=np.argmax(uniform_filter1d((y**2).mean(1),2000))/SR;koy(E,y[:int(1.1*SR)],s-e,g,pan,.01,.2,yan=-16)
def ters(s,g=-12,l=1.8):y=pat[:int(l*SR)][::-1]*np.linspace(0,1,int(l*SR))[:,None]**1.5;koy(E,sz(y,'high',120),s-l,g,0,.2,.004)
# 0–11 gece
oda=sz(rng.normal(0,1,(N,2)),'low',220);oda=tepe(sz(oda,'low',400));E+=oda*db(-39)*np.interp(t,[0,.6,10.9,11],[0,1,1,0])[:,None];koy(E,k(kar_,1,11),.2,-30,0,1.5,.3)
for s in(.9,2.6):titre(s)
for s in(5.02,5.94,7.19):titre(s,-20,.2)
for s in(8.05,8.75,9.45):titre(s,-13,.45)
koy(E,k(yel,.1,2.2),8.95,-17,0,.5,.05);ters(11,-13,1.6)
# 11–43: her yeni dünya bir vuruş
for s,g in((11,-5),(15,-11),(19,-9),(23,-13),(27,-12),(31,-9),(35,-11),(39,-11)):bum(s,g,1,g-1)
for s,p in((13,.3),(17.25,-.2),(21.25,.2),(25,-.3),(29,.3),(33.25,-.2),(41,.2)):vin(s,-19,p)
for s,p in((36,-.3),(37,.3),(38,-.2)):vin(s,-17,p,wb)
koy(E,k(kar_,2,6.2),15,-15,0,.3,.4) # rüzgâr
w=sz(sz(rng.normal(0,1,(int(4*SR),2)),'low',110),'low',160);koy(E,tepe(w)*np.linspace(.2,1,len(w))[:,None]**1.6,19,-11,0,.2,.05) # kara delik uğultusu
koy(E,k(cak,.45,1.0),23.25,-11,.1,yan=-16);koy(E,ates,23.72,-17,.1,.01,.2);koy(E,kib,25.0,-6,0,.01,.2);koy(E,k(ates,0,.7),25.3,-14,-.2,.05,.3)
koy(E,k(yag,2,6.2),27,-10,0,.08,.15)
# 43–51 gürültü: aynı kayıt büyüyor, tam tıklamada kesiliyor
D=sys.argv[3]+'/';f32=lambda n:np.fromfile(D+n,np.float32).astype(float);ham,tem=f32('ham.f32'),f32('temiz.f32')[int(.059*SR):]
gr=oku(D+'g212182.wav');gr=gr/np.sqrt((gr**2).mean());n=int(8*SR);y=np.tile(gr,(1+n//len(gr),1))[:n];y=y*db(np.linspace(-38,-17,n))[:,None];koy(E,y,43,0,0,.5,.004)
i0=int((51-2.75)*SR);h=ham[:int(2.75*SR)]*db(-6);V[i0:i0+len(h)]+=np.stack([h,h],1)*np.minimum(1,np.arange(len(h))/SR/1.2)[:,None]
for s in(43,46.5):vin(s,-20)
for j in range(8):koy(E,k(dus,.19,.5),47+j*.5,-19+j*1.1,0,.002,.2) # nabız
ters(51,-10,2)
# 51: tık — sonra hiçbir şey, sadece bir insan sesi
q=np.arange(int(.03*SR))/SR;ti=np.sin(6.2832*1900*q)*np.exp(-q*420)+.6*rng.normal(0,1,len(q))*np.exp(-q*700);koy(E,np.stack([ti,ti],1),51,-13,0,.0005,.004);koy(E,np.stack([ti,ti],1),51.09,-20,0,.0005,.004)
def soz(y,s,g,yan=-18,pan=0):y=y/np.sqrt((y[np.abs(y)>np.abs(y).max()*.08]**2).mean());koy(V,np.stack([y,y],1),s,g,pan,.01,.06,yan)
def kv(n):
    y=oku(f'{D}k{n}.wav').mean(1);y=sosfiltfilt(butter(2,85,'high',fs=SR,output='sos'),y);e=np.sqrt(uniform_filter1d(y**2,960));a=np.where(e>e.max()*.07)[0];return y[max(0,a[0]-1200):a[-1]+4000]
soz(tem[int(3.3*SR):int(4.75*SR)],51.75,-17)      # "Duyuyor musunuz?" uygulamanın kendi temizlediği ses
soz(kv(4865),9.85,-16,-14)                        # "Herkes bekliyor."
soz(kv(5969),53.75,-17,-14)                       # "Tamam, işte başlıyoruz."
soz(kv(1581),73.1,-14,-14)                        # "Seni görmek ne güzel."
ters(56,-7,.9)
for ad,s in(('sincap',37.15),('canavar',64.1)):koy(E,sz((lambda y:np.stack([y,y],1)/np.sqrt((y[:SR]**2).mean()))(f32(f'vox_{ad}.f32')[:int(1.0*SR)]),'high',120),s,-19,0,.005,.12,yan=-18) # ses değiştirici
# 56–84
bum(56,-3,.92,-4);koy(E,k(yel,.1,3),56,-13,0,.01,.6)
for j in range(6):vin(57+j*.5,-20 if j else -17,(-.3,.3)[j%2],wb)
bum(60,-12,1.1,-12)
for j in range(8):koy(E,wh,60+j*.25,-22,(-.4,.4)[j%2],.002,.1)
for j in range(8):bum(62+j,-14 if j%2 else -11,1.15,-14);vin(62+j,-21,(-.3,.3)[j%2],wb)
koy(E,kib,63,-9,0,.01,.2);koy(E,ates,63.05,-15,0,.02,.2);vin(70,-15);ters(72,-14,1.2)
bum(76,-6,1,-7)
for j in range(1,8):koy(E,k(pat,0,.6),76+j*.5,-15,(-.25,.25)[j%2],.001,.3);koy(E,wh,76+j*.5,-20,(-.4,.4)[j%2],.002,.1)
bum(80,-6,1,-7);koy(E,k(yel,.1,3.4),80,-13,0,.4,.8);ters(84,-8,2)
# 84 başlık: tok kapanış + deniz fenerinin dönüşü
bum(84,-3,.8,-3);koy(E,sz(kapi,'low',900),84,-13,0,.001,1,yan=-6)
for s,p in((85.6,-.4),(88.6,.4)):koy(E,hiz(yel,.8)[:int(3*SR)],s,-23,p,.6,1)
for s in(92.1,92.8):titre(s,-13,.45)
# ── birleştir: söz varken müzik iner, müzik + efekt aynı sıkıştırmadan geçer
z=np.sqrt(np.maximum(0,uniform_filter1d((V**2).mean(1),int(.12*SR))));z=uniform_filter1d(maximum_filter1d(np.clip(z/.03,0,1),int(.25*SR)),int(.2*SR));kis=np.where((t>43)&(t<51),0,z);M*=db(-10*kis)[:,None]
Y=yanki(R)*.9;x=M+E*.95+V+Y
s0,s1=int(51.16*SR),int(55.1*SR);x[s0:s1]=(V+Y*.7)[s0:s1]+oda[s0:s1]*db(-52) # tam sessizlik
def lufs(a):sf.write(sys.argv[4],a,SR);r=subprocess.run(['ffmpeg','-hide_banner','-i',sys.argv[4],'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;return float(r.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
def sinir(a,c=.89):
    p=maximum_filter1d(np.abs(a).max(1),int(.004*SR));g=np.minimum(1,c/(p+1e-9));g=-maximum_filter1d(-g,int(.004*SR));return a*uniform_filter1d(g,int(.003*SR))[:,None]
for _ in range(3):L=lufs(sinir(x));print('LUFS',L);x*=db(-15-L)
x=sinir(x);x[-int(.3*SR):]*=np.linspace(1,0,int(.3*SR))[:,None];sf.write(sys.argv[4],np.clip(x,-1,1),SR,subtype='PCM_16')
for a in range(0,96,4):print(a,'%.1f'%(20*np.log10(np.sqrt((x[a*SR:(a+4)*SR]**2).mean())+1e-9)),end=' | ')

if '-d' in sys.argv:
    for ad,K in(('müzik',M),('efekt',E),('söz',V),('yankı',Y)):print('\n'+ad,' '.join('%d:%.0f'%(a,20*np.log10(np.sqrt((K[a*SR:(a+2)*SR]**2).mean())+1e-6)) for a in range(0,96,2)))
    b=lambda K,a,c:np.sqrt((sosfilt(butter(3,[300,4000],'band',fs=SR,output='sos'),K[int(a*SR):int(c*SR)].mean(1))**2).mean())
    for ad,a,c in(('Herkes bekliyor',9.95,10.8),('gürültüde',48.9,50.2),('Duyuyor musunuz',51.8,52.7),('başlıyoruz',53.8,55.1),('görmek ne güzel',73.2,74.2)):print('\n',ad,'söz/arka %.1f dB'%(20*np.log10(b(V,a,c)/(b((M+E*.95)*(0 if 51.2<a<55 else 1),a,c)+1e-5))))
