// The experiments on "How it works", with the astronomy that Real orbits uses.
import { hazardous, kepler, speedAt, width } from './orbit.js';
import { SHAPES } from './shapes.js';

const $ = (id) => document.getElementById(id), TAU = 2 * Math.PI, R = 245, CX = 320, CY = 260;
const PICTURES = { Earth: 'earth', Mars: 'mars', Mercury: 'mercury' };
let name = 'Encke', playing = 0;

const point = (E, e) => [CX + R * Math.cos(E), CY - R * Math.sqrt(1 - e * e) * Math.sin(E)];
/** The part of the ellipse between two times (as angles M), seen from the Sun. */
function slice(from, to, e) {
  const [a, b] = [from, to].map((M) => { const E = kepler(M, e); return M > 3 && E < 0 ? E + TAU : E; }), end = to >= TAU - 1e-9 ? TAU : b;
  const dots = Array.from({ length: 41 }, (_, i) => point(a + (end - a) * i / 40, e).map((v) => v.toFixed(1)).join(' '));
  return `M${CX + R * e} ${CY}L${dots.join('L')}Z`;
}
function draw() {
  const [e, a] = SHAPES[name], M = $('when').value * Math.PI / 180, guesses = [], E = kepler(M, e, guesses), [x, y] = point(E, e), sun = CX + R * e, r = a * (1 - e * Math.cos(E)), b = R * Math.sqrt(1 - e * e);
  const part = Math.min(11, Math.floor(M / TAU * 12 + 1e-9));
  $('ellipse').innerHTML = Array.from({ length: 12 }, (_, i) => `<path class="slice" d="${slice(i * TAU / 12, (i + 1) * TAU / 12, e)}"/>`).join('')
    + `<path class="now" d="${slice(part * TAU / 12, (part + 1) * TAU / 12, e)}"/><ellipse class="path" cx="${CX}" cy="${CY}" rx="${R}" ry="${b}"/><line x1="${sun}" y1="${CY}" x2="${x}" y2="${y}"/>`
    + `<image href="../media/planets/sun.webp" x="${sun - 15}" y="${CY - 15}" width="30" height="30" clip-path="circle(47%)"/>` + (PICTURES[name] ? `<image href="../media/planets/${PICTURES[name]}.webp" x="${x - 14}" y="${y - 14}" width="28" height="28" clip-path="circle(48%)"/>` : `<circle cx="${x}" cy="${y}" r="7" fill="#fff"/>`);
  $('speed').textContent = `${speedAt(r, a).toFixed(1)} km a second`;
  $('from').textContent = `${Math.round(r * 149.5978707).toLocaleString('en-GB')} million km`;
  const degrees = (v) => `${(((v * 180 / Math.PI) % 360 + 360) % 360).toFixed(4)}°`;
  $('for').textContent = `${name}, with e = ${e} and M = ${(+$('when').value).toFixed(1)}°:`;
  $('guesses').innerHTML = guesses.map(([g, f], i) => { const off = Math.abs(f) * 180 / Math.PI; return `<tr><td>${i + 1}</td><td>${degrees(g)}</td><td>${off < 1e-6 ? 'less than 0.000001°' : `${off.toFixed(6)}°`}</td></tr>`; }).join('');
}
$('shape').append(...Object.keys(SHAPES).map((n) => {
  const label = document.createElement('label'), input = Object.assign(document.createElement('input'), { type: 'radio', name: 'shape', checked: n === name, onchange: () => { name = n; draw(); } });
  label.append(input, Object.assign(document.createElement('span'), { textContent: n })); return label;
}));
$('when').oninput = draw;
$('go').onclick = () => {
  if (playing) { cancelAnimationFrame(playing); playing = 0; $('go').textContent = 'Play'; return; }
  let last = performance.now(), at = +$('when').value; $('go').textContent = 'Stop';
  const step = (t) => { at = (at + (t - last) * 0.036) % 360; last = t; $('when').value = at; draw(); playing = requestAnimationFrame(step); }; // one year in ten seconds
  playing = requestAnimationFrame(step);
};
draw();

function rule() {
  const million = +$('gap').value, H = +$('bright').value, near = million / 149.5978707 <= 0.05, both = hazardous(million / 149.5978707, H), wide = width(H);
  $('gap-out').value = `${million.toFixed(1)} million km`; $('bright-out').value = H.toFixed(1);
  $('near').className = near ? 'yes' : ''; $('large').className = near ? (both ? 'yes' : '') : 'off';
  $('near').lastChild.textContent = near ? 'Yes' : 'No'; $('large').lastChild.textContent = `${H <= 22 ? 'Yes' : 'No'}, it is about ${wide >= 1000 ? `${(wide / 1000).toFixed(1)} km` : `${Math.round(wide / 10) * 10} m`} wide`;
  $('verdict').className = both ? 'yes' : ''; $('verdict').textContent = both ? 'Potentially hazardous' : 'Not on the list';
}
$('near').append(''); $('near').append(document.createElement('span')); $('large').append(document.createElement('span'));
$('gap').oninput = $('bright').oninput = rule; rule();
document.querySelector('.dots').append(...Array.from({ length: 185 }, (_, i) => Object.assign(document.createElement('i'), { className: i % 17 === 5 ? 'hazard' : '' })));
