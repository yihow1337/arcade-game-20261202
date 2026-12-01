// Small plane geometry the simulation leans on: vectors as {x, y}, plus the two hit tests the
// anchor needs — a swept circle (the anchor head) and a moving segment (the live tether line).

export const vec = (x = 0, y = 0) => ({ x, y });

export const add = (a, b) => vec(a.x + b.x, a.y + b.y);
export const sub = (a, b) => vec(a.x - b.x, a.y - b.y);
export const scale = (a, k) => vec(a.x * k, a.y * k);
export const dot = (a, b) => a.x * b.x + a.y * b.y;
export const length = (a) => Math.hypot(a.x, a.y);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function normalize(a) {
  const len = Math.hypot(a.x, a.y);
  return len < 1e-6 ? vec(0, 0) : vec(a.x / len, a.y / len);
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (value, target, rate, dt) => {
  const step = rate * dt;
  return Math.abs(target - value) <= step ? target : value + Math.sign(target - value) * step;
};

/** The signed shortest turn from angle `a` to angle `b`, in radians. */
export function angleDelta(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** The point on segment ab nearest p. */
export function nearestOnSegment(a, b, p) {
  const ab = sub(b, a);
  const len2 = dot(ab, ab);
  if (len2 < 1e-6) return a;
  const t = clamp(dot(sub(p, a), ab) / len2, 0, 1);
  return add(a, scale(ab, t));
}

/** Does the segment ab pass within `radius` of `p`? */
export function segmentHitsCircle(a, b, p, radius) {
  return distance(nearestOnSegment(a, b, p), p) <= radius;
}

/** A circle of `radius` swept from `from` to `to` against a circle at `p`: the anchor's test. */
export function sweptHit(from, to, radius, p, pRadius) {
  return segmentHitsCircle(from, to, p, radius + pRadius);
}

/** Keeps a body inside the arena box, bouncing it off the walls; returns the wall it struck. */
export function confine(body, box, radius, bounce = 0.68) {
  let hit = null;
  if (body.pos.x < box.x + radius) {
    body.pos.x = box.x + radius;
    body.vel.x = Math.abs(body.vel.x) * bounce;
    hit = 'left';
  } else if (body.pos.x > box.x + box.w - radius) {
    body.pos.x = box.x + box.w - radius;
    body.vel.x = -Math.abs(body.vel.x) * bounce;
    hit = 'right';
  }
  if (body.pos.y < box.y + radius) {
    body.pos.y = box.y + radius;
    body.vel.y = Math.abs(body.vel.y) * bounce;
    hit = 'top';
  } else if (body.pos.y > box.y + box.h - radius) {
    body.pos.y = box.y + box.h - radius;
    body.vel.y = -Math.abs(body.vel.y) * bounce;
    hit = 'bottom';
  }
  return hit;
}
