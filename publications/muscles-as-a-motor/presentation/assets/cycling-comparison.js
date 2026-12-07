// One shared clock; physical time is slowed down equally for both simulations.
window.addEventListener('load', () => {
  const slide = document.getElementById('fietsen-en-vooruitblik');
  const data = window.CYCLING_DATA;
  if (!slide || !data) return;
  const ns = 'http://www.w3.org/2000/svg';
  const colors = ['#233647', '#ad4658'];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const print = () => document.body.classList.contains('print-pdf');
  const duration = data.conditions[0].time.at(-1);
  const allLengths = data.conditions.flatMap(c => c.vas);
  const low = Math.floor(Math.min(...allLengths)*100)/100;
  const high = Math.ceil(Math.max(...allLengths)*100)/100;
  const make = (parent, tag, attrs, text='') => {
    const e = document.createElementNS(ns, tag);
    for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
    e.textContent=text; parent.appendChild(e); return e;
  };
  const text = (parent,x,y,content,size=17,color='#233647',anchor='middle') => make(parent,'text',{x,y,fill:color,'font-size':size,'text-anchor':anchor},content);
  const line = (parent,x1,y1,x2,y2,color='#b6c0c5',width=1.4) => make(parent,'line',{x1,y1,x2,y2,stroke:color,'stroke-width':width,'stroke-linecap':'round'});
  const hermite = (a,b,va,vb,h,u) => (2*u**3-3*u**2+1)*a+(u**3-2*u**2+u)*h*va+(-2*u**3+3*u**2)*b+(u**3-u**2)*h*vb;
  function sample(c,t) {
    let i=0;
    while (i<c.time.length-2 && c.time[i+1]<t) i++;
    const h=c.time[i+1]-c.time[i], u=Math.max(0,Math.min(1,(t-c.time[i])/h));
    return {
      phi:c.phi[i].map((a,j)=>hermite(a,c.phi[i+1][j],c.phid[i][j],c.phid[i+1][j],h,u)),
      vas:hermite(c.vas[i],c.vas[i+1],c.vasVelocity[i],c.vasVelocity[i+1],h,u)
    };
  }
  const panels = data.conditions.map((c,index) => {
    const svg=document.getElementById(index?'cycling-optimized':'cycling-reference');
    const color=colors[index], cx=238, cy=252, scale=160;
    const screen=p=>[cx+p[0]*scale,cy-p[1]*scale];
    const bike=make(svg,'g',{});
    // One metric coordinate system for the model, bicycle and schematic upper body.
    // The leg geometry is simulated; the frame and upper-body dimensions are illustrative.
    const hipWorld=[-.055,.87], hip=screen(hipWorld);
    const rearWorld=[-.42,.065], frontWorld=[.64,.065];
    // Derive both ends of the seat tube from one axis through the bottom bracket.
    // A forward saddle position accommodates the fixed hip position in this model.
    const saddleWorld=[-.13,.81];
    const seatTubeFraction=.57/saddleWorld[1];
    const seatTubeWorld=saddleWorld.map(v=>v*seatTubeFraction);
    const headTopWorld=[.43,.61], headBottomWorld=[.49,.43];
    const rear=screen(rearWorld), front=screen(frontWorld), seatTube=screen(seatTubeWorld);
    const saddle=screen(saddleWorld), headTop=screen(headTopWorld), headBottom=screen(headBottomWorld);
    const handsWorld=[.65,.70], hands=screen(handsWorld);
    for(const p of [rear,front]) {
      make(bike,'circle',{cx:p[0],cy:p[1],r:.335*scale,fill:'none',stroke:'#cdd6dc','stroke-width':2.5});
      make(bike,'circle',{cx:p[0],cy:p[1],r:3,fill:'#c1cdd4'});
    }
    make(bike,'path',{d:`M${rear} L${seatTube} L${cx} ${cy} L${rear} M${seatTube} L${headTop} L${headBottom} L${cx} ${cy} M${headBottom} L${front}`,fill:'none',stroke:'#bccad2','stroke-width':4,'stroke-linejoin':'round'});
    line(bike,cx,cy,...seatTube,'#bccad2',4).setAttribute('data-bike-part','seat-tube');
    line(bike,...seatTube,...saddle,'#a4b5bf',3).setAttribute('data-bike-part','seatpost');
    // Saddle nose extends forward under the model hip; rail and post stay connected.
    const saddleRear=screen([-.23,.825]), saddleNose=screen([.015,.825]);
    line(bike,...saddle,...screen([-.10,.825]),'#95a9b5',2);
    make(bike,'path',{d:`M${saddleRear} Q${saddleRear[0]+10} ${saddleRear[1]+4} ${saddle[0]+7} ${saddleNose[1]} L${saddleNose}`,fill:'none',stroke:'#849aa7','stroke-width':5,'stroke-linecap':'round'});
    // The steerer extends the head tube, followed by a separate short stem and bar.
    const steererWorld=headTopWorld.map((v,j)=>v+.45*(v-headBottomWorld[j]));
    const steerer=screen(steererWorld), bar=screen([.52,.715]);
    line(bike,...headTop,...steerer,'#95a9b5',3);
    line(bike,...steerer,...bar,'#95a9b5',4);
    make(bike,'path',{d:`M${bar} L${hands} q10 2 9 12 q-1 8 -11 8`,fill:'none',stroke:'#95a9b5','stroke-width':3,'stroke-linecap':'round'});
    make(bike,'circle',{cx,cy,r:data.segmentLengths[0]*scale,fill:'none',stroke:'#c4cdd2','stroke-width':1.5,'stroke-dasharray':'4 5'});
    // The pelvis follows the model's fixed proximal orientation: 1.1 rad from +x.
    // Pelvis/torso lengths are schematic; keep the simulated hip and leg unchanged.
    const pelvisAngle=1.1, pelvisLength=.18, torsoLength=.46, torsoAngle=25*Math.PI/180;
    const waistWorld=[hipWorld[0]+pelvisLength*Math.cos(pelvisAngle),
      hipWorld[1]+pelvisLength*Math.sin(pelvisAngle)];
    const waist=screen(waistWorld);
    const shoulderWorld=[waistWorld[0]+torsoLength*Math.cos(torsoAngle),
      waistWorld[1]+torsoLength*Math.sin(torsoAngle)];
    const shoulder=screen(shoulderWorld);
    // Use the elbow solution behind the shoulder-to-hand line, rather than
    // the forward-pointing solution. Both arm segment lengths remain fixed.
    const armDx=handsWorld[0]-shoulderWorld[0], armDy=handsWorld[1]-shoulderWorld[1];
    const reach=Math.hypot(armDx,armDy), upperArm=.31, forearm=.28;
    const along=(upperArm**2-forearm**2+reach**2)/(2*reach);
    const across=Math.sqrt(upperArm**2-along**2);
    const elbow=screen([shoulderWorld[0]+along*armDx/reach+across*armDy/reach,
      shoulderWorld[1]+along*armDy/reach-across*armDx/reach]);
    const neck=screen([shoulderWorld[0]+.035,shoulderWorld[1]+.065]);
    const head=screen([shoulderWorld[0]+.055,shoulderWorld[1]+.15]);
    const pelvis=line(bike,...hip,...waist,'#9eb1bd',19);
    pelvis.setAttribute('data-segment','pelvis');
    pelvis.setAttribute('data-angle-rad',pelvisAngle);
    line(bike,...waist,...shoulder,'#c0cdd5',22).setAttribute('data-segment','torso');
    make(bike,'circle',{cx:waist[0],cy:waist[1],r:3.5,fill:'#e4ebef',stroke:'#9eb1bd','stroke-width':1.5});
    line(bike,...shoulder,...neck,'#c0cdd5',10);
    make(bike,'ellipse',{cx:head[0],cy:head[1],rx:.087*scale,ry:.105*scale,fill:'#d2dce2',transform:`rotate(-12 ${head[0]} ${head[1]})`});
    line(bike,...shoulder,...elbow,'#b6c7d1',9).setAttribute('data-segment','upper-arm');
    line(bike,...elbow,...hands,'#b6c7d1',8).setAttribute('data-segment','forearm');
    make(bike,'circle',{cx:elbow[0],cy:elbow[1],r:4,fill:'#b6c7d1'});
    make(bike,'circle',{cx:hands[0],cy:hands[1],r:3.5,fill:'#a3b8c5'});
    const crank=line(bike,cx,cy,cx,cy,color,5);
    const segments=Array.from({length:3},(_,j)=>line(bike,0,0,0,0,j===2?'#8b9da8':'#aab9c2',j===0?9:13));
    const muscle=make(bike,'path',{fill:color,opacity:.9});
    const tendon=make(bike,'path',{fill:'none',stroke:color,'stroke-width':2.5});
    const joints=Array.from({length:4},()=>make(bike,'circle',{r:4.5,fill:'#fff',stroke:color,'stroke-width':2}));
    const pedal=line(bike,0,0,0,0,color,5);
    make(bike,'circle',{cx,cy,r:5,fill:color});
    const px=t=>68+415*t/duration, py=l=>430-97*(l-low)/(high-low);
    const yLabel=make(svg,'g',{transform:'translate(29 380) rotate(-90)'});
    text(yLabel,0,-8,'Spierlengte van',16);
    text(yLabel,0,10,'kniestrekker',16);
    line(svg,68,330,68,430);line(svg,68,430,483,430);
    text(svg,68,450,'0',14,'#647781');text(svg,276,470,'Tijd',16,'#647781');
    const curve=condition=>Array.from({length:361},(_,i)=>{const t=duration*i/360;return `${i?'L':'M'}${px(t)} ${py(sample(condition,t).vas)}`;}).join(' ');
    if(index) {
      make(svg,'path',{d:curve(data.conditions[0]),fill:'none',stroke:'#aebbc4','stroke-width':2,'stroke-dasharray':'5 5'});
      line(svg,385,407,407,407,'#aebbc4',2).setAttribute('stroke-dasharray','5 5');
      text(svg,483,405,'Traditioneel',13,'#7b8b94','end');
      text(svg,483,420,'fietsen',13,'#7b8b94','end');
    }
    make(svg,'path',{d:curve(c),fill:'none',stroke:color,'stroke-width':3});
    const cursor=line(svg,68,330,68,430,'#9caeb7',1);
    const dot=make(svg,'circle',{r:5,fill:color,stroke:'#fff','stroke-width':1.5});
    function draw(t) {
      const state=sample(c,t), points=[[0,0]];
      state.phi.forEach((a,j)=>{const p=points.at(-1);points.push([p[0]+data.segmentLengths[j]*Math.cos(a),p[1]+data.segmentLengths[j]*Math.sin(a)]);});
      const p=points.map(screen);
      const position=(node,a,b)=>{for(const [k,v] of Object.entries({x1:a[0],y1:a[1],x2:b[0],y2:b[1]}))node.setAttribute(k,v);};
      position(crank,p[0],p[1]);segments.forEach((node,j)=>position(node,p[j+1],p[j+2]));
      joints.forEach((node,j)=>{node.setAttribute('cx',p[j+1][0]);node.setAttribute('cy',p[j+1][1]);});
      position(pedal,[p[1][0]-11,p[1][1]],[p[1][0]+11,p[1][1]]);
      // Anatomical VAS highlight is schematic, the graph shows exported model lengths.
      const knee=p[3], hipPoint=p[4], dx=knee[0]-hipPoint[0], dy=knee[1]-hipPoint[1], len=Math.hypot(dx,dy), nx=dy/len, ny=-dx/len;
      const a=[hipPoint[0]+.2*dx+8*nx,hipPoint[1]+.2*dy+8*ny], b=[hipPoint[0]+.85*dx+8*nx,hipPoint[1]+.85*dy+8*ny];
      const w=7*Math.sqrt(c.vas[0]/state.vas), mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      muscle.setAttribute('d',`M${a} Q${mid[0]+w*nx} ${mid[1]+w*ny} ${b} Q${mid[0]-w*nx} ${mid[1]-w*ny} ${a} Z`);
      tendon.setAttribute('d',`M${b} Q${knee[0]+9} ${knee[1]} ${knee[0]+.16*(p[2][0]-knee[0])} ${knee[1]+.16*(p[2][1]-knee[1])}`);
      cursor.setAttribute('x1',px(t));cursor.setAttribute('x2',px(t));
      dot.setAttribute('cx',px(t));dot.setAttribute('cy',py(state.vas));
    }
    return {draw};
  });
  let frame=null, start=null, active=false;
  function animate(now) {
    if(start===null) start=now;
    const t=((now-start)/(1000*data.displayCycleSeconds)%1)*duration;
    panels.forEach(p=>p.draw(t));frame=requestAnimationFrame(animate);
  }
  function update() {
    const future=slide.querySelector('.cycling-future').classList.contains('visible');
    const running=Reveal.getCurrentSlide()===slide && !future && !document.hidden && !reduced.matches && !print();
    if(running && !active) {start=null;frame=requestAnimationFrame(animate);}
    if(!running && frame!==null) {cancelAnimationFrame(frame);frame=null;}
    active=running;
    if(reduced.matches || print()) panels.forEach(p=>p.draw(duration*.3));
  }
  panels.forEach(p=>p.draw(0));
  Reveal.on('slidechanged',update);Reveal.on('fragmentshown',update);Reveal.on('fragmenthidden',update);
  document.addEventListener('visibilitychange',update);reduced.addEventListener('change',update);
  update();
});
