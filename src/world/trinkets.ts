// 상황마다 나오는 작은 물건과 동물. 바닥에 놓는 것은 y=0이 바닥이고, 손에 드는 것은 가운데가 원점이다.
import * as THREE from 'three';
import { ball, Mason, painting, ring, shape, toyMaterial, tube, type V3 } from './mason';
import { PROPS } from './props';

/** 자주 쓰는 모양을 짧게 적는다. */
class Bits extends Mason {
  /** 둥근 덩어리 */
  o(c: string, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rot?: V3) { this.put(ball(16), c, [x, y, z], { scale: [sx, sy, sz], rot }); return this; }
  /** 기둥 */
  t(c: string, x: number, y: number, z: number, rt: number, rb: number, h: number, rot?: V3) { this.put(tube(rt, rb, h, 18), c, [x, y, z], { rot }); return this; }
  /** 고깔 */
  c(c: string, x: number, y: number, z: number, r: number, h: number, rot?: V3) { this.put(shape(`cone${r},${h}`, () => new THREE.ConeGeometry(r, h, 20)), c, [x, y, z], { rot }); return this; }
  b(c: string, x: number, y: number, z: number, w: number, h: number, d: number, rot?: V3) { this.box(w, h, d, c, [x, y, z], Math.min(0.02, w / 3, h / 3, d / 3), rot); return this; }
  r(c: string, x: number, y: number, z: number, r: number, t: number, rot?: V3) { this.put(ring(r, t), c, [x, y, z], { rot }); return this; }
  eyes(x: number, y: number, z: number, gap: number, s = 0.014) { return this.o('#2f2420', x - gap, y, z, s).o('#2f2420', x + gap, y, z, s); }
}
const mk = (f: (b: Bits) => void) => () => { const b = new Bits(); f(b); return b.mesh(); };
const paper = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, sw = 0.34) => () => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(sw, (sw * h) / w), new THREE.MeshStandardMaterial({ map: painting(w, h, draw), side: THREE.DoubleSide, roughness: 0.9 }));
  p.castShadow = true;
  p.rotation.x = -0.12;
  const g = new THREE.Group();
  g.add(p);
  return g;
};
const heartPath = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => { c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.2, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.6, y - s * 0.2, x, y + s); c.fill(); };
/** 날개처럼 따로 움직이는 조각이 있는 것 */
const winged = (body: (b: Bits) => void, wing: (b: Bits, s: number) => void) => () => {
  const g = new THREE.Group();
  for (const s of [1, -1]) { const w = mk((b) => wing(b, s))(); w.name = 'wing'; w.userData.side = s; g.add(w); }
  g.add(mk(body)());
  return g;
};
const glass = new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });

