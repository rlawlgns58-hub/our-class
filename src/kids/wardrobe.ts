// 옷장. 상의·하의·신발·모자·머리·얼굴·장신구를 따로 골라 섞는다.
// 옷은 관절마다 붙는 조각으로 만들고, 치마는 두 다리를 따라 휘어진다.
import * as THREE from 'three';
import { ball, pill, ring, shape, tube } from '../world/mason';
import { adorn, type Acc } from './accessories';
import { PLAIN_FACE, type Features } from './faces';
import { HAIRS, HAIR_IDS } from './hairs';
import { hatOf, OUTFITS } from './outfits';
import { HEAD_R, HEAD_Y, type Parts, type SkirtSpec } from './tailor';

export { HAIR_IDS } from './hairs';
export { OUTFITS } from './outfits';
export type { Parts, SkirtSpec } from './tailor';
export { HEAD_R, HEAD_Y } from './tailor';
export type Slot = 'top' | 'bottom' | 'shoes' | 'hat';
export const SLOTS: Slot[] = ['top', 'bottom', 'shoes', 'hat'];

export interface Look {
  hair: string;
  hairColor: string;
  skin: string;
  glasses: boolean;
  bag: boolean;
  top: string;
  bottom: string;
  shoes: string;
  /** 'none'이면 쓰지 않음 */
  hat: string;
  /** 색을 바꾼 자리만 들어 있다. */
  colors: Partial<Record<Slot, string>>;
  face: Features;
  /** 장신구. glasses와 back은 위의 glasses, bag이 참일 때만 보인다. */
  acc: Acc;
}

export const outfit = (id: string) => OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
export const outfitFor = (text: string) => OUTFITS.find((o) => o.words.test(text))?.id;

export const PAINTS: { id: string; words: RegExp; color: string }[] = [
  { id: 'red', words: /빨[간강]/, color: '#e5484d' }, { id: 'orange', words: /주황|오렌지색/, color: '#f58a3c' },
  { id: 'yellow', words: /노[란랑]/, color: '#ffd23e' }, { id: 'green', words: /초록|녹색|연두/, color: '#56b870' },
  { id: 'blue', words: /파[란랑]/, color: '#3f7fd9' }, { id: 'sky', words: /하늘색/, color: '#7cc8f2' },
  { id: 'purple', words: /보라/, color: '#9b6fd6' }, { id: 'pink', words: /분홍|핑크/, color: '#f58fb8' },
  { id: 'white', words: /하[얀양]|흰/, color: '#ffffff' }, { id: 'black', words: /검[은정]|까[만망]/, color: '#3a3d4a' },
];
export const paintFor = (text: string) => PAINTS.find((p) => p.words.test(text))?.color;

export const HAIR_COLORS = ['#2b2220', '#4a3026', '#6b4327', '#38302f', '#8a5a34', '#1f2230', '#a8713c', '#d9a85a', '#f3d58a', '#b5502e', '#d8434a', '#f58fb8', '#b79bf0', '#5f7fe0', '#6fc8f0', '#63c79a', '#c9ced8', '#fff6e4'];
export const SKINS = ['#ffe6d3', '#fddcc2', '#f8d0b0', '#ffecdd', '#f0bf98', '#dba27a', '#b97f58', '#8d5b3e'];
/** 처음 모습을 고를 때 쓰는 개수. 뒤에 더한 것 때문에 이미 정해진 친구의 모습이 바뀌지 않게 한다. */
const FIRST = { hair: 11, color: 6, skin: 4 };

/** 정해지지 않은 생김새를 서로 겹치지 않게 고른다. 이름은 보지 않는다. */
const STARTS = ['#ef6a4c', '#4cb8e8', '#ffc93a', '#6cc07a', '#b08be0', '#f58fb8', '#3f7fd9', '#f58a3c', '#3fb6a8', '#d8505f', '#8fbf3f'];
/** 보호자가 성별을 적어 두었을 때 처음에 고르는 머리 모양. 언제든 바꿀 수 있다. */
const FIRST_HAIR = { girl: ['pigtails', 'bob', 'ponytail', 'long', 'buns', 'braids', 'sideswept'], boy: ['short', 'bowl', 'spiky', 'curly'] };
export function defaultLook(i: number, gender?: 'girl' | 'boy' | null): Look {
  const hairs = gender ? FIRST_HAIR[gender] : HAIR_IDS.slice(0, FIRST.hair);
  return {
    hair: hairs[(gender ? i : i * 4) % hairs.length], hairColor: HAIR_COLORS[(i * 5 + 1) % FIRST.color], skin: SKINS[i % FIRST.skin],
    glasses: i % 6 === 4, bag: false, top: 'uniform', bottom: 'uniform', shoes: 'uniform', hat: 'none',
    colors: { top: STARTS[i % STARTS.length] }, face: { ...PLAIN_FACE }, acc: {},
  };
}

