// 관절이 있는 장난감 인형 몸. 자세(Pose)를 받아 관절을 돌리고 표정을 그린다.
import * as THREE from 'three';
import { Mason, painting, shape, toyMaterial } from '../world/mason';
import { FLIP, HEAD as POSE_HEAD, JOINTS, pose, SIZE, type Joint, type Pose } from './animations';
import { dress, HEAD_R, HEAD_Y, outfit, type Look, type Parts, type SkirtSpec } from './wardrobe';

export type Face = 'calm' | 'happy' | 'joy' | 'sad' | 'cry' | 'surprised' | 'puzzled' | 'sleepy' | 'asleep' | 'effort' | 'proud' | 'shy';

const REST: Record<Joint, { parent: Joint | 'hips'; at: [number, number, number] }> = {
  spine: { parent: 'hips', at: [0, 0.03, 0] },
  head: { parent: 'spine', at: [0, 0.31, 0] },
  shL: { parent: 'spine', at: [0.138, 0.225, 0] }, shR: { parent: 'spine', at: [-0.138, 0.225, 0] },
  elL: { parent: 'shL', at: [0, -0.125, 0] }, elR: { parent: 'shR', at: [0, -0.125, 0] },
  hipL: { parent: 'hips', at: [0.074, -0.02, 0] }, hipR: { parent: 'hips', at: [-0.074, -0.02, 0] },
  knL: { parent: 'hipL', at: [0, -0.165, 0] }, knR: { parent: 'hipR', at: [0, -0.165, 0] },
  ftL: { parent: 'knL', at: [0, -0.155, 0] }, ftR: { parent: 'knR', at: [0, -0.155, 0] },
};
const skirtMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });

