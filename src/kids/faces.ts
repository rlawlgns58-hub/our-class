// 얼굴. 눈·눈썹·입·볼 그림·눈동자 색·얼굴형을 따로 골라 섞는다. 놀림거리가 될 얼굴은 넣지 않는다.
export type Face = 'calm' | 'happy' | 'joy' | 'sad' | 'cry' | 'surprised' | 'puzzled' | 'sleepy' | 'asleep' | 'effort' | 'proud' | 'shy';
type Ctx = CanvasRenderingContext2D;

export interface Features { eyes: string; eyeColor: string; brows: string; mouth: string; cheeks: string; shape: string }
export const PLAIN_FACE: Features = { eyes: 'dot', eyeColor: '#6b3f28', brows: 'soft', mouth: 'smile', cheeks: 'blush', shape: 'round' };

/** 그리는 칸은 256으로 셈하고, 두 배로 또렷하게 그린다. */
export const FACE_PX = 512;
const INK = '#33241f';

export const EYE_COLORS = ['#6b3f28', '#2e211d', '#a8662e', '#d0912a', '#4f9a5b', '#2f9c98', '#3f82d8', '#7a8aa0', '#8b62d4', '#e0608f'];

/** 얼굴형은 머리 전체(머리카락과 모자까지)의 비율로 만든다. */
export const SHAPES: Record<string, [number, number, number]> = {
  round: [1, 1, 1], chubby: [1.09, 0.96, 1.02], oval: [0.94, 1.06, 0.98], wide: [1.07, 0.93, 1], tiny: [0.92, 0.94, 0.94], big: [1.07, 1.07, 1.05],
};

interface Eye {
  rx: number; ry: number;
  /** 눈동자 빛깔이 보이는 크기. 0이면 단추 같은 눈 */
  iris?: number;
  white?: boolean;
  /** 바깥쪽 눈꼬리: 위로 +, 아래로 - */
  tilt?: number;
  lash?: number;
  lid?: number;
  light?: 'round' | 'star' | 'heart' | 'double' | 'moon';
  gap?: number;
  /** 가만히 있을 때도 웃는 눈. wink는 한쪽만 */
  arc?: 'both' | 'wink';
  fold?: boolean;
}
export const EYES: Record<string, Eye> = {
  dot: { rx: 13.5, ry: 19 },
  bead: { rx: 9.5, ry: 11.5 },
  big: { rx: 18, ry: 23, iris: 0.8, light: 'double' },
  sparkle: { rx: 19, ry: 24, iris: 0.86, light: 'star', lash: 2 },
  heart: { rx: 18, ry: 22, iris: 0.8, light: 'heart', lash: 1 },
  moon: { rx: 18, ry: 22, iris: 0.84, light: 'moon' },
  lash: { rx: 14.5, ry: 20, lash: 3 },
  doll: { rx: 19, ry: 22, iris: 0.76, white: true, lash: 3, fold: true },
  clear: { rx: 20, ry: 19, iris: 0.72, white: true },
  gentle: { rx: 15, ry: 18, tilt: -0.24, iris: 0.72 },
  puppy: { rx: 18, ry: 21, tilt: -0.3, iris: 0.82, light: 'double' },
  cat: { rx: 18, ry: 17, tilt: 0.32, iris: 0.8, lash: 1 },
  almond: { rx: 18, ry: 13.5, tilt: 0.14, iris: 0.74, fold: true },
  dreamy: { rx: 17, ry: 19, lid: 0.36, iris: 0.76, lash: 1 },
  tall: { rx: 12, ry: 25, iris: 0.7 },
  wide: { rx: 14, ry: 19, gap: 9 },
  smiley: { rx: 16, ry: 18, arc: 'both' },
  wink: { rx: 16, ry: 20, arc: 'wink', iris: 0.76, lash: 1 },
};
export const BROWS = ['soft', 'thick', 'thin', 'flat', 'high', 'round', 'short', 'kind', 'brave', 'none'];
export const MOUTHS = ['smile', 'cat', 'open', 'grin', 'tooth', 'tiny', 'heart', 'side', 'tongue', 'wide', 'peach'];
export const CHEEKS = ['blush', 'none', 'rosy', 'dots', 'freckles', 'hearts', 'stars', 'flowers', 'cat', 'tiger', 'puppy', 'rabbit', 'butterfly', 'rainbow', 'bandaid', 'glitter', 'cherry', 'snow'];

