/* 📱 Telefon arka plan motoru (2026-12-25, kullanıcı: “telefonda galaksi gibi ağır 3B arka planlar çalışmıyor, hiç değilse yağmur/kar optimize olsun”).
   Bu dosya bir İŞÇİDİR (telbg.js başlatır): bilgisayardaki bütün sahnelerin telefon sürümünü ekran kartına (WebGL) çizdirir. Uygulama meşgulken de akar, uygulamayı hiç bekletmez.
   İşçide WebGL açamayan eski telefonda (iOS < 17…) aynı dosya sayfaya betik olarak eklenir → `TelGL.post/al` (aynı mesajlar).
   Neden hafif: tanelerin yeri işlemcide hesaplanmaz (her tane kendi tohumundan ve zamandan bulunur), kare başına 1–4 çizim komutu; saniyede 30 kare; tuval saydam değildir.
   Bir sahnenin parçaları (hepsi isteğe bağlı, GLSL gövdesi):
     S  durağan zemin — tam boy, BİR kez, şerit şerit çizilir (pahalı olabilir)        uS
     Y  yumuşak katman — küçük tuvale (yk/ye oranı), iki karede bir                     uY
     F  son kat — tam boy, her kare (ucuz olmalı); yoksa S + Y
     P  taneler — {n sayı, v yer (p merkez, b yarı boy, a açı, k renk+saydamlık, m ek), f biçim (a), dolu:1 üstünü örter}
   Koordinat css pikseli, y aşağı. Renkler: cB zemin, cA vurgu, cC pembe, cD turkuaz, cW sıcak, cK “beyaz” (açık temada koyu mürekkep). I() ışık ekler, Z(koyu,açık) temaya göre seçer. */
