/* Toplantı “Sesimi düzelt” motoru — NVIDIA Real-time RE-USE (huggingface.co/nvidia/Real-time_RE-USE) modelini tarayıcıda
   gerçek zamanlı çalıştırır. libc yok, WebAssembly SIMD. Yapı: akan STFT → kodlayıcı → L × (zaman Mamba + frekans Mamba) →
   genlik + faz çözücü → akan ters STFT. Akış NVIDIA'nın online_inference.py'siyle aynı (3×3 evrişimler frekansta Winograd F(4,3)).
   Etkinleştirmeler hep [konum][kanal]; ağırlık matrisleri 8 çıkışlık panellere paketli.
   İş birimlere bölünür (u: 0 kodlayıcı, 1..L katman, 100 genlik, 101 faz) → sayfa bunları birkaç işçiye dağıtır (ses-isci.js).
   Derleme: build.sh · Lisans: ağırlıklar NVIDIA One-Way Noncommercial (vendor/ses/LICENSE-NVIDIA.txt) */
#define X __attribute__((visibility("default")))
#define IN static inline __attribute__((always_inline))
typedef unsigned u32;typedef int i32;typedef unsigned short u16;typedef unsigned char u8;
typedef float V __attribute__((vector_size(16),aligned(4)));
typedef i32 VI __attribute__((vector_size(16),aligned(4)));
#include <wasm_simd128.h>
IN V sp(float x){return (V)wasm_f32x4_splat(x);}
IN V ld(const float*p){return *(const V*)p;}
IN void st(float*p,V v){*(V*)p=v;}
IN V vmax(V a,V b){return (V)wasm_f32x4_pmax((v128_t)a,(v128_t)b);}
IN V vmin(V a,V b){return (V)wasm_f32x4_pmin((v128_t)a,(v128_t)b);}
IN V vsel(VI m,V a,V b){return (V)wasm_v128_bitselect((v128_t)a,(v128_t)b,(v128_t)m);}
IN V vabs(V a){return (V)wasm_f32x4_abs((v128_t)a);}
#ifdef __wasm_relaxed_simd__
IN V fma_(V a,V b,V c){return (V)wasm_f32x4_relaxed_madd((v128_t)a,(v128_t)b,(v128_t)c);}
#else
IN V fma_(V a,V b,V c){return a*b+c;}
#endif
IN float hsum(V a){return a[0]+a[1]+a[2]+a[3];}
__attribute__((import_module("m"),import_name("atan2"))) double m_atan2(double,double);
__attribute__((import_module("m"),import_name("log1p"))) double m_log1p(double);
__attribute__((import_module("m"),import_name("expm1"))) double m_expm1(double);
__attribute__((import_module("m"),import_name("cos"))) double m_cos(double);
__attribute__((import_module("m"),import_name("sin"))) double m_sin(double);
__attribute__((import_module("m"),import_name("exp"))) double m_exp(double);
#define PI 3.14159265358979323846
IN float fsqrt(float x){return __builtin_sqrtf(x);}
void*memset(void*d,int c,unsigned long n){u8*p=d;while(n--)*p++=(u8)c;return d;}
void*memcpy(void*d,const void*s,unsigned long n){u8*p=d;const u8*q=s;while(n>=16){wasm_v128_store(p,wasm_v128_load(q));p+=16;q+=16;n-=16;}while(n--)*p++=*q++;return d;}
void*memmove(void*d,const void*s,unsigned long n){if((u32)d<=(u32)s||(u32)d>=(u32)s+n)return memcpy(d,s,n);u8*p=(u8*)d+n;const u8*q=(const u8*)s+n;while(n--)*--p=*--q;return d;}

/* ── bellek: tek yönlü ── */
extern u8 __heap_base;static u32 hp;
X void*al(u32 n){if(!hp)hp=(u32)&__heap_base;u32 p=(hp+63)&~63u;hp=p+n;u32 need=(hp+65535)>>16,have=__builtin_wasm_memory_size(0);if(need>have)__builtin_wasm_memory_grow(0,need-have);memset((void*)p,0,n);return (void*)p;}
#define AF(n) ((float*)al((u32)(n)*4))

/* ── hızlı üstel / ln (4 şerit) ── */
IN V vexp(V x){x=vmax(vmin(x,sp(88.f)),sp(-87.f));V t=fma_(x,sp(1.44269504f),sp(12582912.f)),n=t-sp(12582912.f),r=fma_(n,sp(2.12194440e-4f),fma_(n,sp(-0.693359375f),x));
  V p=fma_(sp(8.3345e-3f),r,sp(4.1669e-2f));p=fma_(p,r,sp(1.6666650e-1f));p=fma_(p,r,sp(.5f));p=fma_(p*r,r,r+sp(1.f));
  VI e=((VI)t-(0x4B400000-127))<<23;return p*(V)e;}
