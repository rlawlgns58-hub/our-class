// 1층 급식실. 배식대에서 식판을 받아 긴 식탁에 앉는다.
import * as THREE from 'three';
import { ANIMS } from '../kids/animations';
import { Body } from '../kids/body';
import { defaultLook } from '../kids/wardrobe';
import type { Area } from './classroom';
import { BRIGHT, commonSpots, flat, shell, sign, stool, tileFloor, wallDoor, WOOD } from './interior';
import { ball, Mason, painting, tube } from './mason';
import { Grid } from './pathfinding';
import { PROPS } from './props';
import { Spots } from './spots';

export class Cafeteria implements Area {
  readonly group = new THREE.Group();
  readonly ox = 120;
  readonly grid = new Grid(-7, -6, 14, 14.8);
  readonly spots = new Spots();
  readonly stand = { x: 0, z: 6.0, yaw: Math.PI };
  readonly bounds = { x0: -6.7, x1: 6.7, z0: -3.9, z1: 8.6 };
  readonly door: THREE.Group;
  /** 의자마다 앞에 놓이는 식판 */
  private trays = new Map<string, THREE.Mesh>();
  private cooks: { body: Body; seed: number }[] = [];
  /** 배식하는 아이가 서는 자리 (왼쪽부터) */
  readonly serving = [-3.4, -2.2, -1.0, 0.2];
  private clock = 0;

  constructor() {
    this.group.position.x = this.ox;
    const m = new Mason();
    const { grid, spots, group } = this;
    const floor = tileFloor(14.4, 15.4, '#fdf3dc', '#f6dfb8');
    floor.position.set(0, 0, 1.5);
    group.add(floor);
    shell(group, { hw: 7, z0: -6, z1: 9, h: 3.4, wall: '#fff5e0', low: '#ffd9a0' });

    // 배식대와 반찬
    m.box(5.6, 0.62, 0.62, '#ffffff', [-1.4, 0.31, -4.65], 0.03).box(5.7, 0.05, 0.72, '#cfd8e0', [-1.4, 0.645, -4.65], 0.02).box(5.6, 0.16, 0.03, '#ffb45e', [-1.4, 0.45, -4.325], 0.01);
    m.box(5.6, 0.03, 0.26, '#dbe4ea', [-1.4, 0.5, -4.2], 0.012); // 식판을 미는 선반
    const dish = (x: number, fill: string, bits: string, n: number) => {
      m.box(0.86, 0.1, 0.46, '#aebac6', [x, 0.7, -4.68], 0.03).box(0.76, 0.05, 0.38, fill, [x, 0.745, -4.68], 0.02);
      for (let i = 0; i < n; i++) m.put(ball(8), bits, [x - 0.3 + (i % 6) * 0.12, 0.775, -4.8 + Math.floor(i / 6) * 0.12], { scale: [0.05, 0.035, 0.05] });
    };
    dish(-3.4, '#ffffff', '#fffdf2', 18); dish(-2.4, '#e9b45c', '#8fbf5f', 9); dish(-1.4, '#d2683c', '#8a4a2a', 15); dish(-0.4, '#e4573d', '#f3e2c0', 12); dish(0.6, '#fff0c4', '#ef4b56', 15);
    grid.block(-1.4, -4.9, 5.8, 1.4);
    grid.block(0, -5.7, 14, 0.7);
    // 주방: 솥, 냉장고, 모자 쓴 조리사
    m.box(3.4, 0.75, 0.5, '#d9e1e8', [-1.6, 0.375, -5.7], 0.03);
    for (let i = 0; i < 3; i++) m.put(tube(0.22, 0.2, 0.32), '#aab7c4', [-2.7 + i * 1.1, 0.91, -5.72]).put(tube(0.225, 0.225, 0.03), '#c6d0d9', [-2.7 + i * 1.1, 1.08, -5.72]).put(ball(8), '#4a5568', [-2.7 + i * 1.1, 1.11, -5.72], { scale: 0.03 });
    m.box(1.0, 1.9, 0.6, '#e8eff4', [2.6, 0.95, -5.65], 0.04).box(0.02, 1.8, 0.02, '#b8c4d0', [2.6, 0.95, -5.34], 0.004);
    m.box(3.2, 0.06, 0.3, WOOD, [-1.6, 1.75, -5.82], 0.02);
    for (let i = 0; i < 8; i++) m.put(tube(0.12, 0.09, 0.07), i % 2 ? '#ffffff' : BRIGHT[i % 5], [-2.95 + i * 0.38, 1.82, -5.82]);
    for (const [i, x] of [-2.6, -0.4].entries()) {
      const body = new Body(40 + i);
      body.wear({ ...defaultLook(i ? 3 : 7), hair: i ? 'short' : 'bob', top: 'chef', bottom: 'chef', shoes: 'chef', hat: 'chef', glasses: i === 1, colors: {} });
      body.root.position.set(x, 0, -5.22);
      body.root.scale.setScalar(1.42);
      group.add(body.root);
      this.cooks.push({ body, seed: i * 3 });
    }
    // 오늘의 급식 그림
    const menu = flat(1.9, 1.1, painting(512, 296, (c) => {
      c.fillStyle = '#3f7d68'; c.fillRect(0, 0, 512, 296); c.strokeStyle = '#d9a566'; c.lineWidth = 16; c.strokeRect(0, 0, 512, 296);
      [['#ffffff', '#fffdf2'], ['#f0c36b', '#8fbf5f'], ['#d2683c', '#8a4a2a'], ['#e4573d', '#ffd9b0'], ['#fff0c4', '#ef4b56']].forEach(([a, b], i) => {
        const x = 90 + (i % 3) * 165, y = i < 3 ? 92 : 206;
        c.fillStyle = '#eef3f6'; c.beginPath(); c.arc(x + (i > 2 ? 82 : 0), y, 48, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(x + (i > 2 ? 82 : 0), y, 36, 0, 7); c.fill();
        c.fillStyle = b; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + (i > 2 ? 82 : 0) + Math.cos(k) * 18, y + Math.sin(k * 2) * 16, 8, 0, 7); c.fill(); }
      });
    }));
    menu.position.set(4.9, 1.95, -5.96);
    const name = sign('급식실', '#f0785a', 1.9, 0.5);
    name.position.set(-1.6, 2.75, -5.96);
    group.add(menu, name);