(()=>{
const TAU=Math.PI*2,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const UNI='uniform highp vec2 uR;uniform highp float uT,uL,uO,uQ,uK;uniform highp vec3 cB,cA,cC,cD,cW,cK;';
const ORTAK=`
#define TAU 6.2831853
float h1(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 Z(vec3 d,vec3 l){return mix(d,l,uL);}
/* okunurluk: liste/ayar ekranında (uK=1) yazı doğrudan zeminin üstünde → zemine uzak renkler yumuşakça sınırlanır (yazı hep ≥4.5:1), sönük ayrıntılar aynı kalır; sohbette (uK=0) tam parlak */
vec3 ks(vec3 r){vec3 d=r-cB;float l=mix(.30,.20,uL);return mix(r,cB+sign(d)*l*(1.-exp(-abs(d)/l)),uK);}
`;
const PARCA='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'+UNI+'uniform sampler2D uS,uY;varying highp vec2 v;'+ORTAK+`
#define DK(t) texture2D(t,vec2(v.x,1.-v.y))
vec3 I(vec3 r,vec3 c,float a){return uL>.5?mix(r,c,clamp(a*.8,0.,1.)):r+c*a;}
vec4 O(vec4 o,vec3 c,float a){a=clamp(a,0.,1.5);return uL>.5?vec4(mix(o.rgb,c,min(a,1.)),o.a+(1.-o.a)*min(a,1.)):vec4(o.rgb+c*a,0.);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int j=0;j<4;j++){s+=a*ns(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
float yl(vec2 p,float g,float y){vec2 i=floor(p/g),f=fract(p/g)-.5;float h=h2(i+3.7);vec2 o=vec2(h2(i+11.3),h2(i+29.1))*.7-.35;return step(1.-y,h)*smoothstep(1.1,.1,length((f-o)*g)/(.35+h2(i+5.1)*.75));}
`;
const TANE='precision highp float;attribute vec2 c;attribute vec4 s;attribute float i;varying highp vec2 v;varying vec4 k;varying float m;'+UNI+ORTAK;
const TANEF='precision mediump float;varying highp vec2 v;varying vec4 k;varying float m;uniform float uD;uniform sampler2D uG;'+UNI+ORTAK;

/* ortak parçalar */
const NOKTA='a=smoothstep(1.,.3,length(v));',HARE='float d=length(v);a=max(0.,1.-d);a*=a;';
/* parıldayan yıldızlar (m>.5: haç ışıltılı) */
const YILDIZ=(n,q=1,hiz=0)=>({n,v:`float z=s.z*s.z;p=vec2(mod(s.x*uR.x-uT*${hiz.toFixed(2)}*(.3+z),uR.x),s.y*uR.y);m=step(.945,s.w);float q=mix(.7,1.5,z)*${q.toFixed(2)};b=vec2(m>.5?q*5.:q);k=vec4(mix(cK,s.x>.6?cA:cW,.35*s.y),(m>.5?.95:mix(.35,.9,z))*(.62+.38*sin(uT*(.5+s.y*1.6)+s.x*40.)));`,
  f:'float d=length(v);a=m>.5?exp(-d*d*42.)+.55*max(0.,1.-d)*(exp(-abs(v.x)*26.)+exp(-abs(v.y)*26.)):smoothstep(1.,.3,d);'});
/* kayan yıldız: ara sıra */
const KAYAN=(n,per)=>({n,v:`float q=uT/${per.toFixed(1)}+s.x,g=floor(q),f=fract(q)*${per.toFixed(1)}/1.1;vec2 o=vec2(.25+.85*h1(g*3.1+i*7.),.02+.4*h1(g*5.3+i*3.))*uR;float an=2.62+.25*h1(g+i);vec2 d=vec2(cos(an),sin(an));float L=uR.x*.21;p=o+d*f*uR.x*.8-d*L;b=vec2(L,.9);a=an;k=vec4(mix(cK,cA,.25),f<1.?sin(f*3.1416)*.95:0.);`,
  f:'a=smoothstep(-1.,1.,v.x)*smoothstep(1.,.2,abs(v.y));a*=a;'});
/* gökada: yoğunluk dalgası — her yıldız kendi elipsinde döner, elipsler döndükçe kollar belirir */
const GOK=`vec2 gok(float q,float f,float R,float bur,float bas,float hiz){float t=f*TAU+uT*hiz*.3/(.25+q*2.);return rt(q*bur)*vec2(cos(t),sin(t)*bas)*q*R;}\n`;
const gokada=o=>[
  {n:o.n,on:GOK,v:`float R=uR.x*${o.R},q=.03+.97*pow(s.x,${o.dag||'.7'});vec2 g=gok(q,s.y,R,${o.bur},${o.bas},${o.hiz});g+=(vec2(s.z,s.w)-.5)*R*.075;float h=(fract(s.z*7.)-.5)*R*.16*exp(-q*4.5);p=vec2(${o.x},${o.y})*uR+rt(${o.yat})*vec2(g.x,g.y*${o.eg}+h);float z=fract(s.w*13.);b=vec2(mix(.62,1.25,z*z));k=vec4(mix(mix(cW,cK,.45),z>.86?cC:mix(cA,cK,.3),smoothstep(.04,.42,q)),mix(.4,.95,z)*(1.-.55*q));`,f:NOKTA},
  {n:o.n2||80,on:GOK,v:`float R=uR.x*${o.R},q=.12+.88*s.x;vec2 g=gok(q,s.y,R,${o.bur},${o.bas},${o.hiz});p=vec2(${o.x},${o.y})*uR+rt(${o.yat})*vec2(g.x,g.y*${o.eg});b=vec2(mix(16.,38.,s.z));k=vec4(mix(cA,cC,s.w*s.w),mix(.05,.10,s.w)*(1.-.5*q)*(uL>.5?.7:1.));`,f:HARE}];
const GOKS=o=>`vec2 d=rt(-(${o.yat}))*(p-vec2(${o.x},${o.y})*uR)/(uR.x*${o.R});d.y/=${o.eg};float e=length(d);r=I(r,cW,.46*exp(-e*e*130.)+.17*exp(-e*9.));r=I(r,cA,.13*exp(-e*3.4));r=I(r,cC,.05*exp(-(e-.5)*(e-.5)*16.));r=I(r,cK,yl(p,31.,.5)*.55);`;
const G1={n:1700,R:'.78',bur:'4.4',bas:'.70',hiz:'.42',x:'.5',y:'.42',yat:'-.34',eg:'.44'},G2={n:1900,n2:110,R:'1.02',bur:'5.4',bas:'.56',hiz:'.34',x:'.5',y:'.42',yat:'-.22',eg:'.72',dag:'.62'};
/* çam ağacı dizisi: 1 = ağacın içi */
const CAM=`float cam(vec2 p,float y,float w,float hh,float z){float id=floor(p.x/w+z),fx=fract(p.x/w+z)-.5+(h1(id+z*7.)-.5)*.3,h=hh*(.45+.55*h1(id*1.7+z*3.)),t=(p.y-y+h)/h;if(t<0.||t>1.)return 0.;float e=t*.40*(.68+.32*fract(t*5.));return smoothstep(0.,1.6/w,e-abs(fx));}\n`;
/* kara delik: ışığın büküldüğü yol bir kez hesaplanır (hangi piksel diskin neresini görüyor), sonra disk bu haritayla döndürülür. o: ölçek, eğim, yatış */
const DELIK=(olc,eg,yat)=>`
 vec2 q=rt(${yat})*(p-vec2(.5,.42)*uR)/(uR.x*${olc});float ce=cos(${eg}),se=sin(${eg});
 vec3 o=vec3(0.,se,-ce)*20.,fw=vec3(0.,-se,ce),up=vec3(0.,ce,se);vec3 x=o,d=normalize(fw*20.+vec3(1.,0.,0.)*q.x*10.-up*q.y*10.);
 vec3 L=cross(x,d);float hh=dot(L,L),e=0.;vec2 D=vec2(0.);float R=0.,yk=99.,W=0.;
 for(int j=0;j<150;j++){float rr=length(x);yk=min(yk,rr);if(rr<1.02){e=1.;break;}if(rr>24.&&dot(x,d)>0.)break;float h=max(.05,rr*.075);vec3 y=x+d*h;
  if(x.y*y.y<0.){vec3 c=mix(x,y,x.y/(x.y-y.y));float l=length(c.xz),w=smoothstep(2.4,3.1,l)*smoothstep(9.8,4.2,l)*(W>0.?.75:1.);if(w>W){W=w;R=l;D=c.xz/l;}}
  d+=-1.5*hh*x/pow(rr,5.)*h;x=y;}
 r=vec3(D*.5+.5,R/10.);al=e>.5?0.:.25+.75*exp(-max(0.,yk-1.5)*7.);`;
/* disk rengi: s=S dokusu → sıcaklık + dönen çizgiler */
const DISK=`vec3 dsk(vec4 s,float hz){float R=s.b*10.;if(R<2.2)return vec3(0.);vec2 D=s.rg*2.-1.;float w=hz*pow(3./R,1.5),an=atan(D.y,D.x),g=0.;
 for(int j=0;j<2;j++){float f=fract(uT/14.+float(j)*.5),t=an+w*(f*14.-7.);vec2 e=vec2(cos(t),sin(t));float n=ns(e*2.6+vec2(R*3.1,float(j)*7.))*.55+ns(vec2(R*8.,float(j)*3.)+e*1.4)*.45;g+=n*(1.-abs(f*2.-1.));}
 float ic=smoothstep(2.4,3.1,R),ds=smoothstep(9.8,4.2,R),k=ic*ds*(.30+1.5*g*g);vec3 c=mix(vec3(1.,.40,.10),vec3(1.,.86,.66),smoothstep(6.5,2.9,R));c=mix(c,vec3(.86,.92,1.),smoothstep(3.5,2.6,R)*.6);
 return c*k*(1.-.52*D.x);}\n`;
const KURES=`float d=length(v);if(d>1.)discard;vec3 N=vec3(v,sqrt(1.-d*d));`;

/* ── sahneler ── */
const SC={
 /* ❄️ */
 kar:{on:CAM,S:`float y=u.y;r=mix(Z(vec3(.040,.052,.090),mix(cB,cA,.05)),Z(vec3(.105,.145,.235),mix(cB,cA,.20)),smoothstep(.0,.88,y));r=mix(r,r*.6+cA*.12,.25*(1.-uL));
  r=I(r,Z(vec3(.7,.8,1.),vec3(1.)),.10*exp(-length((p-vec2(.76,.11)*uR)/uR.x)*3.6));r=I(r,cK,yl(p,38.,.35)*.5*smoothstep(.6,.1,y)*(1.-uL));
  float g=uR.y*.885+7.*sin(p.x*.011+1.)+4.*sin(p.x*.027);
  r=mix(r,Z(vec3(.075,.105,.170),mix(cB,cA,.24)),.75*max(cam(p,g+6.,31.,70.,.3),cam(p,g+4.,43.,96.,5.6)*.8));
  r=mix(r,Z(vec3(.050,.072,.125),mix(cB,cA,.34)),.85*cam(p,g+10.,58.,128.,9.2)*step(.35,abs(u.x-.5)*2.));
  float kr=smoothstep(-1.,1.,p.y-g);r=mix(r,mix(Z(vec3(.20,.25,.37),vec3(.97,.98,1.)),Z(vec3(.10,.13,.21),mix(cB,vec3(1.),.4)),smoothstep(0.,90.,p.y-g)),kr);
  float g2=uR.y*.93+6.*sin(p.x*.016+4.);r=mix(r,Z(vec3(.155,.20,.31),vec3(1.)),.6*smoothstep(-1.,1.,p.y-g2)*smoothstep(70.,0.,p.y-g2));`,
  P:[{n:230,v:`float z=s.z*s.z,H=uR.y+30.,W=uR.x+40.,rz=uT*5.+24.*sin(uT*.21)+11.*sin(uT*.53+1.7);p.y=mod(s.y*H+uT*mix(17.,66.,z)*(.8+.4*s.w),H)-15.;p.x=mod(s.x*W+rz*mix(.4,1.5,z)+sin(uT*(.5+s.w)+s.x*40.)*mix(4.,13.,z),W)-20.;b=vec2(mix(1.,2.7,z));k=vec4(Z(vec3(.93,.96,1.),vec3(1.)),mix(.38,.92,z));`,f:'float d=length(v);a=smoothstep(1.,.35,d);if(uL>.5){r=mix(mix(cA,vec3(1.),.35),vec3(1.),smoothstep(.95,.45,d));a=smoothstep(1.,.75,d);}'},
   {n:9,v:`float H=uR.y+60.,W=uR.x+80.,rz=uT*9.+46.*sin(uT*.21);p.y=mod(s.y*H+uT*mix(80.,125.,s.z),H)-30.;p.x=mod(s.x*W+rz*1.6+sin(uT*.8+s.x*40.)*20.,W)-40.;b=vec2(mix(6.,12.,s.z));k=vec4(Z(vec3(.9,.95,1.),vec3(1.)),mix(.10,.22,s.w)*(1.+uL));`,f:'a=smoothstep(1.,.2,length(v));'}]},
 /* 🌧 */
 yagmur:{on:CAM,S:`float y=u.y;r=mix(Z(vec3(.050,.060,.088),mix(cB,cK,.07)),Z(vec3(.085,.110,.160),mix(cB,cA,.16)),smoothstep(0.,.85,y));r=mix(r,r*.7+cA*.05,.4*(1.-uL));
  float n=fb(vec2(p.x/210.,p.y/90.));r=I(r,Z(vec3(.35,.42,.55),cK),.10*smoothstep(.45,.0,y)*smoothstep(.35,.8,n));
  float g=uR.y*.872;r=mix(r,Z(vec3(.058,.076,.115),mix(cB,cA,.24)),.7*max(cam(p,g+3.,34.,64.,2.3),cam(p,g+3.,47.,92.,7.1)*.85));
  r=I(r,Z(vec3(.40,.52,.72),cB),.13*exp(-abs(p.y-g)/42.));
  float zm=smoothstep(-1.,1.,p.y-g);r=mix(r,Z(vec3(.030,.040,.064),mix(cB,cA,.22))+Z(vec3(.05,.07,.11),vec3(0.))*exp(-(p.y-g)/26.),zm);`,
  P:[{n:4,v:`p=vec2(mod(s.x*uR.x*1.8+uT*(3.+5.*s.y),uR.x*1.8)-uR.x*.4,uR.y*(.80+.09*s.w));b=vec2(170.,38.);k=vec4(Z(vec3(.45,.56,.75),cB),.10);`,f:HARE},
   {n:190,v:`float z=s.z*s.z,l=mix(11.,40.,z),H=uR.y+130.,E=.12,q=s.y+uT*mix(640.,1180.,z)/H,g=floor(q);p.y=fract(q)*H-65.;p.x=fract(s.x+g*.618)*(uR.x+H*E)-p.y*E;a=atan(E);b=vec2(mix(.55,.95,z),l*.5);k=vec4(Z(vec3(.72,.82,1.),mix(cK,cA,.55)),mix(.24,.66,z)*(1.+.25*uL));`,f:'a=smoothstep(1.,.1,abs(v.x))*smoothstep(-1.,.8,v.y)*smoothstep(1.,.86,v.y);'},
   {n:30,v:`float q=uT*1.8+s.x*9.,g=floor(q),f=fract(q);vec2 h=vec2(h1(g*1.7+i*3.1),h1(g*2.3+i*5.7));p=vec2(h.x*uR.x,mix(uR.y*.885,uR.y,h.y));float R=mix(2.,11.,f)*(.45+h.y);b=vec2(R,R*.32);k=vec4(Z(vec3(.7,.8,1.),cA),(1.-f)*.55);`,f:'float d=length(v);a=smoothstep(.5,.8,d)*smoothstep(1.,.85,d);'}]},
 /* ✨ */
 yildiz:{S:`r=I(cB,cA,.13*exp(-length((p-vec2(.75,-.02)*uR)/uR.x)*1.7));r=I(r,cC,.05*exp(-length((p-vec2(.05,1.)*uR)/uR.x)*2.));r=I(r,cK,yl(p,17.,.6)*.55+yl(p+5.,29.,.6)*.85);`,P:[YILDIZ(230,1.25,1.2),KAYAN(1,9)]},
 kayan:{S:`float y=u.y;r=mix(cB*(.8+.2*uL)+vec3(0.,.002,.008)*(1.-uL),Z(vec3(.055,.045,.095),mix(cB,cA,.12)),smoothstep(.3,.9,y));
  vec2 q=rt(.98)*(p-vec2(.52,.40)*uR)/uR.x;float n=fb(q*vec2(2.2,5.)+4.),n2=fb(q*vec2(5.,9.)+9.),bn=exp(-q.y*q.y*(16.+18.*n));r=I(r,mix(cA,cK,.35),.20*bn*(.35+n*1.1));r=I(r,cC,.13*bn*n2*n2*2.);r*=1.-.45*exp(-q.y*q.y*160.)*smoothstep(.35,.65,n2)*(1.-uL);
  r=I(r,cK,(yl(p,15.,.75)*.40+yl(p+7.,23.,.6)*.7)*(.45+bn));r=I(r,cC,.26*exp(-abs(p.y-uR.y*.875)/46.));
  float g=uR.y*.885+15.*sin(p.x*.013+.6)+7.*sin(p.x*.034+2.);r=mix(r,Z(vec3(.022,.022,.040),mix(cB,cA,.26)),smoothstep(-1.,1.,p.y-g));`,P:[YILDIZ(80,1.1),KAYAN(3,4.6)]},
 /* 🌌 */
 galaksi:{S:'r=cB*(.72+.28*uL);'+GOKS(G1),P:gokada(G1)},
 sarmal:{S:'r=cB*(.72+.28*uL);'+GOKS(G2),P:[...gokada(G2),{n:26,on:GOK,v:`float R=uR.x*${G2.R},q=.22+.7*s.x;vec2 g=rt(q*${G2.bur}+uT*.006)*vec2((mod(i,2.)*2.-1.)*q*R,(s.y-.5)*R*.10);p=vec2(.5,.42)*uR+rt(${G2.yat})*vec2(g.x,g.y*${G2.eg});b=vec2(mix(5.,11.,s.z));k=vec4(mix(cC,cK,.15),.42*(.8+.2*sin(uT+s.w*9.)));`,f:HARE}]},
 carpisma:{S:'r=cB*(.72+.28*uL);r=I(r,cA,.05*exp(-length((p-vec2(.5,.42)*uR)/uR.x)*2.6));r=I(r,cK,yl(p,31.,.5)*.55);',
  P:['n','h'].map((t,j)=>({n:j?70:1700,on:GOK,v:`float g=mod(i,5.)<2.?1.:0.,F=uT*.085+.7,D=uR.x*(.40+.13*cos(uT*.11));vec2 ax=rt(F)*vec2(D,0.);ax.y*=.62;vec2 c0=vec2(.5,.42)*uR+ax*(g>.5?.6:-.4),n=normalize(g>.5?-ax:ax);
   float R=uR.x*(g>.5?.27:.40),q=.03+.97*pow(s.x,.66);vec2 o=gok(q,s.y,R,4.2,.72,g>.5?-.5:.42);o=rt(g>.5?.7:-.35)*vec2(o.x,o.y*(g>.5?.75:.5));o+=(vec2(s.z,s.w)-.5)*R*.08;float al=dot(o,n)/R,kv=smoothstep(.62,.40,D/uR.x)*1.1+.35;
   o+=n*al*abs(al)*R*kv+vec2(-n.y,n.x)*al*al*sign(al)*R*kv*.8;p=c0+o;float z=fract(s.w*13.);`+(j?'b=vec2(mix(14.,46.,s.z*(1.-q)+.2));k=vec4(mix(cW,g>.5?cC:cA,smoothstep(.05,.4,q)),q<.2?.13:.07);':'b=vec2(mix(.62,1.2,z*z));k=vec4(mix(mix(cW,cK,.5),g>.5?mix(cC,cK,.3):mix(cA,cK,.3),smoothstep(.04,.4,q)),mix(.4,.95,z)*(1.-.5*q));'),f:j?HARE:NOKTA}))},
 kume:{S:`r=cB*(.72+.28*uL);float e=length((p-vec2(.5,.42)*uR)/uR.x);r=I(r,mix(cW,cK,.4),.24*exp(-e*e*42.)+.10*exp(-e*5.));r=I(r,cK,yl(p,31.,.5)*.55);`,
  P:[{n:1300,v:`float R=uR.x*.155/sqrt(max(pow(s.x*.97+.004,-.6667)-1.,.02)),ct=s.y*2.-1.,st=sqrt(1.-ct*ct),f=s.z*TAU+uT*.10;vec3 o=vec3(st*cos(f),ct,st*sin(f))*R;float z=1./(1.+o.z/uR.x*.55),w=fract(s.w*7.);p=vec2(.5,.42)*uR+rt(.3)*o.xy*z;b=vec2(mix(.6,1.5,w*w*w)*z);k=vec4(s.w<.3?mix(cW,cK,.3):s.w<.72?cK:mix(cA,cK,.35),R>uR.x*.85||z<0.||z>3.?0.:mix(.4,1.,w)*(.8+.2*sin(uT*(.6+w)+s.x*50.)));`,f:NOKTA}]},
 /* 🕳 */
 karadelik:{sr:1,on:DISK,S:DELIK('.50','.15','-.07'),F:`vec4 s=DK(uS);vec2 q=(p-vec2(.5,.42)*uR)/uR.x;float e=length(q);vec3 z=cB*(.55+.45*uL);vec3 h=vec3(1.,.52,.20);float dl=step(.02,s.a);
   r=I(z,h,(.20*exp(-e*4.6)+.10*exp(-abs(q.y)*13.)*exp(-e*1.7))*dl);r*=mix(.0,1.,smoothstep(0.,.12,s.a));vec3 d=dsk(s,2.1);float hl=smoothstep(.28,1.,s.a);r=I(r,vec3(1.,.90,.76),hl*.72);
   if(uL>.5){float g=max(d.r,max(d.g,d.b));r=mix(r,d/max(g,.01)*vec3(.86,.52,.30),clamp(g*1.15,0.,1.));}else r=r*(1.-clamp(d.r,0.,1.)*.7)+d*.92;`,
  P:[{n:90,v:`p=s.xy*uR;vec2 q=(p-vec2(.5,.42)*uR)/uR.x;b=vec2(mix(.7,1.4,s.z*s.z));k=vec4(mix(cK,s.w>.5?cA:cW,.3),length(q)<.27||abs(q.y)<.07?0.:mix(.3,.85,s.z)*(.7+.3*sin(uT*(.5+s.y)+s.x*30.)));`,f:NOKTA}]},
 kuasar:{sr:1,on:DISK,S:DELIK('.25','.30','-.24'),F:`vec4 s=DK(uS);vec2 q=(p-vec2(.5,.42)*uR)/uR.x;float e=length(q);vec3 z=cB*(.62+.38*uL);r=I(z,cA,(.20*exp(-e*3.6))*step(.02,s.a));vec2 j=rt(-.24)*q;float y=abs(j.y),w=.010+y*.045,x=j.x/w;
   float hu=exp(-x*x)*smoothstep(.055,.13,y)*exp(-y*1.9),dg=ns(vec2(y*17.-uT*2.3,sign(j.y)*4.+x*.6))*.7+.5*sin(y*46.-uT*3.4+x*1.4)*.4+.35;r=I(r,mix(cD,cK,.45),hu*.50*max(dg,.10));r=I(r,cA,.16*exp(-x*x*.10)*smoothstep(.03,.2,y)*exp(-y*1.6));
   r*=smoothstep(0.,.12,s.a);r=I(r,vec3(.92,.94,1.),smoothstep(.28,1.,s.a)*.8);vec3 d=dsk(s,2.6);d=mix(d,vec3(d.b*.75,d.g*.92,d.r)*1.05,.55);if(uL>.5){float g=max(d.r,max(d.g,d.b));r=mix(r,d/max(g,.01)*vec3(.45,.48,.80),clamp(g*1.1,0.,1.));}else r=r*(1.-clamp(d.r,0.,1.)*.7)+d*.95;`,
  P:[{n:110,v:`p=s.xy*uR;vec2 q=(p-vec2(.5,.42)*uR)/uR.x;b=vec2(mix(.7,1.4,s.z*s.z));k=vec4(mix(cK,cA,.4*s.w),length(q)<.16?0.:mix(.3,.85,s.z)*(.7+.3*sin(uT*(.5+s.y)+s.x*30.)));`,f:NOKTA},
   {n:46,v:`float y=fract(s.x+uT*.055*(.6+s.y)),sg=s.z>.5?1.:-1.;vec2 q=vec2((s.w-.5)*(.02+y*.10)+.018*y*sin(y*22.-uT*1.6+s.w*6.),sg*(.08+y*1.15));p=vec2(.5,.42)*uR+rt(.24)*q*uR.x;b=vec2(mix(.7,1.5,s.y));k=vec4(mix(cD,cK,.6),sin(y*3.1416)*.8);`,f:NOKTA}]},
 nebula:{yk:6,Y:`vec2 q=p/uR.x*1.9;float t=uT*.02,w=fb(q*1.1-t*.7),a=fb(q+vec2(t,-t*.4)+w*1.5),c=fb(q*1.25+vec2(8.,3.)-t*.6+a*1.3),d=fb(q*2.1+vec2(3.,11.)+w);r=cB*(.75+.25*uL);
   r=I(r,cA,.62*pow(a,3.1)*1.15);r=I(r,cC,.62*pow(c,3.3)*1.35);r=I(r,cD,.30*pow(max(0.,w*a*2.1),3.4)*1.15);r*=1.-.5*smoothstep(.44,.72,d)*(1.-uL);`,P:[YILDIZ(120,1.05,.8)]},
 yorunge:{S:`r=cB*(.72+.28*uL);r=I(r,cK,yl(p,29.,.55)*.55);vec2 q=rt(.13)*(p-vec2(.5,.40)*uR)/uR.x;float e=length(q);r=I(r,vec3(1.,.62,.22),.42*exp(-e*8.)+.14*exp(-e*2.9));
  for(int j=0;j<6;j++){float f=float(j),R=.165+.082*f+.013*f*f;vec2 w=q/vec2(1.,.30);float l=length(w),g=length(w/vec2(1.,.30))/max(l,.001);r=I(r,mix(cK,cA,.4),.20*smoothstep(1.5,.3,abs(l-R)/g*uR.x)*(.5+.5*smoothstep(-.3,.3,q.y/R)));}
  float n=fb(q*46.)*.5+.6;float sn=smoothstep(.075,.070,e);r=mix(r,mix(vec3(1.,.60,.16),vec3(1.,.92,.66),smoothstep(.078,.0,e))*n*1.12,sn);`,
  P:[{n:130,v:`float R=uR.x*(.575+.035*(s.x-.5)*2.),f=s.y*TAU+uT*.035;p=vec2(.5,.40)*uR+rt(-.13)*vec2(cos(f),sin(f)*.30)*R;b=vec2(mix(.5,1.1,s.z));k=vec4(mix(cW,cK,.5),mix(.2,.55,s.w));`,f:NOKTA},
   {n:6,dolu:1,v:`float R=.165+.082*i+.013*i*i,f=i*2.4+.8+uT*.055/pow(R*2.2,1.5);p=vec2(.5,.40)*uR+rt(-.13)*vec2(cos(f),sin(f)*.30)*R*uR.x;float z=i<.5?4.:i<1.5?6.5:i<2.5?7.2:i<3.5?5.2:i<4.5?15.:12.;z*=1.+.22*sin(f);m=i;b=vec2(i>4.5?z*2.2:z);vec2 g=vec2(.5,.40)*uR-p;a=atan(g.y,g.x);
    k=vec4(i<.5?vec3(.66,.60,.55):i<1.5?vec3(.93,.76,.50):i<2.5?vec3(.28,.52,.86):i<3.5?vec3(.86,.38,.22):i<4.5?vec3(.82,.68,.52):vec3(.90,.80,.58),1.);`,
    f:`float o=m>4.5?2.2:1.;vec2 q=v*o;float d=length(q);vec3 N=vec3(q,sqrt(max(0.,1.-d*d)));float l=max(0.,dot(N,normalize(vec3(1.,0.,.42)))),kr=smoothstep(1.,.93,d);vec3 c=r;
     if(m>3.5)c*=.82+.22*sin(q.x*3.+q.y*13.);else if(m>1.5&&m<2.5)c=mix(c,vec3(.36,.60,.32),smoothstep(.1,.5,sin(q.x*4.+1.)*cos(q.y*5.+q.x*2.)));r=c*(.07+1.05*l);a=kr;
     if(m>4.5){vec2 w=vec2(q.x*.95+q.y*.3,(q.y*.95-q.x*.3)*3.1);float h=length(w),hl=smoothstep(1.32,1.38,h)*smoothstep(2.12,2.02,h)*(.65+.35*sin(h*30.));bool on=w.y>0.||d>1.;if(on&&hl>.01){r=mix(r*a,vec3(.86,.76,.58)*.8,hl);a=max(a,hl*.85);r/=max(a,.01);r*=a;}}`}]},
 warp:{S:`float e=length((p-vec2(.5,.42)*uR)/uR.x);r=cB*(.8+.2*uL);r=I(r,cA,.20*exp(-e*4.5)+.05*exp(-e*1.3));`,
  P:[{n:260,v:`float w=.10+.10*s.w,z=fract(s.z-uT*w),z0=mix(.05,1.,z),z1=z0+.035+.03*s.w,f=s.x*TAU;vec2 d=vec2(cos(f),sin(f)),c0=vec2(.5,.42)*uR;float R=uR.x*(.05+.62*s.y);vec2 A=c0+d*R/z0*.42,B=c0+d*R/z1*.42;p=(A+B)*.5;b=vec2(length(A-B)*.5+.7,mix(1.15,.5,z));a=f;k=vec4(mix(cK,s.y>.55?cA:cC,.42*s.x),smoothstep(0.,.10,z)*smoothstep(1.,.62,z)*.92);if(distance(p,uR*.5)>uR.y*.72)k.a=0.;`,f:'a=smoothstep(-1.,.9,v.x)*smoothstep(1.,.1,abs(v.y));'}]},
 ag:{S:`r=I(cB,cA,.07*exp(-length((p-vec2(.5,.35)*uR)/uR.y)*3.));`,
  P:(D=>[{n:703,on:D,v:`float A=floor((sqrt(8.*i+1.)-1.)*.5+.0001)+1.,B=i-A*(A-1.)*.5;vec2 x=nd(A),y=nd(B),d=y-x;float l=length(d);p=(x+y)*.5;b=vec2(l*.5,.62);a=atan(d.y,d.x);k=vec4(mix(cA,cK,.25),l>104.?0.:(1.-l/104.)*.85);`,f:'a=smoothstep(1.,.2,abs(v.y));'},
   {n:38,on:D,v:'p=nd(i);b=vec2(mix(2.,3.4,s.z));k=vec4(mix(cA,cK,.6),.95);',f:'float d=length(v);a=smoothstep(.62,.45,d)+.35*max(0.,1.-d);'}])(`vec2 nd(float j){vec2 h=vec2(h1(j*1.31+2.),h1(j*2.17+61.));return h*(uR+40.)-20.+vec2(sin(uT*.17*(.6+h.y)+h.x*20.),cos(uT*.14*(.6+h.x)+h.y*20.))*44.;}\n`)},
 /* 🌊 */
 okyanus:{S:`float hz=uR.y*.55;vec2 ay=vec2(.62,.235)*uR;float e=length(p-ay);r=mix(Z(cB*.85,mix(cB,cA,.04)),Z(vec3(.075,.100,.180),mix(cB,cA,.18)),smoothstep(0.,1.,p.y/hz));r=mix(r,r*.75+cA*.045,.5*(1.-uL));
   r=I(r,cK,yl(p,29.,.5)*.6*smoothstep(1.,.4,p.y/hz));r=I(r,Z(vec3(.95,.90,.78),cW),.30*exp(-e/46.)+.09*exp(-e/150.));r=mix(r,Z(vec3(.93,.90,.82),mix(cW,vec3(1.),.5)),smoothstep(19.,17.6,e));
   if(p.y>hz){float d=(p.y-hz)/(uR.y-hz);r=mix(Z(vec3(.070,.095,.165),mix(cB,cA,.22)),Z(vec3(.026,.036,.066),mix(cB,cA,.10)),pow(d,.6));}`,
  F:`r=DK(uS).rgb;float hz=uR.y*.55;if(p.y>hz){float d=(p.y-hz)/(uR.y-hz),z=1./(d+.045),x=(p.x-uR.x*.62);vec2 w=vec2(x*z*.016,z*2.1+uT*.42);float n=ns(w*vec2(1.,2.3))*.62+ns(w*vec2(2.1,4.7)-uT*.25)*.38,cw=mix(9.,74.,d);
   float il=smoothstep(.52,.80,n);r=I(r,Z(vec3(.95,.90,.78),cW),il*(.62*exp(-x*x/(cw*cw))+.035)*(1.-.35*d));r=I(r,cA,(n-.5)*.055*(1.-uL));}`},
 bulut:{yk:7,Y:`float y=u.y;r=mix(Z(vec3(.050,.060,.120),mix(cB,cA,.16)),Z(vec3(.155,.105,.165),mix(cB,cW,.14)),smoothstep(0.,.75,y));r=mix(r,Z(vec3(.19,.135,.13),mix(cB,cW,.20)),smoothstep(.6,1.05,y)*.7);r=mix(r,r*.7+cA*.05,.4*(1.-uL));
   vec2 q=vec2(p.x/uR.x*1.5+uT*.016,p.y/uR.x*2.3);float w=fb(q*1.2+uT*.006),n=fb(q+w*.9),n2=fb(q+w*.9+vec2(-.10,-.16)),o=smoothstep(.40,.74,n),is=clamp((n-n2)*3.2+.5,0.,1.);
   r=mix(r,mix(Z(vec3(.105,.100,.170),mix(cB,cA,.30)),Z(vec3(.42,.36,.40),vec3(1.)),is),o*.82);`},
 kuzey:{yk:2.4,ye:14,S:`float y=u.y;r=mix(cB*(.75+.25*uL),Z(vec3(.020,.066,.074),mix(cB,cD,.22)),smoothstep(.15,.95,y));r=I(r,cK,(yl(p,17.,.6)*.45+yl(p+9.,31.,.5)*.65)*smoothstep(.95,.5,y));
   float g=uR.y*.86+20.*sin(p.x*.012+2.)+9.*sin(p.x*.031);r=mix(r,Z(vec3(.018,.042,.050),mix(cB,cD,.32)),smoothstep(-1.,1.,p.y-g));g=uR.y*.90+13.*sin(p.x*.017+.4)+6.*sin(p.x*.041);r=mix(r,Z(vec3(.009,.017,.024),mix(cB,cD,.44)),smoothstep(-1.,1.,p.y-g));`,
  Y:`vec4 o=vec4(0.);float x=u.x,y=u.y;for(int j=0;j<3;j++){float f=float(j),y0=.29+.115*f+.055*sin(x*3.3+uT*.12+f*2.1)+.050*(ns(vec2(x*2.7+uT*.055,f*9.+uT*.03))-.5)*2.;
    float ry=.30+.95*ns(vec2(x*34.+uT*(.45-.3*f)+3.*sin(x*5.+uT*.11),f*3.+uT*.16))*ns(vec2(x*9.-uT*.12,f*5.)),zr=smoothstep(.22,.72,ns(vec2(x*1.9-uT*.045+f*3.,f*5.+2.))),d=y0-y;
    float I0=smoothstep(-.020,.012,d)*exp(-max(d,0.)*(8.5-1.5*f));vec3 c=mix(mix(cD,vec3(.25,.95,.62),.45*(1.-uL)),cC,smoothstep(.02,.24,d));o=O(o,c,I0*ry*zr*(.80-.12*f));}r=o.rgb;al=o.a;`},
 /* 🍁 */
 sonbahar:{S:`r=I(cB,vec3(.95,.52,.20),.10*exp(-length((p-vec2(.85,-.05)*uR)/uR.x)*1.5));r=I(r,vec3(.80,.30,.12),.06*exp(-length((p-vec2(.1,1.05)*uR)/uR.x)*1.7));`,
  P:[{n:20,dolu:1,v:`float H=uR.y+70.,z=s.z,q=uT*(.55+.5*s.w)+s.x*30.;p.y=mod(s.y*H+uT*mix(22.,46.,z),H)-35.;p.x=mod(s.x*(uR.x+80.)+uT*6.+sin(q)*mix(16.,36.,z),uR.x+80.)-40.;float g=mix(9.,17.,z);a=sin(q*.9)*1.1+s.w*6.;m=s.w;float fl=cos(q*1.2+s.y*9.);b=vec2(g*(.22+.78*abs(fl)),g);
    k=vec4((s.w<.3?vec3(.93,.52,.12):s.w<.55?vec3(.82,.27,.12):s.w<.8?vec3(.95,.70,.22):vec3(.66,.20,.14))*(fl>0.?1.:.72),mix(.55,.95,z));`,
   f:`vec2 q=v*1.06;float d=length(q),t=atan(q.x,-q.y),R=.36+.50*pow(abs(cos(t*2.5)),1.5)*(1.-.18*abs(t))+.07*cos(t*15.);a=smoothstep(R,R-.10,d);float sp=smoothstep(.07,.02,abs(q.x))*step(0.,q.y)*step(q.y,.98);a=max(a,sp);r*=.80+.30*smoothstep(.0,.7,d);r*=1.-.25*smoothstep(.10,.0,abs(sin(t*2.5)))*step(d,R)*step(.08,d);`}]},
 sakura:{S:`r=I(cB,vec3(1.,.62,.76),.11*exp(-length((p-vec2(.9,-.03)*uR)/uR.x)*1.6));r=I(r,vec3(.90,.45,.66),.05*exp(-length((p-vec2(0.,1.03)*uR)/uR.x)*1.8));`,
  P:[{n:34,dolu:1,v:`float H=uR.y+50.,z=s.z,q=uT*(.7+.6*s.w)+s.x*30.;p.y=mod(s.y*H+uT*mix(20.,48.,z),H)-25.;p.x=mod(s.x*(uR.x+60.)+uT*mix(7.,15.,z)+sin(q)*mix(9.,24.,z),uR.x+60.)-30.;float g=mix(5.4,10.5,z);a=q*.7+s.w*6.;float fl=cos(q*1.3+s.y*9.);b=vec2(g*(.25+.75*abs(fl)),g);m=fl;k=vec4(mix(vec3(1.,.80,.88),vec3(.96,.58,.74),s.w),mix(.5,.95,z));`,
   f:`vec2 q=v*vec2(1.18,1.05);float w=.80*sqrt(max(0.,1.-q.y*q.y))*(.80-.34*q.y*-1.*.6),nt=smoothstep(-.02,.12,abs(q.x)-(-.62-q.y)*.75);a=smoothstep(0.,.14,w-abs(q.x))*nt;r=mix(vec3(.93,.45,.62),r,smoothstep(1.,-.2,q.y))*(m>0.?1.:.86);`}]},
 bocek:{S:`float y=u.y;r=mix(cB*(.85+.15*uL),Z(vec3(.026,.050,.044),mix(cB,cD,.16)),smoothstep(.3,1.,y));r=I(r,cK,yl(p,27.,.45)*.45*smoothstep(.55,.2,y));float g=0.;
   for(int j=0;j<3;j++){float f=float(j),w=9.+f*4.,id=floor(p.x/w+f*.37),h=(26.+54.*h1(id*1.3+f*9.))*(.7+.25*f),t=clamp((uR.y*.935-p.y)/h,0.,1.),x=fract(p.x/w+f*.37)-.5-(h1(id+f*3.)-.5)*1.1*t*t;g=max(g,smoothstep(.0,.12,(1.-t)*.24-abs(x))*step(t,.999));}
   g=max(g,smoothstep(-2.,2.,p.y-uR.y*.932));r=mix(r,Z(vec3(.010,.022,.020),mix(cB,cD,.34)),g*.92);`,
  P:[{n:46,v:`float z=s.z;vec2 o=vec2(sin(uT*.23*(.5+s.x)+s.y*30.)+.5*sin(uT*.51+s.x*20.),cos(uT*.19*(.5+s.y)+s.x*30.)+.5*sin(uT*.43+s.w*20.));p=vec2(s.x*uR.x,mix(.12,.93,s.y)*uR.y)+o*30.;b=vec2(mix(11.,27.,z));float y=max(0.,sin(uT*(.55+.5*s.w)+s.w*30.));k=vec4(s.w<.78?Z(vec3(.86,.98,.42),vec3(.50,.52,.05)):cD,(.10+.90*y*sqrt(y))*mix(.65,1.,z));`,f:'float d=length(v);a=exp(-d*d*7.)*.30*(1.-d)+smoothstep(.15,.05,d);a=max(a,0.);r=mix(r,mix(r,vec3(1.),1.-uL),smoothstep(.12,.03,d)*.6);'}]},
 /* 🔥 */
 ates:{yk:3.2,Y:`vec2 o=vec2(.5*uR.x,uR.y-92.),q=(p-o)/uR.x;float e=length(q*vec2(1.,.92));r=cB*(.85+.15*uL);r=I(r,vec3(1.,.42,.10),(.50*exp(-e*5.2)+.13*exp(-e*1.9))*(.93+.07*sin(uT*7.)*sin(uT*4.3)));
   vec2 f=vec2(q.x/.17,-q.y/.50+.10);float n=fb(vec2(f.x*1.5+3.,f.y*2.0-uT*1.5)),n2=ns(vec2(f.x*3.2,f.y*4.4-uT*2.6)),w=(.98-f.y)*sqrt(max(f.y+.10,0.))*1.75;float al1=w-abs(f.x+(n-.47)*1.35*f.y)-.34*n2*f.y-.16*n;al1=smoothstep(.0,.62,al1)*smoothstep(-.08,.05,f.y);
   vec3 c=mix(vec3(.95,.22,.04),vec3(1.,.62,.16),smoothstep(.15,.65,al1));c=mix(c,vec3(1.,.93,.66),smoothstep(.62,1.,al1));r=mix(r,c,al1*.95);
   float kt=max(smoothstep(.013,.008,abs((rt(.20)*(q-vec2(0.,.010))).y))*step(abs(q.x),.15),smoothstep(.013,.008,abs((rt(-.22)*(q-vec2(0.,.014))).y))*step(abs(q.x),.14));r=mix(r,Z(vec3(.10,.045,.022),vec3(.36,.20,.12)),kt*.92);`,
  P:[{n:64,v:`float t=fract(s.x+uT*(.10+.13*s.y)),x=(s.z-.5)*.16;p=vec2(.5*uR.x+(x*(1.+t*1.7)+.06*sin(t*9.+s.w*30.+uT*.6)*t)*uR.x,uR.y-104.-t*uR.y*mix(.24,.62,s.w));b=vec2(mix(1.9,.8,t)*(.6+.7*s.y));k=vec4(mix(vec3(1.,.80,.38),vec3(1.,.36,.10),t),(1.-t)*smoothstep(0.,.05,t)*.95);`,f:NOKTA}]},
 /* 🐟 */
 koi:{yk:7,S:`vec2 q=p/uR.x;r=mix(Z(vec3(.030,.085,.095),mix(cB,cD,.26)),Z(vec3(.016,.036,.050),mix(cB,cD,.12)),smoothstep(.1,1.2,length((p-vec2(.45,.42)*uR)/uR.y)*1.7));
   for(int j=0;j<5;j++){float f=float(j);vec2 c0=f<.5?vec2(.10,.155):f<1.5?vec2(.27,.095):f<2.5?vec2(.95,.70):f<3.5?vec2(.80,.775):vec2(.06,.83);float R=f<.5?.150:f<1.5?.085:f<2.5?.125:f<3.5?.070:.10;vec2 d=(p-c0*uR)/(uR.x*R);vec2 g=d-vec2(.10,.14);r*=1.-.45*smoothstep(1.08,.82,length(g));
    float t=atan(d.y,d.x)+f*1.7,l=length(d),k=mod(t+3.1416,TAU)-3.1416,yr=smoothstep(.0,.05,abs(k)*l-.15*l);float y=smoothstep(1.,.965,l)*yr;vec3 c=mix(vec3(.13,.40,.27),vec3(.20,.53,.35),l)*(.88+.16*smoothstep(.12,.0,abs(sin(t*4.5))*l));r=mix(r,Z(c*.78,mix(c,vec3(1.),.42)),y);}
   vec2 d=(p-vec2(.10,.155)*uR)/(uR.x*.075);float l=length(d),t=atan(d.y,d.x);for(int j=0;j<2;j++){float f=float(j),R=(.98-.34*f)*(.62+.38*abs(cos(t*4.+f*.8)));r=mix(r,mix(vec3(.98,.80,.88),vec3(.93,.52,.70),smoothstep(0.,.95,l)),smoothstep(R,R-.07,l));}r=mix(r,vec3(.98,.80,.36),smoothstep(.20,.13,l));`,
  Y:`vec2 q=p/uR.x*3.1;float a=ns(q+vec2(uT*.13,uT*.07)+ns(q*1.6-uT*.1)),b1=ns(q*1.35-vec2(uT*.09,uT*.12)+4.),c=1.-abs(a-b1)*2.6;al=0.;r=Z(mix(cD,vec3(1.),.3),vec3(1.))*pow(max(c,0.),5.)*.075*(1.-uL*.4);`},
 denizanasi:{yk:7,S:`float y=u.y;r=mix(Z(vec3(.022,.066,.088),mix(cB,cD,.22)),cB*(.62+.38*uL),smoothstep(-.05,.85,y));`,
  Y:`vec2 q=p-vec2(.30*uR.x,-.22*uR.y);float t=atan(q.x,q.y),l=length(q)/uR.y,n=ns(vec2(t*9.+uT*.05,uT*.07))*ns(vec2(t*19.-uT*.07,3.));al=0.;r=mix(cD,cA,.35)*smoothstep(.16,.62,n)*exp(-l*1.9)*.55*(1.-uL*.5);`,
  P:[{n:42,v:`p=vec2(mod(s.x*uR.x+14.*sin(uT*.2+s.y*20.),uR.x),mod(s.y*uR.y-uT*mix(3.,9.,s.z),uR.y));b=vec2(mix(.6,1.5,s.z*s.z));k=vec4(mix(cD,cK,.5),mix(.15,.5,s.w));`,f:NOKTA},
   {n:5,v:`float z=mix(.62,1.25,fract(s.z*3.+i*.37)),H=uR.y+220.,q=uT*(.9+.3*s.w)+s.x*20.;p.x=(.14+.72*fract(i*.381+.1))*uR.x+16.*sin(uT*.17+i*2.);p.y=uR.y+110.-mod(i*.2*H+s.y*50.+uT*mix(7.,12.,s.w)+3.*sin(q*2.),H);b=vec2(46.,78.)*z;a=.10*sin(uT*.23+i);m=q;k=vec4(mod(i,3.)<.5?cC:mod(i,3.)<1.5?mix(cD,cK,.15):mix(cA,cK,.2),.95);`,
    f:`vec2 q=v*vec2(1.,1.70)+vec2(0.,.62);float pl=.5+.5*sin(m*2.),w=.62+.10*pl,h=.62-.09*pl;vec2 e=vec2(q.x/w,(q.y+.30)/h);float d=length(e),can=e.y<.30?smoothstep(1.,.94,d):0.,al0=e.y<.30?smoothstep(.62,1.,d)*smoothstep(1.,.95,d):0.;float et=smoothstep(.05,.0,abs(e.y-.30+.05*sin(q.x*26.)))*step(abs(e.x),.95);
     float ic=0.;for(int j=0;j<3;j++){float f=float(j)-1.;ic+=smoothstep(.055,.03,abs(length(e-vec2(f*.40,-.30))-.15));}a=can*(.16+.10*pl)+al0*.62+et*.45+ic*can*.22;
     float ty=(q.y+.12)/2.2;if(ty>0.&&ty<1.){for(int j=0;j<6;j++){float f=float(j)-2.5,x=f*.17+sin(ty*7.-m*1.5+f*1.3)*.085*ty+f*.03*ty;a+=smoothstep(.022,.005,abs(q.x-x))*(1.-ty)*.42;}}
     a+=.17*max(0.,1.-length(vec2(q.x,q.y+.22))*1.05);a*=smoothstep(1.,.86,abs(v.x))*smoothstep(1.,.93,abs(v.y));`}]},
 /* 🌧🪟 */
 camda:{S:`float y=u.y;r=mix(Z(vec3(.026,.046,.105),mix(cB,cA,.10)),Z(vec3(.060,.105,.215),mix(cB,cA,.24)),smoothstep(0.,.9,y));r=mix(r,r*.7+cA*.06,.4*(1.-uL));
   for(int j=0;j<20;j++){float f=float(j);vec2 c0=vec2(h1(f*3.1+1.),.30+.66*h1(f*5.7+2.))*uR;float R=mix(12.,34.,h1(f*7.7)),d=length(p-c0)/R,g=h1(f*9.1);vec3 c=g<.4?vec3(1.,.70,.34):g<.62?cC:g<.82?cA:vec3(1.,.36,.28);r=I(r,c,(smoothstep(1.,.78,d)*.10+smoothstep(.72,1.,d)*smoothstep(1.,.93,d)*.05+.05*exp(-d*1.4))*mix(.5,1.2,h1(f*2.3))*(1.-uL*.45));}
   for(int j=0;j<2;j++){float g=j==0?13.:23.;vec2 i=floor(p/g+float(j)*.4),f=fract(p/g+float(j)*.4)-.5,o=vec2(h2(i+1.),h2(i+7.))*.6-.3;float R=(.07+.17*h2(i+3.))*step(.42,h2(i+13.)),l=length((f-o)*vec2(1.,.86))/max(R,.001);if(R>.0){float k=smoothstep(1.,.75,l);r=mix(r,r*.72,k*.55*(1.-uL));r=I(r,Z(vec3(.72,.84,1.),cK),k*(.22*smoothstep(-.7,1.,(f.y-o.y)/R)+.55*smoothstep(.45,.1,length((f-o)/R+vec2(.32,.36))))*(uL>.5?.35:1.));}}`,
  P:[{n:30,v:`float q=uT*mix(.10,.22,s.z)+s.x*7.,g=floor(q*5.),f=fract(q*5.),y=(g+smoothstep(.45,1.,f)*1.)/5.,t=fract(y),c0=floor(y);p.x=h1(c0*3.7+i*1.9)*uR.x+3.*sin(t*22.+s.w*20.);float L=mix(26.,58.,s.w);p.y=t*(uR.y+130.)-60.-L*.5;m=L/mix(2.9,4.3,s.z);b=vec2(L/m,L);k=vec4(Z(vec3(.76,.87,1.),mix(cK,cA,.5)),.85);`,
   f:`vec2 q=vec2(v.x,(v.y-1.)*m+1.25);float d=length(q*vec2(1.,.82)),bs=smoothstep(1.,.72,d);float iz=step(q.y,0.)*smoothstep(.62,.30,abs(v.x))*smoothstep(-1.,.9,v.y);a=bs*(.20+.42*smoothstep(-.2,.95,q.y))+smoothstep(.38,.12,length(q+vec2(.30,.40)))*.75;a=max(a,iz*.17);`},
   {n:70,v:`float q=uT*(.05+.05*s.w)+s.x*3.,g=floor(q),f=fract(q);p=vec2(h1(g*2.7+i*3.3),h1(g*4.1+i*1.7))*uR;b=vec2(mix(1.6,4.4,s.z*s.z)*smoothstep(0.,.08,f))*vec2(.95,1.1);k=vec4(Z(vec3(.76,.87,1.),mix(cK,cA,.5)),.9*smoothstep(1.,.82,f));`,f:'float d=length(v);a=smoothstep(1.,.72,d)*(.14+.42*smoothstep(-.3,1.,v.y))+smoothstep(.34,.10,length(v+vec2(.32,.36)))*.8;'}]},
 /* 🌃 */
 sehir:{sr:1,S:`float y=u.y;r=mix(cB*(.8+.2*uL),Z(vec3(.060,.075,.140),mix(cB,cA,.20)),smoothstep(.1,.8,y));r=I(r,cK,yl(p,29.,.5)*.55*smoothstep(.45,.1,y));r=I(r,Z(vec3(.95,.55,.30),cW),.10*exp(-abs(p.y-uR.y*.86)/150.));al=1.;
   for(int j=0;j<3;j++){float f=float(j),w=38.+13.*f,x=p.x/w+f*3.3,id=floor(x),fx=fract(x),h=uR.y*((j==0?.42:j==1?.33:.20)+(j==0?.20:.19)*h1(id*1.9+f*17.)),t=uR.y*.96-h,k0=h1(id*3.3+f*5.);if(p.y>t&&fx>.03&&fx<.97){r=Z(mix(vec3(.052,.063,.108),vec3(.021,.025,.044),f*.5),mix(cB,cA,.20+.13*f));al=1.;
     vec2 g=vec2(7.+f*1.6,10.+f*2.2),q=vec2(fx*w,p.y-t)-vec2(4.,7.),ii=floor(q/g),ff=fract(q/g);if(q.x>0.&&q.x<w-8.&&q.y>0.&&ff.x>.22&&ff.x<.76&&ff.y>.20&&ff.y<.76){float hh=h2(ii+vec2(id*7.+f*31.,id));al=hh>.30?.02+hh*.94:1.;}}
     else if(k0>.72&&abs(fx-.5)<.012&&p.y>t-22.&&p.y<=t)r=Z(vec3(.052,.063,.108),mix(cB,cA,.26));}`,
  F:`vec4 s=DK(uS);r=s.rgb;if(s.a<.985){float h=s.a,z=ns(vec2(h*830.,uT*.05+h*57.)),on=smoothstep(.40,.46,z);r=mix(r,mix(vec3(1.,.77,.42),vec3(.80,.88,1.),step(.86,fract(h*37.))),on*(.34+.42*fract(h*91.))*(uL>.5?.75:1.));}`,
  P:[{n:3,v:`float q=uT*.021+i*.4;p=vec2(fract(q)*(uR.x+120.)-60.,uR.y*(.10+.05*i)+fract(q)*14.);b=vec2(4.2);float y=fract(uT*.8+i*.3);k=vec4(vec3(1.,.42,.36),(y<.16?1.:.25)*step(i,.5+step(.5,s.x)));`,f:'float d=length(v);a=exp(-d*d*14.)+.25*max(0.,1.-d);'}]},
 retro:{S:`float hz=uR.y*.50,y=p.y/hz;vec2 g=vec2(.5*uR.x,hz-uR.x*.075);float R=uR.x*.215,e=length(p-g);r=mix(Z(cB*.75,cB),Z(mix(vec3(.13,.045,.15),cC*.18,.5),mix(cB,cC,.24)),smoothstep(.1,1.,y));r=I(r,cK,yl(p,25.,.5)*.6*smoothstep(.85,.35,y));r=I(r,cC,.24*exp(-max(0.,e-R)/54.));
   float k=(g.y+R-p.y)/(2.*R),bs=step(.16+.50*(1.-k),fract(k*9.5+.1));vec3 gn=mix(cC,vec3(1.,.80,.36),clamp(k*1.25,0.,1.));r=mix(r,gn*Z(vec3(.92),vec3(1.)),smoothstep(R,R-1.4,e)*max(bs,step(.62,k)));
   for(int j=0;j<2;j++){float f=float(j),x=p.x/uR.x,n=abs(fract(x*(3.1+f*1.7)+f*.37)-.5)*2.,h=(ns(vec2(x*9.+f*20.,1.))*.55+n*.45)*(.30+.70*smoothstep(.10,.48,abs(x-.5)))*uR.x*(.34-.11*f);r=mix(r,Z(mix(vec3(.070,.060,.130),vec3(.034,.030,.070),f),mix(cB,cA,.24+.12*f)),smoothstep(-1.,1.,p.y-(hz-h)));}
   if(p.y>hz)r=Z(cB*.62,mix(cB,cC,.10));`,
  F:`r=DK(uS).rgb;float hz=uR.y*.50,d=p.y-hz;if(d>0.){d+=1.5;float k=34.,X=(p.x-uR.x*.5)*k/d/20.,Z0=1500./d+uT*1.1;float lx=(.5-abs(fract(X)-.5))*d*20./k,dz=1500./(d*d),lz=(.5-abs(fract(Z0*.5)-.5))*2./dz;
   float s=smoothstep(3.,60.,d),li=max(smoothstep(1.25,.2,lx),smoothstep(1.35,.2,lz)*smoothstep(1.,.28,dz*.5));r=I(r,mix(cC,cA,smoothstep(0.,.7,d/uR.y*1.6)),li*s*.62);r=I(r,cA,.10*exp(-d/30.));}else r=I(r,mix(cC,cK,.3),.5*exp(d*1.1));`},
 havai:{S:`float y=u.y;r=mix(cB*(.78+.22*uL),Z(vec3(.045,.045,.090),mix(cB,cA,.14)),smoothstep(.2,1.,y));r=I(r,cK,yl(p,31.,.45)*.45);float h=0.;for(int j=0;j<2;j++){float f=float(j),w=30.+16.*f,id=floor(p.x/w+f*.4);h=max(h,step(uR.y*.925-(16.+38.*h1(id*1.7+f*9.))*(1.-.3*f),p.y)*step(.04,fract(p.x/w+f*.4)));}r=mix(r,Z(vec3(.018,.019,.036),mix(cB,cA,.26)),h);`,
  P:(D=>[{n:5,on:D,v:`vec4 h;float t=pat(i,h);p=h.xy*uR;b=vec2(130.*h.w);k=vec4(renk(h.z),t<0.?0.:.55*exp(-t*2.6));`,f:HARE},
   {n:440,on:D,v:`vec4 h;float t=pat(mod(i,5.),h);vec3 rk=renk(h.z);float f=s.x*TAU,w=sqrt(s.y)*.92+.08,z=.55+.45*s.z;vec2 d=vec2(cos(f),sin(f))*w;if(h.z>.72)d*=.78+.22*step(.5,s.w);float R=uR.x*.31*h.w,E=1.-exp(-2.1*t);p=h.xy*uR+d*R*E+vec2(0.,13.*t*t);vec2 V=d*R*2.1*exp(-2.1*t)+vec2(0.,26.*t);a=atan(V.y,V.x);b=vec2(min(9.,1.2+length(V)*.042),mix(1.,1.6,z));float o=1.-t/2.7;k=vec4(mix(rk,cK,.30*s.w),t<0.||o<0.?0.:o*(.60+.45*sin(t*19.*s.w+s.x*40.)*step(1.,t)+.1)*1.15);`,f:'a=smoothstep(1.,.1,abs(v.y))*smoothstep(-1.,.5,v.x)*smoothstep(1.,.75,v.x);'},
   {n:5,on:D,v:`vec4 h;float t=pat(i,h),f=(t+1.15)/1.15;f=clamp(f,0.,1.);float y=1.-(1.-f)*(1.-f);p=vec2(h.x*uR.x+5.*sin(f*9.),mix(uR.y*.93,h.y*uR.y,y));b=vec2(1.1,15.*(1.-f)+3.);k=vec4(vec3(1.,.82,.50)*(1.-uL*.45),t>-1.15&&t<0.?.85:0.);`,f:'a=smoothstep(1.,.1,abs(v.x))*smoothstep(1.,-.9,v.y);'}])
   (`float pat(float j,out vec4 h){float q=uT/6.2+j*.2+.13,g=floor(q);h=vec4(.16+.68*h1(g*3.7+j*11.),.13+.36*h1(g*5.9+j*7.),h1(g*7.3+j*5.),.66+.5*h1(g*9.1+j*3.));return fract(q)*6.2-1.6;}\nvec3 renk(float h){return h<.2?cA:h<.4?cC:h<.6?cD:h<.8?vec3(1.,.74,.32)*(1.-uL*.4):vec3(1.,.42,.38)*(1.-uL*.2);}\n`)},
 matrix:{G:1,S:'r=cB*(.75+.25*uL);r=I(r,cA,.05*(1.-u.y));',n0:(w,h)=>(Math.ceil(w/15)+1)*(Math.ceil(h/19)+1),
  P:[{n:'n0',v:`float C=ceil(uR.x/15.)+1.,x=mod(i,C),y=floor(i/C),M=ceil(uR.y/19.)+1.;float kt=0.,yk=0.;for(int j=0;j<2;j++){float f=float(j),h=h1(x*1.7+f*41.),B=M*(1.2+.9*h1(x*2.9+f*7.)),bs=mod(uT*mix(4.5,11.,h)+h*B*3.,B)-3.,d=bs-y,l=mix(9.,24.,h1(x*5.1+f));if(d>=0.&&d<l){float z=(1.-d/l);kt=max(kt,z*z*(.40+.60*h));yk=max(yk,1.-smoothstep(0.,1.4,d));}}
    p=vec2(x*15.+7.5,y*19.+9.5);b=vec2(8.6);m=floor(h1(i*.37+floor(uT*(.6+h1(i)*1.9)+h1(i*1.3)*9.)*3.3)*64.);k=vec4(mix(cA,cK,yk*.85),kt*mix(.80,1.,yk));`,f:'vec2 g=vec2(mod(m,8.),floor(m/8.));a=texture2D(uG,(g+v*.5+.5)/8.).a;'}]},
 /* 🫧 */
 lav:{yk:2.6,Y:`float A=0.;vec3 C=vec3(0.);vec2 q=p/uR.x;float H=uR.y/uR.x;for(int j=0;j<8;j++){float f=float(j),h=h1(f*3.3+1.),t=uT*(.050+.035*h)+f*1.7;vec2 c0=vec2(.5+.34*sin(f*2.4+uT*.045*(1.+h)),H*(.5-.47*cos(t)));float R=.085+.062*h1(f*7.1),d=length(q-c0),w=R*R/(d*d+.0008);A+=w;C+=w*(mod(f,3.)<.5?cA:mod(f,3.)<1.5?cC:cD);}C/=max(A,.001);
   r=I(cB*(.85+.15*uL),C,.13*min(A*A,1.));float k=smoothstep(.96,1.10,A),z=clamp(1.-1./max(A,1.),0.,1.);r=mix(r,C*mix(Z(vec3(.66),vec3(1.05)),Z(vec3(.36),vec3(.92)),smoothstep(0.,.85,z)),k*.94);r=I(r,mix(C,cK,.5),k*.20*pow(1.-z,4.));`},
 kristal:{S:`float e=length((p-vec2(.5,.42)*uR)/uR.x);r=I(cB*(.85+.15*uL),cA,.17*exp(-e*e*9.));r=I(r,cK,yl(p,33.,.4)*.4);`,
  P:[{n:54,js:kristal,u:'uE',v:`vec4 e=uE[int(i)];vec2 d=e.zw-e.xy;p=(e.xy+e.zw)*.5;b=vec2(length(d)*.5+.5,1.05);a=atan(d.y,d.x);k=vec4(i<29.5?mix(cA,cK,.35):i<41.5?mix(cD,cK,.25):cC,.72);`,f:'a=smoothstep(1.,.15,abs(v.y));'},
   {n:54,js:kristal,u:'uE',v:`vec4 e=uE[int(i)];p=e.xy;b=vec2(i<41.5?6.5:4.);k=vec4(mix(cA,cK,.5),.42);`,f:'float d=length(v);a=exp(-d*d*20.)+.30*max(0.,1.-d);'}]},
 akiskan:{yk:9,Y:`vec2 q=p/uR.x*1.05;float t=uT*.055;vec2 w=vec2(fb(q+vec2(t,-t*.7)),fb(q+vec2(5.2-t*.8,1.3+t)));float n=fb(q*1.1+w*2.1+t*.4),g=ns(q*1.3+w.yx*1.8-t*.5);vec3 c=mix(cA,cC,smoothstep(.30,.72,n));c=mix(c,cD,smoothstep(.42,.86,g)*.75);r=mix(cB,c,(.15+.33*smoothstep(.2,.8,n))*(1.-uL*.35));`},
 akis:{yk:9,Y:`vec2 q=(p-uR*.5)/uR.x;q=rt(uT*.055)*q;r=cB;vec2 a1=q-vec2(-.32,-.36),b1=q-vec2(.38,-.20),c1=q-vec2(.02,.52);r=I(r,cA,.40*exp(-dot(a1,a1)*4.2));r=I(r,cC,.32*exp(-dot(b1,b1)*4.6));r=I(r,cD,.30*exp(-dot(c1,c1)*4.));`},
 aurora:{yk:9,Y:`vec2 q=p/uR.x;float H=uR.y/uR.x,t=uT*.12;r=cB;vec2 a1=(q-vec2(.28+.16*sin(t),H*(.24+.07*cos(t*.8))))*vec2(1.,1.25),b1=(q-vec2(.78+.14*cos(t*.9),H*(.44+.08*sin(t*.7))))*vec2(1.,1.2),c1=(q-vec2(.45+.2*sin(t*.6+2.),H*(.82+.05*cos(t))))*vec2(.9,1.3);r=I(r,cA,.40*exp(-dot(a1,a1)*5.));r=I(r,cC,.30*exp(-dot(b1,b1)*5.5));r=I(r,cD,.30*exp(-dot(c1,c1)*4.5));`},
 dalga:{F:`float y=p.y/uR.y;r=cB;for(int j=0;j<4;j++){float f=float(j),x=p.x/uR.x,h=.60+.095*f+.030*sin(x*(3.4+f*.9)+uT*(.34+.07*f)+f*1.9)+.017*sin(x*(7.1-f)-uT*(.27+.05*f)+f),d=(y-h)*uR.y;vec3 c=j==0?cA:j==1?cC:j==2?cD:cA;float k=smoothstep(-.8,.8,d);r=I(r,c,k*.13*exp(-max(d,0.)/190.));r=I(r,mix(c,cK,.4),smoothstep(1.6,0.,abs(d))*.30);}`},
 kabarcik:{S:'r=I(cB,cA,.16*smoothstep(.35,1.05,u.y));r=I(r,cD,.05*smoothstep(.6,0.,u.y));',P:[{n:24,v:`float z=s.z*s.z,R=mix(4.,24.,z),H=uR.y+70.;p.y=uR.y+35.-mod(s.y*H+uT*mix(17.,42.,s.w*.5+z*.5),H);p.x=s.x*uR.x+sin(uT*(.5+s.w*.6)+s.y*30.)*mix(5.,16.,z);b=vec2(R);k=vec4(mix(cA,s.w>.6?cD:cK,.35),.9);`,f:'float d=length(v);a=smoothstep(.62,.97,d)*smoothstep(1.,.95,d)*.62+smoothstep(1.,.9,d)*.07+exp(-dot(v+vec2(.36,.42),v+vec2(.36,.42))*26.)*.8+exp(-dot(v-vec2(.40,.44),v-vec2(.40,.44))*30.)*.25;'}]},
 bokeh:{S:'r=I(cB,cA,.05*(1.-u.y));',P:[{n:16,v:`float z=s.z;p=vec2(s.x*uR.x,s.y*uR.y)+vec2(sin(uT*.13*(.5+s.w)+s.y*20.),cos(uT*.11*(.5+s.x)+s.w*20.))*40.;b=vec2(mix(16.,62.,z*z));k=vec4(s.w<.4?cA:s.w<.7?cC:s.w<.9?cD:cW,mix(.36,.17,z)*(.75+.25*sin(uT*.5+s.x*30.)));`,f:'float d=length(v);a=smoothstep(1.,.93,d)*(.66+.34*smoothstep(.55,.95,d));'}]},
 kure:{S:'r=I(cB*(.9+.1*uL),cA,.06*u.y);',P:[{n:9,v:`float z=fract(i*.381+s.z*.1),R=mix(11.,38.,z*z);p=vec2((.12+.78*fract(i*.618+.2))*uR.x,(.06+.86*fract(i*.271+.1))*uR.y)+vec2(sin(uT*.21+i*2.),cos(uT*.17+i*3.))*20.;b=vec2(R*2.);k=vec4(mod(i,4.)<.5?cD:mod(i,4.)<1.5?cA:mod(i,4.)<2.5?cC:cW,.30);`,f:HARE},
   {n:9,dolu:1,v:`float z=fract(i*.381+s.z*.1),R=mix(11.,38.,z*z);p=vec2((.12+.78*fract(i*.618+.2))*uR.x,(.06+.86*fract(i*.271+.1))*uR.y)+vec2(sin(uT*.21+i*2.),cos(uT*.17+i*3.))*20.;b=vec2(R);k=vec4(mod(i,4.)<.5?cD:mod(i,4.)<1.5?cA:mod(i,4.)<2.5?cC:cW,1.);`,f:KURES+`float l=max(0.,dot(N,normalize(vec3(-.45,-.6,.66))));r=mix(r,r*1.25+.16,uL)*(.16+.24*uL+.62*l)+vec3(1.)*pow(l,34.)*.75+r*.34*pow(1.-N.z,3.);a=smoothstep(1.,.95,d)*.94;`}]},
 /* ▫️ */
 izgara:{S:'r=I(cB,cA,.05*exp(-length((p-vec2(.5,.4)*uR)/uR.y)*2.6));',n0:(w,h)=>Math.ceil(w/26)*Math.ceil(h/26),
  P:[{n:'n0',v:`float C=ceil(uR.x/26.);vec2 o=vec2(mod(i,C)*26.+13.,floor(i/C)*26.+13.);float A=0.;vec2 it=vec2(0.);for(int j=0;j<2;j++){float f=float(j),q=uT/6.5+f*.5,g=floor(q),t=fract(q)*6.5;vec2 c0=vec2(h1(g*3.1+f*7.),h1(g*5.3+f*3.))*uR,d=o-c0;float l=length(d),w=exp(-pow((l-t*125.)/38.,2.))*(1.-t/6.5);A+=w;it+=d/max(l,1.)*w*6.;}p=o+it;b=vec2(1.1+1.7*A);k=vec4(mix(mix(cK,cA,.35),cA,min(A*1.4,1.)),.24+.72*min(A,1.));`,f:NOKTA}]},
 pusula:{S:'r=cB;',n0:(w,h)=>Math.ceil(w/39)*Math.ceil(h/39),
  P:[{n:'n0',v:`float C=ceil(uR.x/39.);p=vec2(mod(i,C)*39.+19.5,floor(i/C)*39.+19.5);vec2 h=uR*vec2(.5+.42*sin(uT*.23),.5+.40*sin(uT*.17+1.))-p;float l=length(h),y=exp(-l*l/42000.);a=atan(h.y,h.x)+(1.-y)*.9*sin(p.x*.011+p.y*.007+uT*.2);b=vec2(mix(7.,10.,y),mix(.75,1.15,y));m=y;k=vec4(mix(mix(cK,cA,.3),cA,y),mix(.24,.95,y));`,f:'a=smoothstep(1.,.2,abs(v.y))*smoothstep(1.,.9,abs(v.x))*(.45+.55*smoothstep(-1.,1.,v.x));'}]},
 zen:{F:`vec2 a1=vec2(.5,.42)*uR,b1=vec2(.13,.63)*uR,c1=vec2(.86,.73)*uR,d=p-a1,e=p-b1,g=p-c1;float R=uR.x*.082,Q=uR.x*.042,W=uR.x*.030;
   float it=sign(d.y)*R*1.15*exp(-(d.x*d.x/(R*R*4.)+d.y*d.y/(R*R*6.)))+sign(e.y)*Q*1.15*exp(-(e.x*e.x/(Q*Q*4.)+e.y*e.y/(Q*Q*6.)))+sign(g.y)*W*1.15*exp(-(g.x*g.x/(W*W*4.)+g.y*g.y/(W*W*6.)));
   float y=(p.y-it+3.2*sin(p.x*.013+uT*.16)+1.6*sin(p.x*.031-uT*.11))/15.,l=abs(fract(y)-.5)*15.;r=I(cB,mix(cK,cA,.25),.20*smoothstep(1.15,.2,abs(l-7.5+.6))+.035*smoothstep(7.5,0.,l));
   for(int j=0;j<3;j++){vec2 q=j==0?d/R:j==1?e/Q:g/W;float k=length(q);r*=1.-.35*smoothstep(1.35,.85,length(q-vec2(.12,.18)))*step(1.,k)*(1.-uL*.55);if(k<1.02){vec3 N=vec3(q,sqrt(max(0.,1.-k*k)));float s=max(0.,dot(N,normalize(vec3(-.45,-.62,.65))));r=mix(r,Z(vec3(.13,.135,.15),mix(cB,cK,.30))+Z(vec3(.30,.31,.34),vec3(.34))*s*s,smoothstep(1.02,.97,k));}}`},
 halka:{F:`vec2 q=p-vec2(.5,.42)*uR;float d=length(q),t=d-uT*7.,l=abs(fract(t/25.)-.5)*25.,k=smoothstep(1.35,.25,abs(l-12.5+.65)),ns0=fract(floor(t/25.)*.381);r=I(cB,cA,.10*exp(-d/uR.x*4.));r=I(r,mix(cA,ns0>.6?cC:cD,step(.35,ns0)*.7),k*.62*exp(-d/uR.x*1.35)*smoothstep(10.,40.,d));r=I(r,mix(cA,cK,.4),smoothstep(3.4,2.,d)*.9);`},
 /* 〰️ */
 akim:{S:'r=I(cB*(.9+.1*uL),cA,.05*u.y);',P:[{n:900,on:`vec2 yol(float x,float y){float a=y*.0052+uT*.02;return vec2(x,y+58.*sin(x*.0085+a*2.1+uT*.05)+26.*sin(x*.019-a*1.7+uT*.07)*(.6+.4*sin(a*3.)));}\n`,
  v:`float j=mod(i,5.),g=floor(i/5.),h=h1(g*1.13+3.),e=h1(g*2.71+8.),w=h1(g*3.9+5.),q=fract(h+uT*mix(.028,.060,w)),L=mix(6.,11.,w),x=q*(uR.x+160.)-80.-j*L*1.86;vec2 A=yol(x+L,e*(uR.y+160.)-80.),B=yol(x-L,e*(uR.y+160.)-80.),d=A-B;p=(A+B)*.5;b=vec2(length(d)*.5+.4,mix(.55,.95,w));a=atan(d.y,d.x);float t=1.-j/5.;k=vec4(mix(cA,e<.45?cD:cC,smoothstep(.2,.8,w)*.8),t*t*.85*smoothstep(0.,.12,q)*smoothstep(1.,.88,q));`,f:'a=smoothstep(1.,.15,abs(v.y));'}]},
 ipek:{S:'r=I(cB*(.9+.1*uL),cA,.07*exp(-abs(u.y-.42)*7.));',P:[{n:1296,on:`float eg(float x,float l){float g=floor(l/12.),f=mod(l,12.)/12.,z=sin(x*3.1416);return z*z*uR.y*(.085*sin(x*7.+g*2.1+uT*(.42+.09*g)+f*1.5)+.055*sin(x*12.-uT*.55+g*1.3+f*2.2)+.050*(f-.5)*sin(x*4.+uT*.3+g));}\n`,
  v:`float l=floor(i/36.),g=mod(i,36.),x0=g/36.,x1=(g+1.)/36.,f=mod(l,12.)/12.;vec2 A=vec2(x0*uR.x,uR.y*.42+eg(x0,l)),B=vec2(x1*uR.x,uR.y*.42+eg(x1,l)),d=B-A;p=(A+B)*.5;b=vec2(length(d)*.5+.35,.62);a=atan(d.y,d.x);float c0=floor(l/12.);k=vec4(mix(c0<.5?cA:c0<1.5?cC:cD,cK,.25*f),(.16+.42*f)*(.35+.65*sin(x0*3.1416)));`,f:'a=smoothstep(1.,.15,abs(v.y));'}]}
};
/* koi: yol + balık biçimi (gölge aynı biçim) */
{const yol=`float q=uT*(.10+.02*i)+i*1.9;vec2 A=vec2(.5+.40*sin(q)+.10*sin(q*2.3+i),.45+.33*sin(q*.7+i*1.3)+.07*cos(q*1.9))*uR,dq=vec2(.40*cos(q)+.23*cos(q*2.3+i),.231*cos(q*.7+i*1.3)-.133*sin(q*1.9))*uR;p=A;a=atan(dq.y,dq.x);float g=i<.5?1.:i<1.5?.82:i<2.5?.92:.72;b=vec2(47.,19.)*g;`;
 const bicim=`float dl=abs(m),x=v.x,y=v.y*.44-sin(x*3.-uT*4.2-dl*2.)*.055*(1.15-x),w=.215*sqrt(max(0.,1.-pow((x-.24)/.76,2.)));float gv=x>-.50?smoothstep(0.,.03,w-abs(y)):0.,ku=(x<-.40&&x>-1.)?smoothstep(0.,.04,(.05+.30*pow((-.40-x)/.60,1.3))-abs(y))*smoothstep(-1.,-.86+.35*(1.-smoothstep(0.,.2,abs(y))),x+.0):0.;float yz=smoothstep(0.,.05,.17-length(vec2((x-.38)*.9+abs(y)*.55,abs(y)-.24)*vec2(1.,1.5)));
  a=max(gv,max(ku*.72,yz*.55));if(m<0.){r=vec3(0.);}else{float n=sin(x*7.+dl*5.)*cos(y*15.+dl*3.+x*4.);vec3 b0=dl<.5?vec3(.97,.95,.92):dl<1.5?vec3(.96,.70,.24):dl<2.5?vec3(.97,.95,.92):vec3(.93,.52,.20),b1=dl<.5?vec3(.90,.34,.12):dl<1.5?vec3(.90,.42,.10):dl<2.5?vec3(.12,.12,.15):vec3(.98,.86,.66);r=mix(b0,b1,smoothstep(.02,.22,n)*gv);r*=.70+.34*smoothstep(.22,.0,abs(y));r=mix(r,vec3(.05),smoothstep(.034,.020,length(vec2(x-.80,abs(y)-.085))));r*=.92;}`;
 SC.koi.P=[{n:4,dolu:1,v:yol+'p+=vec2(8.,13.);k=vec4(0.,0.,0.,.30);m=-i-.001;',f:bicim},{n:4,dolu:1,v:yol+'k=vec4(1.);m=i;',f:bicim}]}
/* kristal: dönen tel çokyüzlüler (köşeler işlemcide, 54 çizgi) */
function kristal(t,w,h){const f=(1+Math.sqrt(5))/2,D=kristal.D||(kristal.D=(()=>{const v=[];for(const a of[-1,1])for(const b of[-f,f])v.push([0,a,b],[a,b,0],[b,0,a]);const k=(V,L)=>{const o=[];for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(Math.abs(Math.hypot(...V[i].map((x,q)=>x-V[j][q]))-L)<.01)o.push([V[i],V[j]]);return o};
  const oc=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],t4=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];return[k(v,2),k(oc,Math.SQRT2),k(t4,Math.sqrt(8)),k(t4,Math.sqrt(8))]})());
  const o=new Float32Array(54*4),R=w*.33/Math.hypot(1,f);let n=0;const yaz=(E,cx,cy,r,a,b)=>{const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),P=([x,y,z])=>{const X=x*ca+z*sa,Z=z*ca-x*sa,Y=y*cb-Z*sb,Q=1/(1+(y*sb+Z*cb)*.09);return[cx+X*r*Q,cy+Y*r*Q]};for(const[p,q]of E){const A=P(p),B=P(q);o.set([A[0],A[1],B[0],B[1]],n*4);n++}};
  yaz(D[0],w*.5,h*.42,R,t*.16,t*.11+.5);yaz(D[1],w*.5,h*.42,w*.115,-t*.24,t*.19);yaz(D[2],w*(.18+.03*Math.sin(t*.2)),h*(.84+.01*Math.cos(t*.3)),w*.026,t*.4,t*.3);yaz(D[3],w*(.80+.03*Math.cos(t*.17)),h*(.14+.01*Math.sin(t*.25)),w*.032,-t*.3,t*.35);return o}

