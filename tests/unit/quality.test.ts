import { expect, it } from 'vitest';
import { isWeak } from '../../src/gl/quality';

it.each([
  'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)',
  'PowerVR Rogue GE8322',
  'Mali-G52 MC2',
  'Mali-T830',
  'Adreno (TM) 506',
])('starts %s on the low tier', (gpu) => {
  expect(isWeak(gpu, 8)).toBe(true);
});

it.each([
  'Apple GPU',
  'Mali-G78',
  'Adreno (TM) 740',
  'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)',
  'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)',
  '',
])('starts "%s" on the high tier', (gpu) => {
  expect(isWeak(gpu, 8)).toBe(false);
});

it('starts any device with 2 GB of memory or less on the low tier', () => {
  expect(isWeak('Apple GPU', 2)).toBe(true);
});
