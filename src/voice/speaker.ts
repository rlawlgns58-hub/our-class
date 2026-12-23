// 아이들 목소리. 한국어 음성이 없으면 짧은 옹알이 소리를 낸다.
import type { Sound } from '../play/music';

export class Speaker {
  private voice: SpeechSynthesisVoice | null = null;
  /** 이 시각까지는 마이크 결과를 버린다 (스피커 소리가 다시 들어온다) */
  quietUntil = 0;
  volume = 1;
  constructor(private sound: Sound) {
    const pick = () => {
      const all = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ko'));
      this.voice = all.find((v) => v.localService) ?? all[0] ?? null;
    };
    if ('speechSynthesis' in window) {
      pick();
      speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }
  get busy() { return performance.now() < this.quietUntil; }

  /** 말하는 데 걸리는 시간(초)을 돌려준다. */
  say(line: string, seed: number, shy: number): number {
    const secs = 0.45 + line.replace(/[^가-힣]/g, '').length * 0.14;
    if (this.volume <= 0) return secs;
    this.quietUntil = performance.now() + secs * 1000 + 350;
    if (this.voice) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(line);
      u.voice = this.voice;
      u.lang = 'ko-KR';
      u.pitch = 1.45 + ((seed * 0.37) % 1) * 0.5;
      u.rate = 1.12 + ((seed * 0.61) % 1) * 0.16;
      u.volume = this.volume * (1 - shy * 0.45);
      u.onend = () => { this.quietUntil = performance.now() + 300; };
      speechSynthesis.speak(u);
    } else this.sound.babble(line, seed);
    return secs;
  }
}
