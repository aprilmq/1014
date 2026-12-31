function dot(c,x,y,r,tint,a){
  if(a<.006||r<=0)return;
  c.globalAlpha=clamp(a);c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function haze(c,x,y,r,col,a){
  if(a<.008||r<.1)return;
  let s=cache.get(col);
  if(!s){
    s=document.createElement('canvas');s.width=s.height=128;
    const b=s.getContext('2d'),g=b.createRadialGradient(64,64,0,64,64,64);
    for(const [p,hex] of [[0,'ff'],[.095,'c0'],[.26,'63'],[.56,'1f'],[1,'00']])g.addColorStop(p,col+hex);
    b.fillStyle=g;b.fillRect(0,0,128,128);cache.set(col,s)
  }
  c.globalAlpha=clamp(a);c.drawImage(s,x-r,y-r,2*r,2*r)
}
function star(c,x,y,r,col,a){
  if(a<.01)return;
  haze(c,x,y,r*2.6,col,.36*a);
  c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.moveTo(x,y-r);
  c.quadraticCurveTo(x,y,x+r*.69,y);c.quadraticCurveTo(x,y,x,y+r);
  c.quadraticCurveTo(x,y,x-r*.69,y);c.quadraticCurveTo(x,y,x,y-r);c.fill();
}
function mote(x,y,vx,vy,tint,life,size=1.4,grav=53,friction=1.7){
  if(sparks.length>1800)return;
  sparks.push({x,y,vx,vy,tint,life,size,grav,friction,t:0,z:R()*TAU});
}
function burst(x,y,col,size=1,quiet=false){
  if(!quiet)boom(Math.min(1,size));
  const radius=U*.28*size, n=(gentle?31:116)*Math.min(1,size+.12);
  rings.push({x,y,col,r:radius,t:0});
  const b=R();
  for(let i=0;i<n;i++){
    const a=TAU*i/n+rand(-.025,.025),inner=i%4===1;
    const v=radius*rand(1.45,1.93)*(inner?rand(.27,.75):b<.45?rand(.62,1.05):1);
    mote(x,y,Math.cos(a)*v,Math.sin(a)*v,inner&&i%3?white:col,rand(1.13,2.02),rand(.68,1.56),U*.15,1.41);
  }
}
function sparkRun(p,col){
  for(let i=0;i<(gentle?1:3);i++)mote(p.x,p.y,rand(-18,18),rand(-25,31),i===1?white:col,rand(.28,.75),rand(1,2),40);
}
function embers(dt){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(const r of rings){
    r.t+=dt;haze(ctx,r.x,r.y,1.68*r.r,r.col,.3*(1-r.t/1.51));
    haze(ctx,r.x,r.y,r.r*.5,white,.96*(1-r.t*3.3));
  }
  rings=rings.filter(r=>r.t<1.51);
  for(const p of sparks){
    p.t+=dt;
    const k=clamp((1-p.t/p.life)*1.6);
    const drag=Math.exp(-dt*p.friction);
    p.vx*=drag;p.vy=p.vy*drag+p.grav*dt;
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    const a=k*(.77+.23*Math.cos(T*22+p.z));
    ctx.globalAlpha=a;ctx.strokeStyle=p.tint;ctx.lineWidth=p.size;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.045,p.y-p.vy*.045);ctx.stroke();
    if(p.z<2&&k>.3)haze(ctx,p.x,p.y,p.size*4.6,p.tint,.63*a);
    if(p.z>1.6){
      ctx.globalAlpha=k*.42;ctx.lineWidth=p.size*.6;
      ctx.beginPath();ctx.moveTo(p.x-p.vx*.045,p.y-p.vy*.045);ctx.lineTo(p.x-p.vx*.12,p.y-p.vy*.12);ctx.stroke()
    }
    if(p.z>3.6){ctx.fillStyle=white;ctx.globalAlpha=a;ctx.fillRect(p.x-.61,p.y-.61,1.22,1.22)}
  }
  sparks=sparks.filter(p=>p.t<p.life);ctx.restore()
}
function shoot(sx,sy,x,y,col,size,delay=0,finish=null){
  balls.push({sx,sy,x,y,col,size,start:T+delay,life:finish?.79:rand(.58,.86),finish})
}
function launches(){
  for(const b of balls){
    const k=(T-b.start)/b.life;
    if(k<0||b.done)continue;
    if(k>=1){
      b.done=true;burst(b.x,b.y,b.col,b.size);
      if(b.finish)b.finish();
      continue
    }
    const p={x:b.sx+(b.x-b.sx)*k,y:b.sy+(b.y-b.sy)*(1-(1-k)**1.76)};
    haze(ctx,p.x,p.y,23,b.col,.88);star(ctx,p.x,p.y,7,white,1);
    sparkRun(p,b.col)
  }
  balls=balls.filter(b=>!b.done);
}

