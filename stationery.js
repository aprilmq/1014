'use strict';
// Each object has its own paper coordinates. Only its position on the desk
// changes as the ticket is torn, unfolded and finally taken out of frame.
const Paper=(()=>{
  const c=$('post').getContext('2d'),slate='#405964',graphite='#2a3d45',charcoal='#172b33';
  const press=$('tear'),mail=$('envelope'),guide=$('guide');
  const faces={},layout={},pivot=796;
  const mix=(a,b,x)=>a+(b-a)*x;
  const progress=(t,a,d)=>smooth((t-a)/d);
  let tear=0,extract=0,tornAt=0,grab=null,turn=0,ready=false;
  // Keep the ticket artwork in its original 1000-unit coordinate system
  // while rasterizing its small labels at the phone's display density.
  function surface(w,h,ratio=1){
    const el=document.createElement('canvas');
    el.width=w*ratio;el.height=h*ratio;el.ratio=ratio;
    const g=el.getContext('2d');g.scale(ratio,ratio);return g
  }
  function printFace(g,img,...area){
    const r=img.ratio;
    if(!area.length)g.drawImage(img,0,0,img.width/r,img.height/r);
    else{
      for(let i=0;i<4;i++)area[i]*=r;
      g.drawImage(img,...area)
    }
  }
  function path(g,commands,color,thick=2,fill=false){
    const p=new Path2D(commands);
    if(fill){g.fillStyle=color;g.fill(p)}
    else{g.strokeStyle=color;g.lineWidth=thick;g.stroke(p)}
  }
  function circle(g,x,y,r,fill,stroke,width=2){
    g.beginPath();g.arc(x,y,r,0,TAU);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function label(g,text,x,y,size,colour=graphite,font='Stage',space=0){
    g.font=size+'px '+font+',serif';g.fillStyle=colour;g.textBaseline='middle';g.textAlign='center';
    if(!space){g.fillText(text,x,y);return}
    let left=x-(g.measureText(text).width+space*(text.length-1))/2;
    for(const ch of text){
      const w=g.measureText(ch).width;g.fillText(ch,left+w*.5,y);left+=space+w
    }
  }
  // The fibres are part of the stock, so they move with every fold.
  function fibre(g,strength=1){
    const {width,height,ratio}=g.canvas,w=width/ratio,h=height/ratio;
    g.save();
    const grain=surface(280,280),im=grain.createImageData(280,280);
    for(let i=0;i<im.data.length;i+=4){
      const k=R()>.46?255:19;
      im.data[i]=k;im.data[i+1]=k;im.data[i+2]=k;im.data[i+3]=R()*39*strength;
    }
    grain.putImageData(im,0,0);g.fillStyle=g.createPattern(grain.canvas,'repeat');g.fillRect(0,0,w,h);
    for(let n=0;n<w*h/390;n++){
      const x=rand(0,w),y=rand(0,h);
      g.strokeStyle=n%3?'#70401019':'#fff8de59';g.lineWidth=rand(.37,1.45);
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rand(-10,9),y+rand(-10,11),x+rand(-13,12),y+rand(-7,9));g.stroke()
    }
    g.restore()
  }
  function corners(g,x,y,w,h,b,color){
    for(const v of [0,1])for(const u of [0,1]){
      g.save();g.translate(x+w*u,y+h*v);g.scale(u?-1:1,v?-1:1);g.scale(b,b);
      path(g,'M0 52V0H52M9 45V9H45M18 36H36V18H18V27H27M49 18H62M18 49V62',color,3.3);
      g.restore()
    }
  }
  function vignette(g,a,r){
    const {width,height,ratio}=g.canvas,w=width/ratio,h=height/ratio;
    const l=g.createRadialGradient(w*.45,h*.36,0,w*.48,h*.45,r);
    l.addColorStop(0,'#fffdeb00');l.addColorStop(.73,'#9d561307');l.addColorStop(1,'#8a4b1d'+a);
    g.fillStyle=l;g.fillRect(0,0,w,h)
  }
  function border(g,x,y,w,h,r,col,l){
    g.strokeStyle=col;g.lineWidth=l;
    g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.arc(x+w,y,r,PI,.5*PI,true);
    g.lineTo(x+w,y+h-r);g.arc(x+w,y+h,r,-.5*PI,-PI,true);
    g.lineTo(x+r,y+h);g.arc(x,y+h,r,0,-.5*PI,true);
    g.lineTo(x,y+r);g.arc(x,y,r,.5*PI,0,true);g.closePath();g.stroke()
  }
  function makeTicket(){
    const ratio=layout.ticketWidth*D>955?1.5:1;
    const g=surface(1000,690,ratio);
    g.fillStyle=gradient(g,0,0,300,690,['#faf6e9','#f7f3e6','#eee8d5']);g.fillRect(0,0,1000,690);
    const side=gradient(g,792,0,999,690,['#244559','#365265','#142b3d']);g.fillStyle=side;g.fillRect(pivot,0,208,690);
    g.save();g.globalAlpha=.095;
    if($('painting').naturalWidth)g.drawImage($('painting'),0,-135,802,840);
    g.restore();
    const gold='#ebe1c6';
    border(g,23,23,748,644,25,slate,6);border(g,34,34,726,622,26,slate,2.3);
    border(g,813,22,165,645,18,gold,3);border(g,821,30,149,629,18,gold,1.6);
    corners(g,49,48,697,593,.94,slate);
    // The envelope's four-point seal and the boat frame the screening details.
    const brass='#9b793e';
    path(g,'M398 70Q400 94 420 96Q400 98 398 122Q396 98 376 96Q396 94 398 70',brass,1,true);
    for(const i of [-1,1]){
      g.save();g.translate(398,96);g.scale(i,1);
      path(g,'M53 0H239M69 8H207',slate,2.3);
      path(g,'M33 0l9 -6 9 6 -9 6Z',brass,1,true);
      g.restore()
    }
    label(g,'特别放映',398,193,86,charcoal,'Stage',21);
    for(const y of [277,514]){
      path(g,'M69 '+y+'h658',slate,3.8);path(g,'M69 '+(y+7)+'h658',slate,1.45)
    }
    path(g,'M315 303V495M571 303V495','#445c68b5',2);
    label(g,'场次',190,335,39,slate,'Stage',11);
    label(g,'座位',443,335,39,slate,'Stage',11);
    label(g,'票价',650,335,39,slate,'Stage',11);
    label(g,'1月1日',190,406,47,graphite);
    label(g,'00:00',190,466,43,graphite,'Georgia',3);
    label(g,'10',366,432,56,graphite,'Georgia');label(g,'排',418,436,34,graphite);
    label(g,'14',474,432,56,graphite,'Georgia');label(g,'座',531,436,34,graphite);
    label(g,'2',650,403,57,graphite,'Georgia');label(g,'分钟',650,467,37,graphite,'Stage',5);
    path(g,'M156 581H302M215 591H274M494 581H640M522 591H581',slate,2);
    path(g,'M320 572Q398 588 476 572L460 590H340Z',graphite,1,true);
    path(g,'M360 578Q362 546 381 546H416Q433 547 435 578Z',slate,1,true);
    path(g,'M362 577Q365 545 381 546Q396 546 399 577',gold,2.5);
    path(g,'M381 547V555M320 599H467M354 608H433',slate,2.4);
    circle(g,381,562,9,'#ffd387',brass,2);
    path(g,'M370 599H396M375 608H391M377 615H388',brass,3.3);
    circle(g,896,104,40,null,gold,3);circle(g,896,104,31,null,gold,1.4);
    path(g,'M896 76Q898 102 921 104Q898 106 896 132Q894 106 871 104Q894 102 896 76',gold,1,true);
    label(g,'副',896,220,62,'#faf4de');label(g,'券',896,310,62,'#faf4de');
    path(g,'M850 163H942M850 365H942',gold,2);
    for(let y=396;y<560;){
      const thickness=rand(2,7.2);g.fillStyle='#ebe3ca';g.fillRect(847,y,98,thickness);y+=thickness+rand(2.2,6.7)
    }
    label(g,'1014',896,602,37,'#f1e9cf','Georgia',3);
    fibre(g,.54);vignette(g,'34',626);
    g.globalCompositeOperation='destination-out';
    for(let y=26;y<680;y+=21)circle(g,pivot,y,5.7,'#000');
    for(const y of [0,690])circle(g,pivot,y,21,'#000');
    for(let y=0;y<=690;y+=23)for(const x of [0,1000])circle(g,x,y,6.6,'#000');
    g.globalCompositeOperation='source-over';
    const seam=[];for(let y=0;y<=690;y+=3)seam.push([pivot+rand(-3.7,3.7),y]);
    for(const [name,x] of [['main',0],['stub',1000]]){
      const part=surface(1000,690,ratio);part.beginPath();part.moveTo(x,0);
      for(const pt of seam)part.lineTo(...pt);
      part.lineTo(x,690);part.closePath();part.clip();printFace(part,g.canvas);
      faces[name]=part.canvas
    }
    const seal=surface(350,350);
    for(const [r,w] of [[164,10],[148,3],[130,2]])circle(seal,175,175,r,null,'#9c4532',w);
    label(seal,'已检',175,175,101,'#9c4532','Brush',11);
    for(const y of [101,248]){
      path(seal,'M90 '+y+'H145M205 '+y+'H260','#9c4532',5);
      circle(seal,175,y,9,'#9c4532')
    }
    seal.globalCompositeOperation='destination-out';
    for(let i=0;i<4500;i++)circle(seal,R()*350,R()*350,rand(.2,1.7),'#000');
    faces.seal=seal.canvas
  }
  function makeEnvelope(){
    const ratio=layout.tw*D>1000?1.3:1;
    const back=surface(1000,680,ratio),g=surface(1000,680,ratio);
    back.fillStyle=gradient(back,0,0,0,680,['#6a5240','#a48767','#6e5240']);
    back.fillRect(0,0,1000,680);fibre(back);
    faces.back=back.canvas;
    g.fillStyle=gradient(g,20,0,960,690,['#b79975','#deca9f','#c7aa83']);g.fillRect(0,0,1000,680);
    g.fillStyle=gradient(g,0,80,50,676,['#b39570','#d5b88a','#c3a177']);
    g.beginPath();g.moveTo(0,680);g.lineTo(500,158);g.lineTo(1000,680);g.fill();
    path(g,'M0 680L500 158 1000 680','#69492175',3);
    g.save();g.shadowColor='#4a281889';g.shadowBlur=16;g.shadowOffsetY=7;
    const flap=new Path2D('M0 0H1000V67L563 316Q500 353 437 316L0 67Z');
    g.fillStyle=gradient(g,0,0,16,343,['#d9c297','#cfb88d','#ddc69c']);g.fill(flap);g.restore();
    path(g,'M0 59L437 308Q500 345 563 308L1000 59','#f5e7c277',2);
    for(const y of [272,404]){
      g.save();g.shadowColor='#331c11ba';g.shadowOffsetY=6;g.shadowBlur=10;
      circle(g,500,y,50,'#694637','#612313',2);g.restore();
      circle(g,500,y,45,null,'#c49869',2);circle(g,500,y,14,'#c1975c','#463124',4);
      circle(g,500,y,7,'#532910','#fff0a0',2)
    }
    path(g,'M450 272C428 327 579 362 548 421A52 52 0 0 1 451 388L549 287C568 210 453 194 450 272L548 403Q553 484 615 527','#5c2a17',7);
    path(g,'M450 270C428 325 579 360 548 419A52 52 0 0 1 451 386L549 285C568 208 453 192 450 270L548 401Q553 482 615 525','#f8e9bd',3);
    fibre(g,1.24);vignette(g,'59',645);
    faces.envelope=g.canvas;
    const f=surface(1000,680,ratio);
    printFace(f,back.canvas);f.fillStyle=gradient(f,0,0,850,720,['#e3d7be','#cfb995','#c59f75']);
    f.fillRect(0,0,1000,680);fibre(f,.73);vignette(f,'4a',618);
    // Plain, open kraft sleeve, with the two seams catching the window light.
    path(f,'M0 14L430 362Q500 419 570 362L1000 14','#85512b61',3);
    path(f,'M0 10L430 358Q500 415 570 358L1000 10','#fff5cf8c',2);
    const fold='M0 680L392 347Q500 257 608 347L1000 680Z';
    f.save();f.shadowColor='#522a1336';f.shadowBlur=11;f.shadowOffsetY=-4;
    path(f,fold,gradient(f,0,302,0,680,['#edddbf77','#a47e5247']),1,true);f.restore();
    path(f,fold,'#8b582c82',2);
    path(f,'M3 679L392 351Q500 261 608 351L997 679','#fff4cfa6',2);
    f.save();f.globalCompositeOperation='destination-out';
    path(f,'M0 0H1000V20Q982 57 916 74L581 164Q500 187 419 164L84 74Q18 57 0 20Z','black',2,true);f.restore();
    path(f,'M0 20Q18 57 84 74L419 164Q500 187 581 164L916 74Q982 57 1000 20','#eddeb9',4);
    // The four-point mark on the ticket returns in gold on the envelope.
    f.save();f.translate(500,317);
    const foil=gradient(f,-42,-51,35,48,['#866435','#fff2c1','#c79549','#fff0b8','#96602d']);
    circle(f,0,0,51,'#263b43',foil,4);
    circle(f,0,0,43,null,foil,1.6);
    path(f,'M0 -35Q3 -4 26 0Q3 4 0 35Q-3 4 -26 0Q-3 -4 0 -35',foil,1,true);
    f.restore();
    faces.front=f.canvas
  }
  function paperSheet(){
    const ratio=layout.pw*D>1000?1.4:1;
    const g=surface(1000,1390,ratio);
    g.fillStyle=gradient(g,23,0,980,1300,['#fff7e7','#fff9ef','#fbf2dd']);g.fillRect(0,0,1000,1390);
    fibre(g,.63);vignette(g,'1f',858);
    for(const y of [345,1042]){
      g.fillStyle=gradient(g,0,y-48,0,y+6,['#74421500','#914e0f03','#77400912','#fcf1d8']);
      g.fillRect(0,y-48,1000,54);g.fillStyle='#ffecc475';g.fillRect(0,y,1000,1)
    }
    faces.blank=g.canvas;
    const ruled=surface(1000,1390,ratio);
    printFace(ruled,g.canvas);
    ruled.save();ruled.globalAlpha=.135;
    if($('painting').naturalWidth)ruled.drawImage($('painting'),0,0,1000,1390);
    ruled.restore();
    ruled.strokeStyle='#ac734547';ruled.lineWidth=1.8;ruled.strokeRect(45,48,910,1294);
    corners(ruled,42,45,916,1300,1.35,'#6355479c');
    for(const y of [536,751,966])path(ruled,'M97 '+y+'H897','#85654640',2);
    faces.ruled=ruled.canvas;
    // A separate unruled sheet for the moonlit envelope. Keep the warm
    // reverse of the writing paper for the earlier unfolding shot.
    const note=surface(1000,1390,ratio);
    note.fillStyle=gradient(note,0,0,820,1390,['#e2edf1','#f5f9f8','#f1f6f6','#deebf0']);
    note.fillRect(0,0,1000,1390);fibre(note,.48);
    for(const y of [345,1042]){
      note.fillStyle=gradient(note,0,y-46,0,y+6,['#36597000','#55798c07','#3b607522','#ffffff88']);
      note.fillRect(0,y-46,1000,52)
    }
    faces.note=note.canvas;
  }
  function size(){
    scaleCanvas($('post')).imageSmoothingQuality='high';
    const phone=W<=540&&W<H;
    const tw=Math.min(W*(phone?.885:.854),H*.75,715),ty=H*.461;
    const ticketWidth=Math.min(tw,W<H?H*.65:W*.35+H*.33);
    const ew=ticketWidth*.906,ey=ty+ticketWidth*.12;
    const pw=Math.min(W*.92,H*.573,694),py=H*.492;
    Object.assign(layout,{tw,ticketWidth,ty,ew,ey,pw,py});
    function hit(el,y,w,h){el.style.cssText='left:'+(W-w)*.5+'px;top:'+(y-h*.5)+'px;width:'+w+'px;height:'+h+'px'}
    hit(press,ty,ticketWidth*1.075,ticketWidth*.88);
    hit(mail,H*.49,tw*1.09,tw*1.18);
    alignGuide()
  }
  function alignGuide(){
    const {tw,ty}=layout;
    guide.style.top=(mode==='ticket'?Math.min(.866*H,ty+layout.ticketWidth*.645+H*.025):mode==='mail'?H*.523+tw*.381+H*.036:H*.5)+'px'
  }
  function hint(text){
    if(mode==='mail'&&grab&&text)return;
    guide.classList.toggle('soft',mode==='mail');guide.textContent=text;guide.classList.toggle('on',!!text);alignGuide()
  }
  function build(){
    makeTicket();paperSheet();makeEnvelope();Writing.build();
    ready=true;press.disabled=false
  }
  function place(x,y,width,a,anchorX,anchorY,draw){
    c.save();c.translate(x,y);c.rotate(a);c.scale(width/1000,width/1000);c.translate(-anchorX,-anchorY);draw();c.restore()
  }
  function shadow(w=18,dx=3,dy=12){
    const k=D*layout.tw/464;
    c.shadowColor=w?'#1e303e68':'transparent';c.shadowBlur=k*w;c.shadowOffsetX=k*dx;c.shadowOffsetY=k*dy
  }
  function lift(img){
    shadow();printFace(c,img);shadow(0)
  }
  function desk(t){
    c.clearRect(0,0,W,H);
    if(gentle||!['checking','ticket','letter','mail'].includes(mode))return;
    // Dust is lit only in the narrow beam crossing the top of the desk.
    c.save();
    for(let i=0;i<22;i++){
      const phase=T*.57+i*23.11;
      const x=W*((i*.38196)%1)*.54+9*Math.sin(phase*.6);
      const y=H*((i*.82843)%1)*.32+7*Math.cos(phase);
      dot(c,x,y,.53+.35*Math.sin(i*65),white,.25*(.5+.5*Math.sin(phase)))
    }
    c.restore()
  }
  function ticket(){
    const {ticketWidth:tw,ty,ew,ey}=layout;
    const t=mode==='ticket'?-1:T-phaseAt;
    const detach=progress(t,.26,.42),fly=progress(t,1.41,.75);
    if(t<2.22)place(W*.507,ey+fly*H,ew,.151+.19*fly,500,340,()=>lift(faces.envelope));
    if(t>1.63){
      unfold(t-1.63);return
    }
    const p=t<0?tear:mix(tornAt,1,progress(t,0,.26));
    const settle=progress(t,.25,.36),punch=progress(t,.62,.22);
    const anchor=500-101*settle;
    const squeeze=1+.027*Math.sin(PI*settle)-.023*Math.sin(PI*punch);
    place(.5*W,ty,tw*squeeze,-.079+.048*settle,anchor,345,()=>{
      lift(faces.main);
      if(!settle&&p<.012)printFace(c,faces.stub);
      else if(detach<1){
        // Bend the free edge in narrow strips while the last intact tooth
        // stays on the main ticket. After separation the stub tumbles away.
        c.save();const joint=690*p;
        c.translate(pivot+detach*650,joint+detach*680);c.rotate(p*.246+detach*.94);
        c.translate(-pivot,-joint);
        for(let y=0;y<joint;y+=15){
          const b=clamp((joint-y)/690),curl=1-.19*b*b;
          const slice=Math.min(15,joint-y);
          printFace(c,faces.stub,pivot-5,y,209,slice,pivot-5+17*b*b,y,209*curl,slice+.78)
        }
        c.restore();
        if(p<1){
          c.save();c.beginPath();c.rect(pivot-5,joint,214,690-joint);c.clip();
          printFace(c,faces.stub);c.restore()
        }
      }
      if(t<0&&p===0){
        const a=gentle?.46:(T*.54)%1;
        c.save();c.globalAlpha=.95*Math.sin(a*PI);
        const y=80+a*532;
        circle(c,pivot,y,27,'#fffbefb3','#f8f4e9',3);
        path(c,'M783 '+(y-6)+'l13 14 13 -14',slate,6);c.restore()
      }
      if(punch>0){
        c.save();c.globalAlpha=clamp(punch*1.8);c.translate(692,215);c.rotate(-.33);
        const d=208+(1-punch)*266;circle(c,0,0,d*.48,'#fff2d98c');
        c.drawImage(faces.seal,-d/2,-d/2,d,d);c.restore()
      }
    })
  }
  function unfold(t){
    const {pw,py,ticketWidth:tw,ty}=layout;
    const p=progress(t,0,.86),width=mix(tw*.796,pw,p),flip=progress(t,0,.64);
    const y=mix(ty,py,p),a=mix(-.031,-.018,p);
    place(W*.5,y,width,a,500,695,()=>{
      if(flip<.5){
        c.save();c.translate(0,695);c.scale(1000/796,(1000/796)*Math.max(.018,Math.cos(PI*flip)));c.translate(0,-345);
        lift(faces.main);c.save();c.translate(692,215);c.rotate(-.33);circle(c,0,0,100,'#fff2d98c');c.drawImage(faces.seal,-104,-104,208,208);c.restore();c.restore();return
      }
      c.translate(0,695);c.scale(1,-Math.cos(PI*flip)*mix(1.237,1,progress(t,.32,.47)));c.translate(0,-695);
      shadow(18);printFace(c,faces.ruled,0,345,1000,697,0,345,1000,697);shadow(0);
      for(const j of [0,1]){
        const unroll=progress(t,.65+j*.3,.83),angle=Math.PI*unroll;
        const extent=Math.cos(angle)*(j?-348:345);
        c.save();c.translate(0,j?1042:345);
        if(Math.abs(extent)>1){
          const high=Math.sin(angle);
          for(let i=0;i<28;i++){
            const f=i/28,v=1+.084*f*high;
            const slice=unroll<.5?faces.blank:faces.ruled;
            const sy=j?1042+f*348:345-(i+1)*345/28;
            printFace(c,slice,0,sy,1000,12.32,(1-v)*500,Math.min(extent*f,extent*(i+1)/28),1000*v,Math.abs(extent/28)+1.1);
          }
          c.fillStyle='rgba(103,53,12,'+(.18*high)+')';c.fillRect(0,0,1000,extent)
        }
        c.restore()
      }
    })
  }
  function letter(t){
    const {pw,py}=layout;
    const age=t-Writing.depart;
    let origin;
    // At the last stroke, dip the whole desk into cool twilight. The
    // distant ridge and the moon are already aligned underneath the page.
    const dusk=progress(age,0,2.05);
    const reveal=progress(age,.31,2.79);
    place(W*.5,py,pw,-.018,500,695,()=>{
      if(reveal<1)lift(faces.ruled);
      origin=Writing.draw(t)
    });
    if(age<0)return;
    paperScene(age);
    if(reveal<1){
      c.save();
      c.globalAlpha=dusk*.69;
      c.fillStyle=gradient(c,0,0,0,H,['#0e203b','#294664','#15334d']);
      c.fillRect(0,0,W,H);
      c.restore()
    }
    $('desk').style.opacity=1-reveal;
    Arrival.frame(age,origin)
  }
  function parcel(t){
    const {tw,pw,py}=layout;
    const span=tw*.94;
    const rise=progress(t,0,1.5);
    const k=mode==='extract'?mix(turn,1,progress(T-phaseAt,0,1.54)):extract;
    const drop=smooth((k-.24)/.76);
    const base=H*.523+(1-rise)*H*.132;
    const x=W*.5,y=base+k*tw*.21+drop*H*.76;
    const a=.057-.102*rise;
    const sleeve=img=>place(x,y,span,a,500,340,()=>lift(img));
    c.save();c.globalAlpha=progress(t,0,.69);
    sleeve(faces.back);
    const bend=smooth((k-.17)/.83);
    const breath=gentle?0:Math.sin((T-1.1)*2.16)*.016;
    const reveal=progress(t,.54,1.13)*(.133+breath);
    const head=base-span*(.34+reveal);
    const paperY=mix(head,py-.695*pw,1-(1-k)**2)-Math.sin(k*PI)*tw*.078;
    const cardW=mix(span*.90,pw,bend);
    c.save();c.beginPath();c.rect(0,0,W,y+span*.254);c.clip();
    place(x,paperY,cardW,a*(1-bend),500,0,()=>{
      shadow(7,0,1);printFace(c,faces.note);shadow(0);
    });
    c.restore();
    place(x,y,span,a,500,340,()=>{
      shadow(8,1,0);printFace(c,faces.front);shadow(0);
      // Catch the light on the gold star as the sleeve settles.
      if(t<1.92&&!gentle){
        const glint=Math.sin(PI*progress(t,.18,1.74))**2;
        c.globalCompositeOperation='lighter';
        haze(c,500,317,166,gold,.61*glint);
        star(c,500,317,54,white,.91*glint)
      }
    });
    c.restore()
  }
  function frame(t){
    if(!ready)return;
    desk(t);
    if(mode==='ticket'||mode==='checking')ticket();
    if(mode==='letter')letter(t);
    if(mode==='dissolve')letter(Writing.depart+Arrival.clock(t));
    if(mode==='return'||mode==='mail'||mode==='extract')parcel(mode==='extract'?3:t)
  }
  function startOver(){
    $('entry').hidden=false;
    grab=null;tear=extract=0;press.hidden=false;press.disabled=!ready;mail.hidden=true;mail.disabled=false;
    $('desk').hidden=false;$('desk').style.opacity=1;hint('沿虚线撕下副券')
  }
  function check(){
    if(mode!=='ticket')return;
    tornAt=tear;press.hidden=true;hint('');stage('checking');
    if(tear<.25)Music.rip();
    else sound('rip',1.02,1,2.06,.35);
    later(.67,()=>Music.touch(.34,.89));
    later(1.69,()=>sound('folio',3.5,1,1.68,1.13));
    later(2.43,()=>sound('folio',3,.83,1.78,.89));
    later(3.56,()=>{
      stage('letter');
      Writing.cue();
    })
  }
  function open(){
    if(mode!=='mail')return;
    turn=extract;mail.hidden=true;hint('');stage('extract');Music.enter(2);
    sound('folio',2.35,.93,1.78,1.21);
    later(.81,()=>sound('folio',1.72,.8,1.8,.97));
    later(1.71,()=>{stage('light');Finale.begin()})
  }
  function bind(el,isMail){
    function valid(){return isMail?mode==='mail'&&T-phaseAt>1.12:mode==='ticket'&&ready}
    el.onpointerdown=e=>{
      if(!valid()||grab||e.button!==0)return;
      unlock();if(!isMail)Music.wind();el.setPointerCapture(e.pointerId);hint('');
      grab={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch',step:0}
    };
    el.onpointermove=e=>{
      if(!grab||grab.id!==e.pointerId)return;
      const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
      if(isMail)extract=clamp((-dy+.08*Math.abs(dx))/(layout.tw*.73),0,.8);
      else{
        const across=grab.touch?Math.abs(dx):dx;
        tear=Math.max(tear,clamp(Math.max(Math.abs(dy)/.57,across/.33)/layout.ticketWidth));
        const tooth=Math.floor(tear*8);
        if(tooth>grab.step&&(!grab.ripAt||T-grab.ripAt>.065)){sound('rip',.58,rand(.91,1.13),.06+tooth*.072,.112);grab.step=tooth;grab.ripAt=T}
      }
    };
    const up=e=>{
      if(!grab||grab.id!==e.pointerId)return;
      // Mobile Safari can first grant audio playback on touch release.
      unlock();
      const tap=Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<(grab.touch?16:11);
      const enough=isMail?extract>(grab.touch?.11:.15):tear>(grab.touch?.22:.27);
      grab=null;
      if(tap||enough){if(isMail)open();else check()}
      else resetDrag()
    };
    el.onpointerup=up;
    el.onlostpointercapture=el.onpointercancel=()=>{if(grab)resetDrag()};
    el.onclick=e=>{if(!e.detail&&valid()){unlock();if(isMail)open();else check()}}
  }
  function resetDrag(){
    grab=null;tear=extract=0;
    if(mode==='ticket')hint('沿虚线撕下副券');
    if(mode==='mail')hint('轻轻上滑')
  }
  bind(press,false);bind(mail,true);
  return {size,build,frame,startOver,layout,faces,label,surface,hint,desk,place,lift,resetDrag,
    get dragging(){return grab!==null}}
})();
