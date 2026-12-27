import { MASS, at, between, closest, orbit, place, toDate, toJd } from './orbit.js';

const $ = id => document.getElementById(id), AU = 149597870.7, TAU = 2 * Math.PI, SOFT = '#b9b4b4', SUN = '#ffb14a';
const [{ bodies }, swarm, passes] = await Promise.all(['bodies', 'swarm', 'passes'].map(async f => (await fetch(`data/${f}.json`)).json())).catch(e => {
  $('lead').textContent = 'The orbits could not be loaded. Check your connection and reload the page.';
  throw e;
});
$('lead').textContent = 'Where the planets are on'; document.body.classList.remove('loading');
const FIRST = toJd(new Date('2000-01-01')), LAST = toJd(new Date('2065-12-31')), swarmOrbits = swarm.rows.map(r => orbit(r.slice(0, 6)));
// colour until the photo is there, size on the screen, radius in km, time round the Sun in days (NASA planetary fact sheet)
const PLANETS = { Mercury: ['#9c948f', 6, 2439.7, 87.969], Venus: ['#d9cfc0', 9, 6051.8, 224.701], Earth: ['#5b82c4', 12, 6371, 365.256], Mars: ['#c0733f', 8, 3389.5, 686.98], Jupiter: ['#b3a08c', 18, 69911, 4332.59], Saturn: ['#d3bf8c', 14, 58232, 10759.22], Uranus: ['#a6dbe0', 12, 25362, 30685.4], Neptune: ['#4a6ee0', 12, 24622, 60189] };
// the photos that the other pages use
const PHOTOS = Object.fromEntries(['Sun', ...Object.keys(PLANETS)].map(name => { const i = new Image(); i.onload = () => ask(); i.src = `../media/planets/${name.toLowerCase()}.webp`; return [name, i]; }));
const STORY = {
  Mercury: 'The smallest planet, with the shortest year.', Venus: 'Almost the size of Earth, and hotter than Mercury, because its thick air keeps the heat in.', Earth: 'The months around the edge stay still. Earth passes them once a year, so it points at the date.', Mars: 'Its year is almost twice as long as ours, so Earth overtakes it about every 26 months. That is when spacecraft set off.',
  Jupiter: 'It weighs more than all the other planets together.', Saturn: 'Its rings are mostly pieces of ice.', Uranus: 'It lies on its side, so each pole has about 42 years of sunlight and then 42 years of night.', Neptune: 'It was found in 1846 and has been round the Sun only once since then.',
  Apophis: 'On 13 April 2029 it passes closer to us than the satellites that carry television. Earth will bend its path as it goes by.', Bennu: 'NASA’s OSIRIS-REx brought back a piece of it in 2023.', Didymos: 'It has a small moon, Dimorphos. In 2022 NASA crashed a spacecraft into the moon and changed its orbit.', Ryugu: 'Japan’s Hayabusa2 brought back samples of it in 2020.', Itokawa: 'The first asteroid that anyone brought samples back from, with Japan’s Hayabusa in 2010.', Toutatis: 'It tumbles as it goes, instead of spinning like a top.',
  Halley: 'It was last here in 1986. It spends most of its time far out beyond Neptune, where it moves slowly.', Encke: 'It comes round every 3.3 years, one of the shortest trips of any comet.', 'Churyumov-Gerasimenko': 'Rosetta’s lander, Philae, touched down on it in 2014.', 'Tempel-Tuttle': 'Dust from its tail makes the Leonid shooting stars every November.', 'Swift-Tuttle': 'Dust from its tail makes the Perseid shooting stars every August.', 'Hale-Bopp': 'People could see it without a telescope for 18 months, in 1996 and 1997. It will be back in about 2,400 years.',
};
const cache = new Map(), body = name => bodies.find(b => b.name === name);
function path(b, jd) { const k = closest(b.elements, jd), id = b.name + k; if (!cache.has(id)) cache.set(id, orbit(b.elements[k].slice(1), MASS[b.name])); return cache.get(id); }
const where = (b, jd) => place(path(b, jd), jd);

/* ---- the state, and drawing it ---- */

