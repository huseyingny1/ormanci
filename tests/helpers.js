import { step } from '../src/sim/step.js';
import { makeRng } from '../src/sim/rng.js';

export const STILL = { moveX: 0, moveZ: 0 };

// dt=0.05 adımlarla saniye kadar ilerletir.
export function run(state, seconds, input = STILL, rng = makeRng(3)) {
  const n = Math.round(seconds / 0.05);
  for (let i = 0; i < n; i++) step(state, input, 0.05, rng);
}
