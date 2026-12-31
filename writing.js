'use strict';
// One clock drives the deposited ink, the nib and the paper sounds.
const Writing=(()=>{
const {surface}=Paper;
const c=$('post').getContext('2d');
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*t*(10-15*t+6*t*t);
const marks=[],glyphs=new Map();
let period;
const passages=[
 // Text, left, baseline, size, first contact, last contact.
 ['生活，从来都不是一汪死水；',98,483,63,.71,5.12],
 ['一条信息，也要踏着诗意',98,698,67,5.91,10.14],
 ['才可去往你的心里。',98,913,67,10.96,14.43]
];
const depart=passages[passages.length-1][5];
// The paths are written in the coordinates of the bundled glyphs. Each
// subpath begins with a touchdown, and a slash indicates a lift of the nib.
const traces={
  '生':'34 20 24 35 8 52/34 38 51 34 69 33/30 60 45 56 67 54/50 12 49 76/14 89 39 82 76 80 89 85',
  '活':'26 20 34 26/10 44 19 49/29 54 16 78 19 87/66 17 55 23 43 34/31 51 59 44 89 43/58 31 58 43 55 62/44 65 50 90/44 65 65 62 77 65 65 82/51 85 66 82 74 86',
  '从':'28 32 22 57 18 66 4 81/26 61 32 67/58 24 53 48 43 67 30 82/55 50 70 69 82 80 95 81',
  '来':'29 25 43 22 53 23/28 37 32 47/55 34 46 46/11 56 32 49 65 46 76 49/43 9 41 67 39 94/40 51 28 65 9 86/45 53 63 68 78 77 91 78',
  '都':'29 24 42 21 47 20/40 7 40 36/14 42 37 36 61 35/57 16 48 33 36 48 22 62 7 77/33 52 32 76/33 51 43 48 51 52 50 71 47 79/34 63 43 60/35 75 45 73/66 29 83 23 77 35 74 41 85 52 87 62 81 69 70 66/66 30 65 65 64 98',
  '不':'17 27 39 23 78 20 87 22/57 31 46 47 29 66 8 83/49 39 48 86/62 56 73 62 80 74',
  '是':'30 17 33 45/30 16 41 12 56 14 52 43/34 29 43 26/34 41 51 37/13 62 32 55 52 51 73 50/47 54 46 80/49 67 60 65/32 62 25 79 10 94/29 71 49 83 72 89 90 88',
  '汪':'27 18 34 24/11 39 19 46/30 51 13 78 20 88/45 30 55 28 71 27/46 54 56 50 70 49/59 33 58 75/35 80 56 75 75 75 89 78',
  '死':'14 24 51 18 72 16 80 19/29 30 21 47 5 63/28 37 39 41 31 61 20 74 5 85/21 56 29 61/66 35 51 57 32 75/49 25 50 44 49 71 56 83 69 86 88 84 91 67',
  '水':'14 55 34 44 28 62 17 77 6 90/44 11 44 46 43 86 39 92 28 84/73 31 62 43 48 52/49 53 61 66 80 78 92 79',
  '；':'51 45 54 53 51 58 49 54 51 48/47 66 49 77 45 92',
  '条':'41 11 22 31/49 17 55 18 36 40 10 59/30 24 48 39 73 52 90 55/28 63 41 59 59 58/44 49 44 69 41 94 31 89/27 72 22 84/53 71 67 81',
  '息':'41 10 20 32/32 22 30 58/33 21 44 18 58 20 57 60 46 52/33 31 44 28/33 40 46 37/33 52 46 48/20 76 16 90/35 68 44 73/32 82 41 90 52 94 71 94 68 84 57 74/68 62 82 70',
  '也':'26 36 25 66 31 81 51 87 81 86 90 83 89 67/42 15 41 65/8 61 34 45 62 35 59 51 51 65 45 59',
  '要':'36 13 60 11/25 30 33 48/27 28 42 24 64 24 76 28 68 47 60 42/42 20 42 42/56 14 52 40/33 46 46 42 65 45/48 51 37 76 55 83 72 94/59 59 53 78 40 88 23 96/11 69 35 64 80 62 88 64',
  '踏':'12 26 18 46/12 25 22 21 36 22 24 39/16 42 29 37/23 48 24 72/24 59 33 56/11 56 15 78/7 83 25 74 38 71/39 35 51 30 44 46 33 56/59 12 58 55 47 46/77 19 61 34/60 35 75 45 94 50/43 64 47 87/43 63 59 58 77 59 69 86 65 92 59 83/48 73 61 69/49 84 61 81',
  '着':'36 14 43 20/62 11 50 23/35 27 52 24 63 24/35 37 63 35/18 55 44 48 86 46/49 25 47 42 37 58 25 74 11 87/42 60 41 91/45 58 54 54 65 57 62 94 54 88/44 69 53 67/43 78 52 75/43 90 54 87',
  '诗':'25 17 31 24/11 45 25 40 18 85 32 63/46 27 65 23/57 10 56 40/33 45 54 40 88 41/41 59 73 55/62 46 64 81 58 93 48 88/44 68 51 73',
  '意':'42 8 46 17/33 21 51 17 63 18/34 27 40 38/58 22 44 39/14 45 48 37 80 35 88 38/34 49 39 67/34 48 49 44 61 48 55 65 51 62/39 54 49 53/39 65 50 62/28 76 24 89/44 70 51 76/39 81 49 92 70 93 73 89 57 75/65 66 77 73',
  '才':'23 37 46 31 78 29 85 32/56 10 56 68 54 92 40 88/63 39 45 56 26 68 13 78',
  '可':'10 19 37 14 82 13 91 15/20 38 25 58/20 37 34 32 44 34 35 52/25 55 42 52/63 15 62 73 57 91 40 80',
  '去':'29 38 45 34 63 33/47 12 45 52/10 63 39 53 76 50 91 53/45 59 27 88 42 87 60 79/56 67 66 74 71 89',
  '往':'36 19 16 43/34 38 19 59 7 74/30 54 28 85/56 19 62 30/46 43 59 38 76 39/50 58 73 55/61 44 60 76/39 80 59 76 81 77 91 80',
  '心':'21 49 15 67/30 55 36 67 48 74 67 75 78 72 69 52/40 31 47 40 56 32/72 38 82 43 90 56',
  '里':'28 27 34 55/28 26 41 22 62 23 68 26 61 56 55 51/36 41 47 37 59 37/35 54 57 49/49 29 47 84/32 70 46 68 66 66/10 94 42 86 78 87 90 91',
  '。':'18 65 23 64 32 68 34 76 30 82 21 83 16 78 16 71 21 65',
  '你':'39 23 8 66/30 46 28 68 28 85/59 14 50 31 38 48/54 36 67 32 83 35 68 47/62 49 62 78 58 89 49 83/45 56 40 74/76 64 89 75',
  '一':'11 57 26 53 63 50 80 50 89 54',
  '的':'35 19 13 45/18 48 21 76/17 43 38 37 47 41 45 66 40 78 35 71/24 54 33 52/21 73 35 69/72 11 63 29 51 43/62 36 77 32 84 37 81 61 76 82 66 93 56 85/57 53 65 58',
  '信':'41 16 26 41 7 60/30 43 31 63 29 89/58 13 64 25/39 35 57 28 77 28 92 31/54 45 70 42/54 58 68 55/47 73 55 91/47 72 60 67 79 71 67 85/56 87 73 86',
  '，':'49 64 52 73 48 91',
};

// Sample a pen path by distance, spending longer at turns and less on
// the short airborne joins. The font supplies the ink outline, not the motion.
function route(key){
  const pts=[];
  let total=0;
  const push=(x,y,z,length)=>{
    total+=length;pts.push({x,y,z,t:total})
  };
  for(const s of traces[key].split('/')){
    const a=s.split(' ').map(Number);
    const start=pts[pts.length-1];
    if(start){
      const dist=Math.hypot(a[0]-start.x,a[1]-start.y);
      for(let j=1;j<6;j++){
        const q=j/6,h=Math.sin(PI*q);
        push(lerp(start.x,a[0],q)+2*h,lerp(start.y,a[1],q)-5*h,.24*h,dist*.44/6)
      }
    }
    push(a[0],a[1],0,start?5:0);
    for(let i=2;i<a.length;i+=2){
      const dx=a[i]-a[i-2],dy=a[i+1]-a[i-1],len=Math.hypot(dx,dy);
      const count=Math.ceil(len/1.75);
      for(let j=1;j<=count;j++){
        const u=j/count;
        const k=lerp(u,smooth(u),.23);
        push(a[i-2]+dx*k,a[i-1]+dy*k,0,len/count*(dy>0?1.06:.94));
      }
    }
  }
  for(const p of pts)p.t/=total;
  return {pts,total}
}
const dpi=1.5;
// Project ink pixels onto the closest written stroke, preserving counters,
// tapered edges and the small punctuation marks. Only the current glyph needs
// new pixel data each frame. A second pass catches wider areas of wet ink.
function prepare(key){
  const {pts,total}=route(key);
  const margin=6,w=112*dpi,h=114*dpi;
  const g=surface(w,h);
  g.scale(dpi,dpi);g.fillStyle='#2c2019';
  g.translate(margin,6);
  g.font='100px Brush,serif';g.textBaseline='middle';g.fillText(key,0,50);
  const dist=new Float32Array(w*h).fill(Infinity);
  const time=new Float32Array(w*h);
  const data=g.getImageData(0,0,w,h);
  const pixels=data.data,indices=[];
  for(const p of pts){
    if(p.z)continue;
    const x=(p.x+margin)*dpi,y=(p.y+6)*dpi;
    const reach=17;
    for(let v=Math.max(0,Math.floor(y-reach));v<=Math.min(h-1,y+reach);v++){
      for(let u=Math.max(0,Math.floor(x-reach));u<=Math.min(w-1,x+reach);u++){
        const i=v*w+u;
        if(!pixels[4*i+3])continue;
        const r=(u+.5-x)**2+(v+.5-y)**2;
        if(r<dist[i]&&(dist[i]>14||p.t-time[i]<.029)){dist[i]=r;time[i]=p.t}
      }
    }
  }
  for(let i=0;i<w*h;i++){
    if(!pixels[i*4+3])continue;
    indices.push(i);
    if(dist[i]===Infinity){
      for(const p of pts){
        if(p.z)continue;
        const r=(i%w+.5-(p.x+margin)*dpi)**2+(Math.floor(i/w)+.5-(p.y+6)*dpi)**2;
        if(r<dist[i]){dist[i]=r;time[i]=p.t}
      }
    }
    // Let a stroke soak into the edge of the fibre just after the tip passes.
    time[i]=Math.min(.991,time[i]+Math.sqrt(dist[i])*.00063);
  }
  const dry=surface(w,h);dry.drawImage(g.canvas,0,0);
  return {pts,total,indices,margin,w,h,live:g,dry:dry.canvas,data,base:pixels.slice(),time}
}
function glyph(key){
  if(!glyphs.has(key))glyphs.set(key,prepare(key));
  return glyphs.get(key)
}
function build(){
  if(marks.length)return;
  for(const [row,[text,x,y,size,from,to]] of passages.entries()){
    const chars=Array.from(text);
    const steps=chars.map((key,i)=>{
      const art=glyph(key),punct='。，；'.includes(key);
      let pause=key==='，'?.65:punct?0:.16;
      if(row===0&&[4,7].includes(i)||row===1&&[1,6,8].includes(i))pause+=.13;
      if(row===2&&[1,3].includes(i))pause+=.21;
      const length=punct?.45:(.55+art.total/585)*(1+.074*Math.cos(i*3.76+row));
      return {art,key,length,pause:i===chars.length-1?0:pause}
    });
    const unit=(to-from)/steps.reduce((sum,s)=>sum+s.length+s.pause,0);
    let at=from;
    steps.forEach(({art,key,length,pause},i)=>{
      const a=-.013+.021*Math.cos(i*5+y);
      const s=size*.01*(1+.017*Math.cos(7*i+row));
      const bx=x+size*i,by=y+Math.sin(i*1.65+y)*2.16-.013*size*i;
      const elapsed=length*unit;
      const ca=Math.cos(a)*s,sa=Math.sin(a)*s;
      const path=art.pts.map(p=>({x:bx+ca*p.x-sa*(p.y-50),y:by+sa*p.x+ca*(p.y-50),z:p.z,t:p.t}));
      marks.push({art,key,row,bx,by,s,a,path,at,elapsed,end:at+elapsed});
      at+=(length+pause)*unit
    })
  }
  // Measure the printed ring itself, including the brush's side bearings.
  const {art}=marks[marks.length-1];
  let left=art.w,right=0,top=art.h,bottom=0;
  for(const i of art.indices){
    const x=i%art.w,y=Math.floor(i/art.w);
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  period={x:(left+right+1)/(2*dpi)-art.margin,y:(top+bottom+1)/(2*dpi)-56,
    r:(right-left+bottom-top+2)/(4*dpi)}
}
function write(m,t){
  const g=m.art;
  const p=clamp((t-m.at)/m.elapsed);
  const elapsed=t-m.end;
  let layer=g.dry;
  if(elapsed<.23){
    const data=g.data.data;
    for(const i of g.indices){
      const age=(p-g.time[i])*m.elapsed+Math.max(0,elapsed);
      const ink=clamp((age+.005)/.013);
      const j=i*4;
      data[j+3]=g.base[j+3]*ink;
      if(!ink)continue;
      const wet=1-smooth(age/.23);
      data[j]=g.base[j]-wet*24;data[j+1]=g.base[j+1]-wet*14;data[j+2]=g.base[j+2]-wet*11
    }
    g.live.putImageData(g.data,0,0);
    layer=g.live.canvas
  }
  c.save();c.translate(m.bx,m.by);c.rotate(m.a);c.scale(m.s,m.s);
  if(m===marks[marks.length-1]&&t>=depart){
    // Carry both the glyph's tilt and the whole sheet's transform into
    // screen coordinates, including after an orientation change.
    const a=c.getTransform();
    period.screen={
      x:(a.a*period.x+a.c*period.y+a.e)/D,
      y:(a.b*period.x+a.d*period.y+a.f)/D,
      r:period.r*Math.hypot(a.a,a.b)/D
    };
    c.globalAlpha*=1-smooth((t-depart-.09)/.41)
  }
  c.drawImage(layer,-g.margin,-56,g.w/dpi,g.h/dpi);
  c.restore()
}

// Sample the same timeline for both the contact point and its very short
// motion envelope. The latter suppresses high-frequency jumps at low frame rates.
function pose(t){
  let last;
  for(const m of marks){
    if(t<m.at){
      const b=m.path[0];
      if(!last){
        const u=clamp(t/m.at),q=1-ease(u);
        return {x:b.x+211*q+26*Math.sin(PI*u),y:b.y-188*q-32*Math.sin(PI*u),z:q,opacity:smooth((u-.04)/.54)}
      }
      const a=last.path[last.path.length-1];
      const u=clamp((t-last.end)/(m.at-last.end));
      const newline=last.row!==m.row;
      const amount=newline?1:Math.min(.62,.13+(m.at-last.end)*1.38);
      const bend=Math.sin(PI*u),step=newline?ease(u):smooth(u);
      const rise=amount*bend;
      if(newline){
        // Cross below the line just written. Let the tip circle into the next word.
        const across=lerp(smooth(u),step,.47);
        return {x:lerp(a.x,b.x,across)+rise*21,
          y:lerp(a.y,b.y,smooth(u))+rise*42-19*Math.sin(TAU*u),
          z:rise,opacity:1}
      }
      return {x:lerp(a.x,b.x,step)+rise*8,y:lerp(a.y,b.y,step)-rise*39,z:rise,opacity:1}
    }
    if(t<=m.end){
      const path=m.path;
      const u=clamp((t-m.at)/m.elapsed);
      let lo=0,hi=path.length-1;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(path[mid].t<u)lo=mid;else hi=mid
      }
      const a=path[lo],b=path[hi],v=(u-a.t)/(b.t-a.t||1);
      return {x:lerp(a.x,b.x,v),y:lerp(a.y,b.y,v),z:lerp(a.z,b.z,v),opacity:1}
    }
    last=m
  }
  const a=last.path[last.path.length-1];
  const u=clamp((t-last.end)/.85);
  return {x:a.x+33*smooth(u/.44)+171*u*u,y:a.y-36*smooth(u/.38)-130*u*u,z:smooth(u/.61),opacity:1-smooth((u-.21)/.65)}
}
function follow(t){
  // Keep the nib close to the live ink, with no fixed up-down oscillation.
  const focus=pose(t);
  let x=0,y=0,z=0;
  const spread=.017;
  for(let i=-3;i<=3;i++){
    const p=i?pose(t+i*spread):focus,k=[20,15,6,1][Math.abs(i)]/64;
    x+=k*p.x;y+=k*p.y;z+=k*p.z
  }
  const l=pose(t-.058),r=pose(t+.058);
  const lean=.79-(x-470)*.00024+.086*z+.037*Math.tanh((r.x-l.x)/65)+.033*Math.tanh((r.y-l.y)/45);
  return {x,y,z,lean,opacity:focus.opacity}
}
const cut=new Path2D('M0 0 C-1 -12 -14 -45 -26 -55 Q-21 -72 -19 -83 Q0 -91 19 -83 Q21 -71 26 -55 C15 -45 2 -13 0 0Z');
function nib({x,y,z,lean,opacity}){
  if(opacity<.001)return;
  c.save();c.translate(x,y);c.rotate(lean);
  const s=1.04+.06*z;
  c.scale(s,s);
  // The shadow separates from the page with the height of the hand.
  c.save();c.translate(2+z*16,1+z*8);c.rotate(.096+z*.113);
  const cast=gradient(c,0,0,0,-91,['#2c1508c7','#3a1d0b9a','#35190866','#35190800']);
  c.fillStyle=cast;c.globalAlpha=opacity*(.37-.24*z);
  c.shadowColor='#341d11b5';c.shadowBlur=(4+z*13)*D*Paper.layout.pw/520;
  c.fill(cut);c.restore();
  c.save();c.globalAlpha=opacity*(1-z)*.36;c.scale(1,.57);
  const contact=c.createRadialGradient(1,2,0,1,2,10);contact.addColorStop(0,'#301706');contact.addColorStop(1,'#1e100000');
  c.fillStyle=contact;c.fillRect(-10,-9,22,22);c.restore();
  // Only the split gold nib is visible.
  c.globalAlpha=opacity;
  const shine=7*Math.sin(lean*8);
  c.fillStyle=gradient(c,-26,0,26,0,['#4b2a0c','#b0782d','#fee19a','#fff7d0','#ddab54','#9c5c17','#6e370a','#f7d88e','#74430e']);
  c.fill(cut);c.strokeStyle='#75451d';c.lineWidth=1.1;c.stroke(cut);
  c.save();c.clip(cut);
  c.fillStyle=gradient(c,0,-86,0,-3,['#4b220ba3','#ffedb722','#ffffda00','#481d0c44','#fff3c61c','#371804cc']);
  c.fillRect(-30,-92,60,98);
  c.fillStyle=gradient(c,-21+shine,-40,14+shine,-27,['#fffcdf00','#fff7d298','#fff6c500']);
  c.fillRect(-30,-92,60,98);
  const line=(d,color,width)=>{
    c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))
  };
  line('M-20 -80 Q0 -87 20 -80 M-20 -77 Q0 -84 20 -77','#fff3c4',1.35);
  line('M-22 -75 Q0 -82 22 -75','#865217',1.45);
  for(const k of [1,-1]){
    c.save();c.scale(k,1);
    line('M0 -13 Q8 -39 23 -55 L19 -75','#fff2c3',1.8);
    line('M0 -24 Q3 -38 17 -54 L13 -70 L0 -74','#694015',1.4);
    line('M1 -27 L14 -55 L10 -67 L1 -70','#ffefba',1.2);
    line('M0 -65 L6 -59 L0 -53','#814516',1.6);
    c.restore()
  }
  line('M0 -46 V0','#261506',1.42);line('M1.1 -44 V-3','#ffefbb',.91);
  c.beginPath();c.arc(0,-46,3.66,0,TAU);c.fillStyle='#271507';c.fill();
  c.strokeStyle='#fff0b4';c.lineWidth=.93;c.stroke();
  c.restore();
  c.beginPath();c.ellipse(0,-1.4,1.75,2.7,0,0,TAU);c.fillStyle='#241611';c.fill();
  c.restore()
}
function draw(t){
  for(const m of marks){
    if(t<m.at)break;
    write(m,t)
  }
  if(!gentle&&t<depart+.7)nib(follow(t))
  return period.screen
}

// The recording has natural pen lifts and silences between the three lines.
function cue(){
  for(const [words,,,,start,end] of passages){
    later(start,()=>{
      $('status').textContent=words;
      Music.stroke('handwriting',start,1,end-start,.55)
    })
  }
  // The same frame ends the period, starts the piano and brings in the night.
  later(depart,()=>{
    stage('dissolve');Music.enter(0);Arrival.begin()
  })
}
return {build,cue,draw,depart}
})();