/* taramadaki üstel: x≤0, daha kısa çokterimli (göreli hata <5e-5) */
IN V vexpd(V x){x=vmax(x,sp(-80.f));V t=fma_(x,sp(1.44269504f),sp(12582912.f)),n=t-sp(12582912.f),r=fma_(n,sp(-0.69314718f),x);
  V p=fma_(sp(4.2e-2f),r,sp(1.6680e-1f));p=fma_(p,r,sp(.499985f));p=fma_(p,r,sp(.99999f));p=fma_(p,r,sp(1.f));
  VI e=(VI)t<<23;return (V)((VI)p+(e));}
IN V vln(V x){VI b=(VI)x,e=((b>>23)&0xff)-126;V m=(V)((b&0x007fffff)|0x3f000000);VI s=m<sp(.70710678f);e+=s;m=vsel(s,m+m,m)-sp(1.f);
  V fe=(V)wasm_f32x4_convert_i32x4((v128_t)e),z=m*m,y=sp(7.0376836e-2f);
  y=fma_(y,m,sp(-1.151461e-1f));y=fma_(y,m,sp(1.1676999e-1f));y=fma_(y,m,sp(-1.2420141e-1f));y=fma_(y,m,sp(1.4249323e-1f));
  y=fma_(y,m,sp(-1.6668058e-1f));y=fma_(y,m,sp(2.0000715e-1f));y=fma_(y,m,sp(-2.4999994e-1f));y=fma_(y,m,sp(3.333333e-1f));
  y=y*m*z-sp(2.1219444e-4f)*fe-sp(.5f)*z;return m+y+sp(.693359375f)*fe;}
IN V vsilu(V x){return x/(sp(1.f)+vexp(-x));}
IN V vsoftplus(V x){V y=vexp(-vabs(x)),u=sp(1.f)+y;VI one=u==sp(1.f);V l=vsel(one,y,vln(u)*y/(u-sp(1.f)));return vmax(x,sp(0.f))+l;}

/* ── doğrusal katman: W[out][inp] → panel[out/8][inp][8] ── */
typedef struct{i32 inp,out;float*p,*b;}Lin;
static void pack(float*p,const float*w,i32 out,i32 inp){for(i32 o=0;o<out;o+=8)for(i32 i=0;i<inp;i++)for(i32 k=0;k<8;k++)*p++=o+k<out?w[(o+k)*inp+i]:0;}
static Lin lin(const float*w,const float*b,i32 out,i32 inp){Lin l={inp,(out+7)&~7,AF(((out+7)&~7)*inp),0};pack(l.p,w,out,inp);if(b){l.b=AF(l.out);memcpy(l.b,b,out*4);}return l;}
/* çekirdek: 6 satır × 8 çıkış; A satırları önce iç içe paketlenir (tek işaretçi → iki kata yakın hızlı) */
IN void ker6(i32 n,const float*a,const float*p,float*c,i32 lc,i32 add){V s0,s1,s2,s3,s4,s5,t0,t1,t2,t3,t4,t5;
  if(add){s0=ld(c);t0=ld(c+4);s1=ld(c+lc);t1=ld(c+lc+4);s2=ld(c+2*lc);t2=ld(c+2*lc+4);s3=ld(c+3*lc);t3=ld(c+3*lc+4);s4=ld(c+4*lc);t4=ld(c+4*lc+4);s5=ld(c+5*lc);t5=ld(c+5*lc+4);}
  else s0=s1=s2=s3=s4=s5=t0=t1=t2=t3=t4=t5=sp(0);
#define SPL(q) ((V)wasm_v128_load32_splat(q))
#define ST6 {V b0=ld(p),b1=ld(p+4),x=SPL(a);s0=fma_(x,b0,s0);t0=fma_(x,b1,t0);x=SPL(a+1);s1=fma_(x,b0,s1);t1=fma_(x,b1,t1);x=SPL(a+2);s2=fma_(x,b0,s2);t2=fma_(x,b1,t2);\
    x=SPL(a+3);s3=fma_(x,b0,s3);t3=fma_(x,b1,t3);x=SPL(a+4);s4=fma_(x,b0,s4);t4=fma_(x,b1,t4);x=SPL(a+5);s5=fma_(x,b0,s5);t5=fma_(x,b1,t5);a+=6;p+=8;}
  for(;n;n--)ST6
  st(c,s0);st(c+4,t0);st(c+lc,s1);st(c+lc+4,t1);st(c+2*lc,s2);st(c+2*lc+4,t2);st(c+3*lc,s3);st(c+3*lc+4,t3);st(c+4*lc,s4);st(c+4*lc+4,t4);st(c+5*lc,s5);st(c+5*lc+4,t5);}