/** 두 허벅지를 따라 휘는 치마 */
class Skirt {
  static readonly AROUND = 32;
  static readonly DOWN = 6;
  readonly mesh: THREE.Mesh;
  private rest: Float32Array;
  constructor(private spec: SkirtSpec) {
    const { AROUND, DOWN } = Skirt;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const main = new THREE.Color(spec.color);
    const trim = new THREE.Color(spec.trim ?? spec.color);
    for (let d = 0; d <= DOWN; d++) {
      for (let i = 0; i <= AROUND; i++) {
        const k = d / DOWN;
        const a = (i / AROUND) * Math.PI * 2;
        const wave = 1 + Math.cos(a * 8) * 0.035 * k;
        const r = (0.152 + spec.flare * Math.pow(k, 0.8)) * wave;
        pos.push(Math.sin(a) * r, 0.045 - k * (spec.len + 0.045), Math.cos(a) * r * 0.95);
        const c = d === DOWN ? trim : main;
        col.push(c.r, c.g, c.b);
        if (d < DOWN && i < AROUND) {
          const p = d * (AROUND + 1) + i;
          idx.push(p, p + AROUND + 1, p + 1, p + 1, p + AROUND + 1, p + AROUND + 2);
        }
      }
    }
    this.rest = new Float32Array(pos);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, skirtMaterial);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  private static a = new THREE.Vector3();
  private static b = new THREE.Vector3();
  /** ground: 엉덩이에서 바닥까지. 치맛자락이 바닥을 뚫지 않게 한다. */
  follow(left: THREE.Object3D, right: THREE.Object3D, ground: number) {
    const attr = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const { a, b } = Skirt;
    const row = Skirt.AROUND + 1;
    // 다리를 들수록 자락이 허벅지에 붙고, 무릎 너머로 뻗지 않는다.
    const lift = (o: THREE.Object3D) => 1 - Math.max(0, b.set(0, 1, 0).applyQuaternion(o.quaternion).y);
    const up = (lift(left) + lift(right)) / 2;
    const slim = 1 - up * 0.62 * (this.spec.flare / (this.spec.flare + 0.1));
    const short = this.spec.len > 0.17 ? 1 + (0.17 / this.spec.len - 1) * up : 1;
    for (let i = 0; i < attr.count; i++) {
      const k = Math.min(1, Math.floor(i / row) / 2.5);
      if (k === 0) continue;
      const s = 1 + (slim - 1) * k;
      const x = this.rest[i * 3] * s, y = this.rest[i * 3 + 1] * short, z = this.rest[i * 3 + 2] * s;
      const w = THREE.MathUtils.smoothstep(x, -0.11, 0.11);
      a.set(x, y, z).sub(left.position).applyQuaternion(left.quaternion).add(left.position);
      b.set(x, y, z).sub(right.position).applyQuaternion(right.quaternion).add(right.position);
      a.lerp(b, 1 - w);
      attr.setXYZ(i, x + (a.x - x) * k, Math.max(ground, y + (a.y - y) * k), z + (a.z - z) * k);
    }
    attr.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

const FACE_PX = 256;
const TAG_COLORS = ['#e8564a', '#2f86d1', '#e79a12', '#3f9d57', '#8a5fd0', '#e0608f'];
/** 단추나 장식이 튀어나온 옷은 이름표를 조금 더 앞에 단다. */
const TAG_OUT: Record<string, number> = { space: 0.028, winter: 0.052, hanbok: 0.014, doctor: 0.018 };

function drawTag(c: CanvasRenderingContext2D, name: string, color: string) {
  const { width: w, height: h } = c.canvas;
  const plate = (inset: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(inset, inset, w - inset * 2, h - inset * 2, r); c.fill(); };
  plate(2, 56, color);
  plate(18, 42, '#fffdf6');
  c.fillStyle = '#33241f';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const font = (px: number) => { c.font = `800 ${px}px 'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR',sans-serif`; };
  font(200);
  const px = Math.min(236, (200 * (w - 64)) / c.measureText(name).width);
  font(px);
  // 멀리서도 읽히게 글자를 한 겹 더 두껍게 한다.
  c.lineWidth = px * 0.05;
  c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle;
  c.strokeText(name, w / 2, h / 2 + px * 0.05);
  c.fillText(name, w / 2, h / 2 + px * 0.05);
}

export class Body {
  readonly root = new THREE.Group();
  readonly joints = {} as Record<Joint | 'hips', THREE.Group>;
  private flip = new THREE.Group();
  private skirt: Skirt | null = null;
  private meshes: THREE.Mesh[] = [];
  private faceMesh: THREE.Mesh;
  private canvas = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private drawn = '';
  readonly held = new THREE.Group();

  constructor(private seed: number, name = '') {
    const hips = new THREE.Group();
    this.joints.hips = this.flip;
    this.root.add(hips);
    hips.add(this.flip);
    this.lean = hips;
    for (const j of JOINTS) {
      const g = new THREE.Group();
      g.position.set(...REST[j].at);
      this.joints[REST[j].parent].add(g);
      this.joints[j] = g;
    }
    this.held.position.set(0, -0.16, 0.03);
    this.joints.elR.add(this.held);

    this.canvas.width = this.canvas.height = FACE_PX;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 16;
    const half = 1.0;
    const geo = new THREE.SphereGeometry(HEAD_R * 1.008, 28, 28, Math.PI / 2 - half, half * 2, Math.PI / 2 - half, half * 2);
    this.faceMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.faceMesh.scale.set(1.04, 0.96, 1);
    this.faceMesh.position.y = HEAD_Y;
    this.faceMesh.receiveShadow = true;
    this.joints.head.add(this.faceMesh);
    this.label(name);
    this.face('happy', false, 0);
    this.apply(pose({}));
  }
  private lean: THREE.Group;

  // ── 이름표 ──
  private tags: THREE.Mesh[] = [];
  private tagTex: THREE.CanvasTexture | null = null;
  /** 가슴과 등에 큰 이름표를 단다. 이름은 이 기기에서 그림으로만 그린다. */
  label(name: string) {
    this.tags.forEach((t) => { t.removeFromParent(); (t.material as THREE.Material).dispose(); });
    this.tags = [];
    this.tagTex?.dispose();
    this.tagTex = null;
    if (!name) return;
    const tex = this.tagTex = painting(512, 332, (c) => drawTag(c, name, TAG_COLORS[this.seed % TAG_COLORS.length]));
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.6 });
    const arc = 1.62;
    for (const back of [false, true]) {
      const geo = shape(`tag${back}`, () => new THREE.CylinderGeometry(0.144, 0.159, 0.162, 24, 1, true, (back ? Math.PI : 0) - arc / 2, arc));
      const t = new THREE.Mesh(geo, mat);
      t.position.y = 0.13;
      t.castShadow = false;
      t.receiveShadow = true;
      this.joints.spine.add(t);
      this.tags.push(t);
    }
  }
  /** 옷 두께와 가방에 맞춰 이름표를 바깥으로 낸다. */
  private fitTags(look: Look) {
    const [front, back] = this.tags;
    if (!front) return;
    const o = outfit(look.top);
    const fat = o.top.puffy ? 1.1 : 1;
    front.scale.set(fat, 1, fat);
    back.scale.copy(front.scale);
    front.position.z = TAG_OUT[o.id] ?? 0.012;
    back.position.z = look.bag ? -0.135 : o.id === 'space' ? -0.125 : -0.006;
  }

