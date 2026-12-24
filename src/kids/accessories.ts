// 안경, 머리핀, 귀걸이, 목에 거는 것, 등에 메는 것, 손에 끼는 것
import * as THREE from 'three';
import { ball, Mason, pill, ring, shape, tube, type V3 } from '../world/mason';
import { bow, cone, flower, headStrap, HEAD_Y, HEART, MOON, STAR, TAU, WING, type Parts } from './tailor';

export const KINDS = ['glasses', 'pin', 'ear', 'neck', 'back', 'hand'] as const;
export type Kind = (typeof KINDS)[number];
export type Acc = Partial<Record<Kind, string>>;

/** 점을 이어 만든 안경테 */
const rim = (key: string, at: (a: number) => [number, number]) => shape(`rim-${key}`, () => {
  const pts = Array.from({ length: 40 }, (_, i) => { const [x, y] = at((i / 40) * TAU); return new THREE.Vector3(x, y, 0); });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 60, 0.008, 8, true);
});
const RIMS: Record<string, (a: number) => [number, number]> = {
  square: (a) => { const k = 0.058 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.75; return [Math.cos(a) * k, Math.sin(a) * k * 0.86]; },
  heart: (a) => [0.0041 * 16 * Math.sin(a) ** 3, 0.0041 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) + 0.006],
  star: (a) => { const k = 0.061 + 0.016 * Math.cos(5 * (a - Math.PI / 2)); return [Math.cos(a) * k, Math.sin(a) * k]; },
  flower: (a) => { const k = 0.061 + 0.008 * Math.cos(6 * a); return [Math.cos(a) * k, Math.sin(a) * k]; },
  cat: (a) => [Math.cos(a) * 0.066, Math.sin(a) * 0.044 + Math.max(0, Math.cos(a)) ** 3 * 0.026],
};
const lens = (m: Mason, c: string, s: number, k: V3) => m.put(ball(18), c, [s * 0.088, HEAD_Y + 0.004, 0.262], { scale: k, rot: [0, s * 0.3, 0] });
const frames = (m: Mason, geo: THREE.BufferGeometry, c: string, size = 1, c2 = c) => {
  for (const s of [1, -1]) m.put(geo, s > 0 ? c : c2, [s * 0.088, HEAD_Y + 0.004, 0.27], { rot: [0, s * 0.3, 0], scale: [s * size, size, 1] });
  m.put(tube(0.006, 0.006, 0.05, 8), c, [0, HEAD_Y + 0.008, 0.283], { rot: [0, 0, Math.PI / 2] });
  for (const s of [1, -1]) m.put(ring(0.283, 0.006, 1), c, [0, HEAD_Y + 0.008, -0.004], { rot: [Math.PI / 2, 0, s > 0 ? 0 : Math.PI - 1] });
};
type Put = (p: Parts) => void;
/** 머리핀 자리: 이마 옆. 모자를 쓰면 아래로 내린다. */
type Pin = (m: Mason, at: V3, rot: V3) => void;