// Draw the actual calligraphy once, then use its alpha as the landing
// pattern for the sparks. No part of the greeting exists before ignition.
let greeting,comets,scatter,afterglow;
function typeset(){
  const box=$('letters'),x=W*.5,y=H*.35,u=Math.min(W*.851,H*.88);
  box.replaceChildren();box.setAttribute('role','img');box.setAttribute('aria-label','Happy New Year');
  greeting=document.createElement('canvas');box.append(greeting);
  const g=scaleCanvas(greeting),words=['Happy','New  Year'];
  g.translate(x,y);g.rotate(-.061);g.textAlign='left';g.textBaseline='alphabetic';
  const num=H>W?1:.87;
  for(let k=0;k<2;k++){
    const word=words[k],size=u*(k?.219:.236)*num;
    g.font=size+'px Hand, cursive';
    const metrics=g.measureText(word),mw=metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight;
    const asc=metrics.actualBoundingBoxAscent,desc=metrics.actualBoundingBoxDescent;
    let dx=(metrics.actualBoundingBoxLeft-metrics.actualBoundingBoxRight)*.5;
    const dy=(asc-desc)*.5+(k?.153:-.144)*u*num;
    g.save();g.scale(u*(k?.911:.602)*num/mw,1);
    g.lineJoin='round';g.strokeStyle='#07101d';g.lineWidth=size*.019;
    g.shadowColor='#040c19';g.shadowBlur=Math.min(23*D,u*.054*D);
    g.strokeText(word,dx,dy+size*.018);g.fillStyle='#091526';g.fillText(word,dx,dy);
    g.shadowColor='#ffcd8080';g.shadowBlur=.048*size*D;
    g.strokeStyle='#fff1d5';g.lineWidth=.006*size;g.strokeText(word,dx,dy);
    g.fillStyle=gradient(g,0,dy-asc,0,dy+desc,['#fffcf1','#fff4da','#f6d49d','#fffdf6','#f6d39b']);
    g.fillText(word,dx,dy);
    g.restore()
  }
  g.resetTransform();
  const bounds=g.getImageData(0,0,greeting.width,greeting.height),data=bounds.data;
  scatter=[];
  const stride=Math.max(2,Math.floor(u*D/117));
  for(let j=1;j<bounds.height;j+=stride)for(let i=1;i<bounds.width;i+=stride){
    const idx=4*(j*bounds.width+i);
    if(data[idx]<210||data[idx+3]<156)continue;
    const theta=rand(0,TAU),r=rand(.24,.82)*U;
    scatter.push({x:i/D,y:j/D,vx:r*Math.cos(theta),vy:r*Math.sin(theta),a:rand(0,.4),s:rand(.7,1.82)});
  }
  // Find an actual glint on the final word, including on narrow screens.
  const target={x:W*.5+.33*u*num,y:H*.35+.13*u*num};
  const distance=p=>Math.hypot(p.x-target.x,p.y-target.y);
  afterglow=scatter.reduce((best,p)=>!best||distance(p)<distance(best)?p:best,null)||target;
  comets=Array.from({length:gentle?18:160},(_,i)=>{
    const angle=i*2.39996,len=rand(.23,1.14)*Math.hypot(W,H);
    return {x:len*Math.cos(angle),y:len*Math.sin(angle),speed:rand(.54,1.07),z:R(),s:rand(.48,2)}
  });
  stars=Array.from({length:Math.min(126,Math.ceil(W*H/4500))},()=>[R(),R()*.55,rand(.31,1.09),R()*TAU]);
  greeting.style.opacity=0;
}
function nameInLights(t){
  const c=fx,x=slot.x,y=slot.y;
  c.save();c.globalCompositeOperation='lighter';

  greeting.style.opacity=smooth((t-.62)/.62)*(1-smooth((t-7.46)/1.79));
  if(t<1.2){
    // One expansive wave of light. Each ray has its own foreshortening.
    const flash=Math.exp(-5.4*t)*(gentle?.12:.85);
    haze(c,x,y,Math.max(H,W)*.98,white,flash);
    c.save();c.translate(x,y);c.scale(1,.071);haze(c,0,0,W*1.16,white,flash*2);c.restore();
    for(const p of comets){
      const q=clamp(t/p.speed),a=(1-q)**1.8;
      if(a<.01)continue;
      const front=1-(1-q)**2,back=1-Math.pow(1-q*(.59+p.z*.29),2);
      c.beginPath();c.moveTo(x+p.x*front,y+p.y*front);c.lineTo(x+p.x*back,y+p.y*back);
      c.lineWidth=p.s;c.strokeStyle=p.z<.6?gold:white;c.globalAlpha=a;c.stroke();
      if(p.z>.79)star(c,x+p.x*front,y+p.y*front,p.s*6,white,a)
    }
  }
  if(!gentle&&t<1.89){
    for(const p of scatter){
      const q=clamp((t-.082-p.a)/.84),s=1-(1-q)**3;
      if(q===0)continue;
      const curve=Math.sin(q*PI)*(1-q)*.68;
      const px=x+(p.x-x)*s+p.vx*curve,py=y+(p.y-y)*s+p.vy*curve;
      const br=clamp(q*6)*clamp((1.24+p.a-t)/.45);
      dot(c,px,py,p.s,gold,br);
      if(p.a>.348)haze(c,px,py,p.s*6,gold,.85*br)
    }
  }
  if(t>1&&t<7){
    const w=Math.min(W*.89,H*.92),v=(t-1)%3.55;
    for(const p of scatter)if(p.a>.32&&p.s>1.37){
      const f=clamp(1-27*Math.abs(v/1.29-.5-(p.x-W*.5)/w));
      if(f)star(c,p.x,p.y,f*9,white,f*.9)
    }
  }
  c.restore()
}
function skies(t){
  ctx.save();ctx.globalCompositeOperation='screen';
  for(const [x,y,r,phase] of stars){
    dot(ctx,W*x,H*y,r*.76,'#dcf0ff',.25+.17*Math.sin(.87*T+phase))
  }
  const l=boat();
  haze(ctx,l.x,l.y,U*.114,'#ffbc63',.31+.039*Math.sin(T*2.7));
  haze(ctx,l.x,l.y,U*.033,'#ffd99a',.48+.08*Math.cos(T*3.7));
  // Light from the burst catches in the narrow layer of mist above the water.
  ctx.save();ctx.translate(W*.5,l.water-H*.046);ctx.scale(1,.14);
  haze(ctx,Math.sin(T*.27)*.11*W,0,W*.81,'#c1d6ef',.075+.21*screenFlash);
  ctx.restore();ctx.restore();
  if(t>.51&&t<6.57&&!gentle){
    willow(W*.5,H*.174,Math.min(.53*W,.64*H),t-.51,77);
    if(t>3.2)willow(W*.23,H*.196,Math.min(.35*W,.386*H),t-3.2,53)
  }
  // Stagger paired shells, letting the middle go dark around the lettering.
  if(T>=fireAt&&t<6.58){
    const i=burstCount++,v=i%8;
    const [x,y,size]=[[.156,.19,.82],[.82,.132,.66],[.88,.32,.54],[.11,.28,.57],
      [.76,.163,.83],[.18,.132,.81],[.88,.26,.62],[.22,.16,.88]][v];
    shoot(W*(x<.5?.34:.69),l.water-.054*H,W*(x+rand(-.029,.029)),H*y,colors[i%6],size);
    if(i===0||i===7)shoot(W*.66,l.water-.04*H,W*.811,H*.176,white,.86,.12);
    fireAt=T+[1.24,.53,.84,.81,.62,.95,.58,1.32][v]
  }
}

