// 누구를 불렀는지 찾는다.
import { hasBatchim, soundDistance, toSounds } from './hangul';

export interface Friend {
  name: string;
  call?: string;
  gender?: 'girl' | 'boy' | null;
  /** 인식기가 이 이름을 받아 적은 글자들 */
  heardAs: string[];
  [extra: string]: unknown;
}

export interface NameHit {
  name: string;
  /** 글자가 맞음 / 등록한 발음과 맞음 / 소리가 비슷함 */
  how: 'exact' | 'heardAs' | 'sound';
  /** 다른 정도. 0이면 같다. */
  distance: number;
  at: number;
}

const MAX_DISTANCE = 0.27;
/** 이만큼도 차이가 안 나면 짐작하지 않고 둘 다 돌려준다. */
const TIE = 0.07;

const TAILS_ANY = ['', '이', '랑', '이랑', '하고', '도', '이도', '한테', '이한테', '처럼', '이처럼', '이는', '이가', '이를'];

function spokenForms(friend: Friend): string[][] {
  const { name } = friend;
  const tails = [...TAILS_ANY, ...(hasBatchim(name) ? ['아', '은', '을'] : ['야', '아', '는', '가', '를'])];
  return tails.map((t) => toSounds(name + t).jamo);
}

const formCache = new Map<string, string[][]>();
function formsOf(friend: Friend): string[][] {
  let forms = formCache.get(friend.name);
  if (!forms) formCache.set(friend.name, (forms = spokenForms(friend)));
  return forms;
}

export function nameDistance(word: string, friend: Friend): number {
  const { jamo, starts } = toSounds(word);
  // 앞의 한두 글자는 성일 수 있다. 성의 받침이 이름 첫소리로 넘어간 경우도 본다.
  const cuts = new Map<number, number>([[0, 0]]);
  for (const n of [1, 2]) {
    const s = starts[n];
    if (s === undefined || starts.length - n < 2) continue;
    if (!cuts.has(s)) cuts.set(s, 0.04);
    // "바근솔": 둘째 글자의 첫소리가 성의 받침인 경우
    if (jamo[s] && !cuts.has(s + 1)) cuts.set(s + 1, 0.08);
  }
  const size = toSounds(friend.name).jamo.length;
  let best = Infinity;
  for (const [cut, extra] of cuts) {
    const part = jamo.slice(cut);
    if (part.length < 2) continue;
    for (const form of formsOf(friend)) {
      const d = soundDistance(part, form) / size;
      // 소리가 꼭 맞으면 성을 떼어 낸 값을 매기지 않는다.
      best = Math.min(best, d === 0 ? (cut ? 0.001 : 0) : d + extra);
    }
  }
  return best;
}

/** 소리가 비슷한 친구. 비슷한 정도가 같으면 여러 명이 나온다. */
export function similarFriends(word: string, friends: Friend[]): { name: string; distance: number }[] {
  if ([...word].length < 2) return [];
  const scored = friends
    .map((f) => ({ name: f.name, distance: nameDistance(word, f) }))
    .filter((s) => s.distance <= MAX_DISTANCE)
    .sort((a, b) => a.distance - b.distance);
  if (!scored.length) return [];
  if (scored[0].distance < 0.01) return scored.filter((s) => s.distance < 0.01);
  return scored.filter((s) => s.distance - scored[0].distance < TIE);
}