const PINS: Record<string, Pin> = {
  bow: (m, a, r) => bow(m, '#ef4b5e', a, 1.7, r),
  skybow: (m, a, r) => bow(m, '#6fb8f0', a, 1.7, r, '#ffffff'),
  flower: (m, a, r) => flower(m, '#ffffff', a, 0.055, r),
  pinkflower: (m, a, r) => flower(m, '#ff8fb2', a, 0.055, r, '#fff3b0', 6),
  sunflower: (m, a, r) => flower(m, '#ffc42e', a, 0.062, r, '#7a4a2a', 9),
  star: (m, a, r) => m.put(STAR(), '#ffd23e', a, { scale: 0.036, rot: r }),
  heart: (m, a, r) => m.put(HEART(), '#ff5f8f', a, { scale: 0.034, rot: r }),
  moon: (m, a, r) => m.put(MOON(), '#ffe07a', a, { scale: 0.034, rot: r }),
  berry: (m, a, r) => { m.put(ball(14), '#f0485c', a, { scale: [0.036, 0.04, 0.02], rot: r }); m.put(ball(10), '#5fb85a', [a[0], a[1] + 0.034, a[2]], { scale: [0.03, 0.01, 0.016], rot: r }); },
  carrot: (m, a, r) => { m.put(cone(0.024, 0.08, 12), '#ff8a3a', a, { rot: [Math.PI + r[0], r[1], r[2] + 0.5] }); for (const k of [-1, 0, 1]) m.put(ball(8), '#5fb85a', [a[0] + 0.02 + k * 0.011, a[1] + 0.045, a[2]], { scale: [0.008, 0.024, 0.008], rot: [0, 0, k * -0.4] }); },
  butterfly: (m, a, r) => { for (const s of [1, -1]) { m.put(ball(14), '#8f7be8', [a[0] + s * 0.027, a[1] + 0.012, a[2]], { scale: [0.028, 0.03, 0.01], rot: [r[0], r[1], s * -0.5] }); m.put(ball(12), '#ff9cc8', [a[0] + s * 0.021, a[1] - 0.022, a[2]], { scale: [0.02, 0.02, 0.01], rot: r }); } m.put(pill(0.007, 0.04), '#4b3a78', a, { rot: r }); },
  bunny: (m, a, r) => { m.put(ball(16), '#ffffff', a, { scale: [0.038, 0.034, 0.02], rot: r }); for (const s of [1, -1]) { m.put(ball(12), '#ffffff', [a[0] + s * 0.016, a[1] + 0.048, a[2] - 0.004], { scale: [0.011, 0.03, 0.01], rot: r }); m.put(ball(6), '#33241f', [a[0] + s * 0.013, a[1] + 0.004, a[2] + 0.019], { scale: 0.005 }); } },
  clips: (m, a, r) => { for (const [i, c] of ['#ff8fb2', '#ffd23e', '#6fc8f0'].entries()) m.put(pill(0.009, 0.05), c, [a[0] + i * 0.012, a[1] - i * 0.026, a[2] - i * 0.006], { rot: [r[0], r[1], 1.2] }); },
  rainbow: (m, a, r) => { ['#ef5b5b', '#ffd23e', '#4f9be8'].forEach((c, i) => m.put(ring(0.043 - i * 0.013, 0.007, Math.PI), c, a, { rot: r })); },
};
/** 양쪽에 다는 핀과 띠 */
const BANDS: Record<string, (m: Mason) => void> = {
  twobows: (m) => { for (const s of [1, -1]) bow(m, '#ff7fae', [s * 0.215, HEAD_Y + 0.165, 0.125], 1.35, [-0.45, s * 0.85, 0]); },
  twostars: (m) => { for (const s of [1, -1]) m.put(STAR(), '#ffd23e', [s * 0.215, HEAD_Y + 0.16, 0.13], { scale: 0.03, rot: [-0.45, s * 0.85, 0] }); },
  pearls: (m) => { for (let i = -7; i <= 7; i++) { const a = i * 0.21; m.put(ball(10), '#fff6ea', [Math.sin(a) * 0.302, HEAD_Y + 0.028 + Math.cos(a) * 0.292, 0.03], { scale: 0.021 }); } },
  ribbonband: (m) => { m.put(ring(0.294, 0.016, Math.PI), '#ffffff', [0, HEAD_Y + 0.02, 0.035], { rot: [-0.15, 0, 0], scale: [1.02, 1, 1.6] }); bow(m, '#ff6f91', [0.155, HEAD_Y + 0.265, 0.075], 2, [-0.3, 0.2, -0.5]); },
  beads: (m) => { for (let i = -6; i <= 6; i++) { const a = i * 0.24; m.put(ball(10), ['#ef5b5b', '#ffd23e', '#5fc27a', '#4f9be8', '#b08be0'][(i + 10) % 5], [Math.sin(a) * 0.302, HEAD_Y + 0.028 + Math.cos(a) * 0.292, 0.03], { scale: 0.026 }); } },
};

/** 등에 붙는 날개. 양쪽으로 펼친다. */
const wings = (p: Parts, c: string, size: V3, y = 0.17, edge?: string) => { for (const s of [1, -1]) { p.spine.put(WING(), c, [s * 0.03, y, -0.17], { scale: [size[0] * s, size[1], size[2]], rot: [0, s * 0.38, 0] }); if (edge) p.spine.put(WING(), edge, [s * 0.04, y + 0.01, -0.185], { scale: [size[0] * s * 0.62, size[1] * 0.62, size[2]], rot: [0, s * 0.38, 0] }); } };
const straps = (p: Parts, c: string) => { for (const s of [1, -1]) p.spine.put(ring(0.115, 0.013, Math.PI), c, [s * 0.088, 0.16, -0.01], { rot: [0, Math.PI / 2, 0], scale: [1.25, 1.08, 1] }); };
const balloon = (p: Parts, c: string, body: THREE.BufferGeometry, k: V3) => { p.spine.put(pill(0.0035, 0.62), '#ffffff', [0.13, 0.55, -0.2], { rot: [0.05, 0, -0.08] }); p.spine.put(body, c, [0.16, 0.98, -0.21], { scale: k }); };

