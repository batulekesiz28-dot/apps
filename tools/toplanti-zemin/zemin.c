/* Toplantı “arka plan” motoru — Google MediaPipe Selfie Segmenter ağını tarayıcıda çalıştırır (WebAssembly SIMD, libc yok).
   MediaPipe'ın kendi motoru 14 MB; bu ağın istediği on işlem için ~10 KB yetiyor. Model dosyasının biçimi: model.py · Derleme: build.sh
   Kullanım: p=al(bayt) → model.bin'i oraya yaz → kur(p) → giris()'e RGB float (0..1) → calis() → cikis() (0..1, 1 = kişi) */
#define X __attribute__((visibility("default")))
#define IN static inline __attribute__((always_inline))
#include <wasm_simd128.h>
typedef unsigned u32;typedef int i32;typedef unsigned short u16;typedef unsigned char u8;typedef v128_t V;
IN V sp(float x){return wasm_f32x4_splat(x);}
IN V ld(const float*p){return wasm_v128_load(p);}
IN void st(float*p,V v){wasm_v128_store(p,v);}
#define ADD wasm_f32x4_add
#define MUL wasm_f32x4_mul
#ifdef __wasm_relaxed_simd__
IN V ma(V a,V b,V c){return wasm_f32x4_relaxed_madd(a,b,c);}
#else
IN V ma(V a,V b,V c){return ADD(MUL(a,b),c);}
#endif
void*memset(void*d,int c,unsigned long n){u8*p=d;while(n--)*p++=(u8)c;return d;}
void*memcpy(void*d,const void*s,unsigned long n){u8*p=d;const u8*q=s;while(n--)*p++=*q++;return d;}
extern u8 __heap_base;static u32 hp;
X void*al(u32 n){if(!hp)hp=(u32)&__heap_base;u32 p=(hp+63)&~63u;hp=p+n;u32 need=(hp+65535)>>16,have=__builtin_wasm_memory_size(0);if(need>have&&__builtin_wasm_memory_grow(0,need-have)==(unsigned long)-1)return 0;return (void*)p;}
static float yari(u16 h){u32 s=(h&0x8000u)<<16,e=(h>>10)&31,m=h&1023;union{u32 u;float f;}r;
  if(!e){r.f=(float)m*5.9604644775390625e-8f;r.u|=s;return r.f;}
  r.u=s|(e==31?0x7f800000u:(e+112)<<23)|m<<13;return r.f;}
/* e^x: 2^n · çokterim (bağıl hata ~2e-7) */
IN float us(float x){if(x>40)x=40;if(x<-40)x=-40;float t=x*1.44269504f;i32 n=(i32)(t+(t<0?-.5f:.5f));float f=(t-n)*.693147181f;
  float p=1+f*(1+f*(.5f+f*(.166666667f+f*(.0416666667f+f*(.00833333333f+f*.00138888889f)))));union{i32 i;float f;}r;r.i=(n+127)<<23;return p*r.f;}
static i32 nop,gir,cik;static const i32*pr;static float*A,*W;
X i32 kur(const u8*b){const u32*H=(const u32*)b;if(H[0]!=0x4e4d455a)return 0;nop=H[1];gir=H[6];cik=H[7];pr=(const i32*)(H+8);const u16*h=(const u16*)(pr+nop*16);u32 n=H[3];
  W=al(n*4);A=al(H[2]*4);if(!W||!A)return 0;for(u32 i=0;i<n;i++)W[i]=yari(h[i]);return 1;}
X float*giris(void){return A+gir;}X float*cikis(void){return A+cik;}
/* evrişim: ağırlık [panel][kh][kw][ic][8] — nokta başına 8 çıkış birden */
static void ev(const i32*o,const float*a,float*y){i32 ih=o[4],iw=o[5],ic=o[6],oh=o[7],ow=o[8],oc=o[9],kh=o[10],kw=o[11],s=o[12],pt=o[13],pl=o[14],P=(oc+7)>>3;const float*w=W+o[15],*bi=w+P*8*kh*kw*ic;
  for(i32 r=0;r<oh;r++)for(i32 c=0;c<ow;c++,y+=oc)for(i32 p=0;p<P;p++){V u=ld(bi+p*8),v=ld(bi+p*8+4);const float*q=w+p*8*kh*kw*ic;
    for(i32 i=0;i<kh;i++){i32 yy=r*s-pt+i;for(i32 j=0;j<kw;j++,q+=ic*8){i32 xx=c*s-pl+j;if(yy<0||xx<0||yy>=ih||xx>=iw)continue;const float*x=a+(yy*iw+xx)*ic,*z=q;
      for(i32 k=0;k<ic;k++,z+=8){V t=wasm_v128_load32_splat(x+k);u=ma(t,ld(z),u);v=ma(t,ld(z+4),v);}}}
    i32 n=oc-p*8;if(n>=8){st(y+p*8,u);st(y+p*8+4,v);}else{float t[8];st(t,u);st(t+4,v);for(i32 k=0;k<n;k++)y[p*8+k]=t[k];}}}
