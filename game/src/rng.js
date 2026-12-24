// Deterministic seeded random number generation.
// Every generated thing in the growing-continent world (district shapes,
// landmark placement, neighbour names, quest pairings, scenery scatter)
// comes from these helpers, so a given seed always builds the same world.
// That determinism is what lets the screenshot poses be reproducible and
// lets a node script count the catalog without opening a browser.

export function hashStringToSeed(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function makeRng(seed) {
  let state = (typeof seed === "string" ? hashStringToSeed(seed) : seed >>> 0) || 1;
  function nextFloat() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  function range(min, max) {
    return min + nextFloat() * (max - min);
  }
  function int(min, maxInclusive) {
    return Math.floor(range(min, maxInclusive + 1));
  }
  function pick(list) {
    return list[Math.floor(nextFloat() * list.length) % list.length];
  }
  function chance(probability) {
    return nextFloat() < probability;
  }
  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(nextFloat() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }
  function fork(label) {
    return makeRng((state ^ hashStringToSeed(String(label))) >>> 0);
  }
  return { nextFloat, range, int, pick, chance, shuffle, fork };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp(t, 0, 1) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.hypot(dx, dy);
}

export function angleLerp(a, b, t) {
  let diff = (b - a) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function formatCount(n) {
  return n.toLocaleString("en-US");
}
