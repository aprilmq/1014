'use strict';
// Keep the tabletop still. Only project the changing intensity
// of the reflected light, using the bright ridges in each view as a guide.
const Daylight=(()=>{
  const img=$('gate'),canvas=$('glints'),c=canvas.getContext('2d');
  let source='',last=-1,frameData,light,lum,rays,projected;
  function prepare(){
    const s=Math.min(1,Math.max(860,Math.min(1280,Math.max(W,H)*D*.5))/Math.max(img.naturalWidth,img.naturalHeight));
    const w=canvas.width=Math.round(img.naturalWidth*s);
    const h=canvas.height=Math.round(img.naturalHeight*s);
    const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    g.canvas.width=w;g.canvas.height=h;
    g.drawImage(img,0,0,w,h);
    const fine=g.getImageData(0,0,w,h).data;
    // Subtract the broad daylight gradient to isolate the narrow caustics.
    const small=document.createElement('canvas').getContext('2d');
    small.canvas.width=Math.round(w/25);small.canvas.height=Math.round(h/25);
    small.imageSmoothingQuality='high';
    small.drawImage(g.canvas,0,0,small.canvas.width,small.canvas.height);
    g.drawImage(small.canvas,0,0,w,h);
    const base=g.getImageData(0,0,w,h).data;
    frameData=c.createImageData(w,h);
    light=new Float32Array(w*h);lum=new Float32Array(w*h);
    projected=new Float32Array(w*h);
    const points=[];
    for(let i=0;i<w*h;i++){
      const x=(i%w)/w,y=Math.floor(i/w)/h;
      const top=1-smooth((y+.31*x-(w>h?.56:.24))/.2);
      const bottom=smooth((y+.16*x-.84)/.13);
      const j=i*4;
      lum[i]=.52*fine[j]+.48*fine[j+1];
      const highlight=lum[i]-.52*base[j]-.48*base[j+1];
      const energy=(highlight-1.35)*top+(highlight-2.5)*bottom;
      if(energy<1.5)continue;
      light[i]=energy;
      points.push(i)
    }
    rays=Uint32Array.from(points);
    source=img.currentSrc;canvas.hidden=false
  }
  function frame(){
    if(gentle||!img.complete||!img.naturalWidth||T-last<1/25)return;
    last=T;
    if(source!==img.currentSrc)prepare();
    const {width:w,height:h,data}=frameData;
    // Superimpose three long, oblique waves. Their slopes bend the light
    // and their curvature concentrates it, with no rigid panning or zoom.
    const a=T*.53,b=T*.71,cross=T*.39,scale=Math.max(w,h)/860;
    projected.fill(0);
    for(let r=0;r<rays.length;r++){
      const i=rays[r],x=i%w,y=(i-x)/w;
      const u=Math.sin((.021*x+.014*y)/scale-a),v=Math.sin((.014*x-.035*y)/scale+b);
      const f=Math.sin((.04*x+.025*y)/scale+cross);
      const px=x+(3.3*u+1.3*v+.79*f)*scale,py=y+(2.1*u-2.4*v+.65*f)*scale;
      if(px<0||px>=w-1||py<0||py>=h-1)continue;
      const ix=px|0,iy=py|0,k=ix+w*iy;
      const ax=px-ix,ay=py-iy,left=light[i]*(1-ax),right=light[i]*ax;
      projected[k]+=left*(1-ay);projected[k+1]+=right*(1-ay);
      projected[k+w]+=left*ay;projected[k+w+1]+=right*ay
    }
    data.fill(0);
    for(let i=0;i<light.length;i++){
      const delta=.85*(projected[i]-light[i]);
      if(delta>-.7&&delta<.7)continue;
      const j=4*i,bright=delta>0;
      const cool=i<w*h*.55;
      data[j]=bright?(cool?243:255):77;
      data[j+1]=bright?251:106;
      data[j+2]=bright?(cool?255:232):135;
      data[j+3]=255*Math.abs(delta)/Math.max(23,bright?253-lum[i]:lum[i]-91)
    }
    c.putImageData(frameData,0,0)
  }
  return {frame}
})();

// Use the same light layer when returning from the fireworks.
function drawDesk(c){
  const img=$('gate'),glints=$('glints');
  if(!img.naturalWidth)return;
  const scale=Math.max(W/img.naturalWidth,H/img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  const rect=[(W-w)*.42,(H-h)*.46,w,h];
  c.drawImage(img,...rect);
  if(!glints.hidden)c.drawImage(glints,...rect)
}