/* ── motor ── */
const renk=h=>{const m=/^#?([0-9a-f]{6})/i.exec(String(h||'').trim()),n=parseInt(m?m[1]:'7aa2ff',16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]},kar2=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
/* açık temada ışıklar koyu-doygun mürekkebe döner */
const koyu=c=>{const mx=Math.max(...c),mn=Math.min(...c),o=(mx+mn)/2;return c.map(v=>cl((o+(v-o)*1.5)*.62,0,.86))};
function palet(p){const A=renk(p.acc),B=renk(p.bg),K=renk(p.ink),L=!!p.light,C=kar2(A,[1,.37,.64],.6),D=kar2(A,[.24,.88,.75],.55),W=kar2(A,[1,.80,.46],.82);return{L,cB:B,cA:L?koyu(A):A,cC:L?koyu(C):C,cD:L?koyu(D):D,cW:L?koyu(kar2(W,[.9,.5,.12],.5)):W,cK:L?kar2(K,A,.35):[1,1,1]}}
const VG='attribute vec2 c;varying highp vec2 v;void main(){v=vec2(c.x*.5+.5,.5-c.y*.5);gl_Position=vec4(c,0.,1.);}';
/* v üstten aşağı; dokular alttan yukarı → okurken DK() çevirir */
const tam=(on,g,son)=>PARCA+(on||'')+`void main(){vec2 u=v,p=u*uR;vec3 r=cB;float al=1.;\n${g}\n${son}}`;
const TON='r+=(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)/160.;';
const tuval=(w,h)=>{if(typeof OffscreenCanvas!=='undefined'&&!ANA)return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c},ANA=typeof document!=='undefined';
class Motor{
  constructor(cv){this.cv=cv;const g=this.g=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,powerPreference:'low-power',preserveDrawingBuffer:false});if(!g)throw Error('webgl yok');
    this.pr=new Map();this.T=40+Math.random()*200;this.N=2100;const q=new Float32Array(this.N*4*7),ix=new Uint16Array(this.N*6);let r=1234567;const R=()=>((r=Math.imul(r,1103515245)+12345>>>0)>>>8)/16777216;
    for(let i=0;i<this.N;i++){const s=[R(),R(),R(),R()];for(let j=0;j<4;j++)q.set([j&1?1:-1,j&2?1:-1,...s,i],(i*4+j)*7);ix.set([0,1,2,2,1,3].map(x=>x+i*4),i*6)}
    this.qb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.qb);g.bufferData(g.ARRAY_BUFFER,q,g.STATIC_DRAW);this.ib=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,ix,g.STATIC_DRAW);
    g.enableVertexAttribArray(0);g.enableVertexAttribArray(1);g.enableVertexAttribArray(2);g.vertexAttribPointer(0,2,g.FLOAT,false,28,0);g.vertexAttribPointer(1,4,g.FLOAT,false,28,8);g.vertexAttribPointer(2,1,g.FLOAT,false,28,24);g.disable(g.DEPTH_TEST);g.disable(g.DITHER);g.clearColor(0,0,0,1)}
  /* bütün programlar aynı anda derlemeye verilir, sonuç sonra sorulur (`hazir`) → ekran kartı süreci takılmaz */
  prog(ad,vs,fs){let p=this.pr.get(ad);if(p)return p;const g=this.g,y=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o},V=y(g.VERTEX_SHADER,vs),F=y(g.FRAGMENT_SHADER,fs),P=g.createProgram();g.attachShader(P,V);g.attachShader(P,F);g.bindAttribLocation(P,0,'c');g.bindAttribLocation(P,1,'s');g.bindAttribLocation(P,2,'i');g.linkProgram(P);
    p={P,V,F,ad,u:new Map()};this.pr.set(ad,p);return p}
  hazir(zorla){const g=this.g,x=this.px===undefined?this.px=g.getExtension('KHR_parallel_shader_compile'):this.px;for(const p of this.pr.values()){if(!p.V)continue;if(x&&!zorla&&!g.getProgramParameter(p.P,x.COMPLETION_STATUS_KHR))return false;
      if(!g.getProgramParameter(p.P,g.LINK_STATUS)&&!g.isContextLost())throw Error(p.ad+': '+(g.getShaderInfoLog(p.V)||'')+(g.getShaderInfoLog(p.F)||'')+(g.getProgramInfoLog(p.P)||''));g.deleteShader(p.V);g.deleteShader(p.F);p.V=p.F=null}return true}
  yer(p,n){let u=p.u.get(n);if(u===undefined)p.u.set(n,u=this.g.getUniformLocation(p.P,n));return u}
  doku(w,h,puruz){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);const f=puruz?g.NEAREST:g.LINEAR;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    const b=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,b);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,b,w,h}}
  sil(d){if(d){this.g.deleteTexture(d.t);if(d.b)this.g.deleteFramebuffer(d.b)}}
  /* sahne kur: programlar derlenir, dokular açılır. o:{sp,dn,ao,pal} */
  kur(k,o,w,h,d){const g=this.g,s=SC[k];if(!s)throw Error('sahne yok: '+k);if(this.k!==k)for(const[a,p]of this.pr)if(!a.startsWith(k+'.')&&this.pr.size>24){g.deleteProgram(p.P);this.pr.delete(a)}
    this.k=k;this.s=s;this.o=o;this.C=palet(o.pal);this.boy(w,h,d);const on=s.on||'';
    /* hepsi baştan derlensin: ilk karede takılma olmasın */
    if(s.S)this.pS=this.prog(k+'.S',VG,tam(on,s.S,'gl_FragColor=vec4(r,al);'));if(s.Y)this.pY=this.prog(k+'.Y',VG,tam(on,s.Y,'gl_FragColor=vec4(r,al);'));
    this.pF=this.prog(k+'.F',VG,tam(on,s.F||(s.S&&s.Y?'vec4 s0=DK(uS),y0=DK(uY);r=s0.rgb*(1.-y0.a)+y0.rgb;':s.S?'r=DK(uS).rgb;':'r=DK(uY).rgb;'),`r=ks(mix(cB,r,uO*(uL>.5?.84:.9)));${TON}gl_FragColor=vec4(r,1.);`));
    this.pP=(s.P||[]).map((q,i)=>this.prog(k+'.P'+i,TANE+(q.on||'')+(q.u?`uniform vec4 ${q.u}[54];`:'')+`void main(){vec2 p=vec2(0.),b=vec2(1.);float a=0.;k=vec4(1.);m=0.;\n${q.v}\nk.a*=uO;v=c;if(k.a<.004){gl_Position=vec4(2.,2.,0.,1.);return;}vec2 q0=c*b,P=p+vec2(q0.x*cos(a)-q0.y*sin(a),q0.x*sin(a)+q0.y*cos(a));gl_Position=vec4(P.x/uR.x*2.-1.,1.-P.y/uR.y*2.,0.,1.);}`,
      TANEF+`void main(){float a=1.;vec3 r=k.rgb;\n${q.f}\na=clamp(a,0.,1.)*k.a;if(uD>.5)r=ks(r);else a*=1.-.25*uK;gl_FragColor=vec4(r*a,a*uD);}`));
    if(s.G&&!this.gl)this.harf();this.ss=0;this.kn=0}
  boy(w,h,d){const g=this.g,W=Math.max(2,Math.round(w*d)),H=Math.max(2,Math.round(h*d));this.w=w;this.h=h;this.d=d;if(this.cv.width!==W||this.cv.height!==H){this.cv.width=W;this.cv.height=H}this.W=W;this.H=H;this.sil(this.dS);this.sil(this.dY);this.dS=this.dY=null;const s=this.s;
    if(s.S)this.dS=this.doku(W,H,s.sr);if(s.Y)this.dY=this.doku(Math.max(2,Math.ceil(w/s.yk)),Math.max(2,Math.ceil(h/(s.ye||s.yk))));this.ss=0;this.kn=0}
  ortak(p){const g=this.g,C=this.C,u=n=>this.yer(p,n);g.useProgram(p.P);g.uniform2f(u('uR'),this.w,this.h);g.uniform1f(u('uT'),this.T);g.uniform1f(u('uL'),C.L?1:0);g.uniform1f(u('uO'),this.op);g.uniform1f(u('uQ'),1/this.d);g.uniform1f(u('uK'),this.kk||0);for(const n of['cB','cA','cC','cD','cW','cK']){const l=u(n);if(l)g.uniform3fv(l,C[n])}g.uniform1i(u('uS'),0);g.uniform1i(u('uY'),1);const G=u('uG');if(G)g.uniform1i(G,2)}
  serme(p,d){const g=this.g;this.ortak(p);g.bindFramebuffer(g.FRAMEBUFFER,d?d.b:null);g.viewport(0,0,d?d.w:this.W,d?d.h:this.H);g.disable(g.BLEND);g.drawElements(g.TRIANGLES,6,g.UNSIGNED_SHORT,0)}
  /* durağan zemin: kare başına `n` şerit (14 şerit) → ağır sahne bile ekranı dondurmaz */
  zemin(n){const g=this.g,H=this.H;g.enable(g.SCISSOR_TEST);for(;n-->0&&this.ss<14;this.ss++){const a=Math.floor(H*this.ss/14),b=Math.floor(H*(this.ss+1)/14);g.scissor(0,a,this.W,b-a);this.serme(this.pS,this.dS)}g.disable(g.SCISSOR_TEST);return this.ss>=14}
  ciz(op,az=1){const g=this.g,s=this.s;this.op=op;g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,null);if(s.S&&this.ss<14){g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);if(!this.zemin(this.hep?14:2))return false}
    if(s.Y&&this.kn++%2===0){g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);this.serme(this.pY,this.dY)}
    if(this.dY){g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.dY.t)}g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.dS?this.dS.t:null);this.serme(this.pF,null);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
    (s.P||[]).forEach((q,i)=>{const p=this.pP[i],dn=cl(this.o.dn??1,.3,2);let n=q.n==='n0'?s.n0(this.w,this.h):q.n>=20&&!q.u&&!/^(ag|ipek|havai)$/.test(this.k)?q.n*dn*az:q.n;n=Math.min(this.N,Math.round(n));this.ortak(p);g.uniform1f(this.yer(p,'uD'),q.dolu||this.C.L?1:0);if(q.js)g.uniform4fv(this.yer(p,q.u+'[0]')||this.yer(p,q.u),q.js(this.T,this.w,this.h));g.drawElements(g.TRIANGLES,n*6,g.UNSIGNED_SHORT,0)});return true}
  harf(){const g=this.g,c=tuval(256,256),x=c.getContext('2d'),A='アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEFGHKLMNPRSTUVXYZ+*=<>';x.fillStyle='#fff';x.font='600 23px "Noto Sans Mono CJK JP","Noto Sans JP",monospace';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<64;i++)x.fillText(A[i%A.length],(i%8+.5)*32,(Math.floor(i/8)+.5)*32+1);
    this.gl=g.createTexture();g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,this.gl);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.activeTexture(g.TEXTURE0)}
}

