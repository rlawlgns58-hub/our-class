// 옷장. 옷 묶음 12벌은 상의·하의·신발·모자로 나뉘어 있어 서로 섞어 입을 수 있다.
// 옷은 관절마다 붙는 조각으로 만들고, 치마는 두 다리를 따라 휘어진다.
import * as THREE from 'three';
import { ball, block, Mason, pill, ring, shape, tube, type V3 } from '../world/mason';
import type { Joint } from './animations';

export type Parts = Record<Joint | 'hips', Mason>;
export type Slot = 'top' | 'bottom' | 'shoes' | 'hat';
export const SLOTS: Slot[] = ['top', 'bottom', 'shoes', 'hat'];

export interface Look {
  hair: string;
  hairColor: string;
  skin: string;
  glasses: boolean;
  bag: boolean;
  top: string;
  bottom: string;
  shoes: string;
  /** 'none'이면 쓰지 않음 */
  hat: string;
  /** 색을 바꾼 자리만 들어 있다. */
  colors: Partial<Record<Slot, string>>;
}

export const HEAD_R = 0.27;
export const HEAD_Y = 0.24;

interface Top { color: string; trim: string; sleeve: 'short' | 'long'; puffy?: boolean; add?: (p: Parts, main: string, trim: string) => void }
interface Bottom { color: string; kind: 'shorts' | 'pants' | 'skirt'; len?: number; flare?: number; leggings?: string; stripe?: string }
interface Shoes { color: string; sole: string; boot?: boolean }
interface Hat { color: string; add: (m: Mason, main: string) => void }
export interface Outfit { id: string; words: RegExp; top: Top; bottom: Bottom; shoes: Shoes; hat?: Hat }

const cap = (theta: number) => shape(`cap${theta}`, () => new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, theta));
const button = (p: Parts, color: string, ys: number[], x = 0) =>
  ys.forEach((y) => p.spine.put(ball(10), color, [x, y, 0.147 - y * 0.05], { scale: [0.012, 0.012, 0.008] }));
const collar = (p: Parts, color: string) => {
  for (const s of [1, -1]) p.spine.put(ball(12), color, [s * 0.045, 0.272, 0.088], { scale: [0.052, 0.018, 0.034], rot: [0.7, 0, s * -0.35] });
};
const dome = (m: Mason, c: string, y = 0.3, r = 0.304, theta = Math.PI * 0.46) => m.put(cap(theta), c, [0, y, -0.03], { scale: [r * 1.04, r, r] });

