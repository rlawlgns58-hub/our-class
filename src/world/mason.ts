// 여러 조각을 색이 든 덩어리 하나로 합친다. 그리는 횟수를 크게 줄여 준다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export interface PutOptions { rot?: V3; scale?: V3 | number }

const geometryCache = new Map<string, THREE.BufferGeometry>();
export function shape<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geometryCache.get(key);
  if (!g) geometryCache.set(key, (g = make()));
  return g as T;
}
export const ball = (detail = 20) => shape(`ball${detail}`, () => new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7)));
export const pill = (r: number, len: number) => shape(`pill${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14));
export const tube = (rt: number, rb: number, h: number, n = 20) =>
  shape(`tube${rt},${rb},${h},${n}`, () => new THREE.CylinderGeometry(rt, rb, h, n));
export const ring = (r: number, t: number, arc = Math.PI * 2) =>
  shape(`ring${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 10, 28, arc));
export const block = (w: number, h: number, d: number, r = 0.03) =>
  shape(`block${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));

/** 모든 덩어리가 함께 쓰는 재질. 매끈한 장난감 느낌. */
export const toyMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });

const M = new THREE.Matrix4();
const N = new THREE.Matrix3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const C = new THREE.Color();

export class Mason {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];

  put(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], o: PutOptions = {}): this {
    const s = o.scale ?? 1;
    M.compose(
      P.set(...at),
      Q.setFromEuler(E.set(...(o.rot ?? [0, 0, 0]))),
      typeof s === 'number' ? S.set(s, s, s) : S.set(...s),
    );
    N.getNormalMatrix(M);
    C.set(color);
    const base = this.pos.length / 3;
    const p = geo.getAttribute('position');
    const n = geo.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i).applyMatrix4(M);
      this.pos.push(P.x, P.y, P.z);
      P.fromBufferAttribute(n, i).applyMatrix3(N).normalize();
      this.nor.push(P.x, P.y, P.z);
      this.col.push(C.r, C.g, C.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    return this;
  }
  box(w: number, h: number, d: number, color: THREE.ColorRepresentation, at: V3, r = 0.03, rot?: V3) {
    return this.put(block(w, h, d, r), color, at, { rot });
  }
  get empty() { return !this.idx.length; }

  mesh(material: THREE.Material = toyMaterial): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** 캔버스에 그려 만드는 그림 */
export function painting(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  // 비스듬히 본 바닥 무늬가 뭉개지거나 어른거리지 않게 한다. 기기가 못 하면 three가 알아서 낮춘다.
  t.anisotropy = 16;
  return t;
}