IN void ker1(i32 n,const float*a,const float*p,float*c,i32 add){V s=add?ld(c):sp(0),t=add?ld(c+4):sp(0);for(i32 i=0;i<n;i++,p+=8){V x=SPL(a+i);s=fma_(x,ld(p),s);t=fma_(x,ld(p+4),t);}st(c,s);st(c+4,t);}
/* C[rows][out] (+)= A[rows][inp] · Wᵀ ; ps = panel adımı (W'nin bir dilimi kullanılacaksa) */
static float PA[6*512];
static void mms(i32 rows,i32 inp,i32 out,const float*A,i32 la,const float*P,i32 ps,float*C,i32 lc,i32 add){i32 r=0;
  for(;r+6<=rows;r+=6){const float*a=A+r*la,*a1=a+la,*a2=a1+la,*a3=a2+la,*a4=a3+la,*a5=a4+la;float*q=PA;
    for(i32 i=0;i<inp;i+=4,q+=24){v128_t x0=wasm_v128_load(a+i),x1=wasm_v128_load(a1+i),x2=wasm_v128_load(a2+i),x3=wasm_v128_load(a3+i),x4=wasm_v128_load(a4+i),x5=wasm_v128_load(a5+i);
      if(i+4>inp){for(i32 k=i;k<inp;k++){float*z=PA+k*6;z[0]=a[k];z[1]=a1[k];z[2]=a2[k];z[3]=a3[k];z[4]=a4[k];z[5]=a5[k];}break;}
      v128_t l=wasm_i32x4_shuffle(x0,x1,0,4,1,5),h=wasm_i32x4_shuffle(x0,x1,2,6,3,7),l2=wasm_i32x4_shuffle(x2,x3,0,4,1,5),h2=wasm_i32x4_shuffle(x2,x3,2,6,3,7),l3=wasm_i32x4_shuffle(x4,x5,0,4,1,5),h3=wasm_i32x4_shuffle(x4,x5,2,6,3,7);
      wasm_v128_store(q,wasm_i64x2_shuffle(l,l2,0,2));wasm_v128_store(q+4,wasm_i64x2_shuffle(l3,l,0,3));wasm_v128_store(q+8,wasm_i64x2_shuffle(l2,l3,1,3));
      wasm_v128_store(q+12,wasm_i64x2_shuffle(h,h2,0,2));wasm_v128_store(q+16,wasm_i64x2_shuffle(h3,h,0,3));wasm_v128_store(q+20,wasm_i64x2_shuffle(h2,h3,1,3));}
    const float*p=P;for(i32 o=0;o<out;o+=8,p+=ps)ker6(inp,PA,p,C+r*lc+o,lc,add);}
  for(;r<rows;r++){const float*p=P;for(i32 o=0;o<out;o+=8,p+=ps)ker1(inp,A+r*la,p,C+r*lc+o,add);}}
IN void mm(i32 rows,i32 inp,i32 out,const float*A,i32 la,const float*P,float*C,i32 lc,i32 add){mms(rows,inp,out,A,la,P,8*inp,C,lc,add);}
static void addb(float*x,i32 rows,i32 n,const float*b){for(i32 r=0;r<rows;r++,x+=n)for(i32 i=0;i<n;i+=4)st(x+i,ld(x+i)+ld(b+i));}
static void fwd(const Lin*l,const float*A,i32 la,i32 rows,float*C){mm(rows,l->inp,l->out,A,la,l->p,C,l->out,0);if(l->b)addb(C,rows,l->out,l->b);}

/* ── ağırlık okuma (dönüştürücünün yazdığı sıra: agirlik.py) ── */
static const float*W;static const float*rd(u32 n){const float*p=W;W+=n;return p;}
#define CH 64
typedef struct{const float*w,*b,*a;}Norm;/* LayerNorm (kanallar) + isteğe bağlı PReLU */
static Norm rnorm(i32 act){Norm n;n.w=rd(CH);n.b=rd(CH);n.a=act?rd(CH):0;return n;}
static void norm(const Norm*n,float*x,i32 rows){for(i32 r=0;r<rows;r++,x+=CH){V s=sp(0);for(i32 i=0;i<CH;i+=4)s+=ld(x+i);V m=sp(hsum(s)/CH),q=sp(0);for(i32 i=0;i<CH;i+=4){V d=ld(x+i)-m;q=fma_(d,d,q);}
    V k=sp(1.f/fsqrt(hsum(q)/CH+1e-5f));
    if(n->a)for(i32 i=0;i<CH;i+=4){V y=fma_((ld(x+i)-m)*k,ld(n->w+i),ld(n->b+i));st(x+i,vsel(y>sp(0),y,y*ld(n->a+i)));}
    else for(i32 i=0;i<CH;i+=4)st(x+i,fma_((ld(x+i)-m)*k,ld(n->w+i),ld(n->b+i)));}}

