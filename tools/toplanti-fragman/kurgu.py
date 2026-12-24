"""Filmin kurgusu: 3B kareler (oda.py) + uygulama çekimleri (cekim.js) → kareler → video.
Kullanım: python kurgu.py <çalışma klasörü> <çıktı.mp4> [--dik] [--t a,b] [--foto 3,12.5 klasör]
Müzik ölçüsü OL=1.8606 sn; müziğin girişi (parçada 59.56 sn) filmde D saniyesine (mesajın tutuştuğu an) denk gelir. Bütün kesmeler ölçü başında."""
import sys,os,json,math,subprocess
import numpy as np,cv2
cv2.setNumThreads(1)
X=os.path.abspath(sys.argv[1])+'/';DIK='--dik' in sys.argv
W,H=(1080,1350) if DIK else (1920,1080);FPS=30
OL=60/129*4;D=22.327
def olcu(n):return D+OL*n
S2,S3,S4,S5,S6,S7,S8,SON=8.0,olcu(4),olcu(9),olcu(12),olcu(16),olcu(21),olcu(27),olcu(32)
BITIS=SON+7.4
cl=lambda x,a=0.,b=1.:max(a,min(b,x))
def ease(t):t=cl(t);return t*t*t*(t*(t*6-15)+10)
def keys(K,t):
    """yumuşak (Hermite) anahtar geçişi; K=[(sn,değerler)]"""
    if t<=K[0][0]:return np.array(K[0][1],float)
    if t>=K[-1][0]:return np.array(K[-1][1],float)
    for i in range(len(K)-1):
        if K[i][0]<=t<=K[i+1][0]:break
    v=lambda j:np.array(K[j][1],float);ti=lambda j:K[j][0]
    def m(j):
        if j<=0 or j>=len(K)-1:return np.zeros_like(v(0))
        return (v(j+1)-v(j-1))/(ti(j+1)-ti(j-1))
    h=ti(i+1)-ti(i);s=(t-ti(i))/h;return (2*s**3-3*s**2+1)*v(i)+(s**3-2*s**2+s)*h*m(i)+(-2*s**3+3*s**2)*v(i+1)+(s**3-s**2)*h*m(i+1)
OB={}
def oku(p):
    if p not in OB:
        if len(OB)>10:OB.pop(next(iter(OB)))
        im=cv2.imread(p)
        if im is None:raise SystemExit('yok: '+p)
        OB[p]=im
    return OB[p]
