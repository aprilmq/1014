'use strict';
const $=id=>document.getElementById(id),PI=Math.PI,TAU=PI*2;
const clamp=(v,l=0,r=1)=>Math.max(l,Math.min(r,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v)),rand=(a,b)=>a+Math.random()*(b-a);
const gentle=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,U,D,T=0,mode='ticket',phaseAt=0;
function scaleCanvas(el,d=D){
  el.width=Math.round(W*d);el.height=Math.round(H*d);
  const c=el.getContext('2d');c.setTransform(d,0,0,d,0,0);return c
}
function gradient(c,x0,y0,x1,y1,stops){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
}
// All action, including the sound cues, uses the same pauseable stage clock.
const ink=$('ink').getContext('2d'), wash=$('wash').getContext('2d');
const moon=$('moon');
// Paint the near side once. Large maria stay legible at phone size and
// finer relief is projected onto the limb, separate from the glow.
function paintMoon(){
  const n=384,tile=document.createElement('canvas');
  tile.width=tile.height=n;
  const c=tile.getContext('2d',{willReadFrequently:true}),im=c.createImageData(n,n);
  let seed=3517;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const v=Float32Array.from({length:128*128},()=>rnd()-.5);
  const seas=[
    [-.26,-.48,.31,.255],[-.54,-.53,.158,.125],[-.67,-.28,.22,.27],
    [-.72,-.02,.21,.19],[-.42,-.19,.26,.13],[-.22,-.05,.19,.093],
    [-.46,.18,.215,.165],[-.61,.36,.123,.086],[.27,-.42,.185,.179],
    [.5,-.136,.202,.167],[.78,-.32,.10,.125],[.71,.087,.126,.137],
    [.51,.245,.09,.105],[.11,-.08,.085,.093],[-.11,-.719,.33,.04]
  ];
  const sample=(x,y)=>v[(x&127)+(y&127)*128];
  function grain(x,y){
    const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
    return (1-b)*((1-a)*sample(i,j)+a*sample(i+1,j))+b*((1-a)*sample(i,j+1)+a*sample(i+1,j+1))
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    if(!z)continue;
    const dx=x+.095*grain(x*9,y*9)+.05*grain(x*31,y*31);
    const dy=y+.123*grain(x*8+76,y*8)+.052*grain(x*26,y*26);
    let sea=5;
    for(const [a,b,w,h] of seas)sea=Math.min(sea,((dx-a)/w)**2+((dy-b)/h)**2);
    let f=0;
    for(let k=0;k<6;k++){
      const s=6.3*2**k;
      f+=grain(x*s+z*2,y*s+z)*.84**k
    }
    const maria=1-smooth((sea+f*.37-.46)/1.01);
    const value=244-53*maria+29*f-26*(1-z)+7*x+18*(rnd()-.5);
    const m=(j*n+i)*4;
    im.data[m]=value+10;im.data[m+1]=value;im.data[m+2]=value-23+11*maria;im.data[m+3]=255
  }
  c.putImageData(im,0,0);
  c.save();c.translate(n/2,n/2);c.scale(n/2,n/2);
  c.beginPath();c.arc(0,0,.998,0,TAU);c.clip();
  // Pale ejecta fans and the small shadow just inside each crater rim.
  for(const [x,y,reach] of [[-.17,.652,.94],[-.32,-.17,.48],[.18,-.02,.24]]){
    for(let i=0;i<64;i++){
      const a=rnd()*TAU,r=(.17+.83*rnd())*reach;
      c.fillStyle='rgba(255,254,242,'+(.06+.25*rnd())+')';
      c.beginPath();c.moveTo(x-.012,y);c.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));c.lineTo(x+.012,y+.005);c.fill()
    }
  }
  function crater(x,y,r,power){
    c.save();c.translate(x,y);c.rotate(Math.atan2(y,x));
    c.scale(Math.sqrt(Math.max(.06,1-x*x-y*y)),1);
    c.lineWidth=r*.33;c.globalAlpha=power;
    c.strokeStyle='#fffced';c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
    c.fillStyle='#635c58';c.beginPath();c.arc(0,0,r*.73,0,TAU);c.fill();
    c.fillStyle='#fff8e5';c.beginPath();c.arc(r*.16,0,r*.58,0,TAU);c.fill();c.restore()
  }
  for(let i=0;i<1550;i++){
    const a=rnd()*TAU,r=Math.sqrt(rnd());
    crater(r*Math.cos(a),r*Math.sin(a),.004+.018*rnd()**5,.14+.22*rnd())
  }
  crater(-.17,.652,.028,.88);crater(-.32,-.17,.032,.77);crater(.18,-.02,.019,.68);
  c.restore();
  // Keep an encoded texture so the disc survives canvas eviction on phones.
  moon.src=tile.toDataURL('image/png')
}
let drops=[],trail=[],radius,moonDust=[];
function paperLayout(){
  const u=Math.min(W,H*.58);
  fs=clamp(u*.21,48,136);
  radius=fs*.59;
  slot={x:W*.5,y:H*.254};
  const inset=parseFloat(getComputedStyle(show).getPropertyValue('--safe-bottom'))||0;
  home={x:W*.458,y:Math.min(H*.834,H-inset-Math.max(38,fs*.55))};
  moon.style.cssText='width:'+2*radius+'px;height:'+2*radius+'px;font-size:'+fs+'px;left:'+slot.x+'px;top:'+slot.y+'px';
  last.style.width=last.style.height=Math.max(fs*.88,52)+'px';
  moonDust=Array.from({length:Math.min(144,Math.ceil(W*H/4800))},()=>[R(),R()*.58,rand(.38,1.22),R()*TAU])
}
function shedLight(x,y,strength=1){
  for(let j=0;j<4;j++){
    const spread=(j===0?2:11)*strength;
    drops.push({x:x+rand(-spread,spread),y:y+rand(-spread,spread),born:T,
      radius:strength*(j===0?rand(1.4,2.7):rand(.65,1.7)),life:rand(.3,.85),fall:rand(4,22)})
  }
}
function moonlight(c,amount){
  c.save();c.globalCompositeOperation='screen';
  for(const [x,y,r,phase] of moonDust){
    dot(c,W*x,H*y,r,'#d8e6fb',amount*(.25+.14*Math.cos(T*.74+phase)))
  }
  const x=slot.x,y=slot.y,water=boat().water;
  haze(c,x,y,radius*3.7,'#ffdfab',.075*amount);
  c.save();c.translate(x,water);c.scale(1,.14);
  haze(c,0,0,W*.32,'#f7dfac',.23*amount);c.restore();
  for(let i=0;i<67;i++){
    const k=i/67,d=gentle?i:i+T*.83;
    const shimmer=.54+.46*Math.sin(i*4.5+1.37*d);
    const dx=Math.sin(i*43.29)*Math.sin(i*2.03)*(.76+.24*Math.cos(d))*(.35+k*.96);
    c.globalAlpha=amount*shimmer*(.34-.26*k);c.fillStyle='#ffeac0';
    c.fillRect(x+radius*(dx-.17),water+(H-water)*k,radius*(.078+.39*shimmer),.97)
  }
  c.restore()
}
// The printed ring fills with gold. At contact its centre becomes the flame,
// while the base of the unfolding lantern stays on the water.
function periodLight(origin,age,hit,steer,pulse){
  const c=fx,foot=home.y+fs*.308;
  const open=smooth((hit-.035)/.85);
  const light=smooth(age/.27),fill=smooth((age-.23)/.48);
  const r=Math.max(origin.r,1.5);
  function path(time){
    const u=clamp(1+time/1.73),q=smooth(u);
    const sway=gentle?0:Math.sin(PI*u)**2*U*.055;
    const hand=steer*smooth(age/.16)*(1-smooth((u-.57)/.43));
    const fall=gentle?q:u*u*(1.85-.85*u);
    return {
      x:origin.x+(home.x-origin.x)*q+sway+hand,
      y:origin.y+(foot-origin.y)*fall-fs*.308*open
    }
  }
  const {x,y}=path(hit);
  c.clearRect(0,0,W,H);c.save();
  if(!gentle&&hit> -1.73&&hit<.48){
    // Sampling the same curve keeps the tail short even on slow phones.
    const tail=smooth((hit+1.73)/.48)*(1-smooth(hit/.42));
    for(let j=1;j<=24;j++){
      const k=j/24,p=path(hit-.42*k),a=tail*(1-k)**2;
      haze(c,p.x,p.y,r*3.8,'#ffac41',a*.23);
      dot(c,p.x,p.y,r*.77*(1-k),'#fff1b3',a*.68);
      if(j%3===0){
        const w=fs*k*.19;
        dot(c,p.x+w*Math.sin(j*41),p.y+w*Math.cos(j*9),1.1,gold,a)
      }
    }
  }
  if(hit>-.52){
    const shine=smooth((hit+.52)/.52)*(1-smooth((hit-.34)/.65));
    c.save();c.translate(home.x,foot);c.scale(1,.19);
    haze(c,0,0,fs*.98,'#ffb150',.73*shine);
    haze(c,0,0,fs*.32,'#fff2b2',shine);
    c.restore();
    if(!gentle)for(let i=0;i<2;i++){
      const q=clamp((hit-i*.16)/.82);
      if(q===0||q===1)continue;
      const size=fs*(.05+.94*(1-(1-q)**2));
      c.globalAlpha=.69*Math.sin(PI*q)**.68;
      c.lineWidth=1.4-.68*q;c.strokeStyle='#ffdea0';
      c.beginPath();c.ellipse(home.x,foot,size,size*.16,0,0,TAU);c.stroke()
    }
  }
  const ember=light*(1-smooth(open*1.18));
  const warmth=.85+.35*pulse+.45*fill;
  haze(c,x,y,fs*(.34+.32*fill+.23*pulse),'#ff9d33',ember*warmth*.78);
  haze(c,x,y,r*(4+fill),'#ffca61',ember*.95);
  c.globalAlpha=ember*(1-fill);
  c.lineWidth=Math.max(1.1,r*.54);c.strokeStyle='#c17c24';
  c.beginPath();c.arc(x,y,r*(.8+.47*light),0,TAU);c.stroke();
  dot(c,x,y,r*(.6+.52*fill+.38*pulse),'#fff8d7',ember);
  star(c,x,y,r*(2.55+2*pulse),white,ember*(.6*fill+pulse));
  c.restore();
  return {x,y,open}
}
function paperScene(age){
  const c=ink;c.clearRect(0,0,W,H);
  const f=mode==='dissolve'?smooth((age-1.14)/1.75):1;
  moon.style.opacity=f;moonlight(c,f);
  const arrival=mode==='dissolve',still=mode==='find'&&!drag&&!last.disabled;
  if(still||(arrival&&age>2.64)){
    const power=arrival?smooth((age-2.64)/.7):1;
    c.save();c.translate(home.x,home.y+fs*.308);
    if(!gentle)for(let i=0;i<15;i++){
      const a=T*2.4+i*7.4;
      c.globalAlpha=power*(.37+.18*Math.cos(a))*(1-i/16);
      c.fillStyle=i%3?'#d88d38':'#fffcec';
      c.beginPath();c.ellipse(fs*.08*Math.sin(a),fs*(.023*i+.04),fs*(.083+.064*Math.cos(i*3+T)),.8,0,0,TAU);c.fill()
    }
    for(let j=0;j<3;j++){
      const p=gentle?(j+.25)/3:(T*.34+j/3)%1;
      c.beginPath();c.ellipse(0,0,(.19+.79*p)*fs,(.032+.11*p)*fs,0,0,TAU);
      c.lineWidth=j?.9:1.3;c.strokeStyle='#f5cf8d';c.globalAlpha=power*.5*Math.sin(PI*p);c.stroke()
    }
    // Guide the lift once the lantern is ready to move.
    if(still)for(let j=0;j<2;j++){
      const p=gentle?.36+j*.21:(T*.64+j*.21)%1;
      const y=-fs*.83-H*.086*p;
      c.globalAlpha=.83*Math.sin(p*PI);c.strokeStyle='#edd6ab';c.lineWidth=1.4;
      c.beginPath();c.moveTo(-5,y+4);c.lineTo(0,y);c.lineTo(5,y+4);c.stroke()
    }
    c.restore()
  }
  // The lifted river light trails a few motes of gold.
  c.lineCap='round';
  for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i],k=clamp((T-a.time)/.42);
    if(k>=1||b.time-a.time>.15)continue;
    c.globalAlpha=(1-k)**1.7*.86;c.strokeStyle='#e6a341';c.lineWidth=(1-k)*fs*.038;
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
  }
  trail=trail.filter(p=>T-p.time<.42);
  drops=drops.filter(d=>T-d.born<d.life);
  for(const p of drops){
    const k=(T-p.born)/p.life;
    dot(c,p.x,p.y+k*k*p.fall,p.radius*(1-k*.6),'#c88b35',(1-k)**2*.88)
  }
  c.globalAlpha=1
}
function ripple(c,x,y,p){
  c.save();c.translate(x,y);c.scale(1,.23);
  c.lineWidth=1.12;c.strokeStyle='#ffe7b0';
  for(let i=0;i<3;i++){
    const t=clamp(p*1.36-i*.18);
    if(!t)continue;
    c.globalAlpha=.56*Math.sin(PI*t);c.beginPath();c.arc(0,0,U*t*.74,0,TAU);c.stroke()
  }
  c.restore()
}
// The lantern becomes a point of light. Its reflection crosses the lake
// to the boat, then lifts from the real lamp in the background image.
function lamp(age){
  const x=slot.x,y=slot.y,l=boat(),foot=l.water;
  const close=smooth(age/.79),until=Music.themeAt-Music.position();
  const fall=clamp((age-.44)/.92)**2;
  const flameY=y+(foot-y)*fall;
  const reach=smooth((age-1.36)/1.33),across=mixBoat(x,l.x,reach);
  $('day').style.opacity=1-smooth((age-1.45)/1.28);
  moon.style.transform='translate(-50%,-50%) scale('+(1-.95*close)+')';
  moon.style.opacity=1-close;
  wash.clearRect(0,0,W,H);ink.clearRect(0,0,W,H);
  moonlight(ink,1-close);
  wash.save();wash.globalCompositeOperation='lighter';
  if(age<1.46){
    const dim=1-smooth((age-1.33)/.13);
    haze(wash,x,y,radius*(2+3*close),'#f8ce86',.74*(1-close));
    for(let i=1;i<=28;i++){
      const k=clamp((age-.44-i*.007)/.92)**2;
      dot(wash,x,y+(foot-y)*k,fs*.024*(1-i/30),gold,.45*dim*close)
    }
    haze(wash,x,flameY,fs*.81,'#efa543',.76*dim);
    star(wash,x,flameY,fs*.135,white,dim)
  }
  if(age>=1.36){
    const q=clamp((age-1.36)/1.58);
    ripple(wash,x,foot,q);
    haze(wash,across,mixBoat(foot,l.y,reach),U*.116,'#ffbe69',.7*(1-q));
    for(let i=0;i<21;i++){
      const d=Math.sin(T*4+i*27),k=i/21;
      dot(wash,across-(across-x)*k,foot+H*(.012+.013*d),1.15+d*.44,gold,(1-k)*(1-q))
    }
  }
  const burn=smooth((age-2.17)/.62);
  haze(wash,l.x,l.y,U*.21,'#ee8731',burn*.55);
  haze(wash,l.x,l.y,U*.053,'#ffb32f',burn*.89);
  star(wash,l.x,l.y,U*.018,'#fffadc',burn);
  const q=clamp(1-until/1.36);
  if(q>0){
    const lift=1-(1-q)**1.7;
    const px=mixBoat(l.x,x,q),py=mixBoat(l.y,y,lift);
    for(let i=0;i<82;i++){
      const a=clamp(q-i*.003),wiggle=gentle?0:U*.008*Math.sin(i*18)*i/48;
      dot(wash,mixBoat(l.x,x,a)+wiggle,mixBoat(l.y,y,1-(1-a)**1.7),1.9*(1-i/84),gold,1-i/83)
    }
    haze(wash,px,py,U*(.073+.23*q**5),gold,.83);
    star(wash,px,py,U*(.017+.062*q**6),white,1)
  }
  wash.restore()
}
function mixBoat(x,y,p){return x+(y-x)*p}
function landing(){return {x:W*.462,y:boat().water+H*.072}}