/* kanal başına evrişim; kanal sayısı hep 4'ün katı */
static void dw(const i32*o,const float*a,float*y){i32 ih=o[4],iw=o[5],C=o[6],oh=o[7],ow=o[8],kh=o[10],kw=o[11],s=o[12],pt=o[13],pl=o[14];const float*w=W+o[15],*bi=w+kh*kw*C;
  for(i32 r=0;r<oh;r++)for(i32 c=0;c<ow;c++,y+=C){i32 y0=r*s-pt,x0=c*s-pl;
    for(i32 k=0;k<C;k+=4){V u=ld(bi+k);for(i32 i=0;i<kh;i++){i32 yy=y0+i;if(yy<0||yy>=ih)continue;for(i32 j=0;j<kw;j++){i32 xx=x0+j;if(xx<0||xx>=iw)continue;u=ma(ld(a+(yy*iw+xx)*C+k),ld(w+(i*kw+j)*C+k),u);}}st(y+k,u);}}}
static void boy(const i32*o,const float*a,float*y){i32 ih=o[4],iw=o[5],C=o[6],oh=o[7],ow=o[8],al_=o[12]==2;
  for(i32 r=0;r<oh;r++){float fy=al_?(float)r*(ih-1)/(oh-1):(r+.5f)*ih/oh-.5f;if(fy<0)fy=0;i32 y0=(i32)fy,y1=y0+1<ih?y0+1:ih-1;float dy=fy-y0;
    for(i32 c=0;c<ow;c++,y+=C){float fx=al_?(float)c*(iw-1)/(ow-1):(c+.5f)*iw/ow-.5f;if(fx<0)fx=0;i32 x0=(i32)fx,x1=x0+1<iw?x0+1:iw-1;float dx=fx-x0;
      const float*p=a+(y0*iw+x0)*C,*q=a+(y0*iw+x1)*C,*m=a+(y1*iw+x0)*C,*n=a+(y1*iw+x1)*C;V A0=sp((1-dy)*(1-dx)),A1=sp((1-dy)*dx),A2=sp(dy*(1-dx)),A3=sp(dy*dx);
      for(i32 k=0;k<C;k+=4)st(y+k,ma(ld(n+k),A3,ma(ld(m+k),A2,ma(ld(q+k),A1,MUL(ld(p+k),A0)))));}}}
/* son katman: 2×2, adım 2 ters evrişim → tek kanal */
static void ters(const i32*o,const float*a,float*y){i32 ih=o[4],iw=o[5],C=o[6],ow=o[8];const float*w=W+o[15];float b=w[4*C];
  for(i32 r=0;r<ih;r++)for(i32 c=0;c<iw;c++,a+=C)for(i32 q=0;q<4;q++){V u=sp(0);for(i32 k=0;k<C;k+=4)u=ma(ld(a+k),ld(w+q*C+k),u);
    y[(r*2+(q>>1))*ow+c*2+(q&1)]=b+wasm_f32x4_extract_lane(u,0)+wasm_f32x4_extract_lane(u,1)+wasm_f32x4_extract_lane(u,2)+wasm_f32x4_extract_lane(u,3);}}
X void calis(void){const V Z=sp(0),U=sp(3),A6=sp(6),S6=sp(1.f/6);
  for(i32 i=0;i<nop;i++){const i32*o=pr+i*16;const float*a=A+o[1],*b=A+o[2];float*y=A+o[3];i32 C=o[6],n=o[7]*o[8]*o[9],hw=o[4]*o[5];
    switch(o[0]){
      case 1:ev(o,a,y);break;case 2:dw(o,a,y);break;
      case 3:for(i32 k=0;k<n;k+=4)st(y+k,wasm_f32x4_max(ld(a+k),Z));break;
      case 4:for(i32 k=0;k<n;k+=4){V v=ld(a+k);st(y+k,MUL(MUL(v,S6),wasm_f32x4_min(wasm_f32x4_max(ADD(v,U),Z),A6)));}break;
      case 5:for(i32 k=0;k<n;k++)y[k]=1/(1+us(-a[k]));break;
      case 6:for(i32 k=0;k<C;k+=4){V u=Z;for(i32 p=0;p<hw;p++)u=ADD(u,ld(a+p*C+k));st(y+k,MUL(u,sp(1.f/hw)));}break;
      case 7:for(i32 p=0;p<hw;p++)for(i32 k=0;k<C;k+=4)st(y+p*C+k,MUL(ld(a+p*C+k),ld(b+k)));break;
      case 8:for(i32 k=0;k<n;k+=4)st(y+k,ADD(ld(a+k),ld(b+k)));break;
      case 9:boy(o,a,y);break;case 10:ters(o,a,y);break;}}}
