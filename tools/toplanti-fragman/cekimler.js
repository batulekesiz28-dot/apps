// Plan listesi (fragmanın kurgusu): b–s film saniyesi (müzik 120 vuruş: her vuruş 0,5 sn). kam = kamera, kur = sahne.
const p4=i=>String(Math.max(0,i)).padStart(4,'0'),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const N={arama:432,kar:581,delik:270,yagmur:216,gurultu:392,at:297,izle:432,tahta:297,paylas:513,secici:446,yak:365,oyun:297,zengin:297,gece:600,lumen:123};
const son=a=>(N[a]??(a.startsWith('zemin')?9999:96))-1;
const C32=[0,.031,1,.9375],C169=[.05,0,.9,1],G={kar:C32,delik:C32,yagmur:C32,secici:C169};
/* e(ad, çekim saniyesi, parlaklık) */
const e=(ad,sn,g=1,o={})=>({u:`/cek/${ad}/${p4(Math.min(son(ad),Math.round(sn*60)))}.jpg`,g,k:G[ad]||(ad.startsWith('zemin')||ad.startsWith('tasarim')?C169:[0,0,1,1]),...o});
const es=x=>(x=cl(x))*x*(3-2*x),cik=x=>1-Math.pow(1-cl(x),3),gir=x=>Math.pow(cl(x),2.2),hiz=x=>1-Math.pow(1-cl(x),6);
const g=(a,b,t)=>a+(b-a)*t,v=(a,b,t)=>a.map((x,i)=>g(x,b[i],t));
/* iki kamera arası: A,B = {p,h,f,r,od,ac}; tür = yumuşatma */
const ara=(A,B,s,E=es)=>t=>{const k=E(t/s),o={};for(const q of Object.keys(A))o[q]=Array.isArray(A[q])?v(A[q],B[q]??A[q],k):typeof A[q]==='number'?g(A[q],B[q]??A[q],k):A[q];return o};
/* monitör, telefon, dizüstü üstünde ekran noktasından dünya noktası (u,v 0–1, d = önündeki uzaklık) */
const MON=[.05,0,-.22],M=(u,w,d=0,x=0,y=0)=>[MON[0]+(u-.5)*.608+x,.318+(.5-w)*.38+y,MON[2]+.0068+d];
const DZ=[-.52,0,.06,.42],KAP=-.3;
const don=(P,q)=>{const[x,y,z,yaw=0,pit=0,rol=0]=P;let[a,b,c]=q;[a,b]=[a*Math.cos(rol)-b*Math.sin(rol),a*Math.sin(rol)+b*Math.cos(rol)];[b,c]=[b*Math.cos(pit)-c*Math.sin(pit),b*Math.sin(pit)+c*Math.cos(pit)];[a,c]=[a*Math.cos(yaw)+c*Math.sin(yaw),-a*Math.sin(yaw)+c*Math.cos(yaw)];return[x+a,y+b,z+c]};
const TF=(P,u,w,d=0,x=0,y=0)=>don(P,[(u-.5)*.0694+x,(.5-w)*.1502+y,.0043+d]);
const LF=(u,w,d=0,x=0,y=0)=>{const[b,c]=[.109+(.5-w)*.193+y,d+.0008],a=(u-.5)*.309+x,B=b*Math.cos(KAP)-c*Math.sin(KAP)+.0105,Cc=b*Math.sin(KAP)+c*Math.cos(KAP)-.108;return don(DZ,[a,B,Cc])};
const YAT=[.16,.0046,.27,.5,-Math.PI/2],DIK=[-.2,.0765,.17,.28,-.26];
const YER={mon:[...MON,0],kla:[.03,0,.1,0],far:[.27,0,.12,-.15],kup:[-.27,0,-.02,.6],lab:[.66,0,-.22,-2.3],bit:[-.78,0,-.34,0],kul:[.42,.058,.03,.55,-.12],ord:[.375,0,-.17,-.9,0,0,.34],saa:[-.36,0,-.24,.35,0,0,.52],tel:YAT};
const Y=(o={})=>({...YER,...o}),LAMBA=q=>({p:[.44,.40,-.08],h:[.3,0,.02],g:q});
const SOGUK={golge:[.0,.003,.010],gama:[1.03,1,.96]},ILIK={golge:[.005,.002,.004],gama:[.97,1,1.05]};
const sars=(t,g,f=9)=>[Math.sin(t*97)*g*Math.exp(-t*f),Math.sin(t*83+1)*g*Math.exp(-t*f)]; // vuruş sarsıntısı
const vur=(K,q=.012)=>t=>{const k=K(t),s=sars(t,q);return{...k,p:[k.p[0]+s[0]*.4,k.p[1]+s[1]*.4,k.p[2]],h:[k.h[0]+s[0],k.h[1]+s[1],k.h[2]]}};
const par=t=>t<.09?1.35-t*4:1; // kesmede ekran bir an parlar
const L=[];let Z=0;const ek=(sn,kam,kur,o={})=>{L.push({b:Z,s:Z+sn,kam,kur,...o});Z+=sn};
const titre=(t,l)=>l.reduce((a,z)=>a+(t>z&&t<z+.42?Math.sin(t*260)*.00055:0),0);

