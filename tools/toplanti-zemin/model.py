"""Google MediaPipe Selfie Segmenter (.tflite, Apache 2.0) → apps/toplanti/vendor/zemin/model.bin
Kullanım: python3 model.py selfie_segmenter.tflite çıktı.bin   (pip: tflite numpy)
Model: https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite
Dosya: u32 [sihir, işlem sayısı, çalışma alanı (float), ağırlık sayısı, girişH, girişW, giriş yeri, çıkış yeri] · işlem başına 16 i32 · f16 ağırlıklar
İşlem: [tür, a, b, çıkış, gH, gW, gC, çH, çW, çC, kH, kW, adım, doluÜst, doluSol, ağırlık]  (yerler float cinsinden; ağırlık: çekirdek, ardından yanlılık)"""
import sys,numpy as np,tflite
B=open(sys.argv[1],'rb').read();M=tflite.Model.GetRootAs(B,0);G=M.Subgraphs(0)
BO=tflite.BuiltinOperator
NM={v:k for k,v in vars(BO).items() if isinstance(v,int) and not k.startswith('_')}
def shp(t):
    s=[int(x) for x in G.Tensors(t).ShapeAsNumpy()] if G.Tensors(t).ShapeLength() else [];return s
def raw(t):
    T=G.Tensors(t);b=M.Buffers(T.Buffer());
    if b.DataLength()==0:return None
    d={0:np.float32,1:np.float16,2:np.int32}[T.Type()];return np.frombuffer(b.DataAsNumpy().tobytes(),d).reshape(shp(t))
def opt(o,C):
    x=C();t=o.BuiltinOptions();x.Init(t.Bytes,t.Pos);return x
alias={};K={};ops=[]
for i in range(G.OperatorsLength()):
    o=G.Operators(i);c=M.OperatorCodes(o.OpcodeIndex());cu=c.CustomCode();n=cu.decode() if cu else NM[max(c.BuiltinCode(),c.DeprecatedBuiltinCode())]
    I=[int(x) for x in o.InputsAsNumpy()];O=int(o.OutputsAsNumpy()[0])
    if n=='DEQUANTIZE':K[O]=raw(I[0]).astype(np.float32);continue
    ops.append((n,I,O,o))
def k(t):
    return K[t] if t in K else raw(t)
W=[];nw=0
def add(*A):
    global nw;p=nw
    for a in A:W.append(np.asarray(a,np.float32).ravel());nw+=a.size
    return p
def pad(i,o,ks,s):return max((o-1)*s+ks-i,0)//2
T=dict(CONV_2D=1,DEPTHWISE_CONV_2D=2,RELU=3,HARD_SWISH=4,LOGISTIC=5,MEAN=6,AVERAGE_POOL_2D=6,MUL=7,ADD=8,RESIZE_BILINEAR=9,Convolution2DTransposeBias=10)
# çalışma alanı: tensör ömrüne göre yer paylaştır
born={int(G.Inputs(0)):-1};die={}
for i,(n,I,O,o) in enumerate(ops):
    born[O]=i
    for t in I:
        if t>=0 and t not in K and raw(t) is None:die[t]=i
out=int(G.Outputs(0));die[out]=len(ops)
size=lambda t:(int(np.prod(shp(t)))+15)//16*16
off={};top=0
for t in sorted(born,key=lambda t:-size(t)):
    busy=sorted((off[u],off[u]+size(u)) for u in off if not(die.get(u,born[u])<born[t] or die.get(t,born[t])<born[u]))
    p=0
    for a,b in busy:
        if p+size(t)<=a:break
        p=max(p,b)
    off[t]=p;top=max(top,p+size(t))
R=[]
for n,I,O,o in ops:
    s,d=shp(I[0]),shp(O);assert T[n]!=6 or d[1:3]==[1,1],'yalnız bütün alanın ortalaması'
    r=[T[n],off[I[0]],-1,off[O],*s[1:],*d[1:],1,1,1,0,0,-1]
    if n in('CONV_2D','DEPTHWISE_CONV_2D'):
        x=opt(o,tflite.Conv2DOptions if n=='CONV_2D' else tflite.DepthwiseConv2DOptions)
        assert x.FusedActivationFunction()==0 and x.StrideH()==x.StrideW() and x.DilationHFactor()==1
        w,b=k(I[1]),k(I[2]);kh,kw=w.shape[1:3];st=x.StrideH();same=x.Padding()==0
        r[10:15]=[kh,kw,st,pad(s[1],d[1],kh,st) if same else 0,pad(s[2],d[2],kw,st) if same else 0]
        if n=='CONV_2D':
            # [kh][kw][girişC][8 çıkış] panelleri; son panel 8'e doldurulur
            co=w.shape[0];P=(co+7)//8;q=np.zeros((P*8,)+w.shape[1:],np.float32);q[:co]=w;bb=np.zeros(P*8,np.float32);bb[:co]=b
            r[15]=add(q.reshape(P,8,kh,kw,-1).transpose(0,2,3,4,1),bb)
        else:r[15]=add(w,b)
    elif n in('MUL','ADD'):r[2]=off[I[1]]
    elif n=='RESIZE_BILINEAR':
        x=opt(o,tflite.ResizeBilinearOptions);assert x.HalfPixelCenters() or x.AlignCorners(),'boyutlama türü';r[12]=2 if x.AlignCorners() else 1
    elif n=='Convolution2DTransposeBias':
        w,b=k(I[1]),k(I[2]);assert w.shape[1:3]==(2,2);r[10:13]=[2,2,2];r[15]=add(w,b)
    R.append([int(v) for v in r])
w=np.concatenate(W);h=np.float16(w)
i0=int(G.Inputs(0));H=np.array([0x4e4d455a,len(R),top,len(w),*shp(i0)[1:3],off[i0],off[out]],np.uint32)
open(sys.argv[2],'wb').write(H.tobytes()+np.array(R,np.int32).tobytes()+h.tobytes())
print(len(R),'işlem ·',top*4//1024,'KB alan ·',len(w),'ağırlık · en büyük f16 farkı',float(np.abs(h-w).max()))
