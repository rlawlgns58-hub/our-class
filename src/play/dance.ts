// 춤. 박자에 맞추고, 여덟 박마다 동작이 바뀐다.
import { SOLO_MOVES } from '../kids/animations';
import type { Kid, Ride, Step } from '../kids/kid';
import type { Sound, SongId } from './music';

const BY_ACTION: Record<string, string> = { spin: 'spin', 'dance-rabbit': 'rabbit', 'dance-robot': 'robot', 'dance-train': 'train', 'dance-circle': 'circle', clap: 'clap' };
export const DANCE_ACTIONS = new Set(['dance', 'music-on', 'spin', 'dance-rabbit', 'dance-robot', 'dance-train', 'dance-circle']);

export class Dance {
  dancers: Kid[] = [];
  /** 말로 정한 동작 */
  private called: { move: string; until: number } | null = null;
  private songs: SongId[] = ['fun', 'march', 'breeze'];
  private nextSong = 0;
  solo = false;
  constructor(private sound: Sound) {}
  get on() { return this.dancers.length > 0; }

  start(kids: Kid[], action: string, solo: boolean) {
    if (!this.sound.song || !this.on) {
      this.sound.play(solo ? 'fun' : this.songs[this.nextSong++ % 3]);
      this.called = null;
    }
    this.sound.resume();
    this.solo = solo;
    for (const k of kids) if (!this.dancers.includes(k)) this.dancers.push(k);
    this.call(action);
  }
  /** "토끼 춤 춰" */
  call(action: string) {
    const move = BY_ACTION[action];
    if (move) this.called = { move, until: this.sound.beat + 16 };
  }
  leave(k: Kid) { this.dancers = this.dancers.filter((d) => d !== k); if (!this.on) this.sound.stop(); }
  stop(): Kid[] {
    const all = this.dancers;
    this.dancers = [];
    this.called = null;
    this.sound.stop();
    return all;
  }

  step(kid: Kid): Step {
    return { anim: 'move:bounce', secs: Infinity, face: 'joy', ride: () => this.ride(kid), until: () => !this.dancers.includes(kid) };
  }

  private pick(kid: Kid, bar: number, deep = true): string {
    const n = (bar * 7919 + kid.id * 104729 + bar * kid.id * 31) >>> 0;
    const i = this.dancers.indexOf(kid);
    // 가끔 옆 친구 동작을 따라 한다.
    if (deep && i > 0 && n % 4 === 0) return this.pick(this.dancers[i - 1], bar, false);
    if (n % 3 === 0) return SOLO_MOVES[kid.id % SOLO_MOVES.length];
    return SOLO_MOVES[n % SOLO_MOVES.length];
  }

  private ride(kid: Kid): Ride {
    const beat = this.sound.beat;
    if (this.called && beat >= this.called.until) this.called = null;
    const n = this.dancers.length;
    const block = Math.floor(beat / 16);
    let move = this.called?.move ?? this.pick(kid, Math.floor(beat / 8));
    // 여럿이면 가끔 다 같이 둥글게 돌거나 기차놀이를 한다.
    if (!this.called && n >= 4 && block % 5 === 3) move = block % 2 ? 'circle' : 'train';
    const home = kid.homeSpot ?? { x: kid.x, z: kid.z };
    let x = home.x, z = home.z, yaw: number | undefined;
    if (move === 'circle' || move === 'train') {
      const i = this.dancers.indexOf(kid);
      const gap = move === 'circle' ? 0.78 : 0.62;
      const r = Math.max(1.0, (n * gap) / (Math.PI * 2));
      const a = (move === 'circle' ? (i / n) * Math.PI * 2 : (-i * gap) / r) + beat * (move === 'circle' ? 0.14 : 0.24);
      const stretch = r > 1.7 ? 1.25 : 1;
      x = Math.sin(a) * r * stretch;
      z = 1.3 + Math.cos(a) * r / stretch;
      yaw = move === 'circle' ? a + Math.PI : a + Math.PI / 2;
    }
    const d = Math.hypot(x - kid.x, z - kid.z);
    const k = d > 0.05 ? Math.min(1, 0.05 / d + (d > 0.4 ? 0 : 0.05)) : 1;
    return { x: kid.x + (x - kid.x) * k, z: kid.z + (z - kid.z) * k, yaw, anim: `move:${move}` };
  }
}
