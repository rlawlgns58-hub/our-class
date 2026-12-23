// 격자 위 A*. 막힌 곳을 돌아가는 길을 찾는다.
export type Point = [number, number];
const CELL = 0.25;
const BODY = 0.17;

export class Grid {
  readonly cols: number;
  readonly rows: number;
  private blocked: Uint8Array;
  constructor(readonly x0: number, readonly z0: number, readonly w: number, readonly d: number) {
    this.cols = Math.round(w / CELL);
    this.rows = Math.round(d / CELL);
    this.blocked = new Uint8Array(this.cols * this.rows);
  }
  /** 가운데가 (x, z)이고 크기가 w×d인 곳을 막는다. */
  block(x: number, z: number, w: number, d: number) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const px = this.x0 + (c + 0.5) * CELL;
        const pz = this.z0 + (r + 0.5) * CELL;
        if (Math.abs(px - x) < w / 2 + BODY && Math.abs(pz - z) < d / 2 + BODY) this.blocked[r * this.cols + c] = 1;
      }
    }
  }
  private cell(x: number, z: number): number {
    const c = Math.min(this.cols - 1, Math.max(0, Math.floor((x - this.x0) / CELL)));
    const r = Math.min(this.rows - 1, Math.max(0, Math.floor((z - this.z0) / CELL)));
    return r * this.cols + c;
  }
  private center(i: number): Point {
    return [this.x0 + ((i % this.cols) + 0.5) * CELL, this.z0 + (Math.floor(i / this.cols) + 0.5) * CELL];
  }
  free(x: number, z: number): boolean {
    return x > this.x0 && z > this.z0 && x < this.x0 + this.w && z < this.z0 + this.d && !this.blocked[this.cell(x, z)];
  }
  /** 가구 위에 있을 때 나갈 가장 가까운 빈 곳 */
  exit(x: number, z: number): Point { return this.center(this.nearestFree(this.cell(x, z))); }
  private nearestFree(i: number): number {
    if (!this.blocked[i]) return i;
    const [x, z] = this.center(i);
    let best = i;
    let bd = Infinity;
    for (let j = 0; j < this.blocked.length; j++) {
      if (this.blocked[j]) continue;
      const [a, b] = this.center(j);
      const d = (a - x) ** 2 + (b - z) ** 2;
      if (d < bd) { bd = d; best = j; }
    }
    return best;
  }
  private clear(a: Point, b: Point): boolean {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL / 2));
    for (let i = 1; i < n; i++) {
      if (!this.free(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
    }
    return true;
  }
  path(from: Point, to: Point): Point[] {
    const start = this.nearestFree(this.cell(...from));
    const goal = this.nearestFree(this.cell(...to));
    const { cols, rows } = this;
    const cost = new Float32Array(cols * rows).fill(Infinity);
    const prev = new Int32Array(cols * rows).fill(-1);
    const closed = new Uint8Array(cols * rows);
    const gc = goal % cols;
    const gr = Math.floor(goal / cols);
    const guess = (i: number) => Math.hypot((i % cols) - gc, Math.floor(i / cols) - gr);
    const open: number[] = [start];
    const f = new Float32Array(cols * rows).fill(Infinity);
    cost[start] = 0;
    f[start] = guess(start);
    while (open.length) {
      let k = 0;
      for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[k]]) k = i;
      const cur = open[k];
      open[k] = open[open.length - 1];
      open.pop();
      if (cur === goal) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const c = cur % cols;
      const r = Math.floor(cur / cols);
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nc = c + dc;
          const nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
          const j = nr * cols + nc;
          if (this.blocked[j] || closed[j]) continue;
          if (dr && dc && (this.blocked[r * cols + nc] || this.blocked[nr * cols + c])) continue;
          const g = cost[cur] + (dr && dc ? 1.414 : 1);
          if (g < cost[j]) {
            cost[j] = g;
            prev[j] = cur;
            f[j] = g + guess(j);
            open.push(j);
          }
        }
      }
    }
    if (goal !== start && prev[goal] < 0) return [to];
    const cells: Point[] = [];
    for (let i = goal; i >= 0; i = prev[i]) cells.unshift(this.center(i));
    // 곧게 갈 수 있는 곳은 곧게 편다.
    const out: Point[] = [];
    let at: Point = from;
    let i = 0;
    while (i < cells.length) {
      let far = i;
      for (let j = cells.length - 1; j > i; j--) if (this.clear(at, cells[j])) { far = j; break; }
      out.push(cells[far]);
      at = cells[far];
      i = far + 1;
    }
    if (this.free(...to)) out[out.length - 1] = to;
    else out.push(to);
    return out;
  }
}
