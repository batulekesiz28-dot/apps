"""Google YAMNet (.h5, Apache 2.0) → apps/toplanti/vendor/film/kulak.bin — “Gecenin filmi” kahkaha/bağırış kulağı.
Kullanım: python3 model.py yamnet.h5 çıktı.bin   (pip: h5py numpy) · Model: https://storage.googleapis.com/audioset/yamnet.h5
Ağı kamera arka planının motoru çalıştırır (tools/toplanti-zemin/zemin.c; işlem tablosu onun model.py'siyle aynı). 521 sınıftan yalnız SINIF kalır.
Dosya: u32 [sihir 'KULK', parça sayısı, başlık+işlem tablosu bayt] · motorun başlığı ve işlem tablosu · parçalar: u32 [tür, sayı, boy] + veri
  tür 0: f16 olduğu gibi · tür 1: sayı = panel (8 çıkış), boy = panel başına i8; önce panel*8 f32 ölçek, sonra i8 ağırlık [panel][…][8]. film-kulak.js motorun istediği f16'ya açar."""
import sys,h5py,numpy as np
SINIF=[13,15,16,17,18,14,6,8,9,11,61,10,0,19,42,24]  # kahkaha×6 (Laughter,Giggle,Snicker,Belly,Chuckle,Baby) · bağırış×6 (Shout,Whoop,Yell,Scream,Cheer,Children) · konuşma, ağlama, öksürük, şarkı
f=h5py.File(sys.argv[1]);D={}
f.visititems(lambda n,o:D.__setitem__(n.split('/')[-1] if n.count('/')<2 else '/'.join(n.split('/')[len(n.split('/'))//2:]),np.array(o)) if hasattr(o,'shape') else None)
g=lambda s:next(v for k,v in D.items() if k.endswith(s))
def bn(ad,cksiz):  # evrişim + toplu düzgeleme tek katmana iner
    b,m,v=(g(f'{ad}/bn/{x}:0') for x in('beta','moving_mean','moving_variance'));s=1/np.sqrt(v+1e-4);return s,b-m*s
DEF=[(2,32),(1,64),(2,128),(1,128),(2,256),(1,256),(2,512),(1,512),(1,512),(1,512),(1,512),(1,512),(2,1024),(1,1024)]
P=[];nw=0;R=[]
def f16(a):
    global nw;P.append((0,a.size,0,np.float16(a.ravel()).tobytes()));p=nw;nw+=a.size;return p
def konv(w,b):  # w [kh,kw,ic,oc] → 8'li paneller
    global nw;kh,kw,ic,oc=w.shape;n=(oc+7)//8;q=np.zeros((kh,kw,ic,n*8),np.float32);q[...,:oc]=w;q=q.reshape(kh,kw,ic,n,8).transpose(3,0,1,2,4)
    bb=np.zeros(n*8,np.float32);bb[:oc]=b;p=nw
    if kh>1:nw+=q.size;P.append((0,q.size,0,np.float16(q.ravel()).tobytes()))
    else:
        s=np.abs(q).max(axis=(1,2,3))/127;s[s==0]=1;i=np.round(q/s[:,None,None,None,:]).astype(np.int8);nw+=q.size;P.append((1,n,q.size//n,np.float32(s).ravel().tobytes()+i.tobytes()))
    f16(bb);return p
A=[0,96*64*32+64];AL=2*A[1]  # iki alan sırayla: a → y → a …
def op(t,a,y,i,o,k=1,s=1,w=-1):
    pad=lambda n,m:max((m-1)*s+k-n,0)//2
    R.append([t,A[a],-1,A[y],*i,*o,k,k,s,pad(i[0],o[0]),pad(i[1],o[1]),w])
h,w_,c=96,64,1;a=0
for n,(s,oc) in enumerate(DEF,1):
    o=(-(-h//s),-(-w_//s))
    if n==1:
        z,b=bn('layer1/conv',0);p=konv(g('layer1/conv/kernel:0')*z,b);op(1,a,1-a,(h,w_,c),(*o,oc),3,s,p);a=1-a;op(3,a,a,(*o,oc),(*o,oc))
    else:
        z,b=bn(f'layer{n}/depthwise_conv',0);k=g(f'layer{n}/depthwise_conv/depthwise_kernel:0')[...,0]*z;p=f16(k);f16(b);op(2,a,1-a,(h,w_,c),(*o,c),3,s,p);a=1-a;op(3,a,a,(*o,c),(*o,c))
        z,b=bn(f'layer{n}/pointwise_conv',0);p=konv(g(f'layer{n}/pointwise_conv/kernel:0')*z,b);op(1,a,1-a,(*o,c),(*o,oc),1,1,p);a=1-a;op(3,a,a,(*o,oc),(*o,oc))
    h,w_,c=*o,oc
op(6,a,1-a,(h,w_,c),(1,1,c));a=1-a
p=konv(g('logits/kernel:0')[:,SINIF][None,None],g('logits/bias:0')[SINIF]);op(1,a,1-a,(1,1,c),(1,1,len(SINIF)),1,1,p);a=1-a;op(5,a,a,(1,1,len(SINIF)),(1,1,len(SINIF)))
T=np.array([0x4e4d455a,len(R),AL,nw,96,64,A[0],A[a]],np.uint32).tobytes()+np.array(R,np.int32).tobytes()
with open(sys.argv[2],'wb') as y:
    y.write(np.array([0x4b4c554b,len(P),len(T)],np.uint32).tobytes()+T)
    for t,n,b,d in P:y.write(np.array([t,n,b],np.uint32).tobytes()+d+bytes(-len(d)%4))
print(len(R),'işlem ·',nw,'ağırlık ·',AL*4//1024,'KB alan')
