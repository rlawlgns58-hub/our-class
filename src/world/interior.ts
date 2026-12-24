// 방의 껍데기와 여러 방이 함께 쓰는 가구. 선생님이 걸어 다니며 보기 때문에 네 벽과 천장이 모두 있다.
import * as THREE from 'three';
import { Mason, painting, tube } from './mason';
import type { Grid } from './pathfinding';
import type { Spots } from './spots';

export const BRIGHT = ['#f0785a', '#ffc94d', '#5aa9e6', '#7cc47f', '#b79be8'];
export const WOOD = '#ecc793';

export const flat = (w: number, h: number, map: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...extra }));
  m.receiveShadow = true;
  return m;
};
/** 빛을 가리지 않는 덩어리. 해가 앞벽과 천장 너머에서 들어온다. */
export const noShadow = (m: Mason) => { const o = m.mesh(); o.castShadow = false; return o; };

export function woodFloor(w: number, d: number, tint = 33): THREE.Mesh {
  const t = painting(1024, 1024, (c) => {
    for (let r = 0; r < 16; r++) {
      let x = -((r * 173) % 200);
      while (x < 1024) {
        const len = 190 + ((x * 7 + r * 31) % 90 + 90) % 90;
        const v = (((x * 13 + r * 57) % 17) + 17) % 17;
        c.fillStyle = `hsl(${tint + (v % 4)},${58 + (v % 6)}%,${74 + (v % 7) * 0.9}%)`;
        c.fillRect(x, r * 64, len, 64);
        c.strokeStyle = 'rgba(150,100,50,.07)'; c.lineWidth = 1.5;
        for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x, r * 64 + 9 + k * 15); c.bezierCurveTo(x + len / 3, r * 64 + 4 + k * 15, x + len / 1.5, r * 64 + 16 + k * 15, x + len, r * 64 + 9 + k * 15); c.stroke(); }
        c.strokeStyle = 'rgba(130,85,45,.22)'; c.lineWidth = 2; c.strokeRect(x, r * 64, len, 64);
        x += len;
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 5.3, d / 5.3);
  const f = flat(w, d, t, { roughness: 0.55 });
  f.rotation.x = -Math.PI / 2;
  return f;
}
export function tileFloor(w: number, d: number, a: string, b: string): THREE.Mesh {
  const t = painting(256, 256, (c) => {
    for (let i = 0; i < 4; i++) { c.fillStyle = (i ^ (i >> 1)) & 1 ? b : a; c.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); }
    c.strokeStyle = 'rgba(120,110,90,.25)'; c.lineWidth = 3;
    for (let i = 0; i < 4; i++) c.strokeRect((i % 2) * 128, (i >> 1) * 128, 128, 128);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 1.6, d / 1.6);
  const f = flat(w, d, t, { roughness: 0.45 });
  f.rotation.x = -Math.PI / 2;
  return f;
}

/** 밝은 천장. 빛은 위에서만 오니, 위를 보는 면처럼 빛을 받게 한다. */
export function ceiling(w: number, d: number): THREE.Mesh {
  const g = new THREE.BoxGeometry(w, 0.1, d);
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 1 }));
}
/** 가로 -hw~hw, 세로 z0~z1인 방의 벽과 천장 */
export function shell(group: THREE.Group, o: { hw: number; z0: number; z1: number; h: number; wall: string; low: string; lamps?: number }) {
  const { hw, z0, z1, h, wall, low } = o;
  const d = z1 - z0, zc = (z0 + z1) / 2;
  const back = new Mason(), rest = new Mason();
  back.box(hw * 2 + 0.4, h, 0.2, wall, [0, h / 2, z0 - 0.1], 0.01);
  rest.box(hw * 2 + 0.4, h, 0.2, wall, [0, h / 2, z1 + 0.1], 0.01);
  for (const s of [-1, 1]) back.box(0.2, h, d, wall, [s * (hw + 0.1), h / 2, zc], 0.01);
  for (const [m, z, s] of [[back, z0, 1], [rest, z1, -1]] as const) m.box(hw * 2, 0.95, 0.06, low, [0, 0.475, z + s * 0.02], 0.01).box(hw * 2, 0.07, 0.1, '#ffffff', [0, 0.97, z + s * 0.03], 0.02).box(hw * 2, 0.12, 0.09, '#ffffff', [0, 0.06, z + s * 0.05], 0.02);
  for (const s of [-1, 1]) back.box(0.06, 0.95, d, low, [s * (hw - 0.02), 0.475, zc], 0.01).box(0.1, 0.07, d, '#ffffff', [s * (hw - 0.03), 0.97, zc], 0.02);
  const top = ceiling(hw * 2 + 0.4, d + 0.4);
  top.position.set(0, h + 0.05, zc);
  group.add(back.mesh(), noShadow(rest), top);
  // 천장 등
  const lamps = new Mason();
  const n = o.lamps ?? 3;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) lamps.box(1.9, 0.07, 0.42, '#ffffff', [s * hw * 0.45, h - 0.04, z0 + (d * (i + 0.5)) / n], 0.03);
  const lit = new THREE.Mesh(lamps.mesh().geometry, new THREE.MeshBasicMaterial({ color: '#f7efdc', toneMapped: false }));
  group.add(lit);
}