let now = Math.min(LAST, Date.now() / 864e5 + 2440587.5), chosen = 'Earth', far = 1.75, shown = 1.75, playing = false, last = 0, waiting = false, size = {}, spots = [];
const canvas = $('sky'), pen = canvas.getContext('2d');
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
const screen = p => [size.x + p[0] / shown * size.r, size.y - p[1] / shown * size.r];
function photo(name, x, y, r, colour) {
  const i = PHOTOS[name];
  if (!i.naturalWidth) return disc(x, y, r, colour);
  if (name === 'Saturn') { const w = r * 4.4, h = w * i.naturalHeight / i.naturalWidth; pen.globalCompositeOperation = 'lighten'; pen.drawImage(i, x - w / 2, y - h / 2, w, h); pen.globalCompositeOperation = 'source-over'; return; } // the photo has the rings, on black
  pen.save(); pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.clip(); pen.drawImage(i, x - r, y - r, 2 * r, 2 * r); pen.restore();
}
const disc = (x, y, r, colour) => { pen.fillStyle = colour; pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill(); };
function ring(o, colour, width, dash = []) {
  pen.strokeStyle = colour; pen.lineWidth = width; pen.setLineDash(dash); pen.beginPath();
  for (let k = 0; k <= 240; k++) { const u = k / 120 - 1; pen.lineTo(...screen(at(o, Math.PI * u * (0.4 + 0.6 * u * u)))); } // more points near the Sun, where it bends most
  pen.stroke(); pen.setLineDash([]);
}