/** 눌러서 한 번에 바꾸는 얼굴. 얼굴형까지 함께 정한다. */
const model = (eyes: string, eyeColor: number, brows: string, mouth: string, cheeks: string, shape = 'round'): Features => ({ eyes, eyeColor: EYE_COLORS[eyeColor], brows, mouth, cheeks, shape });
export const FACES: Features[] = [
  PLAIN_FACE,
  model('big', 0, 'round', 'open', 'rosy'), model('sparkle', 6, 'thin', 'smile', 'glitter', 'oval'), model('doll', 2, 'thin', 'peach', 'rosy'), model('puppy', 0, 'kind', 'open', 'blush', 'chubby'),
  model('cat', 4, 'brave', 'cat', 'none', 'wide'), model('bead', 1, 'short', 'cat', 'dots', 'chubby'), model('lash', 0, 'high', 'heart', 'blush', 'oval'), model('smiley', 0, 'soft', 'grin', 'rosy'),
  model('clear', 6, 'thick', 'grin', 'freckles', 'wide'), model('gentle', 2, 'kind', 'smile', 'blush', 'oval'), model('almond', 1, 'flat', 'side', 'none', 'oval'), model('dreamy', 8, 'soft', 'tiny', 'blush'),
  model('tall', 5, 'high', 'tooth', 'dots', 'tiny'), model('wink', 3, 'brave', 'tongue', 'stars'), model('heart', 9, 'thin', 'heart', 'hearts', 'chubby'), model('moon', 8, 'round', 'peach', 'glitter', 'oval'),
  model('wide', 0, 'none', 'tiny', 'dots', 'big'), model('big', 4, 'thick', 'tooth', 'freckles', 'round'), model('sparkle', 9, 'round', 'open', 'flowers', 'tiny'), model('cat', 3, 'high', 'cat', 'cat', 'round'),
  model('bead', 0, 'none', 'tiny', 'rabbit', 'chubby'), model('puppy', 1, 'kind', 'tongue', 'puppy', 'round'), model('almond', 3, 'brave', 'grin', 'tiger', 'wide'), model('doll', 5, 'round', 'smile', 'butterfly', 'oval'),
  model('clear', 7, 'soft', 'wide', 'snow', 'round'), model('lash', 6, 'thin', 'open', 'cherry', 'chubby'), model('smiley', 0, 'round', 'wide', 'rainbow', 'big'),
];

const circle = (c: Ctx, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, turn = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); };
const line = (c: Ctx, w: number, color: string, ...p: number[]) => { c.lineWidth = w; c.strokeStyle = color; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 6) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const star = (c: Ctx, x: number, y: number, r: number, fill: string, n = 5, inner = 0.45, spin = 0) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI - Math.PI / 2 + spin, d = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fill(); };
const heart = (c: Ctx, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); c.fill(); };

