// random.js — a tiny seeded RNG (mulberry32) plus helpers.
// One clear job: every random choice in the game flows through here,
// so a seed replays the same run, which the screenshot mode relies on.

export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// A random point on the arena edge, for spawning enemies out of sight.
export function edgePoint(rng, box) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: range(rng, box.left, box.right), y: box.top - 24 };
  if (side === 1) return { x: range(rng, box.left, box.right), y: box.bottom + 24 };
  if (side === 2) return { x: box.left - 24, y: range(rng, box.top, box.bottom) };
  return { x: box.right + 24, y: range(rng, box.top, box.bottom) };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
