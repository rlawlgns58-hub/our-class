// 3층 강당. 무대, 농구 골대, 뜀틀, 평균대가 있고 가운데는 뛰어놀게 비워 둔다.
import * as THREE from 'three';
import { drawSky, type Area, type Sky } from './classroom';
import { BRIGHT, commonSpots, flat, noShadow, shell, sign, wallDoor, woodFloor } from './interior';
import { ball, Mason, painting, pill, ring, tube } from './mason';
import { Grid } from './pathfinding';
import { Spots } from './spots';

export const VAULT = { x: 5.7, z: -0.4 };
export const BEAM = { x: -5.8, z0: -2.6, z1: 1.4, y: 0.28 };
export const HOOPS = [{ x: -7.25, z: -3.2, side: -1 }, { x: 7.25, z: -3.2, side: 1 }];
export const PARACHUTE = { x: 0, z: 1.2, r: 2.5 };

export class Gym implements Area {
  readonly group = new THREE.Group();
  readonly ox = 180;
  readonly grid = new Grid(-8, -7, 16, 15.8);
  readonly spots = new Spots();
  readonly stand = { x: 0, z: 7.0, yaw: Math.PI };
  readonly bounds = { x0: -7.6, x1: 7.6, z0: -4.7, z1: 8.6 };
  readonly door: THREE.Group;
  readonly parachute: THREE.Mesh;
  readonly rope: THREE.Mesh;
  private rest: Float32Array;
  private skyTex: THREE.CanvasTexture;

