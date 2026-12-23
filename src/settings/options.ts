// 부모 설정값. 이 브라우저에만 저장한다.
export interface Options {
  typing: boolean; music: number; effects: number; voice: number; mischief: boolean;
  /** 끈 돌발상황 */
  off: string[];
  /** 말소리가 브라우저 회사 서버로 간다는 안내를 읽음 */
  noticed: boolean;
  /** 시작할 때 마이크를 켤지. 마이크 단추를 누른 대로 기억한다. */
  mic: boolean;
}
const KEY = 'our-class.options';
const DEFAULT: Options = { typing: false, music: 0.5, effects: 0.8, voice: 1, mischief: true, off: [], noticed: false, mic: false };
export function loadOptions(): Options {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULT }; }
}
export function saveOptions(o: Options) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* 저장소를 못 쓰는 브라우저 */ } }