// Compress only the live fireworks into a second, small surface. Each strip
// has its own ripple, so even a burst drawn by touch has a moving reflection.
const mirror=document.createElement('canvas');
mirror.width=248;mirror.height=54;
const riverLight=mirror.getContext('2d');
function reflections(){
  if(gentle)return;
  const {water,x:lamp}=boat(),w=mirror.width,h=mirror.height;
  riverLight.clearRect(0,0,w,h);
  riverLight.drawImage(ctx.canvas,0,0,ctx.canvas.width,ctx.canvas.height*.705,0,0,w,h);
  ctx.save();ctx.globalCompositeOperation='screen';
  const step=(H-water)/h;
  for(let j=0;j<h;j++){
    const v=j/h,y=water+j*step;
    const drift=Math.sin(j*7.9+T*2.6)+Math.sin(j*2.12-T*1.2);
    const offset=U*(.003+.008*v)*drift;
    const strength=.19+.34*Math.pow(.5+.5*Math.cos(3.73*j+T*2.4),2);
    ctx.globalAlpha=strength*smooth(v*5);
    ctx.drawImage(mirror,0,h-j-1,w,1,offset,y,W,step*(.43+.22*Math.sin(j*8+T)))
  }
  // Broken highlights travel down from a distant flash. Leave the
  // silhouette of the lamp boat untouched in front of the highlights.
  for(const ring of rings){
    const glow=Math.sin(PI*ring.t/1.51)**2;
    const power=glow*Math.min(1,ring.r/(.31*U));
    const depth=clamp((water-ring.y)/H+.16,.38,.87);
    ctx.save();ctx.translate(ring.x,water+(H-water)*depth);ctx.scale(1,.51);
    haze(ctx,0,0,U*.26,ring.col,power*.16);ctx.restore();
    ctx.fillStyle=ring.col;
    for(let i=0;i<42;i++){
      const a=T*(1.28+i%3)+i*7.83;
      const v=depth+.31*Math.sin(i*3.34);
      if(v>1||v<.12)continue;
      const px=ring.x+U*(.12*Math.cos(i*24.62)*Math.sin(i*2.1)+.009*Math.sin(a));
      if(v<.36&&Math.abs(px-lamp)<.19*U)continue;
      const f=.5+.5*Math.sin(a);
      ctx.globalAlpha=power*f*f*.44;
      ctx.fillRect(px,water+v*(H-water)+.63*Math.cos(a),U*(.003+.021*f),.9)
    }
  }
  // Bright fragments from the one steady lamp are distinct from the shells.
  ctx.fillStyle='#ffca72';
  for(let j=0;j<13;j++){
    const phase=j*5.72+T*2.11;
    ctx.globalAlpha=.18+.15*Math.sin(phase);
    const y=water+(H-water)*(.37+j*.046);
    ctx.fillRect(lamp+U*(.009*Math.cos(phase)-.017),y,U*(.027+.013*Math.sin(phase)),.86);
  }
  ctx.restore()
}

