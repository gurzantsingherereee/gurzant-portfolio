export const PAD = { x: 0, z: -26 };
export const LIMITS = { x: 22, near: 11, far: -43, low: 2, high: 12 };
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function freshFlight() {
  return { x: 0, z: 5, y: 2, vx: 0, vz: 0, vy: 0, height: 5, roll: 0, pitch: 0 };
}
export function distanceToPad(state) { return Math.hypot(state.x - PAD.x, state.z - PAD.z); }
export function canLand(state) { return distanceToPad(state) < 4.5; }
export function advance(state, input, dt) {
  dt = clamp(dt, 0, .05);
  const len = Math.max(1, Math.hypot(input.x, input.z));
  const blend = 1 - Math.exp(-5.3 * dt);
  state.vx += (input.x / len * 8.8 - state.vx) * blend;
  state.vz += (input.z / len * 8.8 - state.vz) * blend;
  state.height = clamp(state.height + input.height * dt * 4, LIMITS.low, LIMITS.high);
  state.x = clamp(state.x + state.vx * dt, -LIMITS.x, LIMITS.x);
  state.z = clamp(state.z + state.vz * dt, LIMITS.far, LIMITS.near);
  state.y += (state.height - state.y) * blend;
  if (Math.abs(state.x) === LIMITS.x) state.vx = 0;
  if ([LIMITS.far, LIMITS.near].includes(state.z)) state.vz = 0;
  state.roll += (-state.vx * .035 - state.roll) * blend;
  state.pitch += (state.vz * .035 - state.pitch) * blend;
  return state;
}
