export interface Positioned {
  x: number;
  y: number;
}

/**
 * Uniform grid broadphase. Items are bucketed by centre point, so callers pass a
 * query radius that already includes the largest item radius, then do exact tests.
 * Buckets are reused between frames, so there are no per-frame allocations.
 */
export class SpatialHash<T extends Positioned> {
  private readonly cols: number;
  private readonly rows: number;
  private readonly cells: T[][];

  constructor(width: number, height: number, private readonly cellSize: number) {
    this.cols = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    this.cells = Array.from({ length: this.cols * this.rows }, () => []);
  }

  clear(): void {
    for (const cell of this.cells) cell.length = 0;
  }

  insert(item: T): void {
    const cx = this.clampCol(Math.floor(item.x / this.cellSize));
    const cy = this.clampRow(Math.floor(item.y / this.cellSize));
    this.cells[cy * this.cols + cx].push(item);
  }

  /** Fills `out` with candidates from every cell touched by the box around (x, y). */
  query(x: number, y: number, radius: number, out: T[]): T[] {
    out.length = 0;
    const minX = this.clampCol(Math.floor((x - radius) / this.cellSize));
    const maxX = this.clampCol(Math.floor((x + radius) / this.cellSize));
    const minY = this.clampRow(Math.floor((y - radius) / this.cellSize));
    const maxY = this.clampRow(Math.floor((y + radius) / this.cellSize));
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        const cell = this.cells[cy * this.cols + cx];
        for (let i = 0; i < cell.length; i++) out.push(cell[i]);
      }
    }
    return out;
  }

  private clampCol(c: number): number {
    return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c;
  }
  private clampRow(r: number): number {
    return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r;
  }
}