/* ── yoğun blok: 4 nedensel 3×3 evrişim (genişleme 1,2,4,8); frekans ekseni Winograd F(4,3), geçmiş Winograd uzayında saklanır ── */
#define HIST 17
typedef struct{i32 F,T;float*w[4];/* [kaynak][tap][nokta] panelleri */const float*b[4];Norm n[4];float*h[4];/* kaynak x,y0,y1,y2: [HIST][6][T][CH] */i32 t;float*acc,*y;}Dense;
static const float G[6][3]={{1.f/4,0,0},{-1.f/6,-1.f/6,-1.f/6},{-1.f/6,1.f/6,-1.f/6},{1.f/24,1.f/12,1.f/6},{1.f/24,-1.f/12,1.f/6},{0,0,1}};
#define PB (CH*CH)
static void dense_init(Dense*d,i32 F){d->F=F;d->T=(F+3)/4;d->t=0;float*g=AF(PB);
  for(i32 i=0;i<4;i++){i32 cin=(i+1)*CH;const float*w=rd(CH*cin*9);d->b[i]=rd(CH);d->n[i]=rnorm(1);d->w[i]=AF((i+1)*3*6*PB);
    /* giriş sırası [y_{i-1},…,y_0,x] → kaynak s: x=0, y_k=k+1 */
    for(i32 s=0;s<=i;s++){i32 off=(i-s)*CH;for(i32 tp=0;tp<3;tp++)for(i32 k=0;k<6;k++){for(i32 o=0;o<CH;o++)for(i32 c=0;c<CH;c++){const float*q=w+((o*cin+off+c)*3+tp)*3;g[o*CH+c]=G[k][0]*q[0]+G[k][1]*q[1]+G[k][2]*q[2];}
        pack(d->w[i]+((s*3+tp)*6+k)*PB,g,CH,CH);}}}
  for(i32 s=0;s<4;s++)d->h[s]=AF(HIST*6*d->T*CH);d->acc=AF(6*d->T*CH);d->y=AF((d->T*4+8)*CH);}
static void dense_reset(Dense*d){for(i32 s=0;s<4;s++)memset(d->h[s],0,HIST*6*d->T*CH*4);d->t=0;}
/* girdi dönüşümü: x[F][CH] (iki yanı sıfır) → [6][T][CH] */
static void wino_in(const float*x,i32 F,i32 T,float*o){static const float Z[CH]={0};i32 S=T*CH;
  for(i32 t=0;t<T;t++){const float*p[6];for(i32 k=0;k<6;k++){i32 f=t*4-1+k;p[k]=f>=0&&f<F?x+f*CH:Z;}float*q=o+t*CH;
    for(i32 c=0;c<CH;c+=4){V a=ld(p[0]+c),b=ld(p[1]+c),e=ld(p[2]+c),d=ld(p[3]+c),f=ld(p[4]+c),g=ld(p[5]+c);
      V t1=f-sp(4)*e,t2=d-sp(4)*b,t3=f-e,t4=sp(2)*(d-b);
      st(q+c,sp(4)*a-sp(5)*e+f);st(q+S+c,t1+t2);st(q+2*S+c,t1-t2);st(q+3*S+c,t3+t4);st(q+4*S+c,t3-t4);st(q+5*S+c,sp(4)*b-sp(5)*d+g);}}}
static void wino_out(const float*a,i32 T,float*y){i32 S=T*CH;for(i32 t=0;t<T;t++){const float*q=a+t*CH;float*o=y+t*4*CH;
    for(i32 c=0;c<CH;c+=4){V m0=ld(q+c),m1=ld(q+S+c),m2=ld(q+2*S+c),m3=ld(q+3*S+c),m4=ld(q+4*S+c),m5=ld(q+5*S+c),p=m1+m2,n=m1-m2,r=m3+m4,s=m3-m4;
      st(o+c,m0+p+r);st(o+CH+c,n+sp(2)*s);st(o+2*CH+c,p+sp(4)*r);st(o+3*CH+c,n+sp(8)*s+m5);}}}
