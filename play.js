'use strict';
const show=$('show'),last=$('last');
const ctx=$('sky').getContext('2d'),fx=$('nova').getContext('2d');
const R=Math.random,cache=new Map(),gold='#f2d09b',white='#fff7e4',colors=[gold,'#dbedfc',white,'#eeb584','#ffdda7','#f2f5fc'];
let prev=0,rings=[],sparks=[],balls=[],stars=[],tasks=[];
let fs,slot={},drag=null,home={};
let nightLayout={};
let screenFlash=0,fireAt=0,burstCount=0,drawAt=0;
function boom(scale=1){
  screenFlash=Math.max(screenFlash,.86*scale);
  Music.boom(scale)
}
function later(t,fn){tasks.push({at:T+t,fn})}
function stage(s){
  phaseAt=T;mode=show.dataset.mode=s;
  $('hints').setAttribute('aria-hidden',String(s!=='find'));
  $('status').textContent=({checking:'已检',find:'把河灯送进月亮里',sky:'Happy New Year',mail:'轻轻上滑'})[s]||'';
}
function boat(){return nightLayout}
function displayDensity(w,h){
  const short=Math.min(w,h),long=Math.max(w,h);
  // QHD at 16:9, extended along the long edge for tall phones. Keep
  // target pixels independent of the CSS width and the browser's zoom.
  const phone=short<=540||(navigator.maxTouchPoints>0&&short<=768);
  const floor=phone?Math.max(1440/short,2560/long):1;
  return Math.max(floor,Math.min(devicePixelRatio||1,Math.sqrt(5000000/(w*h))))
}
function size(){
  const w=show.clientWidth,h=show.clientHeight;
  if(!w||!h)return;
  const density=displayDensity(w,h);
  if(W===w&&H===h&&D===density)return;
  const reflow=w!==W;
  W=w;H=h;U=Math.min(W,H*.76);D=density;
  // Preserve native text and paper resolution. The transient glow buffers
  // have a separate budget so a 3x phone can hold all layers at once.
  const fxDensity=Math.min(D,2,Math.sqrt(2250000/(w*h)));
  for(const id of ['nova','ink','wash','sky'])scaleCanvas($(id),fxDensity);
  paperLayout();Paper.size();
  // Object positions in scene.css put each boat lamp at its own focal point.
  const wide=W/H>=.8;
  const scale=wide?Math.max(W/2560,H/1440):Math.max(W/1440,H/3200);
  const y=H*(wide?.7972:.8184);
  nightLayout={x:W*(wide?.6234:.7278),y,water:y-(wide?21:94)*scale};
  // A mobile browser toolbar can resize the viewport during a gesture.
  if(reflow&&['mail','ticket'].includes(mode))Paper.resetDrag();
  if(mode==='find'&&!last.disabled&&(reflow||!drag)){drag=null;rest()}
  if(mode==='sky'||mode==='return')typeset();
}
function position(x,y,deg=0,scale=1){
  last.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+deg+'deg) scale('+scale+')';
  last.px=x;last.py=y
}
function rest(){
  position(home.x,home.y,0,1.05);
  if(mode==='find')$('hints').classList.add('visible');
  moon.classList.remove('near')
}

