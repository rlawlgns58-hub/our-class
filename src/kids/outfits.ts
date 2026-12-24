// 옷 한 벌씩. 상의·하의·신발·모자로 나뉘어 서로 섞어 입을 수 있다. 말로도 입힐 수 있게 words를 적는다.
import { ball, block, pill, ring, tube } from '../world/mason';
import { armband, belt, bow, brim, button, cap, collar, cone, cuff, dome, flower, HEART, headStrap, hood, MOON, peak, puff, STAR, TAU, type Hat, type Outfit } from './tailor';

export const OUTFITS: Outfit[] = [
  { id: 'uniform', words: /원복/,
    top: { color: '#fff6e2', trim: '#2f5fa8', sleeve: 'short', add: (p, _m, trim) => {
      collar(p, trim);
      p.spine.put(ball(10), '#e2483d', [0, 0.25, 0.122], { scale: [0.02, 0.018, 0.014] });
      for (const s of [1, -1]) p.spine.put(ball(12), '#e2483d', [s * 0.035, 0.247, 0.12], { scale: [0.03, 0.019, 0.01], rot: [0, 0, s * 0.35] });
    } },
    bottom: { color: '#2f5fa8', kind: 'shorts' }, shoes: { color: '#ffffff', sole: '#e2483d' },
    hat: { color: '#ffc93a', add: (m, c) => { dome(m, c, 0.33); m.put(tube(0.365, 0.375, 0.02, 32), c, [0, 0.352, -0.045], { rot: [-0.14, 0, 0] }); m.put(ring(0.311, 0.014), '#2f5fa8', [0, 0.372, -0.035], { rot: [Math.PI / 2 - 0.14, 0, 0], scale: [1.03, 1, 1] }); } } },
  { id: 'sport', words: /체육/,
    top: { color: '#ef6a4c', trim: '#ffffff', sleeve: 'long', add: (p, _m, t) => {
      p.spine.put(ring(0.142, 0.012), t, [0, 0.17, 0], { rot: [Math.PI / 2, 0, 0] });
      p.spine.box(0.008, 0.2, 0.006, t, [0, 0.18, 0.14], 0.002, [-0.08, 0, 0]);
    } },
    bottom: { color: '#3d4a66', kind: 'pants', stripe: '#ffffff' }, shoes: { color: '#4cb8e8', sole: '#ffffff' },
    hat: { band: true, color: '#ffffff', add: (m, c) => m.put(ring(0.283, 0.02), c, [0, 0.33, -0.02], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.03, 1, 1.5] }) } },
  { id: 'winter', words: /겨울(?!왕국)|외투|패딩|잠바/,
    top: { color: '#d8505f', trim: '#fff7ec', tag: 0.052, sleeve: 'long', puffy: true, add: (p, _m, t) => {
      p.spine.put(ring(0.105, 0.042), '#5bb5a2', [0, 0.292, 0.005], { rot: [Math.PI / 2, 0, 0] });
      p.spine.put(pill(0.032, 0.11), '#5bb5a2', [0.06, 0.2, 0.15], { rot: [-0.1, 0, 0.1] });
      p.elL.put(ring(0.05, 0.018), t, [0, -0.1, 0], { rot: [Math.PI / 2, 0, 0] });
      p.elR.put(ring(0.05, 0.018), t, [0, -0.1, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#4b5b86', kind: 'pants' }, shoes: { color: '#8a5a3c', sole: '#fff7ec', boot: true },
    hat: { color: '#5bb5a2', add: (m, c) => { dome(m, c, 0.29, 0.31, Math.PI * 0.47); m.put(ring(0.302, 0.032), '#fff7ec', [0, 0.315, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.04, 1, 1] }); m.put(ball(16), '#fff7ec', [0, 0.63, -0.03], { scale: 0.062 }); } } },
  { id: 'rain', words: /비옷|우비/,
    top: { color: '#ffd23e', trim: '#f29a2e', sleeve: 'long', puffy: true, add: (p, _m, t) => { button(p, t, [0.22, 0.14, 0.06]); collar(p, t); } },
    bottom: { color: '#ffd23e', kind: 'skirt', len: 0.12, flare: 0.05, leggings: '#4a7fc4' }, shoes: { color: '#ef5b4c', sole: '#c43f33', boot: true },
    hat: { color: '#ffd23e', add: (m, c) => { dome(m, c, 0.33, 0.306); m.put(tube(0.31, 0.385, 0.05, 32), c, [0, 0.345, -0.055], { rot: [-0.2, 0, 0] }); } } },
  { id: 'pajama', words: /잠옷|파자마/,
    top: { color: '#a9c9f5', trim: '#ffffff', sleeve: 'long', add: (p, _m, t) => {
      collar(p, t); button(p, '#f5b642', [0.2, 0.12, 0.04]);
      for (const [x, y] of [[0.08, 0.17], [-0.085, 0.1], [0.07, 0.03], [-0.07, 0.21]]) p.spine.put(ball(8), '#fff3b8', [x, y, 0.118 - y * 0.04], { scale: [0.018, 0.018, 0.012] });
    } },
    bottom: { color: '#a9c9f5', kind: 'pants' }, shoes: { color: '#fff3b8', sole: '#ffffff' },
    hat: { color: '#a9c9f5', add: (m, c) => { dome(m, c, 0.3, 0.304, Math.PI * 0.47); m.put(ball(20), c, [0.035, 0.53, -0.045], { scale: [0.175, 0.085, 0.16], rot: [0, 0, -0.35] }); m.put(cone(0.15, 0.3, 20), c, [0.09, 0.595, -0.07], { rot: [-0.3, 0, -0.75] }); m.put(ball(12), '#fff3b8', [0.21, 0.69, -0.115], { scale: 0.045 }); m.put(ring(0.286, 0.022), '#ffffff', [0, 0.34, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.04, 1, 1] }); } } },
  { id: 'hanbok', words: /한복|저고리/,
    top: { color: '#f8d45c', trim: '#d63f56', tag: 0.014, sleeve: 'long', puffy: true, add: (p, _m, t) => {
      for (const s of [1, -1]) p.spine.box(0.028, 0.13, 0.012, '#fffdf6', [s * 0.036, 0.235, 0.12], 0.005, [-0.25, 0, s * 0.5]);
      p.spine.put(ball(10), t, [0.02, 0.165, 0.142], { scale: [0.022, 0.016, 0.012] });
      p.spine.box(0.026, 0.17, 0.01, t, [0.045, 0.08, 0.155], 0.004, [0.02, 0, 0.12]);
      p.spine.box(0.024, 0.13, 0.01, t, [0.01, 0.1, 0.156], 0.004, [0.02, 0, -0.08]);
      for (const j of ['elL', 'elR'] as const) for (const [i, c] of ['#e8596b', '#5bb5e0', '#6cc07a'].entries()) p[j].put(ring(0.05, 0.011), c, [0, -0.045 - i * 0.022, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#d63f56', kind: 'skirt', len: 0.24, flare: 0.13, leggings: '#fffdf6' }, shoes: { color: '#f3c6cf', sole: '#d63f56' },
    hat: { band: true, color: '#d63f56', add: (m, c) => { m.put(ring(0.292, 0.012, Math.PI), c, [0, 0.27, 0.05], { rot: [-0.35, 0, 0] }); m.put(ball(12), '#f8d45c', [0, 0.545, 0.15], { scale: [0.045, 0.03, 0.045] }); m.put(ball(10), '#5bb5e0', [0, 0.57, 0.155], { scale: 0.02 }); } } },
  { id: 'royal', words: /(?<!인어)공주|드레스|왕관/,
    top: { color: '#f29bc1', trim: '#ffe07a', sleeve: 'short', add: (p, m, t) => {
      for (const j of ['shL', 'shR'] as const) p[j].put(ball(16), m, [0, -0.035, 0], { scale: [0.077, 0.068, 0.077] });
      p.spine.put(ring(0.105, 0.012), t, [0, 0.265, 0.004], { rot: [Math.PI / 2, 0, 0] });
      p.spine.put(ball(10), '#7fd0f0', [0, 0.215, 0.132], { scale: [0.024, 0.024, 0.014] });
      p.spine.put(ring(0.146, 0.014), t, [0, 0.03, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#f29bc1', kind: 'skirt', len: 0.24, flare: 0.17, leggings: '#ffffff', stripe: '#ffe07a' }, shoes: { color: '#ffe07a', sole: '#f29bc1' },
    hat: { band: true, color: '#ffd55c', add: (m, c) => { m.put(tube(0.135, 0.125, 0.05, 24), c, [0, 0.545, 0.02], { rot: [0.12, 0, 0] }); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; m.put(cone(0.035, 0.085, 10), c, [Math.sin(a) * 0.125, 0.6 - Math.cos(a) * 0.015, 0.02 + Math.cos(a) * 0.125]); m.put(ball(8), i % 2 ? '#7fd0f0' : '#ef5b7c', [Math.sin(a) * 0.126, 0.648 - Math.cos(a) * 0.015, 0.02 + Math.cos(a) * 0.126], { scale: 0.016 }); } } } },
  { id: 'animal', words: /동물|곰/,
    top: { color: '#c98d5a', trim: '#ffe6c4', sleeve: 'long', puffy: true, add: (p, m, t) => { p.spine.put(ball(20), t, [0, 0.12, 0.062], { scale: [0.105, 0.125, 0.1] }); p.hips.put(ball(12), m, [0, 0.02, -0.17], { scale: 0.05 }); } },
    bottom: { color: '#c98d5a', kind: 'pants' }, shoes: { color: '#a9713f', sole: '#ffe6c4' },
    hat: { color: '#c98d5a', add: (m, c) => { dome(m, c, 0.28, 0.315, Math.PI * 0.48); for (const s of [1, -1]) { m.put(ball(16), c, [s * 0.2, 0.52, -0.03], { scale: [0.085, 0.085, 0.045] }); m.put(ball(14), '#ffe6c4', [s * 0.2, 0.52, 0.0], { scale: [0.052, 0.052, 0.03] }); } } } },
  { id: 'fire', words: /소방/,
    top: { color: '#3c4358', trim: '#ffe24a', sleeve: 'long', puffy: true, add: (p, _m, t) => {
      for (const y of [0.04, 0.16]) p.spine.put(ring(0.158 - y * 0.05, 0.013), t, [0, y, 0], { rot: [Math.PI / 2, 0, 0] });
      p.elL.put(ring(0.053, 0.011), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] }); p.elR.put(ring(0.053, 0.011), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#3c4358', kind: 'pants', stripe: '#ffe24a' }, shoes: { color: '#2c2f3d', sole: '#ffe24a', boot: true },
    hat: { color: '#e23d34', add: (m, c) => { dome(m, c, 0.335, 0.306); m.put(tube(0.32, 0.37, 0.03, 32), c, [0, 0.35, -0.075], { scale: [1, 1, 1.1], rot: [-0.2, 0, 0] }); m.put(block(0.05, 0.14, 0.3, 0.024), c, [0, 0.605, -0.04]); m.put(ball(14), '#ffe24a', [0, 0.49, 0.225], { scale: [0.06, 0.07, 0.025], rot: [-0.4, 0, 0] }); } } },
  { id: 'doctor', words: /의사|간호사/,
    top: { color: '#ffffff', trim: '#69c3b4', tag: 0.018, sleeve: 'long', add: (p, _m, t) => {
      collar(p, '#ffffff'); p.spine.put(ring(0.09, 0.011, Math.PI), '#4a5568', [0, 0.27, 0.085], { rot: [0.35, 0, Math.PI] }); p.spine.put(ball(12), '#b8c4d0', [0, 0.16, 0.148], { scale: [0.026, 0.026, 0.014] });
      p.spine.box(0.055, 0.05, 0.01, t, [0.07, 0.07, 0.134], 0.004, [0, 0.45, 0]);
    } },
    bottom: { color: '#69c3b4', kind: 'pants' }, shoes: { color: '#ffffff', sole: '#69c3b4' },
    hat: { color: '#69c3b4', add: (m, c) => { dome(m, c, 0.31, 0.305, Math.PI * 0.42); m.put(ball(14), '#e8f2f8', [0, 0.45, 0.25], { scale: [0.05, 0.05, 0.02], rot: [-0.4, 0, 0] }); } } },
  { id: 'chef', words: /요리사|주방장/,
    top: { color: '#ffffff', trim: '#ef6a4c', sleeve: 'long', add: (p, _m, t) => { for (const x of [0.045, -0.045]) button(p, '#4a5568', [0.2, 0.13, 0.06], x); p.spine.put(ring(0.098, 0.022), t, [0, 0.278, 0.006], { rot: [Math.PI / 2, 0, 0] }); } },
    bottom: { color: '#5a6478', kind: 'pants' }, shoes: { color: '#2f3444', sole: '#ffffff' },
    hat: { color: '#ffffff', add: (m, c) => { m.put(tube(0.24, 0.225, 0.15, 28), c, [0, 0.52, -0.03]); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; m.put(ball(14), c, [Math.sin(a) * 0.15, 0.645, -0.03 + Math.cos(a) * 0.15], { scale: 0.115 }); } m.put(ball(14), c, [0, 0.69, -0.03], { scale: 0.14 }); } } },
  { id: 'space', words: /우주/,
    top: { color: '#f2f5fa', trim: '#ff7f3f', tag: 0.028, sleeve: 'long', puffy: true, add: (p, _m, t) => {
      p.spine.put(ring(0.12, 0.028), '#b4c0d0', [0, 0.288, 0.004], { rot: [Math.PI / 2, 0, 0] });
      p.spine.box(0.13, 0.085, 0.03, '#5c6b86', [0, 0.14, 0.15], 0.012);
      for (const [i, c] of ['#ef5b4c', '#ffe24a', '#6fdc8c'].entries()) p.spine.put(ball(8), c, [-0.035 + i * 0.035, 0.145, 0.166], { scale: 0.011 });
      p.spine.box(0.21, 0.23, 0.09, '#d5dce6', [0, 0.16, -0.17], 0.035);
      p.shL.put(ring(0.056, 0.012), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] }); p.shR.put(ring(0.056, 0.012), t, [0, -0.07, 0], { rot: [Math.PI / 2, 0, 0] });
    } },
    bottom: { color: '#f2f5fa', kind: 'pants', stripe: '#ff7f3f' }, shoes: { color: '#b4c0d0', sole: '#ff7f3f', boot: true },
    hat: { color: '#f2f5fa', add: (m, c) => { m.put(cap(Math.PI * 0.58), c, [0, 0.29, -0.055], { scale: [0.335, 0.32, 0.325], rot: [-0.42, 0, 0] }); for (const s of [1, -1]) m.put(tube(0.06, 0.06, 0.05), '#ff7f3f', [s * 0.335, 0.25, -0.02], { rot: [0, 0, Math.PI / 2] }); } } },

  // ── 날마다 입는 옷 ──
  { id: 'denim', words: /멜빵/,
    top: { color: '#ffffff', trim: '#4a78b8', sleeve: 'short', tag: 0.02, add: (p, _m, t) => {
      for (const y of [0.235, 0.262]) p.spine.put(ring(0.118 - (y - 0.235) * 0.7, 0.007), '#ef6a4c', [0, y, 0], { rot: [Math.PI / 2, 0, 0], scale: [1.02, 0.96, 1] });
      armband(p, '#ef6a4c', -0.045, 0.007, 0.061); belt(p, t, 0.02, 0.03, 0.136);
      for (const s of [1, -1]) { p.spine.box(0.03, 0.16, 0.012, t, [s * 0.078, 0.215, 0.095], 0.005, [-0.5, 0, s * 0.12]); p.spine.box(0.03, 0.17, 0.012, t, [s * 0.078, 0.21, -0.092], 0.005, [0.45, 0, s * 0.12]); }
    } },
    bottom: { color: '#4a78b8', kind: 'pants', add: (p) => { for (const j of ['knL', 'knR'] as const) p[j].put(tube(0.063, 0.063, 0.032), '#dbe8f8', [0, -0.125, 0]); } }, shoes: { color: '#ef6a4c', sole: '#ffffff' },
    hat: { color: '#4a78b8', add: (m, c) => { dome(m, c, 0.32, 0.305); peak(m, c); m.put(ball(10), '#dbe8f8', [0, 0.62, -0.03], { scale: [0.026, 0.014, 0.026] }); } } },
  { id: 'hoodie', words: /후드/,
    top: { color: '#6cc3a0', trim: '#ffffff', sleeve: 'long', puffy: true, add: (p, m, t) => { p.spine.put(ring(0.1, 0.036), m, [0, 0.29, -0.012], { rot: [Math.PI / 2 + 0.2, 0, 0] }); p.spine.put(ball(16), m, [0, 0.23, -0.13], { scale: [0.1, 0.075, 0.05] }); for (const s of [1, -1]) p.spine.put(pill(0.005, 0.06), t, [s * 0.034, 0.225, 0.136]); cuff(p, t, -0.095, 0.01); } },
    bottom: { color: '#58617a', kind: 'pants', stripe: '#6cc3a0' }, shoes: { color: '#ffffff', sole: '#6cc3a0' },
    hat: { color: '#6cc3a0', add: (m, c) => { dome(m, c, 0.31, 0.306, Math.PI * 0.45); m.put(ring(0.302, 0.026), c, [0, 0.33, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.04, 1, 1.4] }); m.put(STAR(), '#ffe07a', [0, 0.36, 0.292], { scale: 0.034, rot: [-0.1, 0, 0] }); } } },
  { id: 'garden', words: /꽃무늬|꽃옷|원피스/,
    top: { color: '#ffe9a8', trim: '#ff8fb2', sleeve: 'short', add: (p, m, t) => { puff(p, m, 0.078); collar(p, '#ffffff'); belt(p, t, 0.03, 0.013); for (const s of [1, -1]) flower(p.spine, t, [s * 0.125, 0.15, 0.045], 0.024, [0, s * 1.2, 0], '#ffffff'); } },
    bottom: { color: '#ffe9a8', kind: 'skirt', len: 0.18, flare: 0.12, leggings: '#ffffff', stripe: '#ff8fb2' }, shoes: { color: '#ff8fb2', sole: '#ffffff' },
    hat: { color: '#f4d48a', add: (m, c) => { dome(m, c, 0.33, 0.305); brim(m, c, 0.44, 0.35, 0.018); m.put(ring(0.309, 0.02), '#ff8fb2', [0, 0.375, -0.035], { rot: [Math.PI / 2 - 0.14, 0, 0], scale: [1.04, 1, 1] }); flower(m, '#ffffff', [0.17, 0.405, 0.25], 0.055, [-0.1, 0.6, 0]); flower(m, '#ff8fb2', [0.235, 0.4, 0.175], 0.04, [-0.1, 0.95, 0]); } } },
  { id: 'school', words: /학교|교복/,
    top: { color: '#2f3f6b', trim: '#d64550', sleeve: 'long', tag: 0.02, add: (p, _m, t) => { for (const s of [1, -1]) p.spine.box(0.034, 0.1, 0.012, '#ffffff', [s * 0.03, 0.25, 0.108], 0.005, [-0.35, 0, s * 0.45]); bow(p.spine, t, [0, 0.228, 0.136], 0.9); cuff(p, '#e8c25a', -0.09, 0.007); } },
    bottom: { color: '#8a3a4a', kind: 'skirt', len: 0.15, flare: 0.09, leggings: '#2b3148', pleat: '#c9626e' }, shoes: { color: '#3a2a26', sole: '#1f1a1a' },
    hat: { color: '#2f3f6b', add: (m, c) => { m.put(ball(24), c, [0.02, 0.47, -0.04], { scale: [0.31, 0.1, 0.3], rot: [-0.1, 0, -0.1] }); m.put(tube(0.27, 0.288, 0.08, 32), c, [0, 0.425, -0.035], { rot: [-0.12, 0, 0], scale: [1.04, 1, 1] }); m.put(ring(0.286, 0.022), '#d64550', [0, 0.395, -0.035], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.04, 1, 1] }); m.put(ball(10), c, [0.03, 0.58, -0.04], { scale: 0.028 }); } } },
  { id: 'tuxedo', words: /턱시도|신사/,
    top: { color: '#2e3245', trim: '#e23d5a', sleeve: 'long', tag: 0.016, add: (p, _m, t) => { p.spine.put(ball(16), '#ffffff', [0, 0.235, 0.075], { scale: [0.052, 0.05, 0.052] }); for (const s of [1, -1]) p.spine.box(0.026, 0.1, 0.012, '#454b66', [s * 0.058, 0.24, 0.1], 0.005, [-0.4, 0, s * 0.35]); bow(p.spine, t, [0, 0.262, 0.125], 1); cuff(p, '#ffffff', -0.1, 0.009); } },
    bottom: { color: '#2e3245', kind: 'pants', stripe: '#6a7192' }, shoes: { color: '#1f2230', sole: '#6a7192' },
    hat: { color: '#2e3245', add: (m, c) => { m.put(tube(0.2, 0.19, 0.22, 28), c, [0, 0.62, -0.03], { rot: [-0.06, 0, 0] }); m.put(tube(0.3, 0.3, 0.02, 32), c, [0, 0.515, -0.03], { rot: [-0.06, 0, 0] }); m.put(tube(0.198, 0.198, 0.045, 28), '#e23d5a', [0, 0.55, -0.03], { rot: [-0.06, 0, 0] }); } } },
  { id: 'party', words: /파티|반짝이/,
    top: { color: '#8f6fe0', trim: '#ffe07a', sleeve: 'short', add: (p, m, t) => { puff(p, m, 0.08); belt(p, t, 0.03, 0.016); p.spine.put(ring(0.102, 0.013), t, [0, 0.268, 0.004], { rot: [Math.PI / 2, 0, 0] }); for (const [i, c] of ['#ffffff', '#ff9cc8', '#8fd8ff', '#ffe07a'].entries()) for (const s of [1, -1]) p.spine.put(STAR(), c, [s * (0.128 - i * 0.004), 0.06 + i * 0.045, 0.02 + (i % 2) * 0.03], { scale: 0.012, rot: [0, s * 1.35, 0] }); } },
    bottom: { color: '#8f6fe0', kind: 'skirt', len: 0.17, flare: 0.17, leggings: '#ffffff', rows: ['#8f6fe0', '#8f6fe0', '#b08bf0', '#b08bf0', '#d4b6ff', '#d4b6ff', '#ffe07a'] }, shoes: { color: '#ffe07a', sole: '#8f6fe0' },
    hat: { color: '#ff7fae', band: true, add: (m, c) => { m.put(cone(0.13, 0.27, 24), c, [0, 0.65, 0.02], { rot: [0.08, 0, 0] }); for (const [i, k] of ['#ffe07a', '#7fd0f0', '#ffffff'].entries()) m.put(ring(0.112 - i * 0.034, 0.011), k, [0, 0.555 + i * 0.07, 0.013 + i * 0.006], { rot: [Math.PI / 2 + 0.08, 0, 0] }); m.put(ball(12), '#ffe07a', [0, 0.795, 0.032], { scale: 0.042 }); } } },

  // ── 운동 ──
  { id: 'soccer', words: /축구/,
    top: { color: '#e23d3d', trim: '#ffffff', sleeve: 'short', add: (p, _m, t) => { p.spine.put(ring(0.098, 0.014), t, [0, 0.272, 0.004], { rot: [Math.PI / 2, 0, 0] }); armband(p, t, -0.07, 0.008, 0.063); belt(p, t, 0.005, 0.01); } },
    bottom: { color: '#ffffff', kind: 'shorts', add: (p) => { for (const j of ['knL', 'knR'] as const) p[j].put(pill(0.053, 0.05), '#e23d3d', [0, -0.09, 0]).put(ring(0.055, 0.009), '#ffffff', [0, -0.045, 0], { rot: [Math.PI / 2, 0, 0] }); } }, shoes: { color: '#2b2f3d', sole: '#ffe24a' },
    hat: { color: '#e23d3d', band: true, add: (m, c) => { m.put(ring(0.283, 0.024), c, [0, 0.33, -0.02], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.03, 1, 1.4] }); m.put(ring(0.287, 0.008), '#ffffff', [0, 0.33, -0.02], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.045, 1.015, 1.4] }); } } },
  { id: 'baseball', words: /야구/,
    top: { color: '#ffffff', trim: '#2456b8', sleeve: 'short', add: (p, _m, t) => { button(p, t, [0.235, 0.02], 0); p.spine.put(ring(0.1, 0.012), t, [0, 0.268, 0.004], { rot: [Math.PI / 2, 0, 0] }); for (const j of ['elL', 'elR', 'shL', 'shR'] as const) p[j].put(pill(0.044, 0.07), t, [0, -0.062, 0]); armband(p, t, -0.072, 0.007, 0.063); } },
    bottom: { color: '#ffffff', kind: 'pants', stripe: '#2456b8' }, shoes: { color: '#2456b8', sole: '#ffffff' },
    hat: { color: '#2456b8', add: (m, c) => { dome(m, c, 0.32, 0.305); peak(m, c); m.put(STAR(), '#ffffff', [0, 0.45, 0.262], { scale: 0.042, rot: [-0.45, 0, 0] }); m.put(ball(10), c, [0, 0.625, -0.03], { scale: [0.022, 0.012, 0.022] }); } } },
  { id: 'taekwondo', words: /태권도|도복/,
    top: { color: '#ffffff', trim: '#2b2f3d', sleeve: 'long', tag: 0.018, add: (p, _m, t) => { for (const s of [1, -1]) p.spine.box(0.026, 0.12, 0.012, t, [s * 0.036, 0.24, 0.115], 0.005, [-0.3, 0, s * 0.5]); belt(p, '#e23d3d', 0.022, 0.017); p.spine.put(ball(10), '#e23d3d', [0, 0.02, 0.152], { scale: [0.024, 0.02, 0.016] }); for (const s of [1, -1]) p.spine.box(0.022, 0.09, 0.009, '#e23d3d', [s * 0.022, -0.03, 0.16], 0.004, [0.06, 0, s * 0.25]); } },
    bottom: { color: '#ffffff', kind: 'pants' }, shoes: { color: '#ffffff', sole: '#2b2f3d' },
    hat: { color: '#e23d3d', band: true, add: (m, c) => { m.put(ring(0.284, 0.016), c, [0, 0.35, -0.02], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.03, 1, 1.9] }); for (const s of [1, -1]) m.put(pill(0.016, 0.1), c, [s * 0.04, 0.27, -0.32], { rot: [0.2, 0, s * 0.35] }); } } },
  { id: 'ballet', words: /발레/,
    top: { color: '#ffc4d8', trim: '#ffffff', sleeve: 'short', add: (p, _m, t) => { p.spine.put(ring(0.102, 0.016), t, [0, 0.262, 0.004], { rot: [Math.PI / 2, 0, 0] }); bow(p.spine, '#ff8fb2', [0, 0.232, 0.128], 0.8); belt(p, '#ff8fb2', 0.026, 0.011); } },
    bottom: { color: '#ffd9e6', kind: 'skirt', len: 0.075, flare: 0.21, leggings: '#fff2f7', rows: ['#ffc4d8', '#ffcfe0', '#ffd9e6', '#ffe3ed', '#ffedf4', '#fff5f9', '#ffffff'] }, shoes: { color: '#ff9fbe', sole: '#ffffff', add: (p) => { for (const j of ['knL', 'knR'] as const) for (const y of [-0.08, -0.115]) p[j].put(ring(0.053, 0.006), '#ff9fbe', [0, y, 0], { rot: [Math.PI / 2, y * 3, 0] }); } },
    hat: { color: '#ff9fbe', band: true, add: (m, c) => { m.put(ring(0.29, 0.011, Math.PI), '#ffffff', [0, 0.27, 0.03], { rot: [-0.25, 0, 0] }); for (let i = -2; i <= 2; i++) flower(m, i % 2 ? '#ffffff' : c, [i * 0.082, 0.558 - Math.abs(i) * 0.026, 0.115], 0.042, [-0.7, 0, 0]); } } },

  // ── 하는 일 ──
  { id: 'police', words: /경찰/,
    top: { color: '#3d6fb5', trim: '#ffd23e', sleeve: 'short', add: (p, _m, t) => { collar(p, '#2c4f86'); p.spine.box(0.03, 0.075, 0.01, '#1f2c4a', [0, 0.235, 0.13], 0.004, [-0.12, 0, 0]); for (const j of ['shL', 'shR'] as const) p[j].box(0.06, 0.014, 0.05, '#1f2c4a', [0, 0.04, 0], 0.005); belt(p, '#1f2432', 0.0, 0.017); p.spine.put(ball(10), t, [0, 0.0, 0.158], { scale: [0.022, 0.018, 0.01] }); } },
    bottom: { color: '#27375c', kind: 'pants' }, shoes: { color: '#1f2432', sole: '#4a5270' },
    hat: { color: '#27375c', add: (m, c) => { m.put(tube(0.29, 0.29, 0.07, 32), '#1f2c4a', [0, 0.4, -0.03], { rot: [-0.12, 0, 0], scale: [1.04, 1, 1] }); m.put(ball(28), c, [0, 0.475, -0.035], { scale: [0.36, 0.085, 0.35], rot: [-0.12, 0, 0] }); peak(m, '#33405e'); m.put(STAR(), '#ffd23e', [0, 0.46, 0.3], { scale: 0.045, rot: [-0.1, 0, 0] }); } } },
  { id: 'pilot', words: /조종사|비행사|파일럿/,
    top: { color: '#8a5a3c', trim: '#fff3dc', sleeve: 'long', puffy: true, tag: 0.03, add: (p, _m, t) => { p.spine.put(ring(0.108, 0.036), t, [0, 0.282, 0.002], { rot: [Math.PI / 2, 0, 0] }); cuff(p, t, -0.098, 0.016); belt(p, '#5e3b26', 0.0, 0.016, 0.166); } },
    bottom: { color: '#c9a878', kind: 'pants' }, shoes: { color: '#5e3b26', sole: '#3a251a', boot: true },
    hat: { color: '#8a5a3c', add: (m, c) => { dome(m, c, 0.29, 0.309, Math.PI * 0.47); for (const s of [1, -1]) { m.put(ball(16), c, [s * 0.292, 0.2, -0.02], { scale: [0.04, 0.12, 0.085] }); m.put(ring(0.062, 0.017), '#e8c25a', [s * 0.082, 0.435, 0.246], { rot: [-0.55, s * 0.3, 0] }); m.put(ball(14), '#9fd8f0', [s * 0.082, 0.435, 0.246], { scale: [0.055, 0.055, 0.02], rot: [-0.55, s * 0.3, 0] }); } m.put(ring(0.306, 0.014), '#5e3b26', [0, 0.4, -0.04], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.03, 1, 1] }); } } },
  { id: 'farmer', words: /농부/,
    top: { color: '#e8584a', trim: '#4a6fa8', sleeve: 'long', add: (p, _m, t) => { collar(p, '#e8584a'); for (const y of [0.24, 0.03]) belt(p, '#ffffff', y, 0.005); for (const s of [1, -1]) p.spine.box(0.03, 0.15, 0.012, t, [s * 0.082, 0.21, 0.095], 0.005, [-0.5, 0, s * 0.1]); armband(p, '#ffffff', -0.05, 0.005, 0.05); cuff(p, '#ffffff', -0.05, 0.005, 0.045); } },
    bottom: { color: '#4a6fa8', kind: 'pants', add: (p) => p.hipL.box(0.05, 0.05, 0.012, '#ffd23e', [0, -0.12, 0.062], 0.005, [0, 0, 0.15]) }, shoes: { color: '#5fb05a', sole: '#3c7a3a', boot: true },
    hat: { color: '#eccb7a', add: (m, c) => { dome(m, c, 0.35, 0.3, Math.PI * 0.43); brim(m, c, 0.47, 0.365, 0.02); m.put(ring(0.303, 0.018), '#c0503f', [0, 0.395, -0.04], { rot: [Math.PI / 2 - 0.14, 0, 0], scale: [1.03, 1, 1] }); } } },
  { id: 'painter', words: /화가/,
    top: { color: '#f4f0ff', trim: '#4a4f6a', sleeve: 'long', add: (p, _m, t) => { for (const y of [0.0, 0.03, 0.235, 0.262]) belt(p, t, y, 0.006, 0.152 - Math.max(0, y - 0.12) * 0.28); for (const j of ['shL', 'shR', 'elL', 'elR'] as const) for (const y of [-0.02, -0.055, -0.09]) p[j].put(ring(0.047, 0.006), t, [0, y, 0], { rot: [Math.PI / 2, 0, 0] }); } },
    bottom: { color: '#d0a070', kind: 'pants', add: (p) => { for (const [x, y, c] of [[0.02, -0.05, '#ef5b4c'], [-0.02, -0.1, '#4cb8e8'], [0.015, -0.13, '#ffd23e']] as const) { p.hipL.put(ball(8), c, [x, y, 0.06], { scale: [0.014, 0.012, 0.007] }); p.hipR.put(ball(8), c, [-x, y + 0.02, 0.06], { scale: [0.012, 0.014, 0.007] }); } } }, shoes: { color: '#4a4f6a', sole: '#ffffff' },
    hat: { color: '#d63f56', add: (m, c) => { m.put(ball(28), c, [0.05, 0.5, -0.05], { scale: [0.33, 0.1, 0.31], rot: [-0.12, 0, -0.22] }); m.put(tube(0.27, 0.29, 0.1, 32), c, [0, 0.44, -0.035], { rot: [-0.12, 0, 0], scale: [1.04, 1, 1] }); m.put(ring(0.284, 0.018), c, [0, 0.4, -0.035], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.04, 1, 1] }); m.put(pill(0.01, 0.03), c, [0.075, 0.61, -0.05], { rot: [0, 0, -0.2] }); } } },
  { id: 'train', words: /기관사|기차/,
    top: { color: '#5a84c4', trim: '#ffd23e', sleeve: 'long', add: (p, _m, t) => { p.spine.put(ring(0.092, 0.03), '#e23d3d', [0, 0.28, 0.004], { rot: [Math.PI / 2, 0, 0] }); p.spine.put(cone(0.035, 0.07, 4), '#e23d3d', [0, 0.232, 0.125], { rot: [Math.PI - 0.2, 0.78, 0], scale: [1, 1, 0.4] }); belt(p, t, 0.012, 0.01); cuff(p, t, -0.095, 0.008); } },
    bottom: { color: '#5a84c4', kind: 'pants', stripe: '#ffffff' }, shoes: { color: '#3a3f55', sole: '#ffd23e' },
    hat: { color: '#5a84c4', add: (m, c) => { m.put(tube(0.31, 0.295, 0.13, 32), c, [0, 0.455, -0.035], { rot: [-0.12, 0, 0], scale: [1.03, 1, 1] }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; m.put(block(0.012, 0.12, 0.008, 0.003), '#ffffff', [Math.sin(a) * 0.315, 0.455 - Math.cos(a) * 0.036, -0.035 + Math.cos(a) * 0.303], { rot: [-0.12, a, 0] }); } peak(m, '#33507c'); m.put(ball(24), c, [0, 0.515, -0.045], { scale: [0.318, 0.035, 0.308], rot: [-0.12, 0, 0] }); } } },
  { id: 'detective', words: /탐정/,
    top: { color: '#b98a58', trim: '#7a5534', sleeve: 'long', puffy: true, tag: 0.02, add: (p, m, t) => { p.spine.put(ring(0.13, 0.038), m, [0, 0.255, 0], { rot: [Math.PI / 2, 0, 0] }); for (const s of [1, -1]) p.spine.box(0.034, 0.08, 0.012, t, [s * 0.036, 0.25, 0.125], 0.005, [-0.35, 0, s * 0.5]); belt(p, t, 0.01, 0.014, 0.168); } },
    bottom: { color: '#6b5a48', kind: 'pants' }, shoes: { color: '#5a3a26', sole: '#2e2019' },
    hat: { color: '#b98a58', add: (m, c) => { dome(m, c, 0.33, 0.306); peak(m, c); peak(m, c, -1); for (const s of [1, -1]) m.put(ball(14), '#a27546', [s * 0.15, 0.54, -0.03], { scale: [0.05, 0.1, 0.09], rot: [0, 0, s * 0.9] }); bow(m, '#7a5534', [0, 0.645, -0.03], 1); } } },

  // ── 이야기 속 ──
  { id: 'prince', words: /왕자|임금/,
    top: { color: '#3f6fd0', trim: '#ffd55c', sleeve: 'long', add: (p, _m, t) => { p.spine.put(ring(0.1, 0.014), t, [0, 0.27, 0.004], { rot: [Math.PI / 2, 0, 0] }); for (const j of ['shL', 'shR'] as const) { p[j].put(ball(16), t, [0, 0.018, 0], { scale: [0.07, 0.024, 0.062] }); p[j].put(ring(0.058, 0.009), t, [0, 0.0, 0], { rot: [Math.PI / 2, 0, 0] }); } button(p, t, [0.236, 0.022], 0.03); button(p, t, [0.236, 0.022], -0.03); belt(p, '#d63f56', 0.0, 0.016); cuff(p, t, -0.095, 0.011); } },
    bottom: { color: '#ffffff', kind: 'pants', stripe: '#ffd55c' }, shoes: { color: '#2f4f9a', sole: '#ffd55c', boot: true },
    hat: { color: '#ffd55c', band: true, add: (m, c) => { m.put(tube(0.19, 0.175, 0.055, 28), c, [0, 0.52, 0], { rot: [0.05, 0, 0] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.put(cone(0.04, 0.09, 10), c, [Math.sin(a) * 0.178, 0.575, Math.cos(a) * 0.178]); m.put(ball(8), i % 2 ? '#e23d5a' : '#4f9be8', [Math.sin(a) * 0.19, 0.522, Math.cos(a) * 0.19], { scale: 0.017 }); } m.put(ball(20), '#d63f56', [0, 0.545, 0], { scale: [0.165, 0.075, 0.165] }); } } },
  { id: 'hero', words: /영웅|슈퍼맨|히어로|망토/,
    top: { color: '#2f62c8', trim: '#e8343f', sleeve: 'long', tag: 0.014, add: (p, _m, t) => { belt(p, '#ffd23e', 0.004, 0.017); p.spine.put(ring(0.1, 0.022), t, [0, 0.272, -0.004], { rot: [Math.PI / 2, 0, 0] }); for (const j of ['elL', 'elR'] as const) p[j].put(pill(0.047, 0.05), t, [0, -0.07, 0]); for (let i = 0; i < 5; i++) p.spine.box(0.075, 0.36, 0.012, t, [(i - 2) * 0.062, 0.095, -0.175 - Math.cos((i - 2) * 0.6) * 0.015], 0.005, [0.16, (i - 2) * -0.12, (i - 2) * 0.05]); } },
    bottom: { color: '#2f62c8', kind: 'pants', add: (p) => p.hips.put(ball(20), '#e8343f', [0, -0.02, 0], { scale: [0.151, 0.082, 0.139] }) }, shoes: { color: '#e8343f', sole: '#ffd23e', boot: true },
    hat: { color: '#e8343f', band: true, add: (m, c) => { for (const s of [1, -1]) m.put(ring(0.074, 0.017), c, [s * 0.09, 0.245, 0.256], { rot: [0, s * 0.3, 0], scale: [1.12, 0.92, 0.8] }); headStrap(m, c, 0.285, 0.015); } } },
  { id: 'wizard', words: /마법/,
    top: { color: '#5a4bb0', trim: '#ffe07a', sleeve: 'long', puffy: true, add: (p, _m, t) => { p.spine.put(ring(0.116, 0.026), '#43389a', [0, 0.27, 0], { rot: [Math.PI / 2, 0, 0] }); cuff(p, t, -0.095, 0.012, 0.055); p.spine.put(STAR(), t, [0, 0.238, 0.142], { scale: 0.022, rot: [-0.2, 0, 0] }); for (const s of [1, -1]) p.spine.put(STAR(), t, [s * 0.152, 0.09, 0.02], { scale: 0.02, rot: [0, s * 1.4, 0.3] }); } },
    bottom: { color: '#5a4bb0', kind: 'skirt', len: 0.25, flare: 0.1, leggings: '#43389a', stripe: '#ffe07a' }, shoes: { color: '#43389a', sole: '#ffe07a' },
    hat: { color: '#5a4bb0', add: (m, c) => { dome(m, c, 0.33, 0.3, Math.PI * 0.4); brim(m, c, 0.45, 0.37, 0.02); m.put(cone(0.22, 0.42, 24), c, [0.03, 0.72, -0.08], { rot: [-0.18, 0, -0.14] }); m.put(ring(0.222, 0.018), '#ffe07a', [0, 0.52, -0.045], { rot: [Math.PI / 2 - 0.16, 0, 0] }); m.put(STAR(), '#ffe07a', [0.02, 0.67, 0.092], { scale: 0.045, rot: [-0.45, 0, 0.2] }); m.put(MOON(), '#ffe07a', [-0.12, 0.6, 0.065], { scale: 0.028, rot: [-0.45, -0.7, 0] }); } } },
  { id: 'fairy', words: /요정/,
    top: { color: '#a8e6c0', trim: '#ffd9f0', sleeve: 'short', add: (p, m, t) => { for (const j of ['shL', 'shR'] as const) for (let i = 0; i < 4; i++) p[j].put(ball(10), i % 2 ? t : m, [Math.sin(i * 1.57) * 0.045, -0.05, Math.cos(i * 1.57) * 0.045], { scale: [0.032, 0.045, 0.018], rot: [0, i * 1.57, 0] }); flower(p.spine, '#ff9cc8', [0, 0.236, 0.132], 0.032); belt(p, '#6cc490', 0.028, 0.012); } },
    bottom: { color: '#a8e6c0', kind: 'skirt', len: 0.15, flare: 0.15, leggings: '#fff4fb', rows: ['#7fd4a2', '#8fdcae', '#a8e6c0', '#c2eed2', '#ffe6f6', '#ffd0ea', '#ffbfe2'] }, shoes: { color: '#7fd4a2', sole: '#ffd9f0', add: (p) => { for (const j of ['ftL', 'ftR'] as const) p[j].put(ball(10), '#ff9cc8', [0, 0.01, 0.12], { scale: 0.02 }); } },
    hat: { color: '#ff9cc8', band: true, add: (m, c) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; flower(m, [c, '#ffffff', '#ffe07a'][i % 3], [Math.sin(a) * 0.245, 0.455 - Math.cos(a) * 0.03, -0.02 + Math.cos(a) * 0.24], 0.05, [-0.5, a, 0], i % 3 === 2 ? '#ff9cc8' : '#ffd23e'); } m.put(ring(0.238, 0.014), '#6cc490', [0, 0.445, -0.02], { rot: [Math.PI / 2 - 0.12, 0, 0] }); } } },
  { id: 'mermaid', words: /인어/,
    top: { color: '#b79bf0', trim: '#ffe6b0', sleeve: 'short', add: (p, m, t) => { puff(p, m, 0.07); for (const s of [1, -1]) p.spine.put(ball(14), t, [s * 0.034, 0.236, 0.112], { scale: [0.034, 0.03, 0.022] }); belt(p, '#6fe0d2', 0.028, 0.014); } },
    bottom: { color: '#3fbfb8', kind: 'skirt', len: 0.25, flare: 0.06, leggings: '#3fbfb8', rows: ['#6fe0d2', '#3fbfb8', '#58d0c4', '#38b0b4', '#58d0c4', '#7a9cf0', '#b79bf0'] }, shoes: { color: '#7a9cf0', sole: '#6fe0d2', add: (p) => { for (const [j, s] of [['ftL', 1], ['ftR', -1]] as const) p[j].put(ball(12), '#b79bf0', [s * 0.04, -0.02, 0.1], { scale: [0.07, 0.012, 0.05], rot: [0, s * 0.5, 0] }); } },
    hat: { color: '#ff9f8a', band: true, add: (m, c) => { m.put(ring(0.29, 0.012, Math.PI), '#ffe6b0', [0, 0.27, 0.03], { rot: [-0.25, 0, 0] }); m.put(STAR(), c, [0.13, 0.505, 0.15], { scale: 0.062, rot: [-0.7, 0.3, -0.2] }); for (let i = 0; i < 5; i++) m.put(ball(10), i % 2 ? '#ffffff' : '#ffe6b0', [-0.03 - i * 0.05, 0.545 - i * 0.017, 0.12], { scale: 0.02 }); } } },
  { id: 'pirate', words: /해적/,
    top: { color: '#ffffff', trim: '#d63f3f', sleeve: 'long', tag: 0.02, add: (p, _m, t) => { for (const y of [0.0, 0.035, 0.24]) belt(p, t, y, 0.01, 0.15 - Math.max(0, y - 0.12) * 0.3); for (const j of ['shL', 'shR', 'elL', 'elR'] as const) for (const y of [-0.03, -0.075]) p[j].put(ring(0.047, 0.009), t, [0, y, 0], { rot: [Math.PI / 2, 0, 0] }); for (const s of [1, -1]) p.spine.box(0.05, 0.25, 0.016, '#7a4a2e', [s * 0.118, 0.12, 0.085], 0.006, [-0.12, s * 0.85, 0]); } },
    bottom: { color: '#3c4a72', kind: 'pants', add: (p) => { p.hips.put(ring(0.146, 0.018), '#7a4a2e', [0, 0.03, 0], { rot: [Math.PI / 2, 0, 0], scale: [1, 0.93, 1] }); p.hips.box(0.045, 0.036, 0.012, '#ffd23e', [0, 0.03, 0.15], 0.006); } }, shoes: { color: '#5a3622', sole: '#2e1c12', boot: true },
    hat: { color: '#2f3448', add: (m, c) => { dome(m, c, 0.34, 0.302); m.put(ball(28), c, [0, 0.45, 0.2], { scale: [0.36, 0.13, 0.045], rot: [-0.25, 0, 0] }); m.put(ball(28), c, [0, 0.45, -0.27], { scale: [0.34, 0.13, 0.045], rot: [0.2, 0, 0] }); m.put(STAR(), '#ffd23e', [0, 0.47, 0.262], { scale: 0.05, rot: [-0.25, 0, 0] }); m.put(ring(0.31, 0.011, Math.PI), '#ffd23e', [0, 0.43, 0.19], { rot: [-0.25, 0, 0], scale: [1.1, 0.42, 1] }); } } },
  { id: 'knight', words: /기사(?!단)|갑옷/,
    top: { color: '#c4ccd8', trim: '#e23d3d', sleeve: 'long', puffy: true, tag: 0.014, add: (p, _m, t) => { for (const j of ['shL', 'shR'] as const) { p[j].put(ball(18), '#dde3ec', [0, 0.004, 0], { scale: [0.085, 0.062, 0.08] }); p[j].put(ring(0.076, 0.008), '#98a2b4', [0, -0.018, 0], { rot: [Math.PI / 2, 0, 0] }); } belt(p, '#7a5534', 0.0, 0.016, 0.166); p.spine.put(ring(0.104, 0.022), '#98a2b4', [0, 0.278, 0.002], { rot: [Math.PI / 2, 0, 0] }); cuff(p, '#98a2b4', -0.09, 0.012, 0.052); p.spine.put(HEART(), t, [0, 0.245, 0.145], { scale: 0.019, rot: [-0.25, 0, 0] }); } },
    bottom: { color: '#a9b3c4', kind: 'pants', add: (p) => { for (const j of ['knL', 'knR'] as const) p[j].put(ball(14), '#dde3ec', [0, 0.0, 0.03], { scale: [0.055, 0.05, 0.045] }); } }, shoes: { color: '#98a2b4', sole: '#6c7688', boot: true },
    hat: { color: '#c4ccd8', add: (m, c) => { m.put(cap(Math.PI * 0.56), c, [0, 0.285, -0.045], { scale: [0.33, 0.318, 0.325], rot: [-0.36, 0, 0] }); m.put(ring(0.325, 0.018, Math.PI), '#98a2b4', [0, 0.29, -0.04], { rot: [0, Math.PI / 2, 0] }); for (let i = 0; i < 5; i++) m.put(ball(14), '#e23d3d', [0, 0.625 - i * i * 0.012, 0.02 - i * 0.075], { scale: [0.034, 0.075 - i * 0.006, 0.055] }); } } },
  { id: 'santa', words: /산타/,
    top: { color: '#e23440', trim: '#ffffff', sleeve: 'long', puffy: true, tag: 0.03, add: (p, _m, t) => { p.spine.put(ring(0.108, 0.034), t, [0, 0.284, 0.004], { rot: [Math.PI / 2, 0, 0] }); belt(p, t, -0.03, 0.026, 0.156); belt(p, '#2b2a30', 0.024, 0.015, 0.166); p.spine.box(0.044, 0.036, 0.014, '#ffd23e', [0, 0.024, 0.172], 0.006); cuff(p, t, -0.1, 0.018, 0.052); } },
    bottom: { color: '#e23440', kind: 'pants' }, shoes: { color: '#2b2a30', sole: '#ffffff', boot: true },
    hat: { color: '#e23440', add: (m, c) => { dome(m, c, 0.3, 0.304, Math.PI * 0.48); m.put(cone(0.19, 0.32, 20), c, [0.08, 0.61, -0.07], { rot: [-0.3, 0, -0.62] }); m.put(ball(14), '#ffffff', [0.215, 0.7, -0.115], { scale: 0.055 }); m.put(ring(0.295, 0.034), '#ffffff', [0, 0.35, -0.03], { rot: [Math.PI / 2 - 0.08, 0, 0], scale: [1.04, 1, 1] }); } } },
  { id: 'snow', words: /겨울왕국|눈꽃/,
    top: { color: '#a9dcf7', trim: '#ffffff', sleeve: 'long', add: (p, _m, t) => { p.spine.put(ring(0.112, 0.026), t, [0, 0.265, 0], { rot: [Math.PI / 2, 0, 0] }); p.spine.put(ball(12), '#5fb8ee', [0, 0.238, 0.14], { scale: [0.022, 0.022, 0.012] }); belt(p, '#5fb8ee', 0.028, 0.011); cuff(p, t, -0.098, 0.015); } },
    bottom: { color: '#a9dcf7', kind: 'skirt', len: 0.25, flare: 0.15, leggings: '#ffffff', rows: ['#7cc6f0', '#8fd0f4', '#a9dcf7', '#bfe6fa', '#d6f0fd', '#ecf9ff', '#ffffff'] }, shoes: { color: '#d6f0fd', sole: '#7cc6f0' },
    hat: { color: '#d6f4ff', band: true, add: (m, c) => { m.put(ring(0.285, 0.011, Math.PI), c, [0, 0.285, 0.06], { rot: [-0.35, 0, 0] }); for (let i = -3; i <= 3; i++) m.put(cone(0.022, 0.15 - Math.abs(i) * 0.024, 6), i % 2 ? '#8fd4f8' : c, [i * 0.056, 0.605 - Math.abs(i) * 0.03, 0.165], { rot: [-0.25, 0, i * -0.13] }); m.put(ball(12), '#5fb8ee', [0, 0.55, 0.178], { scale: [0.024, 0.028, 0.014] }); } } },

  // ── 동물과 먹을 것 ──
  { id: 'bunny', words: /토끼/,
    top: { color: '#ffffff', trim: '#ffc0d2', sleeve: 'long', puffy: true, add: (p, _m, t) => { p.hips.put(ball(14), '#ffffff', [0, 0.02, -0.17], { scale: 0.06 }); bow(p.spine, t, [0, 0.25, 0.15], 1.15); cuff(p, t, -0.095, 0.012); } },
    bottom: { color: '#ffffff', kind: 'pants' }, shoes: { color: '#ffc0d2', sole: '#ffffff' },
    hat: { color: '#ffffff', add: (m, c) => { hood(m, c); for (const s of [1, -1]) { m.put(ball(18), c, [s * 0.11, 0.73, -0.03], { scale: [0.06, 0.19, 0.04], rot: [0, 0, s * -0.16] }); m.put(ball(16), '#ffc0d2', [s * 0.112, 0.73, -0.005], { scale: [0.034, 0.14, 0.026], rot: [0, 0, s * -0.16] }); } } } },
  { id: 'kitty', words: /고양이|야옹이/,
    top: { color: '#8d93a8', trim: '#ffffff', sleeve: 'long', puffy: true, add: (p, m, t) => { p.spine.put(ball(20), t, [0, 0.12, 0.062], { scale: [0.1, 0.125, 0.1] }); for (let i = 0; i < 6; i++) p.hips.put(ball(12), i > 4 ? t : m, [0.09 + Math.sin(i * 0.5) * 0.09, 0.0 + i * 0.045, -0.15 - Math.sin(i * 0.6) * 0.06], { scale: 0.032 }); p.spine.put(ring(0.104, 0.014), '#ef5b5b', [0, 0.272, 0.004], { rot: [Math.PI / 2, 0, 0] }); p.spine.put(ball(12), '#ffd23e', [0, 0.248, 0.126], { scale: 0.022 }); } },
    bottom: { color: '#8d93a8', kind: 'pants' }, shoes: { color: '#ffffff', sole: '#ffb9c8' },
    hat: { color: '#8d93a8', add: (m, c) => { hood(m, c); for (const s of [1, -1]) { m.put(cone(0.09, 0.17, 14), c, [s * 0.19, 0.58, -0.03], { rot: [0, 0, s * -0.38], scale: [1, 1, 0.55] }); m.put(cone(0.052, 0.11, 14), '#ffb9c8', [s * 0.188, 0.57, 0.012], { rot: [0, 0, s * -0.38], scale: [1, 1, 0.45] }); } for (const x of [-0.06, 0, 0.06]) m.put(pill(0.011, 0.05), '#6b7088', [x, 0.545, 0.16], { rot: [-0.9, 0, 0] }); } } },
  { id: 'tiger', words: /호랑이/,
    top: { color: '#f5a03c', trim: '#ffffff', sleeve: 'long', puffy: true, add: (p, _m, t) => { p.spine.put(ball(20), t, [0, 0.12, 0.062], { scale: [0.1, 0.125, 0.1] }); for (const s of [1, -1]) for (const y of [0.05, 0.11, 0.17]) p.spine.put(pill(0.008, 0.05), '#4a3226', [s * 0.148, y, 0], { rot: [Math.PI / 2, 0, 0] }); for (const j of ['elL', 'elR', 'shL', 'shR'] as const) for (const y of [-0.035, -0.075]) p[j].put(ring(0.049, 0.006), '#4a3226', [0, y, 0], { rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) p.hips.put(ball(12), i % 2 ? '#4a3226' : '#f5a03c', [0.09 + Math.sin(i * 0.5) * 0.09, i * 0.045, -0.15 - Math.sin(i * 0.6) * 0.06], { scale: 0.03 }); } },
    bottom: { color: '#f5a03c', kind: 'pants', stripe: '#4a3226' }, shoes: { color: '#ffffff', sole: '#4a3226' },
    hat: { color: '#f5a03c', add: (m, c) => { hood(m, c); for (const s of [1, -1]) { m.put(ball(16), c, [s * 0.2, 0.52, -0.03], { scale: [0.08, 0.08, 0.045] }); m.put(ball(14), '#ffffff', [s * 0.2, 0.52, 0.0], { scale: [0.046, 0.046, 0.03] }); } for (const [y, w] of [[0.5, 0.05], [0.545, 0.075], [0.58, 0.05]]) m.put(pill(0.012, w), '#4a3226', [0, y, 0.21 - (y - 0.5) * 1.1], { rot: [0, 0, Math.PI / 2] }); } } },
  { id: 'panda', words: /판다/,
    top: { color: '#ffffff', trim: '#33343f', sleeve: 'long', puffy: true, add: (p, _m, t) => { for (const j of ['shL', 'shR', 'elL', 'elR'] as const) p[j].put(pill(0.0535, 0.085), t, [0, -0.055, 0]); p.spine.put(ring(0.125, 0.034), t, [0, 0.232, 0], { rot: [Math.PI / 2, 0, 0] }); p.hips.put(ball(12), t, [0, 0.02, -0.17], { scale: 0.045 }); } },
    bottom: { color: '#33343f', kind: 'pants' }, shoes: { color: '#33343f', sole: '#ffffff' },
    hat: { color: '#ffffff', add: (m, c) => { hood(m, c); for (const s of [1, -1]) m.put(ball(16), '#33343f', [s * 0.2, 0.525, -0.03], { scale: [0.085, 0.085, 0.05] }); m.put(ball(12), '#6cc07a', [0.03, 0.6, 0.05], { scale: [0.07, 0.014, 0.03], rot: [0, 0.3, 0.3] }); } } },
  { id: 'frog', words: /개구리/,
    top: { color: '#7ccf5c', trim: '#f4ffd8', sleeve: 'long', puffy: true, add: (p, _m, t) => { p.spine.put(ball(20), t, [0, 0.12, 0.062], { scale: [0.105, 0.125, 0.1] }); cuff(p, '#5cb040', -0.095, 0.012); } },
    bottom: { color: '#7ccf5c', kind: 'pants' }, shoes: { color: '#5cb040', sole: '#ffd23e', boot: true },
    hat: { color: '#7ccf5c', add: (m, c) => { hood(m, c); for (const s of [1, -1]) { m.put(ball(18), c, [s * 0.14, 0.57, 0.06], { scale: 0.085 }); m.put(ball(16), '#ffffff', [s * 0.145, 0.585, 0.105], { scale: 0.056 }); m.put(ball(12), '#2e2a2a', [s * 0.145, 0.59, 0.148], { scale: [0.028, 0.034, 0.02] }); m.put(ball(10), '#ff9d9d', [s * 0.2, 0.46, 0.215], { scale: [0.03, 0.018, 0.012] }); } } } },
  { id: 'chick', words: /병아리/,
    top: { color: '#ffe05a', trim: '#ff9f3a', sleeve: 'long', puffy: true, add: (p, m) => { for (const s of [1, -1]) p.spine.put(ball(16), m, [s * 0.165, 0.14, -0.03], { scale: [0.03, 0.09, 0.07], rot: [0.3, 0, s * 0.35] }); p.hips.put(cone(0.05, 0.09, 12), m, [0, 0.03, -0.17], { rot: [-1.9, 0, 0] }); } },
    bottom: { color: '#ffe05a', kind: 'shorts', add: (p) => { for (const j of ['knL', 'knR'] as const) p[j].put(pill(0.051, 0.095), '#ff9f3a', [0, -0.075, 0]); } }, shoes: { color: '#ff9f3a', sole: '#e8842c' },
    hat: { color: '#ffe05a', add: (m, c) => { hood(m, c); m.put(cone(0.055, 0.12, 14), '#ff9f3a', [0, 0.42, 0.33], { rot: [Math.PI / 2 + 0.1, 0, 0], scale: [1.3, 1, 0.75] }); for (const s of [1, -1]) m.put(ball(12), '#33241f', [s * 0.1, 0.475, 0.235], { scale: [0.022, 0.026, 0.014] }); for (const x of [-0.05, 0, 0.05]) m.put(ball(10), c, [x, 0.625 - Math.abs(x) * 0.5, -0.02], { scale: [0.024, 0.06, 0.024], rot: [0, 0, -x * 9] }); } } },
  { id: 'dino', words: /공룡/,
    top: { color: '#5fc29a', trim: '#ffd76a', sleeve: 'long', puffy: true, add: (p, m, t) => { p.spine.put(ball(20), '#e6f7d8', [0, 0.12, 0.062], { scale: [0.105, 0.125, 0.1] }); for (const y of [0.25, 0.05]) p.spine.put(cone(0.036, 0.075, 4), t, [0, y, -0.165], { rot: [-Math.PI / 2, 0, 0], scale: [0.5, 1, 1] }); for (let i = 0; i < 5; i++) p.hips.put(ball(14), m, [0, -0.01 - i * 0.012, -0.13 - i * 0.055], { scale: 0.068 - i * 0.011 }); for (let i = 0; i < 3; i++) p.hips.put(cone(0.024, 0.05, 4), t, [0, 0.06 - i * 0.02, -0.17 - i * 0.055], { rot: [-0.3, 0, 0], scale: [0.5, 1, 1] }); } },
    bottom: { color: '#5fc29a', kind: 'pants' }, shoes: { color: '#48a880', sole: '#ffd76a' },
    hat: { color: '#5fc29a', add: (m, c) => { hood(m, c); m.put(ball(20), c, [0, 0.44, 0.24], { scale: [0.17, 0.075, 0.13], rot: [0.2, 0, 0] }); for (const s of [1, -1]) { m.put(ball(8), '#3a8a68', [s * 0.05, 0.49, 0.335], { scale: 0.011 }); m.put(ball(14), '#ffffff', [s * 0.13, 0.55, 0.13], { scale: 0.046 }); m.put(ball(10), '#2e2a2a', [s * 0.138, 0.555, 0.166], { scale: [0.02, 0.026, 0.014] }); m.put(cone(0.014, 0.035, 8), '#ffffff', [s * 0.075, 0.375, 0.33], { rot: [Math.PI, 0, 0] }); } for (let i = 0; i < 4; i++) m.put(cone(0.05, 0.1, 4), '#ffd76a', [0, 0.63 - i * i * 0.026, -0.04 - i * 0.095], { rot: [-0.15 - i * 0.42, 0, 0], scale: [0.5, 1, 1] }); } } },
  { id: 'bee', words: /꿀벌|벌/,
    top: { color: '#ffd23e', trim: '#3a3038', sleeve: 'short', puffy: true, add: (p, _m, t) => { for (const y of [-0.015, 0.03, 0.225]) belt(p, t, y, 0.017, 0.158 - Math.max(0, y - 0.1) * 0.35); for (const s of [1, -1]) for (const [r, y] of [[0.13, 0.24], [0.09, 0.12]]) p.spine.put(ball(18), '#eaf7ff', [s * (0.09 + r * 0.6), y, -0.175], { scale: [r, r * 0.6, 0.012], rot: [0, s * 0.35, s * (y > 0.2 ? 0.5 : -0.2)] }); } },
    bottom: { color: '#ffd23e', kind: 'skirt', len: 0.13, flare: 0.09, leggings: '#3a3038', rows: ['#ffd23e', '#ffd23e', '#3a3038', '#ffd23e', '#ffd23e', '#3a3038', '#3a3038'] }, shoes: { color: '#3a3038', sole: '#ffd23e' },
    hat: { color: '#ffd23e', band: true, add: (m, c) => { m.put(ring(0.292, 0.014, Math.PI), '#3a3038', [0, 0.27, 0], { rot: [-0.05, 0, 0] }); for (const s of [1, -1]) { m.put(pill(0.009, 0.13), '#3a3038', [s * 0.1, 0.62, 0], { rot: [0, 0, s * -0.35] }); m.put(ball(14), c, [s * 0.13, 0.7, 0], { scale: 0.042 }); } } } },
  { id: 'ladybug', words: /무당벌레/,
    top: { color: '#e8404a', trim: '#33303a', sleeve: 'short', puffy: true, add: (p, m, t) => { for (const s of [1, -1]) { p.spine.put(ball(20), m, [s * 0.075, 0.12, -0.135], { scale: [0.1, 0.16, 0.06], rot: [0, 0, s * 0.1] }); for (const [x, y] of [[0.115, 0.21], [0.15, 0.1], [0.07, 0.015]]) p.spine.put(ball(12), t, [s * x, y, -0.175 + Math.abs(x - 0.075) * 0.3], { scale: [0.026, 0.026, 0.012] }); } p.spine.put(ring(0.104, 0.024), t, [0, 0.272, 0], { rot: [Math.PI / 2, 0, 0] }); } },
    bottom: { color: '#33303a', kind: 'shorts' }, shoes: { color: '#e8404a', sole: '#33303a' },
    hat: { color: '#e8404a', add: (m, c) => { dome(m, c, 0.32, 0.306); for (const [x, y, z] of [[0, 0.61, 0.03], [0.17, 0.53, 0.12], [-0.17, 0.53, 0.12], [0.2, 0.52, -0.14], [-0.2, 0.52, -0.14]]) m.put(ball(12), '#33303a', [x, y, z], { scale: [0.042, 0.03, 0.042] }); for (const s of [1, -1]) { m.put(pill(0.009, 0.09), '#33303a', [s * 0.09, 0.66, 0.08], { rot: [0.2, 0, s * -0.35] }); m.put(ball(10), '#33303a', [s * 0.112, 0.72, 0.092], { scale: 0.026 }); } } } },
  { id: 'berry', words: /딸기/,
    top: { color: '#f0485c', trim: '#ffe9a8', sleeve: 'short', puffy: true, add: (p, m, t) => { puff(p, m, 0.082); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.spine.put(ball(12), '#5fb85a', [Math.sin(a) * 0.095, 0.272, Math.cos(a) * 0.088], { scale: [0.04, 0.012, 0.055], rot: [0.5, a, 0] }); } for (const s of [1, -1]) for (const [y, z] of [[0.2, 0.03], [0.14, -0.02], [0.08, 0.04], [0.02, -0.01]]) p.spine.put(ball(8), t, [s * (0.158 - Math.max(0, y - 0.1) * 0.25), y, z], { scale: [0.006, 0.013, 0.009] }); } },
    bottom: { color: '#f0485c', kind: 'skirt', len: 0.15, flare: 0.12, leggings: '#ffffff', rows: ['#f0485c', '#f0485c', '#f0485c', '#f25f70', '#f0485c', '#f25f70', '#7fd06a'] }, shoes: { color: '#5fb85a', sole: '#ffffff' },
    hat: { color: '#f0485c', add: (m, c) => { dome(m, c, 0.31, 0.308, Math.PI * 0.47); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; m.put(ball(14), '#5fb85a', [Math.sin(a) * 0.09, 0.61, -0.03 + Math.cos(a) * 0.09], { scale: [0.045, 0.014, 0.1], rot: [0.32, a, 0] }); } m.put(pill(0.017, 0.05), '#4c9a48', [0, 0.65, -0.03], { rot: [0, 0, -0.2] }); for (let i = 0; i < 16; i++) { const a = i * 2.4, e = 0.25 + (i / 16) * 0.75; m.put(ball(8), '#ffe9a8', [Math.sin(a) * Math.cos(e) * 0.322, 0.315 + Math.sin(e) * 0.31, -0.03 + Math.cos(a) * Math.cos(e) * 0.31], { scale: [0.011, 0.018, 0.011] }); } } } },
  { id: 'melon', words: /수박/,
    top: { color: '#ff6b74', trim: '#4cae5a', sleeve: 'short', add: (p, _m, t) => { belt(p, t, -0.012, 0.022); belt(p, '#eaffd8', 0.026, 0.011); armband(p, t, -0.07, 0.012, 0.062); p.spine.put(ring(0.1, 0.014), t, [0, 0.27, 0.004], { rot: [Math.PI / 2, 0, 0] }); for (const s of [1, -1]) for (const [y, z] of [[0.18, 0.04], [0.12, -0.01], [0.07, 0.045]]) p.spine.put(ball(8), '#3a2a2a', [s * 0.139, y, z], { scale: [0.006, 0.015, 0.009] }); } },
    bottom: { color: '#4cae5a', kind: 'shorts', stripe: '#2f7a40' }, shoes: { color: '#ff6b74', sole: '#4cae5a' },
    hat: { color: '#4cae5a', add: (m, c) => { dome(m, c, 0.31, 0.308, Math.PI * 0.47); for (let i = 0; i < 4; i++) m.put(ring(0.302, 0.016, Math.PI), '#2f7a40', [0, 0.315, -0.03], { rot: [0, (i / 4) * Math.PI + 0.39, 0], scale: [1.035, 1.01, 1] }); m.put(pill(0.013, 0.045), '#7a5a3a', [0, 0.645, -0.03], { rot: [0, 0, 0.4] }); } } },
];

