import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from '../src/core/EventBus';

describe('EventBus', () => {
  it('delivers typed payloads and supports unsubscribe', () => {
    const bus = createEventBus();
    const fn = vi.fn();
    const off = bus.on('run:end', fn);
    bus.emit('run:end', { score: 10, timeSeconds: 5 });
    off();
    bus.emit('run:end', { score: 20, timeSeconds: 6 });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith({ score: 10, timeSeconds: 5 });
  });

  it('supports events without payload', () => {
    const bus = createEventBus();
    const fn = vi.fn();
    bus.on('run:start', fn);
    bus.emit('run:start');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
