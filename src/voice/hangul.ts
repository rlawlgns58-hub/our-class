// 한글을 소리 단위로 풀고, 두 소리가 얼마나 다른지 잰다.

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

const VOWELS = new Set(JUNG);
/** 받침 ㅇ. 소리 없는 첫소리 ㅇ과 구분한다. */
const NG = 'ŋ';

const SAME_VOWEL: Record<string, string> = { ㅔ: 'ㅐ', ㅖ: 'ㅒ', ㅚ: 'ㅙ', ㅞ: 'ㅙ' };
const SPLIT: Record<string, string> = {
  ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ',
  ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹ', ㅄ: 'ㅂㅅ',
};
/** 뒤에 모음이 오지 않을 때 나는 받침 소리 */
const CLOSED: Record<string, string> = {
  ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ', ㅍ: 'ㅂ',
};

export const isHangul = (ch: string) => ch >= '가' && ch <= '힣';

export function hasBatchim(word: string): boolean {
  const last = word.at(-1);
  return !!last && isHangul(last) && (last.charCodeAt(0) - 0xac00) % 28 !== 0;
}

export interface Sounds {
  /** 소리 나는 순서대로 늘어놓은 자모 */
  jamo: string[];
  /** 글자마다 자모가 시작되는 자리 */
  starts: number[];
}

/**
 * 받침이 뒤 글자로 넘어가도 같은 결과가 나오게 푼다.
 * 예: "은솔이"와 "은소리", "박은솔"과 "바근솔"은 결과가 같다.
 */
export function toSounds(word: string): Sounds {
  const jamo: string[] = [];
  const starts: number[] = [];
  const chars = [...word].filter(isHangul);
  chars.forEach((ch, i) => {
    const code = ch.charCodeAt(0) - 0xac00;
    const cho = CHO[Math.floor(code / 588)];
    const jung = JUNG[Math.floor((code % 588) / 28)];
    const jong = JONG[code % 28];
    starts.push(jamo.length);
    if (cho !== 'ㅇ') jamo.push(cho);
    jamo.push(SAME_VOWEL[jung] ?? jung);
    if (!jong) return;
    const next = chars[i + 1];
    const vowelNext =
      !!next && CHO[Math.floor((next.charCodeAt(0) - 0xac00) / 588)] === 'ㅇ';
    if (jong === 'ㅇ') jamo.push(NG);
    else if (vowelNext) jamo.push(...(SPLIT[jong] ?? jong));
    else {
      const first = (SPLIT[jong] ?? jong)[0];
      jamo.push(CLOSED[first] ?? first);
    }
  });
  return { jamo, starts };
}

const pairs = (list: string) => {
  const set = new Set<string>();
  for (const [a, b] of list.split(' ')) set.add(a + b).add(b + a);
  return set;
};
// 아이들이 자주 바꿔 내는 소리와 인식기가 자주 헷갈리는 소리
const CLOSE_CONSONANTS = pairs(
  'ㄱㄲ ㄱㅋ ㄲㅋ ㄷㄸ ㄷㅌ ㄸㅌ ㅂㅃ ㅂㅍ ㅃㅍ ㅅㅆ ㅈㅉ ㅈㅊ ㅉㅊ ㅅㅈ ㅅㅊ ㅅㅌ ㅅㄷ ㅆㄸ ㅈㄷ ㅊㅌ ㄹㄴ ㄹㄷ ㄴㄷ ㅎㅋ ㅎㅌ ㅎㅍ ㄴㅁ ㄴŋ ㅁŋ ㅁㅂ',
);
const CLOSE_VOWELS = pairs(
  'ㅏㅑ ㅓㅕ ㅗㅛ ㅜㅠ ㅓㅗ ㅕㅛ ㅜㅡ ㅠㅡ ㅗㅜ ㅛㅠ ㅐㅒ ㅐㅣ ㅢㅣ ㅢㅡ ㅟㅣ ㅡㅓ ㅘㅏ ㅝㅓ ㅝㅗ ㅝㅜ ㅙㅐ ㅏㅓ ㅕㅠ',
);

function swapCost(a: string, b: string): number {
  if (a === b) return 0;
  if (VOWELS.has(a) !== VOWELS.has(b)) return 1.6;
  if (VOWELS.has(a)) return CLOSE_VOWELS.has(a + b) ? 0.45 : 1;
  return CLOSE_CONSONANTS.has(a + b) ? 0.45 : 1;
}
const dropCost = (a: string) => (a === 'ㅎ' || a === NG ? 0.5 : a === 'ㅡ' ? 0.6 : 0.9);

/** 두 소리 열의 다른 정도. 0이면 소리가 같다. */
export function soundDistance(a: string[], b: string[]): number {
  let row = [0];
  for (const y of b) row.push(row.at(-1)! + dropCost(y));
  for (const x of a) {
    const next = [row[0] + dropCost(x)];
    b.forEach((y, j) => {
      next.push(
        Math.min(row[j] + swapCost(x, y), row[j + 1] + dropCost(x), next[j] + dropCost(y)),
      );
    });
    row = next;
  }
  return row.at(-1)!;
}
