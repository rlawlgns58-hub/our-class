// 교실. 선생님은 앞쪽(+z)에 서서 아이들을 본다.
import * as THREE from 'three';
import { flat, shell, WOOD, woodFloor } from './interior';
import { ball, Mason, painting, pill, ring, shape, tube } from './mason';
import { Grid } from './pathfinding';
import { Spots } from './spots';

export interface Area {
  group: THREE.Group;
  /** 월드에서 이 장소의 가운데 x */
  ox: number;
  grid: Grid;
  spots: Spots;
  /** 선생님이 처음 서는 곳과 걸어 다닐 수 있는 네모 */
  stand: { x: number; z: number; yaw: number };
  bounds: { x0: number; x1: number; z0: number; z1: number };
  /** 바닥이 평평하지 않은 곳(계단)의 높이 */
  floorAt?(x: number): number;
}
export interface Toy { mesh: THREE.Mesh; x: number; z: number; out: boolean }
export type Sky = 'day' | 'rain' | 'snow' | 'evening' | 'night';

const CREAM = '#fff3dd';
const MINT = '#a9d8c8';
const CORAL = '#f0785a';
const YELLOW = '#ffc94d';
const BLUE = '#5aa9e6';
const LEAF = '#7cc47f';
const LILAC = '#b79be8';
const BRIGHT = [CORAL, YELLOW, BLUE, LEAF, LILAC];


export function drawSky(c: CanvasRenderingContext2D, sky: Sky) {
  const [a, b] = { day: ['#7fc8f5', '#dff3ff'], rain: ['#8d9fb5', '#c6d2de'], snow: ['#b4c8de', '#eef4fa'], evening: ['#f59a6b', '#ffe0a8'], night: ['#3b4a86', '#8c8fc4'] }[sky];
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(0, 0, 512, 256);
  if (sky === 'night') { c.fillStyle = '#fff4c4'; c.beginPath(); c.arc(400, 60, 24, 0, 7); c.fill(); for (let i = 0; i < 30; i++) { c.beginPath(); c.arc((i * 97) % 512, (i * 37) % 150, 1.5 + (i % 2), 0, 7); c.fill(); } }
  if (sky === 'day' || sky === 'evening') {
    c.fillStyle = sky === 'day' ? '#fff6b8' : '#fff0c0'; c.beginPath(); c.arc(410, 62, 26, 0, 7); c.fill();
  }
  c.fillStyle = sky === 'rain' ? '#dfe5ec' : sky === 'night' ? '#7f86bd' : '#ffffff';
  for (const [x, y, s] of [[90, 60, 1], [240, 40, 0.8], [330, 92, 0.6]]) for (const [dx, dy, r] of [[-22, 4, 14], [0, -4, 20], [22, 4, 14]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); }
  const hill = (color: string, y: number, h: number, p: number) => { c.fillStyle = color; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 512; x += 8) c.lineTo(x, y + Math.sin(x / 70 + p) * h); c.lineTo(512, 256); c.fill(); };
  hill(sky === 'snow' ? '#e4edf4' : sky === 'night' ? '#4f7a72' : '#a5d68f', 178, 14, 0);
  hill(sky === 'snow' ? '#ffffff' : sky === 'night' ? '#406a62' : '#82c274', 206, 10, 2);
  if (sky === 'rain') { c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = (i * 97) % 512, y = (i * 53) % 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 14); c.stroke(); } }
  if (sky === 'snow') { c.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { c.beginPath(); c.arc((i * 97) % 512, (i * 61) % 256, 2 + (i % 3), 0, 7); c.fill(); } }
}

export class Classroom implements Area {
  readonly group = new THREE.Group();
  readonly ox = 0;
  readonly grid = new Grid(-7, -6, 14, 14.8);
  readonly spots = new Spots();
  readonly stand = { x: 0, z: 6.2, yaw: Math.PI };
  readonly bounds = { x0: -6.7, x1: 6.7, z0: -5.7, z1: 8.4 };
  readonly toys: Toy[] = [];
  readonly tableware = new THREE.Group();
  readonly beds = new THREE.Group();
  readonly toiletDoor = new THREE.Group();
  readonly outDoor = new THREE.Group();
  readonly closet = new THREE.Group();
  readonly disco = new THREE.Group();
  readonly basket: [number, number] = [-3.3, -4.9];
  private skyTex: THREE.CanvasTexture;

