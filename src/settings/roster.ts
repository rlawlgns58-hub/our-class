// 친구 명단. 이 브라우저의 localStorage에만 둔다.
import { parse } from '../voice/parser';
import type { Friend } from '../voice/names';

export interface Roster { teacherCall?: string; friends: Friend[]; [extra: string]: unknown }

const KEY = 'our-class.roster';

export const SAMPLE: Roster = {
  teacherCall: '선생님',
  friends: [
    { name: '하늘', gender: 'boy', heardAs: ['하느라', '하느리'] },
    { name: '바다', gender: 'boy', heardAs: [] },
    { name: '별이', gender: 'girl', heardAs: ['벼리'] },
    { name: '솔이', gender: 'girl', heardAs: ['소리야'] },
  ],
};

export type Gender = 'girl' | 'boy';
/** 파일에 손으로 적은 여러 표기를 받아 준다. */
export const readGender = (v: unknown): Gender | null =>
  /^(girl|female|f|여|여자|여아)$/i.test(String(v ?? '').trim()) ? 'girl' : /^(boy|male|m|남|남자|남아)$/i.test(String(v ?? '').trim()) ? 'boy' : null;

export const squash = (s: string) => s.normalize('NFC').replace(/[^가-힣]/g, '');

export function readRoster(json: string): Roster {
  const data = JSON.parse(json);
  if (!Array.isArray(data?.friends)) throw new Error('friends 목록이 없음');
  const friends: Friend[] = [];
  for (const f of data.friends) {
    const name = typeof f?.name === 'string' ? squash(f.name) : '';
    if (!name || friends.some((x) => x.name === name)) continue;
    const heardAs = Array.isArray(f.heardAs)
      ? f.heardAs.filter((h: unknown) => typeof h === 'string').map(squash).filter(Boolean)
      : [];
    friends.push({ ...f, name, heardAs, gender: readGender(f.gender ?? f['성별']) });
  }
  if (!friends.length) throw new Error('이름이 없음');
  return { ...data, friends };
}

export function loadRoster(): Roster | null {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? readRoster(saved) : null;
  } catch { return null; }
}
export function saveRoster(r: Roster): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(r)); return true; } catch { return false; }
}
export function forgetRoster() {
  try { localStorage.removeItem(KEY); } catch { /* 저장소를 못 쓰는 브라우저 */ }
}

export type AddResult = 'added' | 'known' | 'too-short' | 'too-long' | 'command' | 'other-friend';

/** 받아 적은 글자를 발음으로 더한다. 다른 친구나 명령과 헷갈릴 글자는 넣지 않는다. */
export function addHeard(roster: Roster, name: string, heard: string): AddResult {
  const text = squash(heard);
  const friend = roster.friends.find((f) => f.name === name)!;
  if (text.length < 2) return 'too-short';
  // 외자 이름은 다른 말 속에도 있는 글자라서, 정말 부른 말인지 해석기에 물어본다.
  const calls = (f: Friend, k: string) => (k.length > 1 ? text.includes(k) : parse(text, [{ ...f, name: k, heardAs: [] }]).names.length > 0);
  if ([name, ...friend.heardAs].some((k) => calls(friend, k))) return 'known';
  if (text.length > 6) return 'too-long';
  for (const f of roster.friends) {
    if (f.name === name) continue;
    if ([f.name, ...f.heardAs].some((k) => calls(f, k) || k.includes(text))) return 'other-friend';
  }
  const alone = parse(text, []);
  if (alone.actions.length || alone.everyone) return 'command';
  friend.heardAs.push(text);
  return 'added';
}