// ── 입히기 ────────────────────────────────────
/** 몸과 옷을 관절마다 쌓는다. 치마가 있으면 그 모양을 돌려준다. */
export function dress(p: Parts, look: Look): SkirtSpec | null {
  const { skin } = look;
  const top = outfit(look.top).top;
  const bottom = outfit(look.bottom).bottom;
  const shoes = outfit(look.shoes).shoes;
  const tc = look.colors.top ?? top.color;
  const bc = look.colors.bottom ?? bottom.color;
  const sc = look.colors.shoes ?? shoes.color;
  const fat = top.puffy ? 1.1 : 1;

  // 몸통은 늘 윗옷에 덮여 있다.
  const body = shape(`torso${fat}`, () => new THREE.LatheGeometry(
    ([[0, -0.06], [0.09, -0.055], [0.142, -0.02], [0.152, 0.05], [0.146, 0.13], [0.128, 0.21], [0.1, 0.262], [0.055, 0.292], [0, 0.3]] as const)
      .map(([r, y]) => new THREE.Vector2(r * fat, y)), 28));
  p.spine.put(body, tc, [0, 0, 0], { scale: [1, 1, 0.92] });
  p.spine.put(tube(0.05, 0.055, 0.08), skin, [0, 0.3, 0]);
  p.hips.put(ball(20), bc, [0, -0.012, 0], { scale: [0.146, 0.092, 0.134] });
  for (const s of ['L', 'R'] as const) {
    const sh = p[`sh${s}`], el = p[`el${s}`], hip = p[`hip${s}`], kn = p[`kn${s}`], ft = p[`ft${s}`];
    sh.put(pill(0.043, 0.09), top.sleeve === 'long' ? tc : skin, [0, -0.06, 0], { scale: top.sleeve === 'long' ? [1.12 * fat, 1.03, 1.12 * fat] : 1 });
    if (top.sleeve === 'short') sh.put(tube(0.05, 0.064, 0.075), tc, [0, -0.035, 0]).put(ball(14), tc, [0, 0, 0], { scale: 0.052 });
    el.put(pill(0.039, 0.075), top.sleeve === 'long' ? tc : skin, [0, -0.05, 0], { scale: top.sleeve === 'long' ? [1.15 * fat, 0.95, 1.15 * fat] : 1 });
    el.put(ball(14), skin, [0, -0.132, 0.004], { scale: [0.045, 0.05, 0.045] });
    el.put(ball(10), skin, [(s === 'L' ? -1 : 1) * 0.034, -0.118, 0.018], { scale: [0.018, 0.026, 0.018] });

    const leg = bottom.kind === 'skirt' ? (bottom.leggings ?? '#ffffff') : bc;
    hip.put(pill(0.056, 0.1), leg, [0, -0.08, 0], { scale: bottom.kind === 'skirt' ? 1 : [1.15, 1, 1.15] });
    if (bottom.kind === 'shorts') hip.put(tube(0.068, 0.077, 0.07), bc, [0, -0.115, 0]);
    kn.put(pill(0.05, 0.095), bottom.kind === 'shorts' ? skin : leg, [0, -0.075, 0], { scale: bottom.kind === 'pants' ? [1.15, 1, 1.15] : 1 });
    if (bottom.kind === 'shorts') kn.put(tube(0.054, 0.052, 0.05), '#ffffff', [0, -0.125, 0]);
    if (bottom.stripe && bottom.kind === 'pants') {
      const x = (s === 'L' ? 1 : -1) * 0.06;
      hip.box(0.012, 0.14, 0.02, bottom.stripe, [x, -0.08, 0], 0.005);
      kn.box(0.012, 0.13, 0.02, bottom.stripe, [x * 0.92, -0.07, 0], 0.005);
    }
    ft.put(ball(18), sc, [0, -0.02, 0.032], { scale: [0.062, 0.05, 0.095] });
    ft.put(ball(18), shoes.sole, [0, -0.044, 0.032], { scale: [0.064, 0.02, 0.098] });
    if (shoes.boot) kn.put(tube(0.066, 0.06, 0.09), sc, [0, -0.125, 0]).put(ring(0.064, 0.01), shoes.sole, [0, -0.082, 0], { rot: [Math.PI / 2, 0, 0] });
  }
  top.add?.(p, tc, top.trim);

  bottom.add?.(p, bc);
  shoes.add?.(p, sc);

  const hat = hatOf(look.hat);
  const covered = !!hat && !hat.band;
  p.head.put(ball(32), skin, [0, HEAD_Y, 0], { scale: [HEAD_R * 1.04, HEAD_R * 0.96, HEAD_R] });
  for (const s of [1, -1]) p.head.put(ball(14), skin, [s * 0.278, HEAD_Y - 0.035, -0.005], { scale: [0.032, 0.052, 0.042] });
  p.head.put(ball(12), new THREE.Color(skin).lerp(new THREE.Color('#ff9d86'), 0.35), [0, HEAD_Y - 0.035, HEAD_R * 0.99], { scale: [0.021, 0.016, 0.016] });
  (HAIRS[look.hair] ?? HAIRS.short)(p.head, look.hairColor, covered);
  hat?.add(p.head, look.colors.hat ?? hat.color);
  adorn(p, { ...look.acc, glasses: look.glasses ? look.acc.glasses ?? 'round' : undefined, back: look.bag ? look.acc.back ?? 'bag' : undefined }, covered);
  return bottom.kind === 'skirt' ? { color: bc, trim: bottom.stripe, len: bottom.len ?? 0.15, flare: bottom.flare ?? 0.08, rows: look.colors.bottom ? undefined : bottom.rows, pleat: bottom.pleat } : null;
}