/** 볼에 그린 그림. s는 왼쪽 -1, 오른쪽 1 */
const PAINTED: Record<string, (c: Ctx, x: number, y: number, s: number) => void> = {
  dots: (c, x, y) => { c.globalAlpha = 0.6; circle(c, x, y, 13, '#ff8f8f'); c.globalAlpha = 1; },
  freckles: (c, x, y, s) => { for (const [a, b] of [[-14, -6], [-4, -10], [6, -5], [-9, 3], [2, 1]]) circle(c, x + s * a, y + b, 2.3, 'rgba(176,104,62,.75)'); },
  hearts: (c, x, y) => { heart(c, x, y, 11, '#f0567e'); circle(c, x - 4, y - 4, 2, '#ffd0de'); },
  stars: (c, x, y) => { star(c, x, y, 14, '#f5b21e'); star(c, x, y, 8, '#ffe58a'); },
  flowers: (c, x, y) => { for (let i = 0; i < 5; i++) circle(c, x + Math.sin(i * 1.257) * 8, y - Math.cos(i * 1.257) * 8, 6, '#ff9cc0'); circle(c, x, y, 5, '#ffd23e'); },
  cat: (c, x, y, s) => { for (const k of [-1, 0, 1]) line(c, 3.4, '#5a4238', x - s * 14, y + k * 6 + 2, x + s * 16, y + k * 13); },
  rabbit: (c, x, y, s) => { circle(c, x, y - 4, 12, 'rgba(255,140,165,.75)'); for (const k of [0, 1]) line(c, 3, '#8a6a5c', x - s * 20, y + 10 + k * 7, x + s * 8, y + 8 + k * 14); },
  tiger: (c, x, y, s) => { for (const k of [-1, 0, 1]) { c.fillStyle = '#e8842c'; c.beginPath(); c.moveTo(x + s * 22, y + k * 14 - 5); c.lineTo(x - s * 12, y + k * 9); c.lineTo(x + s * 22, y + k * 14 + 5); c.fill(); } },
  puppy: (c, x, y, s) => { for (const [a, b] of [[-16, 6], [-7, 12], [-15, 17]]) circle(c, x + s * a, y + b, 2.8, '#6b4a3a'); },
  butterfly: (c, x, y) => { for (const k of [-1, 1]) { oval(c, x + k * 8, y - 5, 8, 9, '#8f7be8', k * 0.5); oval(c, x + k * 6, y + 7, 5.5, 6.5, '#ff9cc0', k * -0.4); } line(c, 3.4, '#4b3a78', x, y - 9, x, y + 10); },
  rainbow: (c, x, y) => { ['#ef5b5b', '#ffb03a', '#ffe14a', '#5fc27a', '#4f9be8'].forEach((k, i) => { c.lineWidth = 4; c.strokeStyle = k; c.beginPath(); c.arc(x, y + 10, 21 - i * 3.6, Math.PI, 0); c.stroke(); }); circle(c, x - 15, y + 11, 5, '#fff'); circle(c, x + 15, y + 11, 5, '#fff'); },
  bandaid: (c, x, y, s) => { if (s < 0) { circle(c, x, y, 16, 'rgba(255,112,112,.3)'); return; } c.save(); c.translate(x, y); c.rotate(-0.4); c.fillStyle = '#7cc4f0'; c.beginPath(); c.roundRect(-18, -7, 36, 14, 7); c.fill(); c.fillStyle = '#e4f5ff'; c.fillRect(-6, -7, 12, 14); c.restore(); },
  glitter: (c, x, y, s) => { for (const [a, b, r, k] of [[0, -6, 7, '#ffd860'], [12, 4, 5, '#ff9cc8'], [-11, 5, 5, '#8fd8ff'], [3, 12, 4, '#c9a8ff']] as const) star(c, x + s * a, y + b, r, k, 4, 0.32); },
  cherry: (c, x, y) => { line(c, 2.6, '#4c9a52', x - 6, y + 4, x, y - 14, x + 7, y + 5); circle(c, x - 7, y + 6, 6.5, '#e23c4c'); circle(c, x + 8, y + 7, 6.5, '#e23c4c'); circle(c, x - 9, y + 4, 1.8, '#ffc9cf'); circle(c, x + 6, y + 5, 1.8, '#ffc9cf'); },
  snow: (c, x, y) => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; line(c, 3, '#6fb8ec', x - Math.cos(a) * 13, y - Math.sin(a) * 13, x + Math.cos(a) * 13, y + Math.sin(a) * 13); } circle(c, x, y, 3.4, '#dff3ff'); },
};
/** 볼이 발그레한 정도 */
const GLOW: Record<string, number> = { none: 0, rosy: 1.5, dots: 0, freckles: 0.7, cat: 0.6, tiger: 0, rainbow: 0, puppy: 0.7 };