export const TRINKETS = {
  crayon: mk((b) => b.t('#e8505b', 0, 0, 0, 0.032, 0.032, 0.2, [0, 0, 0.5]).c('#e8505b', -0.068, 0.125, 0, 0.028, 0.06, [0, 0, 0.5]).t('#fff3dd', 0, 0, 0, 0.034, 0.034, 0.1, [0, 0, 0.5])),
  crayonBroken: mk((b) => b.t('#5aa9e6', -0.09, 0, 0, 0.032, 0.032, 0.11, [0, 0, 0.7]).c('#5aa9e6', -0.142, 0.062, 0, 0.028, 0.055, [0, 0, 0.7]).t('#5aa9e6', 0.09, 0.01, 0, 0.032, 0.032, 0.11, [0, 0, -0.6])),
  bunny: mk((b) => b.o('#fbe3e8', 0, -0.05, 0, 0.09, 0.1, 0.075).o('#fbe3e8', 0, 0.09, 0, 0.082).o('#fbe3e8', -0.04, 0.21, 0, 0.024, 0.075, 0.018).o('#fbe3e8', 0.04, 0.21, 0, 0.024, 0.075, 0.018).o('#f7a8b8', -0.04, 0.21, 0.012, 0.013, 0.055, 0.012).o('#f7a8b8', 0.04, 0.21, 0.012, 0.013, 0.055, 0.012).eyes(0, 0.1, 0.075, 0.03, 0.011).o('#f0785a', 0, 0.075, 0.08, 0.011).o('#fbe3e8', -0.09, -0.02, 0.02, 0.03).o('#fbe3e8', 0.09, -0.02, 0.02, 0.03).o('#fbe3e8', -0.045, -0.14, 0.03, 0.036).o('#fbe3e8', 0.045, -0.14, 0.03, 0.036)),
  paperPlane: mk((b) => b.b('#ffffff', -0.055, 0.02, 0, 0.13, 0.008, 0.3, [0, 0.16, 0.25]).b('#ffffff', 0.055, 0.02, 0, 0.13, 0.008, 0.3, [0, -0.16, -0.25]).b('#dfe9f2', 0, -0.01, -0.01, 0.01, 0.06, 0.28)),
  crown: mk((b) => { b.t('#ffc94d', 0, 0.5, -0.02, 0.17, 0.165, 0.07); for (let i = 0; i < 8; i++) { const a = i * 0.7854; b.c('#ffc94d', Math.sin(a) * 0.155, 0.575, Math.cos(a) * 0.155 - 0.02, 0.04, 0.1).o(['#e8505b', '#5aa9e6', '#7cc47f', '#b79be8'][i % 4], Math.sin(a) * 0.168, 0.505, Math.cos(a) * 0.168 - 0.02, 0.02); } }),
  letter: paper(170, 128, (c) => { c.fillStyle = '#fff6e6'; c.fillRect(0, 0, 170, 128); c.strokeStyle = '#f7a8b8'; c.lineWidth = 6; c.strokeRect(5, 5, 160, 118); c.fillStyle = '#ff6f91'; heartPath(c, 85, 62, 30); }, 0.36),
  name: paper(180, 128, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 180, 128); c.strokeStyle = '#bcd9ee'; c.lineWidth = 3; for (const y of [40, 70, 100]) { c.beginPath(); c.moveTo(14, y); c.lineTo(166, y); c.stroke(); } c.strokeStyle = '#5a4a80'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(34, 34); c.lineTo(34, 92); c.moveTo(34, 62); c.lineTo(56, 62); c.moveTo(80, 36); c.lineTo(108, 36); c.lineTo(108, 62); c.moveTo(128, 30); c.lineTo(128, 92); c.moveTo(76, 86); c.lineTo(110, 86); c.stroke(); }, 0.38),
  cutout: mk((b) => { for (let i = 0; i < 5; i++) b.b('#ffd98a', Math.sin(i * 1.257) * 0.05 - 0.04, Math.cos(i * 1.257) * 0.05, 0, 0.07, 0.11, 0.008, [0, 0, -i * 1.257]); b.r('#e8505b', 0.11, -0.07, 0.02, 0.03, 0.01).r('#e8505b', 0.165, -0.04, 0.02, 0.03, 0.01).b('#c4ced8', 0.09, 0.03, 0.02, 0.018, 0.15, 0.008, [0, 0, 0.3]).b('#c4ced8', 0.11, 0.03, 0.026, 0.018, 0.15, 0.008, [0, 0, -0.05]); }),
  flowers: mk((b) => { const C = ['#ff8fa8', '#ffd23e', '#b79be8']; C.forEach((c, i) => { const x = (i - 1) * 0.085, y = 0.13 + (i === 1 ? 0.05 : 0); b.t('#6fae5d', x * 0.6, y - 0.12, 0, 0.008, 0.008, 0.24, [0, 0, -x * 3]); for (let j = 0; j < 6; j++) b.o(c, x + Math.sin(j * 1.047) * 0.04, y + Math.cos(j * 1.047) * 0.04, 0, 0.026, 0.026, 0.012); b.o('#fff3dd', x, y, 0.01, 0.022); }); b.c('#dff2ff', 0, -0.06, 0, 0.075, 0.16, [Math.PI, 0, 0]); }),
  ladybug: mk((b) => { b.o('#e2483d', 0, 0.045, 0, 0.075, 0.055, 0.09).o('#2f2420', 0, 0.04, 0.085, 0.04).b('#2f2420', 0, 0.098, -0.01, 0.008, 0.012, 0.13); for (const [x, z] of [[-0.035, 0.03], [0.035, 0.03], [-0.045, -0.03], [0.045, -0.03]]) b.o('#2f2420', x, 0.088, z, 0.014, 0.01, 0.014); b.o('#ffffff', -0.018, 0.055, 0.117, 0.01).o('#ffffff', 0.018, 0.055, 0.117, 0.01); }),
  bee: winged((b) => b.o('#ffc94d', 0, 0, 0, 0.06, 0.055, 0.085).r('#3a2a22', 0, 0, 0.018, 0.051, 0.012).r('#3a2a22', 0, 0, -0.03, 0.048, 0.012).o('#3a2a22', 0, 0.005, 0.085, 0.038).o('#ffffff', -0.016, 0.018, 0.115, 0.011).o('#ffffff', 0.016, 0.018, 0.115, 0.011), (b, s) => b.o('#f3fbff', s * 0.065, 0.065, 0, 0.06, 0.008, 0.035)),
  ants: () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = mk((b) => { b.o('#4a332a', 0, 0.03, 0.04, 0.022).o('#4a332a', 0, 0.028, 0, 0.018).o('#4a332a', 0, 0.034, -0.045, 0.028, 0.024, 0.034); for (const s of [1, -1]) for (const z of [0.02, 0, -0.02]) b.b('#4a332a', s * 0.026, 0.014, z, 0.036, 0.005, 0.005, [0, 0, s * 0.5]); if (i % 2 === 0) b.b('#fff3dd', 0, 0.075, 0.03, 0.035, 0.03, 0.03); })(); m.position.z = 0.42 - i * 0.16; g.add(m); } return g; },
  snail: mk((b) => b.o('#e8cfa6', 0, 0.03, 0.03, 0.036, 0.03, 0.12).o('#e8cfa6', 0, 0.075, 0.125, 0.032, 0.045, 0.032).o('#d98f5c', 0, 0.105, -0.02, 0.045, 0.085, 0.085).r('#a9683f', 0.03, 0.105, -0.02, 0.05, 0.012, [0, Math.PI / 2, 0]).r('#a9683f', -0.03, 0.105, -0.02, 0.05, 0.012, [0, Math.PI / 2, 0]).t('#e8cfa6', -0.016, 0.135, 0.135, 0.005, 0.005, 0.06).t('#e8cfa6', 0.016, 0.135, 0.135, 0.005, 0.005, 0.06).o('#2f2420', -0.016, 0.168, 0.135, 0.011).o('#2f2420', 0.016, 0.168, 0.135, 0.011)),
  cat: mk((b) => { b.o('#f2a65a', 0, 0.2, -0.03, 0.085, 0.085, 0.16).o('#f2a65a', 0, 0.31, 0.14, 0.095, 0.085, 0.085).o('#fff3dd', 0, 0.285, 0.205, 0.045, 0.032, 0.03).c('#f2a65a', -0.055, 0.4, 0.13, 0.035, 0.07).c('#f2a65a', 0.055, 0.4, 0.13, 0.035, 0.07).eyes(0, 0.325, 0.218, 0.036, 0.013).o('#f07a8a', 0, 0.3, 0.236, 0.01).t('#f2a65a', 0, 0.31, -0.2, 0.018, 0.024, 0.2, [-0.45, 0, 0]).o('#fff3dd', 0, 0.41, -0.245, 0.022); for (const [x, z] of [[-0.05, 0.07], [0.05, 0.07], [-0.05, -0.12], [0.05, -0.12]]) b.t('#f2a65a', x, 0.075, z, 0.022, 0.02, 0.15).o('#fff3dd', x, 0.014, z + 0.01, 0.026, 0.016, 0.032); for (const z of [-0.09, -0.03, 0.03]) b.o('#d98440', 0, 0.275, z, 0.055, 0.014, 0.014); }),
  bird: winged((b) => b.o('#5aa9e6', 0, 0.1, 0, 0.065, 0.062, 0.085).o('#5aa9e6', 0, 0.175, 0.055, 0.05).o('#fff3dd', 0, 0.085, 0.035, 0.05, 0.048, 0.06).c('#ffb52e', 0, 0.17, 0.115, 0.014, 0.04, [Math.PI / 2, 0, 0]).eyes(0, 0.188, 0.095, 0.024, 0.009).b('#3f8ec9', 0, 0.115, -0.11, 0.05, 0.012, 0.09, [0.3, 0, 0]).t('#ffb52e', -0.02, 0.025, 0.01, 0.005, 0.005, 0.05).t('#ffb52e', 0.02, 0.025, 0.01, 0.005, 0.005, 0.05), (b, s) => b.o('#3f8ec9', s * 0.07, 0.11, -0.01, 0.02, 0.035, 0.06)),
  worm: () => { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const m = mk((b) => { b.o(i === 3 ? '#f5b8a8' : '#e58f84', 0, 0.025, 0, 0.027 - Math.abs(i - 4) * 0.0015); if (i === 0) b.eyes(0, 0.036, 0.022, 0.01, 0.006); })(); m.position.z = 0.16 - i * 0.038; g.add(m); } return g; },
  dragonfly: winged((b) => { b.o('#e2483d', 0, 0, 0.07, 0.03).o('#e2483d', 0, 0, 0.02, 0.026, 0.026, 0.045).t('#e2483d', 0, 0, -0.1, 0.012, 0.009, 0.2, [Math.PI / 2, 0, 0]).o('#5a2a24', -0.02, 0.012, 0.085, 0.017).o('#5a2a24', 0.02, 0.012, 0.085, 0.017); }, (b, s) => b.o('#e6f6ff', s * 0.1, 0.014, 0.035, 0.1, 0.005, 0.024).o('#e6f6ff', s * 0.09, 0.014, -0.02, 0.09, 0.005, 0.024)),
  leaf: mk((b) => { for (let i = -2; i <= 2; i++) b.o('#e0573a', Math.sin(i * 0.62) * 0.07, 0.03 + Math.cos(i * 0.62) * 0.07, 0, 0.032, 0.085, 0.008, [0, 0, -i * 0.62]); b.o('#e87a48', 0, 0.02, 0.003, 0.05, 0.05, 0.009).t('#a9683f', 0, -0.09, 0, 0.007, 0.007, 0.14); }),
  acorn: mk((b) => { for (const [x, y, r] of [[-0.06, 0, 0.3], [0.065, -0.01, -0.3]]) b.o('#c98a4b', x, y, 0, 0.045, 0.062, 0.045, [0, 0, r]).o('#7a5230', x + r * -0.12, y + 0.045, 0, 0.05, 0.03, 0.05, [0, 0, r]).t('#7a5230', x + r * -0.2, y + 0.085, 0, 0.007, 0.007, 0.04, [0, 0, r]); }),
  gem: mk((b) => { b.put(shape('gem', () => new THREE.IcosahedronGeometry(0.085, 0)), '#8fd0ee', [0, 0, 0], { rot: [0.3, 0.4, 0] }).o('#ffffff', 0.03, 0.05, 0.05, 0.012); }),
  water: () => { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: '#8cc7ea', roughness: 0.12, transparent: true, opacity: 0.85 })); w.rotation.x = -Math.PI / 2; w.position.y = 0.015; w.scale.set(0.52, 0.36, 1); g.add(w); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.007, 6, 28), new THREE.MeshStandardMaterial({ color: '#e9f7ff', transparent: true, opacity: 0.7 })); r.rotation.x = Math.PI / 2; r.position.y = 0.022; r.name = 'ripple'; r.userData.n = i; g.add(r); } return g; },
  rainbow: () => { const g = new THREE.Group(); ['#ef6b62', '#f6a04c', '#f8d558', '#86c97a', '#6db3e8', '#9a86dc'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(4.6 - i * 0.24, 0.125, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, fog: false })); g.add(m); }); return g; },
  cloudBunny: () => mk((b) => { for (const [x, y, r] of [[0, 0, 0.7], [-0.6, -0.12, 0.5], [0.6, -0.12, 0.5], [1.0, -0.2, 0.32], [-0.55, 0.55, 0.42]]) b.o('#ffffff', x, y, 0, r, r * 0.85, r * 0.5); b.o('#f4f7f8', -0.78, 1.15, 0, 0.15, 0.42, 0.12, [0, 0, 0.18]).o('#f4f7f8', -0.4, 1.15, 0, 0.15, 0.42, 0.12, [0, 0, -0.18]).o('#f4f7f8', 1.35, 0.05, 0, 0.2); })(),
  hat: mk((b) => b.t('#ffd98a', 0, 0.02, 0, 0.19, 0.19, 0.016).t('#ffd98a', 0, 0.07, 0, 0.09, 0.115, 0.1).t('#f0785a', 0, 0.045, 0, 0.117, 0.119, 0.03)),
  castle: mk((b) => { const s = '#e6c78e', d = '#d8b475'; b.t(d, 0, 0.03, 0, 0.3, 0.36, 0.06).b(s, 0, 0.14, 0, 0.32, 0.18, 0.24); for (const [x, z] of [[-0.17, 0.12], [0.17, 0.12], [-0.17, -0.12], [0.17, -0.12]]) b.t(s, x, 0.17, z, 0.065, 0.075, 0.24).c(d, x, 0.34, z, 0.08, 0.12); b.t(s, 0, 0.3, 0, 0.075, 0.09, 0.2).c(d, 0, 0.46, 0, 0.09, 0.14).t('#7a5230', 0, 0.58, 0, 0.005, 0.005, 0.14).b('#e8505b', 0.045, 0.62, 0, 0.08, 0.05, 0.006).b('#8a6a40', 0, 0.1, 0.122, 0.07, 0.1, 0.01); }),
  chest: mk((b) => b.b('#a9683f', 0, 0.09, 0, 0.32, 0.17, 0.21).b('#c58350', 0, 0.23, -0.09, 0.32, 0.06, 0.2, [-1.0, 0, 0]).b('#ffc94d', 0, 0.09, 0.108, 0.05, 0.06, 0.012).o('#ffd23e', -0.08, 0.18, 0.02, 0.04).o('#ff8fa8', 0, 0.19, 0.03, 0.042).o('#6db3e8', 0.08, 0.18, 0, 0.042).o('#8fd3a0', 0.03, 0.18, -0.05, 0.04).o('#ffd23e', -0.04, 0.18, -0.05, 0.036)),
  shovel: mk((b) => b.t('#ffc94d', 0, 0.06, 0, 0.015, 0.015, 0.24).b('#e8505b', 0, -0.1, 0, 0.11, 0.13, 0.02).b('#e8505b', 0, 0.19, 0, 0.09, 0.025, 0.025)),
  ball: () => PROPS.ball('#6db3e8'),
  sprout: mk((b) => b.o('#8a5f3c', 0, 0.015, 0, 0.15, 0.045, 0.13).t('#7cc47f', 0, 0.12, 0, 0.012, 0.016, 0.18).o('#8fd07f', -0.055, 0.21, 0, 0.06, 0.022, 0.034, [0, 0, -0.45]).o('#8fd07f', 0.055, 0.21, 0, 0.06, 0.022, 0.034, [0, 0, 0.45])),
  pot: mk((b) => b.t('#e08a5a', 0, 0.08, 0, 0.115, 0.085, 0.16).t('#c9713f', 0, 0.16, 0, 0.125, 0.125, 0.03).t('#7a5230', 0, 0.172, 0, 0.105, 0.105, 0.02).t('#7cc47f', 0, 0.25, 0, 0.01, 0.013, 0.15).o('#8fd07f', -0.05, 0.32, 0, 0.055, 0.02, 0.032, [0, 0, -0.45]).o('#8fd07f', 0.05, 0.32, 0, 0.055, 0.02, 0.032, [0, 0, 0.45])),
  storybook: mk((b) => b.b('#5a86c9', 0, 0, 0, 0.27, 0.34, 0.035).b('#fffaf0', 0.006, 0, 0, 0.262, 0.325, 0.026).o('#ffd23e', 0, 0.06, 0.02, 0.055, 0.055, 0.006).o('#fff3dd', -0.05, -0.08, 0.02, 0.03, 0.03, 0.005).o('#fff3dd', 0.05, -0.08, 0.02, 0.03, 0.03, 0.005)),
  dino: mk((b) => { b.o('#7cc47f', 0, 0.16, 0, 0.095, 0.11, 0.12).o('#7cc47f', 0, 0.32, 0.08, 0.072, 0.066, 0.09).o('#cdeec4', 0, 0.14, 0.055, 0.065, 0.085, 0.08).eyes(0, 0.35, 0.13, 0.04, 0.013).c('#7cc47f', 0, 0.12, -0.18, 0.06, 0.24, [-1.9, 0, 0]).t('#7cc47f', -0.055, 0.05, 0.02, 0.034, 0.04, 0.1).t('#7cc47f', 0.055, 0.05, 0.02, 0.034, 0.04, 0.1); for (const [y, z] of [[0.4, 0.04], [0.32, -0.02], [0.24, -0.1]]) b.c('#ffb52e', 0, y, z, 0.026, 0.06, [-0.5, 0, 0]); }),
  puzzle: mk((b) => { b.b('#fff3dd', 0, 0.01, 0, 0.44, 0.02, 0.34); const C = ['#f0785a', '#ffc94d', '#6db3e8', '#7cc47f', '#b79be8', '#ff8fa8']; for (let i = 0; i < 6; i++) if (i !== 4) b.b(C[i], ((i % 3) - 1) * 0.135, 0.028, i < 3 ? -0.075 : 0.075, 0.128, 0.018, 0.14); }),
  piece: mk((b) => b.b('#b79be8', 0, 0, 0, 0.15, 0.15, 0.03).o('#b79be8', 0.09, 0, 0, 0.034, 0.034, 0.015).o('#b79be8', 0, 0.09, 0, 0.034, 0.034, 0.015)),
  robot: mk((b) => b.b('#9db8c9', 0, 0.2, 0, 0.24, 0.22, 0.17).b('#c4d6e2', 0, 0.4, 0, 0.19, 0.15, 0.15).o('#ffd23e', -0.045, 0.415, 0.077, 0.026).o('#ffd23e', 0.045, 0.415, 0.077, 0.026).b('#e8505b', 0, 0.355, 0.077, 0.08, 0.015, 0.01).t('#7a8a96', 0, 0.51, 0, 0.007, 0.007, 0.09).o('#e8505b', 0, 0.56, 0, 0.022).b('#7a8a96', -0.16, 0.2, 0, 0.05, 0.18, 0.06).b('#7a8a96', 0.16, 0.2, 0, 0.05, 0.18, 0.06).b('#7a8a96', -0.06, 0.05, 0.02, 0.08, 0.09, 0.13).b('#7a8a96', 0.06, 0.05, 0.02, 0.08, 0.09, 0.13).o('#7cc47f', -0.05, 0.22, 0.087, 0.018).o('#5aa9e6', 0, 0.22, 0.087, 0.018).o('#f0785a', 0.05, 0.22, 0.087, 0.018)),
  train: () => { const g = new THREE.Group(); const track = mk((b) => { b.r('#b98a5c', 0, 0.012, 0, 0.5, 0.012, [Math.PI / 2, 0, 0]).r('#b98a5c', 0, 0.012, 0, 0.4, 0.012, [Math.PI / 2, 0, 0]); for (let i = 0; i < 18; i++) { const a = i * 0.349; b.b('#d9b384', Math.sin(a) * 0.45, 0.006, Math.cos(a) * 0.45, 0.16, 0.01, 0.03, [0, a + Math.PI / 2, 0]); } })(); g.add(track); ['#e8505b', '#ffc94d', '#5aa9e6'].forEach((c, i) => { const m = mk((b) => { b.b(c, 0, 0.075, 0, 0.09, 0.08, 0.14).t('#3a3f4a', -0.045, 0.034, 0.04, 0.024, 0.024, 0.014, [0, 0, Math.PI / 2]).t('#3a3f4a', 0.045, 0.034, 0.04, 0.024, 0.024, 0.014, [0, 0, Math.PI / 2]).t('#3a3f4a', -0.045, 0.034, -0.04, 0.024, 0.024, 0.014, [0, 0, Math.PI / 2]).t('#3a3f4a', 0.045, 0.034, -0.04, 0.024, 0.024, 0.014, [0, 0, Math.PI / 2]); if (i === 0) b.t('#3a3f4a', 0, 0.145, 0.035, 0.02, 0.014, 0.06).b('#fff3dd', 0, 0.14, -0.035, 0.08, 0.06, 0.06); })(); m.name = 'car'; m.userData.n = i; g.add(m); }); return g; },
  tower: mk((b) => ['#f0785a', '#ffc94d', '#5aa9e6', '#7cc47f', '#b79be8', '#ff8fa8', '#ffc94d'].forEach((c, i) => b.b(c, Math.sin(i * 1.7) * 0.012, 0.08 + i * 0.155, 0, 0.16, 0.15, 0.16, [0, i * 0.15, 0]))),
  stall: mk((b) => { b.b('#e0b27c', 0, 0.2, 0, 0.9, 0.4, 0.3).b('#fff3dd', 0, 0.42, 0, 0.98, 0.04, 0.38); for (const s of [-1, 1]) b.t('#d29a5f', s * 0.44, 0.85, -0.12, 0.018, 0.018, 0.88); for (let i = 0; i < 6; i++) b.b(i % 2 ? '#ffffff' : '#f0785a', -0.4 + i * 0.16, 1.3, 0, 0.16, 0.03, 0.42, [0.2, 0, 0]); for (let i = 0; i < 3; i++) b.o('#e8505b', -0.32 + i * 0.09, 0.49, 0.02, 0.042); for (let i = 0; i < 3; i++) b.o('#f6a04c', 0 + i * 0.09, 0.49, 0.02, 0.044); b.o('#8fd07f', 0.34, 0.5, 0.02, 0.065); }),
  doctorBag: mk((b) => b.b('#ffffff', 0, 0.11, 0, 0.32, 0.22, 0.16).b('#e8505b', 0, 0.115, 0.084, 0.11, 0.032, 0.01).b('#e8505b', 0, 0.115, 0.084, 0.032, 0.11, 0.01).r('#c4ced8', 0, 0.23, 0, 0.06, 0.012)),
  bowls: mk((b) => { b.b('#c9473c', 0, -0.05, 0, 0.36, 0.025, 0.24); for (const s of [-1, 1]) { b.t('#ffffff', s * 0.085, 0, 0, 0.078, 0.05, 0.08).t('#5b3a2a', s * 0.085, 0.036, 0, 0.068, 0.068, 0.016); for (let i = 0; i < 4; i++) b.o('#f3e3b8', s * 0.085 + Math.sin(i * 1.6) * 0.03, 0.045, Math.cos(i * 1.6) * 0.03, 0.018, 0.008, 0.018); b.o('#7cc47f', s * 0.085, 0.055, 0, 0.018, 0.008, 0.012); } }),
  phone: mk((b) => b.b('#f0785a', 0, 0, 0, 0.09, 0.17, 0.03).b('#dff2ff', 0, 0.025, 0.017, 0.07, 0.085, 0.006).o('#ffffff', -0.02, -0.05, 0.017, 0.01).o('#ffffff', 0.02, -0.05, 0.017, 0.01)),
  doll: mk((b) => b.o('#ffe3a8', 0, -0.03, 0, 0.17, 0.085, 0.085).o('#ffe0c6', 0.14, 0.035, 0.02, 0.075).o('#8a5a3a', 0.16, 0.075, 0, 0.072, 0.052, 0.07).b('#7a5230', 0.122, 0.035, 0.092, 0.02, 0.006, 0.006).b('#7a5230', 0.165, 0.035, 0.09, 0.02, 0.006, 0.006)),
  cape: mk((b) => { for (let i = -2; i <= 2; i++) b.b('#e8505b', i * 0.066, 0.02, -0.19 - Math.abs(i) * -0.012, 0.075, 0.42, 0.018, [0.12, i * -0.12, i * 0.05]); }),
  rocket: mk((b) => { b.t('#f4f6f8', 0, 0.5, 0, 0.17, 0.2, 0.6).c('#e8505b', 0, 0.93, 0, 0.175, 0.28).r('#5aa9e6', 0, 0.6, 0.17, 0.07, 0.018).o('#bfe4fb', 0, 0.6, 0.165, 0.062, 0.062, 0.02).c('#ffb52e', 0, 0.09, 0, 0.11, 0.2, [Math.PI, 0, 0]); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.b('#5aa9e6', Math.sin(a) * 0.22, 0.24, Math.cos(a) * 0.22, 0.025, 0.24, 0.16, [0, a, 0]); } }),
  drum: mk((b) => b.t('#e8505b', 0, 0, 0, 0.12, 0.12, 0.13).t('#fff3dd', 0, 0.07, 0, 0.125, 0.125, 0.02).t('#fff3dd', 0, -0.07, 0, 0.125, 0.125, 0.02)),
  fishbowl: () => { const g = new THREE.Group(); const w = new THREE.Mesh(ball(24), glass); w.scale.set(0.2, 0.17, 0.2); w.position.y = 0.17; g.add(mk((b) => b.b('#d9b384', 0, 0.01, 0, 0.3, 0.02, 0.3).o('#e6c78e', 0, 0.06, 0, 0.13, 0.03, 0.13).t('#6fae5d', 0.06, 0.13, -0.04, 0.006, 0.01, 0.14).t('#6fae5d', 0.08, 0.11, -0.02, 0.006, 0.01, 0.1))()); const f = mk((b) => b.o('#f58a3c', 0, 0, 0, 0.022, 0.034, 0.05).c('#f58a3c', 0, 0, -0.06, 0.032, 0.045, [Math.PI / 2, 0, 0]).eyes(0, 0.008, 0.034, 0.016, 0.007))(); f.name = 'fish'; f.position.y = 0.19; g.add(f, w); return g; },
  kite: mk((b) => { b.b('#ff8fa8', 0, 0.12, 0, 0.36, 0.36, 0.012, [0, 0, Math.PI / 4]).b('#ffffff', 0, 0.12, 0.008, 0.02, 0.5, 0.006).b('#ffffff', 0, 0.12, 0.008, 0.5, 0.02, 0.006); for (let i = 0; i < 6; i++) b.o(['#ffd23e', '#6db3e8', '#7cc47f'][i % 3], Math.sin(i * 1.1) * 0.05, -0.2 - i * 0.09, 0, 0.034, 0.02, 0.01); }),
  bubbles: () => { const g = new THREE.Group(); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(ball(16), new THREE.MeshStandardMaterial({ color: ['#cfeaff', '#ffd9ec', '#e4f7d9'][i % 3], transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false })); m.scale.setScalar(0.035 + (i % 4) * 0.014); m.name = 'bubble'; m.userData.n = i; g.add(m); } return g; },
  pinwheel: () => { const g = new THREE.Group(); g.add(mk((b) => b.t('#d9b384', 0, -0.1, 0, 0.01, 0.01, 0.34))()); const w = mk((b) => { ['#e8505b', '#ffc94d', '#5aa9e6', '#7cc47f'].forEach((c, i) => { const a = i * Math.PI / 2; b.o(c, Math.sin(a) * 0.08 + Math.cos(a) * 0.03, Math.cos(a) * 0.08 - Math.sin(a) * 0.03, 0, 0.05, 0.085, 0.012, [0, 0, -a - 0.3]); }); b.o('#ffffff', 0, 0, 0.015, 0.02); })(); w.name = 'spin'; w.position.set(0, 0.09, 0.03); g.add(w); return g; },
  jet: mk((b) => { b.o('#f4f6f8', 0, 0, 0, 0.16, 0.16, 0.85).b('#d5dee6', 0, -0.02, 0.02, 1.7, 0.03, 0.28).b('#d5dee6', 0, 0.02, -0.68, 0.6, 0.03, 0.16).b('#5aa9e6', 0, 0.2, -0.7, 0.04, 0.36, 0.2); for (let i = 0; i < 6; i++) b.o('#6db3e8', 0.15, 0.04, 0.45 - i * 0.16, 0.02); }),
  spoon: mk((b) => b.t('#b9c4cf', 0, 0.015, 0, 0.012, 0.012, 0.18, [Math.PI / 2, 0, 0]).o('#b9c4cf', 0, 0.018, 0.13, 0.036, 0.012, 0.048)),
  milk: mk((b) => b.b('#ffffff', 0, 0, 0, 0.12, 0.17, 0.12).b('#5aa9e6', 0, -0.03, 0, 0.123, 0.06, 0.123).b('#ffffff', 0, 0.105, 0, 0.12, 0.05, 0.03)),
  soup: mk((b) => b.t('#eef3f6', 0, 0, 0, 0.11, 0.075, 0.1).t('#e9b45c', 0, 0.045, 0, 0.098, 0.098, 0.016).o('#fffef8', -0.03, 0.055, 0.02, 0.024, 0.012, 0.024).o('#7cc47f', 0.035, 0.055, -0.01, 0.022, 0.01, 0.016)),
  chopsticks: mk((b) => b.t('#c58350', -0.02, 0.02, 0, 0.009, 0.006, 0.28, [0.7, 0, 0.12]).t('#c58350', 0.02, 0.02, 0, 0.009, 0.006, 0.28, [0.7, 0, -0.12]).o('#ffd98a', 0, 0.135, 0.095, 0.034)),
  carrot: mk((b) => b.c('#f58a3c', 0, -0.03, 0, 0.05, 0.22, [Math.PI, 0, 0]).o('#7cc47f', -0.02, 0.1, 0, 0.014, 0.05, 0.014, [0, 0, 0.3]).o('#7cc47f', 0.02, 0.1, 0, 0.014, 0.05, 0.014, [0, 0, -0.3]).o('#7cc47f', 0, 0.115, 0, 0.014, 0.055, 0.014)),
  carton: mk((b) => b.b('#e8d9b8', 0, 0, 0, 0.16, 0.18, 0.12, [0, 0, 0.12]).b('#7cc47f', 0, 0, 0.062, 0.08, 0.08, 0.006, [0, 0, 0.12])),
  bandage: mk((b) => b.b('#f3b98c', 0, 0, 0, 0.09, 0.03, 0.012).b('#fbe3cf', 0, 0, 0.007, 0.03, 0.026, 0.004)),
  bag: mk((b) => b.b('#5aa9e6', 0, 0, 0, 0.26, 0.28, 0.12).b('#ffc94d', 0, -0.05, 0.065, 0.18, 0.12, 0.03).r('#3f8ec9', 0, 0.15, 0, 0.04, 0.012)),
  dolls: mk((b) => b.o('#ffe0c6', 0, 0.1, 0, 0.07).o('#5b3a2a', 0, 0.13, -0.012, 0.072, 0.056, 0.07).o('#ffd98a', 0, -0.03, 0, 0.1, 0.09, 0.075).eyes(0, 0.098, 0.066, 0.024, 0.008).o('#ff9fb0', 0, 0.075, 0.068, 0.012, 0.006, 0.006)),
} satisfies Record<string, () => THREE.Object3D>;
export type TrinketId = keyof typeof TRINKETS;