/* ——— 1 · gece ——— */
ek(5,ara({p:[.47,.050,.60],h:[-.02,.075,.12],f:30,od:.45,ac:.0030,r:-2},{p:[.325,.105,.43],h:[.135,.012,.245],f:29,od:.25,ac:.0026,r:0},5),
 t=>({yer:Y({tel:[YAT[0]+titre(t,[.9,2.6]),YAT[1],YAT[2],.95,YAT[4]],kla:0,far:0,kup:[-.17,0,.0,.9]}),kar:1,toz:0,ay:.55,ekran:{tel:e('gece',t<2.6?.55+cl(t-1)*1.0:1.55+(t-2.6)*.4,t<.9?0:cl((t-.9)*7)*1.15,{guc:2.4})},renk:{...SOGUK,poz:1.15},ac:cl(t*.8),lamba:{g:0}}));
ek(3,ara({p:TF(YAT,.72,1.2,.125),h:TF(YAT,.48,.70),f:27,ac:.0032,r:-7},{p:TF(YAT,.40,1.12,.105),h:TF(YAT,.40,.78),f:27,ac:.0032,r:-3},3,x=>x),
 t=>({yer:Y(),kar:1,ay:.4,ekran:{tel:e('gece',3.55+t*1.12,1.05,{guc:2})},renk:SOGUK}));
ek(2,ara({p:TF(YAT,.9,1.35,.14),h:TF(YAT,.5,.50),f:30,ac:.004,r:8},{p:TF(YAT,.75,1.15,.115),h:TF(YAT,.52,.50),f:27,ac:.004,r:5},2),
 t=>({yer:Y({tel:[YAT[0]+titre(t,[.05,.75,1.45]),...YAT.slice(1)]}),kar:1,ay:.4,ekran:{tel:e('gece',7.15+t,1.2,{guc:2.6})},renk:SOGUK}));
ek(1,ara({p:[.55,.22,1.0],h:[.02,.2,-.1],f:33,ac:.004},{p:[.40,.19,.82],h:[.03,.22,-.1],f:31,ac:.004},1,gir),
 t=>({yer:Y(),kar:1,ay:.6,ekran:{tel:e('gece',9.2+t*.5,1.2*(1-cl((t-.55)*4)),{guc:2.6}),mon:e('arama',2.6,gir((t-.45)/.55)*.28*(Math.sin(t*70)>-.3?1:.35))},ac:t>.94?0:1,renk:SOGUK}));
/* ——— 2 · vuruş: herkes burada ——— */
ek(2,vur(ara({p:[-.30,.055,.80],h:[.06,.25,-.2],f:36,ac:.004,r:3},{p:[-.12,.075,.56],h:[.05,.29,-.2],f:36,ac:.004,r:1},2,cik)),
 t=>({yer:Y(),kar:1,ekran:{mon:e('arama',3.1+t,1.12*par(t)),tel:e('gece',9.9,.5)},lamba:LAMBA(.35)}));
