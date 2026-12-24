// 층과 층 사이의 계단. 아래층에서 위층으로 +x 쪽으로 올라간다.
import * as THREE from 'three';
import type { Area } from './classroom';
import { BRIGHT, ceiling, drawSign, flat, noShadow, tileFloor } from './interior';
import { ball, Mason, painting, tube } from './mason';
import { Grid } from './pathfinding';
import { Spots } from './spots';

const STEPS = 15, FROM = -2.9, TO = 2.9, RISE = 2.4;
export const LANE = -0.72;
export const FLOORS: Record<number, string> = { 1: '1층 급식실', 2: '2층 우리 반', 3: '3층 강당' };

export class Stairs implements Area {
  readonly group = new THREE.Group();
  readonly ox = 240;
  readonly grid = new Grid(-9, -1.7, 18, 3.4);
  readonly spots = new Spots();
  readonly stand = { x: 0, z: 0.8, yaw: Math.PI };
  readonly bounds = { x0: -8.4, x1: 8.4, z0: 0.15, z1: 1.35 };
  private signs: { low: THREE.CanvasTexture; high: THREE.CanvasTexture };

  constructor() {
    this.group.position.x = this.ox;
    const m = new Mason(), shade = new Mason();
    const { group } = this;
    const run = (TO - FROM) / STEPS, up = RISE / STEPS;
    for (const [x, y] of [[-6, 0], [6, RISE]]) { const f = tileFloor(6.2, 3.6, '#fdf3dc', '#f3e3c4'); f.position.set(x, y, 0); group.add(f); }
    m.box(6.2, RISE, 3.6, '#f3e3c4', [6, RISE / 2 - 0.01, 0], 0.005);
    for (let i = 0; i < STEPS; i++) {
      const x = FROM + run * (i + 0.5), y = up * (i + 1);
      m.box(run + 0.004, y, 3.4, i % 2 ? '#f6e6c6' : '#fbeed3', [x, y / 2, 0], 0.004).box(0.05, 0.025, 3.4, BRIGHT[i % 5], [x - run / 2 + 0.03, y + 0.004, 0], 0.008);
      // 올라가는 길을 알려 주는 발자국
      if (i % 2 === 0) for (const s of [-1, 1]) m.put(ball(10), '#5aa9e6', [x + 0.05, y + 0.004, LANE + s * 0.1], { scale: [0.085, 0.004, 0.038] });
    }
    // 벽과 천장
    m.box(18.4, 6.4, 0.2, '#fff1d8', [0, 2.7, -1.85], 0.01).box(18.4, 0.1, 0.05, '#ffffff', [0, 5.5, -1.73], 0.02);
    for (const s of [-1, 1]) m.box(0.2, 6.4, 3.8, '#e3f1ec', [s * 9.1, 2.7, 0], 0.01);
    shade.box(18.4, 6.4, 0.2, '#fff1d8', [0, 2.7, 1.85], 0.01);
    const tilt = Math.atan2(RISE, TO - FROM), len = Math.hypot(RISE, TO - FROM);
    for (const [k, z, s] of [[m, -1.72, 1], [shade, 1.72, -1]] as const) {
      k.box(len, 0.72, 0.05, '#a9d8c8', [0, RISE / 2 + 0.42, z], 0.01, [0, 0, tilt]).box(6.1, 0.9, 0.05, '#a9d8c8', [-6, 0.45, z], 0.01).box(6.1, 0.9, 0.05, '#a9d8c8', [6, RISE + 0.45, z], 0.01);
      // 아이 키 높이의 손잡이
      k.put(tube(0.035, 0.035, len, 12), '#f0a55a', [0, RISE / 2 + 0.72, z + s * 0.14], { rot: [0, 0, tilt - Math.PI / 2] });
      for (const [x, y] of [[-6, 0.72], [6, RISE + 0.72]]) k.put(tube(0.035, 0.035, 6.1, 12), '#f0a55a', [x, y, z + s * 0.14], { rot: [0, 0, Math.PI / 2] });
    }
    // 가운데 낮은 난간
    m.put(tube(0.02, 0.02, len, 10), '#ffc94d', [0, RISE / 2 + 0.5, 0.02], { rot: [0, 0, tilt - Math.PI / 2] });
    for (let i = 0; i <= 5; i++) { const x = FROM + ((TO - FROM) * i) / 5; m.put(tube(0.018, 0.018, 0.55, 8), '#ffc94d', [x, this.floorAt(x) + 0.25, 0.02]); }
    // 창문과 아이들이 그린 그림
    const sky = painting(256, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#7fc8f5'); g.addColorStop(1, '#e6f6ff'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff'; for (const [x, y, r] of [[70, 90, 24], [100, 82, 32], [132, 92, 24], [180, 160, 20], [204, 152, 26]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
    for (const [x, y] of [[-6, 2.1], [0, 3.6], [6, 4.4]]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }));
      w.position.set(x, y, -1.74); group.add(w);
      for (const [bw, bh, dx, dy] of [[1.7, 0.09, 0, 0.58], [1.7, 0.09, 0, -0.58], [0.09, 1.2, 0.8, 0], [0.09, 1.2, -0.8, 0], [0.05, 1.1, 0, 0]]) m.box(bw, bh, 0.08, '#ffffff', [x + dx, y + dy, -1.7], 0.02);
    }
    [[-3.9, 1.75], [-1.7, 2.35], [1.7, 3.75], [3.9, 4.0]].forEach(([x, y], i) => {
      const p = flat(0.62, 0.78, painting(128, 160, (c) => {
        c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 160); c.fillStyle = ['#ffe5dc', '#e0f2ff', '#fff4c9', '#e5f7e1'][i]; c.fillRect(8, 8, 112, 144);
        c.fillStyle = BRIGHT[i]; if (i % 2) { c.beginPath(); c.arc(64, 70, 30, 0, 7); c.fill(); c.fillStyle = '#4a342b'; for (const s of [-1, 1]) { c.beginPath(); c.arc(64 + s * 11, 66, 4, 0, 7); c.fill(); } c.strokeStyle = '#4a342b'; c.lineWidth = 4; c.beginPath(); c.arc(64, 72, 13, 0.3, 2.8); c.stroke(); } else { c.fillRect(36, 74, 56, 50); c.beginPath(); c.moveTo(26, 76); c.lineTo(64, 36); c.lineTo(102, 76); c.fill(); }
      }));
      p.position.set(x, y, -1.735); group.add(p);
    });
    this.signs = { low: painting(512, 180, () => {}), high: painting(512, 180, () => {}) };
    for (const [key, x, y] of [['low', -8.98, 1.95], ['high', 8.98, RISE + 1.95]] as const) {
      const s = flat(1.5, 0.53, this.signs[key]);
      s.position.set(x, y, 0); s.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(s);
      m.box(0.06, 1.5, 1.2, x < 0 ? '#7cc4a0' : '#f7b85c', [x, y - 1.2, -0.7], 0.02);
    }
    const top = ceiling(18.4, 3.9);
    top.position.y = 5.9;
    group.add(m.mesh(), noShadow(shade), top);
  }
  /** 아래층 번호를 넣으면 위아래 표지판을 바꿔 단다. */
  floors(low: number) {
    for (const [key, n, color] of [['low', low, '#7cc47f'], ['high', low + 1, '#f0785a']] as const) {
      drawSign((this.signs[key].image as HTMLCanvasElement).getContext('2d')!, FLOORS[n], color);
      this.signs[key].needsUpdate = true;
    }
  }
  /** 걷는 아이의 발 높이. 디딤판에 파묻히지 않게 반 칸 먼저 올라간다. */
  stepAt(x: number): number { return Math.min(RISE, this.floorAt(x) + (x > FROM - 0.1 ? RISE / STEPS / 2 : 0)); }
  floorAt(x: number): number { return Math.min(1, Math.max(0, (x - FROM) / (TO - FROM))) * RISE; }
}
