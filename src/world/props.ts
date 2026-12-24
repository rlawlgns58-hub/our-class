// 손에 들거나 바닥에 놓는 작은 소품
import * as THREE from 'three';
import { ball, Mason, painting, ring, shape, tube } from './mason';

const mesh = (m: Mason) => m.mesh();
export const PROPS = {
  tissue: () => mesh(new Mason().box(0.13, 0.015, 0.11, '#ffffff', [0, 0, 0.03], 0.006).box(0.09, 0.05, 0.02, '#f4f8fb', [0, 0.02, 0.03], 0.008)),
  cup: () => mesh(new Mason().put(tube(0.036, 0.028, 0.08), '#5aa9e6', [0, 0.01, 0.03])),
  brush: () => mesh(new Mason().put(tube(0.008, 0.008, 0.14, 8), '#7cc47f', [0, 0, 0.06], { rot: [Math.PI / 2, 0, 0] }).box(0.018, 0.024, 0.04, '#ffffff', [0, 0.012, 0.12], 0.004)),
  spoon: () => mesh(new Mason().put(tube(0.007, 0.007, 0.12, 8), '#c4ced8', [0, 0, 0.05], { rot: [Math.PI / 2, 0, 0] }).put(ball(10), '#c4ced8', [0, 0, 0.12], { scale: [0.02, 0.01, 0.028] })),
  tray: () => mesh(new Mason().box(0.38, 0.02, 0.27, '#d3dce4', [0.12, 0.02, 0.08], 0.01)),
  trayFull: () => {
    const g = new Mason().box(0.44, 0.022, 0.32, '#d3dce4', [0, 0.011, 0], 0.012);
    const cup = (x: number, z: number, r: number, c: string) => g.put(tube(r, r * 0.85, 0.02, 18), '#eef3f6', [x, 0.03, z]).put(tube(r * 0.85, r * 0.85, 0.014, 18), c, [x, 0.04, z]);
    cup(-0.12, 0.07, 0.075, '#fffef8'); cup(0.12, 0.07, 0.075, '#e9b45c'); cup(-0.14, -0.08, 0.055, '#e4573d'); cup(0, -0.08, 0.055, '#d2683c'); cup(0.14, -0.08, 0.055, '#fff0c4');
    for (let i = 0; i < 6; i++) g.put(ball(8), '#ffffff', [-0.12 + Math.sin(i) * 0.035, 0.055, 0.07 + Math.cos(i) * 0.035], { scale: [0.035, 0.022, 0.035] });
    for (let i = 0; i < 3; i++) g.put(ball(8), '#8a4a2a', [Math.sin(i * 2.1) * 0.025, 0.055, -0.08 + Math.cos(i * 2.1) * 0.025], { scale: 0.022 }).put(ball(8), '#ef4b56', [0.14 + Math.sin(i * 2.1) * 0.025, 0.055, -0.08 + Math.cos(i * 2.1) * 0.025], { scale: 0.02 });
    return mesh(g);
  },
  ball: (c = '#f0785a') => mesh(new Mason().put(ball(22), c, [0, 0, 0], { scale: 0.14 }).put(ring(0.137, 0.01), '#ffffff', [0, 0, 0]).put(ring(0.137, 0.01), '#ffffff', [0, 0, 0], { rot: [Math.PI / 2, 0, 0] })),
  craft: () => mesh(new Mason().box(0.2, 0.14, 0.012, '#fff4c9', [0.09, 0.05, 0.08], 0.005, [-0.5, 0, 0]).put(ball(10), '#f0785a', [0.09, 0.07, 0.095], { scale: [0.035, 0.035, 0.008] }).put(ball(8), '#ffd23e', [0.09, 0.07, 0.102], { scale: 0.012 })),
  can: () => mesh(new Mason().put(tube(0.055, 0.06, 0.1), '#5aa9e6', [0, 0, 0.05]).put(tube(0.012, 0.012, 0.13, 8), '#5aa9e6', [0, 0.02, 0.14], { rot: [0.9, 0, 0] })),
  bookOpen: () => { const g = new Mason(); for (const s of [1, -1]) g.box(0.15, 0.012, 0.2, '#ffffff', [s * 0.074 + 0.09, 0.03, 0.05], 0.004, [0, 0, s * 0.18]).box(0.16, 0.008, 0.21, '#f0785a', [s * 0.076 + 0.09, 0.02, 0.05], 0.003, [0, 0, s * 0.18]); return mesh(g); },
  drawing: () => {
    const map = painting(128, 160, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 160); c.fillStyle = '#ffd23e'; c.beginPath(); c.arc(64, 62, 28, 0, 7); c.fill(); c.strokeStyle = '#f0785a'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i * 0.628; c.beginPath(); c.moveTo(64 + Math.cos(a) * 36, 62 + Math.sin(a) * 36); c.lineTo(64 + Math.cos(a) * 47, 62 + Math.sin(a) * 47); c.stroke(); } c.fillStyle = '#7cc47f'; c.fillRect(0, 126, 128, 34); c.strokeStyle = '#33241f'; c.lineWidth = 4; c.beginPath(); c.arc(64, 64, 12, 0.3, 2.8); c.stroke(); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide }));
    p.castShadow = true;
    const g = new THREE.Group();
    g.add(p);
    return g;
  },
  puddle: () => { const g = new Mason(); for (const [x, z, r] of [[0, 0, 0.2], [0.16, 0.06, 0.12], [-0.14, 0.09, 0.1], [0.04, -0.15, 0.09]]) g.put(ball(18), '#fdfdff', [x, 0.014, z], { scale: [r, 0.012, r] }); g.put(tube(0.04, 0.032, 0.1), '#5aa9e6', [0.3, 0.04, 0.05], { rot: [0, 0.5, Math.PI / 2] }); return mesh(g); },
  toyCar: () => mesh(new Mason().box(0.26, 0.09, 0.13, '#e8505b', [0, 0.02, 0], 0.035).box(0.13, 0.09, 0.115, '#dff2ff', [-0.01, 0.09, 0], 0.035).put(ball(10), '#33363f', [0.08, -0.02, 0.06], { scale: 0.036 }).put(ball(10), '#33363f', [-0.08, -0.02, 0.06], { scale: 0.036 }).put(ball(10), '#33363f', [0.08, -0.02, -0.06], { scale: 0.036 }).put(ball(10), '#33363f', [-0.08, -0.02, -0.06], { scale: 0.036 })),
  cube: (color = '#5aa9e6') => mesh(new Mason().box(0.16, 0.16, 0.16, color, [0, 0, 0], 0.022)),
  cake: () => { const g = new Mason().put(tube(0.28, 0.28, 0.02, 30), '#ffffff', [0, 0.01, 0]).put(tube(0.22, 0.22, 0.15, 30), '#fff3dd', [0, 0.095, 0]).put(tube(0.225, 0.225, 0.05, 30), '#f7a8b8', [0, 0.17, 0]); for (let i = 0; i < 7; i++) { const a = i * 0.8976; g.put(ball(10), '#e8505b', [Math.sin(a) * 0.17, 0.205, Math.cos(a) * 0.17], { scale: 0.03 }); } for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.put(tube(0.011, 0.011, 0.1, 8), ['#5aa9e6', '#ffc94d', '#7cc47f', '#b79be8', '#f0785a'][i], [Math.sin(a) * 0.08, 0.24, Math.cos(a) * 0.08]).put(ball(8), '#ffb52e', [Math.sin(a) * 0.08, 0.31, Math.cos(a) * 0.08], { scale: [0.013, 0.024, 0.013] }); } return mesh(g); },
  partyHat: () => mesh(new Mason().put(shape('party', () => new THREE.ConeGeometry(0.13, 0.27, 22)), '#5aa9e6', [0, 0.62, -0.02]).put(ball(12), '#ffc94d', [0, 0.77, -0.02], { scale: 0.045 }).put(tube(0.118, 0.13, 0.03, 22), '#ffc94d', [0, 0.51, -0.02])),
  butterfly: () => {
    const g = new THREE.Group();
    for (const s of [1, -1]) {
      const w = mesh(new Mason().put(ball(12), '#ffb14a', [s * 0.06, 0.03, 0], { scale: [0.06, 0.05, 0.006] }).put(ball(12), '#ff7f6b', [s * 0.045, -0.03, 0], { scale: [0.042, 0.036, 0.006] }));
      w.name = s > 0 ? 'l' : 'r';
      g.add(w);
    }
    g.add(mesh(new Mason().put(ball(8), '#4a3830', [0, 0, 0], { scale: [0.009, 0.045, 0.009] })));
    return g;
  },
  heart: () => mesh(new Mason().put(ball(12), '#ff6f91', [0.032, 0.03, 0], { scale: [0.045, 0.045, 0.028] }).put(ball(12), '#ff6f91', [-0.032, 0.03, 0], { scale: [0.045, 0.045, 0.028] }).put(shape('heartTip', () => new THREE.ConeGeometry(0.066, 0.1, 16)), '#ff6f91', [0, -0.034, 0], { rot: [Math.PI, 0, 0], scale: [1, 1, 0.42] })),
};
export type PropId = keyof typeof PROPS;