const ReturnCue={gather:7.36,release:8.93,impact:11.18,end:15.58,overlap:.86};

// A broad pool of reflected light reaches the shore before the sky fades.
// Keep the opacity and its slope continuous at both ends of the transition.
function daybreak(end,q){
  const distance=Math.hypot(Math.max(end.x,W-end.x),end.y);
  wash.clearRect(0,0,W,H);
  const light=smooth(q);
  wash.save();
  drawDesk(wash);
  const mist=wash.createRadialGradient(end.x,end.y,0,end.x,end.y,distance);
  mist.addColorStop(0,'#f7e4c3');
  mist.addColorStop(.39,'#c3d2d8');
  mist.addColorStop(1,'#8198b6');
  wash.globalAlpha=.24*Math.sin(PI*light)**2;
  wash.fillStyle=mist;wash.fillRect(0,0,W,H);
  wash.globalAlpha=1;
  const fade=wash.createRadialGradient(end.x,end.y,0,end.x,end.y,distance);
  for(const r of [0,.25,.5,.75,1]){
    const alpha=.32*light+.68*smooth((q-.29*r)/.71);
    fade.addColorStop(r,'rgba(0,0,0,'+alpha+')')
  }
  wash.globalCompositeOperation='destination-in';
  wash.fillStyle=fade;wash.fillRect(0,0,W,H);
  wash.restore()
}

