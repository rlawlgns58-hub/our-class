// 몸짓. 시간(t)을 넣으면 그 순간의 자세가 나온다.
import type { V3 } from '../world/mason';

export const JOINTS = ['spine', 'head', 'shL', 'shR', 'elL', 'elR', 'hipL', 'hipR', 'knL', 'knR', 'ftL', 'ftR'] as const;
export type Joint = (typeof JOINTS)[number];
/** 앞 7칸: 엉덩이 높이, 좌우·앞뒤 밀림, 몸 전체 기울기 x·y·z, 구르기 */
export type Pose = Float32Array;
export const HEAD = 7;
export const SIZE = HEAD + JOINTS.length * 3;
export const FLIP = 6;
export const STAND_Y = 0.4;

type Pair = 'sh' | 'el' | 'hip' | 'kn' | 'ft';
export type PoseSpec = Partial<Record<Joint | Pair, V3>> & {
  y?: number; dx?: number; dz?: number; lean?: V3; flip?: number;
};
const PAIRS: Pair[] = ['sh', 'el', 'hip', 'kn', 'ft'];

export function pose(s: PoseSpec): Pose {
  const p = new Float32Array(SIZE);
  p[0] = s.y ?? STAND_Y;
  p[1] = s.dx ?? 0;
  p[2] = s.dz ?? 0;
  if (s.lean) p.set(s.lean, 3);
  p[FLIP] = s.flip ?? 0;
  const put = (j: Joint, v: V3) => p.set(v, HEAD + JOINTS.indexOf(j) * 3);
  if (!s.sh) { put('shL', [0.04, 0, 0.17]); put('shR', [0.04, 0, -0.17]); }
  if (!s.el) { put('elL', [-0.22, 0, 0]); put('elR', [-0.22, 0, 0]); }
  for (const k of PAIRS) {
    const v = s[k];
    if (v) { put(`${k}L` as Joint, v); put(`${k}R` as Joint, [v[0], -v[1], -v[2]]); }
  }
  for (const j of JOINTS) if (s[j]) put(j, s[j]!);
  return p;
}