function drawCheeks(c: Ctx, f: Face, kind: string) {
  const warm = (f === 'sad' || f === 'cry' ? 0.35 : f === 'shy' ? 0.85 : 0.55) * (GLOW[kind] ?? 0.5) * (kind === 'blush' ? 2 : 1);
  for (const s of [-1, 1]) {
    const x = 128 + s * 66;
    if (warm > 0) {
      const r = kind === 'rosy' ? 27 : 23;
      const g = c.createRadialGradient(x, 156, 2, x, 156, r);
      g.addColorStop(0, `rgba(255,112,112,${Math.min(0.9, warm)})`);
      g.addColorStop(1, 'rgba(255,112,112,0)');
      c.fillStyle = g;
      c.fillRect(x - r, 156 - r, r * 2, r * 2);
    }
    PAINTED[kind]?.(c, x, 158, s);
  }
  if (kind === 'puppy' || kind === 'cat' || kind === 'rabbit' || kind === 'tiger') oval(c, 128, 147, 10, 7, kind === 'puppy' ? '#4a3128' : '#ef7f95');
}

function drawBrow(c: Ctx, f: Face, kind: string, x: number, ey: number, s: number) {
  if (kind === 'none' && f !== 'sad' && f !== 'cry' && f !== 'puzzled' && f !== 'effort') return;
  const feel = f === 'sad' || f === 'cry' || f === 'shy' ? -7 : f === 'effort' ? 6 : f === 'puzzled' ? s * 5 : 0;
  const lift = f === 'surprised' ? -9 : f === 'puzzled' && s > 0 ? -7 : 0;
  // 너비, 굵기, 높이, 둥글기, 기울기(+는 안쪽이 내려감)
  const [w, thick, up, curve, tilt] = ({ thick: [13, 9, 1, 5, 0], thin: [13, 3, -2, 8, 0], flat: [13, 5.5, 2, 0, 0], high: [12, 4.5, -7, 6, 0], round: [11, 5, -3, 12, 0], short: [5, 8, -1, 1, 0], kind: [12, 5, -1, 4, -5], brave: [13, 6.5, 1, 3, 5] } as Record<string, number[]>)[kind] ?? [11, 5, 0, 5, 0];
  const y = ey - 33 + lift + up, t = feel + tilt;
  line(c, thick, 'rgba(70,46,36,.82)', x - s * w, y + t, x, y - curve, x + s * w, y - t);
}

