# Toplantı mini karakteri: kullanıcının resmindeki karakterden (resim.png) kesilmiş
# kaynak.png'den poz kareleri üretir → apps/toplanti/pet-hero.png
# Çalıştır: python3 tools/pet-hero/make.py   (PIL + numpy)
# Satır 0: gövde (duruş, yürü A, yürü B, oturuş, el sallama)
# Satır 1: atkı ucu (normal, yukarı, aşağı, dalga)   Satır 2: göz (kapalı, mutlu)
import os,json,numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))
S=np.asarray(Image.open(os.path.join(D,'kaynak.png')).convert('RGBA')).astype(np.float32)
H,W,_=S.shape
FW,FH,OX,OY=270,280,15,20      # tam çözünürlük kare; kaynak (OX,OY)'ye konur
GY=240                         # kaynakta yer çizgisi (ayak tabanı)
# alt: ayak blokları dışındaki gölge kanatlarını at
S[GY+1:]=0
foot=np.zeros((H,W),bool);foot[229:GY+1,48:81]=True;foot[229:GY+1,98:131]=True
S[229:GY+1][~foot[229:GY+1]]=0
TX=149                         # atkı ucu bu sütundan sağda
tail=S.copy();tail[:,:TX]=0;tail[:140]=0;tail[210:]=0
body=S.copy();body[140:210,TX:]=0
def blank():return np.zeros((FH,FW,4),np.float32)
def paste(dst,src,dx=0,dy=0,mask=None):
    s=src if mask is None else src*mask[...,None]
    y0,x0=OY+dy,OX+dx
    sy0,sx0=max(0,-y0),max(0,-x0);y0,x0=max(0,y0),max(0,x0)
    h=min(H-sy0,FH-y0);w=min(W-sx0,FW-x0);s=s[sy0:sy0+h,sx0:sx0+w]
    sub=dst[y0:y0+h,x0:x0+w];a=s[...,3:4]/255
    sub[...,:3]=s[...,:3]*a+sub[...,:3]*(1-a);sub[...,3:4]=np.maximum(sub[...,3:4],s[...,3:4])
LG=214                         # bacak sınırı
up=np.zeros((H,W),bool);up[:LG]=True
lo_l=np.zeros((H,W),bool);lo_l[LG:,:89]=True
lo_r=np.zeros((H,W),bool);lo_r[LG:,89:]=True
F=[]
f=blank();paste(f,body);F.append(f)                                       # 0 duruş
for a,b in ((lo_l,lo_r),(lo_r,lo_l)):                                     # 1-2 yürü
    f=blank();paste(f,body,0,0,b|((np.arange(H)[:,None]>=LG-5)&(np.arange(H)[:,None]<LG)&(b[LG:LG+1,:])));paste(f,body,0,-9,a);paste(f,body,0,-3,up);F.append(f)
# 3 oturuş: bacaklar yok, gövde iner, ayaklar iki yana
f=blank();fl=np.zeros((H,W),bool);fl[229:GY+1,48:81]=True;fr=np.zeros((H,W),bool);fr[229:GY+1,98:131]=True
paste(f,body,-9,0,fl);paste(f,body,9,0,fr);paste(f,body,0,17,up);F.append(f)
# 4 el sallama: soldaki el kalkar
wv=body.copy()
hand=S[172:207,27:57].copy()
coat=np.median(S[186:196,58:66].reshape(-1,4),0)
R=wv[176:205,30:56];lum=R[...,:3]@np.array([.3,.59,.11],np.float32)
R[(lum>95)&(R[...,3]>0)]=coat
wv[179:203,37:53]=coat
f=blank();paste(f,wv)
arm=np.zeros((FH,FW,4),np.float32);ol=np.array([20,13,21,255],np.float32)
sx,sy,ex,ey=OX+44,OY+170,OX+8,OY+148                                       # omuz → bilek (kare koordinatı)
for i in range(41):
    t=i/40;x=int(round(sx+(ex-sx)*t));y=int(round(sy+(ey-sy)*t))
    arm[y-6:y+7,x-6:x+7]=np.where(arm[y-6:y+7,x-6:x+7,3:4]>0,arm[y-6:y+7,x-6:x+7],ol)
