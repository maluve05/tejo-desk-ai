// Unit test for src/lib/orbPhysics.ts with no test framework (Node runs the TypeScript directly).
// Run: npm run test:orbs
import assert from "node:assert/strict";
import { makeOrbs, PARAMS, resolveCollisions, step } from "../src/lib/orbPhysics.ts";

const orb = (x, y, r = 20) => ({ x, y, vx: 0, vy: 0, r, bx: x, by: y, phase: 0, accent: false });
const amp = PARAMS.driftAmp;
let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("ok  " + name);
}

test("an orb next to the pointer moves away", () => {
  const o = orb(100, 100);
  const before = Math.hypot(o.x - 80, o.y - 100);
  for (let i = 0; i < 10; i++) step([o], { x: 80, y: 100 }, 16.7, 0);
  const after = Math.hypot(o.x - 80, o.y - 100);
  assert.ok(after > before + 5, `distance ${before} -> ${after}`);
  assert.ok(o.x > 100, "pushed in the +x direction");
});

test("with no pointer it settles at home", () => {
  const o = orb(100, 100);
  o.x = 180;
  o.y = 30;
  for (let i = 0; i < 600; i++) step([o], null, 16.7, 0);
  const home = { x: 100 + Math.sin(0) * amp, y: 100 + Math.cos(0) * amp };
  assert.ok(Math.hypot(o.x - home.x, o.y - home.y) < 1, `ended at ${o.x.toFixed(1)}, ${o.y.toFixed(1)}`);
});

test("two overlapping orbs separate", () => {
  const a = orb(100, 100, 30);
  const b = orb(110, 100, 30);
  resolveCollisions([a, b]);
  assert.ok(Math.hypot(b.x - a.x, b.y - a.y) >= a.r + b.r + PARAMS.gap - 1e-6);
});

test("same motion at 60 Hz and 120 Hz", () => {
  const a = orb(100, 100);
  const b = orb(100, 100);
  for (let i = 0; i < 60; i++) step([a], { x: 90, y: 100 }, 1000 / 60, 0);
  for (let i = 0; i < 120; i++) step([b], { x: 90, y: 100 }, 1000 / 120, 0);
  assert.ok(Math.abs(a.x - b.x) < 6, `60 Hz ${a.x.toFixed(1)} vs 120 Hz ${b.x.toFixed(1)}`);
});

test("a long pause does not fling orbs", () => {
  const o = orb(100, 100);
  step([o], { x: 99, y: 100 }, 5000, 0);
  assert.ok(Math.abs(o.x - 100) < PARAMS.maxSpeed * 4 + 1);
});

test("makeOrbs gives at most 9 orbs, one accent, all inside the area", () => {
  const orbs = makeOrbs(600, 480, 20);
  assert.ok(orbs.length <= 9);
  assert.equal(orbs.filter((o) => o.accent).length, 1);
  for (const o of orbs) assert.ok(o.x >= 0 && o.x <= 600 && o.y >= 0 && o.y <= 480);
});

console.log(`\n${passed} passed`);