static float*dense(Dense*d,const float*x){i32 T=d->T,B=6*T*CH,now=d->t%HIST;wino_in(x,d->F,T,d->h[0]+now*B);
  for(i32 i=0;i<4;i++){memset(d->acc,0,B*4);
    for(i32 s=0;s<=i;s++)for(i32 tp=0;tp<3;tp++){i32 back=(2-tp)<<i;const float*h=d->h[s]+((now+HIST-back)%HIST)*B;
        for(i32 k=0;k<6;k++)mm(T,CH,CH,h+k*T*CH,CH,d->w[i]+((s*3+tp)*6+k)*PB,d->acc+k*T*CH,CH,1);}
    wino_out(d->acc,T,d->y);addb(d->y,d->F,CH,d->b[i]);norm(&d->n[i],d->y,d->F);if(i<3)wino_in(d->y,d->F,T,d->h[i+1]+now*B);}
  d->t++;return d->y;}

/* ── Mamba ── */
#define DI 256
#define DS 16
#define ND 40
typedef struct{Lin in,x,dt,out;const float*cw,*cb,*D;float*ct,*A;}Mamba;
static void mamba_init(Mamba*m){const float*al_=rd(DI*DS);m->D=rd(DI);m->cb=rd(DI);m->cw=rd(DI*4);const float*db=rd(DI),*dw=rd(DI*4);m->dt=lin(dw,db,DI,4);m->in=lin(rd(2*DI*CH),0,2*DI,CH);m->out=lin(rd(CH*DI),0,CH,DI);m->x=lin(rd(36*DI),0,36,DI);
  m->ct=AF(4*DI);for(i32 c=0;c<DI;c++)for(i32 k=0;k<4;k++)m->ct[k*DI+c]=m->cw[c*4+k];
  m->A=AF(DI*DS);for(i32 c=0;c<DI;c++)for(i32 n=0;n<DS;n++)m->A[n*DI+c]=-(float)m_exp(al_[c*DS+n]);}
static float*XZ,*XC,*DBL,*DT,*YY,*O1,*O2,*CAT,*REV;static i32 RMAX;
static void scratch(i32 R){if(R<=RMAX)return;RMAX=R;XZ=AF((R+3)*2*DI);XC=AF(R*DI);DBL=AF(R*ND);DT=AF(R*DI);YY=AF(R*DI);O1=AF(R*CH);O2=AF(R*CH);CAT=AF(R*2*CH);REV=AF(R*CH);}
/* tek konumun taraması: s[DS][DI] */
IN void scan(const Mamba*m,const float*dt,const float*xc,const float*bc,float*s,float*y){const float*B=bc+4,*C=bc+4+DS;
  for(i32 j=0;j<DI;j+=8){V d0=ld(dt+j),d1=ld(dt+j+4),x0=d0*ld(xc+j),x1=d1*ld(xc+j+4),a0=sp(0),a1=sp(0);const float*A=m->A+j;float*q=s+j;
    for(i32 n=0;n<DS;n++,A+=DI,q+=DI){V b=sp(B[n]),c=sp(C[n]);V s0=fma_(vexpd(d0*ld(A)),ld(q),x0*b),s1=fma_(vexpd(d1*ld(A+4)),ld(q+4),x1*b);st(q,s0);st(q+4,s1);a0=fma_(s0,c,a0);a1=fma_(s1,c,a1);}
    st(y+j,a0);st(y+j+4,a1);}}
static void ssm_in(const Mamba*m,i32 R){fwd(&m->x,XC,DI,R,DBL);fwd(&m->dt,DBL,ND,R,DT);for(i32 i=0;i<R*DI;i+=4)st(DT+i,vsoftplus(ld(DT+i)));}
static void fin(const Mamba*m,const float*xz,i32 R,float*o){for(i32 r=0;r<R;r++){float*y=YY+r*DI,*x=XC+r*DI;const float*z=xz+r*2*DI+DI;for(i32 j=0;j<DI;j+=4)st(y+j,fma_(ld(m->D+j),ld(x+j),ld(y+j))*vsilu(ld(z+j)));}fwd(&m->out,YY,DI,R,o);}
/* frekans boyunca tam geçiş, sıfır durumdan */
static float SS[DS*DI];
static void mamba_seq(const Mamba*m,const float*x,i32 R,float*o){float*xz=XZ+3*2*DI;memset(XZ,0,3*2*DI*4);fwd(&m->in,x,CH,R,xz);
  for(i32 r=0;r<R;r++){const float*p=xz+(r-3)*2*DI;float*c=XC+r*DI;for(i32 j=0;j<DI;j+=4){V a=ld(m->cb+j);for(i32 k=0;k<4;k++)a=fma_(ld(p+k*2*DI+j),ld(m->ct+k*DI+j),a);st(c+j,vsilu(a));}}
  ssm_in(m,R);memset(SS,0,sizeof SS);for(i32 r=0;r<R;r++)scan(m,DT+r*DI,XC+r*DI,DBL+r*ND,SS,YY+r*DI);fin(m,xz,R,o);}
