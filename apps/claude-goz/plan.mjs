/* Kalibrasyon planı (uygulama ve testler aynı planı kullanır). ms: hedefte kalma */
const a=.06,b=.94,c=.27,d=.73;
export const NOKTA=[[.5,.5],[a,a],[.5,a],[b,a],[d,c],[c,c],[a,.5],[c,d],[a,b],[.5,b],[d,d],[b,b],[b,.5]].map(([u,v],i)=>({u,v,ms:i?1250:1900}));
export const BAS=[{u:.5,v:.5,ms:4600,bas:'yaw'},{u:.5,v:.5,ms:4600,bas:'pitch'}];
export const KONTROL=[[.35,.2],[.8,.36],[.18,.62],[.62,.8],[.5,.42]].map(([u,v])=>({u,v,ms:1250}));