  wear(look: Look) {
    for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    this.meshes = [];
    const parts = { hips: new Mason() } as Parts;
    for (const j of JOINTS) parts[j] = new Mason();
    const skirt = dress(parts, look);
    for (const j of ['hips', ...JOINTS] as const) {
      if (parts[j].empty) continue;
      const m = parts[j].mesh(toyMaterial);
      this.joints[j].add(m);
      this.meshes.push(m);
    }
    this.fitTags(look);
    this.skirt = skirt ? new Skirt(skirt) : null;
    if (this.skirt) { this.joints.hips.add(this.skirt.mesh); this.meshes.push(this.skirt.mesh); }
  }

  apply(p: Pose) {
    this.lean.position.set(p[1], p[0], p[2]);
    this.lean.rotation.set(p[3], p[4], p[5]);
    this.flip.rotation.x = p[FLIP];
    JOINTS.forEach((j, i) => {
      const o = POSE_HEAD + i * 3;
      this.joints[j].rotation.set(p[o], p[o + 1], p[o + 2]);
    });
    const upright = Math.abs(p[3]) < 0.3 && !p[FLIP];
    this.skirt?.follow(this.joints.hipL, this.joints.hipR, upright ? 0.012 - p[0] : -9);
  }

  /** 눈·눈썹·입을 다시 그린다. mouth는 말할 때 0~1 */
  face(f: Face, blink: boolean, mouth: number) {
    const open = Math.round(mouth * 3);
    const key = `${f}${blink}${open}`;
    if (key === this.drawn) return;
    this.drawn = key;
    drawFace(this.canvas.getContext('2d')!, f, blink, open / 3, this.seed);
    this.tex.needsUpdate = true;
  }

  dispose() {
    for (const m of this.meshes) m.geometry.dispose();
    this.tex.dispose();
    this.label('');
    this.root.removeFromParent();
  }
}