  constructor() {
    this.group.position.x = this.ox;
    const m = new Mason();
    const { grid, spots, group } = this;
    const floor = woodFloor(16.4, 16.4, 28);
    floor.position.z = 1;
    group.add(floor);
    shell(group, { hw: 8, z0: -7, z1: 9, h: 4.8, wall: '#eef6fb', low: '#9fcdf0', lamps: 4 });

    // 바닥 선
    const line = painting(1024, 768, (c) => {
      c.clearRect(0, 0, 1024, 768); c.lineWidth = 9;
      c.strokeStyle = '#ffffff'; c.strokeRect(20, 20, 984, 728); c.beginPath(); c.moveTo(512, 20); c.lineTo(512, 748); c.stroke();
      c.strokeStyle = '#f0785a'; c.beginPath(); c.arc(512, 384, 235, 0, 7); c.stroke();
      c.strokeStyle = '#4a90d6'; for (const s of [0, 1]) { c.beginPath(); c.arc(s ? 1004 : 20, 384, 170, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2); c.stroke(); }
    });
    const lines = flat(13.4, 10, line, { transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
    lines.rotation.x = -Math.PI / 2;
    lines.position.set(0, 0.006, 0.8);
    group.add(lines);

    // 무대
    m.box(9.4, 0.42, 1.9, '#d9a465', [0, 0.21, -6.05], 0.02).box(9.5, 0.05, 2.0, '#f0c78a', [0, 0.43, -6.05], 0.015);
    for (let i = 0; i < 14; i++) m.box(0.62, 0.3, 0.02, i % 2 ? '#c98f50' : '#d9a465', [-4.35 + i * 0.67, 0.2, -5.09], 0.008);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) m.put(pill(0.13, 2.9), i % 2 ? '#d8485a' : '#c23a4d', [s * (4.6 - i * 0.2), 1.95, -5.5 + (i % 2) * 0.06]);
      m.box(1.1, 0.14, 0.36, '#f0c78a', [s * 3.1, 0.07, -4.92], 0.02).box(1.1, 0.28, 0.2, '#d9a465', [s * 3.1, 0.14, -5.02], 0.02);
    }
    for (let i = 0; i < 16; i++) m.put(ball(14), i % 2 ? '#d8485a' : '#c23a4d', [-4.6 + i * 0.613, 3.42, -5.42], { scale: [0.34, 0.26, 0.09] });
    m.box(9.6, 0.24, 0.12, '#ffc94d', [0, 3.62, -5.42], 0.04);
    grid.block(0, -6.1, 9.6, 2.0);
    const back = flat(8.6, 2.6, painting(1024, 310, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 310); g.addColorStop(0, '#5bb2ee'); g.addColorStop(1, '#dff3ff'); c.fillStyle = g; c.fillRect(0, 0, 1024, 310);
      ['#e5484d', '#f58a3c', '#ffd23e', '#56b870', '#3f7fd9', '#9b6fd6'].forEach((k, i) => { c.strokeStyle = k; c.lineWidth = 20; c.beginPath(); c.arc(512, 330, 270 - i * 20, Math.PI, 0); c.stroke(); });
      c.fillStyle = '#fff'; for (const x of [150, 210, 270, 760, 820, 880]) { c.beginPath(); c.arc(x, 210 + (x % 3) * 10, 46, 0, 7); c.fill(); }
      c.fillStyle = '#86cc78'; c.beginPath(); c.moveTo(0, 310); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, 272 + Math.sin(x / 90) * 14); c.lineTo(1024, 310); c.fill();
    }));
    back.position.set(0, 1.75, -6.94);
    back.receiveShadow = false;
    group.add(back);
    for (let i = 0; i < 12; i++) spots.add('stage', { x: (Math.ceil((i % 6) / 2) * (i % 2 ? 1 : -1) + 0.5 * (i > 5 ? 1 : 0)) * 1.05, z: i < 6 ? -5.5 : -6.3, y: 0.455, yaw: 0, via: [((i % 6) - 2.5) * 0.9, -4.6], seat: true });

    // 창문
    this.skyTex = painting(512, 256, (c) => drawSky(c, 'day'));
    for (const s of [-1, 1]) for (const z of [0.4, 4.4]) {
      if (s < 0 && z > 4) continue;
      const w = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.4), new THREE.MeshBasicMaterial({ map: this.skyTex, toneMapped: false }));
      w.position.set(s * 7.97, 3.1, z); w.rotation.y = -s * Math.PI / 2;
      group.add(w);
      for (const [h, d, dy, dz] of [[0.1, 3.2, 0.72, 0], [0.1, 3.2, -0.72, 0], [1.5, 0.1, 0, 1.55], [1.5, 0.1, 0, -1.55], [1.4, 0.06, 0, 0]]) m.box(0.1, h, d, '#ffffff', [s * 7.94, 3.1 + dy, z + dz], 0.02);
    }
    // 아이 키에 맞춘 낮은 농구 골대
    for (const { x, z, side } of HOOPS) {
      m.put(tube(0.05, 0.05, 1.7, 12), '#5aa9e6', [x + side * 0.25, 0.85, z]).box(0.5, 0.12, 0.6, '#3f7fd9', [x + side * 0.2, 0.06, z], 0.04);
      m.box(0.05, 0.62, 0.86, '#ffffff', [x, 1.75, z], 0.02).box(0.055, 0.28, 0.36, '#f0785a', [x - side * 0.002, 1.68, z], 0.01);
      m.put(ring(0.21, 0.018), '#ef5b4c', [x - side * 0.26, 1.5, z], { rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 10; i++) { const a = i * 0.628; m.put(tube(0.006, 0.006, 0.26, 5), '#ffffff', [x - side * 0.26 + Math.sin(a) * 0.17, 1.37, z + Math.cos(a) * 0.17], { rot: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3] }); }
      grid.block(x + side * 0.2, z, 0.6, 0.7);
    }
    // 뜀틀과 매트
    const { x: vx, z: vz } = VAULT;
    m.box(0.95, 0.06, 1.7, '#5aa9e6', [vx, 0.03, vz - 1.55], 0.03);
    ['#ffc94d', '#7cc47f', '#f0785a'].forEach((c, i) => m.box(0.86 - i * 0.07, 0.15, 0.5 - i * 0.04, c, [vx, 0.08 + i * 0.15, vz], 0.025));
    m.box(0.68, 0.08, 0.4, '#fff3dd', [vx, 0.5, vz], 0.035).box(0.55, 0.07, 0.45, '#e9b36e', [vx, 0.06, vz + 0.72], 0.02, [0.16, 0, 0]);
    grid.block(vx, vz - 0.75, 0.9, 3.4);
    // 평균대
    const L = BEAM.z1 - BEAM.z0, bz = (BEAM.z0 + BEAM.z1) / 2;
    m.box(0.24, 0.1, L, '#7cc47f', [BEAM.x, BEAM.y - 0.05, bz], 0.03);
    for (const z of [BEAM.z0 + 0.4, BEAM.z1 - 0.4]) m.box(0.6, 0.2, 0.16, '#ffc94d', [BEAM.x, 0.1, z], 0.03);
    grid.block(BEAM.x, bz, 0.3, L);
    // 공 수레와 훌라후프
    m.box(0.8, 0.06, 0.8, '#8d99a8', [7.2, 0.2, 2.9], 0.02);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.put(tube(0.02, 0.02, 0.75, 8), '#8d99a8', [7.2 + a * 0.38, 0.4, 2.9 + b * 0.38]);
    for (let i = 0; i < 9; i++) m.put(ball(18), BRIGHT[i % 5], [6.98 + (i % 3) * 0.22, 0.36 + (i > 5 ? 0.2 : 0), 2.68 + (Math.floor(i / 3) % 2) * 0.32], { scale: 0.13 });
    grid.block(7.2, 2.9, 0.8, 0.8);
    for (let i = 0; i < 5; i++) m.put(ring(0.36, 0.018), BRIGHT[i], [7.86 - i * 0.03, 0.42, 4.6 + i * 0.12], { rot: [0, Math.PI / 2 - 0.15, 0] });
    // 늑목
    for (let k = 0; k < 2; k++) { for (const z of [-0.55, 0.55]) m.box(0.08, 2.3, 0.08, '#d9a465', [-7.85, 1.15, 5.6 + k * 1.25 + z], 0.02); for (let i = 0; i < 9; i++) m.put(tube(0.025, 0.025, 1.1, 10), '#f0c78a', [-7.8, 0.25 + i * 0.24, 5.6 + k * 1.25], { rot: [Math.PI / 2, 0, 0] }); }
    for (let i = 0; i < 25; i++) m.put(ball(10), BRIGHT[i % 5], [-7.6 + i * 0.633, 4.3 - Math.abs(Math.sin((i / 24) * Math.PI * 4)) * 0.3, -5.3], { scale: 0.08 });

    this.door = wallDoor(group, m, '#f58fb8', -7.96, 3.2, -1);
    const name = sign('강당', '#5aa9e6', 1.3, 0.46);
    name.position.set(-7.95, 2.45, 3.2); name.rotation.y = Math.PI / 2;
    group.add(name);
    spots.add('door', { x: -7.4, z: 3.2, yaw: -Math.PI / 2 });
    commonSpots(spots, { x: -5.2, z: 3.4 });
    spots.add('hide', ...[-4.75, 4.75].map((x) => ({ x, z: -4.75, yaw: 0 })), { x: vx - 0.75, z: vz - 2.2, yaw: 0 }, { x: vx + 0.85, z: vz, yaw: 0 }, { x: 7.3, z: 2.05, yaw: 0 }, { x: 7.3, z: 3.75, yaw: 0 }, { x: -7.3, z: -2.3, yaw: 0 }, { x: 7.5, z: -4.4, yaw: 0 }, { x: -7.5, z: -4.4, yaw: 0 }, { x: -6.5, z: -0.6, yaw: 0 }, { x: -7.4, z: 4.6, yaw: 0 }, { x: 1.8, z: -4.7, yaw: 0 }, { x: -1.8, z: -4.7, yaw: 0 });
    group.add(m.mesh());

    // 낙하산
    const cloth = new THREE.CircleGeometry(PARACHUTE.r, 48);
    const ringGeo = new THREE.RingGeometry(0.02, PARACHUTE.r, 48, 9);
    cloth.dispose();
    ringGeo.rotateX(-Math.PI / 2);
    const pos = ringGeo.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    const color = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getX(i), pos.getZ(i)); color.set(['#ef5b4c', '#ffc94d', '#56b870', '#3f9be6'][((Math.floor(((a + Math.PI) / (Math.PI * 2)) * 48 + 0.01) >> 2) % 4 + 4) % 4]); color.toArray(col, i * 3); }
    ringGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.rest = new Float32Array(pos.array);
    this.parachute = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }));
    this.parachute.castShadow = true;
    this.parachute.position.set(PARACHUTE.x, 0, PARACHUTE.z);
    this.parachute.visible = false;
    this.rope = noShadow(new Mason().put(tube(0.045, 0.045, 9, 10), '#c98f50', [0, 0, 0], { rot: [0, 0, Math.PI / 2] }).box(0.05, 0.3, 0.12, '#ef5b4c', [0, -0.1, 0], 0.01));
    this.rope.visible = false;
    group.add(this.parachute, this.rope);
  }
  /** 가장자리 높이는 아이 손, 가운데는 바람을 받아 부푼다. */
  wave(t: number): number {
    const lift = (1 - Math.cos(t * 1.7)) / 2;
    const edge = 0.45 + lift * 0.62;
    const puff = Math.sin(t * 1.7 - 0.9) * 0.75 + 0.45;
    const p = this.parachute.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = this.rest[i * 3], z = this.rest[i * 3 + 2];
      const u = 1 - Math.hypot(x, z) / PARACHUTE.r;
      p.setY(i, Math.max(0.05, edge + Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * puff + Math.sin(x * 3 + t * 5) * Math.cos(z * 3 - t * 4) * 0.05 * Math.min(1, u * 5)));
    }
    p.needsUpdate = true;
    this.parachute.geometry.computeVertexNormals();
    return lift;
  }
  setSky(s: Sky) { drawSky((this.skyTex.image as HTMLCanvasElement).getContext('2d')!, s); this.skyTex.needsUpdate = true; }
}