/* zaman boyunca tek adım: her frekans konumunun kendi durumu; cs [3][R][DI] halka, s [R][DS][DI] */
static void mamba_step(const Mamba*m,const float*x,i32 R,float*cs,i32 t,float*s,float*o){float*xz=XZ+3*2*DI;fwd(&m->in,x,CH,R,xz);
  float*p0=cs+(t%3)*R*DI,*p1=cs+((t+1)%3)*R*DI,*p2=cs+((t+2)%3)*R*DI;/* en eski → yeni */
  for(i32 r=0;r<R;r++){const float*q=xz+r*2*DI;float*c=XC+r*DI;i32 k=r*DI;for(i32 j=0;j<DI;j+=4){V v=ld(q+j),a=ld(m->cb+j);a=fma_(ld(p0+k+j),ld(m->ct+j),a);a=fma_(ld(p1+k+j),ld(m->ct+DI+j),a);a=fma_(ld(p2+k+j),ld(m->ct+2*DI+j),a);a=fma_(v,ld(m->ct+3*DI+j),a);st(p0+k+j,v);st(c+j,vsilu(a));}}
  ssm_in(m,R);for(i32 r=0;r<R;r++)scan(m,DT+r*DI,XC+r*DI,DBL+r*ND,s+r*DS*DI,YY+r*DI);fin(m,xz,R,o);}

typedef struct{Mamba t,f,b;Lin tp,fp;Norm tn,fn;float*cs,*s;i32 n,R;}Layer;
static void rev(const float*x,i32 R,float*o){for(i32 r=0;r<R;r++)memcpy(o+r*CH,x+(R-1-r)*CH,CH*4);}
static void layer(Layer*l,float*x){i32 R=l->R;
  mamba_step(&l->t,x,R,l->cs,l->n++,l->s,O1);for(i32 i=0;i<R*CH;i+=4)st(O1+i,ld(O1+i)+ld(x+i));fwd(&l->tp,O1,CH,R,O2);norm(&l->tn,O2,R);for(i32 i=0;i<R*CH;i+=4)st(x+i,ld(O2+i)+ld(x+i));
  mamba_seq(&l->f,x,R,O1);rev(x,R,REV);mamba_seq(&l->b,REV,R,O2);
  for(i32 r=0;r<R;r++){float*c=CAT+r*2*CH;const float*q=x+r*CH,*a=O1+r*CH,*b=O2+(R-1-r)*CH;for(i32 i=0;i<CH;i+=4){st(c+i,ld(a+i)+ld(q+i));st(c+CH+i,ld(b+i)+ld(q+i));}}
  fwd(&l->fp,CAT,2*CH,R,O1);norm(&l->fn,O1,R);for(i32 i=0;i<R*CH;i+=4)st(x+i,ld(O1+i)+ld(x+i));}

typedef struct{Lin in;Norm n0,n2;Dense d;Lin c2;float*h;i32 F,t;float*im,*y,*pad;}Enc;
typedef struct{Dense d;Lin u1,u2;Norm n1,n2;float*h,*pad,*z;i32 R,t,heads;const float*hw[2];float hb[2];}Dec;

/* ── durum ── */
static i32 SR,NF,HOP,BINS,F2,R_;/* F2=BINS+2, R_=(F2-3)/2+1 */
static Enc E;static Layer LY[12];static Dec DC[2];static float*HX;/* taşınan ara değer [R][CH] */
static float*win,*env,*hist_,*ola,*spr,*spi,*wr,*wi,*mg,*ph,*om,*pr,*pi_,*fr,*fi,*tr,*ti,*PCM,*OUT;
X i32 rows(void){return R_;}X float*hx(void){return HX;}X float*mag(void){return om;}X float*pre(void){return pr;}X float*pim(void){return pi_;}X float*pcm(void){return PCM;}X float*outp(void){return OUT;}X i32 hop(void){return HOP;}X i32 bins(void){return BINS;}
X void init(i32 sr){SR=sr;NF=sr/25;HOP=sr/50;BINS=NF/2+1;F2=BINS+2;R_=(F2-3)/2+1;HX=AF((R_+4)*CH);
  win=AF(NF);env=AF(HOP);hist_=AF(NF);ola=AF(NF);spr=AF(NF);spi=AF(NF);wr=AF(NF);wi=AF(NF);mg=AF(BINS);ph=AF(BINS);om=AF(2*R_+8);pr=AF(2*R_+8);pi_=AF(2*R_+8);fr=AF(NF);fi=AF(NF);tr=AF(NF);ti=AF(NF);PCM=AF(HOP);OUT=AF(HOP);
  for(i32 i=0;i<NF;i++){win[i]=.5-.5*m_cos(2*PI*i/NF);wr[i]=m_cos(2*PI*i/NF);wi[i]=-m_sin(2*PI*i/NF);}
  for(i32 j=0;j<HOP;j++)env[j]=win[j]*win[j]+win[j+HOP]*win[j+HOP];scratch(R_);}
