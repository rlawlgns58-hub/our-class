import { expect, it } from 'vitest';
import { ANIMS, MOVES, TRICKS } from '../src/kids/animations';
import { ACTIONS } from '../src/play/actions';
import { EVENTS } from '../src/play/events';
import { ON_CALL, SCENES } from '../src/play/scenes';
import { ANSWERS } from '../src/settings/dom';
import { LINES } from '../src/voice/lines';
import { parse } from '../src/voice/parser';

const known = (anim: string) => anim in ANIMS || anim in TRICKS || (anim.startsWith('move:') && anim.slice(5) in MOVES);
const friends = ['하늘', '바다', '별이', '솔이'].map((name) => ({ name, heardAs: [] }));

it('유치원에서 일어나는 일이 백 가지가 넘고 이름이 겹치지 않는다', () => {
  expect(SCENES.length).toBeGreaterThanOrEqual(100);
  expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
  expect(new Set(SCENES.map((s) => s.line)).size).toBe(SCENES.length);
});
it('있는 몸짓과 대사만 쓴다', () => {
  expect(SCENES.flatMap((s) => [s.anim, s.okAnim ?? 'cheer', s.first?.[0] ?? 'stand', s.pal?.anim ?? 'stand']).filter((a) => !known(a))).toEqual([]);
  expect(SCENES.flatMap((s) => [s.line, s.ok]).filter((l) => l && !(l in LINES))).toEqual([]);
});
it('시켜서 볼 수 있는 상황은 모두 있다', () => {
  for (const [id, scene] of Object.entries(ON_CALL)) { expect(ACTIONS.some((a) => a.id === id)).toBe(true); expect(SCENES.some((s) => s.id === scene)).toBe(true); }
});
it('그림 단추 세 개에 저마다 그림이 있고, 누르면 그 말로 알아듣는다', () => {
  for (const e of EVENTS) for (const id of e.solve.slice(0, 3)) {
    expect(ANSWERS[id], `${e.id}/${id}`).toBeTruthy();
    const h = parse(`하늘 ${ACTIONS.find((a) => a.id === id)!.say}`, friends);
    expect(h.names.map((n) => n.name)).toEqual(['하늘']);
    expect(h.actions[0]?.id, `${e.id}/${id}`).toBe(id);
  }
});
