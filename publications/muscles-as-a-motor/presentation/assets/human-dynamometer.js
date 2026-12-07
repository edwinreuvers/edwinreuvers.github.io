// Schematische, opgelegde kniebuiging/-strekking; geen experimentele tijdreeks.
window.addEventListener('load', () => {
  const slide=document.getElementById('mens-dynamometer');
  const shank=document.getElementById('human-shank');
  const tendon=document.getElementById('human-knee-tendon');
  const belly=document.getElementById('human-muscle-belly');
  if(!slide || !shank || !tendon || !belly)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let frameId=null,start=null;
  function draw(t) {
    const angle=10+65*(1-Math.cos(2*Math.PI*t/6))/2;
    const radians=angle*Math.PI/180;
    shank.setAttribute('transform',`rotate(${-angle} 330 240)`);
    // Aanhechting aan de voorzijde van het onderbeen.
    const x=330+42*Math.sin(radians)+8*Math.cos(radians);
    const y=240+42*Math.cos(radians)-8*Math.sin(radians);
    // Pees loopt over een cirkelvormige kniecontour, daarna tangentieel naar de aanhechting.
    const radius=12;
    // Verkorting volgt de afname van de omwikkelingslengte rond de knie (r × hoek).
    // Pees wordt als niet-rekbaar voorgesteld; twee dwarsrichtingen compenseren de lengte.
    const lengthScale=(117-radius*(radians-10*Math.PI/180))/117;
    const thicknessScale=1/Math.sqrt(lengthScale);
    belly.setAttribute('transform',`translate(202 237) scale(${lengthScale} ${thicknessScale}) translate(-202 -237)`);
    const tendonStart=202+107*lengthScale;
    const tangentAngle=Math.atan2(y-240,x-330)-Math.acos(radius/Math.hypot(x-330,y-240));
    const tx=330+radius*Math.cos(tangentAngle),ty=240+radius*Math.sin(tangentAngle);
    tendon.setAttribute('d',`M${tendonStart} 237 Q315 228 330 228 A${radius} ${radius} 0 0 1 ${tx} ${ty} L${x} ${y}`);
  }
  function frame(now) {
    if(start===null)start=now;
    draw((now-start)/1000);
    frameId=requestAnimationFrame(frame);
  }
  function update() {
    if(Reveal.getCurrentSlide()!==slide || reduced.matches) {
      if(frameId!==null)cancelAnimationFrame(frameId);
      frameId=null;start=null;draw(0);
    } else if(frameId===null)frameId=requestAnimationFrame(frame);
  }
  Reveal.on('slidechanged',update);reduced.addEventListener('change',update);update();
});