/* ── döngü ── gelen: kur, ayar, boy, kal, dur, kay, kis, kucuk, bit · giden: {ok: sahne}, {olc: ms, s: sahne}, {yavas:1, s: sahne}, {bad: neden}, {kucuk: no, b: resim} */
const yolla=ANA?m=>self.TelGL.al&&self.TelGL.al(m):(m,t)=>postMessage(m,t||[]),RAF=self.requestAnimationFrame?f=>requestAnimationFrame(f):f=>setTimeout(()=>f(performance.now()),16);
let M=null,E=null,is=0,son=0,dur=0,alfa=0,hz=1,hzH=1,kk=1,kkH=1,sabit=0,ara=33,az=1,bildi=0,say=0,gec=0,bas0=0,olc=[],bek=0;
const bad=x=>{E=null;yolla({bad:String(x&&x.message||x).slice(0,300)})},uyan=()=>{if(!is&&M&&E&&!dur){is=1;son=0;RAF(kare)}};
function kare(t){is=0;if(!M||dur||!E)return;const iv=son?t-son:ara;
  if(iv>=ara-5){let hz0;try{hz0=M.hazir(t-bek>4000)}catch(x){return bad(x)}if(!hz0){is=1;RAF(kare);return}
    son=t;const dt=Math.min(iv,100)/1e3;hz+=(hzH-hz)*Math.min(1,dt*7);const kd=Math.abs(kkH-kk);kk=sabit||kd<.012?kkH:kk+(kkH-kk)*Math.min(1,dt*7);M.kk=kk;if(!hzH&&hz<.03&&alfa>=1&&kk===kkH)return;/* kaydırırken bekle: `kay` uyandırır */
    if(!sabit){M.T+=dt*hz*cl(E.o.sp??1,.2,2.5);if(M.T>3600)M.T-=3500}
    let ok;const t0=performance.now();try{ok=M.ciz((E.o.ao??1)*(sabit?1:alfa*alfa*(3-2*alfa)),az)}catch(x){return bad(x)}
    if(ok){alfa=Math.min(1,alfa+dt/.55);if(!bildi){bildi=1;bas0=t;yolla({ok:E.k})}
      /* ilk karelerde ekran kartının gerçek süresi ölçülür (en iyi 6 karede): ağırsa sayfa hemen bir kademe düşürür */
      if(olc&&olc.length<8){const px=new Uint8Array(4),g=M.g;g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);olc.push(performance.now()-t0);if(olc.length===8){yolla({olc:Math.min(...olc.slice(2)),s:E.k});olc=null}else if(sabit){is=1;RAF(kare);return}}
      if(sabit)return}
    /* kendini tartma: 150 karenin üçte biri gecikiyorsa sayfaya söyle */
    if(bildi&&t-bas0>3000&&iv<400&&hz>.6){say++;if(iv>ara*1.55)gec++;if(say>=150){if(gec>50)yolla({yavas:1,s:E.k});say=gec=0}}
    is=1;setTimeout(()=>RAF(kare),ok?Math.max(0,ara-15):0);return}
  is=1;RAF(kare)}