/** tag는 등 이름표를 뒤로 내는 거리. 0이면 가려지지 않는다. */
const BACKS: Record<string, { tag: number; put: Put }> = {
  bag: { tag: -0.135, put: (p) => { p.spine.box(0.23, 0.24, 0.1, '#4c9fe0', [0, 0.14, -0.185], 0.045); p.spine.box(0.16, 0.1, 0.03, '#ffd23e', [0, 0.1, -0.24], 0.014); straps(p, '#2f72b0'); } },
  redbag: { tag: -0.14, put: (p) => { p.spine.box(0.22, 0.25, 0.11, '#e2434f', [0, 0.14, -0.185], 0.03); p.spine.box(0.225, 0.13, 0.02, '#c23540', [0, 0.205, -0.245], 0.01); for (const s of [1, -1]) p.spine.put(ball(8), '#ffd23e', [s * 0.05, 0.14, -0.257], { scale: 0.012 }); straps(p, '#b8303b'); } },
  bunnybag: { tag: -0.14, put: (p) => { p.spine.put(ball(24), '#ffffff', [0, 0.14, -0.185], { scale: [0.125, 0.12, 0.07] }); for (const s of [1, -1]) { p.spine.put(ball(16), '#ffffff', [s * 0.05, 0.31, -0.185], { scale: [0.028, 0.08, 0.022] }); p.spine.put(ball(12), '#ffb0c6', [s * 0.05, 0.31, -0.2], { scale: [0.015, 0.055, 0.012] }); } straps(p, '#ff9cbc'); } },
  bearbag: { tag: -0.14, put: (p) => { p.spine.put(ball(24), '#b9824f', [0, 0.14, -0.185], { scale: [0.125, 0.12, 0.07] }); for (const s of [1, -1]) p.spine.put(ball(16), '#b9824f', [s * 0.085, 0.24, -0.185], { scale: [0.04, 0.04, 0.026] }); straps(p, '#8a5a34'); } },
  starbag: { tag: -0.13, put: (p) => { p.spine.put(STAR(0.6), '#ffd23e', [0, 0.14, -0.19], { scale: [0.145, 0.145, 0.07] }); straps(p, '#e8a51e'); } },
  angel: { tag: -0.01, put: (p) => wings(p, '#ffffff', [0.19, 0.17, 0.12], 0.17, '#f1f4fb') },
  butterfly: { tag: -0.01, put: (p) => { for (const s of [1, -1]) { for (const [x, y, rx, ry, c, z] of [[0.16, 0.25, 0.15, 0.13, '#8f7be8', 0], [0.17, 0.26, 0.09, 0.075, '#ffd0ea', -0.01], [0.125, 0.06, 0.1, 0.09, '#6fc8f0', 0], [0.13, 0.055, 0.055, 0.05, '#fff3b0', -0.01]] as const) p.spine.put(ball(20), c, [s * x, y, -0.175 + z - x * 0.22], { scale: [rx, ry, 0.012], rot: [0, s * 0.3, s * 0.35] }); } } },
  fairywings: { tag: -0.01, put: (p) => { for (const s of [1, -1]) for (const [y, r, t, c] of [[0.27, 0.17, 0.6, '#c8f4e4'], [0.17, 0.14, 0.05, '#d9e8ff'], [0.08, 0.1, -0.45, '#ffd9f0']] as const) p.spine.put(ball(20), c, [s * (0.05 + r * 0.8 * Math.cos(t)), y + r * 0.6 * Math.sin(t), -0.19], { scale: [r, r * 0.34, 0.01], rot: [0, s * 0.3, s * t] }); } },
  dragonwings: { tag: -0.01, put: (p) => { for (const s of [1, -1]) { for (let i = 0; i < 4; i++) p.spine.put(cone(0.06, 0.26 - i * 0.03, 4), i % 2 ? '#4fb088' : '#62c79c', [s * (0.1 + i * 0.045), 0.29 - i * 0.045, -0.18 - i * 0.012], { rot: [0, 0, s * (-0.9 - i * 0.32)], scale: [1, 1, 0.16] }); p.spine.put(pill(0.013, 0.2), '#3a8a68', [s * 0.12, 0.29, -0.175], { rot: [0, 0, s * -0.95] }); } } },
  cape: { tag: -0.075, put: (p) => { for (let i = -3; i <= 3; i++) p.spine.box(0.062, 0.4, 0.013, i % 2 ? '#d8323e' : '#e8434e', [i * 0.05, 0.075, -0.19 - Math.cos(i * 0.45) * 0.012], 0.005, [0.17, i * -0.1, i * 0.045]); p.spine.put(ring(0.104, 0.018), '#d8323e', [0, 0.27, -0.004], { rot: [Math.PI / 2, 0, 0] }); p.spine.put(ball(10), '#ffd23e', [0, 0.258, 0.112], { scale: 0.02 }); } },
  starcape: { tag: -0.075, put: (p) => { for (let i = -3; i <= 3; i++) p.spine.box(0.062, 0.42, 0.013, i % 2 ? '#3a3f8f' : '#444aa3', [i * 0.05, 0.065, -0.19 - Math.cos(i * 0.45) * 0.012], 0.005, [0.17, i * -0.1, i * 0.045]); for (const [x, y] of [[-0.1, 0.02], [0.09, 0.0], [0, -0.06], [-0.13, -0.09], [0.13, -0.1]]) p.spine.put(STAR(), '#ffe07a', [x, y, -0.225 + y * 0.17], { scale: 0.018, rot: [0.17, 0, x * 5] }); p.spine.put(ring(0.104, 0.018), '#ffe07a', [0, 0.27, -0.004], { rot: [Math.PI / 2, 0, 0] }); } },
  shell: { tag: -0.16, put: (p) => { p.spine.put(ball(24), '#5aa35c', [0, 0.13, -0.15], { scale: [0.17, 0.18, 0.1] }); p.spine.put(ring(0.162, 0.02), '#e9d9a0', [0, 0.13, -0.14], { scale: [1.03, 1.1, 1] }); for (const [x, y] of [[0.1, 0.22], [-0.1, 0.22], [0.12, 0.09], [-0.12, 0.09], [0, 0.0]]) p.spine.put(ball(10), '#7cc27a', [x, y, -0.215], { scale: [0.036, 0.036, 0.016] }); straps(p, '#8a6a3c'); } },
  rocket: { tag: -0.17, put: (p) => { for (const s of [1, -1]) { p.spine.put(pill(0.05, 0.15), '#e4e9f2', [s * 0.065, 0.14, -0.2]); p.spine.put(cone(0.05, 0.08, 16), '#ef4b4b', [s * 0.065, 0.29, -0.2]); p.spine.put(cone(0.036, 0.08, 12), '#ffb03a', [s * 0.065, -0.005, -0.2], { rot: [Math.PI, 0, 0] }); } straps(p, '#6c7688'); } },
  guitar: { tag: -0.006, put: (p) => { p.spine.put(ball(20), '#d98a3c', [-0.07, 0.03, -0.21], { scale: [0.095, 0.085, 0.032], rot: [0, 0, -0.5] }); p.spine.put(ball(20), '#d98a3c', [-0.02, 0.12, -0.21], { scale: [0.07, 0.065, 0.03], rot: [0, 0, -0.5] }); p.spine.put(ball(14), '#4a2f1c', [-0.05, 0.07, -0.238], { scale: [0.026, 0.026, 0.008] }); p.spine.box(0.026, 0.3, 0.018, '#7a4a2a', [0.09, 0.3, -0.215], 0.006, [0, 0, -0.5]); p.spine.box(0.045, 0.07, 0.02, '#4a2f1c', [0.17, 0.445, -0.215], 0.008, [0, 0, -0.5]); } },
  balloon: { tag: -0.006, put: (p) => balloon(p, '#ff5f6f', ball(24), [0.12, 0.145, 0.12]) },
  heartballoon: { tag: -0.006, put: (p) => balloon(p, '#ff7fae', HEART(0.6), [0.13, 0.13, 0.12]) },
};

