'use strict';
// The blank page, the moving lamp, and the typed line share one continuous shot.
const Finale=(()=>{
  const c=$('post').getContext('2d'),hand=$('light');
  const mix=(a,b,x)=>a+(b-a)*x;
  const ramp=(time,start,length)=>smooth((time-start)/length);
  // Hold on the open page before bringing the light across it.
  const lightAt=3.7,cursorAt=7.1;
  const wish='Wish you happiness.';
  const spaceAt=2.08,eraseAt=spaceAt+8;
  const strokes=[[1.76,'I'],[spaceAt,'I '],[eraseAt,'I'],[eraseAt+.19,'']];
  const wishAt=eraseAt+1.24;
  const letters=[0,.33,.55,.80,1.01,1.27,1.46,1.66,1.92,2.15,2.43,2.65,2.88,3.15,3.35,3.57,3.77,4.02,4.45];
  const finalTimes=letters.map(t=>wishAt+t);
  finalTimes.forEach((t,i)=>strokes.push([t,wish.slice(0,i+1)]));
  const peak=finalTimes[finalTimes.length-1],fadeAt=peak+3.9,blackAt=fadeAt+2.45;
  // Anchor the final period to the high piano note. The moving light can
  // arrive early or late without advancing or cutting the recording.
  const cursorCue=Music.resolveAt-peak;
  let grabbed=null,tx=.5,ty=.5,x=-.4,y=.23,moved=-10;
  let found=null,typed='',step=0,report='',paperDust,stock;
  function say(s){
    if(s!==report){report=s;$('status').textContent=s}
  }
  function reset(){
    if(grabbed!==null&&hand.hasPointerCapture(grabbed))hand.releasePointerCapture(grabbed);
    grabbed=found=null;
    typed=report='';step=0;moved=-10;x=-.4;y=.23;tx=ty=.5;
    hand.hidden=true;show.classList.remove('reading')
  }
  function begin(){
    reset();
    $('desk').style.opacity=1;Paper.hint('');
    hand.hidden=false;
    if(!paperDust)paperDust=Array.from({length:40},()=>[R(),R(),rand(.4,1.8),rand(0,TAU)]);
    if(!stock){
      // Fine paper grain stays at display resolution as the page fills the frame.
      const paper=Paper.surface(384,384),grain=paper.createImageData(384,384);
      for(let i=0;i<grain.data.length;i+=4){
        const k=R()<.5?255:0;
        grain.data[i]=grain.data[i+1]=grain.data[i+2]=k;
        grain.data[i+3]=R()*7
      }
      paper.putImageData(grain,0,0);
      stock=c.createPattern(paper.canvas,'repeat')
    }
  }
  function move(e){
    tx=clamp(e.clientX/W);ty=clamp(e.clientY/H);moved=T
  }
  hand.onpointerdown=e=>{
    if(mode!=='light'||grabbed!==null||e.button!==0||found!==null)return;
    unlock();grabbed=e.pointerId;hand.setPointerCapture(grabbed);move(e)
  };
  hand.onpointermove=e=>{if(grabbed===e.pointerId)move(e)};
  hand.onlostpointercapture=hand.onpointercancel=hand.onpointerup=e=>{
    if(grabbed===e.pointerId){grabbed=null;moved=T}
  };
  function sweep(t,dt){
    const h=t-lightAt;
    if(h<0)return;
    const u=found===null?0:Music.position()-found;
    const travel=ramp(h,.31,2.39);
    const point=grabbed!==null?1:1-ramp(T-moved,.18,.76);
    const steer=point*(1-ramp(h,4.3,1.18))*(1-ramp(u,.28,.99));
    const ax=mix(-.23,.5,travel);
    const ay=mix(.28,.492,travel);
    const k=1-Math.exp(-dt*(steer?10:6.7));
    x+=k*(mix(ax,tx,steer)-x);y+=k*(mix(ay,ty,steer)-y);
    if(found===null&&h>.93&&(Math.hypot((x-.5)*W,(y-.492)*H)<Paper.layout.pw*.151||Music.position()>=cursorCue-5.96)){
      found=Music.position();
    }
  }
  function keySound(number,erase,space){
    if(space||number===strokes.length)return;
    const slice=[.882,1.324,2.657,4.021,2.805,1.724,3.265][number%7];
    const rate=erase?.73:1.05+.06*Math.sin(number);
    Music.stroke('nib',erase?1.532:slice,rate,.11,erase?1.65:1.12)
  }
  function clock(u){
    if(u<cursorAt)return u-cursorAt;
    if(!show.classList.contains('reading'))show.classList.add('reading');
    const t=Music.position()-cursorCue;
    while(step<strokes.length&&strokes[step][0]<=t){
      const [at,s]=strokes[step];
      const erase=s.length<typed.length;
      typed=s;step++;
      if(t-at<.14)keySound(step,erase,s.endsWith(' ')&&!erase);
      if(step<=4||typed===wish)say(typed)
    }
    return t
  }
  function sheet(focus){
    const {pw,py}=Paper.layout;
    const width=mix(pw,Math.max(W*1.08,H*1.57),focus);
    c.clearRect(0,0,W,H);
    const top=py-width*.695;
    c.save();
    if(width<Math.max(W,H/1.35)){
      c.shadowColor='#19354a55';c.shadowBlur=D*Math.min(pw,width)*.028;
      c.shadowOffsetY=D*width*.017;c.shadowOffsetX=D*width*.007
    }
    c.drawImage(Paper.faces.note,W*.5-width*.5,top,width,width*1.39);
    if(focus>.6){
      c.resetTransform();c.globalAlpha=smooth((focus-.6)/.4);
      c.fillStyle=stock;c.fillRect(0,0,c.canvas.width,c.canvas.height)
    }
    c.restore()
  }
  function illuminate(t,u,focus,m){
    const night=ramp(t,lightAt,1.37);
    if(!night)return;
    const open=ramp(t,lightAt+.3,.78);
    const flourish=ramp(m,wishAt-.08,4.53);
    const bloom=ramp(m,peak-.94,.98)*(1-ramp(m,peak,2.29));
    const strength=mix(.82,.46,focus)-flourish*.27;
    const xx=mix(x,.5,focus)*W,yy=mix(y,.492,focus)*H;
    const radius=Paper.layout.pw*.522+focus*(Math.max(W,H)*.59)+flourish*.37*U;
    c.save();c.translate(xx,yy);c.rotate(-.41*(1-focus));c.scale(1,.82+.09*focus);
    const shade=c.createRadialGradient(0,0,0,0,0,radius);
    const light=clamp(.045+.056*(1-flourish));
    const opacity=f=>'rgba(12,28,43,'+(night*mix(strength,f,open))+')';
    shade.addColorStop(0,opacity(.018*(1-flourish)));
    shade.addColorStop(.33,opacity(light*.56));
    shade.addColorStop(.63,opacity(strength*.47));
    shade.addColorStop(.92,opacity(strength*.94));
    shade.addColorStop(1,opacity(strength));
    c.fillStyle=shade;c.fillRect(-1.7*(W+H),-1.7*(W+H),3.4*(W+H),3.4*(W+H));
    if(open>0){
      const wash=c.createRadialGradient(0,0,0,0,0,radius*.86);
      wash.addColorStop(0,'#fff8e8');wash.addColorStop(.51,'#ffe8b990');wash.addColorStop(1,'#fff2d600');
      c.globalAlpha=.34*open*(1-focus)+.11*focus+flourish*.36+bloom*.16;
      c.fillStyle=wash;c.fillRect(-radius,-radius,radius*2,radius*2)
    }
    c.restore();
    if(flourish>0){
      c.save();
      c.fillStyle='#f8dba4';c.globalAlpha=flourish*.14;c.fillRect(0,0,W,H);
      const q=c.createLinearGradient(0,0,W,H);
      q.addColorStop(0,'#7c9fae42');q.addColorStop(.29,'#f6c36a00');q.addColorStop(.53,'#ffffee55');q.addColorStop(1,'#639fb500');
      c.globalAlpha=flourish*.8;c.fillStyle=q;c.fillRect(0,0,W,H);
      // Let the last note feel like daylight reaching across the paper.
      const sun=ramp(m,peak-2.75,2.81)*(1-.45*ramp(m,peak+.32,4.46));
      const off=gentle?0:U*.16*ramp(m,peak-2.93,8);
      const windowLight=c.createLinearGradient(-.15*W+off,0,W+off,H*.67);
      for(const [p,color] of [[0,'#59798b44'],[.18,'#f6c77808'],[.32,'#fff5ca5c'],[.36,'#ffdf9308'],
        [.53,'#fff7d848'],[.76,'#f8bc6720'],[1,'#4261723d']])windowLight.addColorStop(p,color);
      c.globalAlpha=sun;c.fillStyle=windowLight;c.fillRect(0,0,W,H);
      c.globalAlpha=.51*sun+.19*bloom;
      const glow=c.createRadialGradient(W*.87,H*.06,0,W*.87,H*.06,Math.max(W,H)*.51);
      glow.addColorStop(0,'#fffedc');glow.addColorStop(.44,'#fff2be80');glow.addColorStop(1,'#ffe7ac00');
      c.fillStyle=glow;c.fillRect(0,0,W,H);
      if(!gentle)for(const [a,b,r,phi] of paperDust){
        const w=(b-.012*(m-peak)+1)%1;
        c.globalAlpha=(.24+.16*Math.sin(m*1.1+phi))*flourish*Math.sin(PI*w);
        c.fillStyle='#fffcdf';c.beginPath();c.arc(W*a+7*Math.sin(m*.56+phi),H*w,r,0,TAU);c.fill()
      }
      c.restore()
    }
  }
  // Lose the dot while the hook is still curved, then draw the hook out
  // into the caret. Only one question appears on the sheet.
  function glyph(u,size,pen){
    const straighten=ramp(u,4.36,2.63);
    const thin=ramp(u,4.43,2.56);
    const dot=1-ramp(u,3.55,.76);
    const controls=[
      [-.227,-.223,-.219,-.512,.233,-.536,.237,-.254],
      [.237,-.254,.236,-.057,-.02,-.041,0,.104]
    ];
    c.save();c.scale(size,size);
    c.lineCap='round';c.lineJoin='round';c.strokeStyle=c.fillStyle='#162e3a';
    const end=mix(.105,pen/size*.5,thin),start=mix(-.435,-pen/size*.5,thin);
    const edge=mix(.083,Math.max(1.8,size*.028)/size,thin);
    c.lineWidth=edge;c.beginPath();
    const x=a=>a*(1-straighten);
    const y=(a,b)=>mix(a,mix(start,end,b),straighten);
    c.moveTo(x(controls[0][0]),y(controls[0][1],0));
    for(const [index,arr] of controls.entries()){
      const a=index*.5;
      c.bezierCurveTo(x(arr[2]),y(arr[3],a+1/6),x(arr[4]),y(arr[5],a+2/6),x(arr[6]),y(arr[7],a+.5))
    }
    c.stroke();
    if(dot>0){
      c.globalAlpha*=dot;c.beginPath();
      c.ellipse(0,.325,.074*dot,.077*dot,-.14,0,TAU);c.fill()
    }
    c.restore()
  }
  function message(u,focus,lineHeight){
    if(u<0)return;
    const lightLevel=(where)=>{
      const dist=Math.hypot((x-.5)*W-where,(y-.492)*H);
      return mix(1-ramp(dist,Paper.layout.pw*.17,Paper.layout.pw*.34),1,focus)
    };
    const appear=ramp(u,0,.77);
    const release=ramp(u,3.22,1.03);
    const centre=ramp(u,3.65,2.78);
    const point=Paper.layout.pw*.119;
    const size=mix(point,Math.min(W*.19,H*.133),focus);
    c.save();
    c.translate(W*.5,Paper.layout.py);
    c.globalAlpha=appear;
    const advance=size*1.18;
    c.save();c.globalAlpha*=1-release;
    c.translate(-advance*(.13+.34*centre),0);
    for(const [i,ch] of ['留','白'].entries()){
      const off=(i-1)*advance;
      c.save();c.globalAlpha*=ramp(u,i*.12,.56)*lightLevel(off-advance*.13);
      Paper.label(c,ch,off+.6,1,size,'#ffffff78','Brush');
      Paper.label(c,ch,off,0,size,'#19323d','Brush');c.restore()
    }
    c.restore();
    c.translate(advance*.92*(1-centre),0);
    c.globalAlpha*=lightLevel(advance*.92*(1-centre));
    glyph(u,size,lineHeight);
    c.restore()
  }
  const blink=t=>.5+.5*Math.cos(TAU*t);
  function cursorOpacity(m){
    if(!step)return blink(m/.88);
    if(m>=peak){
      const t=(m-peak)/.83;
      return t>=3?0:(.5-.5*Math.cos(TAU*t))
    }
    const idle=m-strokes[step-1][0];
    return idle<.23?1:blink((idle-.23)/.88)
  }
  function typeset(m,height){
    const final=m>=finalTimes[0];
    const w=typed.length,mid=Paper.layout.py;
    c.save();
    c.textBaseline='middle';c.textAlign='left';
    // Measure the whole line so the I and the wish share
    // their typeface, baseline, spacing and starting size.
    c.font='100px Stage,serif';
    const fit=Math.min(height*.97,Math.min(W*.81,940)*100/c.measureText(wish).width);
    const scale=1+.041*ramp(m,wishAt+.62,4.2)+.019*ramp(m,peak,5);
    const em=fit*scale;
    c.font=em+'px Stage,serif';
    let right=c.measureText(typed).width;
    const prev=step>0?strokes[step-1][0]:0;
    const elapsed=m-prev;
    // Recentre gently around the insertion point rather than shaking the
    // whole line as each character arrives or is rubbed out.
    let centre=right;
    if(final&&step>0&&elapsed<.21){
      const was=step>1?strokes[step-2][1]:'';
      centre=mix(c.measureText(was).width,right,ramp(elapsed,0,.21))
    }
    // Hold the I still. Only the caret advances across the single space.
    if(!final&&typed){
      centre=c.measureText('I').width;
      right=centre+(typed==='I '?em*.34:0)
    }
    const base=-centre*.5;
    c.translate(W*.5,mid);
    if(w){
      c.fillStyle='#fff8dbb0';c.fillText(typed,base+1,1.6);
      c.fillStyle='#122933';c.fillText(typed,base,0)
    }
    const intensity=cursorOpacity(m);
    if(intensity>0){
      c.globalAlpha=intensity;
      const gap=w?Math.min(em*.13,11):0;
      const bar=Math.max(1.8,Math.min(W*.19,H*.133)*.028);
      const h=height+(em*.91-height)*ramp(m,0,1.4);
      c.fillStyle='#162e3a';c.fillRect(base+right+gap-bar/2,-h/2,bar,h);
    }
    c.restore()
  }
  function frame(t,dt){
    sweep(t,dt);
    const now=Music.position();
    const u=found===null?-1:now>=cursorCue?cursorAt+now-cursorCue:
      cursorAt*clamp((now-found)/Math.max(.01,cursorCue-found));
    const focus=ramp(u,4.77,2.33);
    const m=clock(u);
    const pen=Math.min(W*.114,H*.087);
    sheet(focus);
    if(u<0)say('');
    if(t<lightAt)return;
    illuminate(t,u,focus,m);
    if(m<0){
      if(u>=0)say(u<4.25?'留白？':'');
      message(u,focus,pen);
    }else{
      typeset(m,pen)
    }
    if(m>=fadeAt){
      const f=ramp(m,fadeAt,blackAt-fadeAt);
      c.save();c.globalAlpha=f;c.fillStyle='#000';c.fillRect(0,0,W,H);c.restore();
      if(f>=1){
        stage('black');hand.hidden=true;$('desk').hidden=true;
        $('black').hidden=false
      }
    }
  }
  return {begin,frame,reset}
})();
