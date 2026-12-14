// Orb physics for the front-page hero. Pure functions, no DOM, so they can be tested in Node.
// Units: pixels and milliseconds. Constants are tuned per 60 Hz frame and scaled by the real
// frame time, so the motion is the same speed at 60 and 120 Hz (F21).

export interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Fixed home spot; the live home drifts around it on a small loop. */
  bx: number;
  by: number;
  phase: number;
  accent: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export const PARAMS = {
  spring: 0.02, // a = k·(home − pos)
  radius: 160, // pointer repulsion radius R
  force: 2.2, // repulsion strength F at d = 0
  damping: 0.9, // v *= 0.9 per frame
  maxSpeed: 18, // px per frame
  driftAmp: 10, // px
  driftSpeed: 0.00045, // radians per ms
  gap: 4, // px kept between orbs
};

const FRAME = 1000 / 60;

/** Layout as fractions of the orb area: [x, y, radius]. The last (smallest) is the oxblood accent. */
const LAYOUT: Array<[number, number, number]> = [
  [0.5, 0.48, 0.2],
  [0.26, 0.3, 0.13],
  [0.76, 0.26, 0.11],
  [0.78, 0.68, 0.15],
  [0.28, 0.72, 0.1],
  [0.55, 0.85, 0.075],
  [0.12, 0.5, 0.07],
  [0.9, 0.47, 0.06],
  [0.62, 0.15, 0.05],
];

/** Builds up to 9 orbs for an area of the given size, at their home spots. */
export function makeOrbs(width: number, height: number, count = LAYOUT.length): Orb[] {
  const scale = Math.min(width, height * 1.25);
  return LAYOUT.slice(0, Math.min(count, LAYOUT.length)).map(([fx, fy, fr], i, all) => {
    const x = fx * width;
    const y = fy * height;
    return { x, y, vx: 0, vy: 0, r: Math.max(8, fr * scale), bx: x, by: y, phase: i * 1.7, accent: i === all.length - 1 };
  });
}

/** Where an orb's home is at time t: its fixed spot plus a slow sine loop ("breathing"). */
export function homeAt(o: Orb, t: number): Point {
  const a = t * PARAMS.driftSpeed + o.phase;
  return { x: o.bx + Math.sin(a) * PARAMS.driftAmp, y: o.by + Math.cos(a * 0.8) * PARAMS.driftAmp };
}

/** Advances every orb by dt milliseconds. `pointer` is null when there is no cursor or finger. */
export function step(orbs: Orb[], pointer: Point | null, dt: number, t = 0): void {
  const f = Math.min(Math.max(dt, 0), 64) / FRAME; // clamp long pauses (tab switch)
  const damp = Math.pow(PARAMS.damping, f);
  for (const o of orbs) {
    const home = homeAt(o, t);
    let ax = PARAMS.spring * (home.x - o.x);
    let ay = PARAMS.spring * (home.y - o.y);
    if (pointer) {
      const dx = o.x - pointer.x;
      const dy = o.y - pointer.y;
      const d = Math.hypot(dx, dy);
      const reach = PARAMS.radius + o.r * 0.5;
      if (d < reach) {
        const falloff = (1 - d / reach) ** 2; // smooth, so nothing jumps
        const ux = d > 0.001 ? dx / d : 1;
        const uy = d > 0.001 ? dy / d : 0;
        ax += PARAMS.force * falloff * ux;
        ay += PARAMS.force * falloff * uy;
      }
    }
    o.vx = (o.vx + ax * f) * damp;
    o.vy = (o.vy + ay * f) * damp;
    const speed = Math.hypot(o.vx, o.vy);
    if (speed > PARAMS.maxSpeed) {
      o.vx *= PARAMS.maxSpeed / speed;
      o.vy *= PARAMS.maxSpeed / speed;
    }
    o.x += o.vx * f;
    o.y += o.vy * f;
  }
  resolveCollisions(orbs);
}

/** Pushes overlapping orbs apart along the line between their centres, and softens their closing speed. */
export function resolveCollisions(orbs: Orb[]): void {
  for (let i = 0; i < orbs.length; i++) {
    for (let j = i + 1; j < orbs.length; j++) {
      const a = orbs[i];
      const b = orbs[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.r + b.r + PARAMS.gap;
      if (d >= min) continue;
      const nx = d > 0.001 ? dx / d : 1;
      const ny = d > 0.001 ? dy / d : 0;
      const overlap = min - d;
      // Bigger orbs move less.
      const wa = b.r / (a.r + b.r);
      const wb = a.r / (a.r + b.r);
      a.x -= nx * overlap * wa;
      a.y -= ny * overlap * wa;
      b.x += nx * overlap * wb;
      b.y += ny * overlap * wb;
      const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (closing < 0) {
        const impulse = closing * 0.5;
        a.vx += nx * impulse * wa * 2;
        a.vy += ny * impulse * wa * 2;
        b.vx -= nx * impulse * wb * 2;
        b.vy -= ny * impulse * wb * 2;
      }
    }
  }
}