ek(2,ara({p:M(1.16,.30,.17),h:M(.72,.30),f:26,ac:.004,r:-3},{p:M(1.02,.36,.15),h:M(.66,.30),f:26,ac:.004,r:-2},2,x=>x),
 t=>({yer:Y(),kar:1,ekran:{mon:e('arama',5.0+t,1.05*par(t))},lamba:LAMBA(.35)}));
/* kar */
ek(2.25,vur(ara({p:M(.06,.84,.15),h:M(.21,.58),f:30,ac:.0030,r:0},{p:M(.14,.76,.10),h:M(.22,.575),f:30,ac:.0030,r:0},2.25,x=>x),.004),
 t=>({yer:Y(),kar:1,ekran:{mon:e('kar',3.6+t,1.25*par(t))},renk:SOGUK}));
ek(1.75,ara({p:M(.62,1.10,.13),h:M(.44,.90),f:26,ac:.003,r:-6},{p:M(.30,1.06,.11),h:M(.34,.90),f:26,ac:.003,r:-3},1.75,cik),
 t=>({yer:Y(),kar:1,ekran:{mon:e('kar',7.4+t*1.05,1.25*par(t))},renk:SOGUK}));
/* kara delik */
ek(2.25,vur(ara({p:[.44,.16,.36],h:M(.66,.52),f:33,ac:.004,r:-11},{p:[.30,.20,.24],h:M(.66,.52),f:33,ac:.004,r:-7},2.25)),
 t=>({yer:Y(),kar:1,ekran:{mon:e('delik',1.05+t*.8,1.25*par(t))},lamba:{g:0},renk:ILIK}));
ek(1.75,ara({p:M(.96,.80,.12),h:M(.80,.56),f:30,ac:.003,r:16},{p:M(.84,.64,.062),h:M(.79,.52),f:30,ac:.003,r:2},1.75,gir),
 t=>({yer:Y(),ekran:{mon:e('delik',2.2+t*.42,1.2*par(t))},renk:ILIK,ac:t>1.7?0:1}));
/* yanan mesaj */
ek(2,vur(ara({p:TF(DIK,1.7,1.12,.17),h:TF(DIK,.62,.86),f:28,ac:.004,r:5},{p:TF(DIK,1.15,1.05,.115),h:TF(DIK,.64,.88),f:27,ac:.004,r:2},2),.003),
 t=>({yer:Y({tel:DIK,ord:0}),kar:1,ay:.45,ekran:{tel:e('yak',.75+t*.62,1.3,{guc:4})},renk:ILIK}));
ek(2,ara({p:TF(DIK,.15,1.0,.066),h:TF(DIK,.62,.905),f:28,ac:.0024,r:-10},{p:TF(DIK,.40,.99,.060),h:TF(DIK,.70,.88),f:28,ac:.0024,r:-6},2,x=>x),
 t=>({yer:Y({tel:DIK,ord:0}),ay:.4,ekran:{tel:e('yak',1.62+t*.52,1.35*par(t),{guc:6})},renk:ILIK}));
/* yağmur, dizüstünde */
ek(2,vur(ara({p:[-.22,.050,.44],h:LF(.40,.80),f:34,ac:.004,r:5},{p:[-.36,.044,.36],h:LF(.36,.74),f:34,ac:.004,r:3},2),.004),
 t=>({yer:Y({diz:DZ,kup:0,saa:0,bit:[-.98,0,-.2,0]}),kar:1,ekran:{diz:e('yagmur',.2+t,1.35*par(t),{guc:1.6})},renk:SOGUK}));
