// Schematische arm en tijdgrafieken. Lengte volgt de geometrie;
// kracht is illustratief, vermogen = -kracht × lengteveranderingssnelheid.
window.addEventListener('load', () => {
  for (const workloop of [false, true]) {
  const slide = document.getElementById(workloop ? 'spier-workloop' : 'spiervermogen');
  const svg = document.getElementById(workloop ? 'arm-workloop' : 'arm-power');
  if (!slide || !svg) continue;
  const prefix = workloop ? 'loop-' : '';
  const ns = 'http://www.w3.org/2000/svg';
  const green = '#258549', red = '#cf4146';
  function element(tag, attributes, parent = svg, text = '') {
    const node = document.createElementNS(ns, tag);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    node.textContent = text; parent.appendChild(node); return node;
  }
  function line(x1,y1,x2,y2,parent,color='#000',width=2) {
    return element('line',{x1,y1,x2,y2,stroke:color,'stroke-width':width,'stroke-linecap':'round'},parent);
  }
  function label(x,y,text,parent=svg,color='#000',size=21) {
    return element('text',{x,y,fill:color,'font-size':size,'text-anchor':'middle'},parent,text);
  }
  const arm = element('g',{});
  // Schouderblad, bovenarm, elleboog en twee onderarmbotten.
  element('path',{d:'M145 58 Q107 86 135 130 L170 85 Z',fill:'#e8ebed',stroke:'#87939a','stroke-width':3},arm);
  line(170,85,170,270,arm,'#c2c9cd',22);
  const forearm = element('g',{},arm);
  line(164,277,164,423,forearm,'#c2c9cd',9);
  line(177,277,175,423,forearm,'#c2c9cd',9);
  element('path',{d:'M162 421 Q149 438 159 452 L166 466 Q174 477 182 465 L187 441 L177 421 Z',fill:'#e8ebed',stroke:'#87939a','stroke-width':2},forearm);
  element('circle',{cx:170,cy:85,r:15,fill:'#fff',stroke:'#87939a','stroke-width':3},arm);
  element('circle',{cx:170,cy:270,r:13,fill:'#fff',stroke:'#87939a','stroke-width':3},arm);
  const tendon = element('path',{fill:'none',stroke:'#bc9575','stroke-width':6},arm);
  const defs=element('defs',{});
  const gradient=element('linearGradient',{id:prefix+'biceps-gradient',x1:'0%',y1:'0%',x2:'100%',y2:'0%'},defs);
  for(const [offset,color] of [['0%','#9e3e4d'],['45%','#e69aa3'],['100%','#bd5261']]) {
    element('stop',{offset,'stop-color':color},gradient);
  }
  const belly=element('g',{},arm);
  const muscle = element('path',{fill:`url(#${prefix}biceps-gradient)`,stroke:'#963d4b','stroke-width':1.6},belly);
  const fibers=[-0.65,-0.3,0.1,0.5].map(()=>element('path',{
    fill:'none',stroke:'#f2bec3','stroke-width':1.2,opacity:0.7
  },belly));
  label(83,90,'Schouder',arm,'#000',18);
  label(111,274,'Elleboog',arm,'#000',18);
  const handLabel=label(170,500,'Hand',arm,'#000',18);

  const balance = element('g',{visibility:'hidden'});
  label(220,42,'Netto geleverde arbeid',balance);
  const scaleDrawing = element('g',{transform:'translate(0 -65)'},balance);
  line(220,205,220,340,scaleDrawing,'#000',6); line(170,340,270,340,scaleDrawing,'#000',6);
  line(85,245,355,175,scaleDrawing,'#000',6);
  element('circle',{cx:220,cy:210,r:8,fill:'#000'},scaleDrawing);
  for (const [x,y,color] of [[85,245,green],[355,175,red]]) {
    line(x,y,x-52,y+67,scaleDrawing,color);line(x,y,x+52,y+67,scaleDrawing,color);
    const bowlPath=`M${x-52} ${y+67} Q${x} ${y+120} ${x+52} ${y+67} Z`;
    const clipId=`${prefix}balance-bowl-${x}`;
    const clip=element('clipPath',{id:clipId},defs);
    element('path',{d:bowlPath},clip);
    element('path',{d:bowlPath,fill:'#fff'},scaleDrawing);
    // De positieve schaal is bijna vol; de negatieve bevat een klein laagje.
    const fillTop=y+(color===green ? 69 : 85);
    element('rect',{x:x-52,y:fillTop,width:104,height:55,fill:color,
      opacity:0.85,'clip-path':`url(#${clipId})`},scaleDrawing);
    element('path',{d:bowlPath,fill:'none',stroke:color,'stroke-width':2},scaleDrawing);
  }
  label(85,375,'Positieve arbeid',scaleDrawing,green);label(355,375,'Negatieve arbeid',scaleDrawing,red);
  const formula = element('g',{visibility:'hidden'},balance);
  label(100,443,'Gemiddeld vermogen =',formula,'#000',18);
  label(345,421,'Positieve arbeid + Negatieve arbeid',formula,'#000',16);
  line(215,438,475,438,formula);
  label(345,463,'Duur van één cyclus',formula,'#000',18);

  const duration=6, count=601;
  function geometry(t) {
    const angle=(15+100*(1-Math.cos(2*Math.PI*t/duration))/2)*Math.PI/180;
    const x=170+45*Math.sin(angle)+10*Math.cos(angle);
    const y=270+45*Math.cos(angle)-10*Math.sin(angle);
    return {angle,x,y,length:Math.hypot(x-190,y-100)/1000};
  }
  const data=Array.from({length:count},(_,i)=>{
    const t=duration*i/(count-1), g=geometry(t);
    const force= Math.sin(Math.PI*t/duration)**2 * (0.625 + 0.375 * Math.tanh(4 * (duration/2 - t)));
    const velocity=(geometry(t+0.0001).length-geometry(t-0.0001).length)/0.0002;
    return {t,...g,force,power:-force*velocity};
  });
  const minLength=Math.min(...data.map(d=>d.length)), maxLength=Math.max(...data.map(d=>d.length));
  const maxPower=Math.max(...data.map(d=>Math.abs(d.power)));
  const plots=[];
  const x=t=>625+540*t/duration;
  for (let row=0;row<(workloop ? 0 : 3);row++) {
    const group=element('g',{}), top=30+row*155, bottom=top+115;
    const zero=row===2 ? top+80 : bottom;
    line(625,top,625,bottom,group,'#888',1.2);line(625,zero,1165,zero,group,'#888',1.2);
    const title=label(555,(top+bottom)/2,['Spierlengte','Spierkracht','Vermogen'][row],group);
    title.setAttribute('transform',`rotate(-90 555 ${(top+bottom)/2})`);
    if(row>0) label(609,zero+6,'0',group,'#000',17);
    const y=row===0 ? d=>bottom-12-(d.length-minLength)/(maxLength-minLength)*90 :
      row===1 ? d=>bottom-d.force*100 : d=>zero-d.power/maxPower*72;
    const positive=element('path',{fill:green,opacity:0.19},group);
    const negative=element('path',{fill:red,opacity:0.19},group);
    const path=element('path',{fill:'none',stroke:'#000','stroke-width':3,'stroke-linejoin':'round'},group);
    const below=element('path',{fill:'none',stroke:red,'stroke-width':3,'stroke-linejoin':'round'},group);
    const cursor=line(625,top,625,bottom,group,'#b0b0b0',1);
    const dot=element('circle',{r:4,fill:'#000'},group);
    plots.push({group,y,zero,path,below,positive,negative,cursor,dot});
  }
  const timeLabel = label(895,505,'Tijd');
  const energyLabels=element('g',{visibility:'hidden'});
  label(785,446,'Positieve arbeid',energyLabels,green,18);
  label(1025,402,'Negatieve arbeid',energyLabels,red,18);
  function pathFor(points,y) {return points.map((d,i)=>`${i?'L':'M'}${x(d.t).toFixed(2)} ${y(d).toFixed(2)}`).join(' ');}
  const loop = workloop ? element('g',{}) : null;
  const lx = d => 625 + 510 * (d.length-minLength)/(maxLength-minLength);
  const ly = d => 385 - 290*d.force;
  const loopPath = points => points.map((d,i)=>`${i?'L':'M'}${lx(d)} ${ly(d)}`).join(' ');
  let loopFill, shortening, lengthening, loopDot, loopArea, loopFormula;
  if (workloop) {
    line(600,55,600,385,loop,'#888',1.2);
    line(600,385,1160,385,loop,'#888',1.2);
    label(585,391,'0',loop,'#000',17);
    label(625,413,'Kort',loop,'#777',18); label(1135,413,'Lang',loop,'#777',18);
    label(880,450,'Spierlengte',loop);
    const title=label(550,220,'Spierkracht',loop);
    title.setAttribute('transform','rotate(-90 550 220)');
    loopFill=element('path',{d:loopPath(data)+' Z',fill:green,opacity:0.18},loop);
    shortening=element('path',{fill:'none',stroke:green,'stroke-width':4},loop);
    lengthening=element('path',{fill:'none',stroke:red,'stroke-width':4},loop);
    loopDot=element('circle',{r:6,fill:'#000'},loop);
    label(760,50,'← Verkorten',loop,green,20);
    label(1015,50,'Verlengen →',loop,red,20);
    loopArea=label(870,270,'Netto arbeid',loop,green,23);
    loopFormula=label(835,510,'Gemiddeld vermogen = netto arbeid / cyclusduur',svg,'#000',23);
  }
  function draw(t,stage) {
    const g=geometry(t), scale=(g.length/maxLength);
    forearm.setAttribute('transform',`rotate(${-g.angle*180/Math.PI} 170 270)`);
    const endX=190+(g.x-190)*0.78, endY=100+(g.y-100)*0.78;
    const length=Math.hypot(endX-190,endY-100), width=19/Math.sqrt(scale);
    // Spierbuik met smalle peesovergangen, afgeronde flanken en meebewegende vezels.
    const rotation=Math.atan2(-(endX-190),endY-100)*180/Math.PI;
    belly.setAttribute('transform',`translate(190 100) rotate(${rotation})`);
    muscle.setAttribute('d',`M0 0 C-3 ${length*.15} ${-width} ${length*.23} ${-width} ${length*.48}
      C${-width} ${length*.72} -3 ${length*.9} 0 ${length}
      C3 ${length*.9} ${width} ${length*.72} ${width} ${length*.48}
      C${width} ${length*.23} 3 ${length*.15} 0 0Z`);
    fibers.forEach((fiber,i)=>{
      const offset=[-0.65,-0.3,0.1,0.5][i]*width;
      fiber.setAttribute('d',`M0 ${length*.06} C${offset} ${length*.25} ${offset} ${length*.7} 0 ${length*.95}`);
    });
    tendon.setAttribute('d',`M167 73 L190 100 L191 79 M${endX} ${endY} L${g.x} ${g.y}`);
    handLabel.setAttribute('x',170+203*Math.sin(g.angle));
    handLabel.setAttribute('y',270+203*Math.cos(g.angle)+30);
    const visible=data.filter(d=>d.t<=t+0.00001);
    plots.forEach((p,row)=>{
      p.group.setAttribute('visibility',row<=stage?'visible':'hidden');
      p.path.setAttribute('d',pathFor(row===2?visible.filter(d=>d.t<=3):visible,p.y));
      if(row===2) {
        p.path.setAttribute('stroke',green);
        p.below.setAttribute('d',pathFor(visible.filter(d=>d.t>=3),p.y));
        for(const [node,points] of [[p.positive,visible.filter(d=>d.t<=3)],[p.negative,visible.filter(d=>d.t>=3)]]) {
          node.setAttribute('d',points.length?`${pathFor(points,p.y)} L${x(points.at(-1).t)} ${p.zero} L${x(points[0].t)} ${p.zero} Z`:'');
          node.setAttribute('visibility',stage>=3?'visible':'hidden');
        }
      }
      const last=visible.at(-1);
      p.dot.setAttribute('cx',x(last.t));p.dot.setAttribute('cy',p.y(last));
      p.cursor.setAttribute('x1',x(t));p.cursor.setAttribute('x2',x(t));
      p.cursor.setAttribute('visibility',stage>=3?'hidden':'inherit');
      p.dot.setAttribute('visibility',stage>=3?'hidden':'inherit');
    });
    if (workloop) {
      loop.setAttribute('visibility',stage>=0?'visible':'hidden');
      shortening.setAttribute('d',loopPath(visible.filter(d=>d.t<=3)));
      lengthening.setAttribute('d',loopPath(visible.filter(d=>d.t>=3)));
      loopFill.setAttribute('visibility',stage>=1?'inherit':'hidden');
      loopArea.setAttribute('visibility',stage>=1?'inherit':'hidden');
      loopFormula.setAttribute('visibility',stage>=2?'visible':'hidden');
      const last=visible.at(-1);
      loopDot.setAttribute('cx',lx(last)); loopDot.setAttribute('cy',ly(last));
      loopDot.setAttribute('visibility',stage===0?'inherit':'hidden');
      timeLabel.setAttribute('visibility','hidden');
      return;
    }
    timeLabel.setAttribute('visibility',stage>=0?'visible':'hidden');
    arm.setAttribute('visibility',stage<3?'visible':'hidden');
    balance.setAttribute('visibility',stage>=3?'visible':'hidden');
    formula.setAttribute('visibility',stage>=4?'visible':'hidden');
    energyLabels.setAttribute('visibility',stage>=3?'visible':'hidden');
  }
  let frame=null,start=null,stage=0;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function animate(now) {
    if(start===null)start=now;
    const t=Math.min(duration,(now-start)/1000);draw(t,stage);
    frame=t<duration?requestAnimationFrame(animate):null;
  }
  function update() {
    if(frame!==null)cancelAnimationFrame(frame);frame=null;start=null;
    stage=slide.querySelectorAll('.stage-marker.visible').length - 1;
    if(Reveal.getCurrentSlide()!==slide)return;
    if(stage<0)draw(0,-1);
    else if(stage>=(workloop ? 1 : 3)||reduced.matches)draw(duration,stage);
    else {draw(0,stage);frame=requestAnimationFrame(animate);}
  }
  Reveal.on('slidechanged',update);Reveal.on('fragmentshown',update);Reveal.on('fragmenthidden',update);
  reduced.addEventListener('change',update);update();
  }
});
