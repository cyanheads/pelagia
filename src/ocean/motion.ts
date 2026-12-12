/** src/ocean/motion.ts — inertia, bell contractions and the history sampled by each strand. */

/** Shape components are height, width, frill amplitude and tentacle twist. */
export const species = [
  {
    name: 'Moonveil',
    light: [0.24, 0.89, 1],
    silk: [0.32, 0.31, 1],
    fire: [1, 0.42, 0.25],
    shape: [1, 1, 1, 0],
    hz: 110,
    pace: 1.55,
  },
  {
    name: 'Solstice',
    light: [1, 0.53, 0.14],
    silk: [1, 0.13, 0.09],
    fire: [1, 0.93, 0.46],
    shape: [0.66, 1.16, 1.65, 0.22],
    hz: 130.81,
    pace: 1.95,
  },
  {
    name: 'Orchid',
    light: [0.87, 0.44, 1],
    silk: [0.36, 0.12, 0.97],
    fire: [1, 0.71, 0.54],
    shape: [1.21, 0.78, 1.32, 1],
    hz: 98,
    pace: 1.2,
  },
  {
    name: 'Halcyon',
    light: [0.24, 1, 0.71],
    silk: [0.03, 0.45, 0.86],
    fire: [0.93, 1, 0.46],
    shape: [0.82, 1.04, 0.61, -0.68],
    hz: 146.83,
    pace: 1.75,
  },
] as const;

export type Species = (typeof species)[number];

const follow = (current: number, next: number, rate: number, dt: number) =>
  current + (next - current) * -Math.expm1(-rate * dt);

/** Pose coordinates use bell radii, with positive y pointing up. */
export class Motion {
  kind: Species = species[0];
  readonly light = new Float32Array(this.kind.light);
  readonly silk = new Float32Array(this.kind.silk);
  readonly fire = new Float32Array(this.kind.fire);
  readonly shape = new Float32Array(this.kind.shape);
  readonly trail = new Float32Array(48 * 4);
  readonly wake = new Float32Array(32 * 3);
  wave: [number, number, number, number] = [0, 0, 10, 0];
  view: [number, number] = [0, 0];
  time = 0;
  phase = 0;
  charge = 0;
  holding = false;
  #target = { x: 0.5, y: 0.5 };
  #lastMove = -10;
  #recorded = -10;
  #pace: number = this.kind.pace;
  #vx = 0;
  #vy = 0;

  constructor(width: number, height: number) {
    this.resize(width, height);
    this.wake.fill(-10);
  }

  resize(width: number, height: number) {
    const radius = Math.min(width * 0.344, height * 0.248);
    this.view = [width / radius, height / radius];
    // Reduced motion can leave the first frame on screen indefinitely.
    if (this.time === 0) {
      const initial = [this.#restX, this.#restY, this.#restTilt, 0.5];
      for (let i = 0; i < this.trail.length; i += 4) this.trail.set(initial, i);
    }
  }

  get #portrait() {
    return Math.min(1, Math.max(0, (this.view[1] / this.view[0] - 0.8) * 1.4));
  }

  get #restX() {
    return (
      Math.min(0.46, this.view[0] * 0.069) +
      0.19 * Math.sin(this.time * 0.3) -
      0.29 * this.#portrait
    );
  }

  get #restY() {
    return this.view[1] * (0.099 + 0.065 * this.#portrait) + 0.09 * Math.sin(this.phase - 1.3);
  }

  get #restTilt() {
    return 0.43 - 0.25 * this.#portrait + 0.12 * Math.sin(this.time * 0.52);
  }

  /** Receive a point in fractions of the viewport, measured from its top left. */
  guide(x: number, y: number) {
    this.#target = { x, y };
    this.#lastMove = this.time;
    // Keep a second of luminous dust even on high-refresh displays.
    if (this.time - this.#recorded >= 1 / 32) {
      this.wake.copyWithin(3, 0, this.wake.length - 3);
      this.#recorded = this.time;
    }
    this.wake.set([x - 0.5, 0.5 - y, this.time]);
  }

  bloom() {
    this.wave = [Number(this.trail[0]), Number(this.trail[1]), 0, 0.42 + 0.58 * this.charge];
    this.holding = false;
    this.#vy += this.wave[3] * 0.95;
  }

  step(seconds: number, pinned = false) {
    // Bound the spring step after tab switches and shader compilation stalls.
    const dt = Math.min(seconds, 0.08);
    this.time += dt;
    if (pinned) this.#lastMove = this.time;
    this.charge = follow(this.charge, this.holding ? 1 : 0, this.holding ? 2.35 : 5, dt);
    this.#pace = follow(this.#pace, this.kind.pace, 2, dt);
    this.phase += dt * (this.#pace + 1.8 * this.charge);
    for (const key of ['light', 'silk', 'fire', 'shape'] as const) {
      const values = this[key];
      for (let i = 0; i < values.length; i++)
        values[i] = follow(Number(values[i]), Number(this.kind[key][i]), 2.4, dt);
    }

    const [w, h] = this.view;
    const age = this.time - this.#lastMove;
    const reach = Math.exp(-Math.max(0, age - 1.5) * 0.78);
    const dx = (this.#target.x - 0.5) * Math.max(0, w - 2.4);
    // Leave room for the crown above the pointer and the trailing arms below it.
    const dy = (0.5 - this.#target.y) * (h - 2.7) - 0.13;
    const pose = this.trail;
    const px = Number(pose[0]);
    const py = Number(pose[1]);
    this.#vx += ((this.#restX * (1 - reach) + dx * reach - px) * 14 - this.#vx * 6.7) * dt;
    this.#vy += ((this.#restY * (1 - reach) + dy * reach - py) * 13 - this.#vy * 6.5) * dt;
    const tilt = this.#restTilt + 0.56 * Math.tanh(this.#vx);
    pose[0] = px + this.#vx * dt;
    pose[1] = py + this.#vy * dt;
    pose[2] = follow(Number(pose[2]), tilt, 3.6, dt);
    pose[3] = 0.5 + 0.5 * Math.sin(this.phase);
    this.wave[2] += dt;
    // Solve downstream first so each joint samples its predecessor at the same instant.
    for (let i = pose.length - 1; i >= 4; i--)
      pose[i] = follow(Number(pose[i]), Number(pose[i - 4]), 22, dt);
  }
}
