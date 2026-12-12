/** tests/ocean/resolution.test.ts — simulated display cadence and interruptions. */
import { expect, test } from 'vitest';
import { Resolution } from '../../src/ocean/resolution';

function play(resolution: Resolution, fps: number, frames: number) {
  let changes = 0;
  for (let i = 0; i < frames; i++) {
    if (resolution.sample(1 / fps)) changes++;
  }
  return changes;
}

test('a short stall or a background tab does not lower resolution', () => {
  const resolution = new Resolution();
  play(resolution, 25, 30);
  resolution.sample(10);
  play(resolution, 25, 20);
  play(resolution, 60, 240);
  expect(resolution.scale).toBe(1);
});

test('sustained load reduces the buffer in steps and recovery is gradual', () => {
  const resolution = new Resolution();
  expect(play(resolution, 25, 50)).toBe(1);
  expect(resolution.scale).toBeCloseTo(0.85);
  expect(play(resolution, 25, 250)).toBe(1);
  expect(resolution.scale).toBeCloseTo(0.7);
  expect(play(resolution, 50, 200)).toBe(0);
  expect(play(resolution, 60, 400)).toBe(0);
  expect(play(resolution, 60, 100)).toBe(1);
  expect(play(resolution, 60, 600)).toBe(1);
  expect(resolution.scale).toBe(1);
});
