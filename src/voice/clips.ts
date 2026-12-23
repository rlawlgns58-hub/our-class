// 미리 만든 아이 목소리 모음. 목소리마다 mp3 조각을 한 줄로 이어 붙인 파일이 하나씩 있다.
// 만드는 법은 tools/voices/README.md
import b1 from './clips/b1.bin?inline';
import b2 from './clips/b2.bin?inline';
import g1 from './clips/g1.bin?inline';
import g2 from './clips/g2.bin?inline';
import index from './clips/index.json';
import type { Mood } from './lines';

export type VoiceId = 'g1' | 'g2' | 'b1' | 'b2';
const FILES: Record<VoiceId, string> = { g1, g2, b1, b2 };
const open = new Map<VoiceId, Uint8Array>();
/** [시작 바이트, 길이, 초] */
const table = index as unknown as Record<VoiceId, Record<string, [number, number, number]>>;

function bytesOf(v: VoiceId): Uint8Array {
  let b = open.get(v);
  if (!b) {
    // 올린 곳에 따라 data: 주소를 fetch하지 못해서 직접 푼다.
    const raw = atob(FILES[v].slice(FILES[v].indexOf(',') + 1));
    b = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
    open.set(v, b);
  }
  return b;
}
export function clip(v: VoiceId, mood: Mood, text: string): { bytes: ArrayBuffer; secs: number } | null {
  const at = table[v]?.[`${mood}|${text}`];
  if (!at) return null;
  return { bytes: bytesOf(v).slice(at[0], at[0] + at[1]).buffer as ArrayBuffer, secs: at[2] };
}
