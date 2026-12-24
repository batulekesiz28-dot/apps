/* Tuval eksikleri (sayfa + işçi): Chrome <99 ve iOS <16'da roundRect yok */
(function(g){
  function kur(C){if(!C||!C.prototype||C.prototype.roundRect)return;C.prototype.roundRect=function(x,y,w,h,r){
    if(typeof r==='number'||r==null)r=[r||0];else if(!r.length&&r.length!==0)r=[r];r=[].slice.call(r).map(function(q){return Math.abs(typeof q==='object'&&q?q.x:q||0)});
    var a=r[0]||0,b=r.length>1?r[1]:a,c=r.length>2?r[2]:a,d=r.length>3?r[3]:b;if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}
    var k=Math.min(1,w/Math.max(a+b,c+d,1e-6),h/Math.max(a+d,b+c,1e-6));a*=k;b*=k;c*=k;d*=k;
    this.moveTo(x+a,y);this.lineTo(x+w-b,y);this.quadraticCurveTo(x+w,y,x+w,y+b);this.lineTo(x+w,y+h-c);this.quadraticCurveTo(x+w,y+h,x+w-c,y+h);this.lineTo(x+d,y+h);this.quadraticCurveTo(x,y+h,x,y+h-d);this.lineTo(x,y+a);this.quadraticCurveTo(x,y,x+a,y);this.closePath()}}
  kur(g.CanvasRenderingContext2D);kur(g.OffscreenCanvasRenderingContext2D);kur(g.Path2D);
  var CP=g.CanvasRenderingContext2D&&g.CanvasRenderingContext2D.prototype;
  if(CP&&!CP.createConicGradient)CP.createConicGradient=function(a,x,y){return this.createRadialGradient(x,y,0,x,y,1000)};
  if(CP&&!CP.reset)CP.reset=function(){var c=this.canvas;c.width=c.width};
})(self);