function draw(time) {
  waiting = false;
  if (!size.r) return;
  if (playing) {
    const days = Math.min(100, time - last) / 1000 * { 1.75: 25, 5.6: 150, 31: 1000 }[far];
    now += days; if (now >= LAST) { now = LAST; play(false); }
  }
  last = time;
  if (Math.abs(shown - far) > far * 0.002 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { shown *= (far / shown) ** 0.14; ask(); } else shown = far;
  const { w, h, r, x, y, band } = size;
  pen.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  pen.clearRect(0, 0, w, h);
  disc(x, y, r + band, '#1f1c1c'); disc(x, y, r, '#000');
  const glow = pen.createRadialGradient(x, y, 0, x, y, r * 0.55); // sunlight
  glow.addColorStop(0, '#ffb14a40'); glow.addColorStop(0.35, '#ffb14a14'); glow.addColorStop(1, '#ffb14a00'); disc(x, y, r, glow);
  // the ring of months: each starts where Earth is on its first day
  const earth = body('Earth'), year = toDate(now).getUTCFullYear(), angle = p => Math.atan2(p[1], p[0]);
  pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `500 ${Math.max(11, band * 0.5)}px Roboto, sans-serif`;
  for (let m = 0; m < 12; m++) {
    const a = angle(where(earth, toJd(Date.UTC(year, m, 1)))), mid = angle(where(earth, toJd(Date.UTC(year, m, 15))));
    pen.strokeStyle = '#000'; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(x + Math.cos(a) * r, y - Math.sin(a) * r); pen.lineTo(x + Math.cos(a) * (r + band), y - Math.sin(a) * (r + band)); pen.stroke();
    pen.save(); pen.translate(x + Math.cos(mid) * (r + band / 2), y - Math.sin(mid) * (r + band / 2)); pen.rotate(Math.sin(mid) > 0 ? Math.PI / 2 - mid : -Math.PI / 2 - mid); pen.fillStyle = m === toDate(now).getUTCMonth() ? SUN : SOFT;
    pen.fillText(new Date(Date.UTC(2001, m, 1)).toLocaleDateString('en', { month: r < 230 ? 'short' : 'long', timeZone: 'UTC' }), 0, 1); pen.restore();
  }
  pen.save(); pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.clip();
  const points = where(earth, now), hand = angle(points);
  pen.strokeStyle = SUN; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(...screen(points)); pen.lineTo(x + Math.cos(hand) * r, y - Math.sin(hand) * r); pen.stroke();
  if ($('swarm').checked) {
    pen.fillStyle = '#cfc6c08c'; pen.beginPath();
    const s = shown > 10 ? 0.6 : 1.1;
    for (const o of swarmOrbits) { const [px, py] = screen(place(o, now)); pen.moveTo(px + s, py); pen.arc(px, py, s, 0, TAU); }
    pen.fill();
  }
  for (const name in PLANETS) ring(path(body(name), now), '#ffffff38', 1.25);
  const focus = body(chosen);
  ring(path(focus, now), SUN, 2.5);
  photo('Sun', x, y, Math.max(8, r * Math.min(0.06, 0.1 / Math.sqrt(shown))), SUN);
  spots = [];
  const label = (text, px, py, bold) => { pen.font = `${bold ? 700 : 500} ${bold ? 17 : 15}px Roboto, sans-serif`; pen.textAlign = 'left'; pen.lineWidth = 4; pen.strokeStyle = '#000000b3'; pen.lineJoin = 'round'; pen.strokeText(text, px, py); pen.fillStyle = bold ? '#fff' : '#d8d2d2'; pen.fillText(text, px, py); };
  const order = [...bodies.filter(b => b.kind !== 'planet' && ($('swarm').checked || b.kind === 'comet' || b === focus)), ...bodies.filter(b => b.kind === 'planet'), focus];
  for (const b of new Set(order.reverse())) spots.push({ b, at: screen(where(b, now)) });
  for (const { b, at: [px, py] } of spots.toReversed()) {
    if (Math.hypot(px - x, py - y) > r) continue;
    const planet = PLANETS[b.name], small = shown > 10 && ['Mercury', 'Venus', 'Earth', 'Mars'].includes(b.name) ? 0.35 : shown > 3 && planet?.[1] < 12 ? 0.6 : 1;
    if (planet) { photo(b.name, px, py, planet[1] * small * Math.min(1, r / 260 * 0.4 + 0.6), planet[0]); if (b === focus || shown < 3 || (shown > 10 ? planet[2] > 2e4 : planet[2] > 6e3)) label(b.name, px + planet[1] * small * (b.name === 'Saturn' ? 2.2 : 1) + 6, py, b === focus); }
    else if (b.kind === 'comet') { // the tail points away from the Sun
      const d = Math.hypot(px - x, py - y) || 1, t = shown > 10 && b !== focus ? 12 : 26; { const tail = pen.createLinearGradient(px, py, px + (px - x) / d * t, py + (py - y) / d * t); tail.addColorStop(0, '#cfe6ff'); tail.addColorStop(1, '#cfe6ff00'); pen.strokeStyle = tail; } pen.lineWidth = 4; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(px, py); pen.lineTo(px + (px - x) / d * t, py + (py - y) / d * t); pen.stroke(); pen.lineCap = 'butt';
      disc(px, py, shown > 10 && b !== focus ? 2.5 : 4, '#e8f3ff'); if (b === focus || shown < 10) label(b.name, px + 9, py - 9, b === focus);
    } else { disc(px, py, b === focus ? 5 : shown > 10 ? 1.2 : 2.5, b === focus ? SUN : '#e9ddd0'); if (b === focus) label(b.name, px + 10, py, true); }
  }
  pen.restore();
  words();
  if (playing) ask();
}

/* ---- the words beside it ---- */

const day = (jd, o = { day: 'numeric', month: 'long', year: 'numeric' }) => toDate(jd).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const about2 = x => Number(x.toPrecision(2)), km = au => { const v = au * AU; return v > 2e6 ? `${Math.round(v / 1e6).toLocaleString('en')} million km` : `${Number(v.toPrecision(3)).toLocaleString('en')} km`; };
let wrote = '';
function words() {
  const b = body(chosen), key = `${Math.floor(now * 24)} ${chosen}`;
  if (key === wrote) return;
  wrote = key;
  $('date').textContent = day(now); $('pick').value = toDate(now).toISOString().slice(0, 10);
  canvas.setAttribute('aria-valuenow', toDate(now).getUTCFullYear()); canvas.setAttribute('aria-valuetext', day(now));
  const p = where(b, now), facts = [['From the Sun', km(Math.hypot(...p))]];
  if (chosen !== 'Earth') {
    // Earth pulls a close visitor in further than its orbit around the Sun shows, so for those moments JPL's own distance is used
    const pass = passes.find(p => p.name.includes(` ${chosen} `) && Math.abs(p.jd - now) < 0.02);
    facts.push(['From Earth', km(pass ? pass.km / AU : between(p, where(body('Earth'), now)))]);
  }
  if (b.kind === 'planet') { const [, , radius, year] = PLANETS[chosen]; facts.push(['One year lasts', year < 700 ? `${Math.round(year)} days` : `${(year / 365.25).toFixed(year < 15000 ? 1 : 0)} Earth years`], ['Width', `${Math.round(radius * 2).toLocaleString('en')} km`]); }
  if (b.kind === 'asteroid') facts.push(['Width', b.diameter ? `about ${b.diameter < 1 ? `${about2(b.diameter * 1000)} m` : `${about2(b.diameter)} km`}` : 'not measured'], ['Gap between its orbit and ours', km(b.gap)]);
  if (b.kind === 'comet') { const o = path(b, now), turn = TAU / o.speed, next = o.tp + Math.ceil((now - o.tp) / turn) * turn; facts.push(['Next closest to the Sun', next < LAST ? day(next) : `about the year ${chosen === 'Hale-Bopp' ? '4400' : toDate(next).getUTCFullYear()}`]); }
  $('facts').replaceChildren(...facts.flatMap(f => f.map((t, k) => Object.assign(document.createElement(k ? 'dd' : 'dt'), { textContent: t }))));
  $('story').textContent = STORY[chosen] ?? 'One of the named asteroids whose orbit comes close to ours.';
}

/* ---- turning it ---- */

const go = jd => { now = Math.min(LAST, Math.max(FIRST, jd)); ask(); };
function play(on) { playing = on; $('play').textContent = on ? 'Pause' : 'Play'; ask(); }
function reach(v) { far = v; for (const r of document.getElementsByName('far')) r.checked = Number(r.value) === v; ask(); }
function choose(name) {
  chosen = name; $('who').value = name;
  const d = Math.hypot(...where(body(name), now));
  if (d > far * 0.98) reach([1.75, 5.6, 31].find(v => d < v * 0.98) ?? 31);
  ask();
}
function visit(jd, name, v) { play(false); go(jd); if (v) reach(v); if (name) choose(name); canvas.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

let grip = null;
const angleAt = e => { const b = canvas.getBoundingClientRect(); return Math.atan2(size.y - (e.clientY - b.top), e.clientX - b.left - size.x); };
const near = e => { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = e.pointerType === 'touch' ? 26 : 16; for (const s of spots) { const k = Math.hypot(s.at[0] - x, s.at[1] - y) - (PLANETS[s.b.name]?.[1] ?? 0); if (k < d) { d = k; best = s.b; } } return Math.hypot(x - size.x, y - size.y) < size.r ? best : null; };
canvas.onpointerdown = e => {
  const hit = near(e);
  if (hit) choose(hit.name);
  play(false);
  // a planet turns time at its own pace; anything else turns it like Earth
  grip = { angle: angleAt(e), year: hit && PLANETS[hit.name] ? PLANETS[hit.name][3] : 365.256 };
  canvas.setPointerCapture(e.pointerId); canvas.classList.add('turn');
};
canvas.onpointermove = e => {
  if (!grip) return canvas.classList.toggle('on', !!near(e));
  const a = angleAt(e), turned = ((a - grip.angle + 3 * Math.PI) % TAU) - Math.PI;
  grip.angle = a; go(now + turned / TAU * grip.year);
};
canvas.onpointerup = canvas.onpointercancel = () => { grip = null; canvas.classList.remove('turn'); };
canvas.onkeydown = e => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key]; if (step) { e.preventDefault(); play(false); go(now + step); } };
$('play').onclick = () => { if (!playing && now >= LAST) now = FIRST; play(!playing); };
$('today').onclick = () => { play(false); go(Date.now() / 864e5 + 2440587.5); };
$('pick').onchange = () => { const t = Date.parse($('pick').value); if (!Number.isNaN(t)) { play(false); go(toJd(t) + 0.5); } };
$('swarm').onchange = ask;
for (const r of document.getElementsByName('far')) r.onchange = () => reach(Number(r.value));
for (const [kind, title] of [['planet', 'Planets'], ['comet', 'Comets'], ['asteroid', 'Asteroids with a name']]) {
  const g = Object.assign(document.createElement('optgroup'), { label: title }), list = bodies.filter(b => b.kind === kind);
  if (kind !== 'planet') list.sort((a, b) => a.name.localeCompare(b.name));
  g.append(...list.map(b => new Option(b.kind === 'comet' ? `Comet ${b.name}` : b.name, b.name))); $('who').append(g);
}
$('who').onchange = () => choose($('who').value);
function fit() {
  const b = canvas.getBoundingClientRect(), all = Math.min(b.width, b.height) / 2 - 2, band = Math.max(24, all * 0.085);
  if (all < 60) return; // the page has not been laid out yet
  canvas.width = b.width * devicePixelRatio; canvas.height = b.height * devicePixelRatio;
  size = { w: b.width, h: b.height, x: b.width / 2, y: b.height / 2, r: all - band, band }; ask();
}
new ResizeObserver(fit).observe(canvas); document.fonts.ready.then(ask);

