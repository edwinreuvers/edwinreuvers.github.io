// Dezelfde schematische kracht en spier-peesgeometrie als arm-power.js.
window.addEventListener('load', () => {
  const slide = document.getElementById('workloop-arbeid');
  const svg = document.getElementById('workloop-work');
  if (!slide || !svg) return;
  const ns = 'http://www.w3.org/2000/svg', green = '#258549', red = '#cf4146';
  function el(tag, attrs, parent = svg, text = '') {
    const n = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k,v]) => n.setAttribute(k,v));
    n.textContent = text; parent.appendChild(n); return n;
  }
  const label = (x,y,text,parent=svg,size=20,color='#000') => el('text',{x,y,'text-anchor':'middle','font-size':size,fill:color},parent,text);
  const line = (x1,y1,x2,y2,parent,color='#999',width=1.5) => el('line',{x1,y1,x2,y2,stroke:color,'stroke-width':width,'stroke-linecap':'round'},parent);
  function geometry(t) {
    const angle=(15+50*(1-Math.cos(2*Math.PI*t/6)))*Math.PI/180;
    const x=170+45*Math.sin(angle)+10*Math.cos(angle);
    const y=270+45*Math.cos(angle)-10*Math.sin(angle);
    return {angle,x,y,length:Math.hypot(x-190,y-100)};
  }
  const data = Array.from({length:601}, (_,i) => {
    const t=i/100;
    return {t,...geometry(t),force:Math.sin(Math.PI*t/6)**2*(0.625+0.375*Math.tanh(4*(3-t)))};
  });
  const lo=Math.min(...data.map(d=>d.length)), hi=Math.max(...data.map(d=>d.length));
  const arm = el('g',{});
  // Schouderblad, bovenarm, elleboog en twee onderarmbotten.
  el('path',{d:'M145 58 Q107 86 135 130 L170 85 Z',fill:'#e8ebed',stroke:'#87939a','stroke-width':3},arm);
  line(170,85,170,270,arm,'#c2c9cd',22);
  const forearm = el('g',{},arm);
  line(164,277,164,423,forearm,'#c2c9cd',9);
  line(177,277,175,423,forearm,'#c2c9cd',9);
  el('path',{d:'M162 421 Q149 438 159 452 L166 466 Q174 477 182 465 L187 441 L177 421 Z',fill:'#e8ebed',stroke:'#87939a','stroke-width':2},forearm);
  el('circle',{cx:170,cy:85,r:15,fill:'#fff',stroke:'#87939a','stroke-width':3},arm);
  el('circle',{cx:170,cy:270,r:13,fill:'#fff',stroke:'#87939a','stroke-width':3},arm);
  const tendon = el('path',{fill:'none',stroke:'#bc9575','stroke-width':6},arm);
  const defs=el('defs',{});
  const gradient=el('linearGradient',{id:'work-biceps-gradient',x1:'0%',y1:'0%',x2:'100%',y2:'0%'},defs);
  for(const [offset,color] of [['0%','#9e3e4d'],['45%','#e69aa3'],['100%','#bd5261']]) {
    el('stop',{offset,'stop-color':color},gradient);
  }
  const belly=el('g',{},arm);
  const muscle = el('path',{fill:'url(#work-biceps-gradient)',stroke:'#963d4b','stroke-width':1.6},belly);
  const fibers=[-0.65,-0.3,0.1,0.5].map(()=>el('path',{
    fill:'none',stroke:'#f2bec3','stroke-width':1.2,opacity:0.7
  },belly));
  label(83,90,'Schouder',arm,18,'#000');
  label(111,274,'Elleboog',arm,18,'#000');
  const handLabel=label(170,500,'Hand',arm,18,'#000');

  const graphs=el('g',{transform:'translate(485 0)'});
  const plots=[];
  for (const [index,ox,oy,w,h,title] of [[0,0,0,330,215,'1. Verkorten → positieve arbeid'],[1,365,0,330,215,'2. Verlengen → negatieve arbeid'],[2,0,255,695,265,'3. Hele cyclus → netto arbeid']]) {
    const g=el('g',{transform:`translate(${ox} ${oy})`},graphs);
    label(w/2,22,title,g,19,index===2?'#000':index===1?red:green);
    const x=d=>55+(w-80)*(d.length-lo)/(hi-lo), y=d=>h-40-d.force*(h-90), base=h-40;
    line(55,45,55,base,g); line(55,base,w-20,base,g);
    label(40,base+5,'0',g,14);label(w/2,h-3,'Spierlengte',g,17);
    const force=label(18,(45+base)/2,'Spierkracht',g,17);force.setAttribute('transform',`rotate(-90 18 ${(45+base)/2})`);
    const fill=el('path',{fill:index===2?'#888':index===1?red:green,opacity:0.2},g);
    const pos=el('path',{fill:'none',stroke:green,'stroke-width':3,'stroke-linejoin':'round'},g);
    const neg=el('path',{fill:'none',stroke:red,'stroke-width':3,'stroke-linejoin':'round'},g);
    const dot=el('circle',{r:4,fill:'#233647'},g);
    plots.push({g,x,y,base,fill,pos,neg,dot});
  }
  const balance=el('g',{});
  label(230,58,'Netto arbeid per cyclus',balance,25);
  line(230,160,230,290,balance,'#233647',6);line(175,290,285,290,balance,'#233647',6);
  line(95,195,365,125,balance,'#233647',6);el('circle',{cx:230,cy:160,r:8,fill:'#233647'},balance);
  for(const [x,y,color,depth] of [[95,195,green,40],[365,125,red,14]]) {
    line(x,y,x-55,y+65,balance,color,2);line(x,y,x+55,y+65,balance,color,2);
    el('path',{d:`M${x-55} ${y+65} Q${x} ${y+65+depth} ${x+55} ${y+65} Z`,fill:color,opacity:0.25},balance);
    el('path',{d:`M${x-55} ${y+65} Q${x} ${y+125} ${x+55} ${y+65}`,fill:'none',stroke:color,'stroke-width':3},balance);
  }
  label(95,330,'Positieve arbeid',balance,20,green); label(365,330,'Negatieve arbeid',balance,20,red);
  const formula=el('g',{'font-weight':700},balance);
  label(118,473,'Gemiddeld vermogen',formula,21);
  label(239,473,'=',formula,24);
  label(365,451,'Netto arbeid per cyclus',formula,20);
  line(258,466,472,466,formula,'#000',2);
  label(365,494,'Cyclusduur',formula,20);
  function path(points,p) {return points.map((d,i)=>`${i?'L':'M'}${p.x(d)} ${p.y(d)}`).join(' ');}
  function drawArm(t) {
    const g=geometry(t), scale=(g.length/hi);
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
  }
  function draw(stage,progress) {
    const showBalance=stage>=3 || (stage===2 && progress===1);
    arm.setAttribute('visibility',showBalance?'hidden':'visible');
    // Arm en actieve grafiek gebruiken dezelfde fase en dezelfde tijd.
    const time=stage===-2?0:stage===0?3*progress:stage===1?3+3*progress:6*progress;
    drawArm(time);
    balance.setAttribute('visibility',showBalance?'visible':'hidden');
    formula.setAttribute('visibility',stage>=3?'inherit':'hidden');
    plots.forEach((p,i)=>{
      p.g.setAttribute('visibility',stage>=i?'visible':'hidden');
      const end=i===stage ? progress : 1;
      const start=i===1?3:0, duration=i===2?6:3;
      const points=data.filter(d=>d.t>=start && d.t<=start+duration*end+1e-8);
      p.pos.setAttribute('d',i===1?'':path(points.filter(d=>d.t<=3),p));
      p.neg.setAttribute('d',i===0?'':path(points.filter(d=>d.t>=3),p));
      // Een fase: oppervlak tot F=0. Hele cyclus: uitsluitend het lusoppervlak.
      const area=i===2 ? (end===1?path(data,p)+' Z':'') : points.length?path(points,p)+` L${p.x(points.at(-1))} ${p.base} L${p.x(points[0])} ${p.base} Z`:'';
      p.fill.setAttribute('d',area);
      const last=points.at(-1);
      if(last){p.dot.setAttribute('cx',p.x(last));p.dot.setAttribute('cy',p.y(last));}
      p.dot.setAttribute('visibility',stage===i && end<1?'inherit':'hidden');
    });
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame=null,start=null,stage=0;
  function animate(now){if(start===null)start=now;const p=Math.min(1,(now-start)/(stage===-1||stage===2?5000:2500));draw(stage,p);frame=p<1?requestAnimationFrame(animate):null;}
  function update(){
    if(frame!==null)cancelAnimationFrame(frame);frame=null;start=null;
    if(Reveal.getCurrentSlide()!==slide)return;
    // -2: stilstaande arm; -1: armcyclus; 0–2: workloops (daarna automatisch weegschaal); 3: formule.
    stage=slide.querySelectorAll('.stage-marker.visible').length-2;
    if(stage===-2||stage>=3||reduced.matches||document.body.classList.contains('print-pdf'))draw(stage,1);
    else{draw(stage,0);frame=requestAnimationFrame(animate);}
  }
  Reveal.on('slidechanged',update);Reveal.on('fragmentshown',update);Reveal.on('fragmenthidden',update);
  reduced.addEventListener('change',update);update();
});