const EARS: Record<string, (m: Mason, at: V3, s: number) => void> = {
  pearl: (m, a) => m.put(ball(12), '#fff6ea', a, { scale: 0.022 }),
  star: (m, a, s) => m.put(STAR(), '#ffd23e', a, { scale: 0.026, rot: [0, s * 0.7, 0] }),
  heart: (m, a, s) => m.put(HEART(), '#ff5f8f', a, { scale: 0.026, rot: [0, s * 0.7, 0] }),
  berry: (m, a) => { m.put(ball(12), '#f0485c', a, { scale: [0.022, 0.027, 0.022] }); m.put(ball(8), '#5fb85a', [a[0], a[1] + 0.024, a[2]], { scale: [0.02, 0.008, 0.02] }); },
  hoop: (m, a) => m.put(ring(0.032, 0.006), '#ffcf4a', [a[0], a[1] - 0.012, a[2]], { rot: [0, 0.5, 0] }),
  flower: (m, a, s) => flower(m, s > 0 ? '#ff8fb2' : '#ff8fb2', [a[0], a[1] + 0.11, a[2] + 0.02], 0.052, [0, s * 0.8, 0]),
  earmuffs: (m, _a, s) => { m.put(ball(18), '#ffb0c6', [s * 0.305, HEAD_Y - 0.03, -0.005], { scale: [0.05, 0.085, 0.085] }); if (s > 0) m.put(ring(0.302, 0.013, Math.PI), '#ffffff', [0, HEAD_Y, -0.01]); },
};

