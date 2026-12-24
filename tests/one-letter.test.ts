// 한 글자 이름. 다른 말 속의 같은 글자와 헷갈리지 않아야 한다.
import { describe, expect, it } from 'vitest';
import { addHeard, readRoster } from '../src/settings/roster';
import { ACTIONS } from '../src/play/actions';
import { parse } from '../src/voice/parser';
import type { Friend } from '../src/voice/names';

const f = (name: string, extra: Partial<Friend> = {}): Friend => ({ name, heardAs: [], ...extra });
const said = (t: string, friends: Friend[]) => { const h = parse(t, friends); return `${h.names.map((n) => n.name)}:${h.actions.map((a) => a.id)}`; };

describe('외자 이름', () => {
  const friends = [f('하늘'), f('바다'), f('솔', { family: '김' }), f('은솔')];
  it.each([
    ['솔아 앉아', '솔:sit'], ['솔이 앉아', '솔:sit'], ['솔 앉아', '솔:sit'], ['솔아앉아', '솔:sit'], ['김솔 앉아', '솔:sit'], ['김솔아 앉아', '솔:sit'],
    ['김 솔아 앉아', '솔:sit'], ['김솔이 춤춰', '솔:dance'], ['소라 앉아', '솔:sit'], ['김소라 앉아', '솔:sit'], ['설아 앉아', '솔:sit'],
    ['솔아', '솔:'], ['솔', '솔:'], ['솔이가 앞으로 나와', '솔:come-front'], ['솔이랑 하늘이 앉아', '솔,하늘:sit'], ['앉아 솔아', '솔:sit'],
    ['은솔아 앉아', '은솔:sit'], ['박은솔 앉아', '은솔:sit'], ['은솔이 춤춰', '은솔:dance'], ['은솔이랑 솔이 앉아', '은솔,솔:sit'],
  ])('%s → %s', (t, want) => expect(said(t, friends)).toBe(want));
  it('다른 말 속의 같은 글자는 이름이 아니다', () => {
    expect(said('솔직하게 앉아', friends)).toBe(':sit');
    expect(said('손 들어', [f('손'), f('하늘')])).toBe(':hand-up');
    expect(said('우리 앉아', [f('리')])).toBe(':sit');
    expect(said('줄 서', [f('줄')])).toBe(':line-up');
    for (const a of ACTIONS) expect(said(a.say, friends), a.say).toBe(said(a.say, [f('하늘')]));
  });
  it('이름 끝 글자가 같은 친구를 잘못 받아 적어도 외자 친구로 짐작하지 않는다', () => {
    expect(parse('윤솔아 앉아', friends).names.map((n) => n.name)).not.toEqual(['솔']);
  });
  it('성까지 이름 칸에 적었어도 이름만으로 알아듣는다', () => {
    const full = [f('하늘'), f('김솔')];
    for (const t of ['솔아 앉아', '김솔 앉아', '김솔아 앉아', '김 솔아 앉아', '솔이 앉아']) expect(said(t, full)).toBe('김솔:sit');
    expect(said('하늘아 앉아', full)).toBe('하늘:sit');
  });
  it('이름이 옷이나 색 이름으로 읽히지 않는다', () => {
    expect(parse('별아 공주 옷 입어', [f('별')]).clauses[0].words).not.toContain('별');
  });
  it('명단에서 성을 읽고, 발음을 더할 수 있다', () => {
    const r = readRoster('{"friends":[{"name":"솔","family":"김"}]}');
    expect(r.friends[0].family).toBe('김');
    expect(addHeard(r, '솔', '솔아')).toBe('known');
    expect(addHeard(r, '솔', '서랍')).toBe('added');
  });
});