function drawEye(c: Ctx, f: Face, blink: boolean, name: string, color: string, big: number, x: number, ey: number, s: number) {
  const e = EYES[name] ?? EYES.dot;
  const arc = (r: number, up: boolean, w: number) => { c.lineWidth = w; c.strokeStyle = INK; c.beginPath(); if (up) c.arc(x, ey + r * 0.6, r, Math.PI * 1.15, Math.PI * 1.85); else c.arc(x, ey - r * 0.6, r, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); };
  const lashes = (y: number, down: boolean) => { for (let i = 0; i < (e.lash ?? 0); i++) { const a = 0.35 + i * 0.38, rx = 15 + e.rx * 0.12; line(c, 3.6, INK, x + s * Math.cos(a) * rx * 0.86, y + (down ? 1 : -1) * Math.sin(a) * 9, x + s * Math.cos(a) * (rx + 9), y + (down ? 1 : -1) * Math.sin(a) * 9 + (down ? 5 : -5)); } };
  const restful = f === 'calm' || f === 'happy' || f === 'shy';
  if (f === 'joy' || f === 'proud' || (restful && !blink && (e.arc === 'both' || (e.arc === 'wink' && s > 0)))) { arc(16, true, 7); if (e.lash) lashes(ey - 2, false); return; }
  if (blink || f === 'asleep') { arc(15, false, 6); if (e.lash) lashes(ey - 1, true); return; }
  if (f === 'effort') { line(c, 7, INK, x + s * 13, ey - 10, x - s * 8, ey, x + s * 13, ey + 10 + 0.001, x + s * 13, ey + 10); return; }

  const rx = e.rx * big * (f === 'surprised' ? 1.1 : 1);
  const ry = e.ry * big * (f === 'sleepy' ? 0.45 : f === 'surprised' ? 1.14 : 1);
  c.save();
  c.translate(x, ey);
  c.rotate(-s * (e.tilt ?? 0));
  if (e.white) {
    oval(c, 0, 0, rx + 3.5, ry + 3, INK); oval(c, 0, 1.5, rx + 0.5, ry, '#fff');
  } else oval(c, 0, 0, rx, ry, INK);
  const k = e.iris ?? 0;
  const ix = e.white ? Math.min(rx, ry) * k : rx, iy = e.white ? Math.min(rx, ry) * k * 1.12 : ry;
  if (e.white) oval(c, 0, 1, ix + 1.5, iy + 1.5, INK);
  if (k) {
    // 위는 어둡고 아래는 환한 눈동자
    const g = c.createLinearGradient(0, -iy, 0, iy);
    g.addColorStop(0, INK); g.addColorStop(0.42, color); g.addColorStop(1, '#fff');
    c.globalAlpha = 0.95; oval(c, 0, iy * 0.12, ix * 0.84, iy * 0.8, g); c.globalAlpha = 1;
    oval(c, 0, -iy * 0.02, ix * 0.42, iy * 0.46, INK);
  } else {
    const g = c.createLinearGradient(0, 0, 0, ry);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color);
    c.globalAlpha = 0.85; oval(c, 0, ry * 0.35, rx * 0.72, ry * 0.52, g); c.globalAlpha = 1;
  }
  if (e.lid && f !== 'surprised') {
    c.save(); c.beginPath(); c.ellipse(0, 0, rx + 5, ry + 5, 0, 0, 7); c.clip();
    c.globalCompositeOperation = 'destination-out'; c.fillRect(-rx - 6, -ry - 6, rx * 2 + 12, ry * 2 * e.lid + 4); c.restore();
    line(c, 5, INK, -rx - 1, -ry + ry * 2 * e.lid, 0, -ry + ry * 2 * e.lid - 3, rx + 1, -ry + ry * 2 * e.lid);
  }
  c.rotate(s * (e.tilt ?? 0));
  const hy = -iy * (e.lid ? 0.08 : 0.4), r = Math.min(1.25, ix / 13.5) * 5.2;
  if (e.light === 'star') star(c, ix * 0.3, hy, r * 1.7, '#fff', 4, 0.36);
  else if (e.light === 'heart') heart(c, ix * 0.28, hy, r * 1.05, '#fff');
  else if (e.light === 'moon') { circle(c, ix * 0.3, hy, r * 1.15, '#fff'); circle(c, ix * 0.3 + r * 0.55, hy - r * 0.35, r * 0.85, INK); }
  else circle(c, ix * 0.33, hy, r, '#fff');
  if (e.light === 'double') circle(c, ix * 0.05, iy * 0.55, r * 0.6, '#fff');
  circle(c, -ix * 0.36, iy * 0.34, r * 0.46, '#fff');
  c.restore();
  if (e.fold) line(c, 3, 'rgba(90,58,46,.55)', x - rx * 0.9, ey - ry - 3, x, ey - ry - 9, x + rx * 0.9, ey - ry - 3);
  if (e.lash) for (let i = 0; i < e.lash; i++) { const a = 0.25 + i * 0.4 + (e.tilt ?? 0); line(c, 3.8, INK, x + s * Math.cos(a) * rx * 0.94, ey - Math.sin(a) * ry * 0.94, x + s * Math.cos(a) * (rx + 9), ey - Math.sin(a) * (ry + 8) - 1.5); }
}

