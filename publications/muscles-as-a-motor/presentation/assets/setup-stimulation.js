// Eén gedeelde klok voor opgelegde lengte, stimulatietrein en zichtbare pulsen.
// Tijd en flitsduur zijn vertraagd voor de uitleg.
window.addEventListener('load', () => {
  const get = id => document.getElementById(id);
  const slide=get('experiment'), motor=get('setup-motor'), stim=get('setup-stimulation');
  if(!slide || !motor || !stim) return;
  const lever=get('setup-lever'), tendon=get('setup-tendon'), muscle=get('setup-muscle'), nerve=get('setup-nerve');
  const signal=get('setup-stim-signal'), dot=get('setup-time-dot');
  const flash=get('setup-stim-flash'), pulse=get('setup-nerve-pulse');
  const measurement=get('setup-measurement');
  const area=get('setup-loop-area'), positive=get('setup-loop-positive'), negative=get('setup-loop-negative');
  const loopDot=get('setup-loop-dot');
  const lengthAt=t=>375-110*Math.sin(-14*Math.cos(2*Math.PI*t/6)*Math.PI/180);
  const minLength=lengthAt(3), maxLength=lengthAt(0);
  const loopData=Array.from({length:601},(_,i)=>{
    const t=i/100;
    return {t,x:875+300*(lengthAt(t)-minLength)/(maxLength-minLength),
      y:550-140*Math.sin(Math.PI*t/6)**2*(0.625+0.375*Math.tanh(4*(3-t)))};
  });
  const path=points=>points.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join(' ');
  function drawLoop(t) {
    const points=loopData.filter(p=>p.t<=t+1e-8);
    positive.setAttribute('d',path(points.filter(p=>p.t<=3)));
    negative.setAttribute('d',path(points.filter(p=>p.t>=3)));
    area.setAttribute('d',t>=6?path(loopData)+' Z':'');
    loopDot.setAttribute('cx',points.at(-1).x);loopDot.setAttribute('cy',points.at(-1).y);
    loopDot.setAttribute('visibility',t>=6?'hidden':'inherit');
  }
  const duration=6, pulseWidth=0.14, flashDuration=0.12, travelDuration=0.3;
  const onsets=Array.from({length:5},(_,i)=>0.1+0.4*i);
  const x=t=>248+160*t/duration;
  let d='M248 83';
  for(const t of onsets) d+=` H${x(t)} V57 H${x(t+pulseWidth)} V83`;
  signal.setAttribute('d',d+' H408');
  let frameId=null,start=null,wasStim=false,wasMeasurement=false;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function draw(t, stimulation, motion=true) {
    // Begin lang, verkort gedurende de eerste halve cyclus, verleng daarna.
    const angle=motion?-14*Math.cos(2*Math.PI*t/duration):0;
    const tipX=850-110*Math.sin(angle*Math.PI/180), tipY=180+110*Math.cos(angle*Math.PI/180);
    const displacement=tipX-850, scale=(375+displacement)/375;
    // Beide dwarsrichtingen schalen met 1/sqrt(lengteschaal): L × dikte² blijft gelijk.
    const thicknessScale=1/Math.sqrt(scale);
    const nerveDisplacement=(516-310)*(scale-1);
    const nerveEndY=290+(234-290)*thicknessScale;
    nerve.setAttribute('d',`M478 143 C484 171 ${525+nerveDisplacement} 190 ${516+nerveDisplacement} ${nerveEndY}`);
    lever.setAttribute('transform',`rotate(${angle} 850 180)`);
    muscle.setAttribute('transform',`translate(310 290) scale(${scale} ${thicknessScale}) translate(-310 -290)`);
    tendon.setAttribute('d',`M${665+displacement} 290 L${tipX} ${tipY}`);
    const high=onsets.some(on=>t>=on && t<on+pulseWidth);
    dot.setAttribute('cx',x(t));dot.setAttribute('cy',high?57:83);
    const flashing=stimulation && onsets.some(on=>t>=on && t<on+flashDuration);
    flash.setAttribute('visibility',flashing?'inherit':'hidden');
    const onset=onsets.find(on=>t>=on && t<on+travelDuration);
    if(stimulation && onset!==undefined) {
      const point=nerve.getPointAtLength((t-onset)/travelDuration*nerve.getTotalLength());
      pulse.setAttribute('cx',point.x);pulse.setAttribute('cy',point.y);
      pulse.setAttribute('visibility','inherit');
    } else pulse.setAttribute('visibility','hidden');
  }
  function frame(now) {
    if(start===null)start=now;
    const measuring=measurement.classList.contains('visible');
    const elapsed=(now-start)/1000;
    const t=measuring?Math.min(duration,elapsed):elapsed%duration;
    draw(t,stim.classList.contains('visible'));
    if(measuring)drawLoop(t);
    frameId=measuring && elapsed>=duration?null:requestAnimationFrame(frame);
  }
  function update() {
    const active=Reveal.getCurrentSlide()===slide && motor.classList.contains('visible');
    const stimulation=stim.classList.contains('visible');
    const measuring=measurement.classList.contains('visible');
    if(measuring!==wasMeasurement){start=null;drawLoop(0);}
    if(!active || reduced.matches) {
      if(frameId!==null)cancelAnimationFrame(frameId);
      frameId=null;start=null;draw(measuring?duration:0,false,active);
      if(measuring)drawLoop(duration);
    } else {
      // Bij het onthullen van stimulatie opnieuw vanaf het begin van de cyclus.
      if(stimulation!==wasStim)start=null;
      if(frameId===null && (!measuring || !wasMeasurement || start===null))frameId=requestAnimationFrame(frame);
    }
    wasStim=stimulation;wasMeasurement=measuring;
  }
  Reveal.on('slidechanged',update);Reveal.on('fragmentshown',update);Reveal.on('fragmenthidden',update);
  reduced.addEventListener('change',update);update();
});