  constructor(kids: number) {
    const m = new Mason();
    const { spots, grid } = this;

    // 바닥
    const floor = woodFloor(14.4, 15.8);
    floor.position.set(0, 0, 1.6);
    this.group.add(floor);
    shell(this.group, { hw: 7, z0: -6, z1: 9.2, h: 3.6, wall: CREAM, low: MINT });
    this.frontWall(m);

    // 창문
    this.skyTex = painting(512, 256, (c) => drawSky(c, 'day'));
    for (const x of [-2.15, 2.15]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.55), new THREE.MeshBasicMaterial({ map: this.skyTex, toneMapped: false }));
      w.position.set(x, 2.1, -5.98);
      this.group.add(w);
      for (const [bw, bh, dx, dy] of [[3.5, 0.1, 0, 0.8], [3.5, 0.1, 0, -0.8], [0.1, 1.7, 1.7, 0], [0.1, 1.7, -1.7, 0], [0.06, 1.6, 0, 0], [3.4, 0.05, 0, 0.1]]) m.box(bw, bh, 0.1, '#ffffff', [x + dx, 2.1 + dy, -5.94], 0.02);
      m.box(3.7, 0.07, 0.3, WOOD, [x, 1.25, -5.86], 0.02);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.put(pill(0.075, 1.5), i % 2 ? '#ffd98a' : '#ffe7b3', [x + s * (1.95 - i * 0.1), 2.08, -5.83 + (i % 2) * 0.04]);
      m.put(tube(0.025, 0.025, 4.3, 10), WOOD, [x, 2.98, -5.83], { rot: [0, 0, Math.PI / 2] });
      m.put(tube(0.1, 0.075, 0.16), CORAL, [x + 1.1, 1.36, -5.82]);
      for (let i = 0; i < 6; i++) m.put(ball(10), LEAF, [x + 1.1 + Math.sin(i * 2.1) * 0.08, 1.52 + (i % 3) * 0.05, -5.82 + Math.cos(i * 2.1) * 0.06], { scale: [0.06, 0.09, 0.05] });
    }
    // 가랜드
    for (let i = 0; i < 21; i++) {
      const k = i / 20;
      const y = 3.42 - Math.abs(Math.sin(k * Math.PI * 4)) * 0.22;
      m.put(shape('flag', () => new THREE.ConeGeometry(0.15, 0.26, 3)), BRIGHT[i % 5], [-6.4 + k * 12.8, y, -5.9], { rot: [Math.PI, 0, 0], scale: [1, 1, 0.12] });
    }
    // 벽에 붙은 아이들 그림
    const art = painting(1024, 256, (c) => {
      for (let i = 0; i < 6; i++) {
        c.save(); c.translate(12 + i * 170, 14); c.fillStyle = '#fff'; c.fillRect(0, 0, 150, 220);
        c.fillStyle = ['#ffe5dc', '#e0f2ff', '#fff4c9', '#e5f7e1', '#f1e8ff', '#ffe9f1'][i]; c.fillRect(10, 10, 130, 200);
        c.lineWidth = 6; c.lineCap = 'round';
        const col = BRIGHT[i % 5];
        if (i % 3 === 0) { c.fillStyle = col; c.fillRect(40, 100, 70, 70); c.beginPath(); c.moveTo(28, 102); c.lineTo(75, 55); c.lineTo(122, 102); c.fill(); c.fillStyle = '#fff'; c.fillRect(64, 130, 24, 40); }
        else if (i % 3 === 1) { c.strokeStyle = LEAF; c.beginPath(); c.moveTo(75, 180); c.lineTo(75, 110); c.stroke(); c.fillStyle = col; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(75 + Math.cos(k * 1.047) * 24, 90 + Math.sin(k * 1.047) * 24, 14, 0, 7); c.fill(); } c.fillStyle = YELLOW; c.beginPath(); c.arc(75, 90, 14, 0, 7); c.fill(); }
        else { BRIGHT.forEach((b, k) => { c.strokeStyle = b; c.lineWidth = 9; c.beginPath(); c.arc(75, 150, 58 - k * 9, Math.PI, 0); c.stroke(); }); }
        c.restore();
      }
    });
    for (const s of [-1, 1]) {
      const a = flat(4, 1, art, { transparent: true });
      a.position.set(s * 6.96, 2.0, s < 0 ? 1.2 : -3.6 + 3);
      a.rotation.y = -s * Math.PI / 2;
      this.group.add(a);
    }

    // 모임 매트
    const rug = painting(512, 512, (c) => {
      const colors = ['#6db8ea', '#fff0c4', '#f59a5c', '#fff0c4', '#7cc88e', '#fff0c4', '#ffcf52'];
      c.fillStyle = colors[0]; c.fillRect(0, 0, 512, 512);
      colors.forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(256, 256, 254 - i * 34, 0, 7); c.fill(); });
      c.fillStyle = '#fff8e4'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; c.beginPath(); c.arc(256 + Math.cos(a) * 15, 256 + Math.sin(a) * 15, 10, 0, 7); c.fill(); }
    });
    const mat = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95 }));
    mat.rotation.x = -Math.PI / 2;
    mat.position.set(0, 0.012, 1.3);
    mat.receiveShadow = true;
    this.group.add(mat);

    // 책상과 의자
    const tables = Math.max(3, Math.ceil(kids / 4));
    const tops = [CORAL, BLUE, YELLOW, LEAF, LILAC, CORAL];
    for (let i = 0; i < Math.min(6, tables); i++) {
      const x = ((i % 3) - 1) * 2.75;
      const z = tables > 3 ? (i < 3 ? -2.35 : -4.35) : -2.75;
      m.box(1.35, 0.06, 0.75, WOOD, [x, 0.55, z], 0.03);
      m.box(1.37, 0.03, 0.77, tops[i], [x, 0.525, z], 0.015);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.put(tube(0.035, 0.028, 0.52, 12), '#fffaf0', [x + a * 0.56, 0.26, z + b * 0.27]);
      grid.block(x, z, 1.35, 0.75);
      spots.add('hide', { x, z, yaw: 0, via: [x, z + 0.75], seat: true });
      const seats: [number, number, number][] = [[-0.36, -0.62, 0], [0.36, -0.62, 0], [-0.98, 0, Math.PI / 2], [0.98, 0, -Math.PI / 2]];
      for (const [dx, dz, yaw] of seats) {
        const cx = x + dx, cz = z + dz;
        const fx = Math.sin(yaw), fz = Math.cos(yaw);
        m.box(0.36, 0.05, 0.34, tops[(i + 1) % 5], [cx, 0.31, cz], 0.02, [0, yaw, 0]);
        m.box(0.36, 0.2, 0.045, tops[(i + 1) % 5], [cx - fx * 0.17, 0.5, cz - fz * 0.17], 0.02, [0, yaw, 0]);
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.put(tube(0.018, 0.018, 0.3, 8), '#fffaf0', [cx + (a * fz * 0.14 + b * fx * 0.13), 0.15, cz + (-a * fx * 0.14 + b * fz * 0.13)]);
        grid.block(cx, cz, 0.2, 0.2);
        spots.add('chair', { x: cx + fx * 0.02, z: cz + fz * 0.02, yaw, via: [cx - fx * 0.5, cz - fz * 0.5], seat: true });
        // 간식
        const plate = new Mason().put(tube(0.1, 0.07, 0.02), '#ffffff', [0, 0.59, 0]).put(ball(12), '#f2b45c', [0.02, 0.62, 0], { scale: [0.045, 0.03, 0.045] }).put(ball(10), '#e8505b', [-0.045, 0.615, 0.02], { scale: 0.022 }).put(tube(0.032, 0.026, 0.08), BLUE, [0.13, 0.62, 0.02]).mesh();
        plate.position.set(cx + fx * 0.38, 0, cz + fz * 0.38);
        plate.rotation.y = yaw;
        this.tableware.add(plate);
      }
    }
    this.tableware.visible = false;
    this.group.add(this.tableware);

    this.blockCorner(m);
    this.houseCorner(m);
    this.artCorner(m);
    this.bookCorner(m);
    this.sinks(m);
    this.lockers(m, kids);
    this.doors(m);
    this.dressing();

    // 앉는 자리: 부채꼴 세 줄
    const rows: [number, number][] = [[1.85, 6], [2.6, 8], [3.35, 10]];
    for (const [r, n] of rows) for (let i = 0; i < n; i++) {
      const c = Math.ceil(i / 2) * (i % 2 ? 1 : -1) + (n % 2 ? 0 : -0.5); // 가운데부터
      const a = Math.PI + (c / n) * 2.5;
      const x = Math.sin(a) * r, z = 2.7 + Math.cos(a) * r * 0.86;
      spots.add('mat', { x, z, yaw: 0 });
    }
    for (let i = 0; i < 24; i++) {
      const row = Math.floor(i / 8);
      spots.add('nap', { x: -3.85 + (i % 8) * 1.1, z: 2.75 - row * 1.55, yaw: 0 });
    }
    // 가운데부터 채우고 앞뒤 줄은 어긋나게
    for (const [z, n, shift] of [[1.9, 5, 0], [0.75, 6, 0], [2.95, 4, 0], [-0.35, 7, 0], [3.8, 2, 0]]) {
      const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 1.2 + shift).sort((a, b) => Math.abs(a) - Math.abs(b));
      spots.add('dance', ...xs.map((x) => ({ x, z, yaw: 0 })));
    }
    for (let i = 0; i < 12; i++) {
      const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
      spots.add('front', { x: (k % 6) * 0.72, z: 3.75 - Math.floor(i / 8) * 0.7, yaw: 0 });
    }
    for (let i = 0; i < 24; i++) spots.add('line', { x: -4.6 + (i % 14) * 0.62, z: 0.55 - Math.floor(i / 14) * 0.7, yaw: Math.PI / 2 * -1 });
    for (let i = 0; i < 8; i++) spots.add('window', { x: -3.6 + i * 1.0, z: -5.35, yaw: Math.PI });

    const beds = new Mason();
    for (let i = 0; i < Math.min(24, Math.max(8, kids)); i++) {
      const row = Math.floor(i / 8);
      const x = -3.85 + (i % 8) * 1.1, z = 2.75 - row * 1.55;
      beds.box(0.84, 0.07, 1.36, BRIGHT[i % 5], [x, 0.035, z - 0.12], 0.03);
      beds.box(0.62, 0.09, 0.3, '#ffffff', [x, 0.09, z - 0.58], 0.04);
    }
    this.beds.add(beds.mesh());
    this.beds.visible = false;
    this.group.add(this.beds);

    // 춤출 때 켜지는 불빛
    const glow = painting(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 10, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    for (let i = 0; i < 7; i++) {
      const spot = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32), new THREE.MeshBasicMaterial({ map: glow, toneMapped: false, color: ['#ff5f7e', '#ffd23e', '#4cc9ff', '#7dff9b', '#c08bff'][i % 5], transparent: true, opacity: 0.3, depthWrite: false }));
      spot.rotation.x = -Math.PI / 2;
      this.disco.add(spot);
    }
    this.disco.visible = false;
    this.group.add(this.disco);
    this.group.add(m.mesh());
  }

  setSky(sky: Sky) {
    drawSky((this.skyTex.image as HTMLCanvasElement).getContext('2d')!, sky);
    this.skyTex.needsUpdate = true;
  }

  /** 선생님 등 뒤의 벽: 칠판, 책상, 화분 */
  private frontWall(m: Mason) {
    this.grid.block(-4.6, 8.5, 1.5, 0.6);
    const board = flat(4.4, 1.5, painting(1024, 350, (c) => {
      c.fillStyle = '#3f7d68'; c.fillRect(0, 0, 1024, 350);
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.arc(140, 120, 42, 0, 7); for (let i = 0; i < 8; i++) { const a = i * 0.785; c.moveTo(140 + Math.cos(a) * 58, 120 + Math.sin(a) * 58); c.lineTo(140 + Math.cos(a) * 80, 120 + Math.sin(a) * 80); } c.stroke();
      c.strokeStyle = '#ffd98a'; c.beginPath(); c.moveTo(720, 260); c.lineTo(720, 160); c.lineTo(790, 100); c.lineTo(860, 160); c.lineTo(860, 260); c.closePath(); c.moveTo(775, 260); c.lineTo(775, 205); c.lineTo(808, 205); c.lineTo(808, 260); c.stroke();
      c.strokeStyle = '#ffb3c4'; for (let i = 0; i < 4; i++) { const x = 330 + i * 90; c.beginPath(); c.arc(x, 200, 20, 0, 7); c.moveTo(x, 220); c.lineTo(x, 275); c.moveTo(x - 26, 242); c.lineTo(x + 26, 242); c.stroke(); }
    }));
    board.position.set(0, 1.85, 9.14); board.rotation.y = Math.PI;
    this.group.add(board);
    m.box(4.6, 0.1, 0.08, WOOD, [0, 2.64, 9.12], 0.02).box(4.6, 0.08, 0.16, WOOD, [0, 1.06, 9.08], 0.02);
    m.box(1.5, 0.06, 0.6, WOOD, [-4.6, 0.74, 8.5], 0.03).box(1.4, 0.7, 0.05, '#fffaf0', [-4.6, 0.36, 8.3], 0.02);
    m.put(tube(0.05, 0.04, 0.1), CORAL, [-4.1, 0.82, 8.5]).box(0.3, 0.05, 0.22, BLUE, [-4.8, 0.795, 8.5], 0.02).box(0.28, 0.05, 0.2, YELLOW, [-4.78, 0.845, 8.5], 0.02);
    // 꽃 화분: 물을 줄 수 있다
    for (let i = 0; i < 4; i++) {
      const x = 2.2 + i * 0.42, z = -5.6;
      m.put(tube(0.14, 0.1, 0.22), BRIGHT[(i + 1) % 5], [x, 0.11, z]).put(tube(0.014, 0.014, 0.34, 6), LEAF, [x, 0.36, z]);
      for (let k = 0; k < 5; k++) m.put(ball(8), BRIGHT[i], [x + Math.sin(k * 1.257) * 0.06, 0.56 + Math.cos(k * 1.257) * 0.06, z + 0.02], { scale: 0.035 });
      m.put(ball(8), '#fff3b8', [x, 0.56, z + 0.045], { scale: 0.03 });
      this.spots.add('flower', { x, z: z + 0.68, yaw: Math.PI });
    }
    this.grid.block(2.83, -5.6, 1.6, 0.3);
    this.spots.add('hide', { x: 6.45, z: 0.35, yaw: -0.6 }, { x: 6.5, z: 5.0, yaw: -0.8 }, { x: -6.5, z: 0.95, yaw: 1 }, { x: 3.75, z: -5.55, yaw: 0 }, { x: -4.1, z: -5.6, yaw: 0 }, { x: 6.6, z: -4.6, yaw: -0.5 }, { x: 5.2, z: -5.15, yaw: 0 }, { x: -6.55, z: -2.4, yaw: 1 });
  }

  private blockCorner(m: Mason) {
    const [cx, cz] = [-5.2, -4.4];
    m.put(tube(1.35, 1.35, 0.02, 48), '#bfe3f7', [cx, 0.012, cz]).put(tube(1.15, 1.15, 0.02, 48), '#d9effb', [cx, 0.016, cz]);
    // 선반
    m.box(2.3, 0.9, 0.36, WOOD, [-5.6, 0.45, -5.72], 0.03);
    for (let i = 0; i < 6; i++) m.box(0.66, 0.34, 0.04, i % 2 ? '#fffaf0' : BRIGHT[i % 5], [-6.34 + (i % 3) * 0.74, i < 3 ? 0.24 : 0.65, -5.53], 0.02);
    for (let i = 0; i < 3; i++) m.put(ball(14), BRIGHT[(i + 2) % 5], [-6.3 + i * 0.35, 1.0, -5.7], { scale: 0.1 });
    this.grid.block(-5.6, -5.72, 2.3, 0.36);
    // 바구니
    const [bx, bz] = this.basket;
    m.put(tube(0.3, 0.24, 0.34, 24), '#f4b860', [bx, 0.17, bz]).put(tube(0.27, 0.27, 0.02, 24), '#9c6a35', [bx, 0.335, bz]).put(ring(0.3, 0.03), '#fff3dd', [bx, 0.34, bz], { rot: [Math.PI / 2, 0, 0] });
    this.grid.block(bx, bz, 0.4, 0.4);
    this.spots.add('basket', { x: bx, z: bz + 0.55, yaw: Math.PI }, { x: bx + 0.55, z: bz, yaw: -Math.PI / 2 });
    for (const [a, r] of [[0.3, 0.75], [1.5, 0.8], [2.7, 0.8], [4.0, 0.7], [5.2, 0.8]]) {
      const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
      this.spots.add('blocks', { x, z, yaw: Math.atan2(cx - x, cz - z) });
    }
    // 흩어질 장난감
    const make = [
      (c: string) => new Mason().box(0.15, 0.15, 0.15, c, [0, 0.075, 0], 0.02),
      (c: string) => new Mason().put(tube(0.07, 0.07, 0.15), c, [0, 0.075, 0]),
      (c: string) => new Mason().put(shape('roof', () => new THREE.ConeGeometry(0.1, 0.14, 4)), c, [0, 0.07, 0]),
      (c: string) => new Mason().box(0.2, 0.07, 0.1, c, [0, 0.07, 0], 0.03).box(0.1, 0.07, 0.09, '#dff2ff', [0, 0.13, 0], 0.03).put(ball(8), '#3a3d4a', [0.06, 0.03, 0.05], { scale: 0.03 }).put(ball(8), '#3a3d4a', [-0.06, 0.03, 0.05], { scale: 0.03 }).put(ball(8), '#3a3d4a', [0.06, 0.03, -0.05], { scale: 0.03 }).put(ball(8), '#3a3d4a', [-0.06, 0.03, -0.05], { scale: 0.03 }),
      (c: string) => new Mason().put(ball(16), c, [0, 0.09, 0], { scale: 0.09 }).put(ring(0.088, 0.008), '#ffffff', [0, 0.09, 0]),
    ];
    for (let i = 0; i < 16; i++) {
      const mesh = make[i % 5](BRIGHT[(i * 2 + 1) % 5]).mesh();
      mesh.visible = false;
      this.group.add(mesh);
      this.toys.push({ mesh, x: 0, z: 0, out: false });
    }
  }

  /** 장난감을 아이 앞에 하나 꺼내 놓는다. */
  dropToy(x: number, z: number) {
    const t = this.toys.find((k) => !k.out);
    if (!t || !this.grid.free(x, z)) return;
    t.out = true;
    t.x = x; t.z = z;
    t.mesh.position.set(x, 0, z);
    t.mesh.rotation.y = Math.random() * 6;
    this.group.add(t.mesh);
    t.mesh.visible = true;
  }

  private houseCorner(m: Mason) {
    const [cx, cz] = [5.2, -4.4];
    m.box(2.5, 0.02, 2.2, '#ffdbe4', [cx, 0.011, cz], 0.009);
    // 부엌
    m.box(0.9, 0.62, 0.42, '#ffffff', [4.75, 0.31, -5.68], 0.03).box(0.94, 0.05, 0.46, WOOD, [4.75, 0.64, -5.68], 0.02);
    for (const s of [-1, 1]) m.put(tube(0.1, 0.1, 0.02), '#4b5568', [4.75 + s * 0.2, 0.675, -5.68]);
    m.put(tube(0.09, 0.08, 0.1), CORAL, [4.55, 0.735, -5.68]).box(0.36, 0.3, 0.03, '#cfe3ee', [4.75, 0.3, -5.47], 0.02);
    m.box(0.62, 1.15, 0.45, MINT, [5.75, 0.575, -5.68], 0.05).box(0.5, 0.02, 0.02, '#ffffff', [5.75, 0.72, -5.45], 0.008).box(0.03, 0.2, 0.03, '#ffffff', [5.55, 0.9, -5.44], 0.01);
    // 지붕
    for (const s of [-1, 1]) m.box(1.5, 0.08, 0.5, CORAL, [5.2 + s * 0.62, 1.78, -5.72], 0.03, [0, 0, -s * 0.5]);
    for (const x of [4.1, 6.3]) m.put(tube(0.035, 0.035, 1.5, 10), '#ffffff', [x, 0.75, -5.6]);
    this.grid.block(5.2, -5.68, 2.3, 0.45);
    m.put(tube(0.38, 0.38, 0.04, 28), '#fffaf0', [cx, 0.4, cz]).put(tube(0.05, 0.12, 0.38), WOOD, [cx, 0.2, cz]);
    m.put(ball(14), '#f7a8b8', [cx, 0.47, cz], { scale: [0.075, 0.06, 0.075] }).put(tube(0.045, 0.035, 0.05), BLUE, [cx + 0.2, 0.44, cz + 0.08]).put(tube(0.045, 0.035, 0.05), YELLOW, [cx - 0.2, 0.44, cz - 0.05]);
    this.grid.block(cx, cz, 0.5, 0.5);
    // 곰 인형
    m.put(ball(16), '#c98d5a', [6.55, 0.17, -4.0], { scale: [0.15, 0.17, 0.13] }).put(ball(16), '#c98d5a', [6.53, 0.42, -4.0], { scale: 0.13 });
    for (const s of [-1, 1]) m.put(ball(10), '#c98d5a', [6.55, 0.53, -4.0 + s * 0.09], { scale: 0.05 });
    m.put(ball(10), '#ffe6c4', [6.42, 0.39, -4.0], { scale: 0.05 }).put(ball(8), '#33241f', [6.375, 0.405, -4], { scale: 0.015 });
    for (const s of [-1, 1]) m.put(ball(8), '#33241f', [6.42, 0.46, -4 + s * 0.05], { scale: 0.014 });
    this.spots.add('house', { x: 4.72, z: -5.1, yaw: Math.PI }, { x: cx - 0.68, z: cz, yaw: Math.PI / 2 }, { x: cx + 0.68, z: cz, yaw: -Math.PI / 2 }, { x: cx, z: cz + 0.7, yaw: Math.PI });
  }

  private artCorner(m: Mason) {
    const paper = [painting(128, 160, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 160); c.fillStyle = YELLOW; c.beginPath(); c.arc(94, 34, 17, 0, 7); c.fill(); c.fillStyle = LEAF; c.fillRect(0, 118, 128, 42); c.fillStyle = CORAL; c.fillRect(30, 76, 44, 44); c.fillStyle = BLUE; c.beginPath(); c.moveTo(22, 78); c.lineTo(52, 48); c.lineTo(82, 78); c.fill(); }),
      painting(128, 160, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 160); BRIGHT.forEach((b, i) => { c.strokeStyle = b; c.lineWidth = 9; c.beginPath(); c.arc(64, 110, 54 - i * 9, Math.PI, 0); c.stroke(); }); })];
    for (let i = 0; i < 4; i++) {
      const z = -1.9 + i * 0.85;
      m.box(0.05, 0.78, 0.62, WOOD, [-6.55, 0.78, z], 0.02, [0, 0, 0.16]);
      for (const s of [-1, 1]) m.put(tube(0.022, 0.022, 1.15, 8), '#c99b62', [-6.5, 0.56, z + s * 0.27], { rot: [0, 0, 0.16] });
      m.put(tube(0.02, 0.02, 1.05, 8), '#c99b62', [-6.78, 0.5, z], { rot: [0, 0, -0.2] });
      const p = flat(0.5, 0.62, paper[i % 2]);
      p.position.set(-6.518, 0.82, z);
      p.rotation.set(0, Math.PI / 2, 0);
      const holder = new THREE.Group();
      holder.add(p);
      p.rotation.order = 'YXZ';
      p.rotation.x = -0.16;
      this.group.add(holder);
      m.box(0.09, 0.04, 0.5, '#fffaf0', [-6.44, 0.46, z], 0.015);
      for (let k = 0; k < 4; k++) m.put(tube(0.025, 0.02, 0.05, 10), BRIGHT[k], [-6.43, 0.5, z - 0.16 + k * 0.11]);
      this.spots.add('art', { x: -5.98, z, yaw: -Math.PI / 2 });
    }
    this.grid.block(-6.6, -0.62, 0.45, 3.2);
  }

  private bookCorner(m: Mason) {
    m.box(0.34, 0.85, 1.9, WOOD, [6.75, 0.425, -0.9], 0.03);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) m.box(0.2, 0.27 + (i * 7 % 3) * 0.025, 0.1, BRIGHT[(i * 3 + r) % 5], [6.6, 0.23 + r * 0.39, -1.72 + i * 0.163], 0.012);
    this.grid.block(6.75, -0.9, 0.34, 1.9);
    m.put(tube(0.95, 0.95, 0.02, 40), '#d9f0d3', [5.55, 0.011, -0.9]);
    const seats: [number, number][] = [[5.0, -1.45], [5.75, -1.5], [5.0, -0.5], [5.8, -0.35]];
    seats.forEach(([x, z], i) => {
      m.put(ball(20), BRIGHT[(i + 1) % 5], [x, 0.03, z], { scale: [0.3, 0.05, 0.3] });
      this.spots.add('book', { x, z, yaw: -0.5 });
    });
  }

  private sinks(m: Mason) {
    m.box(0.5, 0.52, 2.0, '#ffffff', [6.7, 0.26, 1.7], 0.04).box(0.54, 0.06, 2.04, BLUE, [6.7, 0.54, 1.7], 0.02);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshStandardMaterial({ color: '#dff1f8', roughness: 0.15, metalness: 0.3 }));
    mirror.position.set(6.96, 1.18, 1.7); mirror.rotation.y = -Math.PI / 2;
    this.group.add(mirror);
    for (let i = 0; i < 3; i++) {
      const z = 1.05 + i * 0.65;
      m.put(ball(18), '#eaf5fa', [6.66, 0.565, z], { scale: [0.18, 0.02, 0.2] });
      m.put(tube(0.018, 0.018, 0.16, 8), '#b8c4d0', [6.86, 0.65, z]).put(tube(0.016, 0.016, 0.13, 8), '#b8c4d0', [6.8, 0.73, z], { rot: [0, 0, Math.PI / 2] });
      m.put(tube(0.03, 0.03, 0.09), BRIGHT[i], [6.86, 0.61, z + 0.2]);
      this.spots.add('sink', { x: 6.2, z, yaw: Math.PI / 2 });
    }
    this.grid.block(6.7, 1.7, 0.5, 2);
  }

  private lockers(m: Mason, kids: number) {
    const n = Math.min(24, Math.max(12, kids));
    const cols = Math.ceil(n / 2);
    const w = 3.6 / cols;
    m.box(0.4, 1.18, 3.75, WOOD, [-6.75, 0.59, 3.3], 0.03);
    for (let i = 0; i < n; i++) {
      const z = 1.5 + w / 2 + (i % cols) * w, y = i < cols ? 0.87 : 0.32;
      m.box(0.04, 0.48, w * 0.88, BRIGHT[i % 5], [-6.55, y, z], 0.02).put(ball(8), '#ffffff', [-6.52, y, z + w * 0.3], { scale: 0.022 });
      this.spots.add('locker', { x: -6.1, z: 1.7 + ((i * 0.62) % 3.2), yaw: -Math.PI / 2 });
    }
    this.grid.block(-6.75, 3.3, 0.4, 3.75);
  }

  private doors(m: Mason) {
    const door = (g: THREE.Group, color: string, x: number, z: number, side: 1 | -1, sign: (k: Mason) => void) => {
      m.box(0.1, 2.0, 0.08, '#ffffff', [x, 1.0, z - 0.52], 0.02).box(0.1, 2.0, 0.08, '#ffffff', [x, 1.0, z + 0.52], 0.02).box(0.1, 0.1, 1.12, '#ffffff', [x, 2.02, z], 0.02);
      m.box(0.03, 1.95, 0.96, '#6b5a4c', [x + side * 0.0, 0.98, z], 0.005);
      const leaf = new Mason().box(0.06, 1.9, 0.94, color, [0, 0.96, 0.47], 0.02).put(ball(10), '#ffe07a', [-side * 0.05, 0.85, 0.82], { scale: 0.035 }).put(tube(0.17, 0.17, 0.02, 24), '#fffaf0', [-side * 0.035, 1.42, 0.47], { rot: [0, 0, Math.PI / 2] });
      sign(leaf);
      g.add(leaf.mesh());
      g.position.set(x - side * 0.04, 0, z - 0.47);
      this.group.add(g);
    };
    door(this.toiletDoor, '#8fc4ee', 6.96, -2.9, 1, (k) => k.put(tube(0.05, 0.07, 0.07), BLUE, [-0.05, 1.38, 0.47], { rot: [0, 0, 0] }).put(ball(12), '#ffffff', [-0.06, 1.44, 0.47], { scale: [0.03, 0.03, 0.06] }));
    door(this.outDoor, '#f7b85c', -6.96, -3.0, -1, (k) => { k.put(ball(12), YELLOW, [0.06, 1.42, 0.47], { scale: [0.02, 0.07, 0.07] }); for (let i = 0; i < 8; i++) k.put(ball(8), YELLOW, [0.055, 1.42 + Math.sin(i * 0.785) * 0.11, 0.47 + Math.cos(i * 0.785) * 0.11], { scale: [0.012, 0.02, 0.02] }); });
    this.spots.add('toilet', { x: 6.45, z: -2.9, yaw: Math.PI / 2 }, { x: 5.8, z: -2.7, yaw: Math.PI / 2 }, { x: 5.3, z: -2.5, yaw: Math.PI / 2 }, { x: 4.9, z: -2.2, yaw: Math.PI / 2 });
    this.spots.add('door', { x: -6.4, z: -3.0, yaw: -Math.PI / 2 });
  }

  private dressing() {
    const m = new Mason();
    // 옷장
    m.box(0.55, 1.6, 1.15, '#f6c6d6', [6.68, 0.8, 4.1], 0.05).box(0.6, 0.08, 1.22, '#ffffff', [6.68, 1.62, 4.1], 0.03);
    for (const s of [-1, 1]) m.box(0.04, 1.4, 0.5, '#fde3ec', [6.4, 0.8, 4.1 + s * 0.27], 0.02).put(ball(10), YELLOW, [6.36, 0.8, 4.1 + s * 0.07], { scale: 0.032 });
    for (const s of [-1, 1]) m.put(ball(12), CORAL, [6.4, 1.62, 4.1 + s * 0.1], { scale: [0.03, 0.06, 0.1], rot: [s * 0.4, 0, 0] });
    // 거울
    m.put(ring(0.5, 0.045), WOOD, [5.75, 0.95, 3.2], { scale: [0.8, 1.45, 1], rot: [0, -0.5, 0] }).box(0.7, 0.06, 0.3, WOOD, [5.75, 0.1, 3.2], 0.02, [0, -0.5, 0]);
    this.closet.add(m.mesh());
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.49, 40), new THREE.MeshStandardMaterial({ color: '#e6f6fd', roughness: 0.1, metalness: 0.35 }));
    glass.scale.set(0.8, 1.45, 1); glass.position.set(5.75, 0.95, 3.2); glass.rotation.y = -0.5;
    this.closet.add(glass);
    this.closet.name = 'closet';
    this.group.add(this.closet);
    this.grid.block(6.68, 4.1, 0.55, 1.2);
    this.grid.block(5.75, 3.2, 0.6, 0.3);
    this.spots.add('mirror', { x: 4.75, z: 3.75, yaw: -0.35 });
  }
}