    // 긴 식탁 넷. 선생님을 바라보는 쪽부터 앉는다.
    const tables: [number, number][] = [[-2.35, 1.5], [2.35, 1.5], [-2.35, -1.5], [2.35, -1.5]];
    tables.forEach(([x, z], i) => {
      m.box(3.1, 0.06, 0.82, '#fff7e6', [x, 0.55, z], 0.03).box(3.12, 0.03, 0.84, BRIGHT[i], [x, 0.522, z], 0.015);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.put(tube(0.035, 0.03, 0.52, 12), '#c3ccd4', [x + a * 1.35, 0.26, z + b * 0.3]);
      grid.block(x, z, 3.1, 0.82);
    });
    for (const back of [false, true]) tables.forEach(([x, z], i) => {
      for (const dx of [0, -1.0, 1.0]) {
        const s = back ? 1 : -1, yaw = back ? Math.PI : 0;
        stool(m, grid, spots, x + dx, z + s * 0.68, yaw, BRIGHT[(i + 1) % 5]);
        const tray = PROPS.trayFull();
        tray.position.set(x + dx, 0.585, z + s * 0.2);
        tray.rotation.y = yaw + Math.PI;
        tray.visible = false;
        group.add(tray);
        this.trays.set(this.key(x + dx, z + s * 0.66), tray);
      }
    });
    // 물통과 컵, 식판 돌려놓는 수레
    m.box(0.5, 0.75, 1.1, WOOD, [-6.6, 0.375, 0.2], 0.03).put(tube(0.17, 0.17, 0.4), '#bfe6f7', [-6.6, 0.96, 0]).put(tube(0.18, 0.18, 0.05), '#5aa9e6', [-6.6, 1.18, 0]);
    for (let i = 0; i < 5; i++) m.put(tube(0.04, 0.032, 0.09), BRIGHT[i], [-6.5, 0.8, 0.3 + (i % 3) * 0.11]);
    grid.block(-6.6, 0.2, 0.5, 1.1);
    spots.add('water', { x: -6.05, z: -0.1, yaw: -Math.PI / 2 }, { x: -6.0, z: 0.5, yaw: -Math.PI / 2 });
    m.box(0.7, 0.05, 1.5, '#c6d0d9', [6.35, 0.62, 0.2], 0.02).box(0.7, 0.05, 1.5, '#c6d0d9', [6.35, 0.25, 0.2], 0.02);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.put(tube(0.025, 0.025, 0.66, 8), '#8d99a8', [6.35 + a * 0.32, 0.33, 0.2 + b * 0.7]);
    for (let i = 0; i < 5; i++) m.box(0.42, 0.03, 0.32, i % 2 ? '#dfe6ec' : '#cdd7df', [6.35, 0.66 + i * 0.03, -0.2], 0.01);
    m.put(tube(0.2, 0.17, 0.3), '#7cc47f', [6.35, 0.8, 0.6]);
    grid.block(6.35, 0.2, 0.7, 1.5);
    for (let i = 0; i < 4; i++) spots.add('return', { x: 5.72, z: -0.3 + i * 0.34, yaw: Math.PI / 2 });