/* ---- days worth a visit, and the quiz ---- */

const halley = path(body('Halley'), toJd(new Date('2061-07-01'))).tp;
const list = [
  { jd: toJd(new Date('2024-10-05T12:00Z')), text: 'The weekend we made the first Cosmira', name: 'Earth' },
  { jd: halley, text: 'Halley’s Comet is closest to the Sun', name: 'Halley' },
  ...passes.map(p => { const name = bodies.find(b => b.kind === 'asteroid' && p.name.includes(b.name))?.name; return { jd: p.jd, text: `${name ?? `Asteroid ${p.name.replace(/^.*\((.+)\)$/, '$1')}`} passes at ${(Math.round(p.km / 1000) * 1000).toLocaleString('en')} km`, name: name ?? 'Earth' }; }),
].sort((a, b) => a.jd - b.jd);
$('days').append(...list.map(d => { const b = document.createElement('button'); b.append(Object.assign(document.createElement('b'), { textContent: day(d.jd) }), d.text); b.onclick = () => visit(d.jd, d.name, 1.75); return b; }));

const QUIZ = [
  ['Which planet has the shortest year?', ['Venus', 'Mercury', 'Mars'], 1, 'Mercury goes round the Sun in 88 days. The closer a planet is to the Sun, the faster it moves and the shorter its trip.', () => { visit(now, 'Mercury', 1.75); play(true); }],
  ['On 13 April 2029 the asteroid Apophis flies past Earth. How close does it come?', ['Closer than television satellites', 'As close as the Moon', 'It hits us'], 0, 'It passes about 38,000 km from the centre of Earth. Television satellites are 42,000 km out, and the Moon ten times further. It will miss.', () => visit(passes.find(p => p.name.includes('Apophis')).jd, 'Apophis', 1.75)],
  ['When does Halley’s Comet come back to the Sun?', ['2035', '2048', '2061'], 2, `It is closest to the Sun on ${day(halley)}. The last time was in February 1986.`, () => visit(halley, 'Halley', 1.75)],
  ['While Neptune goes round the Sun once, how many times does Earth?', ['12', '84', '165'], 2, 'About 165 times. Jupiter needs 12 Earth years and Uranus 84.', () => { visit(now, 'Neptune', 31); play(true); }],
  ['What makes an asteroid “potentially hazardous”?', ['It will hit Earth', 'It is big, and its orbit comes near ours', 'Nobody knows where it is'], 1, 'Its orbit has to come within 7.5 million km of ours, and it has to be bright enough to be larger than about 140 m. NASA lists 2,557 of them in this app.', () => { $('swarm').checked = true; visit(now, 'Earth', 1.75); }],
  ['Where does a comet move fastest?', ['Close to the Sun', 'Far from the Sun', 'It never changes speed'], 0, 'It falls towards the Sun, swings around it, and slows down on the way out. Watch Encke do it in 3.3 years.', () => { visit(now, 'Encke', 5.6); play(true); }],
];
let question = 0, score = 0;
const make = (tag, props, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
function quiz() {
  if (question === QUIZ.length) return $('quiz').replaceChildren(make('p', { className: 'ask', textContent: `You got ${score} of ${QUIZ.length}.` }), make('button', { textContent: 'Start again', onclick: () => { question = score = 0; quiz(); } }));
  const [text, options, right, why, show] = QUIZ[question], buttons = options.map((o, k) => make('button', { textContent: o, onclick: () => {
    if (k === right) score++; else buttons[k].classList.add('wrong');
    buttons[right].classList.add('right'); for (const b of buttons) b.disabled = true;
    const next = make('button', { textContent: question === QUIZ.length - 1 ? 'See your score' : 'Next question', onclick: () => { question++; quiz(); } });
    $('quiz').append(make('p', { className: 'why', textContent: `${k === right ? 'Yes.' : 'No.'} ${why}` }), make('div', { className: 'next' }, make('button', { textContent: 'Show me', onclick: show }), next));
    next.focus({ preventScroll: true });
  } }));
  $('quiz').replaceChildren(make('p', { className: 'ask', textContent: `${question + 1}. ${text}` }), make('div', { className: 'answers' }, ...buttons));
}
quiz(); choose('Earth');