const around = (p: Parts, c: string, r = 0.1, t = 0.016, y = 0.27) => p.spine.put(ring(r, t), c, [0, y, 0.004], { rot: [Math.PI / 2 + 0.12, 0, 0] });
const beads = (p: Parts, cs: string[], n: number, size: number, r = 0.105) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.spine.put(ball(10), cs[i % cs.length], [Math.sin(a) * r, 0.268 - Math.max(0, Math.cos(a)) * 0.02, Math.cos(a) * r * 1.08 + 0.006], { scale: size }); } };
const NECKS: Record<string, Put> = {
  scarf: (p) => { p.spine.put(ring(0.105, 0.038), '#e8505a', [0, 0.288, 0.005], { rot: [Math.PI / 2, 0, 0] }); p.spine.put(pill(0.03, 0.1), '#e8505a', [0.085, 0.2, 0.145], { rot: [-0.1, 0, 0.12] }); },
  stripescarf: (p) => { p.spine.put(ring(0.105, 0.038), '#ffffff', [0, 0.288, 0.005], { rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; p.spine.put(ball(12), '#4f9be8', [Math.sin(a) * 0.105, 0.288, 0.005 + Math.cos(a) * 0.105], { scale: [0.02, 0.041, 0.041], rot: [0, a, 0] }); } p.spine.put(pill(0.03, 0.1), '#4f9be8', [-0.085, 0.2, 0.145], { rot: [-0.1, 0, -0.12] }); },
  bowtie: (p) => bow(p.spine, '#e23d5a', [0, 0.252, 0.142], 1.6),
  dotbow: (p) => { bow(p.spine, '#3f6fd0', [0, 0.252, 0.142], 1.9, [0, 0, 0], '#ffd23e'); for (const s of [1, -1]) p.spine.put(ball(8), '#ffffff', [s * 0.07, 0.256, 0.162], { scale: 0.008 }); },
  bandana: (p) => { around(p, '#ef5b4c', 0.1, 0.022); p.spine.put(cone(0.075, 0.075, 4), '#ef5b4c', [0, 0.228, 0.118], { rot: [Math.PI - 0.25, Math.PI / 4, 0], scale: [1, 1, 0.35] }); },
  pearls: (p) => beads(p, ['#fff6ea'], 18, 0.019),
  candy: (p) => beads(p, ['#ff8fb2', '#ffd23e', '#7fd0a0', '#7cc0f0', '#b79bf0'], 15, 0.024),
  star: (p) => { around(p, '#ffcf4a', 0.104, 0.006); p.spine.put(STAR(), '#ffd23e', [0, 0.234, 0.146], { scale: 0.028, rot: [-0.15, 0, 0] }); },
  heart: (p) => { around(p, '#e6ecf5', 0.104, 0.006); p.spine.put(HEART(), '#ff5f8f', [0, 0.236, 0.146], { scale: 0.027, rot: [-0.15, 0, 0] }); },
  bell: (p) => { around(p, '#e23d3d', 0.1, 0.016); p.spine.put(ball(16), '#ffcf3a', [0, 0.24, 0.135], { scale: 0.032 }); p.spine.box(0.034, 0.006, 0.012, '#8a5a1c', [0, 0.232, 0.162], 0.002); },
  medal: (p) => { for (const s of [1, -1]) p.spine.box(0.02, 0.09, 0.008, s > 0 ? '#e23d3d' : '#3f6fd0', [s * 0.034, 0.25, 0.125], 0.003, [-0.3, 0, s * -0.55]); p.spine.put(tube(0.036, 0.036, 0.012, 24), '#ffcf3a', [0, 0.212, 0.172], { rot: [Math.PI / 2, 0, 0] }); p.spine.put(STAR(), '#fff0a8', [0, 0.212, 0.18], { scale: 0.015 }); },
  lei: (p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; flower(p.spine, ['#ff8fb2', '#ffffff', '#ffc42e'][i % 3], [Math.sin(a) * 0.118, 0.262 - Math.max(0, Math.cos(a)) * 0.02, Math.cos(a) * 0.125], 0.04, [-0.4, a, 0], i % 3 === 2 ? '#ffffff' : '#ffd23e'); } },
  frill: (p) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.spine.put(ball(12), i % 2 ? '#ffffff' : '#f0f4ff', [Math.sin(a) * 0.115, 0.268, Math.cos(a) * 0.11], { scale: [0.04, 0.015, 0.046], rot: [0.35, a, 0] }); } bow(p.spine, '#ff8fb2', [0, 0.245, 0.15], 1); },
  camera: (p) => { around(p, '#4a3a2e', 0.106, 0.008); p.spine.box(0.085, 0.055, 0.04, '#3a3f4c', [0, 0.025, 0.18], 0.01); p.spine.put(tube(0.023, 0.023, 0.03, 18), '#9fc8e0', [0, 0.025, 0.205], { rot: [Math.PI / 2, 0, 0] }); p.spine.put(ball(8), '#e23d3d', [0.028, 0.055, 0.18], { scale: 0.008 }); for (const s of [1, -1]) p.spine.box(0.008, 0.19, 0.005, '#4a3a2e', [s * 0.108, 0.14, 0.115], 0.002, [-0.2, s * 0.8, s * 0.25]); },
};

