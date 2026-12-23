import { expect, it } from 'vitest';
import { ACTIONS } from '../src/play/actions';
import { EVENTS } from '../src/play/events';
import { SONGS } from '../src/play/music';

const ids = new Set(ACTIONS.map((a) => a.id));
it.each(EVENTS.map((e) => [e.label, e] as const))('%s: 푸는 말이 모두 명령 표에 있다', (_l, e) => {
  expect(e.solve.length).toBeGreaterThan(0);
  expect([...e.solve, ...(e.alsoDo ?? [])].filter((s) => !ids.has(s))).toEqual([]);
});
it('곡은 여덟 마디로 딱 떨어진다', () => {
  for (const s of Object.values(SONGS)) { expect(s.lead.split(/\s+/)).toHaveLength(64); expect(s.bass.split(/\s+/)).toHaveLength(64); expect(s.chords.split(' ')).toHaveLength(8); expect(s.drums).toHaveLength(16); }
});