ek(2,ara({p:LF(.0,1.06,.075),h:LF(.24,.72),f:30,ac:.0028,r:-5},{p:LF(.05,.94,.072),h:LF(.22,.62),f:30,ac:.0028,r:-8},2,x=>x),
 t=>({yer:Y({diz:DZ,kup:0,saa:0}),kar:1,ekran:{diz:e('yagmur',1.5+t,1.35*par(t))},renk:SOGUK}));
/* ekran paylaşımı */
ek(2.25,vur(ara({p:[.66,.21,.50],h:[.16,.24,-.2],f:32,ac:.006,r:-3,od:.86},{p:[.56,.19,.42],h:[.12,.25,-.2],f:31,ac:.006,r:-1,od:.76},2.25)),
 t=>({yer:Y({kul:[.44,.058,.20,.75,-.12]}),kar:1,ekran:{mon:e('paylas',2.9+t,1.1*par(t))},lamba:LAMBA(.25)}));
ek(1.75,ara({p:M(.26,.72,.26),h:M(.42,.50),f:33,ac:.003,r:4},{p:M(.38,.64,.14),h:M(.45,.50),f:33,ac:.003,r:0},1.75,gir),
 t=>({yer:Y(),ekran:{mon:e('paylas',5.0+t*1.2,1.12*par(t))}}));
/* hızlanıyor: birer saniye */
ek(1,vur(ara({p:TF(DIK,-.35,.95,.14),h:TF(DIK,.5,.68),f:28,ac:.0035,r:-6},{p:TF(DIK,.05,.86,.115),h:TF(DIK,.5,.68),f:28,ac:.0035,r:-3},1,cik),.003),
 t=>({yer:Y({tel:DIK,ord:0}),kar:1,ekran:{tel:e('oyun',2.05+t*.9,.66,{guc:2})}}));
ek(1,ara({p:M(.42,.10,.32),h:M(.44,.44),f:34,ac:.003,r:12},{p:M(.46,.20,.26),h:M(.45,.45),f:32,ac:.003,r:6},1,cik),
 t=>({yer:Y(),ekran:{mon:e('tahta',.9+t*2.3,.55*par(t))}}));
ek(1,ara({p:M(.98,.62,.20),h:M(.76,.36),f:31,ac:.0035,r:-7},{p:M(.88,.54,.15),h:M(.74,.36),f:29,ac:.0035,r:-3},1,cik),
 t=>({yer:Y(),ekran:{mon:e('zemin/koi',.1+t,1.35*par(t))}}));
ek(1,vur(ara({p:[-.18,.12,.30],h:M(.5,.42),f:38,ac:.004,r:6},{p:[-.06,.18,.16],h:M(.5,.42),f:38,ac:.004,r:2},1,hiz),.01),
 t=>({yer:Y(),kar:1,ekran:{mon:e('at',.45+t,1.15*par(t))}}),{ornek:22});
ek(2,vur(ara({p:[-.62,.30,.62],h:[.0,.26,-.18],f:32,ac:.005,r:-2},{p:[-.40,.26,.52],h:[.02,.27,-.18],f:32,ac:.005,r:0},2,x=>x),.005),
 t=>({yer:Y(),kar:1,ekran:{mon:e('izle',1.9+t,1.1*par(t))},lamba:LAMBA(.2)}));
ek(2,ara({p:M(.28,.5,.17),h:M(.50,.44),f:32,ac:.0028,r:10},{p:M(.74,.42,.17),h:M(.52,.46),f:32,ac:.0028,r:-6},2),
 t=>({yer:Y(),ekran:{mon:e('secici',1.5+t*2.3,1.35*par(t))}}));
/* ——— 3 · gürültü ——— */
const TIK=51,gz=z=>e('gurultu',cl(2.75-(TIK-z),0,6.4),1.2);
ek(2,vur(ara({p:[.50,.14,.52],h:[.08,.27,-.2],f:33,ac:.004,r:-6,sars:3},{p:[.40,.15,.42],h:[.07,.28,-.2],f:33,ac:.004,r:-3,sars:3},2)),
 t=>({yer:Y(),kar:1,ekran:{mon:gz(43+t)},lamba:LAMBA(.3)}));
