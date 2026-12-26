// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reloadAt, takePlace } from '../../src/resume';

beforeEach(() => sessionStorage.clear());

describe('the visitor’s place across a reload', () => {
  it('is kept, and can be taken once', () => {
    const reload = vi.spyOn(location, 'reload').mockImplementation(() => {});
    reloadAt({ id: 's6', progress: 0.4 });
    expect(reload).toHaveBeenCalledOnce();
    expect(takePlace()).toEqual({ id: 's6', progress: 0.4 });
    expect(takePlace()).toBeNull();
  });

  it.each(['', 'nonsense', '{}', 'null', '{"id":"s6"}', '{"id":6,"progress":0}'])(
    'is ignored when what was stored is %j',
    (stored) => {
      sessionStorage.setItem('guide-resume', stored);
      expect(takePlace()).toBeNull();
    },
  );

  it('stays within the scene', () => {
    sessionStorage.setItem('guide-resume', '{"id":"s6","progress":7}');
    expect(takePlace()?.progress).toBe(1);
  });
});