const mitts = (p: Parts, c: string, trim: string) => { for (const [j, s] of [['elL', -1], ['elR', 1]] as const) { p[j].put(ball(16), c, [0, -0.132, 0.004], { scale: [0.054, 0.058, 0.054] }); p[j].put(ball(12), c, [s * 0.04, -0.118, 0.02], { scale: [0.022, 0.03, 0.022] }); p[j].put(ring(0.046, 0.015), trim, [0, -0.09, 0], { rot: [Math.PI / 2, 0, 0] }); } };
const wrist = (p: Parts, cs: string[], size: number) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.elL.put(ball(8), cs[i % cs.length], [Math.sin(a) * 0.052, -0.088, Math.cos(a) * 0.052], { scale: size }); } };
/** 왼손에 쥔 것. 손은 팔꿈치에서 13cm 아래에 있다. */
const HAND: V3 = [0, -0.15, 0.045];
const HANDS: Record<string, Put> = {
  bracelet: (p) => wrist(p, ['#ff8fb2', '#ffd23e', '#7fd0a0', '#7cc0f0', '#b79bf0'], 0.015),
  pearlwrist: (p) => wrist(p, ['#fff6ea'], 0.014),
  watch: (p) => { p.elL.put(ring(0.05, 0.011), '#3f9be0', [0, -0.09, 0], { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.4] }); p.elL.put(tube(0.026, 0.026, 0.014, 20), '#ffffff', [0.055, -0.09, 0.006], { rot: [0, 0, Math.PI / 2] }); p.elL.put(ring(0.026, 0.006), '#ffd23e', [0.06, -0.09, 0.006], { rot: [0, Math.PI / 2, 0] }); },
  mittens: (p) => mitts(p, '#ef5b6c', '#ffffff'),
  bluemittens: (p) => mitts(p, '#5a9be0', '#fff3b0'),
  paws: (p) => { mitts(p, '#c98d5a', '#e8b98a'); for (const j of ['elL', 'elR'] as const) { p[j].put(ball(10), '#ffb9c8', [0, -0.142, 0.054], { scale: [0.022, 0.018, 0.01] }); for (const x of [-0.022, 0, 0.022]) p[j].put(ball(8), '#ffb9c8', [x, -0.112 + Math.abs(x) * -0.2, 0.054], { scale: 0.009 }); } },
  whitegloves: (p) => mitts(p, '#ffffff', '#e8edf5'),
  wand: (p) => { p.elL.put(tube(0.008, 0.008, 0.26, 10), '#ffffff', [HAND[0], HAND[1], HAND[2] + 0.1], { rot: [Math.PI / 2 - 0.5, 0, 0] }); p.elL.put(STAR(), '#ffd23e', [0, HAND[1] + 0.075, HAND[2] + 0.235], { scale: 0.055, rot: [-0.3, 0, 0] }); },
  lollipop: (p) => { p.elL.put(tube(0.007, 0.007, 0.2, 10), '#ffffff', [0, HAND[1] + 0.02, HAND[2] + 0.06], { rot: [0.7, 0, 0] }); const a: V3 = [0, HAND[1] + 0.115, HAND[2] + 0.14]; p.elL.put(tube(0.055, 0.055, 0.02, 24), '#ff8fb2', a, { rot: [Math.PI / 2 - 0.2, 0, 0] }); for (const [r, c] of [[0.04, '#ffffff'], [0.02, '#ffffff']] as const) p.elL.put(ring(r, 0.006), c, [0, a[1] + 0.002, a[2] + 0.011], { rot: [-0.2, 0, 0] }); },
  teddy: (p) => { const [x, y, z] = [0, HAND[1] - 0.02, HAND[2] + 0.07]; p.elL.put(ball(16), '#c08a55', [x, y - 0.03, z], { scale: [0.05, 0.055, 0.042] }); p.elL.put(ball(16), '#c08a55', [x, y + 0.052, z], { scale: 0.045 }); for (const s of [1, -1]) { p.elL.put(ball(10), '#c08a55', [s * 0.034, y + 0.09, z], { scale: 0.017 }); p.elL.put(ball(10), '#a87543', [s * 0.045, y - 0.015, z + 0.012], { scale: 0.019 }); p.elL.put(ball(10), '#a87543', [s * 0.028, y - 0.078, z + 0.018], { scale: 0.022 }); p.elL.put(ball(6), '#33241f', [s * 0.016, y + 0.06, z + 0.042], { scale: 0.006 }); } p.elL.put(ball(10), '#f0d2ae', [x, y + 0.042, z + 0.038], { scale: [0.02, 0.016, 0.014] }); bow(p.elL, '#ef4b5e', [0, y + 0.012, z + 0.045], 0.7); },
  bouquet: (p) => { p.elL.put(cone(0.045, 0.13, 16), '#ffffff', [0, HAND[1] - 0.01, HAND[2] + 0.06], { rot: [Math.PI + 0.6, 0, 0] }); for (const [i, c] of ['#ff8fb2', '#ffd23e', '#ffffff', '#b79bf0', '#ff6f6f'].entries()) flower(p.elL, c, [Math.sin(i * 1.4) * 0.032 * (i ? 1 : 0), HAND[1] + 0.062 + Math.cos(i * 1.4) * 0.016, HAND[2] + 0.115], 0.034, [-0.5, 0, 0], c === '#ffd23e' ? '#7a4a2a' : '#ffd23e'); },
  flag: (p) => { p.elL.put(tube(0.007, 0.007, 0.3, 10), '#c9a06a', [0, HAND[1] + 0.05, HAND[2] + 0.02], { rot: [0.25, 0, 0] }); p.elL.box(0.13, 0.085, 0.008, '#ffffff', [0.068, HAND[1] + 0.155, HAND[2] + 0.047], 0.003, [0.25, 0, 0]); p.elL.put(HEART(), '#ef4b5e', [0.068, HAND[1] + 0.155, HAND[2] + 0.052], { scale: [0.024, 0.024, 0.01], rot: [0.25, 0, 0] }); },
  icecream: (p) => { p.elL.put(cone(0.03, 0.09, 14), '#e0a45c', [0, HAND[1] + 0.0, HAND[2] + 0.06], { rot: [Math.PI + 0.35, 0, 0] }); p.elL.put(ball(16), '#ffd0de', [0, HAND[1] + 0.058, HAND[2] + 0.082], { scale: 0.038 }); p.elL.put(ball(16), '#c8f0d8', [0, HAND[1] + 0.105, HAND[2] + 0.098], { scale: 0.032 }); p.elL.put(ball(8), '#e23c4c', [0, HAND[1] + 0.14, HAND[2] + 0.108], { scale: 0.013 }); },
};