ek(1.5,ara({p:[.60,.075,.235],h:[.42,.052,.03],f:27,ac:.0045,r:4,sars:4},{p:[.565,.07,.205],h:[.42,.052,.03],f:27,ac:.0045,r:2,sars:4},1.5,x=>x),
 t=>({yer:Y(),ay:.8,ekran:{mon:gz(45+t)},lamba:{p:[.60,.34,-.16],h:[.42,.05,.04],g:1.5}}));
ek(1.5,ara({p:M(.30,.86,.24),h:M(.50,.50),f:32,ac:.0035,r:7,sars:4},{p:M(.40,.74,.19),h:M(.51,.52),f:32,ac:.0035,r:4,sars:4},1.5),
 t=>({yer:Y(),ekran:{mon:gz(46.5+t)}}));
ek(3,ara({p:M(.84,.80,.15),h:M(.60,.55),f:30,ac:.003,r:-8,sars:3},{p:M(.70,.63,.062),h:M(.672,.572),f:27,ac:.0024,r:0,sars:1},3,x=>es(x)),
 t=>({yer:Y(),ekran:{mon:gz(48+t)}}));
/* sessizlik */
ek(2,ara({p:[.05,1.25,.55],h:[.05,0,.0],f:36,ac:.001,sars:0,ust:[0,0,-1]},{p:[.05,1.21,.54],h:[.05,0,.0],f:36,ac:.001,sars:0,ust:[0,0,-1]},2,x=>x),
 t=>({yer:Y({diz:DZ,kup:0}),toz:1,ekran:{mon:gz(51+t),tel:e('gece',9.9,.7)},lamba:LAMBA(.5)}));
ek(2.5,ara({p:M(.36,.62,.30),h:M(.33,.63),f:28,ac:.003,sars:.4},{p:M(.34,.63,.21),h:M(.32,.63),f:28,ac:.003,sars:.4},2.5),
 t=>({yer:Y(),ekran:{mon:e('arama',2.35+t*.55,1.05)},ac:t>2.42?0:1}));
ek(.5,t=>({p:[0,.5,1],h:[0,0,0],f:30}),t=>({yer:Y(),ekran:{},ac:0}),{ornek:1});
/* ——— 4 · patlama ——— */
ek(1,vur(ara({p:M(.20,.98,.30),h:M(.42,.5),f:40,ac:.003,r:-14},{p:M(.42,.66,.115),h:M(.43,.5),f:40,ac:.003,r:0},1,cik),.016),
 t=>({yer:Y(),flas:t<.05?.55:0,ekran:{mon:e('paylas',5.6+t*1.6,1.15*par(t))}}),{ornek:20});
const ZE=['kuzey','ates','nebula','okyanus','retro','galaksi'];
ek(3,t=>{const a=-.75+t*.46;return{p:[MON[0]+Math.sin(a)*.54,.19+.07*Math.sin(t*.8),MON[2]+.06+Math.cos(a)*.54],h:[MON[0],.30,MON[2]],f:32-t*.6,ac:.0045,r:-7+t*3.2}},
 t=>{const i=Math.min(5,Math.floor(t*2)),q=t*2-i;return{yer:Y(),kar:1,ekran:{mon:e('zemin/'+ZE[i],.1+q*.5,1.25*par(q/2)),tel:e('gece',9.9,.4)}}});
const TA=['Neon','Şeker','Orman','Uçan paneller','Gün batımı','Çizgi','Kuzey ışığı','Balonlar'];
ek(2,t=>({p:[.46-t*.2,.32-t*.03,.44-t*.03],h:[.05,.30,-.2],f:32,ac:.0045,r:6-t*5}),
 t=>{const i=Math.min(7,Math.floor(t*4)),q=t*4-i;return{yer:Y(),kar:1,ekran:{mon:e('tasarim/'+TA[i],.3+q*.25,1.05*par(q/4))}}});