/** 글자가 든 표지판. 이 방 이름처럼 유치원에 실제로 붙어 있는 글만 쓴다. */
export function sign(text: string, color: string, w = 1.3, h = 0.42): THREE.Mesh {
  const t = painting(512, Math.round((512 * h) / w), (c) => drawSign(c, text, color));
  return flat(w, h, t);
}
export function drawSign(c: CanvasRenderingContext2D, text: string, color: string) {
  const { width: w, height: h } = c.canvas;
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 24); c.fill();
  c.fillStyle = '#4a342b'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let px = h * 0.56;
  const font = () => { c.font = `400 ${px}px Jua,'Apple SD Gothic Neo','Malgun Gothic',sans-serif`; };
  font();
  px = Math.min(px, (px * (w - 70)) / c.measureText(text).width);
  font();
  c.fillText(text, w / 2, h / 2 + px * 0.06);
}

/** 여닫는 문. 문틀은 벽 x에 붙고, 돌려주는 묶음을 돌리면 열린다. */
export function wallDoor(group: THREE.Group, m: Mason, color: string, x: number, z: number, side: 1 | -1): THREE.Group {
  m.box(0.1, 2.0, 0.08, '#ffffff', [x, 1.0, z - 0.52], 0.02).box(0.1, 2.0, 0.08, '#ffffff', [x, 1.0, z + 0.52], 0.02).box(0.1, 0.1, 1.12, '#ffffff', [x, 2.02, z], 0.02);
  m.box(0.03, 1.95, 0.96, '#6b5a4c', [x, 0.98, z], 0.005);
  const g = new THREE.Group();
  g.add(new Mason().box(0.06, 1.9, 0.94, color, [0, 0.96, 0.47], 0.02).box(0.07, 0.5, 0.5, '#dff1f8', [0, 1.42, 0.47], 0.02).put(tube(0.02, 0.02, 0.2, 8), '#ffe07a', [-side * 0.06, 0.95, 0.82]).mesh());
  g.position.set(x - side * 0.04, 0, z - 0.47);
  group.add(g);
  return g;
}

/** 부채꼴로 앉는 자리, 줄 서는 자리, 여럿이 줄 맞춰 서는 자리 */
export function commonSpots(spots: Spots, line: { x: number; z: number }) {
  for (const [r, n] of [[1.85, 6], [2.6, 8], [3.35, 10]] as const) for (let i = 0; i < n; i++) {
    const c = Math.ceil(i / 2) * (i % 2 ? 1 : -1) + (n % 2 ? 0 : -0.5);
    const a = Math.PI + (c / n) * 2.5;
    const x = Math.sin(a) * r, z = 2.7 + Math.cos(a) * r * 0.86;
    spots.add('mat', { x, z, yaw: 0 });
  }
  for (const [z, n] of [[1.9, 5], [0.75, 6], [2.95, 4], [-0.35, 7], [3.8, 2]] as const) {
    const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 1.2).sort((a, b) => Math.abs(a) - Math.abs(b));
    spots.add('dance', ...xs.map((x) => ({ x, z, yaw: 0 })));
  }
  for (let i = 0; i < 24; i++) spots.add('line', { x: line.x + (i % 14) * 0.62, z: line.z - Math.floor(i / 14) * 0.7, yaw: -Math.PI / 2 });
}

/** 아이 의자 하나와 그 자리 */
export function stool(m: Mason, grid: Grid, spots: Spots, x: number, z: number, yaw: number, color: string) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  m.box(0.36, 0.05, 0.34, color, [x, 0.31, z], 0.02, [0, yaw, 0]);
  m.box(0.36, 0.2, 0.045, color, [x - fx * 0.17, 0.5, z - fz * 0.17], 0.02, [0, yaw, 0]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.put(tube(0.018, 0.018, 0.3, 8), '#fffaf0', [x + (a * fz * 0.14 + b * fx * 0.13), 0.15, z + (-a * fx * 0.14 + b * fz * 0.13)]);
  grid.block(x, z, 0.2, 0.2);
  spots.add('chair', { x: x + fx * 0.02, z: z + fz * 0.02, yaw, via: [x - fx * 0.5, z - fz * 0.5], seat: true });
}