// A slow cascade behind the burst. Integrate drag analytically so the
// crown spreads at the same pace at 30 Hz and 120 Hz.
function willow(x,y,scale,age,n){
  if(age<0||age>3.4)return;
  const c=ctx;
  c.save();c.lineCap='round';c.globalCompositeOperation='lighter';
  const f=t=>1-Math.exp(-t*2.92);
  for(let i=0;i<n;i++){
    const a=TAU*i/n+.011*Math.sin(i*8),s=scale*(.84+.13*Math.sin(i*2.4));
    const vx=s*Math.cos(a),vy=s*.67*Math.sin(a);
    const gravity=scale*.127,t=age*(.91+.083*Math.sin(4.1*i));
    const opacity=1-smooth((t-1.08)/1.57);
    if(!opacity)continue;
    const tx=x+f(t)*vx,ty=y+f(t)*vy+t*t*gravity;
    const col=i%4?'#f0c288':'#fff4dc';
    let prevX=tx,prevY=ty;
    for(let j=1;j<=14;j++){
      const tail=t-j*.041;
      if(tail<0)break;
      const dx=x+vx*f(tail),dy=y+vy*f(tail)+tail*tail*gravity;
      const alpha=opacity*(1-j/15);
      c.globalAlpha=alpha*.53;c.strokeStyle=col;c.lineWidth=j>5?.58:1.04;
      c.beginPath();c.moveTo(prevX,prevY);c.lineTo(dx,dy);c.stroke();
      if(Math.sin(i*73+j*23+t*13)>.38)dot(c,dx+1.6*Math.cos(i+8*j),dy,1,col,alpha);
      prevX=dx;prevY=dy
    }
    const k=opacity*(.83+.17*Math.cos(T*10+i));
    dot(c,tx,ty,1.27,white,k);haze(c,tx,ty,9,col,k*.69)
  }
  c.restore()
}