// 바깥 놀이터: 미끄럼틀, 모래밭, 그네
import * as THREE from 'three';
import type { Area } from './classroom';
import { ball, Mason, painting, ring, shape, tube } from './mason';
import { Grid } from './pathfinding';
import { Spots } from './spots';

const BRIGHT = ['#f0785a', '#ffc94d', '#5aa9e6', '#7cc47f', '#b79be8'];

export class Playground implements Area {
  readonly group = new THREE.Group();
  readonly ox = 60;
  readonly grid = new Grid(-7.4, -6, 14.8, 15.4);
  readonly spots = new Spots();
  readonly stand = { x: 0, z: 6.4, yaw: Math.PI };
  readonly bounds = { x0: -7.4, x1: 7.4, z0: -5.8, z1: 9.4 };
  readonly swings: THREE.Group[] = [];
  private sky: THREE.Mesh;

  constructor() {
    this.group.position.x = this.ox;
    const m = new Mason();
    const { grid, spots } = this;
    const grass = painting(512, 512, (c) => {
      c.fillStyle = '#8fc47a'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1500; i++) { c.strokeStyle = ['#86bc70', '#98cc84', '#7fb56a'][i % 3]; c.lineWidth = 2; const x = (i * 131) % 512, y = (i * 211) % 509; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (i % 5) - 2, y - 8); c.stroke(); }
    });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.repeat.set(10, 10);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 48), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, fog: false, map: painting(16, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5fb6f0'); g.addColorStop(0.5, '#d8f1ff'); g.addColorStop(1, '#d8f1ff'); c.fillStyle = g; c.fillRect(0, 0, 16, 256); }) }));
    this.group.add(this.sky);
    const clouds = new Mason();
    for (const [x, y, z, s] of [[-12, 9, -26, 1.6], [6, 11, -28, 2], [16, 8, -22, 1.4], [-3, 13, -30, 1.2]]) for (const [dx, dy, r] of [[-1.5, 0, 1], [0, 0.4, 1.4], [1.6, 0, 1.1]]) clouds.put(ball(16), '#f1f5f6', [x + dx * s, y + dy * s, z], { scale: [r * s, r * s * 0.75, r * s * 0.6] });
    for (const [x, z, s] of [[-14, -22, 6], [2, -25, 8], [16, -20, 7]]) m.put(ball(28), '#83c573', [x, -1.5, z], { scale: [s * 1.6, s * 0.65, s] });

    // 울타리와 나무
    for (let i = 0; i < 40; i++) m.box(0.2, 0.85, 0.06, i % 2 ? '#ffffff' : BRIGHT[(i >> 1) % 5], [-7.8 + i * 0.4, 0.42, -6.5], 0.03);
    for (const y of [0.3, 0.62]) m.box(16, 0.07, 0.05, '#ffffff', [0, y, -6.55], 0.02);
    for (const s of [-1, 1]) for (let i = 0; i < 33; i++) m.box(0.06, 0.85, 0.2, i % 2 ? '#ffffff' : BRIGHT[(i >> 1) % 5], [s * 7.9, 0.42, -6.2 + i * 0.5], 0.03);
    for (const [x, z, s] of [[-6.4, -7.6, 1.25], [-2.4, -8.2, 1], [3, -8, 1.15], [7, -7.6, 1.35], [-9.4, -3, 1.2], [9.4, -2, 1.2]]) {
      m.put(tube(0.16 * s, 0.22 * s, 1.5 * s, 14), '#a97448', [x, 0.75 * s, z]);
      for (const [a, b, c, r] of [[0, 2.2, 0, 0.95], [0.6, 1.8, 0.2, 0.65], [-0.6, 1.85, 0.1, 0.68], [0.1, 1.85, 0.55, 0.62]]) m.put(ball(20), c > 0.3 ? '#8ace7e' : '#74bf6c', [x + a * s, b * s, z + c * s], { scale: r * s });
      for (let i = 0; i < 5; i++) m.put(ball(8), '#ef6a5a', [x + Math.sin(i * 1.7) * 0.75 * s, (1.85 + (i % 3) * 0.25) * s, z + 0.75 * s], { scale: 0.07 });
    }
    for (let i = 0; i < 34; i++) {
      const x = -7 + ((i * 3.77) % 14), z = -6 + ((i * 5.3) % 2) + (i % 4 === 0 ? 7 : 0);
      if (Math.abs(x) < 4.8 && z > -5) continue;
      m.put(tube(0.012, 0.012, 0.16, 6), '#5fa35a', [x, 0.08, z]).put(ball(10), BRIGHT[i % 5], [x, 0.18, z], { scale: [0.055, 0.035, 0.055] }).put(ball(8), '#fff3b8', [x, 0.2, z], { scale: 0.022 });
    }

    // 선생님 뒤쪽 울타리와 덤불
    for (let i = 0; i < 40; i++) m.box(0.2, 0.85, 0.06, i % 2 ? '#ffffff' : BRIGHT[(i >> 1) % 5], [-7.8 + i * 0.4, 0.42, 10.1], 0.03);
    for (let i = 0; i < 9; i++) m.put(ball(16), i % 2 ? '#74bf6c' : '#8ace7e', [-8 + i * 2, 0.5, 11.2 + (i % 3) * 0.4], { scale: [1.2, 0.9 + (i % 2) * 0.4, 0.9] });
    for (const [x, z] of [[-6.6, -5.2], [6.7, -5.2], [-6.9, 0.2], [7, 0.2], [-3.2, -5.4], [3.1, -5.4], [-6.8, 4.6], [-5.4, -5.3], [5.0, -5.2], [6.9, -2.2], [-7, -2], [1.9, -5.5]]) spots.add('hide', { x, z, yaw: 0 });

    // 미끄럼틀
    const sx = -4.4, sz = -3.6;
    m.box(1.0, 0.08, 0.9, '#ffc94d', [sx, 1.2, sz - 0.6], 0.03);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.put(tube(0.045, 0.045, 2.1, 12), '#f0785a', [sx + a * 0.45, 1.05, sz - 0.6 + b * 0.4]);
    m.put(shape('tent', () => new THREE.ConeGeometry(0.95, 0.6, 4)), '#5aa9e6', [sx, 2.38, sz - 0.6], { rot: [0, Math.PI / 4, 0] });
    m.put(ball(10), '#ffc94d', [sx, 2.7, sz - 0.6], { scale: 0.08 });
    const L = Math.hypot(2.1, 1.1);
    const tilt = Math.atan2(1.1, 2.1);
    m.box(0.62, 0.05, L, '#7cc8f2', [sx, 0.66, sz + 0.9], 0.02, [tilt, 0, 0]);
    for (const s of [-1, 1]) m.box(0.06, 0.18, L, '#5aa9e6', [sx + s * 0.32, 0.72, sz + 0.9], 0.03, [tilt, 0, 0]);
    m.box(0.62, 0.05, 0.4, '#7cc8f2', [sx, 0.12, sz + 2.12], 0.02);
    for (let i = 0; i < 5; i++) m.put(tube(0.028, 0.028, 0.6, 8), '#ffffff', [sx - 0.85 + i * 0.075, 0.2 + i * 0.22, sz - 0.6], { rot: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) m.put(tube(0.03, 0.03, 1.35, 8), '#7cc47f', [sx - 0.7, 0.62, sz - 0.6 + s * 0.3], { rot: [0, 0, -0.33] });
    grid.block(sx, sz + 0.45, 1.0, 3.3);
    for (let i = 0; i < 6; i++) spots.add('slide', { x: sx - 1.15 - (i % 2) * 0.35, z: sz - 0.6 + i * 0.5, yaw: i ? Math.PI : Math.PI / 2 });

    // 그네
    const gx = 0.7, gz = -4.3;
    m.put(tube(0.05, 0.05, 3.3, 12), '#b79be8', [gx, 2.0, gz], { rot: [0, 0, Math.PI / 2] });
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.put(tube(0.045, 0.045, 2.15, 12), '#b79be8', [gx + s * 1.6, 1.0, gz + t * 0.32], { rot: [-t * 0.31, 0, 0] });
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      const seat = new Mason().box(0.42, 0.05, 0.24, s < 0 ? '#f0785a' : '#5aa9e6', [0, -1.62, 0], 0.02);
      for (const t of [-1, 1]) seat.put(tube(0.012, 0.012, 1.62, 6), '#8d99a8', [t * 0.19, -0.81, 0]);
      g.add(seat.mesh());
      g.position.set(gx + s * 0.75, 2.0, gz);
      this.group.add(g);
      this.swings.push(g);
      spots.add('swing', { x: gx + s * 0.75, z: gz + 0.02, yaw: 0, via: [gx + s * 0.75, gz + 0.75] });
    }
    grid.block(gx, gz, 3.4, 0.9);

    // 모래밭
    const [bx, bz] = [4.8, -2.6];
    m.put(tube(1.45, 1.45, 0.05, 48), '#f6dfa6', [bx, 0.03, bz]).put(ring(1.47, 0.09), '#f0785a', [bx, 0.06, bz], { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1] });
    m.put(shape('dune', () => new THREE.ConeGeometry(0.35, 0.3, 20)), '#efd08c', [bx + 0.1, 0.18, bz]).put(tube(0.09, 0.06, 0.13), '#5aa9e6', [bx - 0.45, 0.12, bz + 0.25]).put(tube(0.1, 0.12, 0.14), '#efd08c', [bx + 0.5, 0.12, bz + 0.2]).put(tube(0.08, 0.1, 0.12), '#efd08c', [bx + 0.5, 0.24, bz + 0.2]);
    m.put(tube(0.01, 0.01, 0.2, 6), '#ffffff', [bx + 0.1, 0.4, bz]).box(0.1, 0.07, 0.01, '#f0785a', [bx + 0.15, 0.46, bz], 0.003);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.5; spots.add('sand', { x: bx + Math.sin(a) * 0.9, z: bz + Math.cos(a) * 0.9, yaw: a + Math.PI, y: 0.05 }); }

    // 교실과 같은 이름의 자리
    for (const [r, n] of [[1.85, 6], [2.6, 8], [3.35, 10]] as [number, number][]) for (let i = 0; i < n; i++) {
      const c = Math.ceil(i / 2) * (i % 2 ? 1 : -1) + (n % 2 ? 0 : -0.5); // 가운데부터
      const a = Math.PI + (c / n) * 2.4;
      const x = Math.sin(a) * r, z = 2.7 + Math.cos(a) * r * 0.86;
      spots.add('mat', { x, z, yaw: 0 });
    }
    for (const [z, n] of [[1.9, 5], [0.75, 6], [2.95, 4], [-0.35, 7], [3.8, 2]]) {
      const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 1.2).sort((a, b) => Math.abs(a) - Math.abs(b));
      spots.add('dance', ...xs.map((x) => ({ x, z, yaw: 0 })));
    }
    for (let i = 0; i < 12; i++) spots.add('front', { x: (Math.ceil(i / 2) * (i % 2 ? 1 : -1) % 6) * 0.72, z: 3.75 - Math.floor(i / 8) * 0.7, yaw: 0 });
    for (let i = 0; i < 24; i++) spots.add('line', { x: -4.2 + (i % 14) * 0.62, z: 0.6 - Math.floor(i / 14) * 0.7, yaw: -Math.PI / 2 });
    spots.add('door', { x: 6.6, z: 2.6, yaw: Math.PI / 2 });

    // 유치원 건물 한쪽
    m.box(0.3, 3, 4.6, '#fff3dd', [8.2, 1.5, 3], 0.02).box(0.1, 1.9, 1, '#f7b85c', [8.02, 0.95, 2.6], 0.03).box(0.8, 0.12, 5, '#f0785a', [8.1, 3.05, 3], 0.03);
    const white = clouds.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    white.castShadow = white.receiveShadow = false;
    this.group.add(white, m.mesh());
  }

  /** 미끄럼틀 한 번: 사다리 → 꼭대기 → 내려오기. k는 0~1 */
  slidePath(k: number): { x: number; y: number; z: number; yaw: number; anim: string } {
    const sx = -4.4, sz = -3.6;
    if (k < 0.4) { const u = k / 0.4; return { x: sx - 1.05 + u * 0.65, y: u * 1.24, z: sz - 0.6, yaw: Math.PI / 2, anim: 'climb' }; }
    if (k < 0.55) { const u = (k - 0.4) / 0.15; return { x: sx - 0.4 + u * 0.4, y: 1.24, z: sz - 0.6 + u * 0.35, yaw: Math.PI / 2 * (1 - u), anim: 'stand' }; }
    if (k < 0.9) { const u = ((k - 0.55) / 0.35) ** 1.5; return { x: sx, y: 1.24 - u * 1.1, z: sz - 0.25 + u * 2.25, yaw: 0, anim: 'slide' }; }
    const u = (k - 0.9) / 0.1;
    return { x: sx, y: 0.14 * (1 - u), z: sz + 2 + u * 0.7, yaw: 0, anim: 'cheer' };
  }
}
