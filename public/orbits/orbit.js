// Where things are. Distances in astronomical units, times in Julian days, angles in degrees.
const RAD = Math.PI / 180, DAY = 0.01720209895; // the Sun's pull, as Gauss wrote it down: radians a day at 1 au

/** Eccentric anomaly from mean anomaly: M = E - e sin E. Newton's method, kept inside an interval that holds the answer. Every guess is added to `guesses`. */
export function kepler(M, e, guesses) {
  M = ((M + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  let low = M < 0 ? -Math.PI : 0, high = M < 0 ? 0 : Math.PI, E = M + e * Math.sin(M) / (1 - e * Math.cos(M) || 1);
  if (!(E >= low && E <= high)) E = (low + high) / 2;
  for (let i = 0; i < 60; i++) {
    const f = E - e * Math.sin(E) - M;
    guesses?.push([E, f]);
    if (Math.abs(f) < 1e-13) break;
    if (f > 0) high = E; else low = E;
    const next = E - f / (1 - e * Math.cos(E));
    E = next >= low && next <= high ? next : (low + high) / 2;
  }
  return E;
}

/** Mass of each planet with its moons, as a share of the Sun's. It pulls back on the Sun, which makes Jupiter 0.05% faster. */
export const MASS = { Mercury: 1 / 6023600, Venus: 1 / 408523.71, Earth: 1 / 328900.56, Mars: 1 / 3098708, Jupiter: 1 / 1047.3486, Saturn: 1 / 3497.898, Uranus: 1 / 22902.98, Neptune: 1 / 19412.24 };

/** Turns [e, q, i, node, peri, tp] into something quick to evaluate for many dates. */
export function orbit([e, q, i, node, peri, tp], mass = 0) {
  const a = q / (1 - e), [cw, sw, cn, sn, ci, si] = [Math.cos(peri * RAD), Math.sin(peri * RAD), Math.cos(node * RAD), Math.sin(node * RAD), Math.cos(i * RAD), Math.sin(i * RAD)];
  const b = a * Math.sqrt(1 - e * e);
  return {
    e, a, tp, speed: DAY * Math.sqrt(1 + mass) / (a * Math.sqrt(a)),
    P: [cw * cn - sw * sn * ci, cw * sn + sw * cn * ci, sw * si].map(v => v * a), // towards the closest point to the Sun
    Q: [-sw * cn - cw * sn * ci, -sw * sn + cw * cn * ci, cw * si].map(v => v * b),
  };
}
/** Position [x, y, z] around the Sun for an eccentric anomaly; z is the height above the plane of Earth's orbit. */
export const at = (o, E) => { const c = Math.cos(E) - o.e, s = Math.sin(E); return [0, 1, 2].map(k => o.P[k] * c + o.Q[k] * s); };
export const place = (o, jd) => at(o, kepler(o.speed * (jd - o.tp), o.e));

/** Of a body's yearly elements ([epoch, ...elements], sorted) the set closest in time. */
export function closest(sets, jd) {
  let low = 0, high = sets.length - 1;
  while (high - low > 1) { const m = (low + high) >> 1; if (sets[m][0] <= jd) low = m; else high = m; }
  return Math.abs(sets[high][0] - jd) < Math.abs(jd - sets[low][0]) ? high : low;
}
export const between = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const toDate = jd => new Date((jd - 2440587.5) * 864e5);
export const toJd = date => date / 864e5 + 2440587.5;
/** How fast something on an orbit of size a (au) moves at a distance r from the Sun, in km/s. */
export const speedAt = (r, a) => DAY * Math.sqrt(2 / r - 1 / a) * 149597870.7 / 86400;
/** How wide an asteroid is, in metres, from its brightness H, if it reflects this share of the light. */
export const width = (H, reflects = 0.14) => 1329000 / Math.sqrt(reflects) * 10 ** (-H / 5);
/** NASA's rule for "potentially hazardous": an orbit that comes within 0.05 au of Earth's, and brightness 22 or brighter (about 140 m). */
export const hazardous = (gap, brightness) => gap <= 0.05 && brightness <= 22;
