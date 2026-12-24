// 옷과 모자, 머리 모양, 액세서리를 만드는 공통 연장
import * as THREE from 'three';
import { ball, Mason, ring, shape, tube, type V3 } from '../world/mason';
import type { Joint } from './animations';

export type Parts = Record<Joint | 'hips', Mason>;
export const HEAD_R = 0.27;
export const HEAD_Y = 0.24;

export interface SkirtSpec {
  color: string; trim?: string; len: number; flare: number;
  /** 위에서 아래로 층마다 다른 색 */
  rows?: string[];
  /** 세로로 번갈아 드는 색 */
  pleat?: string;
}
export interface Top { color: string; trim: string; sleeve: 'short' | 'long'; puffy?: boolean; add?: (p: Parts, main: string, trim: string) => void; /** 이름표를 앞으로 내는 거리 */ tag?: number }
export interface Bottom { color: string; kind: 'shorts' | 'pants' | 'skirt'; len?: number; flare?: number; leggings?: string; stripe?: string; rows?: string[]; pleat?: string; add?: (p: Parts, main: string) => void }
export interface Shoes { color: string; sole: string; boot?: boolean; add?: (p: Parts, main: string) => void }
export interface Hat { color: string; /** 머리카락을 누르지 않는 띠나 관 */ band?: boolean; add: (m: Mason, main: string) => void }
export interface Outfit { id: string; words: RegExp; top: Top; bottom: Bottom; shoes: Shoes; hat?: Hat }

