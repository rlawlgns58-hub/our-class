export interface Personality {
  /** 0~1 */
  active: number;
  mischief: number;
  shy: number;
  buddy: string | null;
}
/** 비워 두면 골고루 정한다. 이름은 보지 않는다. */
export function personalityFor(i: number, given: unknown): Personality {
  const g = (given && typeof given === 'object' ? given : {}) as Partial<Personality>;
  const num = (v: unknown, d: number) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : d);
  return {
    active: num(g.active, [0.8, 0.35, 0.6, 0.45, 0.9, 0.3, 0.55][i % 7]),
    mischief: num(g.mischief, [0.7, 0.1, 0.35, 0.05, 0.5][i % 5]),
    shy: num(g.shy, [0.1, 0.6, 0.2, 0.8, 0.15, 0.4][i % 6]),
    buddy: typeof g.buddy === 'string' && g.buddy ? g.buddy : null,
  };
}