ek(1,vur(ara({p:TF(DIK,.9,.95,.07),h:TF(DIK,.35,.72),f:32,ac:.0026,r:9},{p:TF(DIK,.55,.86,.062),h:TF(DIK,.35,.74),f:32,ac:.0026,r:4},1,hiz),.003),
 t=>({yer:Y({tel:DIK,ord:0}),ekran:{tel:e('oyun',2.35+t,.66*par(t))}}),{ornek:22});
ek(1,vur(ara({p:TF(DIK,.62,1.02,.055),h:TF(DIK,.66,.89),f:30,ac:.0022,r:-14},{p:TF(DIK,.72,1.0,.075),h:TF(DIK,.68,.86),f:34,ac:.0022,r:-4},1,cik),.003),
 t=>({yer:Y({tel:DIK,ord:0}),ay:.3,ekran:{tel:e('yak',1.85+t*.55,1.45*par(t),{guc:6})},renk:ILIK}),{ornek:22});
ek(1,vur(ara({p:M(.62,.72,.24),h:M(.70,.36),f:34,ac:.003,r:12},{p:M(.70,.60,.21),h:M(.72,.40),f:32,ac:.003,r:5},1,hiz)),
 t=>({yer:Y(),ekran:{mon:e('zemin/sehir',.2+t,1.5*par(t))}}),{ornek:22});
ek(1,ara({p:M(.90,.62,.24),h:M(.56,.42),f:34,ac:.003,r:-12},{p:M(.74,.56,.20),h:M(.53,.42),f:32,ac:.003,r:-6},1,cik),
 t=>({yer:Y(),ekran:{mon:e('tahta',1.7+t*2,.55*par(t))}}));
ek(1,vur(ara({p:M(.40,1.12,.14),h:M(.42,.80),f:34,ac:.0028,r:-9},{p:M(.42,1.02,.10),h:M(.42,.84),f:34,ac:.0028,r:-3},1,cik),.004),
 t=>({yer:Y(),ekran:{mon:e('kar',7.7+t*1.1,1.3*par(t))},renk:SOGUK}));
ek(1,vur(ara({p:[-.34,.10,.36],h:M(.42,.45),f:38,ac:.004,r:8},{p:[-.18,.14,.22],h:M(.42,.45),f:38,ac:.004,r:2},1,hiz)),
 t=>({yer:Y(),kar:1,ekran:{mon:e('izle',1.4+t*1.1,1.12*par(t))}}),{ornek:22});
ek(1,ara({p:TF(DIK,1.5,.70,.13),h:TF(DIK,.5,.62),f:30,ac:.0035,r:-9},{p:TF(DIK,.95,.66,.10),h:TF(DIK,.5,.60),f:30,ac:.0035,r:-4},1,cik),
 t=>({yer:Y({tel:DIK,ord:0}),kar:1,ekran:{tel:e('zengin',2.3+t*1.3,.66*par(t))}}));
ek(1,vur(ara({p:M(.98,.80,.18),h:M(.80,.55),f:34,ac:.003,r:18},{p:M(.82,.60,.075),h:M(.79,.53),f:34,ac:.003,r:0},1,hiz)),
 t=>({yer:Y(),ekran:{mon:e('delik',2.0+t*.7,1.25*par(t))},renk:ILIK}),{ornek:22});
ek(2,vur(ara({p:[-.95,.16,.70],h:[-.1,.2,-.1],f:36,ac:.004,r:6},{p:[.10,.26,1.02],h:[-.04,.22,-.1],f:38,ac:.004,r:0},2,es)),
 t=>({yer:Y({diz:DZ,tel:[.20,.0765,.2,-.3,-.26],kup:0,saa:0,kul:[.47,.058,.05,.5,-.12]}),kar:1,ekran:{mon:e('paylas',3+t,1.1*par(t)),diz:e('yagmur',1+t,1.3),tel:e('oyun',2+t,.7)},lamba:LAMBA(.35)}));