export function drawFace(c: CanvasRenderingContext2D, f: Face, blink: boolean, talk: number, seed: number) {
  const W = FACE_PX;
  c.clearRect(0, 0, W, W);
  c.lineCap = c.lineJoin = 'round';
  const ink = '#33241f';
  const ex = 40 + (seed % 3);
  const ey = 124;
  const big = 1 + ((seed * 7) % 5) * 0.03;
  const cheeks = f === 'sad' || f === 'cry' ? 0.35 : f === 'shy' ? 0.85 : 0.55;
  for (const s of [-1, 1]) {
    const g = c.createRadialGradient(128 + s * 66, 156, 2, 128 + s * 66, 156, 23);
    g.addColorStop(0, `rgba(255,112,112,${cheeks})`);
    g.addColorStop(1, 'rgba(255,112,112,0)');
    c.fillStyle = g;
    c.fillRect(0, 100, W, 110);
  }
  const arc = (x: number, y: number, r: number, up: boolean, w: number) => {
    c.lineWidth = w; c.strokeStyle = ink; c.beginPath();
    if (up) c.arc(x, y + r * 0.6, r, Math.PI * 1.15, Math.PI * 1.85);
    else c.arc(x, y - r * 0.6, r, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
  };
  for (const s of [-1, 1]) {
    const x = 128 + s * ex;
    if (f === 'joy' || f === 'proud') arc(x, ey, 16, true, 7);
    else if (blink || f === 'asleep') arc(x, ey, 15, false, 6);
    else if (f === 'effort') { c.lineWidth = 7; c.strokeStyle = ink; c.beginPath(); c.moveTo(x + s * 13, ey - 10); c.lineTo(x - s * 8, ey); c.lineTo(x + s * 13, ey + 10); c.stroke(); }
    else {
      const rx = 13.5 * big * (f === 'surprised' ? 1.12 : 1);
      const ry = (f === 'sleepy' ? 8 : f === 'surprised' ? 22 : 19) * big;
      c.fillStyle = ink; c.beginPath(); c.ellipse(x, ey, rx, ry, 0, 0, 7); c.fill();
      const g = c.createLinearGradient(0, ey, 0, ey + ry);
      g.addColorStop(0, 'rgba(140,86,58,0)'); g.addColorStop(1, 'rgba(160,100,66,.9)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, ey + ry * 0.35, rx * 0.72, ry * 0.52, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 4.5, ey - ry * 0.4, 5.2 * big, 0, 7); c.fill();
      c.beginPath(); c.arc(x - 4.5, ey + ry * 0.35, 2.4, 0, 7); c.fill();
    }
    // 눈썹
    const tilt = f === 'sad' || f === 'cry' || f === 'shy' ? -7 : f === 'effort' ? 6 : f === 'puzzled' ? s * 5 : 0;
    const lift = f === 'surprised' ? -9 : f === 'puzzled' && s > 0 ? -7 : 0;
    c.lineWidth = 5; c.strokeStyle = 'rgba(70,46,36,.8)'; c.beginPath();
    c.moveTo(x - s * 11, ey - 33 + lift + tilt); c.quadraticCurveTo(x, ey - 38 + lift, x + s * 11, ey - 32 + lift - tilt); c.stroke();
    if (f === 'cry') {
      c.fillStyle = '#7cc9f5'; c.beginPath(); c.ellipse(x + s * 7, ey + 33, 6, 11, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * 5, ey + 30, 2, 0, 7); c.fill();
    }
  }
  const mx = 128, my = 174;
  const mouth = (w: number, h: number) => {
    c.fillStyle = '#9c2f35'; c.beginPath(); c.moveTo(mx - w, my - 4); c.quadraticCurveTo(mx, my + 2, mx + w, my - 4); c.quadraticCurveTo(mx + w * 0.7, my + h, mx, my + h); c.quadraticCurveTo(mx - w * 0.7, my + h, mx - w, my - 4); c.fill();
    c.save(); c.clip(); c.fillStyle = '#ff8f8f'; c.beginPath(); c.ellipse(mx, my + h, w * 0.6, h * 0.42, 0, 0, 7); c.fill(); c.restore();
  };
  if (talk > 0) mouth(12, 6 + talk * 16);
  else if (f === 'joy' || f === 'proud') mouth(21, 22);
  else if (f === 'surprised') { c.fillStyle = '#9c2f35'; c.beginPath(); c.ellipse(mx, my + 4, 8, 11, 0, 0, 7); c.fill(); }
  else if (f === 'sad' || f === 'cry') arc(mx, my + 6, 13, true, 5.5);
  else if (f === 'effort') { c.lineWidth = 5.5; c.strokeStyle = ink; c.beginPath(); c.moveTo(mx - 12, my + 3); c.quadraticCurveTo(mx - 6, my - 4, mx, my + 3); c.quadraticCurveTo(mx + 6, my + 9, mx + 12, my + 2); c.stroke(); }
  else if (f === 'puzzled') { c.lineWidth = 5.5; c.strokeStyle = ink; c.beginPath(); c.ellipse(mx + 4, my + 2, 6, 5, 0, 0, 7); c.stroke(); }
  else if (f === 'asleep' || f === 'sleepy') { c.fillStyle = '#9c2f35'; c.beginPath(); c.ellipse(mx, my, 6, 4.5, 0, 0, 7); c.fill(); }
  else arc(mx, my, f === 'happy' ? 18 : 13, false, 5.5);
}

export const blend = (cur: Pose, target: Pose, k: number) => {
  for (let i = 0; i < SIZE; i++) cur[i] = i === FLIP ? target[i] : cur[i] + (target[i] - cur[i]) * k;
};
