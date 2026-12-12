/** Generic object pool. Avoids per-frame allocations for bullets, enemies, particles. */
export class Pool<T> {
  private readonly free: T[] = [];
  private created = 0;

  constructor(
    private readonly factory: () => T,
    private readonly reset: (item: T) => void = () => {},
    prewarm = 0,
  ) {
    for (let i = 0; i < prewarm; i++) this.free.push(this.make());
  }

  private make(): T {
    this.created++;
    return this.factory();
  }

  acquire(): T {
    return this.free.pop() ?? this.make();
  }

  release(item: T): void {
    this.reset(item);
    this.free.push(item);
  }

  get totalCreated(): number {
    return this.created;
  }
  get available(): number {
    return this.free.length;
  }
}