export const OUTFITS: Outfit[] = [
  { id: 'uniform', words: /원복/,
    top: { color: '#fff6e2', trim: '#2f5fa8', sleeve: 'short', add: (p, _m, trim) => {
      collar(p, trim);
      p.spine.put(ball(10), '#e2483d', [0, 0.25, 0.122], { scale: [0.02, 0.018, 0.014] });
      for (const s of [1, -1]) p.spine.put(ball(12), '#e2483d', [s * 0.035, 0.247, 0.12], { scale: [0.03, 0.019, 0.01], rot: [0, 0, s * 0.35] });
    } },
    bottom: { color: '#2f5fa8', kind: 'shorts' }, shoes: { color: '#ffffff', sole: '#e2483d' },
    hat: { color: '#ffc93a', add: (m, c) => { dome(m, c, 0.33); m.put(tube(0.365, 0.375, 0.02, 32), c, [0, 0.352, -0.045], { rot: [-0.14, 0, 0] }); m.put(ring(0.311, 0.014), '#2f5fa8', [0, 0.372, -0.035], { rot: [Math.PI / 2 - 0.14, 0, 0], scale: [1.03, 1, 1] }); } } },
  { id: 'sport', words: /체육/,
    top: { color: '#ef6a4c', trim: '#ffffff', sleeve: 'long', add: (p, _m, t) => {
      p.spine.put(ring(0.142, 0.012), t, [0, 0.17, 0], { rot: [Math.PI / 2, 0, 0] });
      p.spine.box(0.008, 0.2, 0.006, t, [0, 0.18, 0.14], 0.002, [-0.08, 0, 0]);
    } },
    bottom: { color: '#3d4a66', kind: 'pants', stripe: '#ffffff' }, shoes: { color: '#4cb8e8', sole: '#ffffff' },
    hat: { color: '#ffffff', add: (m, c) => m.put(ring(0.283, 0.02), c, [0, 0.33, -0.02], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.03, 1, 1.5] }) } },
  { id: 'winter', words: /겨울|외투|패딩|잠바/,
    top: { color: '#d8505f', trim: '#fff7ec', sleeve: 'long', puffy: true, add: (p, _m, t) => {
      p.spine.put(ring(0.105, 0.042), '#5bb5a2', [0, 0.292, 0.005], { rot: [Math.PI / 2, 0, 0] });
      p.spine.put(pill(0.032, 0.11), '#5bb5a2', [0.06, 0.2, 0.15], { rot: [-0.1, 0, 0.1] });
      p.elL.put(ring(0.05, 0.018), t, [0, -0.1, 0], { rot: [Math.PI / 2, 0, 0] });
      p.elR.put(ring(0.05, 0.018), t, [0, -0.1, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#4b5b86', kind: 'pants' }, shoes: { color: '#8a5a3c', sole: '#fff7ec', boot: true },
    hat: { color: '#5bb5a2', add: (m, c) => { dome(m, c, 0.29, 0.31, Math.PI * 0.47); m.put(ring(0.302, 0.032), '#fff7ec', [0, 0.315, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.04, 1, 1] }); m.put(ball(16), '#fff7ec', [0, 0.63, -0.03], { scale: 0.062 }); } } },
  { id: 'rain', words: /비옷|우비/,
    top: { color: '#ffd23e', trim: '#f29a2e', sleeve: 'long', puffy: true, add: (p, _m, t) => { button(p, t, [0.22, 0.14, 0.06]); collar(p, t); } },
    bottom: { color: '#ffd23e', kind: 'skirt', len: 0.12, flare: 0.05, leggings: '#4a7fc4' }, shoes: { color: '#ef5b4c', sole: '#c43f33', boot: true },
    hat: { color: '#ffd23e', add: (m, c) => { dome(m, c, 0.33, 0.306); m.put(tube(0.31, 0.385, 0.05, 32), c, [0, 0.345, -0.055], { rot: [-0.2, 0, 0] }); } } },
  { id: 'pajama', words: /잠옷|파자마/,
    top: { color: '#a9c9f5', trim: '#ffffff', sleeve: 'long', add: (p, _m, t) => {
      collar(p, t); button(p, '#f5b642', [0.2, 0.12, 0.04]);
      for (const [x, y] of [[0.08, 0.17], [-0.085, 0.1], [0.07, 0.03], [-0.07, 0.21]]) p.spine.put(ball(8), '#fff3b8', [x, y, 0.118 - y * 0.04], { scale: [0.018, 0.018, 0.012] });
    } },
    bottom: { color: '#a9c9f5', kind: 'pants' }, shoes: { color: '#fff3b8', sole: '#ffffff' },
    hat: { color: '#a9c9f5', add: (m, c) => { dome(m, c, 0.3, 0.3, Math.PI * 0.42); m.put(shape('nightcap', () => new THREE.ConeGeometry(0.17, 0.3, 20)), c, [0.09, 0.6, -0.07], { rot: [-0.3, 0, -0.75] }); m.put(ball(12), '#fff3b8', [0.21, 0.69, -0.115], { scale: 0.045 }); m.put(ring(0.286, 0.022), '#ffffff', [0, 0.34, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.04, 1, 1] }); } } },
  { id: 'hanbok', words: /한복|저고리/,
    top: { color: '#f8d45c', trim: '#d63f56', sleeve: 'long', puffy: true, add: (p, _m, t) => {
      for (const s of [1, -1]) p.spine.box(0.028, 0.13, 0.012, '#fffdf6', [s * 0.036, 0.235, 0.12], 0.005, [-0.25, 0, s * 0.5]);
      p.spine.put(ball(10), t, [0.02, 0.165, 0.142], { scale: [0.022, 0.016, 0.012] });
      p.spine.box(0.026, 0.17, 0.01, t, [0.045, 0.08, 0.155], 0.004, [0.02, 0, 0.12]);
      p.spine.box(0.024, 0.13, 0.01, t, [0.01, 0.1, 0.156], 0.004, [0.02, 0, -0.08]);
      for (const j of ['elL', 'elR'] as const) for (const [i, c] of ['#e8596b', '#5bb5e0', '#6cc07a'].entries()) p[j].put(ring(0.05, 0.011), c, [0, -0.045 - i * 0.022, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#d63f56', kind: 'skirt', len: 0.24, flare: 0.13, leggings: '#fffdf6' }, shoes: { color: '#f3c6cf', sole: '#d63f56' },
    hat: { color: '#d63f56', add: (m, c) => { m.put(ring(0.292, 0.012, Math.PI), c, [0, 0.27, 0.05], { rot: [-0.35, 0, 0] }); m.put(ball(12), '#f8d45c', [0, 0.545, 0.15], { scale: [0.045, 0.03, 0.045] }); m.put(ball(10), '#5bb5e0', [0, 0.57, 0.155], { scale: 0.02 }); } } },
  { id: 'royal', words: /공주|왕자|드레스|왕관/,
    top: { color: '#f29bc1', trim: '#ffe07a', sleeve: 'short', add: (p, m, t) => {
      for (const j of ['shL', 'shR'] as const) p[j].put(ball(16), m, [0, -0.035, 0], { scale: [0.077, 0.068, 0.077] });
      p.spine.put(ring(0.105, 0.012), t, [0, 0.265, 0.004], { rot: [Math.PI / 2, 0, 0] });
      p.spine.put(ball(10), '#7fd0f0', [0, 0.215, 0.132], { scale: [0.024, 0.024, 0.014] });
      p.spine.put(ring(0.146, 0.014), t, [0, 0.03, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#f29bc1', kind: 'skirt', len: 0.24, flare: 0.17, leggings: '#ffffff', stripe: '#ffe07a' }, shoes: { color: '#ffe07a', sole: '#f29bc1' },
    hat: { color: '#ffd55c', add: (m, c) => { m.put(tube(0.135, 0.125, 0.05, 24), c, [0, 0.545, 0.02], { rot: [0.12, 0, 0] }); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; m.put(shape('spike', () => new THREE.ConeGeometry(0.035, 0.085, 10)), c, [Math.sin(a) * 0.125, 0.6 - Math.cos(a) * 0.015, 0.02 + Math.cos(a) * 0.125]); m.put(ball(8), i % 2 ? '#7fd0f0' : '#ef5b7c', [Math.sin(a) * 0.126, 0.648 - Math.cos(a) * 0.015, 0.02 + Math.cos(a) * 0.126], { scale: 0.016 }); } } } },
  { id: 'animal', words: /동물|곰돌이|곰|호랑이|토끼 ?옷/,
    top: { color: '#c98d5a', trim: '#ffe6c4', sleeve: 'long', puffy: true, add: (p, m, t) => { p.spine.put(ball(20), t, [0, 0.12, 0.062], { scale: [0.105, 0.125, 0.1] }); p.hips.put(ball(12), m, [0, 0.02, -0.17], { scale: 0.05 }); } },
    bottom: { color: '#c98d5a', kind: 'pants' }, shoes: { color: '#a9713f', sole: '#ffe6c4' },
    hat: { color: '#c98d5a', add: (m, c) => { dome(m, c, 0.28, 0.315, Math.PI * 0.48); for (const s of [1, -1]) { m.put(ball(16), c, [s * 0.2, 0.52, -0.03], { scale: [0.085, 0.085, 0.045] }); m.put(ball(14), '#ffe6c4', [s * 0.2, 0.52, 0.0], { scale: [0.052, 0.052, 0.03] }); } } } },
  { id: 'fire', words: /소방/,
    top: { color: '#3c4358', trim: '#ffe24a', sleeve: 'long', puffy: true, add: (p, _m, t) => {
      for (const y of [0.04, 0.16]) p.spine.put(ring(0.158 - y * 0.05, 0.013), t, [0, y, 0], { rot: [Math.PI / 2, 0, 0] });
      p.elL.put(ring(0.053, 0.011), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] }); p.elR.put(ring(0.053, 0.011), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#3c4358', kind: 'pants', stripe: '#ffe24a' }, shoes: { color: '#2c2f3d', sole: '#ffe24a', boot: true },
    hat: { color: '#e23d34', add: (m, c) => { dome(m, c, 0.335, 0.306); m.put(tube(0.32, 0.37, 0.03, 32), c, [0, 0.35, -0.075], { scale: [1, 1, 1.1], rot: [-0.2, 0, 0] }); m.put(block(0.05, 0.14, 0.3, 0.024), c, [0, 0.605, -0.04]); m.put(ball(14), '#ffe24a', [0, 0.49, 0.225], { scale: [0.06, 0.07, 0.025], rot: [-0.4, 0, 0] }); } } },
  { id: 'doctor', words: /의사|간호사/,
    top: { color: '#ffffff', trim: '#69c3b4', sleeve: 'long', add: (p, _m, t) => {
      collar(p, '#ffffff'); p.spine.put(ring(0.09, 0.011, Math.PI), '#4a5568', [0, 0.27, 0.085], { rot: [0.35, 0, Math.PI] }); p.spine.put(ball(12), '#b8c4d0', [0, 0.16, 0.148], { scale: [0.026, 0.026, 0.014] });
      p.spine.box(0.055, 0.05, 0.01, t, [0.07, 0.07, 0.134], 0.004, [0, 0.45, 0]);
    } },
    bottom: { color: '#69c3b4', kind: 'pants' }, shoes: { color: '#ffffff', sole: '#69c3b4' },
    hat: { color: '#69c3b4', add: (m, c) => { dome(m, c, 0.31, 0.305, Math.PI * 0.42); m.put(ball(14), '#e8f2f8', [0, 0.45, 0.25], { scale: [0.05, 0.05, 0.02], rot: [-0.4, 0, 0] }); } } },
  { id: 'chef', words: /요리사|주방장/,
    top: { color: '#ffffff', trim: '#ef6a4c', sleeve: 'long', add: (p, _m, t) => { for (const x of [0.045, -0.045]) button(p, '#4a5568', [0.2, 0.13, 0.06], x); p.spine.put(ring(0.098, 0.022), t, [0, 0.278, 0.006], { rot: [Math.PI / 2, 0, 0] }); } },
    bottom: { color: '#5a6478', kind: 'pants' }, shoes: { color: '#2f3444', sole: '#ffffff' },
    hat: { color: '#ffffff', add: (m, c) => { m.put(tube(0.24, 0.225, 0.15, 28), c, [0, 0.52, -0.03]); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; m.put(ball(14), c, [Math.sin(a) * 0.15, 0.645, -0.03 + Math.cos(a) * 0.15], { scale: 0.115 }); } m.put(ball(14), c, [0, 0.69, -0.03], { scale: 0.14 }); } } },
  { id: 'space', words: /우주/,
    top: { color: '#f2f5fa', trim: '#ff7f3f', sleeve: 'long', puffy: true, add: (p, _m, t) => {
      p.spine.put(ring(0.12, 0.028), '#b4c0d0', [0, 0.288, 0.004], { rot: [Math.PI / 2, 0, 0] });
      p.spine.box(0.13, 0.085, 0.03, '#5c6b86', [0, 0.14, 0.15], 0.012);
      for (const [i, c] of ['#ef5b4c', '#ffe24a', '#6fdc8c'].entries()) p.spine.put(ball(8), c, [-0.035 + i * 0.035, 0.145, 0.166], { scale: 0.011 });
      p.spine.box(0.21, 0.23, 0.09, '#d5dce6', [0, 0.16, -0.17], 0.035);
      p.shL.put(ring(0.056, 0.012), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] }); p.shR.put(ring(0.056, 0.012), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#f2f5fa', kind: 'pants', stripe: '#ff7f3f' }, shoes: { color: '#b4c0d0', sole: '#ff7f3f', boot: true },
    hat: { color: '#f2f5fa', add: (m, c) => { m.put(cap(Math.PI * 0.58), c, [0, 0.29, -0.055], { scale: [0.335, 0.32, 0.325], rot: [-0.42, 0, 0] }); for (const s of [1, -1]) m.put(tube(0.06, 0.06, 0.05), '#ff7f3f', [s * 0.335, 0.25, -0.02], { rot: [0, 0, Math.PI / 2] }); } } },
];
export const outfit = (id: string) => OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
export const outfitFor = (text: string) => OUTFITS.find((o) => o.words.test(text))?.id;

export const PAINTS: { id: string; words: RegExp; color: string }[] = [
  { id: 'red', words: /빨[간강]/, color: '#e5484d' }, { id: 'orange', words: /주황|오렌지색/, color: '#f58a3c' },
  { id: 'yellow', words: /노[란랑]/, color: '#ffd23e' }, { id: 'green', words: /초록|녹색|연두/, color: '#56b870' },
  { id: 'blue', words: /파[란랑]/, color: '#3f7fd9' }, { id: 'sky', words: /하늘색/, color: '#7cc8f2' },
  { id: 'purple', words: /보라/, color: '#9b6fd6' }, { id: 'pink', words: /분홍|핑크/, color: '#f58fb8' },
  { id: 'white', words: /하[얀양]|흰/, color: '#ffffff' }, { id: 'black', words: /검[은정]|까[만망]/, color: '#3a3d4a' },
];
export const paintFor = (text: string) => PAINTS.find((p) => p.words.test(text))?.color;

export const HAIR_COLORS = ['#2b2220', '#4a3026', '#6b4327', '#38302f', '#8a5a34', '#1f2230'];
export const SKINS = ['#ffe6d3', '#fddcc2', '#f8d0b0', '#ffecdd'];

// ── 머리 모양 ─────────────────────────────────
type Hair = (m: Mason, c: string, hat: boolean) => void;
const shell = (m: Mason, c: string, theta: number, r = 0.287) => m.put(cap(theta), c, [0, HEAD_Y + 0.03, -0.034], { scale: [r * 1.045, r, r], rot: [-0.14, 0, 0] });
/** 이마를 따라 난 앞머리 */
const fringe = (m: Mason, c: string, n: number, spread: number, el: number, size: V3, slant = 0) => {
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : i / (n - 1) - 0.5;
    const az = k * spread;
    const e = el + Math.abs(k) * -0.1 + k * slant;
    const r = 0.263;
    m.put(ball(14), c, [Math.sin(az) * Math.cos(e) * r * 1.04, HEAD_Y + Math.sin(e) * r, Math.cos(az) * Math.cos(e) * r], { scale: size, rot: [-e * 0.8, az, k * -0.5 + slant * 0.6] });
  }
};
const at = (az: number, el: number, r: number): V3 => [Math.sin(az) * Math.cos(el) * r, HEAD_Y + 0.02 + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r - 0.03];

export const HAIRS: Record<string, Hair> = {
  short: (m, c) => { shell(m, c, Math.PI * 0.6); fringe(m, c, 5, 1.7, 0.74, [0.075, 0.075, 0.035], 0.25); },
  bowl: (m, c) => { shell(m, c, Math.PI * 0.64, 0.292); fringe(m, c, 8, 2.1, 0.6, [0.05, 0.085, 0.03]); },
  bob: (m, c) => { shell(m, c, Math.PI * 0.7, 0.29); fringe(m, c, 7, 1.7, 0.66, [0.052, 0.075, 0.03]); for (const s of [1, -1]) m.put(ball(18), c, [s * 0.255, HEAD_Y - 0.08, -0.02], { scale: [0.07, 0.17, 0.13] }); m.put(ball(18), c, [0, HEAD_Y - 0.09, -0.19], { scale: [0.24, 0.17, 0.1] }); },
  pigtails: (m, c) => { shell(m, c, Math.PI * 0.62); fringe(m, c, 6, 1.7, 0.7, [0.055, 0.07, 0.03]); for (const s of [1, -1]) { m.put(ball(12), '#ef5b7c', [s * 0.29, HEAD_Y + 0.02, -0.08], { scale: 0.042 }); m.put(ball(18), c, [s * 0.345, HEAD_Y - 0.09, -0.09], { scale: [0.068, 0.13, 0.068], rot: [0, 0, s * 0.3] }); } },
  ponytail: (m, c) => { shell(m, c, Math.PI * 0.6); fringe(m, c, 4, 1.6, 0.8, [0.09, 0.06, 0.03], -0.25); m.put(ball(12), '#4cb8e8', [0, HEAD_Y + 0.13, -0.31], { scale: 0.045 }); m.put(ball(18), c, [0, HEAD_Y - 0.01, -0.375], { scale: [0.08, 0.17, 0.08], rot: [0.35, 0, 0] }); },
  buns: (m, c, hat) => { shell(m, c, Math.PI * 0.6); fringe(m, c, 6, 1.7, 0.72, [0.055, 0.066, 0.03]); if (!hat) for (const s of [1, -1]) { m.put(ball(18), c, [s * 0.18, HEAD_Y + 0.27, -0.06], { scale: 0.09 }); m.put(ring(0.06, 0.017), '#ffc93a', [s * 0.145, HEAD_Y + 0.215, -0.05], { rot: [Math.PI / 2, s * -0.55, 0] }); } },
  curly: (m, c, hat) => { shell(m, c, Math.PI * 0.62, 0.282); for (let i = 0; i < 54; i++) { const el = Math.asin(1 - (i / 54) * 1.12); const az = i * 2.4; const p = at(az, el, 0.272); if (p[2] > 0.12 && el < 0.62) continue; if (hat && el > 0.35) continue; m.put(ball(10), c, p, { scale: 0.062 }); } },
  long: (m, c) => { shell(m, c, Math.PI * 0.68, 0.29); fringe(m, c, 5, 1.7, 0.76, [0.08, 0.065, 0.03], 0.2); m.put(ball(20), c, [0, HEAD_Y - 0.16, -0.18], { scale: [0.25, 0.27, 0.1] }); for (const s of [1, -1]) m.put(ball(16), c, [s * 0.25, HEAD_Y - 0.13, -0.06], { scale: [0.055, 0.2, 0.09] }); },
  spiky: (m, c, hat) => { shell(m, c, Math.PI * 0.58); fringe(m, c, 4, 1.4, 0.82, [0.07, 0.06, 0.035], -0.2); if (!hat) for (let i = 0; i < 12; i++) { const az = i * 2.4; const el = 1.4 - i * 0.075; const p = at(az, el, 0.3); m.put(shape('tuft', () => new THREE.ConeGeometry(0.1, 0.17, 12)), c, p, { rot: [Math.cos(az) * (1.57 - el) + 0.15, 0, -Math.sin(az) * (1.57 - el)] }); } },
  braids: (m, c) => { shell(m, c, Math.PI * 0.62); fringe(m, c, 5, 1.6, 0.76, [0.07, 0.066, 0.03], -0.15); for (const s of [1, -1]) { for (let i = 0; i < 4; i++) m.put(ball(12), c, [s * (0.268 + i * 0.008), HEAD_Y - 0.05 - i * 0.062, -0.05 + i * 0.006], { scale: 0.05 - i * 0.004 }); m.put(ball(10), '#8fd16f', [s * 0.3, HEAD_Y - 0.29, -0.03], { scale: 0.026 }); } },
  sideswept: (m, c) => { shell(m, c, Math.PI * 0.63, 0.29); fringe(m, c, 4, 1.7, 0.72, [0.1, 0.07, 0.035], 0.42); m.put(ball(12), '#f58fb8', [0.2, HEAD_Y + 0.14, 0.16], { scale: [0.04, 0.02, 0.02], rot: [0, 0.8, 0.5] }); },
};
export const HAIR_IDS = Object.keys(HAIRS);

/** 정해지지 않은 생김새를 서로 겹치지 않게 고른다. 이름은 보지 않는다. */
const STARTS = ['#ef6a4c', '#4cb8e8', '#ffc93a', '#6cc07a', '#b08be0', '#f58fb8', '#3f7fd9', '#f58a3c', '#3fb6a8', '#d8505f', '#8fbf3f'];
/** 보호자가 성별을 적어 두었을 때 처음에 고르는 머리 모양. 언제든 바꿀 수 있다. */
const FIRST_HAIR = { girl: ['pigtails', 'bob', 'ponytail', 'long', 'buns', 'braids', 'sideswept'], boy: ['short', 'bowl', 'spiky', 'curly'] };
export function defaultLook(i: number, gender?: 'girl' | 'boy' | null): Look {
  const hairs = gender ? FIRST_HAIR[gender] : HAIR_IDS;
  return {
    hair: hairs[(gender ? i : i * 4) % hairs.length], hairColor: HAIR_COLORS[(i * 5 + 1) % HAIR_COLORS.length], skin: SKINS[i % SKINS.length],
    glasses: i % 6 === 4, bag: false, top: 'uniform', bottom: 'uniform', shoes: 'uniform', hat: 'none',
    colors: { top: STARTS[i % STARTS.length] },
  };
}

// ── 입히기 ────────────────────────────────────
export interface SkirtSpec { color: string; trim?: string; len: number; flare: number }

/** 몸과 옷을 관절마다 쌓는다. 치마가 있으면 그 모양을 돌려준다. */
export function dress(p: Parts, look: Look): SkirtSpec | null {
  const { skin } = look;
  const top = outfit(look.top).top;
  const bottom = outfit(look.bottom).bottom;
  const shoes = outfit(look.shoes).shoes;
  const tc = look.colors.top ?? top.color;
  const bc = look.colors.bottom ?? bottom.color;
  const sc = look.colors.shoes ?? shoes.color;
  const fat = top.puffy ? 1.1 : 1;

  // 몸통은 늘 윗옷에 덮여 있다.
  const body = shape(`torso${fat}`, () => new THREE.LatheGeometry(
    ([[0, -0.06], [0.09, -0.055], [0.142, -0.02], [0.152, 0.05], [0.146, 0.13], [0.128, 0.21], [0.1, 0.262], [0.055, 0.292], [0, 0.3]] as const)
      .map(([r, y]) => new THREE.Vector2(r * fat, y)), 28));
  p.spine.put(body, tc, [0, 0, 0], { scale: [1, 1, 0.92] });
  p.spine.put(tube(0.05, 0.055, 0.08), skin, [0, 0.3, 0]);
  p.hips.put(ball(20), bc, [0, -0.012, 0], { scale: [0.146, 0.092, 0.134] });
  for (const s of ['L', 'R'] as const) {
    const sh = p[`sh${s}`], el = p[`el${s}`], hip = p[`hip${s}`], kn = p[`kn${s}`], ft = p[`ft${s}`];
    sh.put(pill(0.043, 0.09), top.sleeve === 'long' ? tc : skin, [0, -0.06, 0], { scale: top.sleeve === 'long' ? [1.12 * fat, 1.03, 1.12 * fat] : 1 });
    if (top.sleeve === 'short') sh.put(tube(0.05, 0.064, 0.075), tc, [0, -0.035, 0]).put(ball(14), tc, [0, 0, 0], { scale: 0.052 });
    el.put(pill(0.039, 0.075), top.sleeve === 'long' ? tc : skin, [0, -0.05, 0], { scale: top.sleeve === 'long' ? [1.15 * fat, 0.95, 1.15 * fat] : 1 });
    el.put(ball(14), skin, [0, -0.132, 0.004], { scale: [0.045, 0.05, 0.045] });
    el.put(ball(10), skin, [(s === 'L' ? -1 : 1) * 0.034, -0.118, 0.018], { scale: [0.018, 0.026, 0.018] });

    const leg = bottom.kind === 'skirt' ? (bottom.leggings ?? '#ffffff') : bc;
    hip.put(pill(0.056, 0.1), leg, [0, -0.08, 0], { scale: bottom.kind === 'skirt' ? 1 : [1.15, 1, 1.15] });
    if (bottom.kind === 'shorts') hip.put(tube(0.068, 0.077, 0.07), bc, [0, -0.115, 0]);
    kn.put(pill(0.05, 0.095), bottom.kind === 'shorts' ? skin : leg, [0, -0.075, 0], { scale: bottom.kind === 'pants' ? [1.15, 1, 1.15] : 1 });
    if (bottom.kind === 'shorts') kn.put(tube(0.054, 0.052, 0.05), '#ffffff', [0, -0.125, 0]);
    if (bottom.stripe && bottom.kind === 'pants') {
      const x = (s === 'L' ? 1 : -1) * 0.06;
      hip.box(0.012, 0.14, 0.02, bottom.stripe, [x, -0.08, 0], 0.005);
      kn.box(0.012, 0.13, 0.02, bottom.stripe, [x * 0.92, -0.07, 0], 0.005);
    }
    ft.put(ball(18), sc, [0, -0.02, 0.032], { scale: [0.062, 0.05, 0.095] });
    ft.put(ball(18), shoes.sole, [0, -0.044, 0.032], { scale: [0.064, 0.02, 0.098] });
    if (shoes.boot) kn.put(tube(0.066, 0.06, 0.09), sc, [0, -0.125, 0]).put(ring(0.064, 0.01), shoes.sole, [0, -0.082, 0], { rot: [Math.PI / 2, 0, 0] });
  }
  top.add?.(p, tc, top.trim);

  const hat = look.hat === 'none' ? undefined : outfit(look.hat).hat;
  p.head.put(ball(32), skin, [0, HEAD_Y, 0], { scale: [HEAD_R * 1.04, HEAD_R * 0.96, HEAD_R] });
  for (const s of [1, -1]) p.head.put(ball(14), skin, [s * 0.278, HEAD_Y - 0.035, -0.005], { scale: [0.032, 0.052, 0.042] });
  p.head.put(ball(12), new THREE.Color(skin).lerp(new THREE.Color('#ff9d86'), 0.35), [0, HEAD_Y - 0.035, HEAD_R * 0.99], { scale: [0.021, 0.016, 0.016] });
  (HAIRS[look.hair] ?? HAIRS.short)(p.head, look.hairColor, !!hat && look.hat !== 'royal' && look.hat !== 'hanbok' && look.hat !== 'sport');
  hat?.add(p.head, look.colors.hat ?? hat.color);
  if (look.glasses) {
    for (const s of [1, -1]) {
      p.head.put(ring(0.062, 0.008), '#3a4a6b', [s * 0.088, HEAD_Y + 0.004, 0.268], { rot: [0, s * 0.3, 0] });
    }
    p.head.put(tube(0.006, 0.006, 0.05, 8), '#3a4a6b', [0, HEAD_Y + 0.008, 0.281], { rot: [0, 0, Math.PI / 2] });
  }
  if (look.bag) {
    p.spine.box(0.23, 0.24, 0.1, '#4c9fe0', [0, 0.14, -0.185], 0.045);
    p.spine.box(0.16, 0.1, 0.03, '#ffd23e', [0, 0.1, -0.24], 0.014);
    for (const s of [1, -1]) p.spine.put(ring(0.115, 0.013, Math.PI), '#2f72b0', [s * 0.088, 0.16, -0.01], { rot: [0, Math.PI / 2, Math.PI / 2 * 0], scale: [1.25, 1.08, 1] });
  }
  return bottom.kind === 'skirt' ? { color: bc, trim: bottom.stripe, len: bottom.len ?? 0.15, flare: bottom.flare ?? 0.08 } : null;
}
