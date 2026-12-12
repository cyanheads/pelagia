/** tests/ocean/motion.test.ts — gesture responses in simulated seconds. */
import { expect, test } from 'vitest';
import { Motion, species } from '../../src/ocean/motion';

test('portrait framing centers the bell above the controls before the first animation step', () => {
  const motion = new Motion(375, 812);
  expect(motion.trail[0]).toBeGreaterThan(-0.15);
  expect(motion.trail[0]).toBeLessThan(0.15);
  expect(motion.trail[1]).toBeGreaterThan(0.8);
});

test('a stationary hold follows the pointer until release, then drifts back', () => {
  const motion = new Motion(1440, 900);
  motion.guide(0.05, 0.72);
  for (let i = 0; i < 300; i++) motion.step(1 / 60, true);
  expect(motion.trail[0]).toBeLessThan(-1.7);
  expect(motion.trail[1]).toBeLessThan(-0.3);
  for (let i = 0; i < 420; i++) motion.step(1 / 60);
  expect(motion.trail[0]).toBeGreaterThan(0);
});

test('a turn takes time to propagate along the tentacles', () => {
  const motion = new Motion(1440, 900);
  motion.guide(0.02, 0.5);
  for (let i = 0; i < 24; i++) motion.step(1 / 60);
  expect(motion.trail[0]).toBeLessThan(-0.3);
  expect(motion.trail.at(-4)).toBeGreaterThan(0);
});

test('space alone leaves the swimmer on course and builds a stronger pulse than a tap', () => {
  const motion = new Motion(1440, 900);
  const tap = new Motion(1440, 900);
  tap.bloom();
  motion.holding = true;
  for (let i = 0; i < 60; i++) motion.step(1 / 60);
  expect(motion.trail[0]).toBeGreaterThan(0);
  motion.bloom();
  const [x, y, age, strength] = motion.wave;
  expect(age).toBe(0);
  expect(strength).toBeGreaterThan(0.9);
  expect(strength).toBeGreaterThan(tap.wave[3]);
  for (let i = 0; i < 60; i++) motion.step(1 / 60);
  expect(motion.wave.slice(0, 2)).toEqual([x, y]);
  expect(motion.wave[2]).toBeCloseTo(1);
  expect(motion.charge).toBeLessThan(0.01);
});

test('morphing changes both shape and color smoothly across refresh rates', () => {
  for (const hz of [30, 60, 120]) {
    const motion = new Motion(390, 844);
    motion.kind = species[1];
    motion.step(1 / hz);
    expect(motion.shape[0]).toBeGreaterThan(0.9);
    for (let i = 1; i < hz * 4; i++) motion.step(1 / hz);
    expect(motion.shape[0]).toBeCloseTo(0.66);
    expect(motion.light[2]).toBeCloseTo(0.14);
  }
});

test('a delayed frame cannot throw the bell out of view', () => {
  const motion = new Motion(900, 600);
  motion.guide(1, 1);
  motion.step(25);
  expect(motion.trail[0]).toBeLessThan(1);
  expect(motion.trail[1]).toBeGreaterThan(-1);
});
