/* öğrenme ayrı iş parçacığında: ekran donmaz */
import{Model,Kirpma,ayikla,gurultu}from'./cekirdek.mjs?v=1';
onmessage=e=>{try{const{ornek,oran}=e.data,o=ayikla(ornek);if(o.length<60)throw new Error('az');const m=new Model(),r=m.fit(o,oran),k=new Kirpma();k.fit(o.filter(z=>!z.bas));postMessage({m:JSON.parse(m.json()),k:k.json(),s:gurultu(m,o),n:o.length,r})}catch(x){postMessage({hata:String(x?.message||x)})}};