export const TAU = Math.PI * 2;
export const cap = (theta: number) => shape(`cap${theta}`, () => new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, theta));
export const cone = (r: number, h: number, n = 16) => shape(`cone${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
export const button = (p: Parts, color: string, ys: number[], x = 0) =>
  ys.forEach((y) => p.spine.put(ball(10), color, [x, y, 0.147 - y * 0.05], { scale: [0.012, 0.012, 0.008] }));
export const collar = (p: Parts, color: string) => {
  for (const s of [1, -1]) p.spine.put(ball(12), color, [s * 0.045, 0.272, 0.088], { scale: [0.052, 0.018, 0.034], rot: [0.7, 0, s * -0.35] });
};
export const dome = (m: Mason, c: string, y = 0.3, r = 0.304, theta = Math.PI * 0.46) => m.put(cap(theta), c, [0, y, -0.03], { scale: [r * 1.04, r, r] });
/** 몸통을 두른 띠 */
export const belt = (p: Parts, c: string, y: number, t = 0.012, r = 0.156 - y * 0.06) => p.spine.put(ring(r, t), c, [0, y, 0], { rot: [Math.PI / 2, 0, 0] });
/** 소매 끝이나 팔에 두른 띠 */
export const cuff = (p: Parts, c: string, y = -0.1, t = 0.013, r = 0.05) => { for (const j of ['elL', 'elR'] as const) p[j].put(ring(r, t), c, [0, y, 0], { rot: [Math.PI / 2, 0, 0] }); };
export const armband = (p: Parts, c: string, y = -0.06, t = 0.011, r = 0.056) => { for (const j of ['shL', 'shR'] as const) p[j].put(ring(r, t), c, [0, y, 0], { rot: [Math.PI / 2, 0, 0] }); };
export const puff = (p: Parts, c: string, r = 0.074) => { for (const j of ['shL', 'shR'] as const) p[j].put(ball(16), c, [0, -0.035, 0], { scale: [r, r * 0.9, r] }); };
/** 두툼한 나비 리본. size 1은 폭 12cm쯤 */
export const bow = (m: Mason, c: string, at: V3, size = 1, rot: V3 = [0, 0, 0], knot = c) => {
  for (const s of [1, -1]) m.put(ball(14), c, turned(at, rot, [s * 0.036 * size, 0, 0]), { scale: [0.034 * size, 0.025 * size, 0.014 * size], rot: [rot[0], rot[1], rot[2] + s * 0.4] });
  m.put(ball(10), knot, turned(at, rot, [0, 0, 0.006 * size]), { scale: 0.0135 * size });
};
const E = new THREE.Euler(), P = new THREE.Vector3();
/** at 자리에서 rot만큼 돌린 방향으로 d만큼 떨어진 곳 */
export const turned = (at: V3, rot: V3, d: V3): V3 => { P.set(...d).applyEuler(E.set(...rot)); return [at[0] + P.x, at[1] + P.y, at[2] + P.z]; };
/** 납작하고 도톰한 무늬 판 (별, 하트, 구름…) */
export const plate = (key: string, draw: (s: THREE.Shape) => void, depth = 0.25) => shape(`plate-${key}-${depth}`, () => {
  const s = new THREE.Shape(); draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
});
export const STAR = (depth?: number) => plate('star', (s) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 0.48 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); }, depth);
export const HEART = (depth?: number) => plate('heart', (s) => { s.moveTo(0, -0.95); s.bezierCurveTo(-1.5, 0.05, -0.85, 1.15, 0, 0.45); s.bezierCurveTo(0.85, 1.15, 1.5, 0.05, 0, -0.95); }, depth);
export const MOON = () => plate('moon', (s) => { s.absarc(0, 0, 1, 0.9, TAU - 0.9, false); s.absarc(0.5, 0, 0.8, TAU - 1.35, 1.35, true); });
export const WING = () => plate('wing', (s) => { s.moveTo(0, 0.1); s.bezierCurveTo(0.3, 1.1, 1.2, 1.4, 1.75, 1.15); s.bezierCurveTo(1.7, 0.8, 1.65, 0.7, 1.45, 0.55); s.bezierCurveTo(1.5, 0.35, 1.35, 0.15, 1.15, 0.1); s.bezierCurveTo(1.15, -0.15, 0.95, -0.35, 0.75, -0.3); s.bezierCurveTo(0.5, -0.6, 0.15, -0.4, 0, -0.2); s.closePath(); }, 0.06);
export const flower = (m: Mason, c: string, at: V3, r: number, rot: V3 = [0, 0, 0], heart = '#ffd23e', n = 5) => {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m.put(ball(10), c, turned(at, rot, [Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62, 0]), { scale: [r * 0.46, r * 0.46, r * 0.22], rot }); }
  m.put(ball(10), heart, turned(at, rot, [0, 0, r * 0.12]), { scale: [r * 0.36, r * 0.36, r * 0.24], rot });
};
/** 뒤통수까지 덮는 후드 */
export const hood = (m: Mason, c: string, trim?: string) => { dome(m, c, 0.28, 0.315, Math.PI * 0.48); if (trim) m.put(ring(0.302, 0.02), trim, [0, 0.3, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.05, 1, 1] }); };
/** 챙이 둥글게 두른 모자 */
export const brim = (m: Mason, c: string, r = 0.4, y = 0.345, h = 0.025) => { m.put(tube(r - 0.02, r, h, 32), c, [0, y, -0.045], { rot: [-0.14, 0, 0] }); m.put(tube(0.3, 0.306, 0.1, 32), c, [0, y + 0.025, -0.04], { rot: [-0.14, 0, 0], scale: [1.035, 1, 1] }); };
/** 앞(1)이나 뒤(-1)로 나온 챙. 모자보다 조금 어두워야 눈에 띈다. */
export const peak = (m: Mason, c: string, way = 1) => m.put(ball(24), `#${new THREE.Color(c).multiplyScalar(0.72).getHexString()}`, [0, way > 0 ? 0.345 : 0.33, way > 0 ? 0.27 : -0.33], { scale: [0.2, 0.021, 0.17], rot: [way * 0.26, 0, 0] });
/** 눈을 가리지 않게 옆과 뒤로만 두르는 끈 */
export const headStrap = (m: Mason, c: string, r: number, t: number) => m.put(ring(r, t, 4.75), c, [0, HEAD_Y + 0.004, -0.006], { rot: [Math.PI / 2, 0, 2.34], scale: [1.03, 1, 1.6] });