function drawMouth(c: Ctx, f: Face, talk: number, kind: string) {
  const mx = 128, my = 174, dark = '#9c2f35', pink = '#ff8f8f';
  const curve = (r: number, up: boolean, w: number, y = my) => { c.lineWidth = w; c.strokeStyle = INK; c.beginPath(); if (up) c.arc(mx, y + r * 0.6, r, Math.PI * 1.15, Math.PI * 1.85); else c.arc(mx, y - r * 0.6, r, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); };
  const open = (w: number, h: number, teeth: '' | 'row' | 'gap' = '') => {
    c.save();
    c.fillStyle = dark; c.beginPath(); c.moveTo(mx - w, my - 4); c.quadraticCurveTo(mx, my + 2, mx + w, my - 4); c.quadraticCurveTo(mx + w * 0.7, my + h, mx, my + h); c.quadraticCurveTo(mx - w * 0.7, my + h, mx - w, my - 4); c.fill(); c.clip();
    oval(c, mx, my + h, w * 0.6, h * 0.42, pink);
    if (teeth) { c.fillStyle = '#fff'; c.fillRect(mx - w, my - 6, w * 2, 6 + h * 0.24); if (teeth === 'gap') { c.fillStyle = dark; c.fillRect(mx + 1, my - 6, 8, 8 + h * 0.3); } }
    c.restore();
  };
  const teeth = kind === 'grin' ? 'row' : kind === 'tooth' ? 'gap' : '';
  if (talk > 0) return open(12, 6 + talk * 16, talk > 0.6 ? teeth : '');
  if (f === 'joy' || f === 'proud') return open(kind === 'wide' ? 28 : kind === 'tiny' ? 15 : 21, 22, teeth);
  if (f === 'surprised') return oval(c, mx, my + 4, 8, 11, dark);
  if (f === 'sad' || f === 'cry') return curve(13, true, 5.5, my + 6);
  if (f === 'effort') { line(c, 5.5, INK, mx - 12, my + 3, mx - 6, my - 4, mx, my + 3); line(c, 5.5, INK, mx, my + 3, mx + 6, my + 9, mx + 12, my + 2); return; }
  if (f === 'puzzled') { c.lineWidth = 5.5; c.strokeStyle = INK; c.beginPath(); c.ellipse(mx + 4, my + 2, 6, 5, 0, 0, 7); c.stroke(); return; }
  if (f === 'asleep' || f === 'sleepy') return oval(c, mx, my, 6, 4.5, dark);
  const w = f === 'happy' ? 18 : 13;
  switch (kind) {
    case 'cat': for (const s of [-1, 1]) line(c, 5, INK, mx, my - 5, mx + s * w * 0.45, my + 9, mx + s * w * 0.95, my - 3); break;
    case 'open': open(w - 1, 15); break;
    case 'grin': case 'tooth': open(w + 1, 14, teeth); break;
    case 'tiny': curve(w * 0.5, false, 5); break;
    case 'heart': heart(c, mx, my + 1, f === 'happy' ? 9.5 : 8, '#e8607c'); line(c, 2.4, '#a83a55', mx - 7, my - 1.5, mx, my + 2.5, mx + 7, my - 1.5); break;
    case 'peach': oval(c, mx, my + 2, w * 0.62, 5.5, '#f08a92'); line(c, 3, '#b04a5c', mx - w * 0.8, my - 2, mx, my + 5, mx + w * 0.8, my - 2); break;
    case 'side': line(c, 5.5, INK, mx - w * 0.6, my + 2, mx + w * 0.3, my + 7, mx + w, my - 6); break;
    case 'tongue': c.save(); c.beginPath(); c.rect(mx - 12, my + 0.5, 26, 26); c.clip(); oval(c, mx + 4, my + 5, 7.5, 11, '#ff7f90'); line(c, 2, '#e05a70', mx + 4, my + 3, mx + 4, my + 9); c.restore(); curve(w, false, 5.5); break;
    case 'wide': line(c, 5.5, INK, mx - w * 1.35, my - 6, mx, my + 14, mx + w * 1.35, my - 6); break;
    default: curve(w, false, 5.5);
  }
}

export function drawFace(c: Ctx, f: Face, blink: boolean, talk: number, seed: number, look: Features = PLAIN_FACE) {
  c.setTransform(FACE_PX / 256, 0, 0, FACE_PX / 256, 0, 0);
  c.clearRect(0, 0, 256, 256);
  c.lineCap = c.lineJoin = 'round';
  const ex = 40 + (seed % 3) + (EYES[look.eyes]?.gap ?? 0), ey = 124;
  const big = 1 + ((seed * 7) % 5) * 0.03;
  drawCheeks(c, f, look.cheeks);
  for (const s of [-1, 1]) {
    const x = 128 + s * ex;
    drawEye(c, f, blink, look.eyes, look.eyeColor, big, x, ey, s);
    drawBrow(c, f, look.brows, x, ey, s);
    if (f === 'cry') { oval(c, x + s * 7, ey + 33, 6, 11, '#7cc9f5'); circle(c, x + s * 5, ey + 30, 2, '#fff'); }
  }
  drawMouth(c, f, talk, look.mouth);
}
