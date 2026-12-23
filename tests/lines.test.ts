import { expect, test } from 'vitest';
import { readGender, readRoster } from '../src/settings/roster';
import { LINES, pickLine, type Line } from '../src/voice/lines';

test('같은 말을 잇달아 하지 않는다', () => {
  for (const line of Object.keys(LINES) as Line[]) {
    if (LINES[line].say.length < 2) continue;
    let before = '';
    for (let i = 0; i < 20; i++) { const { text } = pickLine(line); expect(text).not.toBe(before); before = text; }
  }
});
test('성별은 여러 표기를 읽고, 모르면 비워 둔다', () => {
  expect(['여', '여자', 'girl', 'F'].map(readGender)).toEqual(['girl', 'girl', 'girl', 'girl']);
  expect(['남', '남자', 'Boy', 'm'].map(readGender)).toEqual(['boy', 'boy', 'boy', 'boy']);
  expect([null, undefined, '', '모름'].map(readGender)).toEqual([null, null, null, null]);
  const r = readRoster(JSON.stringify({ friends: [{ name: '하늘', gender: '남' }, { name: '별이', 성별: '여자' }, { name: '솔이' }] }));
  expect(r.friends.map((f) => f.gender)).toEqual(['boy', 'girl', null]);
});