static u16*HB;X void*wbuf(u32 bytes){HB=al(bytes);return HB;}
/* f16 → f32, birimin ağırlıkları kalıcı (norm/bias doğrudan buradan okunur) */
static const float*dec16(u32 n){float*o=AF(n);for(u32 i=0;i<n;i++){u32 h=HB[i],s=(h&0x8000)<<16,e=(h>>10)&31,m=h&1023;union{u32 u;float f;}v;if(e){v.u=s|((e+112)<<23)|(m<<13);}else{v.f=m*(1.f/16777216.f);v.u|=s;}o[i]=v.f;}return o;}
static void enc_reset(void){memset(E.h,0,3*F2*2*4);E.t=0;dense_reset(&E.d);}
X void load(i32 u,u32 n){W=dec16(n);
  if(u==0){const float*w=rd(CH*18);const float*b=rd(CH);E.in=lin(w,b,CH,18);E.n0=rnorm(1);dense_init(&E.d,F2);
    w=rd(CH*CH*3);float*q=AF(CH*CH*3);for(i32 o=0;o<CH;o++)for(i32 c=0;c<CH;c++)for(i32 k=0;k<3;k++)q[(o*3+k)*CH+c]=w[(o*CH+c)*3+k];b=rd(CH);E.c2=lin(q,b,CH,CH*3);E.n2=rnorm(1);
    E.h=AF(3*F2*2);E.im=AF(F2*18);E.y=AF((F2+4)*CH);enc_reset();}
  else if(u<100){Layer*l=&LY[u-1];mamba_init(&l->t);const float*w,*b;w=rd(CH*CH);b=rd(CH);l->tp=lin(w,b,CH,CH);l->tn=rnorm(0);mamba_init(&l->f);mamba_init(&l->b);w=rd(CH*2*CH);b=rd(CH);l->fp=lin(w,b,CH,2*CH);l->fn=rnorm(0);l->R=R_;l->n=0;l->cs=AF(3*R_*DI);l->s=AF(R_*DS*DI);}
  else{Dec*d=&DC[u-100];d->R=R_;d->t=0;dense_init(&d->d,R_);const float*w=rd(2*CH*CH*3);float*q=AF(2*CH*CH*3);for(i32 o=0;o<2*CH;o++)for(i32 c=0;c<CH;c++)for(i32 k=0;k<3;k++)q[(o*3+k)*CH+c]=w[(o*CH+c)*3+k];const float*b=rd(2*CH);d->u1=lin(q,b,2*CH,3*CH);d->n1=rnorm(1);
    w=rd(CH*CH*3);q=AF(CH*CH*3);for(i32 o=0;o<CH;o++)for(i32 c=0;c<CH;c++)for(i32 k=0;k<3;k++)q[(o*3+k)*CH+c]=w[(o*CH+c)*3+k];b=rd(CH);d->u2=lin(q,b,CH,3*CH);d->n2=rnorm(1);
    d->heads=u==100?1:2;for(i32 i=0;i<d->heads;i++){d->hw[i]=rd(CH);d->hb[i]=rd(1)[0];}
    d->h=AF(2*R_*3*CH);d->pad=AF((R_+2)*CH);d->z=AF(2*R_*CH);}}

/* ── karışık tabanlı FFT (2,3,5,7) — N=320/640/960 ── */
static void fft(i32 n,i32 st_,const float*ar,const float*ai,float*or_,float*oi){if(n==1){*or_=*ar;*oi=*ai;return;}
  i32 p=n%4==0?4:n%2==0?2:n%3==0?3:n%5==0?5:7,m=n/p;for(i32 k=0;k<p;k++)fft(m,st_*p,ar+k*st_,ai+k*st_,or_+k*m,oi+k*m);
  i32 N1=NF/n;float xr[7],xi[7];for(i32 k=0;k<m;k++){for(i32 q=0;q<p;q++){i32 t=q*k*N1%NF;float a=or_[q*m+k],b=oi[q*m+k];xr[q]=a*wr[t]-b*wi[t];xi[q]=a*wi[t]+b*wr[t];}
    for(i32 j=0;j<p;j++){float sr=0,si=0;for(i32 q=0;q<p;q++){i32 t=q*j%p*(NF/p);sr+=xr[q]*wr[t]-xi[q]*wi[t];si+=xr[q]*wi[t]+xi[q]*wr[t];}or_[j*m+k]=sr;oi[j*m+k]=si;}}}

