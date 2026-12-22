/* Birim kareden kamera üzerindeki dörtgene perspektif dönüşümü. */
export function project([[a,b],[c,d],[e,f],[g,h]],w,H){
  const dx=c-e,dy=d-f,ex=g-e,ey=h-f,tx=a-c+e-g,ty=b-d+f-h
  const det=dx*ey-ex*dy
  const u=(tx*ey-ty*ex)/det,v=(ty*dx-tx*dy)/det
  return 'matrix3d('+[(c-a+c*u)/w,(d-b+d*u)/w,0,u/w,(g-a+g*v)/H,(h-b+h*v)/H,0,v/H,0,0,1,0,a,b,0,1].join(',')+')'
}
export function valid(points){
  return points.length===4 && points.every(([x,y],i)=>{
    const [a,b]=points[(i+1)%4],[c,d]=points[(i+2)%4]
    return x>=0 && x<=1 && y>=0 && y<=1 && (a-x)*(d-b)-(b-y)*(c-a)>.045
  })
}
/* Eğik kamerada aşağı yönlü kısa hareket + geri dönüş. Avuç hareketini
   kısmen çıkar, yatay kaymaları ve aynı vuruşun tekrarını ele. */
export class Stroke {
  samples=[]
  last=-Infinity
  push(p,level){
    let s=this.samples
    if(p.t-this.last<155 || (s.length && p.t-s.at(-1).t>135)) s.length=0
    if(p.t-this.last<155)return
    s.push(p)
    while(p.t-s[0].t>320)s.shift()
    const peak=s.reduce((a,b)=>a.y>b.y?a:b)
    if(!peak.key || peak===p || p.t-peak.t>145)return
    const amplitude=peak.size*(.205-.015*level)
    if(peak.y-p.y < amplitude*.38)return
    const hit=s.some(q=>q.t<peak.t && peak.t-q.t<=195 &&
      peak.y-q.y>=amplitude && peak.y-q.y<peak.size*.85 &&
      Math.abs(peak.x-q.x)<peak.size*.32 &&
      Math.abs(peak.x-p.x)<peak.size*.26 &&
      peak.y-q.y-.62*(peak.base-q.base)>amplitude*.53)
    if(hit){
      this.last=p.t
      s.length=0
      return peak.key
    }
  }
}
