import { describe, expect, it } from 'vitest';
import { parse } from '../src/voice/parser';
import { soundDistance, toSounds } from '../src/voice/hangul';
import type { Friend } from '../src/voice/names';
import { addHeard, readRoster } from '../src/settings/roster';

const friends: Friend[] = ['하늘', '바다', '별이', '솔이'].map((name) => ({ name, heardAs: [] }));
const who = (t: string, f = friends) => parse(t, f).names.map((n) => n.name);

const forms: Record<string, string[]> = {
  하늘: ['하늘', '하늘아', '하늘이', '김하늘', '김하늘아', '김 하늘', '남궁하늘', '황보하늘아', '하느라', '하느리', '기마늘아'],
  바다: ['바다', '바다야', '바다가', '박바다', '박바다야', '박 바다', '남궁바다'],
  별이: ['별이', '별이야', '별이가', '김별이', '김별이야', '김 별이', '벼리', '벼리야'],
  솔이: ['솔이', '솔이야', '솔이는', '박솔이', '박솔이야', '박 솔이', '소리야', '쏠이야'],
};
describe('이름', () => {
  for (const [name, list] of Object.entries(forms)) {
    it.each(list)(`%s → ${name}`, (t) => expect(who(t)).toEqual([name]));
  }
  it('둘을 함께 부른다', () => {
    expect(who('하늘이랑 바다 앉아')).toEqual(['하늘', '바다']);
    expect(who('하늘이하고 바다')).toEqual(['하늘', '바다']);
  });
  it('성의 받침이 넘어가도 소리가 같다', () => {
    expect(soundDistance(toSounds('박은솔').jamo, toSounds('바근솔').jamo)).toBe(0);
    const f = [{ name: '은솔', heardAs: [] }];
    expect(who('바근솔', f)).toEqual(['은솔']);
    expect(who('바근소라', f)).toEqual(['은솔']);
  });
  it('글자가 맞는 이름이 먼저다', () => {
    const f = ['은솔', '은설'].map((name) => ({ name, heardAs: [] }));
    expect(who('은설아', f)).toEqual(['은설']);
    expect(who('은솔아', f)).toEqual(['은솔']);
  });
  it('똑같이 비슷하면 짐작하지 않는다', () => {
    const f = ['가온', '다온'].map((name) => ({ name, heardAs: [] }));
    const h = parse('마온아', f);
    expect(h.names).toEqual([]);
    expect(h.unsure.sort()).toEqual(['가온', '다온']);
  });
  it.each(['안녕하세요', '선생님', '놀이터 가자', '앉아', '일어나', '놀아', '나와', '정리해', '오늘 뭐 하지'])(
    '%s에는 이름이 없다', (t) => {
      const h = parse(t, friends);
      expect([...h.names, ...h.unsure]).toEqual([]);
    });
});

describe('발음 등록', () => {
  const roster = () => readRoster(JSON.stringify({ friends }));
  it('새 발음을 더하면 그 글자로 찾는다', () => {
    const r = roster();
    expect(addHeard(r, '하늘', '아느')).toBe('added');
    expect(parse('김아느야', r.friends).names[0]).toMatchObject({ name: '하늘', how: 'heardAs' });
  });
  it('헷갈릴 글자는 넣지 않는다', () => {
    const r = roster();
    expect(addHeard(r, '솔이', '바다야')).toBe('other-friend');
    expect(addHeard(r, '솔이', '놀아')).toBe('command');
    expect(addHeard(r, '솔이', '솔이야')).toBe('known');
    expect(addHeard(r, '솔이', '소')).toBe('too-short');
    expect(r.friends.find((f) => f.name === '솔이')!.heardAs).toEqual([]);
  });
});
