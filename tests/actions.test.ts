import { expect, it } from 'vitest';
import { ANIMS, TRICKS } from '../src/kids/animations';
import { ACTIONS, PLAIN, WHERE } from '../src/play/actions';
import { LINES, type Line } from '../src/voice/lines';

const ids = new Set(ACTIONS.map((a) => a.id));
it('장소가 정해진 일은 모두 있는 명령이다', () => expect(Object.keys(WHERE).filter((id) => !ids.has(id))).toEqual([]));
it('몸짓 명령은 있는 명령, 있는 몸짓, 있는 대사만 쓴다', () => {
  expect(Object.keys(PLAIN).filter((id) => !ids.has(id))).toEqual([]);
  expect(Object.values(PLAIN).filter((p) => !(p.anim in ANIMS) && !(p.anim in TRICKS)).map((p) => p.anim)).toEqual([]);
  expect(Object.values(PLAIN).filter((p) => p.say && !(p.say as Line in LINES)).map((p) => p.say)).toEqual([]);
});
it('명령 이름은 겹치지 않는다', () => expect(ACTIONS.length).toBe(ids.size));