const GLASSES: Record<string, (m: Mason) => void> = {
  round: (m) => { for (const s of [1, -1]) m.put(ring(0.062, 0.008), '#3a4a6b', [s * 0.088, HEAD_Y + 0.004, 0.268], { rot: [0, s * 0.3, 0] }); m.put(tube(0.006, 0.006, 0.05, 8), '#3a4a6b', [0, HEAD_Y + 0.008, 0.281], { rot: [0, 0, Math.PI / 2] }); },
  red: (m) => frames(m, ring(0.064, 0.009), '#e23d4c'),
  gold: (m) => frames(m, ring(0.068, 0.005), '#d9a83a'),
  square: (m) => frames(m, rim('square', RIMS.square), '#2f3444', 1.05),
  mint: (m) => frames(m, rim('square', RIMS.square), '#3fb8a0', 1.05),
  cat: (m) => frames(m, rim('cat', RIMS.cat), '#e8609a', 1.02),
  heart: (m) => frames(m, rim('heart', RIMS.heart), '#ff5f8f', 1.05),
  star: (m) => frames(m, rim('star', RIMS.star), '#ffc42e', 1.02),
  flower: (m) => frames(m, rim('flower', RIMS.flower), '#b08be0', 1.04),
  candy: (m) => frames(m, ring(0.064, 0.011), '#ff8fb2', 1, '#6fc8f0'),
  sun: (m) => { for (const s of [1, -1]) lens(m, '#2b2f3d', s, [0.066, 0.056, 0.018]); frames(m, rim('square', RIMS.square), '#1f2230', 1.1); },
  sunheart: (m) => { for (const s of [1, -1]) m.put(HEART(), '#e8436c', [s * 0.088, HEAD_Y + 0.002, 0.268], { scale: [0.056, 0.054, 0.02], rot: [0, s * 0.3, 0] }); frames(m, rim('heart', RIMS.heart), '#ffffff', 1.1); },
  rainbow: (m) => { for (const s of [1, -1]) { lens(m, '#7a5fd8', s, [0.062, 0.03, 0.017]); m.put(ball(18), '#ff8fb2', [s * 0.088, HEAD_Y + 0.026, 0.262], { scale: [0.056, 0.028, 0.018], rot: [0, s * 0.3, 0] }); m.put(ball(18), '#ffd23e', [s * 0.088, HEAD_Y - 0.02, 0.262], { scale: [0.054, 0.026, 0.018], rot: [0, s * 0.3, 0] }); } frames(m, ring(0.063, 0.008), '#ffffff'); },
  swim: (m) => { headStrap(m, '#3f7fd9', 0.284, 0.012); frames(m, ring(0.062, 0.015), '#3f7fd9'); },
  mask: (m) => { for (const s of [1, -1]) m.put(ring(0.075, 0.018), '#7a4fd0', [s * 0.09, HEAD_Y + 0.004, 0.256], { rot: [0, s * 0.3, 0], scale: [1.12, 0.92, 0.7] }); headStrap(m, '#7a4fd0', 0.284, 0.013); },
};

