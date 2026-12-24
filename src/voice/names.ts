// 누구를 불렀는지 찾는다.
import { hasBatchim, soundDistance, toSounds } from './hangul';

export interface Friend {
  name: string;
  /** 성. 외자 이름을 성까지 붙여 부를 때 쓴다. */
  family?: string;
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

function spokenForms(name: string): string[][] {
  const tails = [...TAILS_ANY, ...(hasBatchim(name) ? ['아', '은', '을'] : ['야', '아', '는', '가', '를'])];
  return tails.map((t) => toSounds(name + t).jamo);
}

const SURNAMES = new Set('김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반라왕금옥육인맹제모탁국어은편용예경봉사부');
const LONG_SURNAMES = new Set(['남궁', '황보', '선우', '제갈', '독고', '사공', '서문']);
export const isSurname = (w: string) => SURNAMES.has(w) || LONG_SURNAMES.has(w);
/** 이름의 첫 글자로는 거의 쓰지 않아서 성이라고 보아도 되는 글자 */
const ONLY_SURNAME = /^(?:[김박최곽황권홍백허류][가-힣]|노(?![을아라엘리])[가-힣])$/;

/** 부를 때 쓰는 이름. "김솔"이라고 적었으면 "솔"로도 부른다. */
export function callNames(friend: Friend, friends: Friend[]): string[] {
  const short = friend.name.slice(1);
  const clash = () => friends.some((f) => f !== friend && (f.name === short || (ONLY_SURNAME.test(f.name) && f.name.slice(1) === short)));
  return ONLY_SURNAME.test(friend.name) && !clash() ? [friend.name, short] : [friend.name];
}

/** 외자 이름 뒤에 올 수 있는 토씨. 한 글자는 다른 말 속에도 흔해서 뒤까지 맞아야 이름으로 본다. */
export const ONE_TAIL = '(?:이?(?:랑|하고|한테|에게|처럼|도|만|부터|가|는|를|야|의)|아|이|은|을|와|과|님)?';
/** 성과 외자 이름처럼 생겼지만 다른 말 */
const PLAIN_WORDS = new Set(
  ('우리 오리 고기 여기 소리 우유 오이 공주 모자 문제 지구 사자 사슴 사이 기차 전화 하나 이제 이거 이리 이쪽 이름 이불 이상 이번 이빨 조금 지금 방금 오늘 주사 소방 반지 ' +
    '장화 신발 양말 손발 연필 인형 방석 안경 나무 나비 노래 노랑 도장 마음 모래 문어 배추 사과 상어 선물 성격 안전 안녕 여름 여우 용기 유리 은행 인사 임금 장난 전기 전부 정말 ' +
    '조용 조심 주인 진짜 차례 천사 추석 표정 하늘 한글 한번 한명 한줄 지도 기분 기린 나중 도서 도마 마당 마루 모양 모기 모두 반찬 방울 배꼽 변기 봉지 부엌 사탕 서로 석류 선생 ' +
    '설날 소풍 소파 손님 신호 안돼 안아 양파 어디 어제 연기 연습 예뻐 오빠 오전 오후 원래 위로 유치 이모 인제 제일 주말 지붕 진주 차도 채소 천천 하지 한참 한테 현관 구두 구름 국수 ' +
    '남자 여자 노인 라면 고무 고양 공기 공룡 공원 금방 길이 나이 도로 명절 방학 부자 사람 사랑 서울 선반 시소 심장 아이 안개 양치 오징 우산 유모 은하 전등 정리 제주 조개 주먹 주스').split(' '),
);
/** 이름이 아니라 꾸미거나 세는 말로 더 자주 쓰는 한 글자. 혼자 있거나 토씨가 붙어야 이름으로 본다. */
const PLAIN_LETTERS = new Set([...'안못다한두세네더잘꼭좀또왜뭐이그저내제첫새온']);

/** 띄어 쓴 한 낱말이 외자 이름을 부른 말이면 이름이 시작되는 자리, 아니면 -1. after는 바로 뒤에 붙은 말이 명령인지 본다. */
export function oneLetterAt(word: string, key: string, alone: boolean, after: (from: number) => boolean): number {
  if (PLAIN_WORDS.has(word) || PLAIN_WORDS.has(word.slice(0, 2))) return -1;
  for (let at = 0; at <= 2; at++) {
    if (word[at] !== key || (at && !isSurname(word.slice(0, at)))) continue;
    const rest = word.slice(at + 1);
    if (!rest) return !at && !alone && PLAIN_LETTERS.has(key) ? -1 : at;
    if (new RegExp(`^${ONE_TAIL}$`).test(rest)) return at;
    // "솔아앉아"처럼 붙여 적힌 경우
    const tail = rest.match(/^(?:이?야|아|이?가|이?는|이?랑|이)/);
    if (tail && after(at + 1 + tail[0].length)) return at;
  }
  return -1;
}

const formCache = new Map<string, string[][]>();
function formsOf(name: string): string[][] {
  let forms = formCache.get(name);
  if (!forms) formCache.set(name, (forms = spokenForms(name)));
  return forms;
}

/** 외자는 소리가 짧아서 거의 같을 때만 그 이름으로 본다. */
function oneLetterDistance(word: string, name: string, family?: string): number {
  if (PLAIN_WORDS.has(word)) return Infinity;
  const size = toSounds(name).jamo.length;
  // 아는 성이면 믿고, 모르는 성이면 이름 끝 글자가 같은 다른 친구일 수도 있다고 본다.
  const words: [string, number][] = [[word, 0]];
  for (const n of [1, 2]) { const s = word.slice(0, n); if (isSurname(s) && word.length - n > 1) words.push([word.slice(n), s === family ? 0.001 : family ? 0.08 : 0.04]); }
  let best = Infinity;
  words.forEach(([w, cut]) => {
    const { jamo } = toSounds(w);
    for (const form of formsOf(name).slice(1)) {
      const d = soundDistance(jamo, form);
      if (d === 0) best = Math.min(best, cut);
      else if (size >= 3 && d / size <= 0.16) best = Math.min(best, d / size + cut);
    }
  });
  return best;
}

export function nameDistance(word: string, name: string, family?: string): number {
  if (name.length === 1) return oneLetterDistance(word, name, family);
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
  const size = toSounds(name).jamo.length;
  let best = Infinity;
  for (const [cut, extra] of cuts) {
    const part = jamo.slice(cut);
    if (part.length < 2) continue;
    for (const form of formsOf(name)) {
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
    .map((f) => ({ name: f.name, distance: Math.min(...callNames(f, friends).map((n) => nameDistance(word, n, f.family ?? (f.name.length > n.length ? f.name[0] : undefined)))) }))
    .filter((s) => s.distance <= MAX_DISTANCE)
    .sort((a, b) => a.distance - b.distance);
  if (!scored.length) return [];
  if (scored[0].distance < 0.01) return scored.filter((s) => s.distance < 0.01);
  return scored.filter((s) => s.distance - scored[0].distance < TIE);
}