/* giriş: PCM[HOP] → HX (kodlayıcı çıktısı). Pencere: son NF örnek */
X void enc(void){memmove(hist_,hist_+HOP,(NF-HOP)*4);memcpy(hist_+NF-HOP,PCM,HOP*4);
  for(i32 i=0;i<NF;i++){fr[i]=hist_[i]*win[i];fi[i]=0;}fft(NF,1,fr,fi,spr,spi);
  float*h=E.h+(E.t%3)*F2*2;memset(h,0,F2*2*4);
  for(i32 k=0;k<BINS;k++){float a=spr[k],b=k==0||k==BINS-1?0:spi[k];h[2*k]=m_log1p(fsqrt(a*a+b*b));h[2*k+1]=m_atan2(b,a);}
  /* 3×3, 2 kanal: satır = [kanal][tap][kf] (NVIDIA sırası) */
  for(i32 f=0;f<F2;f++){float*q=E.im+f*18;for(i32 c=0;c<2;c++)for(i32 tp=0;tp<3;tp++){const float*s=E.h+((E.t+1+tp)%3)*F2*2;for(i32 k=0;k<3;k++){i32 g=f+k-1;*q++=g>=0&&g<F2?s[2*g+c]:0;}}}
  E.t++;fwd(&E.in,E.im,18,F2,E.y);norm(&E.n0,E.y,F2);float*y=dense(&E.d,E.y);
  mm(R_,3*CH,CH,y,2*CH,E.c2.p,HX,CH,0);addb(HX,R_,CH,E.c2.b);norm(&E.n2,HX,R_);}
X void lay(i32 i){layer(&LY[i-1],HX);}
/* çözücü: HX → om (genlik) ya da pr/pi (faz) */
X void dec(i32 w){Dec*d=&DC[w];i32 R=d->R;float*y=dense(&d->d,HX);memcpy(d->pad+CH,y,R*CH*4);float*h=d->h+(d->t%3)*2*R*CH;
  mm(R,3*CH,2*CH,d->pad,CH,d->u1.p,h,2*CH,0);addb(h,R,2*CH,d->u1.b);norm(&d->n1,h,2*R);
  for(i32 tp=0;tp<3;tp++){const float*s=d->h+((d->t+1+tp)%3)*2*R*CH;/* panel [out/8][3*CH][8] → tap dilimi */
    mms(2*R,CH,CH,s,CH,d->u2.p+tp*CH*8,3*CH*8,d->z,CH,tp>0);}
  d->t++;addb(d->z,2*R,CH,d->u2.b);norm(&d->n2,d->z,2*R);
  for(i32 q=0;q<d->heads;q++){float*o=w==0?om:q?pi_:pr;for(i32 r=0;r<BINS;r++){V s=sp(0);const float*z=d->z+r*CH;for(i32 i=0;i<CH;i+=4)s=fma_(ld(z+i),ld(d->hw[q]+i),s);o[r]=hsum(s)+d->hb[q];}}}
/* om + pr/pi → OUT[HOP] */
X void syn(void){i32 z=0;for(i32 k=0;k<BINS;k++)z+=om[k]<=0;if(z*2>BINS)memset(om,0,BINS*4);
  for(i32 k=0;k<BINS;k++){float a=om[k]>0?(float)m_expm1(om[k]):0,r=pr[k],i=pi_[k],n=fsqrt(r*r+i*i);if(n<1e-12f){r=1;i=0;n=1;}fr[k]=a*r/n;fi[k]=-a*i/n;}/* eşlenik → ileri FFT = ters FFT */
  fi[0]=fi[BINS-1]=0;for(i32 k=1;k<BINS-1;k++){fr[NF-k]=fr[k];fi[NF-k]=-fi[k];}fft(NF,1,fr,fi,tr,ti);
  for(i32 i=0;i<NF;i++)ola[i]+=tr[i]*win[i]/NF;for(i32 j=0;j<HOP;j++)OUT[j]=ola[j]/env[j];memmove(ola,ola+HOP,(NF-HOP)*4);memset(ola+NF-HOP,0,HOP*4);}
X void reset(void){if(E.h)enc_reset();memset(hist_,0,NF*4);memset(ola,0,NF*4);for(i32 i=0;i<12;i++)if(LY[i].s){LY[i].n=0;memset(LY[i].cs,0,3*R_*DI*4);memset(LY[i].s,0,R_*DS*DI*4);}
  for(i32 i=0;i<2;i++)if(DC[i].h){DC[i].t=0;memset(DC[i].h,0,2*R_*3*CH*4);dense_reset(&DC[i].d);}}