export interface AnimContext { seed: number; beat: number }
export type Anim = (t: number, c: AnimContext) => Pose;
const { sin, cos, PI, max, min, abs, floor } = Math;
const TAU = PI * 2;
export const ease = (x: number) => { const v = min(1, max(0, x)); return v * v * (3 - 2 * v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const SIT = { y: 0.115, hip: [-1.5, 0.35, 0.62] as V3, kn: [2.05, 0, 0] as V3, ft: [0.5, 0, 0] as V3 };
const CHAIR = { y: 0.4, hip: [-1.5, 0, 0.1] as V3, kn: [1.5, 0, 0] as V3 };
const KNEEL = { y: 0.19, hip: [-0.55, 0, 0.12] as V3, kn: [2.35, 0, 0] as V3, ft: [0.7, 0, 0] as V3 };
const LAP: PoseSpec = { sh: [-0.55, 0, 0.12], el: [-0.75, -0.4, 0] };

const breathe = (t: number, seed: number) => sin(t * 1.9 + seed) * 0.018;

export const ANIMS: Record<string, Anim> = {
  stand: (t, c) => pose({
    lean: [0, 0, sin(t * 0.8 + c.seed) * 0.025], spine: [breathe(t, c.seed), 0, 0],
    head: [sin(t * 0.7 + c.seed) * 0.04, sin(t * 0.43 + c.seed * 2) * 0.16, 0],
    sh: [0.04, 0, 0.17 + breathe(t, c.seed)],
  }),
  walk: (t) => {
    const s = sin(t);
    return pose({
      y: STAND_Y - 0.01 + abs(cos(t)) * 0.022, lean: [0.05, 0, s * 0.035], spine: [0, s * 0.12, 0],
      hipL: [-s * 0.62, 0, 0.02], hipR: [s * 0.62, 0, -0.02],
      knL: [max(0, cos(t)) * 0.85 + 0.05, 0, 0], knR: [max(0, -cos(t)) * 0.85 + 0.05, 0, 0],
      shL: [s * 0.6, 0, 0.16], shR: [-s * 0.6, 0, -0.16], el: [-0.45, 0, 0],
    });
  },
  run: (t) => {
    const s = sin(t);
    return pose({
      y: STAND_Y + abs(cos(t)) * 0.05, lean: [0.2, 0, s * 0.04], spine: [0, s * 0.16, 0], head: [-0.12, 0, 0],
      hipL: [-s * 0.95, 0, 0], hipR: [s * 0.95, 0, 0],
      knL: [max(0, cos(t)) * 1.5 + 0.1, 0, 0], knR: [max(0, -cos(t)) * 1.5 + 0.1, 0, 0],
      shL: [s, 0, 0.2], shR: [-s, 0, -0.2], el: [-1.4, 0, 0],
    });
  },
  sit: (t, c) => pose({ ...SIT, ...LAP, spine: [0.04 + breathe(t, c.seed), 0, sin(t * 0.6 + c.seed) * 0.03], head: [0, sin(t * 0.37 + c.seed) * 0.2, 0] }),
  sitWiggle: (t, c) => pose({ ...SIT, ...LAP, spine: [0.04, 0, sin(t * 3 + c.seed) * 0.1], head: [0, sin(t * 1.4) * 0.35, sin(t * 3) * 0.08] }),
  chair: (t, c) => pose({ ...CHAIR, sh: [-0.6, 0, 0.1], el: [-0.75, -0.25, 0], spine: [0.03 + breathe(t, c.seed), 0, 0], head: [0, sin(t * 0.4 + c.seed) * 0.18, 0] }),
  chairHandUp: (t, c) => pose({ ...CHAIR, shL: [-0.6, 0, 0.1], elL: [-0.75, -0.25, 0], shR: [0, 0, -2.95 + sin(t * 5 + c.seed) * 0.06], elR: [-0.08, 0, 0] }),
  chairClap: (t, c) => { const s = abs(sin(t * 7 + c.seed)); return pose({ ...CHAIR, sh: [-1.05, 0, 0.12], el: [-0.75, -0.25 - (1 - s) * 0.45, 0], head: [0, 0, sin(t * 3.5) * 0.07] }); },
  eat: (t, c) => {
    const b = ease(sin(t * 1.7 + c.seed) * 1.6);
    return pose({ ...CHAIR, shL: [-0.6, 0, 0.1], elL: [-0.8, -0.3, 0], shR: [mix(-0.7, -1.15, b), 0.25 * b, -0.1], elR: [mix(-0.7, -1.95, b), 0.3, 0], head: [mix(0.18, 0.02, b), 0, 0] });
  },
  drink: (t) => {
    const b = ease(sin(t * 1.4) * 2 + 0.6);
    return pose({ sh: [mix(-0.4, -1.1, b), 0, 0.05], el: [mix(-1.2, -1.75, b), -0.45, 0], head: [mix(0.1, -0.35, b), 0, 0] });
  },
  handUp: (t, c) => pose({ shR: [0, 0, -2.95 + sin(t * 5 + c.seed) * 0.06], elR: [-0.08, 0, 0], spine: [0, 0, 0.07], y: STAND_Y + 0.01 }),
  sitHandUp: (t, c) => pose({ ...SIT, shL: [-0.55, 0, 0.12], elL: [-0.75, -0.4, 0], shR: [0, 0, -2.95 + sin(t * 5 + c.seed) * 0.06], elR: [-0.08, 0, 0], spine: [0, 0, 0.07] }),
  handDown: () => pose({}),
  handHead: (t) => pose({ sh: [0, 0, 2.3 + sin(t * 2) * 0.03], el: [0, 0, 1.15] }),
  attention: () => pose({ sh: [0, 0, 0.07], el: [0, 0, 0], head: [-0.05, 0, 0] }),
  bow: (t) => {
    const b = ease(t * 2.2) * (1 - ease((t - 1.1) * 2.2));
    return pose({ sh: [-0.75 * b, 0, 0.05], el: [-1.1 * b, -0.5 * b, 0], spine: [0.75 * b, 0, 0], head: [0.3 * b, 0, 0], hip: [-0.1 * b, 0, 0], dz: -0.05 * b });
  },
  wave: (t) => pose({ shR: [0, 0, -2.5], elR: [0, 0, -0.35 + sin(t * 9) * 0.45], lean: [0, 0, 0.05], head: [0, 0, 0.12] }),
  lie: (t, c) => pose({ y: 0.14, lean: [-PI / 2, 0, 0], hip: [0, 0, 0.1], sh: [0.02, 0, 0.45], el: [-0.1, 0, 0], spine: [breathe(t, c.seed) * 1.5, 0, 0], ft: [0.2, 0, 0] }),
  sleep: (t, c) => (c.seed % 2 > 1
    ? pose({ y: 0.15, lean: [-PI / 2, 0, 0], hip: [-0.1, 0, 0.12], shL: [-0.5, 0, 0.2], shR: [-0.4, 0, -0.5], el: [-1.4, -0.5, 0], spine: [breathe(t * 0.7, c.seed) * 2, 0, 0], head: [0, 0.35, 0] })
    : pose({ y: 0.15, lean: [-PI / 2, 0, 0], hip: [-0.05, 0, 0.18], kn: [0.1, 0, 0], shL: [0, 0, 1.0], shR: [0, 0, -0.6], elL: [-0.4, 0, 0], elR: [-1.2, 0.6, 0], spine: [breathe(t * 0.7, c.seed) * 2, 0, 0], head: [0, -0.3, 0] })),
  stretch: (t) => {
    const b = ease(t * 1.5) * (1 - ease((t - 1.5) * 2));
    return pose({ sh: [0, 0, mix(0.17, 2.9, b)], el: [-0.2 * b, 0, 0], spine: [-0.18 * b, 0, 0], head: [-0.25 * b, 0, 0], y: STAND_Y + 0.02 * b });
  },

  build: (t, c) => pose({ ...KNEEL, spine: [0.3, 0, 0], head: [0.15, 0, 0], shL: [-1 + sin(t * 2.4 + c.seed) * 0.25, 0, 0.1], shR: [-1 - sin(t * 2.4 + c.seed) * 0.25, 0, -0.1], el: [-0.6, -0.25, 0] }),
  cook: (t) => pose({ shL: [-0.9, 0, 0.1], elL: [-0.7, -0.4, 0], shR: [-0.95 + sin(t * 5) * 0.12, cos(t * 5) * 0.2, -0.05], elR: [-0.6, 0, 0], head: [0.25, 0, 0] }),
  read: (t) => pose({ ...SIT, sh: [-0.85, 0, 0.12], el: [-1, -0.45, 0], spine: [0.1, 0, 0], head: [0.3, sin(t * 0.8) * 0.22, 0] }),
  draw: (t) => pose({ shL: [-0.5, 0, 0.1], elL: [-1, -0.3, 0], shR: [-1.35 + sin(t * 3.1) * 0.14, sin(t * 2.3) * 0.28, -0.05], elR: [-0.4, 0, 0], head: [0, sin(t * 1.1) * 0.12, 0] }),
  sandplay: (t, c) => pose({ ...KNEEL, spine: [0.4, 0, 0], head: [0.1, 0, 0], shL: [-0.9, 0, 0.2], shR: [-0.9 + sin(t * 4 + c.seed) * 0.3, 0, -0.1], el: [-0.35, 0, 0] }),
  swing: (t) => pose({ ...CHAIR, hip: [-1.45 - sin(t * 2.2) * 0.25, 0, 0.06], kn: [1.0 - sin(t * 2.2) * 0.75, 0, 0], sh: [-1.5, 0, 0.25], el: [-0.9, 0, 0] }),
  slide: () => pose({ y: 0.12, lean: [-0.25, 0, 0], hip: [-1.3, 0, 0.1], kn: [0.15, 0, 0], sh: [0, 0, 2.6] }),
  climb: (t) => pose({ lean: [0.15, 0, 0], hipL: [-0.7 - sin(t * 7) * 0.6, 0, 0], hipR: [-0.7 + sin(t * 7) * 0.6, 0, 0], kn: [1.2, 0, 0], shL: [-1.7 + sin(t * 7) * 0.4, 0, 0.1], shR: [-1.7 - sin(t * 7) * 0.4, 0, -0.1], el: [-0.6, 0, 0] }),

  wash: (t) => pose({ sh: [-1.0, 0, 0], elL: [-0.45 + sin(t * 9) * 0.12, -0.5, 0], elR: [-0.45 - sin(t * 9) * 0.12, 0.5, 0], spine: [0.18, 0, 0], head: [0.2, 0, 0] }),
  brush: (t) => pose({ shR: [-1.15, 0.45, -0.15], elR: [-1.85, 0.4 + sin(t * 14) * 0.14, 0], head: [0, 0, sin(t * 7) * 0.05] }),
  pick: (t) => { const b = ease(sin(min(1, t / 0.9) * PI) * 1.4); return pose({ y: mix(STAND_Y, 0.24, b), spine: [0.7 * b, 0, 0], hip: [-1.2 * b, 0, 0.15 * b], kn: [1.6 * b, 0, 0], sh: [-0.9 * b, 0, 0.1], el: [-0.3, 0, 0] }); },
  carry: (t) => { const p = ANIMS.walk(t, { seed: 0, beat: 0 }); const q = pose({ sh: [-0.75, 0, 0], el: [-1.05, -0.35, 0] }); const a = HEAD + JOINTS.indexOf('shL') * 3; p.set(q.subarray(a, a + 12), a); return p; },
  putOn: (t) => pose({ y: STAND_Y - 0.03, hipL: [-1.15, 0, 0], knL: [1.3, 0, 0], spine: [0.5, 0, 0], sh: [-1.05, 0, 0], el: [-0.35 + sin(t * 8) * 0.12, -0.2, 0], head: [0.25, 0, 0] }),
  wipe: (t) => pose({ ...KNEEL, spine: [0.55, 0, 0], shL: [-0.9, 0, 0.1], shR: [-1.2, sin(t * 6) * 0.5, -0.1], el: [-0.2, 0, 0], head: [0, 0, 0] }),
  shh: () => pose({ shR: [-1.15, 0.5, -0.15], elR: [-2.0, 0.3, 0], head: [0.08, 0, 0.08] }),

  clap: (t, c) => { const s = abs(sin(t * 7 + c.seed)); return pose({ sh: [-1.05, 0, 0.12], el: [-0.75, -0.25 - (1 - s) * 0.45, 0], y: STAND_Y + s * 0.012, head: [0, 0, sin(t * 3.5) * 0.07] }); },
  sitClap: (t, c) => { const s = abs(sin(t * 7 + c.seed)); return pose({ ...SIT, sh: [-1.05, 0, 0.12], el: [-0.75, -0.25 - (1 - s) * 0.45, 0], head: [0, 0, sin(t * 3.5) * 0.07] }); },
  sorry: (t) => { const b = ease(t * 2) * (1 - ease((t - 1.7) * 2)); return pose({ sh: [-0.75, 0, 0], el: [-1.25, -0.55, 0], spine: [0.45 * b, 0, 0], head: [0.35 * b, 0, 0] }); },
  hug: (t) => pose({ sh: [-1.35, 0, 0.35], el: [-0.55, -0.9, 0], spine: [0.08, 0, sin(t * 2.4) * 0.05], head: [0, 0.2, 0.18] }),
  holdL: (t) => pose({ shL: [sin(t * 3) * 0.35, 0, 0.6], elL: [0, 0, 0], head: [0, 0.3, 0] }),
  holdR: (t) => pose({ shR: [sin(t * 3) * 0.35, 0, -0.6], elR: [0, 0, 0], head: [0, -0.3, 0] }),
  give: () => pose({ sh: [-1.25, 0, 0.02], el: [-0.2, -0.2, 0], spine: [0.1, 0, 0] }),
  cheer: (t, c) => { const j = abs(sin(t * 6 + c.seed)); return pose({ y: STAND_Y + j * 0.09, sh: [0, 0, 2.55 + j * 0.3], el: [0, 0, -0.2], ft: [j * 0.5, 0, 0], head: [-0.1, 0, 0] }); },
  sing: (t, c) => pose({ lean: [0, 0, sin(c.beat * PI / 2 + t * 0.4) * 0.1], sh: [-0.6, 0, 0.1], el: [-1.3, -0.6, 0], head: [-0.08, 0, sin(c.beat * PI / 2) * 0.1] }),
  talk: (t) => pose({ shR: [-0.8 + sin(t * 4) * 0.12, 0, -0.35], elR: [-0.7, 0, 0], head: [0, sin(t * 2) * 0.08, 0] }),
  count: (t) => pose({ shL: [-0.7, 0, 0.1], elL: [-1.3, -0.3, 0], shR: [-0.9, 0.2, -0.05], elR: [-1.1 + sin(t * 5) * 0.2, 0.2, 0], head: [0.15, 0, 0] }),
  think: (t) => pose({ shR: [-0.9, 0.4, -0.1], elR: [-2.0, 0.2, 0], shL: [-0.5, 0, 0.05], elL: [-1.3, -0.7, 0], head: [0, 0, 0.3 + sin(t * 2) * 0.03], spine: [0, 0, 0.04] }),
  point: (t) => pose({ shR: [-1.5, 0, -0.35], elR: [-0.05, 0, 0], y: STAND_Y + abs(sin(t * 5)) * 0.02 }),
  show: (t) => pose({ sh: [-0.95, 0, 0.12], el: [-0.75, -0.25, 0], y: STAND_Y + abs(sin(t * 4)) * 0.025 }),
  model: (t) => pose({ shR: [0, 0, -0.75], elR: [0, 0, -1.7], shL: [0, 0, 0.35 + sin(t * 2) * 0.05], lean: [0, 0, sin(t * 1.5) * 0.05], hipL: [0, 0.2, 0.12] }),
  tada: (t) => pose({ y: STAND_Y + 0.02 + max(0, sin(min(1, t * 2.4) * PI)) * 0.08, sh: [0, 0, 2.35], el: [0, 0, 0], hip: [0, 0, 0.16], head: [-0.12, 0, 0] }),
  shy: (t) => pose({ sh: [-0.45, 0, 0], el: [-1.2, -0.75, 0], lean: [0, sin(t * 2) * 0.22, 0], head: [0.2, 0.2, 0.1] }),

  // 돌발상황에서만 쓰는 몸짓
  cry: (t) => pose({ sh: [-1.05, 0, 0.12], el: [-2.0, -0.35, 0], spine: [0.12, 0, 0], head: [0.25 + sin(t * 6) * 0.03, 0, 0], y: STAND_Y - 0.01 }),
  sad: (t) => pose({ sh: [0.02, 0, 0.05], spine: [0.16, 0, 0], head: [0.36, sin(t * 0.9) * 0.1, 0] }),
  tug: (t, c) => pose({ sh: [-1.25, 0, -0.05], el: [-0.35, -0.2, 0], lean: [-0.2 + sin(t * 4 + (c.seed % 2) * PI) * 0.12, 0, 0], hip: [-0.2, 0, 0.12], kn: [0.35, 0, 0], y: STAND_Y - 0.02 }),
  fall: (t) => { const b = ease(t * 4); return pose({ y: mix(STAND_Y, 0.12, b), lean: [0.1 * b, 0, 0], hip: [-1.35 * b, 0.1, 0.3 * b], kn: [0.7 * b, 0, 0], sh: [0.5 * b, 0, 0.45 * b], el: [0, 0, 0], head: [0.25 * b, 0, 0] }); },
  doze: (t) => pose({ ...SIT, ...LAP, spine: [0.15, 0, 0.05], head: [0.12 + max(0, sin(t * 1.3)) * 0.42, 0, 0.08] }),
  sneeze: (t) => { const b = t < 0.9 ? -0.3 * ease(t) : 0.6 * (1 - ease((t - 0.95) * 1.6)); return pose({ sh: [-1.05, 0, 0], el: [-1.9, -0.4, 0], spine: [b * 0.6, 0, 0], head: [b, 0, 0] }); },
  hop: (t) => pose({ sh: [-0.15, 0, 0.1], el: [-0.5, -0.5, 0], hip: [0, -0.2, -0.05], y: STAND_Y + abs(sin(t * 6)) * 0.02, lean: [0, 0, sin(t * 6) * 0.05] }),
  whisper: (t, c) => pose({ ...SIT, spine: [0.05, 0, (c.seed % 2 > 1 ? 1 : -1) * 0.12], shR: [-1.1, 0.4, -0.1], elR: [-1.9, 0.2, 0], shL: [-0.55, 0, 0.1], elL: [-0.8, -0.4, 0], head: [0, sin(t * 2) * 0.05, 0] }),

  // 유치원에서 일어나는 일 (play/scenes.ts)
  tummy: (t) => pose({ sh: [-0.5, 0, 0], el: [-1.45, -0.75, 0], spine: [0.3 + sin(t * 2) * 0.03, 0, 0], head: [0.22, 0, sin(t * 1.3) * 0.08], y: STAND_Y - 0.01 }),
  hiccup: (t) => { const c = t % 1.5, u = c < 0.25 ? sin((c / 0.25) * PI) : 0; return pose({ y: STAND_Y + u * 0.05, sh: [-0.3, 0, 0.12 + u * 0.25], el: [-1.2, -0.5, 0], head: [-u * 0.3, 0, 0], spine: [-u * 0.12, 0, 0] }); },
  glue: (t) => { const u = abs(sin(t * 3.4)); return pose({ sh: [-1.05, 0, 0.05 + u * 0.05], el: [-0.95, -0.5 + u * 0.08, 0], spine: [0.1, 0, sin(t * 3.4) * 0.06], head: [0.25, 0, 0] }); },
  craftStand: (t) => pose({ sh: [-0.55, 0, 0.04], el: [-1.3 + sin(t * 4) * 0.12, -0.55, 0], spine: [0.2, 0, 0], head: [0.42, 0, sin(t * 1.4) * 0.08] }),
  phone: (t) => pose({ shR: [-0.75, 0.2, -0.45], elR: [-2.25, 0.1, 0], shL: [0.04, 0, 0.17], head: [0, sin(t * 1.4) * 0.1, -0.1], lean: [0, 0, sin(t * 1.7) * 0.03] }),
  hero: (t) => pose({ shR: [0, 0, -2.75], elR: [0, 0, 0], shL: [0, 0, 0.75], elL: [0, 0, 1.7], hip: [0, 0, 0.14], head: [-0.1, 0, 0], y: STAND_Y + abs(sin(t * 2)) * 0.015 }),
  stallKeeper: (t) => pose({ sh: [-0.7 + sin(t * 2) * 0.08, 0, 0.45], el: [-0.5, 0, 0], head: [0, sin(t * 1.5) * 0.12, 0.05], y: STAND_Y + abs(sin(t * 3)) * 0.015 }),
  balanceStand: (t) => pose({ hipL: [-1.1, 0.4, 0.1], knL: [1.7, 0, 0], sh: [0, 0, 1.5 + sin(t * 2) * 0.12], el: [0, 0, 0], lean: [0, 0, sin(t * 2.4) * 0.06], dx: -0.04 }),

  // 강당에서 하는 체조와 놀이
  jack: (t) => { const u = abs(sin(t * 4.4)); return pose({ y: STAND_Y + abs(sin(t * 8.8)) * 0.05, sh: [0, 0, mix(0.2, 2.8, u)], el: [0, 0, 0], hip: [0, 0, mix(0.02, 0.42, u)], ft: [0.2, 0, 0] }); },
  squat: (t) => { const u = (1 - cos(t * 3.2)) / 2; return pose({ y: mix(STAND_Y, 0.25, u), hip: [-1.25 * u, 0, 0.2 * u], kn: [1.75 * u, 0, 0], ft: [-0.4 * u, 0, 0], spine: [0.3 * u, 0, 0], sh: [-1.45 * u, 0, 0.1], el: [-0.1, 0, 0] }); },
  sideBend: (t) => { const s = sin(t * 1.9); return pose({ spine: [0, 0, s * 0.5], head: [0, 0, s * 0.2], shL: [0, 0, s < 0 ? mix(0.6, 2.9, -s) : 0.6], shR: [0, 0, s > 0 ? -mix(0.6, 2.9, s) : -0.6], el: [0, 0, 0], hip: [0, 0, 0.15] }); },
  armCircle: (t) => pose({ sh: [-t * 3.4, 0, 0.12], el: [0, 0, 0], y: STAND_Y + abs(sin(t * 1.7)) * 0.015 }),
  march: (t) => { const s = sin(t * 5.2); return pose({ y: STAND_Y + abs(s) * 0.02, hipL: [-max(0, s) * 1.25, 0, 0.03], knL: [max(0, s) * 1.4, 0, 0], hipR: [-max(0, -s) * 1.25, 0, -0.03], knR: [max(0, -s) * 1.4, 0, 0], shL: [s * 0.9, 0, 0.12], shR: [-s * 0.9, 0, -0.12], el: [-0.5, 0, 0] }); },
  armsFront: () => pose({ sh: [-1.55, 0, 0.04], el: [0, 0, 0] }),
  armsWide: () => pose({ sh: [0, 0, 1.5], el: [0, 0, 0] }),
  lift: (t) => { const u = (1 - cos(t * 1.7)) / 2; return pose({ y: STAND_Y + u * 0.02, sh: [mix(-0.75, -2.35, u), 0, 0.12], el: [-0.35, 0, 0], head: [-0.25 * u, 0, 0] }); },
  pull: (t, c) => { const s = sin(t * 2.6); return pose({ y: STAND_Y - 0.05, lean: [-0.32 - s * 0.1, 0, 0], sh: [-1.2, 0, -0.1], el: [-0.45 - s * 0.2, -0.25, 0], hipL: [-0.65, 0, 0.1], knL: [0.45, 0, 0], hipR: [-0.1, 0, -0.1], knR: [0.5, 0, 0], head: [0.15, 0, sin(t * 5 + c.seed) * 0.05] }); },
  tossA: (t) => toss(t),
  tossB: (t) => toss(t + 1.7),
  shoot: (t) => { const a = ease((t - 0.35) * 3.4); return pose({ y: STAND_Y - 0.08 * ease(t * 4) + 0.2 * a * (1 - ease((t - 0.75) * 4)), kn: [0.5 * ease(t * 4) * (1 - a), 0, 0], sh: [mix(-1.5, -2.75, a), 0, 0.08], el: [mix(-1.5, -0.1, a), 0, 0], head: [-0.2, 0, 0] }); },
  vault: (t) => { const u = ease(t * 3); return pose({ y: STAND_Y, hip: [-1.1 * u, 0, 1.05 * u], kn: [0.15, 0, 0], sh: [-1.3 * u, 0, 0.12], el: [0, 0, 0], spine: [0.35 * u, 0, 0], head: [-0.3 * u, 0, 0] }); },
  balance: (t) => { const p = ANIMS.walk(t, { seed: 0, beat: 0 }); const q = pose({ sh: [0, 0, 1.45 + sin(t * 1.3) * 0.12], el: [0, 0, 0] }); const a = HEAD + JOINTS.indexOf('shL') * 3; p.set(q.subarray(a, a + 12), a); p[5] = sin(t * 1.3) * 0.08; return p; },
  jumprope: (t) => { const u = max(0, sin(t * 7)); return pose({ y: STAND_Y + u * 0.13, sh: [-0.15, 0, 0.55], el: [-0.75, 0, 0.35 + sin(t * 7) * 0.12], kn: [u * 0.35, 0, 0], ft: [u * 0.5, 0, 0] }); },

  // 수업과 약속
  crouch: (t, c) => pose({ y: 0.17, hip: [-2.05, 0, 0.16], kn: [2.35, 0, 0], ft: [-0.2, 0, 0], spine: [0.45, 0, 0], head: [-0.1 + sin(t * 0.9 + c.seed) * 0.05, sin(t * 0.7 + c.seed) * 0.3, 0], sh: [-1.1, 0, -0.05], el: [-1.2, -0.4, 0] }),
  duck: () => pose({ y: 0.17, hip: [-2.05, 0, 0.16], kn: [2.35, 0, 0], ft: [-0.2, 0, 0], spine: [0.6, 0, 0], head: [0.4, 0, 0], sh: [-2.5, 0, 0.35], el: [-1.75, -0.5, 0] }),
  coverMouth: (t) => { const p = ANIMS.walk(t, { seed: 0, beat: 0 }); const q = pose({ shR: [-1.25, 0.55, -0.1], elR: [-1.95, 0.35, 0], shL: [-0.2, 0, 0.12] }); const a = HEAD + JOINTS.indexOf('shL') * 3; p.set(q.subarray(a, a + 12), a); return p; },
  rps: (t) => { const c = t % 2.6; const b = c < 1.3 ? abs(sin(c * 4.8)) : 0; return pose({ shR: [c < 1.3 ? -0.9 - b * 0.5 : -1.45, 0, -0.08], elR: [c < 1.3 ? -1.1 + b * 0.3 : -0.1, 0, 0], y: STAND_Y + b * 0.02, head: [0, 0, c < 1.3 ? 0.08 : -0.08] }); },
  kokoko: (t) => { const c = t % 2.8; const tap = c < 1.6 ? abs(sin(c * 5.9)) * 0.12 : 0; return pose({ shR: [c < 1.6 ? -1.2 : -1.35, 0.5, -0.12], elR: [(c < 1.6 ? -1.95 : -2.15) + tap, 0.32, 0], shL: [-0.1, 0, 0.12], head: [0.04, 0, c < 1.6 ? 0 : 0.14] }); },
  peace: (t) => pose({ shR: [-0.35, 0, -0.85], elR: [-0.4, 0, -1.75], shL: [0, 0, 0.75], elL: [0, 0, 1.7], lean: [0, 0, 0.08 + sin(t * 2) * 0.02], head: [0, 0, 0.12], hipL: [0, 0.2, 0.1] }),
  highfive: (t) => pose({ shR: [-2.35, 0, -0.08], elR: [-0.15 - abs(sin(t * 4)) * 0.3, 0, 0], y: STAND_Y + abs(sin(t * 4)) * 0.04, head: [-0.25, 0, 0] }),
  craft: (t) => pose({ ...CHAIR, spine: [0.16, 0, 0], head: [0.28, sin(t * 0.7) * 0.06, 0], shL: [-0.95 + sin(t * 3.1) * 0.08, 0, 0.02], shR: [-0.95 - sin(t * 3.7) * 0.1, 0, -0.02], el: [-0.75, -0.4, 0] }),
  pour: (t) => pose({ shR: [-1.05, 0.1, -0.05], elR: [-0.45, 0, -0.2], shL: [0.02, 0, 0.12], spine: [0.22, 0, 0], head: [0.25, 0, sin(t * 1.5) * 0.05] }),

  sitShh: (t, c) => onFloor(ANIMS.shh(t, c)),
  sitRps: (t, c) => onFloor(ANIMS.rps(t, c)),
  sitKokoko: (t, c) => onFloor(ANIMS.kokoko(t, c)),

  // 동물 흉내
  bunny: (t) => { const u = max(0, sin(t * 6)); return pose({ y: STAND_Y + u * 0.16 - 0.02, sh: [0, 0, 2.7], el: [0, 0, 0.15 + u * 0.3], hip: [-0.35 * (1 - u), 0, 0.06], kn: [0.7 * (1 - u), 0, 0], ft: [u * 0.6, 0, 0] }); },
  lion: (t) => { const r = ease(sin(t * 2.2) * 1.5); return pose({ sh: [mix(-0.8, -1.5, r), 0, 0.5], el: [mix(-1.7, -0.9, r), 0, 0], lean: [0.12 * r, 0, 0], hipL: [-0.35, 0, 0.12], head: [-0.2 * r, 0, sin(t * 3) * 0.06] }); },
  duckling: (t) => { const s = sin(t * 5); return pose({ y: 0.27, hip: [-1.15, 0.25, 0.25], kn: [1.75, 0, 0], ft: [-0.4, 0, 0], lean: [0.1, 0, s * 0.14], sh: [0.35, 0, 0.55 + abs(s) * 0.35], el: [0, 0, 0.3] }); },
  elephant: (t) => { const s = sin(t * 2); return pose({ spine: [0.42, 0, s * 0.1], head: [-0.15, 0, s * 0.06], shR: [-1.0 + s * 0.2, 0, -s * 0.45], elR: [-0.1, 0, 0], shL: [-1.35, 0.6, 0], elL: [-1.8, 0, 0], hipL: [-max(0, s) * 0.5, 0, 0], knL: [max(0, s) * 0.6, 0, 0], hipR: [-max(0, -s) * 0.5, 0, 0], knR: [max(0, -s) * 0.6, 0, 0] }); },
  penguin: (t) => { const s = sin(t * 5); return pose({ lean: [0, 0, s * 0.17], sh: [0.1, 0, 0.42], el: [0, 0, 0.55], hipL: [0, 0.3, 0.02], hipR: [0, -0.3, -0.02], y: STAND_Y + abs(s) * 0.015, head: [-0.05, 0, -s * 0.1] }); },
};
/** 서서 하는 손짓을 바닥에 앉은 자세로 옮긴다. */
function onFloor(p: Pose): Pose {
  const q = pose({ ...SIT });
  const a = HEAD + JOINTS.indexOf('shL') * 3;
  q.set(p.subarray(a, a + 12), a);
  return q;
}
/** 3.4초 주기로 한 번 던지고 한 번 받는다. */
function toss(t: number): Pose {
  const c = ((t % 3.4) + 3.4) % 3.4;
  const push = ease(c * 5) * (1 - ease((c - 0.45) * 3));
  const ready = ease((c - 2.4) * 2) + (1 - ease(c * 6));
  return pose({ sh: [mix(-0.55, -1.5, push), 0, 0.04], el: [mix(-1.25 + ready * 0.35, -0.1, push), -0.2, 0], y: STAND_Y - 0.03 + push * 0.04, kn: [0.15 * (1 - push), 0, 0], hip: [-0.08, 0, 0.12] });
}
/** 놀리는 것처럼 보일 수 있어 따라 하지 않는 몸짓 */
export const NEVER_MIMIC = new Set(['cry', 'sad', 'tug', 'fall', 'doze', 'sneeze', 'hop', 'whisper']);

// ── 재주 12가지 ────────────────────────────────
export interface Trick { anim: Anim; secs: number; mat?: boolean; prop?: 'hoop' }
const enter = (t: number, secs = 0.6) => ease(t / secs);

export const TRICKS: Record<string, Trick> = {
  splits: { secs: 3.4, anim: (t, c) => { const b = enter(t, 0.9); return pose({ y: mix(STAND_Y, 0.085, b), hip: [0, 0, 1.5 * b], ft: [0, 0, 0.1 * b], sh: [0, 0, mix(0.2, c.seed % 2 > 1 ? 1.5 : 2.5, b)], el: [0, 0, 0], spine: [0, 0, sin(t * 2.5) * 0.06 * b] }); } },
  'one-leg': { secs: 3.4, anim: (t) => { const b = enter(t); return pose({ hipL: [-1.1 * b, 0.4 * b, 0.1], knL: [1.7 * b, 0, 0], sh: [0, 0, mix(0.2, 1.5, b)], el: [0, 0, 0], lean: [0, 0, sin(t * 3) * 0.06 * b], dx: -0.04 * b }); } },
  roll: { secs: 2.0, mat: true, anim: (t) => { const b = enter(t, 0.45) * (1 - ease((t - 1.45) * 2.4)); const f = ease((t - 0.4) / 1.05); return pose({ y: mix(STAND_Y, 0.25, b), flip: f * TAU, hip: [-2.0 * b, 0, 0.05], kn: [2.2 * b, 0, 0], spine: [0.7 * b, 0, 0], head: [0.55 * b, 0, 0], sh: [-1.2 * b, 0, 0.1], el: [-1 * b, 0, 0] }); } },
  airplane: { secs: 3.4, anim: (t) => { const b = enter(t); return pose({ lean: [1.05 * b, 0, sin(t * 2.4) * 0.1 * b], hipL: [-1.05 * b, 0, 0], hipR: [0.3 * b, 0, 0], sh: [0, 0, mix(0.2, 1.55, b)], el: [0, 0, 0], head: [-0.85 * b, 0, 0] }); } },
  butterfly: { secs: 3.4, anim: (t) => { const b = enter(t); const f = sin(t * 5) * 0.16; return pose({ y: mix(STAND_Y, 0.11, b), hip: [-1.35 * b, 0.55 * b, (0.95 + f) * b], kn: [2.2 * b, 0, 0], sh: [-0.5 * b, 0, 0.25], el: [-0.5, -0.4, 0] }); } },
  cat: { secs: 3.4, anim: (t) => { const b = enter(t); return pose({ y: mix(STAND_Y, 0.3, b), lean: [1.4 * b, 0, 0], hip: [-1.4 * b, 0, 0.1], kn: [1.45 * b, 0, 0], ft: [0.9 * b, 0, 0], sh: [-1.45 * b, 0, 0.1], el: [0, 0, 0], spine: [sin(t * 2.4) * 0.16 * b, 0, 0], head: [(-1.05 + sin(t * 2.4) * 0.2) * b, 0, 0] }); } },
  toes: { secs: 3.2, anim: (t) => { const b = enter(t, 0.8); return pose({ y: mix(STAND_Y, 0.1, b), hip: [-1.55 * b, 0, 0.12], spine: [0.75 * b, 0, 0], sh: [-1.75 * b, 0, 0.05], el: [-0.05, 0, 0], head: [-0.3 * b, 0, 0], ft: [-0.2 * b, 0, 0] }); } },
  jump: { secs: 2.7, anim: (t) => { const s = sin(t * 7); const u = max(0, s); return pose({ y: STAND_Y + u * 0.3 - max(0, -s) * 0.09, hip: [-max(0, -s) * 0.7, 0, 0.05], kn: [max(0, -s) * 1.2 + u * 0.3, 0, 0], sh: [0, 0, mix(0.4, 2.8, u)], el: [0, 0, 0], ft: [u * 0.6, 0, 0] }); } },
  frog: { secs: 3, anim: (t) => { const u = max(0, sin(t * 5.5)); const k = 1 - u; const b = enter(t, 0.3); return pose({ y: mix(STAND_Y, 0.18 + u * 0.36, b), hip: [-1.7 * k * b, 0.35, 0.65 * b], kn: [2.0 * k * b, 0, 0], sh: [mix(-0.7, -2.5, u) * b, 0, 0.1], el: [0, 0, 0], ft: [u * 0.7, 0, 0] }); } },
  crab: { secs: 3.4, anim: (t) => { const b = enter(t); const s = sin(t * 8); return pose({ y: mix(STAND_Y, 0.25, b), dx: sin(t * 1.9) * 0.28 * b, hip: [-1.1 * b, 0.4 * b, (0.75 + s * 0.12) * b], kn: [1.75 * b, 0, 0], sh: [0, 0, mix(0.2, 1.35, b)], elL: [0, 0, (1.4 + s * 0.2) * b], elR: [0, 0, (-1.4 + s * 0.2) * b] }); } },
  hoop: { secs: 3.6, prop: 'hoop', anim: (t) => pose({ dx: cos(t * 8) * 0.045, dz: sin(t * 8) * 0.045, lean: [sin(t * 8) * 0.07, 0, cos(t * 8) * 0.07], spine: [-sin(t * 8) * 0.09, 0, -cos(t * 8) * 0.09], sh: [0, 0, 1.5], el: [0, 0, 1.0], hip: [0, 0, 0.1] }) },
  kick: { secs: 2.8, anim: (t) => { const c = t % 1.4; const k = ease((c - 0.35) * 6) * (1 - ease((c - 0.75) * 4)); const left = floor(t / 1.4) % 2 === 0; const up: V3 = [-1.6 * k, 0, 0]; const dn: V3 = [0.05, 0, 0]; return pose({ sh: [-0.9, 0, 0.1], el: [-1.6, -0.3, 0], lean: [-0.18 * k, 0, 0], hipL: left ? up : dn, hipR: left ? dn : up, knL: [left ? 0.25 : 0.12, 0, 0], knR: [left ? 0.12 : 0.25, 0, 0] }); } },
};

// ── 춤 동작. b는 박자 ──────────────────────────
export type Move = (b: number, size: number, seed: number) => Pose;
const pulse = (b: number) => abs(sin(b * PI));
export const MOVES: Record<string, Move> = {
  bounce: (b, s) => pose({ y: STAND_Y + pulse(b) * 0.09 * s - 0.01, sh: [-0.4, 0, 0.35 + pulse(b) * 0.3 * s], el: [-1.3, 0, 0], ft: [pulse(b) * 0.5, 0, 0], head: [0, 0, sin(b * PI) * 0.08] }),
  clap: (b, s) => { const k = pulse(b); return pose({ y: STAND_Y - (1 - k) * 0.02, sh: [-1.3 - 0.4 * sin(b * PI / 2) * s, 0, 0.1], el: [-0.65, -0.2 - (1 - k) * 0.45, 0], lean: [0, 0, sin(b * PI / 2) * 0.12 * s] }); },
  arms: (b, s) => pose({ shL: [0, 0, 2.5 + sin(b * PI) * 0.45 * s], shR: [0, 0, -2.5 + sin(b * PI) * 0.45 * s], el: [0, 0, 0], lean: [0, 0, sin(b * PI) * -0.1 * s], y: STAND_Y - 0.02 + pulse(b * 2) * 0.02 }),
  hips: (b, s) => pose({ dx: sin(b * PI) * 0.055 * s, lean: [0, 0, sin(b * PI) * 0.17 * s], spine: [0, 0, -sin(b * PI) * 0.26 * s], sh: [0, 0, 0.7], el: [-0.2, 0, -1.6], hipL: [-0.12, 0, 0.08 - sin(b * PI) * 0.12], hipR: [-0.12, 0, -0.08 - sin(b * PI) * 0.12], kn: [0.24, 0, 0], y: STAND_Y - 0.012 }),
  spin: (b, s) => pose({ lean: [0, (b % 8) * PI / 2, 0], sh: [0, 0, 1.4 + 0.2 * s], el: [0, 0, 0.2], y: STAND_Y + pulse(b) * 0.03 }),
  rabbit: (b, s) => pose({ y: STAND_Y + pulse(b) * 0.12 * s, sh: [0, 0, 2.75], el: [0, 0, 0.1 + pulse(b) * 0.35], hip: [-pulse(b) * 0.25, 0, 0.06], kn: [pulse(b) * 0.6, 0, 0], ft: [pulse(b) * 0.5, 0, 0], head: [0, 0, sin(b * PI / 2) * 0.14] }),
  robot: (b) => { const k = floor(b) % 4; const j = [0, 0.35, 0, -0.35][k]; return pose({ spine: [0, j, 0], head: [0, -j * 1.3, 0], shL: [k % 2 ? -1.55 : 0, 0, 0.35], shR: [k % 2 ? 0 : -1.55, 0, -0.35], elL: [-1.55, 0, 0], elR: [-1.55, 0, 0], hipL: [k === 1 ? -0.5 : 0, 0, 0], knL: [k === 1 ? 0.9 : 0, 0, 0], hipR: [k === 3 ? -0.5 : 0, 0, 0], knR: [k === 3 ? 0.9 : 0, 0, 0] }); },
  plane: (b, s) => pose({ sh: [0, 0, 1.55], el: [0, 0, 0], lean: [0.12, sin(b * PI / 4) * 0.7, sin(b * PI / 2) * 0.24 * s], y: STAND_Y - 0.02 + pulse(b) * 0.03, hipL: [-max(0, sin(b * PI)) * 0.4, 0, 0], knL: [max(0, sin(b * PI)) * 0.7, 0, 0], hipR: [-max(0, -sin(b * PI)) * 0.4, 0, 0], knR: [max(0, -sin(b * PI)) * 0.7, 0, 0] }),
  // 아래 둘은 자리까지 함께 움직인다 (dance.ts)
  circle: (b) => { const p = ANIMS.walk(b * PI, { seed: 0, beat: b }); const q = pose({ sh: [0, 0, 1.25 + pulse(b) * 0.1], el: [0, 0, 0] }); const a = HEAD + JOINTS.indexOf('shL') * 3; p.set(q.subarray(a, a + 12), a); return p; },
  train: (b) => { const p = ANIMS.walk(b * PI, { seed: 0, beat: b }); const c = sin(b * PI) * 0.35; const q = pose({ sh: [-1.0 + c, 0, 0.05], el: [-0.75 - c, 0, 0] }); const a = HEAD + JOINTS.indexOf('shL') * 3; p.set(q.subarray(a, a + 12), a); return p; },
};
export const SOLO_MOVES = ['bounce', 'clap', 'arms', 'hips', 'spin', 'rabbit', 'robot', 'plane'];