/* nefes: birlikte izleme */
ek(4,ara({p:[-.62,.30,.98],h:[.0,.25,-.2],f:31,ac:.007,od:1.32,r:0,sars:.5},{p:[-.38,.28,.90],h:[.01,.26,-.2],f:30,ac:.007,od:1.18,r:0,sars:.5},4,x=>x),
 t=>({yer:Y(),kar:1,ekran:{mon:e('izle',2.55+t*.72,1.0)},lamba:LAMBA(.55),renk:ILIK,ac:t>3.9?0:1}));
/* ——— 5 · son yükseliş: yarımşar saniye ——— */
const kisa=(p,h,f,r,ad,sn,h1=1,o={})=>ek(.5,vur(t=>({p:v(p,h,.02+.16*cik(t/.5)),h,f,ac:.0026,r:r*(1-t)}),.004),t=>({yer:o.tel?Y({tel:DIK,ord:0}):Y(),ekran:{[o.tel?'tel':'mon']:e(ad,sn+t*h1,1.2*par(t),o.tel?{guc:4}:{})},renk:o.renk}),{ornek:24});
kisa(M(.20,.40,.12),M(.26,.26),34,-8,'arama',5.6);
kisa(M(.80,.42,.12),M(.70,.28),34,8,'arama',6.1);
kisa(M(.22,.74,.12),M(.285,.61),34,-6,'arama',6.4);
kisa(M(.70,.90,.12),M(.72,.765),34,6,'arama',6.7);
kisa(M(.33,.70,.09),M(.405,.545),36,-12,'paylas',7.2,1.6);
kisa(TF(DIK,.9,1.0,.06),TF(DIK,.66,.88),32,10,'yak',1.95,.6,{tel:1,renk:ILIK});
kisa(M(.90,.70,.08),M(.79,.53),34,-14,'delik',2.5,.6,{renk:ILIK});
kisa(M(.30,1.0,.07),M(.38,.90),32,6,'kar',2.2,1,{renk:SOGUK});
ek(4,t=>{const k=es(t/4);return{p:v([.05,.30,.12],[-.10,.62,1.75],k),h:v([.05,.31,-.21],[-.08,.10,-.02],k),f:g(38,33,k),ac:.003,r:g(-4,0,k)}},
 t=>({yer:Y({diz:DZ,tel:[.20,.0765,.2,-.3,-.26],kup:0,saa:0,kul:[.47,.058,.05,.5,-.12]}),kar:1,ekran:{mon:e('arama',3.1+t,1.15*par(t)),diz:e('kar',3.4+t,1.35),tel:e('yak',1.1+t*.4,1.2,{guc:3})},lamba:LAMBA(.35),flas:0}));
/* ——— 6 · ad ve son ——— */
ek(8,t=>({p:[0,.5,1],h:[0,0,0],f:30}),t=>({yer:Y(),ekran:{},ad:t}),{ornek:1,ad:1});
ek(1.75,ara({p:[.30,.060,.13],h:[.355,.047,-.17],f:20,ac:.004,r:2,od:.30},{p:[.31,.058,.09],h:[.36,.048,-.17],f:20,ac:.004,r:0,od:.26},1.75),
 t=>({yer:Y({tel:[.262+titre(t,[.1,.8]),.0765,-.13,1.25,-.2],kul:0,far:0,kla:0}),kar:1,ay:.9,kon:{p:[.275,.10,-.10],h:[.375,.05,-.17],c:'#9fd8c4',g:.05*cl(t*9)*(Math.sin(t*9)>-.4?1:.6)},ekran:{tel:e('gece',7.4+t,1.3*cl(t*9)*(Math.sin(t*9)>-.4?1:.7),{guc:26})},renk:SOGUK,ac:t>1.7?0:1}),{ornek:20});
ek(2.25,t=>({p:[0,.5,1],h:[0,0,0],f:30}),t=>({yer:Y(),ekran:{},yazi:t,ac:1}),{ornek:1,ad:1});
export const CEKIM=L,SURE=Z;