    this.door = wallDoor(group, m, '#7cc4a0', -6.96, 3.2, -1);
    spots.add('door', { x: -6.45, z: 3.2, yaw: -Math.PI / 2 });
    commonSpots(spots, { x: -5.2, z: 3.3 });
    for (const [x, z] of [[-2.35, 1.5], [2.35, 1.5], [-2.35, -1.5], [2.35, -1.5]]) for (const s of [-1, 1]) spots.add('hide', { x: x + s * 1.0, z, yaw: 0, via: [x + s * 1.95, z], seat: true });
    spots.add('hide', { x: 6.4, z: 1.45, yaw: -1.2 }, { x: -6.5, z: 1.2, yaw: 1.2 }, { x: 2.6, z: -4.95, yaw: 0 }, { x: 4.6, z: -4.9, yaw: 0 });

    // 벽 장식
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.put(ball(14), ['#ef4b56', '#f58a3c', '#ffd23e', '#7cc47f', '#9b6fd6'][i], [s * 6.95, 2.0 + (i % 2) * 0.25, 4.6 + i * 0.75], { scale: [0.04, 0.17, 0.17] }).box(0.03, 0.08, 0.02, '#5a8f52', [s * 6.93, 2.2 + (i % 2) * 0.25, 4.6 + i * 0.75], 0.005);
    group.add(m.mesh());
  }
  private key(x: number, z: number) { return `${x.toFixed(1)},${z.toFixed(1)}`; }
  tray(place: { x: number; z: number }, on: boolean) { const t = this.trays.get(this.key(place.x, place.z)); if (t) t.visible = on; }
  clearTrays() { this.trays.forEach((t) => { t.visible = false; }); }
  update(dt: number) {
    this.clock += dt;
    for (const c of this.cooks) {
      const t = this.clock + c.seed;
      c.body.apply(t % 11 < 2.2 ? ANIMS.wave(t, { seed: c.seed, beat: 0 }) : ANIMS.cook(t * 0.8, { seed: c.seed, beat: 0 }));
      c.body.face(t % 11 < 2.2 ? 'joy' : 'happy', t % 3.7 < 0.12, 0);
    }
  }
}