const IS={
  kur(m){if(m.cv){const c=m.cv;c.addEventListener('webglcontextlost',e=>{e.preventDefault();M=null});c.addEventListener('webglcontextrestored',()=>{try{M=new Motor(c);basla()}catch(x){bad(x)}});M=new Motor(c)}if(!M)return;const yeni=!E||E.k!==m.k;E=m;IS.kal(m);if(yeni){alfa=0;M.T=40+Math.random()*200;olc=[]}basla()},
  /* hız / yoğunluk / belirginlik / renk: sahne aynı kalır */
  ayar(m){if(!E||!M)return;const r=JSON.stringify(E.o.pal)!==JSON.stringify(m.o.pal);E.o=m.o;M.o=m.o;if(r){M.C=palet(m.o.pal);M.ss=0;M.kn=0}uyan()},
  /* boy / kademe değişti: aynı görevde baştan çizilir, ekran boş kalmaz */
  boy(m){if(!E||!M)return;Object.assign(E,{w:m.w,h:m.h,d:m.d});IS.kal(m);M.boy(m.w,m.h,m.d);if(bildi)try{M.hep=1;M.ciz((E.o.ao??1)*(sabit?1:alfa*alfa*(3-2*alfa)),az)}catch(x){return bad(x)}finally{M.hep=0}olc=[];uyan()},
  kal(m){ara=m.ara||33;az=m.az||1;sabit=!!m.sabit;say=gec=0},
  dur(m){dur=m.v;if(!dur)uyan()},
  kay(m){hzH=m.v?0:1;if(hzH)uyan()},
  /* 1: yazılar zeminin üstünde (liste, ayarlar) → parlak yerler kısılır · 0: sohbet / arka planı izle */
  kis(m){if(kkH!==m.v){kkH=m.v;if(!E)kk=kkH;uyan()}},
  kucuk(m){Q.push(m);if(Q.length===1){clearTimeout(qt);qt=setTimeout(kucukYap,20)}},
  bit(){birak(M);birak(KM);M=KM=E=null;Q.length=0}};
