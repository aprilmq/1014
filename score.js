'use strict';
// One score, with two sustained passages for the two open-ended gestures.
// Times are seconds in midnight.mp3. Keep the original recording intact for
// the final pass, which runs straight through the second loop boundary.
const Music=(()=>{
  const holds=[[1.98108,8.65],[29.692,36.36]];
  const heads=[0,7,0];
  const themeAt=12.9,resolveAt=59.03;
  let cue=null,source=null,ac,master,ambience,lastBoom=-1;
  const buffers={},live=new Set(),loops=[];
  // Give the opening gestures priority on a cellular connection. Three
  // short queues leave capacity for the fonts and the responsive pictures.
  const files=['rip','folio','handwriting','breeze','midnight','effects','ignite','nib'];
  const requests=[];
  async function load(key){
    for(let attempt=0;attempt<3;attempt++){
      try{
        const res=await fetch(key+'.mp3',{cache:attempt?'reload':'default'});
        if(!res.ok)throw Error('HTTP '+res.status);
        return [key,await res.arrayBuffer()]
      }catch(err){
        if(attempt===2){console.warn('Unable to load '+key,err);return null}
        await new Promise(resolve=>setTimeout(resolve,200*(attempt+1)))
      }
    }
  }
  files.forEach((key,i)=>{
    requests.push(i<3?load(key):requests[i-3].then(()=>load(key)))
  });
  function unlock(){
    if(!ac){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      try{ac=new Audio()}catch{return}
      const limiter=ac.createDynamicsCompressor();
      limiter.threshold.value=-9;limiter.knee.value=6;limiter.ratio.value=10;
      limiter.attack.value=.003;limiter.release.value=.22;
      master=ac.createGain();master.gain.value=.88;
      master.connect(limiter);limiter.connect(ac.destination);
      for(const request of requests)request.then(async result=>{
        if(!result)return;
        const [key,bytes]=result;
        buffers[key]=await ac.decodeAudioData(bytes);
        if(key==='midnight')playCue();
        if(key==='breeze'&&!cue)wind();
        if(key==='rip'&&mode==='checking'&&T-phaseAt<.37)rip(T-phaseAt)
      }).catch(err=>console.warn('Audio unavailable',err))
    }
    if(ac.state==='suspended'||ac.state==='interrupted')ac.resume().catch(()=>{})
  }
  function play(buffer,level,rate,offset,len,when=0){
    if(!buffer||offset>=buffer.duration)return;
    const src=ac.createBufferSource(),gain=ac.createGain();
    src.buffer=buffer;src.playbackRate.value=rate;gain.gain.value=level;
    src.level=gain.gain;src.connect(gain);gain.connect(master);
    src.onended=()=>{live.delete(src);src.disconnect();gain.disconnect()};
    live.add(src);
    if(len==null)src.start(when,offset);else src.start(when,offset,len);
    return src
  }
  function sound(key,level,rate=1,offset=0,len=null){
    return play(buffers[key],level,rate,offset,len)
  }
  function wind(){
    if(ambience||!buffers.breeze)return;
    ambience=sound('breeze',0,1,.12);
    ambience.loop=true;ambience.loopStart=.12;ambience.loopEnd=4.95;
    ambience.level.linearRampToValueAtTime(11,ac.currentTime+1.25)
  }
  // Leave headroom for the tails of previous bursts over the lake.
  function boom(scale){
    if(T-lastBoom<.36)return;
    sound('effects',.54*scale,rand(.84,1.07),.275,3.54);lastBoom=T
  }
  function drop(volume,rate){sound('effects',volume,rate,5.155,.71)}
  function rip(age=0){sound('rip',1.15,1.15,1.395+age*1.15,.6-age*1.15)}
  function touch(level=.18,rate=1){sound('folio',level,rate,8.865,.22)}
  function stroke(key,offset,rate,duration,volume){
    const src=sound(key,0,rate,offset,duration*rate);
    if(!src)return;
    const g=src.level,now=ac.currentTime,edge=Math.min(.021,duration*.4);
    g.linearRampToValueAtTime(volume,now+edge);
    g.setValueAtTime(volume,now+duration-edge);
    g.linearRampToValueAtTime(0,now+duration)
  }
  // Crossfade the end of a held phrase into the matching lead-in. The
  // browser loops the samples, so a busy animation frame cannot open a gap.
  function section(index){
    const full=buffers.midnight;
    if(!holds[index])return full;
    if(loops[index])return loops[index];
    // Omit the unused intro on the second pass.
    const sr=full.sampleRate,[a,b]=holds[index].map(t=>Math.round((t-heads[index])*sr));
    const part=ac.createBuffer(full.numberOfChannels,b,sr),n=Math.round(sr*.31);
    for(let ch=0;ch<part.numberOfChannels;ch++){
      const dst=part.getChannelData(ch);
      dst.set(full.getChannelData(ch).subarray(heads[index]*sr,heads[index]*sr+b));
      for(let i=0;i<n;i++){
        const u=smooth(i/n);
        dst[b-n+i]=dst[b-n+i]*(1-u)+dst[a-n+i]*u
      }
    }
    return loops[index]=part
  }
  function position(){
    if(!cue)return 0;
    const elapsed=source&&ac.state==='running'?ac.currentTime-cue.start:T-cue.at;
    return cue.offset+elapsed
  }
  function playCue(){
    if(!cue||!buffers.midnight)return;
    const {index}=cue,hold=holds[index],old=source;
    const buffer=section(index);
    const now=ac.currentTime,elapsed=T-cue.at,blend=index===1?.42:.86;
    let offset=cue.offset+elapsed;
    if(hold&&offset>=hold[1])offset=hold[0]+(offset-hold[0])%(hold[1]-hold[0]);
    const skip=heads[index];
    source=play(buffer,old?0:1,1,offset-skip,null,now);
    cue.start=now-elapsed;
    if(!source)return;
    if(hold){
      source.loop=true;source.loopStart=hold[0]-skip;source.loopEnd=buffer.duration
    }
    if(old){
      const a=old.level,b=source.level;
      a.cancelScheduledValues(now);a.setValueAtTime(1,now);
      b.setValueAtTime(0,now);
      for(let j=1;j<=16;j++){
        const u=j/16,t=now+blend*u;
        a.linearRampToValueAtTime(Math.cos(u*PI/2),t);
        b.linearRampToValueAtTime(Math.sin(u*PI/2),t)
      }
      old.stop(now+blend+.01)
    }
  }
  function enter(index){
    // Align the incoming piano pulse to the one already sounding. Let the
    // animation absorb the fraction of a beat instead of retuning the audio.
    let offset=.268;
    if(index){
      const beat=5/6,to=index===1?8.34:29.7;
      const shift=((to-position())%beat+beat)%beat;
      offset=to-shift
    }else if(ambience){
      ambience.level.setTargetAtTime(0,ac.currentTime,.81);
      ambience.stop(ac.currentTime+4);ambience=null
    }
    cue={index,offset,at:T};playCue()
  }
  function reset(){
    for(const src of live)src.stop();
    source=cue=ambience=null;lastBoom=-1
  }
  document.addEventListener('visibilitychange',()=>{
    if(!ac)return;
    if(document.hidden)ac.suspend().catch(()=>{});
    else ac.resume().catch(()=>{})
  });
  return {enter,position,themeAt,resolveAt,unlock,sound,wind,boom,drop,rip,touch,stroke,reset}
})();
const {unlock,sound}=Music;