export const CLOSET: Record<Kind, string[]> = {
  glasses: Object.keys(GLASSES), pin: [...Object.keys(PINS), ...Object.keys(BANDS)], ear: Object.keys(EARS), neck: Object.keys(NECKS), back: Object.keys(BACKS), hand: Object.keys(HANDS),
};
export const backTag = (id: string) => BACKS[id]?.tag ?? -0.006;

export function adorn(p: Parts, on: Acc, covered: boolean) {
  const h = p.head;
  if (on.glasses) (GLASSES[on.glasses] ?? GLASSES.round)(h);
  if (on.pin && PINS[on.pin]) PINS[on.pin](h, covered ? [0.262, HEAD_Y - 0.03, 0.11] : [0.2, HEAD_Y + 0.155, 0.165], covered ? [0, 1.05, 0] : [-0.45, 0.8, -0.15]);
  else if (on.pin && !covered) BANDS[on.pin]?.(h);
  if (on.ear) for (const s of [1, -1]) EARS[on.ear]?.(h, [s * 0.302, HEAD_Y - 0.095, 0.012], s);
  if (on.neck) NECKS[on.neck]?.(p);
  if (on.back) (BACKS[on.back] ?? BACKS.bag).put(p);
  if (on.hand) HANDS[on.hand]?.(p);
}