const birak=m=>{const x=m&&m.g.getExtension('WEBGL_lose_context');if(x)x.loseContext()};
function basla(){bildi=0;bek=performance.now();M.kur(E.k,E.o,E.w,E.h,E.d);if(sabit)M.T=60;uyan()}
/* küçük önizlemeler: kendi tuvalinde sırayla, araya nefes koyarak; iş bitince 15 sn sonra bellek bırakılır */
let KM=null,qt=0;/* sayfa içi kipte resim piksel piksel alınır: eski Chrome'da WebGL tuvalini 2B tuvale çizmek boş resim veriyor */const kopya=({g,W,H})=>{const px=new Uint8Array(W*H*4),c=tuval(W,H),x=c.getContext('2d'),d=x.createImageData(W,H),s=W*4;g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,px);for(let i=0;i<H;i++)d.data.set(px.subarray((H-1-i)*s,(H-i)*s),i*s);x.putImageData(d,0,0);return c};
const Q=[],KT={havai:63.4,carpisma:58,kayan:61.2,matrix:70};
function kucukYap(){qt=0;const m=Q.shift();if(!m){birak(KM);KM=null;return}try{if(!KM){KM=new Motor(tuval(8,8));KM.hep=1}const w=m.vw,h=w*m.h/m.w;KM.kur(m.k,{sp:1,dn:.8,ao:1,pal:m.pal},w,h,m.w*m.d/w);KM.hazir(1);KM.T=KT[m.k]||60;KM.ciz(1);if(ANA)yolla({kucuk:m.no,b:kopya(KM)});else{const b=KM.cv.transferToImageBitmap();yolla({kucuk:m.no,b},[b])}}catch(x){yolla({kucuk:m.no,hata:String(x&&x.message||x).slice(0,400)})}
  qt=setTimeout(kucukYap,Q.length?24:15000)}
const al=m=>{const f=IS[m.t];if(f)try{f(m)}catch(x){bad(x)}};
if(ANA)self.TelGL={post:al,al:null};else self.onmessage=e=>al(e.data);
})();
