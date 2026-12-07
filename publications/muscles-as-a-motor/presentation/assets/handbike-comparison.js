// Schematic two-link arm: inverse kinematics, not force/power simulation.
window.addEventListener('load', () => {
  const slide=document.getElementById('fietsen-en-vooruitblik');
  if(!slide)return;
  const ns='http://www.w3.org/2000/svg', S=[145,65], C=[315,170], R=48, U=145, F=140;
  const base=Math.atan2(C[1]-S[1],C[0]-S[0]), duration=6;
  function state(q,adjusted) {
    let theta=2*Math.PI*q;
    if(adjusted){let lo=0,hi=2*Math.PI;for(let i=0;i<45;i++){const m=(lo+hi)/2;if(m/(2*Math.PI)+.10*(1-Math.cos(m))<q)lo=m;else hi=m;}theta=(lo+hi)/2;}
    const H=[C[0]+R*Math.cos(base+theta),C[1]+R*Math.sin(base+theta)];
    const dx=H[0]-S[0],dy=H[1]-S[1],d=Math.hypot(dx,dy),a=(U*U-F*F+d*d)/(2*d),h=Math.sqrt(U*U-a*a);
    const E=[S[0]+a*dx/d-h*dy/d,S[1]+a*dy/d+h*dx/d];
    const A=[S[0]+.1*(E[0]-S[0]),S[1]+.1*(E[1]-S[1])];
    const B=[E[0]+.24*(H[0]-E[0]),E[1]+.24*(H[1]-E[1])];
    return {H,E,A,B,length:Math.hypot(B[0]-A[0],B[1]-A[1])};
  }
  const samples=Array.from({length:361},(_,i)=>state(i/360,false).length),low=Math.min(...samples),high=Math.max(...samples);
  const make=(p,tag,attrs,t='')=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.textContent=t;p.appendChild(n);return n;};
  const panels=[false,true].map((adjusted,index)=>{
    const svg=document.getElementById(index?'cycling-optimized':'cycling-reference'),color=index?'#ad4658':'#233647';
    const path=(attrs)=>make(svg,'path',attrs);
    const text=(x,y,t,size=17)=>make(svg,'text',{x,y,'text-anchor':'middle','font-size':size,fill:'#233647'},t);
    path({d:'M130 42 Q98 66 118 105 L150 66 Z',fill:'#e8ebed',stroke:'#87939a','stroke-width':3});
    make(svg,'circle',{cx:C[0],cy:C[1],r:R,fill:'none',stroke:'#c4cdd2','stroke-dasharray':'4 5'});
    const crank=path({fill:'none',stroke:color,'stroke-width':5});
    make(svg,'circle',{cx:C[0],cy:C[1],r:6,fill:color});
    const upper=path({fill:'none',stroke:'#c2c9cd','stroke-width':22,'stroke-linecap':'round'});
    const fore=path({fill:'none',stroke:'#c2c9cd','stroke-width':8,'stroke-linecap':'round'});
    const joints=[0,1].map(()=>make(svg,'circle',{r:12,fill:'#fff',stroke:'#87939a','stroke-width':3}));
    const hand=make(svg,'ellipse',{rx:12,ry:9,fill:'#e8ebed',stroke:'#87939a','stroke-width':2});
    const tendon=path({fill:'none',stroke:'#bc9575','stroke-width':5});
    const defs=make(svg,'defs',{}), gradient=make(defs,'linearGradient',{id:`handbike-muscle-${index}`});
    [['0%','#9e3e4d'],['45%','#e69aa3'],['100%','#bd5261']].forEach(([offset,c])=>make(gradient,'stop',{offset,'stop-color':c}));
    const belly=make(svg,'g',{}),muscle=make(belly,'path',{fill:`url(#handbike-muscle-${index})`,stroke:'#963d4b','stroke-width':1.6});
    const fibers=[-.65,-.3,.1,.5].map(()=>make(belly,'path',{fill:'none',stroke:'#f2bec3','stroke-width':1.2,opacity:.7}));
    const px=q=>75+410*q,py=l=>430-90*(l-low)/(high-low);
    path({d:'M75 330 V430 H485',fill:'none',stroke:'#b6c0c5','stroke-width':1.4});
    const label=text(25,382,'',16);
    label.setAttribute('transform','rotate(-90 25 382)');
    make(label,'tspan',{x:25,dy:18},'Spierlengte');
    // make(label,'tspan',{x:25,dy:18},'elleboogbuiger');
    text(280,470,'Tijd',16);
    const curve=mode=>Array.from({length:361},(_,i)=>`${i?'L':'M'}${px(i/360)} ${py(state(i/360,mode).length)}`).join(' ');
    if(adjusted)path({d:curve(false),fill:'none',stroke:'#aebbc4','stroke-width':2,'stroke-dasharray':'5 5'});
    path({d:curve(adjusted),fill:'none',stroke:color,'stroke-width':3});
    const cursor=path({fill:'none',stroke:'#9caeb7','stroke-width':1}),dot=make(svg,'circle',{r:5,fill:color});
    function draw(q){
      const {H,E,A,B,length}=state(q,adjusted);
      crank.setAttribute('d',`M${C} L${H}`);upper.setAttribute('d',`M${S} L${E}`);
      const nx=-(H[1]-E[1])/F*5,ny=(H[0]-E[0])/F*5;
      fore.setAttribute('d',`M${E[0]+nx} ${E[1]+ny} L${H[0]+nx} ${H[1]+ny} M${E[0]-nx} ${E[1]-ny} L${H[0]-nx} ${H[1]-ny}`);
      [S,E].forEach((p,i)=>{joints[i].setAttribute('cx',p[0]);joints[i].setAttribute('cy',p[1]);});hand.setAttribute('cx',H[0]);hand.setAttribute('cy',H[1]);
      tendon.setAttribute('d',`M${A} L${B}`);
      const L=.78*length,w=13*Math.sqrt(high/length);
      belly.setAttribute('transform',`translate(${A}) rotate(${Math.atan2(B[1]-A[1],B[0]-A[0])*180/Math.PI})`);
      muscle.setAttribute('d',`M0 0 C${L*.22} ${-w} ${L*.75} ${-w} ${L} 0 C${L*.75} ${w} ${L*.22} ${w} 0 0Z`);
      fibers.forEach((f,i)=>{const v=[-.65,-.3,.1,.5][i]*w;f.setAttribute('d',`M3 0 Q${L/2} ${v} ${L-3} 0`);});
      cursor.setAttribute('d',`M${px(q)} 330 V430`);dot.setAttribute('cx',px(q));dot.setAttribute('cy',py(length));
    }
    return {draw};
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=null,start=null;
  function animate(now){if(start===null)start=now;panels.forEach(p=>p.draw(((now-start)/1000/duration)%1));frame=requestAnimationFrame(animate);}
  function update(){const run=Reveal.getCurrentSlide()===slide && slide.querySelector('.cycling-columns').classList.contains('visible') && !document.hidden && !reduced.matches && !document.body.classList.contains('print-pdf');if(run && frame===null){start=null;frame=requestAnimationFrame(animate);}if(!run && frame!==null){cancelAnimationFrame(frame);frame=null;}if(reduced.matches)panels.forEach(p=>p.draw(.3));}
  panels.forEach(p=>p.draw(0));['slidechanged','fragmentshown','fragmenthidden'].forEach(e=>Reveal.on(e,update));document.addEventListener('visibilitychange',update);reduced.addEventListener('change',update);update();
});