// The active area follows the light from the printed period to the flame.
// Holding it lets the viewer bend its course without interrupting the score.
const Arrival=(()=>{
  const label=last.getAttribute('aria-label');
  let touched=Infinity,hold=null,steer=0,previous=0,landed=false;
  function begin(){
    last.setAttribute('aria-label','轻点句号，或按住左右移动，让它化作河灯。');
    last.style.opacity=0;last.hidden=false;last.disabled=false
  }
  function clock(age){
    return age+.43*smooth((age-touched)/.94)
  }
  function press(e){
    if(hold||landed)return;
    touched=Math.min(touched,T-phaseAt);
    if(!e)return;
    hold={id:e.pointerId,start:e.clientX,offset:0};
    last.setPointerCapture(e.pointerId)
  }
  function steerTo(e){
    if(hold&&hold.id===e.pointerId)hold.offset=clamp(e.clientX-hold.start,-U*.28,U*.28)
  }
  function release(e){if(hold&&hold.id===e.pointerId)hold=null}
  function frame(age,origin){
    const dt=age-previous;
    previous=age;
    steer+=((hold?hold.offset:0)-steer)*(1-Math.exp(-dt*13));
    const hit=age-2.34;
    if(hit>=0&&!landed){
      landed=true;Music.drop(.23,1.09)
    }
    const pulse=Number.isFinite(touched)?Math.exp(-4*Math.abs(age-touched-.19)):0;
    const {x,y,open}=periodLight(origin,age,hit,steer,pulse);
    position(x,y,0,1.05);
    last.style.opacity=smooth(open*1.7);
    last.style.setProperty('--unfold',.12+.88*open);
    if(age<3.34)return;
    fx.clearRect(0,0,W,H);
    last.style.removeProperty('--unfold');
    last.setAttribute('aria-label',label);
    $('desk').hidden=true;$('desk').style.opacity=1;
    stage('find');rest();
    if(hold&&last.hasPointerCapture(hold.id))last.releasePointerCapture(hold.id);
    hold=null
  }
  return {begin,clock,press,steerTo,release,frame}
})();
last.onpointerdown=e=>{
  if(mode==='dissolve'&&e.button===0){Arrival.press(e);return}
  if(mode!=='find'||e.button!==0||drag||last.disabled)return;
  unlock();for(const a of last.getAnimations())a.cancel();last.setPointerCapture(e.pointerId);
  trail=[];drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:last.px-e.clientX,oy:last.py-e.clientY,at:T};
  $('hints').classList.remove('visible')
};
function near(x,y){return Math.hypot(x-slot.x,y-slot.y)<Math.max(47,radius*1.17)}
last.onpointermove=e=>{
  if(mode==='dissolve'){Arrival.steerTo(e);return}
  if(!drag||drag.id!==e.pointerId)return;
  const lift=e.pointerType==='touch'?smooth((drag.y-e.clientY)/76)*Math.min(fs*.72,44):0;
  const x=clamp(e.clientX+drag.ox,18,W-18),y=clamp(e.clientY+drag.oy-lift,28,H-24);
  // As the fingertip comes into the moon, release the touch offset and
  // let the light settle gently in the centre of the disc.
  const dist=Math.min(Math.hypot(x-slot.x,y-slot.y),Math.hypot(e.clientX-slot.x,e.clientY-slot.y));
  const pull=1-smooth((dist/radius-.44)/1.12);
  const px=x+(slot.x-x)*pull,py=y+(slot.y-y)*pull;
  const close=near(px,py);moon.classList.toggle('near',close);
  position(px,py,close?0:-2,1.13-pull*.22);
  if(!gentle){shedLight(px,py+fs*.16,.84);trail.push({x:px,y:py+fs*.18,time:T})}
};
last.onpointerup=e=>{
  if(mode==='dissolve'){Arrival.release(e);return}
  if(!drag||drag.id!==e.pointerId)return;
  const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<(e.pointerType==='touch'?16:10);
  drag=null;moon.classList.remove('near');
  if(tap||near(last.px,last.py)||near(e.clientX,e.clientY))fit();
  else{
    const x=last.px,y=last.py;
    rest();last.animate([{transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%)'},{transform:last.style.transform}],{duration:470,easing:'cubic-bezier(.2,.25,.4,1.18)'})
  }
};
last.onlostpointercapture=last.onpointercancel=e=>{
  Arrival.release(e);
  if(drag){drag=null;rest()}
};
last.onclick=e=>{
  if(e.detail)return;
  if(mode==='dissolve')Arrival.press();
  else if(mode==='find')fit()
};

function fit(){
  if(mode!=='find'||last.disabled)return;
  unlock();Music.enter(1);last.disabled=true;$('hints').classList.remove('visible');
  const from=last.style.transform;
  position(slot.x,slot.y);
  last.animate([{transform:from},{transform:last.style.transform,offset:.75},{transform:last.style.transform+' scale(.24)',opacity:.2}],{duration:285,easing:'ease-out'});
  later(.285,()=>{
    stage('lamp');later(1.31,()=>Music.drop(.55,1.06));
    last.hidden=true;$('wash').hidden=false;
    const untilSky=Music.themeAt-Music.position();
    later(untilSky-1.05,()=>sound('ignite',.26));
    later(untilSky,ignite)
  })
}
function ignite(){
  stage('sky');$('day').hidden=true;$('wash').hidden=true;
  $('letters').hidden=false;$('letters').setAttribute('aria-hidden','false');
  typeset();burstCount=0;fireAt=T+.46;screenFlash=1;
  burst(slot.x,slot.y,white,1.58,true);
  if(!gentle)burst(slot.x,slot.y,gold,2.13,true);
  later(ReturnCue.impact-.04,()=>Music.drop(.78,.75))
}
function arrive(){
  stage('mail');phaseAt-=ReturnCue.overlap;$('desk').hidden=false;$('entry').hidden=false;$('wash').hidden=true;
  prepareTicket();
  ctx.clearRect(0,0,W,H);fx.clearRect(0,0,W,H);
  $('letters').hidden=true;$('envelope').hidden=false;
  Paper.frame(ReturnCue.overlap);
  sound('folio',2.15,.83,1.7,1.03);
  later(1.68-ReturnCue.overlap,()=>{if(mode==='mail')Paper.hint('轻轻上滑')})
}

// Keep a real image available for the system's long-press menu. Prepare
// the file during the letter so share() can run directly in the tap.
const ticketImage=$('keepsake'),save=$('saveTicket'),tip=$('saveTip');
const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const mobileWeChat=/MicroMessenger/i.test(navigator.userAgent)&&
  (apple||/Android|Mobile|HarmonyOS/i.test(navigator.userAgent));
let ticketFile=null,ticketPending=false;
async function prepareTicket(){
  if(ticketPending||ticketImage.hasAttribute('src'))return;
  // WeChat's image menu works on the original JPEG. Keep the network URL
  // instead of using a blob or a download link inside the mobile webview.
  if(mobileWeChat){
    save.hidden=true;
    tip.textContent='长按票根，选择「保存图片」';
    tip.hidden=false;
    ticketImage.src=save.href;
    return
  }
  tip.hidden=!(apple||/QQ\//i.test(navigator.userAgent));
  tip.textContent='也可以长按票根，存入相册';
  if(apple&&navigator.share&&navigator.canShare){
    ticketPending=true;
    try{
      const response=await fetch(save.href);
      if(!response.ok)throw new Error('Ticket unavailable');
      const blob=await response.blob();
      if(blob.type!=='image/jpeg')throw new Error('Invalid image');
      const file=new File([blob],save.download,{type:blob.type});
      if(navigator.canShare({files:[file]})){
        ticketFile=file;
        ticketImage.src=URL.createObjectURL(file);
        tip.textContent='点「保存票根」后选择「存储图像」';
        return
      }
    }catch{ /* Use the original image link if file sharing is unavailable. */ }
    finally{ticketPending=false}
  }
  ticketImage.src=save.href
}
ticketImage.onerror=()=>{
  ticketImage.removeAttribute('src');
  ticketFile=null;save.hidden=false;
  tip.hidden=false;tip.textContent='未能加载票根，轻点保存可重试'
};
save.onclick=async e=>{
  if(!ticketImage.hasAttribute('src')){
    e.preventDefault();
    prepareTicket();
    return
  }
  if(!ticketFile)return;
  e.preventDefault();
  try{
    await navigator.share({files:[ticketFile]})
  }catch(error){
    if(error.name==='AbortError')return;
    ticketFile=null;
    tip.textContent='请长按票根存入相册，或再次点按下载'
  }
};
show.addEventListener('pointerdown',e=>{
  if(mode!=='sky'||T-phaseAt<1.35||T-phaseAt>8.1||e.target.closest('button')||e.button!==0)return;
  unlock();sparkAt(e);drawAt=T
});
show.addEventListener('pointermove',e=>{
  if(mode!=='sky'||T-phaseAt<1.35||T-phaseAt>8.1||!e.buttons||e.target.closest('button'))return;
  if(T-drawAt>.28){sparkAt(e);drawAt=T}
  else if(e.clientY<H*.76)sparkRun({x:e.clientX,y:e.clientY},gold)
});
function sparkAt(e){
  const x=e.clientX,y=Math.min(e.clientY,.72*H),col=colors[Math.floor(rand(0,6))];
  burst(x,y,col,rand(.63,1.04));fireAt=T+.88
}

function run(now){
  // Waiting for a gesture needs fewer repaints than the pen and fireworks.
  if(prev&&now-prev<((mode==='ticket'||mode==='mail')&&!Paper.dragging?31:14)){
    requestAnimationFrame(run);return
  }
  const dt=prev?clamp((now-prev)*.001,0,.14):0;prev=now;
  if(document.hidden){requestAnimationFrame(run);return}
  T+=dt;
  const due=tasks.filter(e=>e.at<=T);tasks=tasks.filter(e=>e.at>T);
  for(const e of due)e.fn();
  const age=T-phaseAt;
  if((!$('desk').hidden||mode==='return')&&!show.classList.contains('reading'))Daylight.frame();
  if(mode==='sky'||mode==='return'){
    const skyTime=Music.position()-Music.themeAt;
    ctx.clearRect(0,0,W,H);fx.clearRect(0,0,W,H);
    skies(skyTime);launches();embers(dt);reflections();nameInLights(skyTime);
    screenFlash*=Math.exp(-dt*4);
    if(skyTime>=ReturnCue.release&&mode==='sky'){
      stage('return');wash.clearRect(0,0,W,H);$('wash').hidden=false
    }
    if(skyTime>=ReturnCue.gather)homecoming(skyTime);
    const mailAge=skyTime-ReturnCue.end+ReturnCue.overlap;
    if(mailAge>=0){
      $('desk').hidden=false;Paper.frame(mailAge)
    }
    if(skyTime>=ReturnCue.end)arrive()
  }else if(mode==='lamp')lamp(age);
  else if(mode==='light')Finale.frame(age,dt);
  else if(mode==='find')paperScene(age);
  else if(mode!=='black'){
    Paper.frame(age);
  }
  requestAnimationFrame(run)
}
window.addEventListener('resize',size);
if('ResizeObserver' in window)new ResizeObserver(size).observe(show);
document.addEventListener('visibilitychange',()=>{prev=0});
paintMoon();
// Start decoding during the countdown. A slow background download must
// never leave the clock stuck on 00. Only the artwork has a timeout.
const artwork=Promise.allSettled([
  ...['Hand','Stage','Brush'].map(f=>document.fonts?.load('55px '+f)),
  ...['gate','painting','nocturne','moon'].map(id=>$(id).decode?.())
]);
const warmup=Promise.race([artwork,new Promise(resolve=>setTimeout(resolve,1800))]);
Promise.all([openingTime,warmup]).then(([counted])=>{
  show.hidden=false;
  size();Paper.build();Paper.startOver();requestAnimationFrame(run);
  const curtain=$('countdown');
  function reveal(){
    curtain.remove();
    show.removeAttribute('inert');
    document.querySelector('meta[name="theme-color"]').content='#c7dbe6'
  }
  if(counted&&!gentle&&curtain.animate){
    const fade=curtain.animate([{opacity:1},{opacity:0}],{duration:580,delay:320,fill:'forwards'});
    fade.onfinish=fade.oncancel=reveal
    // A suspended webview can miss animation events on resume.
    setTimeout(()=>{if(curtain.isConnected)reveal()},1100)
  }else reveal()
});
