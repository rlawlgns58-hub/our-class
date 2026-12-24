// 아이들 목소리. 미리 만든 아이 목소리를 먼저 쓰고, 없으면 브라우저 음성, 그것도 없으면 옹알이 소리를 낸다.
import type { Sound } from '../play/music';
import type { Gender } from '../settings/roster';
import { clip } from './clips';
import { pickLine, type Line, type Mood } from './lines';

export interface Who {
  seed: number; shy: number; gender: Gender | null;
  /** 같은 성별 가운데 몇 번째 아이인지. 서로 다른 목소리를 나눠 준다. */
  nth: number;
}
const CAST = { girl: ['g1', 'g2'], boy: ['b1', 'b2'], any: ['g1', 'b1', 'g2', 'b2'] } as const;
/** 같은 목소리를 나눠 쓰는 아이끼리 높이를 조금씩 달리한다. */
const TUNE = [1, 1.06, 0.945, 1.1, 0.91];
/** 미리 만든 소리의 크기. 소곤거림과 울음은 말소리에 이미 기분이 담겨 있다. */
const LOUD: Partial<Record<Mood, number>> = { whisper: 0.55, sleepy: 0.8, shy: 0.8, sad: 0.9 };

/** 기분에 따라 달라지는 높이, 빠르기, 크기 */
const FEEL: Record<Mood, { pitch: number; rate: number; volume: number }> = {
  joy: { pitch: 0.14, rate: 1.14, volume: 1 }, warm: { pitch: 0, rate: 1, volume: 0.9 }, proud: { pitch: 0.08, rate: 1.06, volume: 1 },
  shy: { pitch: 0.02, rate: 0.92, volume: 0.62 }, sad: { pitch: -0.1, rate: 0.84, volume: 0.75 }, cry: { pitch: 0.16, rate: 0.86, volume: 0.95 },
  surprised: { pitch: 0.24, rate: 1.18, volume: 1 }, puzzled: { pitch: 0.08, rate: 0.95, volume: 0.9 }, sleepy: { pitch: -0.14, rate: 0.76, volume: 0.65 },
  whisper: { pitch: -0.05, rate: 0.98, volume: 0.35 }, cross: { pitch: 0.04, rate: 1.12, volume: 1 },
};
const MAN = /injoon|인준|hyunsu|현수|bongjin|봉진|gookmin|국민|minsu|민수|남성|\bmale/i;
const ODD = /grandma|grandpa|rocko|할머니|할아버지/i;
/** 사람 목소리에 가까운 음성일수록 앞에 둔다. */
const rank = (v: SpeechSynthesisVoice) => (ODD.test(v.name) ? 9 : /natural|neural|premium|enhanced|프리미엄|고품질/i.test(v.name) ? 0 : /google|yuna|유나/i.test(v.name) ? 1 : 2);

export class Speaker {
  private voices: SpeechSynthesisVoice[] = [];
  /** 이 시각까지는 마이크 결과를 버린다 (스피커 소리가 다시 들어온다) */
  quietUntil = 0;
  volume = 1;
  constructor(private sound: Sound) {
    const pick = () => {
      this.voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ko')).sort((a, b) => rank(a) - rank(b));
    };
    if ('speechSynthesis' in window) {
      pick();
      speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }
  get busy() { return performance.now() < this.quietUntil; }

  private playing: { from: number; gain: GainNode }[] = [];
  private playClip(text: string, mood: Mood, who: Who): number | null {
    const { ctx } = this.sound;
    if (!ctx || ctx.state !== 'running') return null;
    const cast = CAST[who.gender ?? 'any'];
    const c = clip(cast[who.nth % cast.length], mood, text);
    if (!c) return null;
    const rate = TUNE[Math.floor(who.nth / cast.length) % TUNE.length];
    const gain = ctx.createGain();
    gain.gain.value = this.volume * (LOUD[mood] ?? 1) * (1 - who.shy * 0.25);
    gain.connect(this.sound.master!);
    // 둘까지는 함께 말해도 되지만 셋이 겹치면 가장 먼저 말한 아이가 멈춘다.
    const now = { from: performance.now(), gain };
    this.playing.push(now);
    if (this.playing.length > 2) this.playing.shift()!.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    void ctx.decodeAudioData(c.bytes).then((buffer) => {
      const s = ctx.createBufferSource();
      s.buffer = buffer;
      s.playbackRate.value = rate;
      s.connect(gain);
      s.onended = () => { gain.disconnect(); this.playing = this.playing.filter((p) => p !== now); };
      s.start();
    }, () => { this.playing = this.playing.filter((p) => p !== now); });
    return c.secs / rate;
  }

  private voiceFor(g: Gender | null) {
    const man = this.voices.find((v) => MAN.test(v.name));
    const woman = this.voices.find((v) => !MAN.test(v.name));
    return (g === 'boy' ? man ?? woman : woman ?? man) ?? null;
  }

  /** 하던 말을 부드럽게 그친다. */
  hush() {
    const now = this.sound.ctx?.currentTime ?? 0;
    this.playing.forEach((p) => p.gain.gain.setTargetAtTime(0, now, 0.06));
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    this.quietUntil = Math.min(this.quietUntil, performance.now() + 300);
  }

  /** 말하는 데 걸리는 시간(초)을 돌려준다. */
  say(line: Line, who: Who, teacher = '선생님'): number {
    const { text, mood } = pickLine(line, teacher === '선생님' ? undefined : /선생님/);
    const words = teacher === '선생님' ? text : text.replaceAll('선생님', teacher);
    const clipped = this.volume > 0 && words === text ? this.playClip(text, mood, who) : null;
    if (clipped !== null) {
      this.quietUntil = Math.max(this.quietUntil, performance.now() + clipped * 1000 + 350);
      return clipped;
    }
    const feel = FEEL[mood];
    const secs = 0.45 + (words.replace(/[^가-힣]/g, '').length * 0.15) / feel.rate;
    if (this.volume <= 0) return secs;
    this.quietUntil = performance.now() + secs * 1000 + 350;
    const voice = this.voiceFor(who.gender);
    if (voice) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(words);
      u.voice = voice;
      u.lang = 'ko-KR';
      const base = who.gender === 'boy' ? (MAN.test(voice.name) ? 1.62 : 1.24) : who.gender === 'girl' ? 1.6 : 1.42;
      u.pitch = Math.min(2, base + ((who.seed * 0.37) % 1) * 0.18 + feel.pitch);
      u.rate = feel.rate * (0.96 + ((who.seed * 0.61) % 1) * 0.1);
      u.volume = this.volume * feel.volume * (1 - who.shy * 0.3);
      u.onend = () => { this.quietUntil = performance.now() + 300; };
      speechSynthesis.speak(u);
    } else this.sound.babble(words, who.seed);
    return secs;
  }
}