def tekne(a,t):return cv2.resize(a,(W,H),interpolation=cv2.INTER_LANCZOS4)
# ── gürültü: el kamerası nefesi, film greni ──
def nef(t,k):return sum(math.sin(t*f*6.283+k*p)*a for f,p,a in((.13,1.7,1),(.31,4.1,.45),(.57,2.3,.2)))
_G=[np.random.default_rng(i).normal(0,1,(H//2+64,W//2+64)).astype(np.float32) for i in range(6)]
_G=[cv2.GaussianBlur(cv2.resize(g,(W+128,H+128)),(0,0),.8) for g in _G]
def gren(a,n,g=2.2):
    r=np.random.default_rng(n);y,x=r.integers(0,120,2);G=_G[n%6][y:y+H,x:x+W];L=a.mean(2);return a+(G*g*(.55+.45*np.clip(1-L/255,0,1)))[...,None]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);_V=((xx/W-.5)**2*1.1+(yy/H-.5)**2*1.3)
def kenar(a,k=.75):return a*(1-k*_V[...,None])
def isik(a,k=.18,s=22,e=150): # parlak yerlerin merceğe yayılması
    b=cv2.resize(np.clip(a-e,0,255),(W//4,H//4),interpolation=cv2.INTER_AREA);b=cv2.GaussianBlur(b,(0,0),s/4);return a+cv2.resize(b,(W,H))*k*2.2
# ── 3B çekim: 6 karede bir hesaplandı, arası optik akışla ──
FLOW={}
ADIM=lambda kl:10 if kl in('pasta_oda','pasta_mum','film','pasta') else 6
def ara(kl,f,adim=0,ilk=1):
    adim=adim or ADIM(kl)
    x=(f-ilk)/adim;i=int(math.floor(x));u=x-i;a=oku(f'{X}r/{kl}/{ilk+i*adim:04d}.png')
    if u<1e-3 or not os.path.exists(f'{X}r/{kl}/{ilk+(i+1)*adim:04d}.png'):return a.astype(np.float32)
    b=oku(f'{X}r/{kl}/{ilk+(i+1)*adim:04d}.png')
    kaynak='pasta_oda' if kl=='pasta_mum' else kl;q=(kaynak,i)
    if q not in FLOW:
        if len(FLOW)>2:FLOW.clear()
        g=[cv2.cvtColor(oku(f'{X}r/{kaynak}/{ilk+j*adim:04d}.png'),cv2.COLOR_BGR2GRAY) for j in(i,i+1)];g=[cv2.createCLAHE(3,(8,8)).apply(z) for z in g]
        d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(1);k=lambda z:cv2.GaussianBlur(z,(0,0),6)
        FLOW[q]=(k(d.calc(g[0],g[1],None)),k(d.calc(g[1],g[0],None)))
    F,B=FLOW[q];h,w=a.shape[:2];my,mx=np.mgrid[0:h,0:w].astype(np.float32)
    A=cv2.remap(a,mx-F[...,0]*u,my-F[...,1]*u,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);C=cv2.remap(b,mx-B[...,0]*(1-u),my-B[...,1]*(1-u),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return A.astype(np.float32)*(1-u)+C.astype(np.float32)*u
IZ={}
def iz(kl,f,ad,adim=0,ilk=1):
    adim=adim or ADIM(kl)
    if kl not in IZ:IZ[kl]=json.load(open(f'{X}r/iz_{kl}/iz.json'))
    J=IZ[kl];x=(f-ilk)/adim;i=int(math.floor(x));u=x-i;a=np.array(J[str(ilk+i*adim)][ad],float);b=J.get(str(ilk+(i+1)*adim));return a if b is None else a*(1-u)+np.array(b[ad],float)*u
ODAK=[.5]
def kadraj(a): # 16:9 kare → hedef kadraj (dikte ODAK çevresinden kesilir)
    h,w=a.shape[:2];cw=min(w,h*W/H);x0=cl(ODAK[0]*w-cw/2,0,w-cw);M=np.array([[W/cw,0,-x0*W/cw],[0,W/cw,0]],float);return cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),M
R=np.random.default_rng(7);KAR=[(R.uniform(-.1,1.1),R.uniform(0,1),R.uniform(.35,1)**1.6,R.uniform(0,9)) for _ in range(170)]
def kar(a,mask,t,boy=1.,par=1.): # pencerenin dışındaki kar: odak dışı ışık diskleri
    L=np.zeros((H//2,W//2,3),np.float32);hh,ww=H//2,W//2;bz=H/1080
    for x,y,z,p in KAR:
        v=.055+.10*z;X_=((x+.018*math.sin(t*.8+p)+.012*t*z)%1.2-.1)*ww;Y_=((y+v*t)%1.1-.05)*hh*.75;r=(2.2+7.5*z*z)*boy*bz;al=(.12+.42*z)*(.75 if z>.8 else 1)*par
        cv2.circle(L,(int(X_*16),int(Y_*16)),int(r*16),(235*al,222*al,208*al),-1,cv2.LINE_AA,4)
    L=cv2.GaussianBlur(L,(0,0),1.1);L=cv2.resize(L,(W,H));return a+L*mask[...,None]
# pencerenin dışı: uzaktaki şehrin odak dışı ışıkları (dış düzlemin gerçek izdüşümüne yapışık → kamera kayınca doğru kayar)
_S=np.random.default_rng(21);_RNK=[(70,150,255),(110,185,255),(190,215,235),(235,225,205),(80,95,235),(215,170,90)];ISIK=[(_S.uniform(0,1),.49+abs(_S.normal(0,.10))*(-1 if _S.random()<.5 else 1),_S.uniform(.55,1.25),_RNK[int(_S.choice(6,p=[.34,.26,.16,.10,.07,.07]))],_S.uniform(.25,1),_S.uniform(0,9)) for _ in range(120)]
def disari(kl,f,M,t):
    q=np.float32([pn(M,p) for p in iz(kl,f,'dis')]);T=cv2.getPerspectiveTransform(np.float32([[0,0],[1,0],[1,1],[0,1]]),q);P=cv2.perspectiveTransform(np.float32([[(u,v) for u,v,*_ in ISIK]]),T)[0];uf=cv2.perspectiveTransform(np.float32([[(.5,.50)]]),T)[0,0,1]
    g=np.clip((yy-uf)/H,-1,1)[...,None];L=np.array((46,31,22),np.float32)*(1+.9*np.exp(-(g*3.2)**2))+np.array((10,16,26),np.float32)*np.exp(-(g*4.5)**2);b=np.zeros((H//2,W//2,3),np.float32);olc=np.linalg.norm(q[1]-q[0])/W
    for (x,y),(u,v,r,c,a,ph) in zip(P,ISIK):
        if -80<x<W+80 and -80<y<H+80:
            k=a*(.92+.08*math.sin(t*1.7+ph*9));r=r*30*H/1080*min(1.25,.6+.25*olc);D_=np.zeros_like(b);x0,y0,x1,y1=[int(z) for z in(max(0,x/2-r),max(0,y/2-r),min(W//2,x/2+r+2),min(H//2,y/2+r+2))]
            if x1<=x0 or y1<=y0:continue
            Y,X_=np.mgrid[y0:y1,x0:x1].astype(np.float32);d=np.hypot(X_-x/2,Y-y/2)/(r/2);b[y0:y1,x0:x1]+=(np.clip((1-d)*r/4,0,1)*(.72+.28*np.clip(d,0,1)**4))[...,None]*np.array(c,np.float32)*k*.62
    return L+cv2.resize(cv2.GaussianBlur(b,(0,0),1.3),(W,H))
def pencere(a,kl,f,M,t,mk,boy=1.):
    return kar(a*(1-mk[...,None])+disari(kl,f,M,t)*(.78 if kl=='pasta' else 1)*mk[...,None],mk,t,boy)
def maske(kl,f):
    m=ara(kl+'_maske',f)[...,1]/255;return kadraj(m)[0].astype(np.float32)
# ── telefon: gerçek ekran görüntüsü 3B düzlemde ──
PW,PH=1170,2532
def yuv(w,h,r):
    s=np.zeros((h,w),np.uint8);cv2.rectangle(s,(r,0),(w-r-1,h-1),255,-1);cv2.rectangle(s,(0,r),(w-1,h-r-1),255,-1)
    for x,y in((r,r),(w-r-1,r),(r,h-r-1),(w-r-1,h-r-1)):cv2.circle(s,(x,y),r,255,-1,cv2.LINE_AA)
    return s
BZ=34;TW,TH=PW+2*BZ,PH+2*BZ;_ES=yuv(PW,PH,150);_GS=yuv(TW,TH,184)
def telefon(ekran,t,cx,cy,olc,rx,ry,rz,arka,odak=None,bul=1.):
    """cx,cy: ekranda ortaya gelecek nokta (0..1), olc: telefon genişliği/kare genişliği, açılar derece"""
    T=np.zeros((TH,TW,3),np.uint8);T[:]=(9,8,8);e=cv2.resize(ekran,(PW,PH)) if ekran.shape[1]!=PW else ekran
    m=(_ES/255.)[...,None];T[BZ:BZ+PH,BZ:BZ+PW]=(e*m+np.array((9,8,8))*(1-m)).astype(np.uint8)
    cv2.circle(T,(TW//2,BZ+54),17,(4,4,4),-1,cv2.LINE_AA)
    for k,c in((3,(98,92,88)),(9,(40,37,36))):
        g=cv2.erode(_GS,np.ones((3,3),np.uint8),iterations=k//3);kn=cv2.subtract(cv2.erode(_GS,np.ones((3,3),np.uint8),iterations=max(0,k//3-1)),g);T[kn>60]=c
    s=W*olc/TW;f=2.6*W;a,b,c=[math.radians(v) for v in(rx,ry,rz)]
    Rx=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]);Ry=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]]);Rz=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]]);R_=Rx@Ry@Rz
    src=np.float32([[0,0],[TW,0],[TW,TH],[0,TH]]);P=[]
    for x,y in src:
        v=R_@np.array([(x-BZ-cx*PW)*s,(y-BZ-cy*PH)*s,0]);k=f/(f+v[2]);P.append((W/2+v[0]*k+nef(t,1)*2.2,H/2+v[1]*k+nef(t,2)*2.2))
    P=np.float32(P);M=cv2.getPerspectiveTransform(src,P)
    im=cv2.warpPerspective(T,M,(W,H),flags=cv2.INTER_AREA if s<.9 else cv2.INTER_CUBIC).astype(np.float32);al=cv2.warpPerspective(_GS,M,(W,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255
    # gölge + camdaki yumuşak yansıma
    sh=cv2.GaussianBlur(cv2.warpAffine(al,np.float32([[1,0,18],[0,1,46]]),(W,H)),(0,0),42);o=arka*(1-.72*sh[...,None])
    g=np.clip(1-np.abs((xx-W*.5)*.55+(yy-H*.5)*.8-(W*.42-60*t%(W*3)))/420,0,1)**2*5;im+=g[...,None]*al[...,None]
    o=o*(1-al[...,None])+im*al[...,None]
    if odak is None:odak=.5
    # alan derinliği: odak satırından uzaklaştıkça bulanır (eğimle orantılı)
    n=np.abs(yy/H-odak);q=np.clip((n-.20)/.34,0,1)*min(1.,abs(rx)/18)*bul
    b1=cv2.GaussianBlur(o,(0,0),3.2);b2=cv2.GaussianBlur(o,(0,0),8.5);q=q[...,None];return np.where(q<.5,o*(1-2*q)+b1*2*q,b1*(2-2*q)+b2*(2*q-1))
_AR={}
def arkaplan(t,k=1.):
    if 0 not in _AR:
        a=kadraj(oku(f'{X}r/acilis/0151.png').astype(np.float32))[0];_AR[0]=cv2.GaussianBlur(cv2.resize(a,(W//4,H//4)),(0,0),11)
    M=np.float32([[4*1.12,0,-W*.06+nef(t,3)*9],[0,4*1.12,-H*.06+nef(t,4)*7]]);return cv2.warpAffine(_AR[0],M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*.62*k
def kareNo(kl,t,n0=0,kok='c'):
    n=int(cl(round(t*FPS)+n0,0,99999));k=f'{X}{kok}/{kl}/';p=f'{k}{n:04d}.jpg'
    while not os.path.exists(p) and n>0:n-=1;p=f'{k}{n:04d}.jpg'
    return oku(p)
# ── bilgisayar ekranı: tam kare, yavaş yakınlaşma; (cx,cy) bakılan yer, z yakınlık ──
def ekran(kl,t,K):
    a=kareNo(kl,t,0,'cd' if DIK else 'c');h,w=a.shape[:2];cx,cy,z=keys(K,t);k=max(W/w,H/h)*z;cx=cl(cx,W/k/w/2,1-W/k/w/2);cy=cl(cy,H/k/h/2,1-H/k/h/2)
    M=np.float32([[k,0,W/2-cx*w*k],[0,k,H/2-cy*h*k]]);return cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
def siyah(a,b=10):return np.clip((a-b)*255/(255-b),0,255)
# ── mum alevi ──
def alev(a,p,alt,t,g):
    if g<.01:return a
    u=max(3.,math.hypot(p[0]-alt[0],p[1]-alt[1]));h=u*2.35;w=u*.52;sal=(math.sin(t*2.1)+.6*math.sin(t*5.3+1)+.35*math.sin(t*11.7))*.10;by=alt[1]+u*.18;bx=alt[0]
    r=int(h*2.2);x0,x1,y0,y1=int(max(0,bx-r)),int(min(W,bx+r)),int(max(0,by-r*1.25)),int(min(H,by+r*.4));Y,X_=np.mgrid[y0:y1,x0:x1].astype(np.float32)
    boy=h*(1+.05*math.sin(t*6.1)+.04*math.sin(t*13.3))*(.35+.65*g);v=(by-Y)/boy;c=bx+sal*boy*np.clip(v,0,1.2)**1.8+np.sin(v*5-t*9)*boy*.012*np.clip(v,0,1);vv=np.clip(v,0,1)
    gen=w*1.28*np.sqrt(vv)*np.power(1-vv,.62)*(1+.35*(1-vv));d=np.abs(X_-c)/np.maximum(gen,.6);ic=np.clip((1.12-d)/.42,0,1)*(v>0)*(v<1);ic=cv2.GaussianBlur(ic.astype(np.float32),(0,0),max(.8,u*.055))
    dip=np.clip(1-vv/.24,0,1);cek=np.clip(1-d*1.15,0,1)*np.clip((vv-.10)/.25,0,1)
    R_=ic*(255*(1-.72*dip));Gr=ic*((178+60*cek)*(1-.55*dip));B=ic*((70+135*cek)*(1-dip)+190*dip*.62);F=np.stack([B,Gr,R_],-1)*g
    k=(ic*(.94-.45*dip))[...,None]*g;o=a.copy();o[y0:y1,x0:x1]=o[y0:y1,x0:x1]*(1-k)+F*k*1.06
    rr=np.sqrt((xx-(bx+sal*h*.3))**2+(yy-(by-h*.5))**2);hl=(np.exp(-(rr/(h*1.15))**2)*52+np.exp(-(rr/(h*3.4)))*30)*g;return o+hl[...,None]*np.array((.24,.58,1.),np.float32)
def duman(a,alt,t): # üflendikten sonra ince duman
    if t<=0:return a
    L=np.zeros((H//2,W//2),np.float32);bx,by=alt[0]/2,alt[1]/2;boy=min(1,t/2.2);N=70
    for k in range(2):
        P=[]
        for i in range(N):
            s=i/N*boy;P.append((bx+(math.sin(s*7-t*1.9+k*.9)*26*s+math.sin(s*15-t*2.7+k)*9*s+(t*10)*s*(1 if k else .7))*H/1080,by-6-s*H*.30))
        for i in range(N-1):
            s=i/N;al=(1-s)**1.1*min(1,s*9+.25)*max(0,1-t/4.2)*(.55 if k else .9);cv2.line(L,tuple(int(v*16) for v in P[i]),tuple(int(v*16) for v in P[i+1]),al,1+int(s*6),cv2.LINE_AA,4)
    L=cv2.GaussianBlur(L,(0,0),2.6);return a+cv2.resize(L,(W,H))[...,None]*np.array((128,120,116),np.float32)
def pn(M,p):return(p[0]*1280*M[0,0]+M[0,2],p[1]*720*M[1,1]+M[1,2])
UF=olcu(30)+.12 # mumun üflendiği an
def sahne(t,n):
    if t<S2: # masa
        f=1+t*FPS;a,M=kadraj(ara('acilis',f));a=pencere(a,'acilis',f,M,t,maske('acilis',f));UY=3.35 # telefonun uyandığı an
        k=ease((t-UY)/.28)
        if k<1:
            q=np.float32([pn(M,p) for p in iz('acilis',f,'tel')]);m=np.zeros((H,W),np.float32);cv2.fillConvexPoly(m,q.astype(np.int32),1.,cv2.LINE_AA);m=cv2.GaussianBlur(m,(0,0),2.2)
            s=cv2.GaussianBlur(m,(0,0),60);a=a*(1-(.93*(1-k))*m[...,None])*(1-.16*(1-k)*s[...,None])
        if k>0: # kilit ekranının yazısı: 3B kare 1280 px, ince ayrıntı ekranın asıl görüntüsünden eklenir
            e=oku(X+'ui_kilit.png');h,w=e.shape[:2];q=np.float32([pn(M,p) for p in iz('acilis',f,'tel')]);e=cv2.warpPerspective(e,cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),q),(W,H),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
            m=np.zeros((H,W),np.float32);cv2.fillConvexPoly(m,q.astype(np.int32),1.,cv2.LINE_AA);m=cv2.erode(m,np.ones((9,9)));y=cv2.GaussianBlur(cv2.dilate(np.clip((e.min(2)-165)/50,0,1),np.ones((7,7))),(0,0),2.);d=cv2.GaussianBlur(e,(0,0),.75)-cv2.GaussianBlur(e,(0,0),3.2);a=a+d*(.5*k*m*y)[...,None]  # yalnız açık renk yazılar
        if UY<t<UY+1.5 and (t-UY)%.75<.42:a=cv2.warpAffine(a,np.float32([[1,0,1.6*math.sin(t*190)],[0,1,1.1*math.cos(t*170)]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
        a=isik(a);a=kenar(a);a=a*ease(t/1.8);return gren(a,n)
    if t<S3: # telefon: yanlış grup
        u=t-S2;y=1.0
        K=[(0,(.50,.66,.52,28,-7,-9)),(4.5,(.47,.74,.56,24,-9,-7)),(9.0,(.45,.76,.60,20,-6,-5)),(11.3,(.42,.74,.72,16,-2,-3)),(14.6,(.42,.74,.80,12,3,-1.5)),(16.6,(.44,.78,.64,20,7,3)),(21.9,(.45,.81,.60,24,9,5))]
        if DIK:K=[(a,(min(.5,b[0]+.03),b[1]-.06,b[2]*1.55,*b[3:])) for a,b in K]
        c=keys(K,u);a=telefon(kareNo('telefon',u),t,*c,arkaplan(t),.60 if u<9 else .60-.08*ease((u-9)/2));return gren(kenar(a,.55),n,1.5)
    if t<S4: # gizli grup
        u=t-S3;K=[(0,(.52,.66,.66,22,10,6)),(4.5,(.47,.74,.60,20,4,2)),(9.4,(.49,.80,.57,24,-6,-4))]
        if DIK:K=[(a,(min(.5,b[0]+.02),b[1]-.06,b[2]*1.55,*b[3:])) for a,b in K]
        a=telefon(kareNo('gizli',u),t,*keys(K,u),arkaplan(t),.57);return gren(kenar(a,.55),n,1.5)
    if t<S5: # film gecesi: masadaki bilgisayar
        u=t-S4;f=1+u*FPS;ODAK[0]=.50;a,M=kadraj(ara('film',f));a=pencere(a,'film',f,M,t+30,maske('film',f));q=np.float32([pn(M,p) for p in iz('film',f,'ekran')]);e=kareNo('gorusme',u);h,w=e.shape[:2];T=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),q)
        o=cv2.warpPerspective(cv2.GaussianBlur(e,(0,0),.9),T,(W,H),flags=cv2.INTER_AREA).astype(np.float32);m=cv2.warpPerspective(np.full((h,w),255,np.uint8),T,(W,H)).astype(np.float32)/255;m=cv2.GaussianBlur(m,(0,0),.8)[...,None]
        o=cv2.GaussianBlur(o,(0,0),.7)*.94+3
        ort=e[::16,::16].mean((0,1)).astype(np.float32);gl=cv2.GaussianBlur(m[...,0],(0,0),110)[...,None]*ort*.34;gl[: ]*=(np.clip((yy/H-.45)*3,0.25,1))[...,None]
        a=(a+gl)*(1-m)+o*m;ODAK[0]=.5;return gren(kenar(isik(a,.14)),n)
    if t<S6:
        u=t-S4;K=[(5.5,(.5,.5,1.0)),(13.1,(.5,.5,1.045))]
        if DIK:K=[(5.5,(.5,.5,1.0)),(13.1,(.5,.5,1.035))]
        return gren(kenar(ekran('gorusme',u,K),.25),n,1.)
    if t<S7: # saat ilerliyor, hava değişiyor
        i=int((t-S6)/OL+1e-6);i=min(4,i);u=t-S6-i*OL;g=(t-S6)/(S7-S6);z=1.18+.30*g;K=[(0,(.30,.80,z)),(9,(.30,.80,z))]
        if DIK:K=[(0,(.36,.85,1+.12*g))]*2
        return gren(kenar(siyah(ekran(f'hava{i}',u,[(0,K[0][1]),(9,K[0][1])]),4),.3),n,1.)
    if t<S8: # gece yarısı
        u=t-S7;K=[(0,(.45,.55,1.0)),(3.2,(.40,.62,1.10)),(7.6,(.27,.86,1.55)),(11.4,(.25,.95,1.85))]
        if DIK:K=[(0,(.5,.55,1.0)),(3.2,(.42,.7,1.05)),(7.6,(.34,.9,1.22)),(11.4,(.33,1,1.32))]
        return gren(kenar(isik(siyah(ekran('dogum',u,K),8),.45,40,70),.3),n,1.)
    if t<SON: # pasta
        u=t-S8;f=min(270,1+u*FPS);ODAK[0]=.47;o,M=kadraj(ara('pasta_oda',f));mk=maske('pasta',f);o=pencere(o,'pasta',f,M,t+60,mk,1.1);mu=kadraj(ara('pasta_mum',f))[0]*(1-mk[...,None]);p=pn(M,iz('pasta',f,'alev'));al=pn(M,iz('pasta',f,'alt'))
        d=t-UF;g=1. if d<0 else math.exp(-d*16);g*=1-.35*max(0,math.sin((d+.35)*24))*(1 if -.35<d<0 else 0)
        ti=1+.05*math.sin(t*6.1)+.04*math.sin(t*13.3)+.025*math.sin(t*21);s=1-.30*ease(d/.5)
        a=255*(np.clip(o/255,0,1)**2.2*s+np.clip(mu/255,0,1)**2.2*1.15*ti*g)**(1/2.2);a=alev(a,p,al,t,g);a=duman(a,al,d);a=kenar(isik(a,.16));a*=1-ease((t-SON+1.35)/1.3);ODAK[0]=.5;return gren(a,n)
    # kapanış: işaret + ad
    u=t-SON;L=cv2.imread(X+('logo_dik.png' if DIK else 'logo.png'),cv2.IMREAD_UNCHANGED).astype(np.float32);k=ease(u/1.7);z=(1.045-.045*ease(u/3.2)+.006*u/7)*(W/1920 if not DIK else .84);h,w=L.shape[:2];M=np.float32([[z,0,W/2-w*z/2],[0,z,H/2-h*z/2]]);A=cv2.warpAffine(L,M,(W,H),flags=cv2.INTER_AREA)
    if k<1:A=cv2.GaussianBlur(A,(0,0),.1+9*(1-k))
    al=A[...,3:]/255*k;bg=np.exp(-(((xx/W-.5)*1.7)**2+((yy/H-.47)*1.5)**2)*5)[...,None]*np.array((30,22,17),np.float32)*k+np.array((9,7,6),np.float32)
    a=bg*(1-al)+A[...,:3]*al;return gren(np.clip(a,0,255),n,1.2) # sonda kararmaz: logo son kartın (düğmelerin) arkasında kalır
def yaz(a):return np.clip(a,0,255).astype(np.uint8)
def dilim(q):
    a,b,p=q;pr=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p','-threads','1',p],stdin=subprocess.PIPE)
    for n in range(a,b):pr.stdin.write(yaz(sahne(n/FPS,n)).tobytes())
    pr.stdin.close();pr.wait();return p
if __name__=='__main__':
    if '--foto' in sys.argv:
        i=sys.argv.index('--foto');os.makedirs(sys.argv[i+2],exist_ok=True)
        for s in sys.argv[i+1].split(','):cv2.imwrite(f'{sys.argv[i+2]}/{float(s):06.2f}.jpg',yaz(sahne(float(s),int(float(s)*FPS))))
        sys.exit()
    from multiprocessing import Pool
    A,B=0,int(BITIS*FPS)
    if '--t' in sys.argv:a,b=sys.argv[sys.argv.index('--t')+1].split(',');A,B=int(float(a)*FPS),int(float(b)*FPS)
    ad=max(30,(B-A)//24);Q=[(i,min(B,i+ad),f'{X}parca{"d" if DIK else ""}_{A}_{i:05d}.mp4') for i in range(A,B,ad)]
    with Pool(4) as P:L=P.map(dilim,Q,chunksize=1)
    open(X+f'liste{"d" if DIK else ""}_{A}.txt','w').write(''.join(f"file '{p}'\n" for p in L));subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',X+f'liste{"d" if DIK else ""}_{A}.txt','-c','copy',sys.argv[2]],check=True)
    for p in L:os.remove(p)
