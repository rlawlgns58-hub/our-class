import { expect, it } from 'vitest';
import { BROWS, CHEEKS, EYE_COLORS, EYES, FACES, MOUTHS, SHAPES } from '../src/kids/faces';
import { CLOSET, KINDS } from '../src/kids/accessories';
import { HAIR_IDS } from '../src/kids/hairs';
import { HAT_IDS, OUTFITS } from '../src/kids/outfits';
import { outfitFor } from '../src/kids/wardrobe';

it('이름이 겹치지 않는다', () => {
  for (const ids of [OUTFITS.map((o) => o.id), HAT_IDS, HAIR_IDS, ...KINDS.map((k) => CLOSET[k])]) expect(new Set(ids).size).toBe(ids.length);
});
it('고를 수 있는 얼굴은 모두 있는 눈, 입, 볼로 되어 있다', () => {
  for (const f of FACES) {
    expect(Object.keys(EYES)).toContain(f.eyes);
    expect(EYE_COLORS).toContain(f.eyeColor);
    expect(BROWS).toContain(f.brows);
    expect(MOUTHS).toContain(f.mouth);
    expect(CHEEKS).toContain(f.cheeks);
    expect(Object.keys(SHAPES)).toContain(f.shape);
  }
});
it.each([['경찰 옷', 'police'], ['공룡 옷', 'dino'], ['해적 옷', 'pirate'], ['왕자 옷', 'prince'], ['공주 옷', 'royal'], ['토끼 옷', 'bunny'], ['인어공주 옷', 'mermaid'], ['산타 옷', 'santa']])('%s', (t, id) => expect(outfitFor(t)).toBe(id));
