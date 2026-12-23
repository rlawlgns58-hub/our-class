import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../src/play/actions';
import { parse, parseBest, TargetMemory } from '../src/voice/parser';

const friends = ['하늘', '바다', '별이', '솔이'].map((name) => ({ name, heardAs: [] }));
const ids = (t: string) => parse(t, friends).actions.map((x) => (x.negated ? '!' : '') + x.id);

describe('명령', () => {
  it.each(ACTIONS.filter((x) => !x.refuse).map((x) => [x.say, x.id]))('%s → %s', (say, id) => {
    expect(ids(say)).toEqual([id]);
    expect(ids('하늘아 ' + say)).toEqual([id]);
    expect(parse('김하늘 ' + say, friends).names.map((n) => n.name)).toEqual(['하늘']);
  });
  it.each<[string, string[]]>([
    ['앉아요', ['sit']], ['앉으세요', ['sit']], ['앉자', ['sit']], ['앉아 볼까', ['sit']], ['안자', ['sit']],
    ['하늘이 이러나', ['stand']], ['하늘이 이리 와', ['come-here']], ['바다야 나와', ['come-front']],
    ['얘들아 정리하자', ['tidy']], ['블록 정리하고 자리에 앉아', ['tidy', 'sit']],
    ['하늘아 앞에 나와서 춤춰', ['come-front', 'dance']], ['다리 쭉 벌려', ['splits']], ['다리 찢기 해 봐', ['splits']],
    ['뛰지 마', ['walk']], ['울지 마', ['no-cry']], ['앉지 마', ['!sit']], ['춤추지 마', ['!dance']],
    ['때리지 마', ['no-fight']], ['그만 따라 해', ['stop']], ['하늘이 바보', ['refuse']],
    ['오늘 뭐 하지', []], ['안녕하세요', ['greet']],
  ])('%s', (t, want) => expect(ids(t)).toEqual(want));
});

describe('누구에게', () => {
  it('전체', () => expect(parse('얘들아 춤추자', friends).everyone).toBe(true));
  it('8초 안에 부른 아이에게 이어진다', () => {
    const m = new TargetMemory();
    m.resolve(parse('하늘아', friends), 0);
    expect(m.resolve(parse('앉아', friends), 7000)).toEqual({ kind: 'kids', names: ['하늘'] });
    expect(m.resolve(parse('앉아', friends), 9000)).toEqual({ kind: 'everyone' });
  });
  it('후보 가운데 아는 이름이 든 것을 고른다', () => {
    expect(parseBest(['한 을 와', '하늘아'], friends).names[0].name).toBe('하늘');
    expect(parseBest(['바다야', '하늘아'], friends).names[0].name).toBe('바다');
  });
});

describe('따라 하기의 방향', () => {
  const m = (t: string) => { const c = parse(t, friends).clauses.find((x) => x.action.id === 'mimic')!; return [c.who, c.target]; };
  it.each<[string, unknown, string | undefined]>([
    ['솔이가 별이 따라 해', ['솔이'], '별이'], ['솔이는 별이처럼 해', ['솔이'], '별이'], ['얘들아, 별이 따라 해', 'all', '별이'],
    ['별이 따라 해', null, '별이'], ['하늘이가 바다를 따라 해', ['하늘'], '바다'], ['바다를 하늘이가 따라 해', ['하늘'], '바다'],
    ['하늘이 바다 따라 해', ['하늘'], '바다'], ['김하늘 박바다 따라 해', ['하늘'], '바다'], ['선생님 따라 해', null, 'teacher'],
    ['별이 다리 찢어! 솔이가 별이 따라 해', ['솔이'], '별이'], ['모두 하늘이 따라 해', 'all', '하늘'], ['바다가 솔이처럼 해', ['바다'], '솔이'],
  ])('%s', (t, who, target) => expect(m(t)).toEqual([who, target]));
});

describe('이어진 말', () => {
  const c = (t: string) => parse(t, friends).clauses.map((x) => [x.who, x.action.id]);
  it.each<[string, unknown[]]>([
    ['하늘아 블록 정리하고 자리에 앉아', [[['하늘'], 'tidy'], [['하늘'], 'sit']]],
    ['하늘이는 앉고 바다는 일어나', [[['하늘'], 'sit'], [['바다'], 'stand']]],
    ['앉아 하늘아', [[['하늘'], 'sit']]], ['얘들아 손 씻고 간식 먹자', [['all', 'wash-hands'], ['all', 'snack']]],
    ['뛰지 말고 걸어', [[null, 'walk'], [null, 'walk']]], ['하늘이랑 바다 손 잡아', [[['하늘', '바다'], 'hold-hands']]],
  ])('%s', (t, want) => expect(c(t)).toEqual(want));
  it('이름이 든 색은 이름이 아니다', () => expect(parse('바다 모자 하늘색으로 바꿔 줘', friends).names.map((n) => n.name)).toEqual(['바다']));
});