/** 옷과 따로 고르는 모자와 머리띠 */
export const HATS: Record<string, Hat> = {
  backcap: { color: '#ff8a4c', add: (m, c) => { dome(m, c, 0.32, 0.305); peak(m, c, -1); m.put(ring(0.302, 0.012), '#ffffff', [0, 0.335, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.04, 1, 1] }); } },
  bucket: { color: '#f7c9d9', add: (m, c) => { m.put(tube(0.25, 0.3, 0.17, 32), c, [0, 0.46, -0.035], { rot: [-0.1, 0, 0], scale: [1.03, 1, 1] }); m.put(ball(24), c, [0, 0.54, -0.043], { scale: [0.255, 0.03, 0.25], rot: [-0.1, 0, 0] }); m.put(tube(0.305, 0.4, 0.08, 32), c, [0, 0.365, -0.045], { rot: [-0.12, 0, 0] }); flower(m, '#ffffff', [0.12, 0.45, 0.258], 0.045, [-0.1, 0.4, 0]); } },
  beanie: { color: '#ffb84c', add: (m, c) => { dome(m, c, 0.3, 0.308, Math.PI * 0.46); m.put(ring(0.302, 0.03), '#ffffff', [0, 0.325, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.04, 1, 1.3] }); for (const s of [1, -1]) m.put(ball(16), '#ffffff', [s * 0.16, 0.59, -0.03], { scale: 0.07 }); } },
  rainbow: { color: '#ffffff', add: (m, c) => { dome(m, c, 0.3, 0.3, Math.PI * 0.46); ['#ef5b5b', '#ffa23a', '#ffe14a', '#5fc27a', '#4f9be8', '#9b6fd6'].forEach((k, i) => { const e = 0.08 + i * 0.22; m.put(ring(0.303 * Math.cos(e), 0.031), k, [0, 0.31 + Math.sin(e) * 0.292, -0.03], { rot: [Math.PI / 2, 0, 0], scale: [1.03, 1, 1] }); }); m.put(ball(14), c, [0, 0.645, -0.03], { scale: 0.06 }); } },
  chickhat: { color: '#ffe05a', add: (m, c) => { m.put(ball(24), c, [0, 0.6, -0.02], { scale: [0.15, 0.13, 0.15] }); for (const s of [1, -1]) { m.put(ball(10), '#33241f', [s * 0.055, 0.635, 0.115], { scale: 0.016 }); m.put(ball(14), '#ffd23e', [s * 0.15, 0.585, -0.03], { scale: [0.03, 0.06, 0.08], rot: [0.3, 0, s * -0.3] }); } m.put(cone(0.03, 0.06, 10), '#ff9f3a', [0, 0.605, 0.145], { rot: [Math.PI / 2, 0, 0] }); }, band: true },
  mushroom: { color: '#ef4b4b', add: (m, c) => { m.put(cap(Math.PI * 0.5), c, [0, 0.38, -0.03], { scale: [0.42, 0.3, 0.41], rot: [-0.08, 0, 0] }); m.put(tube(0.41, 0.3, 0.03, 32), '#fff3dc', [0, 0.372, -0.03], { rot: [-0.08, 0, 0] }); for (const [a, e, r] of [[0, 0.5, 0.06], [0.9, 0.35, 0.05], [-0.9, 0.35, 0.05], [2.2, 0.5, 0.06], [-2.2, 0.45, 0.05], [3.1, 0.3, 0.05], [0.4, 1.15, 0.055], [-2.6, 1.1, 0.05]]) m.put(ball(14), '#ffffff', [Math.sin(a) * Math.cos(e) * 0.41, 0.385 + Math.sin(e) * 0.297, -0.03 + Math.cos(a) * Math.cos(e) * 0.4], { scale: [r, r * 0.8, r] }); } },
  shark: { color: '#6f9fd0', add: (m, c) => { hood(m, c); m.put(cone(0.075, 0.17, 12), c, [0, 0.64, -0.06], { rot: [-0.35, 0, 0], scale: [0.4, 1, 1] }); for (let i = -3; i <= 3; i++) m.put(cone(0.026, 0.06, 8), '#ffffff', [Math.sin(i * 0.3) * 0.3, 0.385, Math.cos(i * 0.3) * 0.287 - 0.03], { rot: [Math.PI, 0, 0] }); for (const s of [1, -1]) { m.put(ball(12), '#ffffff', [s * 0.19, 0.5, 0.165], { scale: 0.036 }); m.put(ball(10), '#2a2f3d', [s * 0.198, 0.502, 0.194], { scale: 0.017 }); } } },
  egg: { color: '#ffffff', add: (m, c) => { dome(m, c, 0.31, 0.308, Math.PI * 0.46); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; m.put(ball(14), c, [Math.sin(a) * 0.307, 0.315 - (i % 2) * 0.025, -0.03 + Math.cos(a) * 0.294], { scale: [0.075, 0.06, 0.022], rot: [0, a, 0] }); } } },
  cake: { color: '#ffd9e6', band: true, add: (m, c) => { m.put(tube(0.15, 0.15, 0.1, 28), c, [0, 0.58, -0.01]); m.put(tube(0.154, 0.154, 0.03, 28), '#ffffff', [0, 0.63, -0.01]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.put(ball(10), '#ffffff', [Math.sin(a) * 0.15, 0.605, -0.01 + Math.cos(a) * 0.15], { scale: [0.03, 0.036, 0.02] }); } for (const [x, k] of [[-0.06, '#7fd0f0'], [0, '#ff7fae'], [0.06, '#8fd16f']] as const) { m.put(tube(0.01, 0.01, 0.09, 10), k, [x, 0.69, -0.01]); m.put(ball(10), '#ffb43a', [x, 0.75, -0.01], { scale: [0.013, 0.022, 0.013] }); } } },
  bunnyears: { color: '#ffffff', band: true, add: (m, c) => { m.put(ring(0.292, 0.014, Math.PI), c, [0, 0.27, 0]); for (const s of [1, -1]) { m.put(ball(18), c, [s * 0.1, 0.7, 0], { scale: [0.05, 0.16, 0.032], rot: [0, 0, s * -0.18] }); m.put(ball(14), '#ffb0c6', [s * 0.101, 0.7, 0.02], { scale: [0.027, 0.115, 0.02], rot: [0, 0, s * -0.18] }); } } },
  catears: { color: '#3a3440', band: true, add: (m, c) => { m.put(ring(0.292, 0.014, Math.PI), c, [0, 0.27, 0]); for (const s of [1, -1]) { m.put(cone(0.075, 0.14, 14), c, [s * 0.165, 0.565, 0], { rot: [0, 0, s * -0.42], scale: [1, 1, 0.45] }); m.put(cone(0.044, 0.09, 14), '#ffb0c6', [s * 0.163, 0.555, 0.022], { rot: [0, 0, s * -0.42], scale: [1, 1, 0.35] }); } } },
  mouse: { color: '#3a3440', band: true, add: (m, c) => { m.put(ring(0.292, 0.014, Math.PI), c, [0, 0.27, 0]); for (const s of [1, -1]) m.put(ball(20), c, [s * 0.2, 0.585, 0], { scale: [0.105, 0.105, 0.03] }); bow(m, '#ef4b5e', [0, 0.59, 0.03], 1.9, [0, 0, 0], '#ffffff'); } },
  antlers: { color: '#a8764a', band: true, add: (m, c) => { m.put(ring(0.292, 0.013, Math.PI), '#d63f3f', [0, 0.27, 0]); for (const s of [1, -1]) { m.put(pill(0.017, 0.19), c, [s * 0.15, 0.645, 0], { rot: [0, 0, s * -0.4] }); m.put(pill(0.014, 0.08), c, [s * 0.215, 0.65, 0], { rot: [0, 0, s * -1.1] }); m.put(pill(0.013, 0.065), c, [s * 0.145, 0.715, 0], { rot: [0, 0, s * 0.35] }); } m.put(ball(12), '#6cc07a', [0.04, 0.58, 0.02], { scale: [0.04, 0.02, 0.02], rot: [0, 0, 0.3] }); m.put(ball(10), '#ef4b4b', [0, 0.575, 0.03], { scale: 0.022 }); } },
  unicorn: { color: '#ffe07a', band: true, add: (m, c) => { m.put(ring(0.292, 0.014, Math.PI), '#ffffff', [0, 0.27, 0.03], { rot: [-0.2, 0, 0] }); m.put(cone(0.045, 0.23, 14), c, [0, 0.65, 0.13], { rot: [0.25, 0, 0] }); for (let i = 0; i < 3; i++) m.put(ring(0.037 - i * 0.01, 0.006), '#ffffff', [0, 0.59 + i * 0.055, 0.115 + i * 0.014], { rot: [Math.PI / 2 + 0.25, 0, 0] }); for (const s of [1, -1]) { m.put(ball(14), '#ffffff', [s * 0.15, 0.575, 0.06], { scale: [0.034, 0.06, 0.02], rot: [0, 0, s * -0.4] }); flower(m, s > 0 ? '#ff9cc8' : '#b79bf0', [s * 0.075, 0.555, 0.13], 0.042, [-0.5, 0, 0]); } } },
  stars: { color: '#ffd84c', band: true, add: (m, c) => { m.put(ring(0.292, 0.012, Math.PI), '#9b6fd6', [0, 0.27, 0]); for (const s of [1, -1]) { m.put(pill(0.007, 0.13), '#d8d8e8', [s * 0.11, 0.62, 0], { rot: [0, 0, s * -0.4] }); m.put(STAR(), c, [s * 0.15, 0.72, 0], { scale: 0.05, rot: [0, 0, s * -0.2] }); } } },
  hearts: { color: '#ff5f8f', band: true, add: (m, c) => { m.put(ring(0.292, 0.012, Math.PI), c, [0, 0.27, 0]); for (const s of [1, -1]) { m.put(pill(0.007, 0.13), '#ffd0de', [s * 0.11, 0.62, 0], { rot: [0, 0, s * -0.4] }); m.put(HEART(), c, [s * 0.15, 0.72, 0], { scale: 0.05, rot: [0, 0, s * -0.2] }); } } },
  halo: { color: '#ffe27a', band: true, add: (m, c) => m.put(ring(0.15, 0.021), c, [0, 0.69, -0.02], { rot: [Math.PI / 2 - 0.15, 0, 0] }) },
  bigbow: { color: '#ef4b5e', band: true, add: (m, c) => { m.put(ring(0.292, 0.015, Math.PI), c, [0, 0.27, 0.01], { rot: [-0.05, 0, 0] }); bow(m, c, [0, 0.605, 0.02], 3.6, [-0.1, 0, 0]); } },
  roses: { color: '#ff6f91', band: true, add: (m, c) => { for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, at: [number, number, number] = [Math.sin(a) * 0.25, 0.45 - Math.cos(a) * 0.03, -0.02 + Math.cos(a) * 0.245]; if (i % 2) m.put(ball(10), '#6cc07a', at, { scale: [0.05, 0.02, 0.026], rot: [0, a, 0.3] }); else { m.put(ball(14), c, at, { scale: 0.046 }); m.put(ring(0.022, 0.009), '#ffc2d2', [at[0] * 1.13, at[1] + 0.012, -0.02 + (at[2] + 0.02) * 1.13], { rot: [-0.3, a, 0] }); } } } },
  tiara: { color: '#e6ecf5', band: true, add: (m, c) => { m.put(ring(0.302, 0.011, Math.PI), c, [0, 0.27, -0.02], { rot: [0.5, 0, 0] }); for (let i = -3; i <= 3; i++) { const a = i * 0.17, h = 0.302 + 0.05 - Math.abs(i) * 0.008, y = 0.27 + Math.cos(a) * h * Math.cos(0.5), z = -0.02 + Math.cos(a) * h * Math.sin(0.5); m.put(ball(12), i % 2 ? '#a8e4ff' : '#ff8fc0', [Math.sin(a) * h, y - 0.012, z], { scale: [0.018, 0.03 - Math.abs(i) * 0.003, 0.014] }); m.put(ball(8), c, [Math.sin(a) * h * 1.04, y + 0.024, z], { scale: 0.011 }); } } },
  headphones: { color: '#4cc0c8', band: true, add: (m, c) => { m.put(ring(0.302, 0.02, Math.PI), c, [0, 0.25, -0.01]); for (const s of [1, -1]) { m.put(tube(0.075, 0.075, 0.05, 24), c, [s * 0.305, 0.22, -0.005], { rot: [0, 0, Math.PI / 2] }); m.put(tube(0.06, 0.06, 0.03, 24), '#ffffff', [s * 0.334, 0.22, -0.005], { rot: [0, 0, Math.PI / 2] }); } } },
  visor: { color: '#ff7fae', band: true, add: (m, c) => { m.put(ring(0.287, 0.022), c, [0, 0.36, -0.02], { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.03, 1, 1.4] }); m.put(ball(24), c, [0, 0.37, 0.28], { scale: [0.24, 0.016, 0.16], rot: [0.18, 0, 0] }); } },
};
export const hatOf = (id: string): Hat | undefined => (id === 'none' ? undefined : HATS[id] ?? OUTFITS.find((o) => o.id === id)?.hat);
export const HAT_IDS = [...OUTFITS.filter((o) => o.hat).map((o) => o.id), ...Object.keys(HATS)];