/** 쓰고 난 물건의 자리를 비운다. 함께 쓰는 재질과 모양은 남긴다. */
export function discard(o: THREE.Object3D) {
  o.removeFromParent();
  o.traverse((c) => {
    if (!(c instanceof THREE.Mesh)) return;
    const m = c.material as THREE.MeshStandardMaterial;
    if (m === toyMaterial) c.geometry.dispose();
    else if (m !== glass) { m.map?.dispose(); m.dispose(); }
  });
}

type Motion = (o: THREE.Object3D, t: number) => void;
const flap = (o: THREE.Object3D, speed: number, size: number, t: number) => { for (const c of o.children) if (c.name === 'wing') c.rotation.z = c.userData.side * (0.2 + Math.sin(t * speed) * size); };
/** 물건이 저절로 움직이는 모양. 놓인 자리(home)를 기준으로 움직인다. */
export const MOTIONS = {
  still: () => {},
  bob: (o, t) => { const h = o.userData.home; o.position.y = h.y + Math.sin(t * 2) * 0.03; },
  crawl: (o, t) => { const h = o.userData.home, u = Math.sin(t * 0.35); o.position.set(h.x + u * 0.22, h.y, h.z); o.rotation.y = Math.PI / 2 * (Math.cos(t * 0.35) >= 0 ? 1 : -1); },
  march: (o, t) => { const h = o.userData.home; o.position.set(h.x - 0.5 + ((t * 0.07) % 1), h.y, h.z); o.rotation.y = Math.PI / 2; o.children.forEach((c, i) => { c.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.008; }); },
  wriggle: (o, t) => { o.rotation.y = 0.9; o.children.forEach((c, i) => { c.position.x = Math.sin(t * 3.2 - i * 0.75) * 0.03; c.position.y = Math.max(0, Math.sin(t * 3.2 - i * 0.75)) * 0.018; }); },
  prowl: (o, t) => { const h = o.userData.home; const u = t * 0.3; o.position.set(h.x + Math.sin(u) * 0.35, h.y + Math.abs(Math.sin(t * 5)) * 0.008, h.z); o.rotation.y = Math.cos(u) >= 0 ? 1.1 : -1.1; },
  hop: (o, t) => { const h = o.userData.home, c = t % 1.6, u = c < 0.4 ? Math.sin((c / 0.4) * Math.PI) : 0; o.position.y = h.y + u * 0.09; o.rotation.y = Math.floor(t / 1.6) % 2 ? 0.7 : -0.5; flap(o, 30, u * 0.7, t); },
  buzz: (o, t) => { const h = o.userData.home; o.position.set(h.x + Math.sin(t * 0.9) * 0.4, h.y + Math.sin(t * 2.3) * 0.12, h.z + Math.cos(t * 0.7) * 0.18); o.rotation.y = Math.sin(t * 0.9) * 0.8; flap(o, 38, 0.6, t); },
  perch: (o, t) => flap(o, 5, 0.12, t),
  glide: (o, t) => { const h = o.userData.home, a = t * 0.8; o.position.set(h.x + Math.sin(a) * 0.75, h.y + Math.sin(t * 1.3) * 0.16, h.z + Math.cos(a) * 0.45); o.rotation.set(0.05, a + Math.PI / 2, 0.25); },
  roll: (o, t) => { const h = o.userData.home, u = 1 - Math.exp(-t * 0.5); o.position.set(h.x + u * 0.75, h.y, h.z); o.rotation.z = -u * 5.4; },
  blow: (o, t) => { const h = o.userData.home, u = 1 - Math.exp(-t * 0.35); o.position.set(h.x + u * 0.8, h.y + Math.abs(Math.sin(t * 2.4)) * 0.28 * (1 - u * 0.8), h.z); o.rotation.set(0, t * 1.2 * (1 - u), Math.sin(t * 2.4) * 0.4 * (1 - u)); },
  soar: (o, t) => { const h = o.userData.home; o.position.set(h.x + Math.sin(t * 0.6) * 0.3, h.y + Math.sin(t * 0.9) * 0.14, h.z); o.rotation.z = Math.sin(t * 0.8) * 0.16; },
  cross: (o, t) => { const h = o.userData.home, side = o.userData.side ?? 0; const u = -3.5 + t * 0.32; o.position.set(h.x + Math.cos(side) * u, h.y + u * 0.08, h.z - Math.sin(side) * u); o.rotation.y = side + Math.PI / 2; },
  drift: (o, t) => { const h = o.userData.home; o.position.x = h.x + Math.sin(t * 0.1) * 0.4; },
  ripple: (o, t) => { for (const c of o.children) if (c.name === 'ripple') { const u = (t * 0.55 + c.userData.n / 3) % 1; c.scale.set(0.4 + u * 1.7, 0.3 + u * 1.15, 1); ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.7 * (1 - u); } },
  bubbles: (o, t) => { for (const c of o.children) { const n = c.userData.n, u = (t * 0.16 + n * 0.071) % 1; c.position.set(Math.sin(n * 2.4) * (0.15 + u * 0.7) + Math.sin(t + n) * 0.05, 0.1 + u * 1.7, Math.cos(n * 1.9) * (0.12 + u * 0.45)); c.visible = u < 0.94; } },
  spin: (o, t) => { const w = o.children.find((c) => c.name === 'spin'); if (w) w.rotation.z = t * 3.2; },
  swim: (o, t) => { const f = o.children.find((c) => c.name === 'fish'); if (f) { f.position.set(Math.sin(t * 0.8) * 0.075, 0.18 + Math.sin(t * 1.7) * 0.025, Math.cos(t * 0.8) * 0.06); f.rotation.y = t * 0.8 + Math.PI / 2; } },
  loop: (o, t) => { for (const c of o.children) if (c.name === 'car') { const a = t * 0.9 - c.userData.n * 0.37; c.position.set(Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45); c.rotation.y = a + Math.PI / 2; } },
  launch: (o, t) => { const h = o.userData.home; o.position.set(h.x + Math.sin(t * 14) * 0.006, h.y + Math.abs(Math.sin(t * 1.1)) * 0.14, h.z); },
  grow: (o, t) => { o.scale.setScalar(Math.min(1, 0.05 + t * 0.7)); },
} satisfies Record<string, Motion>;
export type MotionId = keyof typeof MOTIONS;