// One continuous path from the last illuminated stroke to its reflection.
// Sample the tail in elapsed seconds, independent of refresh rate.
function homecoming(t){
  const {gather:start,release,impact}=ReturnCue;
  const gather=smooth((t-start)/(release-start));
  const end=landing(),origin=afterglow;
  const path=at=>{
    const k=clamp((at-release)/(impact-release));
    return {
      x:mixBoat(origin.x,end.x,k*k*(2-k))+.045*U*Math.sin(PI*k)**2,
      y:mixBoat(origin.y,end.y,k*k)
    }
  };
  const c=fx;
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  if(!gentle&&t<release+.22){
    for(let i=0;i<scatter.length;i+=4){
      const p=scatter[i],k=smooth((t-start-p.a)/(release-start-.18));
      const fade=Math.sin(k*PI);
      if(!fade)continue;
      dot(c,mixBoat(p.x,origin.x,k),mixBoat(p.y,origin.y,k)-U*.067*fade,p.s*.93,gold,fade*.73)
    }
  }
  if(t<impact+.69){
    let prev=path(t);
    if(!gentle)for(let i=1;i<=46;i++){
      const a=t-i*.014,point=path(a);
      const f=(1-i/47)*(1-smooth((t-impact)/.66));
      if(a<release)break;
      c.globalAlpha=f*.78;c.lineWidth=Math.max(.4,f*2.45);
      c.strokeStyle=i<8?white:gold;
      c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(point.x,point.y);c.stroke();
      if(i%3===1)haze(c,point.x,point.y,f*13,'#ffbb57',f*.35);
      if(i%2===0)dot(c,point.x+Math.sin(11*i)*i*.29,point.y+i*.15,.62+f,gold,f*.72);
      prev=point
    }
    const point=path(t),dim=gather*(1-smooth((t-impact)/.29));
    haze(c,point.x,point.y,.09*U,'#ffb24d',dim*.74);
    star(c,point.x,point.y,U*(.021+.008*Math.cos(PI*(t-release))),white,dim);
    dot(c,point.x,point.y,2.25,white,dim);
    c.save();c.translate(point.x,end.y);c.scale(1,.2);
    haze(c,0,0,U*.16,'#ffc375',.73*dim*smooth((t-release)/2.24));c.restore()
  }
  const age=t-impact;
  if(age>=0){
    const q=clamp(age/(ReturnCue.end-impact));
    daybreak(end,q);
    const fade=1-smooth(q);
    haze(c,end.x,end.y,U*(.22+.36*q),'#f4b965',.46*fade);
    c.globalAlpha=fade;c.globalCompositeOperation='source-over';
    ripple(c,end.x,end.y,clamp(age/1.85));
    if(!gentle)for(let i=0;i<28;i++){
      const a=i*2.4,k=clamp(age/(.56+.026*i));
      dot(c,end.x+U*.144*k*Math.cos(a),end.y-U*.32*k*(1-k)*Math.abs(Math.sin(a)),1.26,gold,(1-k)**2)
    }
    // Keep the sky alive under the spreading paper, without shining through it.
    c.globalCompositeOperation='destination-out';c.globalAlpha=1;
    c.drawImage($('wash'),0,0,W,H)
  }
  c.restore()
}
