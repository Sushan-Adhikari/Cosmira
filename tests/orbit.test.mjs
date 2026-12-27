import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MASS, at, between, closest, hazardous, kepler, orbit, place, toDate, toJd } from '../public/orbits/orbit.js';

const read = f => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
const { bodies } = read('public/orbits/data/bodies.json'), swarm = read('public/orbits/data/swarm.json').rows, passes = read('public/orbits/data/passes.json'), truth = read('tests/horizons.json');
const where = (body, jd) => place(orbit(body.elements[closest(body.elements, jd)].slice(1), MASS[body.name]), jd);
const AU = 149597870.7;

test("Kepler's equation is solved for every shape of orbit", () => {
  for (const e of [0, 0.01, 0.5, 0.9, 0.967, 0.9951, 0.9999]) for (let M = -3.14; M < 3.14; M += 0.01) { const E = kepler(M, e); assert.ok(Math.abs(E - e * Math.sin(E) - M) < 1e-11, `${e} ${M}`); }
});
test('ten guesses are enough, whatever the time', () => {
  for (const e of [0, 0.0167, 0.2056, 0.848, 0.968]) for (let d = -180; d <= 180; d += 0.5) { const guesses = []; kepler(d * Math.PI / 180, e, guesses); assert.ok(guesses.length <= 10, `${e} ${d}: ${guesses.length}`); }
});
test('a circle takes a quarter of a year for a quarter turn', () => {
  const [x, y] = place(orbit([0, 1, 0, 0, 0, 0]), 365.2568983 / 4);
  assert.ok(Math.abs(x) < 1e-7 && Math.abs(y - 1) < 1e-7);
});
test('closest and farthest points are where the elements say', () => {
  const o = orbit([0.5, 2, 30, 40, 50, 0]);
  assert.ok(Math.abs(Math.hypot(...at(o, 0)) - 2) < 1e-12 && Math.abs(Math.hypot(...at(o, Math.PI)) - 6) < 1e-12);
});
test('dates go there and back', () => { assert.equal(toJd(new Date('2000-01-01T12:00:00Z')), 2451545); assert.equal(toDate(2462239.5).toISOString().slice(0, 10), '2029-04-13'); });
test('positions agree with JPL Horizons at dates halfway between the stored elements', () => {
  const errors = { planet: [], asteroid: [], comet: [] };
  for (const b of bodies) for (const [jd, ...p] of truth[b.name]) errors[b.kind].push([between(where(b, jd), p), b.name, toDate(jd).toISOString().slice(0, 10)]);
  for (const [kind, list] of Object.entries(errors)) {
    list.sort((a, b) => a[0] - b[0]);
    const [far, name, day] = list.at(-1), middle = list[list.length >> 1][0];
    console.log(`# ${kind}s, ${list.length} checks: usually ${Math.round(middle * AU).toLocaleString('en')} km off, at most ${Math.round(far * AU).toLocaleString('en')} km (${name}, ${day})`);
  }
  assert.ok(errors.planet.at(-1)[0] < 0.002); assert.ok(errors.asteroid.at(-1)[0] < 0.01); assert.ok(errors.comet.at(-1)[0] < 0.005);
});
test("the asteroids on NASA's list come within 0.05 au, and all but a few are brighter than 22", () => {
  const all = [...swarm.map(r => [r[7], r[6]]), ...bodies.filter(b => b.kind === 'asteroid').map(b => [b.gap, b.brightness])], meet = all.filter(a => hazardous(...a)).length;
  console.log(`# ${meet} of ${all.length} meet the rule`);
  assert.equal(all.length, 2557); assert.ok(all.every(([gap, H]) => gap <= 0.05 && H < 22.6)); assert.ok(meet / all.length > 0.985);
});
test('Apophis is closest to Earth on 13 April 2029', () => {
  const [earth, apophis] = ['Earth', 'Apophis'].map(n => bodies.find(b => b.name === n));
  let best = [9];
  for (let jd = 2462200.5; jd < 2462280.5; jd += 1 / 24) { const d = between(where(earth, jd), where(apophis, jd)); if (d < best[0]) best = [d, toDate(jd).toISOString().slice(0, 10)]; }
  console.log(`# ${Math.round(best[0] * AU)} km on ${best[1]}`);
  assert.equal(best[1], '2029-04-13');
  assert.equal(passes.find(p => p.name.includes('Apophis')).date.slice(0, 11), '2029-Apr-13');
});
const { SHAPES } = await import('../public/orbits/shapes.js');
const { speedAt, width } = await import('../public/orbits/orbit.js');
test('the orbits on "How it works" are the ones from JPL', () => {
  for (const [name, [e, a]] of Object.entries(SHAPES)) { const b = bodies.find(b => b.name === name), o = orbit(b.elements[closest(b.elements, toJd(new Date('2026-12-27')))].slice(1)); assert.ok(Math.abs(o.e - e) < 0.002 && Math.abs(o.a / a - 1) < 0.005, `${name} ${o.e} ${o.a}`); }
});
test('the speed fits the way that a body really covers in an hour', () => {
  for (const name of ['Mercury', 'Earth', 'Encke']) { const b = bodies.find(b => b.name === name), o = orbit(b.elements[26].slice(1)); for (const jd of [2461000, 2461033, 2461300]) { const [p, q] = [place(o, jd), place(o, jd + 1 / 24)], km = between(p, q) * AU / 3600, r = (Math.hypot(...p) + Math.hypot(...q)) / 2; assert.ok(Math.abs(km / speedAt(r, o.a) - 1) < 1e-3, `${name} ${km}`); } }
});
test('a brightness of 22 is about 140 m', () => assert.ok(Math.abs(width(22) - 141) < 1));
