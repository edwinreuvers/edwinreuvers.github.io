// Bediening en tekenen; de bewegingsformule staat in trajectories.js.
const inputs = ['cf', 'mle', 'fts'].map(id => document.getElementById(id));
const timeWindow = 1;       // Vaste tijdas, zodat frequentieveranderingen zichtbaar zijn.
const averageLength = 50;  // Illustratieve gemiddelde spier-peeslengte in mm.
const x = time => 90 + 720 * time / timeWindow;
const halfLengthRange = 6; // Vaste y-as: 44–56 mm (bereik 12 mm).
const y = length => 375 - 340 * (length - (averageLength - halfLengthRange)) / (2 * halfLengthRange);
const format = (value, digits = 0) => value.toLocaleString('nl-NL', {minimumFractionDigits: digits, maximumFractionDigits: digits});
function svgElement(tag, attributes, parent, content = '') {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  element.textContent = content;
  parent.appendChild(element);
  return element;
}
function redraw() {
  const [cf, mle, fts] = inputs.map(input => Number(input.value));
  const grid = document.getElementById('grid');
  grid.replaceChildren();
  for (let length = averageLength - halfLengthRange; length <= averageLength + halfLengthRange; length += 2) {
    svgElement('line', {x1: 90, x2: 810, y1: y(length), y2: y(length), stroke: '#e0e3dc'}, grid);
    svgElement('text', {x: 75, y: y(length) + 5, 'text-anchor': 'end', fill: '#000000', 'font-size': 16}, grid, format(length, length % 1 ? 1 : 0));
  }
  for (const time of [0, 0.25, 0.5, 0.75, 1]) {
    svgElement('text', {x: x(time), y: 402, 'text-anchor': 'middle', fill: '#000000', 'font-size': 16}, grid, format(time, time % 0.5 ? 2 : time % 1 ? 1 : 0));
  }
  document.getElementById('cf-value').textContent = `${format(cf, 1)} Hz`;
  document.getElementById('mle-value').textContent = `${format(mle)} mm`;
  document.getElementById('fts-value').textContent = `${format(fts * 100)}%`;
  inputs[0].setAttribute('aria-valuetext', `${format(cf, 1)} hertz`);
  inputs[1].setAttribute('aria-valuetext', `${format(mle)} millimeter`);
  inputs[2].setAttribute('aria-valuetext', `${format(fts * 100)} procent van de cyclus`);
  const period = 1 / cf;
  const points = [0, timeWindow];
  const phases = document.getElementById('phases');
  phases.replaceChildren();
  // Alle keerpunten meenemen voorkomt afronding van korte fasen.
  for (let start = 0; start < timeWindow - 1e-10; start += period) {
    const turning = start + fts * period;
    const end = start + period;
    points.push(start, Math.min(turning, timeWindow), Math.min(end, timeWindow));
    svgElement('rect', {x: x(start), y: 35, width: x(Math.min(turning, timeWindow)) - x(start), height: 340, fill: '#258549', opacity: 0.06}, phases);
    if (turning < timeWindow) svgElement('rect', {x: x(turning), y: 35, width: x(Math.min(end, timeWindow)) - x(turning), height: 340, fill: '#cf4146', opacity: 0.07}, phases);
  }
  // Eén pad met één beginpunt; alle keerpunten worden verbonden met lijnstukken.
  const path = [...new Set(points)].sort((a, b) => a - b).map((time, index) => {
    const command = index === 0 ? 'M' : 'L';
    return `${command}${x(time)},${y(cvLength(time, cf, fts, mle, averageLength))}`;
  }).join(' ');
  document.getElementById('length-curve').setAttribute('d', path);
  const labels = document.getElementById('phase-labels');
  labels.replaceChildren();
  for (const [start, end, color, text] of [
    [0, fts * period, '#258549', `${format(fts * 100)}%`],
    [fts * period, period, '#cf4146', `${format((1 - fts) * 100)}%`]
  ]) {
    if (start >= timeWindow) continue;
    const visibleEnd = Math.min(end, timeWindow);
    svgElement('path', {d: `M${x(start)} 414 v8 H${x(visibleEnd)} v-8`, fill: 'none', stroke: color, 'stroke-width': 2}, labels);
    if (end <= timeWindow && x(end) - x(start) > 46) svgElement('text', {x: x((start + end) / 2), y: 442, fill: color, 'text-anchor': 'middle', 'font-size': 15}, labels, text);
  }
}
inputs.forEach(input => input.addEventListener('input', redraw));
document.getElementById('reset').addEventListener('click', () => {
  inputs[0].value = 1; inputs[1].value = 8; inputs[2].value = 0.5;
  redraw();
});
redraw();


// Lijn het instellingenpaneel uit met de boven- en onderkant van het tekengebied.
const plot = document.getElementById('trajectory');
const controlsPanel = document.querySelector('.controls');
new ResizeObserver(() => {
  if (window.innerWidth <= 700) {
    controlsPanel.style.marginTop = '';
    controlsPanel.style.height = '';
    return;
  }
  const scale = plot.getBoundingClientRect().height / plot.viewBox.baseVal.height;
  controlsPanel.style.marginTop = `${35 * scale}px`;
  controlsPanel.style.height = `${340 * scale}px`;
}).observe(plot);