for i in range(41):
    t=i/40;x=int(round(sx+(ex-sx)*t));y=int(round(sy+(ey-sy)*t))
    arm[y-4:y+5,x-4:x+5]=coat
a3=arm[...,3:4]/255;f[...,:3]=arm[...,:3]*a3+f[...,:3]*(1-a3);f[...,3:4]=np.maximum(f[...,3:4],arm[...,3:4])
hb=hand;hy,hx=OY+148-hb.shape[0]+6,OX+8-hb.shape[1]//2
sub=f[hy:hy+hb.shape[0],hx:hx+hb.shape[1]];a3=hb[...,3:4]/255;sub[...,:3]=hb[...,:3]*a3+sub[...,:3]*(1-a3);sub[...,3:4]=np.maximum(sub[...,3:4],hb[...,3:4])
F.append(f)
# atkı ucu kareleri (pivot TX,158)
def rot(img,deg,shear=0):
    im=Image.fromarray(np.clip(img,0,255).astype('uint8'),'RGBA')
    if shear:im=im.transform(im.size,Image.AFFINE,(1,0,0,shear,1,-shear*165),Image.BICUBIC)
    return np.asarray(im.rotate(deg,Image.BICUBIC,center=(TX,165))).astype(np.float32)
T=[]
for deg,sh in ((0,0),(14,0),(-12,0),(4,.18)):
    f=blank();paste(f,rot(tail,deg,sh));T.append(f)
# gözler: deri rengiyle kapat, çizgi çiz
def skin(y):return np.median(S[y,84:93].reshape(-1,4),0)
EYE=np.median(S[108:116,64:69].reshape(-1,4),0)
def eyes(kind):
    e=np.zeros((H,W,4),np.float32)
    for x0,x1 in ((59,75),(102,117)):
        for y in range(100,124):e[y,x0:x1]=skin(y)
        w=x1-x0;c=(x0+x1)//2
        if kind=='cl':e[115:119,x0+1:x1-1]=EYE;e[112:115,x0:x0+3]=EYE;e[112:115,x1-3:x1]=EYE
        else:e[109:113,c-4:c+4]=EYE;e[112:116,x0+1:x0+5]=EYE;e[112:116,x1-5:x1-1]=EYE;e[115:118,x0:x0+3]=EYE;e[115:118,x1-3:x1]=EYE
    f=blank();paste(f,e);return f
E=[eyes('cl'),eyes('hap')]
# kâğıt: 5 sütun × 3 satır, yarım çözünürlük
K=2;fw,fh=FW//K,FH//K
sheet=Image.new('RGBA',(fw*5,fh*3))
def put(arr,i,j):
    im=Image.fromarray(np.clip(arr,0,255).astype('uint8'),'RGBA')
    # yarı saydam kenarları bozmamak için önceden çarpılmış küçült
    a=np.asarray(im).astype(np.float32);a[...,:3]*=a[...,3:4]/255
    s=Image.fromarray(np.clip(a,0,255).astype('uint8'),'RGBA').resize((fw,fh),Image.LANCZOS)
    b=np.asarray(s).astype(np.float32);al=np.maximum(b[...,3:4],1);b[...,:3]=np.clip(b[...,:3]*255/al,0,255)
    sheet.paste(Image.fromarray(b.astype('uint8'),'RGBA'),(i*fw,j*fh))
for i,f in enumerate(F):put(f,i,0)
for i,f in enumerate(T):put(f,i,1)
for i,f in enumerate(E):put(f,i,2)
out=os.path.join(D,'..','..','apps','toplanti','pet-hero.png')
sheet.save(out,optimize=True)
# boy: saç tepesi → yer
ys=np.where(S[...,3].max(1)>128)[0]
print(json.dumps({'fw':fw,'fh':fh,'ax':(OX+89)/K,'ay':(OY+GY+1)/K,'h':(GY+1-ys[0])/K,'cx':89}),os.path.getsize(out))
