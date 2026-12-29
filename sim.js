// Flight model, no rendering. Units: metres, seconds, radians. Y is up, nose is -Z.
// Run `node sim.js` for the self-check.
const G = 9.81;
const PADS = [
  { x: 0, z: 0, h: 0 },
  { x: 120, z: -160, h: 0 },
  { x: -150, z: -260, h: 30 }, // rooftop
  { x: 90, z: -420, h: 55 },   // rooftop
  { x: -60, z: 140, h: 0 },
];
const BUILDINGS = [
  { x: -150, z: -260, w: 30, h: 30 },
  { x: 90, z: -420, w: 26, h: 55 },
  { x: 40, z: -90, w: 20, h: 25 },
  { x: -70, z: -130, w: 24, h: 40 },
  { x: 180, z: -300, w: 30, h: 60 },
  { x: -20, z: -330, w: 18, h: 35 },
];

const floorAt = (x, z) =>
  BUILDINGS.reduce((h, b) =>
    Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.w / 2 ? Math.max(h, b.h) : h, 0);

const newState = () => ({
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
  yaw: 0, pitch: 0, roll: 0, collective: 0,
  landed: true, crashed: null, target: 1, time: 0,
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const approach = (v, goal, step) => v + clamp(goal - v, -step, step);

// input: lift, pitch, roll, yaw, each -1..1. pitch +1 = nose down, roll/yaw +1 = right.
function step(s, input, dt) {
  if (s.crashed) return s;
  s.collective = clamp(s.collective + input.lift * 0.45 * dt, 0, 1);
  if (s.target < PADS.length && (s.time || s.collective)) s.time += dt;

  if (s.landed) s.pitch = s.roll = 0;
  else {
    // ponytail: attitude self-levels when the stick is released; a rate-only "expert" mode if it feels too easy
    s.pitch = approach(s.pitch, -input.pitch * 0.4, 0.8 * dt);
    s.roll = approach(s.roll, -input.roll * 0.5, 1.0 * dt);
    s.yaw -= input.yaw * 1.3 * dt;
  }

  const alt = s.y - floorAt(s.x, s.z);
  const groundEffect = 1 + 0.12 * Math.max(0, 1 - alt / 8);
  const thrust = s.collective * 2 * G * groundEffect; // hover at about 50%

  const cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
  const cr = Math.cos(s.roll), sr = Math.sin(s.roll);
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
  const ax = thrust * (-sr * cy + cr * sp * sy);
  const ay = thrust * (cr * cp) - G;
  const az = thrust * (sr * sy + cr * sp * cy);

  if (s.landed) {
    if (ay <= 0) return s;
    s.landed = false;
  }

  s.vx += (ax - 0.15 * s.vx) * dt;
  s.vy += (ay - 0.6 * s.vy) * dt;
  s.vz += (az - 0.15 * s.vz) * dt;

  const prevY = s.y;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.z += s.vz * dt;

  const floor = floorAt(s.x, s.z);
  if (s.y > floor) return s;

  const speed = Math.hypot(s.vx, s.vz);
  if (prevY < floor - 0.5) s.crashed = 'Flew into a building';
  else if (s.vy < -4) s.crashed = 'Touched down too hard';
  else if (speed > 5) s.crashed = 'Touched down too fast sideways';
  else if (Math.abs(s.roll) > 0.2 || Math.abs(s.pitch) > 0.2) s.crashed = 'Rotor strike: land level';
  s.y = floor;
  s.vx = s.vy = s.vz = 0;
  s.landed = true;

  const pad = PADS[s.target];
  if (!s.crashed && pad && Math.hypot(s.x - pad.x, s.z - pad.z) < 9 && floor === pad.h) s.target++;
  return s;
}

if (typeof module !== 'undefined') {
  module.exports = { step, newState, floorAt, PADS, BUILDINGS };
  if (require.main === module) {
    const assert = require('node:assert');
    const run = (s, input, secs) => {
      for (let i = 0; i < secs * 60; i++) step(s, { lift: 0, pitch: 0, roll: 0, yaw: 0, ...input }, 1 / 60);
      return s;
    };
    const air = (o) => ({ ...newState(), landed: false, y: 100, collective: 0.5, ...o });

    assert(run(newState(), {}, 2).y === 0, 'stays down at zero collective');
    assert(run(newState(), { lift: 1 }, 3).y > 5, 'climbs with collective');
    assert(run(air(), { pitch: 1 }, 2).z < -3, 'nose down flies forward');
    assert(run(air(), { roll: 1 }, 2).x > 3, 'right stick flies right');
    const turned = run(air(), { yaw: 1 }, Math.PI / 2 / 1.3);
    assert(run(turned, { pitch: 1 }, 2).x > 3, 'after a right turn, forward is +x');
    assert(run(air({ collective: 0 }), {}, 8).crashed, 'free fall crashes');
    const gentle = run(air({ x: 120, z: -160, y: 2, vy: -1, collective: 0.43}), {}, 8);
    assert(!gentle.crashed && gentle.landed && gentle.target === 2, 'gentle landing scores the pad');
    assert(run(air({ x: 40, z: -70, y: 10, vz: -20 }), {}, 2).crashed, 'building side hit');
    console.log('sim ok');
  }
}
