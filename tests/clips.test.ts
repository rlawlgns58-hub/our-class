import { expect, test } from 'vitest';
import index from '../src/voice/clips/index.json';
import { LINES } from '../src/voice/lines';

test('모든 말에 네 가지 아이 목소리가 있다', () => {
  for (const v of ['g1', 'g2', 'b1', 'b2'] as const) {
    const table = index[v] as unknown as Record<string, number[]>;
    const missing = Object.values(LINES).flatMap((l) => (l.say as string[]).filter((s) => !table[`${l.mood}|${s}`]));
    expect(missing).toEqual([]);
  }
});
