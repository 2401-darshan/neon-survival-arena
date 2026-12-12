import { describe, expect, it } from 'vitest';
import { SpatialHash } from '../src/core/SpatialHash';

describe('SpatialHash', () => {
  it('returns nearby items and skips distant ones', () => {
    const hash = new SpatialHash<{ x: number; y: number }>(1000, 1000, 100);
    const near = { x: 120, y: 130 };
    const far = { x: 900, y: 900 };
    hash.insert(near);
    hash.insert(far);
    const out: Array<{ x: number; y: number }> = [];
    hash.query(100, 100, 50, out);
    expect(out).toContain(near);
    expect(out).not.toContain(far);
  });

  it('clear empties every bucket and clamps out-of-range points', () => {
    const hash = new SpatialHash<{ x: number; y: number }>(500, 500, 100);
    const outside = { x: -50, y: 9999 };
    hash.insert(outside);
    const out: Array<{ x: number; y: number }> = [];
    hash.query(0, 499, 10, out);
    expect(out).toContain(outside);
    hash.clear();
    expect(hash.query(0, 499, 10, out)).toHaveLength(0);
  });
});
