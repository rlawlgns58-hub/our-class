// 코드로 만든 짧은 창작곡 3개와 효과음. 박자를 정확히 알 수 있다.
export type SongId = 'fun' | 'breeze' | 'march';
interface Song { bpm: number; lead: string; bass: string; chords: string; lull?: boolean; drums: string }

// 한 칸이 반 박자. '-'는 이어서, '.'은 쉼. 모두 여덟 마디(64칸).
export const SONGS: Record<SongId, Song> = {
  fun: {
    bpm: 124,
    lead: 'E5 G5 G5 E5 A5 G5 E5 - F5 A5 A5 F5 G5 - . . E5 G5 G5 E5 C6 B5 A5 G5 F5 E5 D5 F5 E5 - . . ' +
      'A5 A5 . A5 G5 E5 G5 - F5 F5 . F5 E5 C5 E5 - D5 E5 F5 G5 A5 B5 C6 A5 G5 - G5 - C6 - . .',
    bass: 'C3 . G3 . C3 . G3 . F3 . C3 . G2 . G3 . C3 . G3 . A2 . E3 . F3 . G2 . C3 . G3 . ' +
      'F3 . C3 . C3 . G3 . D3 . A2 . A2 . E3 . D3 . D3 . F3 . F3 . G2 . G3 . C3 . C3 .',
    chords: 'C F C G F Am Dm G', drums: 'k.h.s.h.k.k.s.h.',
  },
  breeze: {
    bpm: 88, lull: true,
    lead: 'G5 - - D5 E5 - D5 - B4 - D5 - G4 - - - A4 - B4 - C5 - E5 - D5 - - - - - . . ' +
      'G5 - - D5 E5 - G5 - A5 - G5 - E5 - - - D5 - E5 - C5 - A4 - G4 - - - - - . .',
    bass: 'G2 - - - D3 - - - E3 - - - B2 - - - C3 - - - C3 - - - D3 - - - D3 - - - ' +
      'G2 - - - B2 - - - C3 - - - C3 - - - A2 - - - D3 - - - G2 - - - G2 - - -',
    chords: 'G Em C D G C Am G', drums: 'h...h...h...h...',
  },
  march: {
    bpm: 112,
    lead: 'F5 - C5 C5 F5 - A5 - C6 - A5 F5 G5 - - . G5 - C5 C5 G5 - A#5 - A5 G5 F5 E5 F5 - - . ' +
      'D5 - D5 F5 A5 - F5 - C5 - C5 F5 A5 - - . A#5 - G5 G5 A5 - F5 F5 G5 A5 G5 E5 F5 - F5 .',
    bass: 'F2 . C3 . F2 . C3 . F2 . C3 . C3 . G2 . C3 . G2 . C3 . G2 . C3 . C3 . F2 . C3 . ' +
      'A#2 . F2 . A#2 . F2 . F2 . C3 . F2 . C3 . A#2 . G2 . F2 . C3 . C3 . C3 . F2 . F2 .',
    chords: 'F F C F A# F A# C', drums: 'k.s.k.ssk.s.k.s.',
  },
};
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const hz = (n: string) => 440 * 2 ** ((NOTES.indexOf(n.slice(0, -1)) + 12 * +n.at(-1)! - 57) / 12);
const parseSong = (s: Song) => ({ lead: s.lead.split(/\s+/), bass: s.bass.split(/\s+/), chords: s.chords.split(' ') });

export class Sound {
  ctx: AudioContext | null = null;
  master: DynamicsCompressorNode | null = null;
  private music!: GainNode;
  private noise!: AudioBuffer;
  song: SongId | null = null;
  paused = false;
  rate = 1;
  musicVolume = 0.5;
  effectVolume = 0.8;
  private ducked = false;
  private anchorBeat = 0;
  private anchorTime = 0;
  private nextCell = 0;

  /** 손으로 누른 순간에 불러야 소리가 켜진다. */
  unlock() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try {
      const ctx = new AudioContext();
      this.master = ctx.createDynamicsCompressor();
      this.master.connect(ctx.destination);
      this.music = ctx.createGain();
      this.music.connect(this.master);
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const beat = this.beat;
      this.ctx = ctx;
      this.anchorBeat = beat;
      this.anchorTime = this.time;
      this.level();
      void ctx.resume();
    } catch { this.ctx = null; }
  }
  private get time() { return this.ctx && this.ctx.state === 'running' ? this.ctx.currentTime : performance.now() / 1000; }
  private wasRunning = false;
  /** 박자. 소리가 꺼져 있어도 흐른다. */
  get beat(): number {
    const running = !!this.ctx && this.ctx.state === 'running';
    if (running !== this.wasRunning) {
      // 시계가 바뀌어도 박자는 이어지게 한다.
      this.wasRunning = running;
      this.anchorBeat = this.lastBeat;
      this.anchorTime = this.time;
    }
    if (!this.song || this.paused) return this.anchorBeat;
    this.lastBeat = this.anchorBeat + ((this.time - this.anchorTime) * SONGS[this.song].bpm * this.rate) / 60;
    return this.lastBeat;
  }
  private lastBeat = 0;
  private anchor(beat: number) { this.anchorBeat = this.lastBeat = beat; this.anchorTime = this.time; }

  play(song: SongId) {
    this.song = song;
    this.paused = false;
    this.rate = 1;
    this.anchor(0);
    this.nextCell = 0;
    this.level();
  }
  stop() { this.anchor(this.beat); this.song = null; this.paused = false; if (this.ctx) this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); }
  pause() { const b = this.beat; this.anchor(b); this.paused = true; if (this.ctx) this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01); }
  resume() { if (!this.paused) return; this.paused = false; this.anchor(this.anchorBeat); this.nextCell = Math.ceil(this.anchorBeat * 2); this.level(); }
  setRate(r: number) { const b = this.beat; this.anchor(b); this.rate = Math.min(1.5, Math.max(0.6, r)); }
  /** 말소리가 들리면 음악을 줄인다. */
  duck(on: boolean) { if (on !== this.ducked) { this.ducked = on; this.level(); } }
  level() {
    if (!this.ctx) return;
    this.master!.threshold.value = -14;
    this.music.gain.setTargetAtTime(!this.song || this.paused ? 0 : this.musicVolume * (this.ducked ? 0.18 : 0.75), this.ctx.currentTime, 0.06);
  }

  /** 매 프레임 부른다. 조금 앞의 음을 미리 예약한다. */
  update() {
    const beat = this.beat;
    if (!this.ctx || this.ctx.state !== 'running' || !this.song || this.paused) return;
    const s = SONGS[this.song];
    const p = (this.parsed[this.song] ??= parseSong(s));
    const per = 60 / (s.bpm * this.rate);
    while (this.nextCell / 2 < beat + 0.2 / per) {
      const cell = this.nextCell++;
      const at = this.ctx.currentTime + (cell / 2 - beat) * per;
      if (at < this.ctx.currentTime - 0.05) continue;
      const i = cell % 64;
      const hold = (row: string[]) => { let n = 1; while (row[(i + n) % 64] === '-') n++; return n; };
      const l = p.lead[i];
      if (l !== '-' && l !== '.') { this.tone(hz(l), at, hold(p.lead) * per * 0.5, 0.2, s.lull ? 'sine' : 'triangle', this.music); this.tone(hz(l) * 2, at, 0.12, s.lull ? 0.05 : 0.07, 'sine', this.music); }
      const b = p.bass[i];
      if (b !== '-' && b !== '.') this.tone(hz(b), at, hold(p.bass) * per * 0.5, 0.26, 'triangle', this.music);
      if (i % 2 === (s.lull ? 0 : 1)) for (const f of chord(p.chords[Math.floor(i / 8)])) this.tone(f, at, per * 0.4, 0.045, s.lull ? 'sine' : 'square', this.music);
      const d = s.drums[i % 16];
      if (d === 'k') this.kick(at); else if (d === 's') this.hit(at, 0.12, 1800, 0.22); else if (d === 'h') this.hit(at, 0.04, 7000, s.lull ? 0.04 : 0.09);
    }
  }
  private parsed: Partial<Record<SongId, ReturnType<typeof parseSong>>> = {};

  private tone(f: number, at: number, len: number, vol: number, type: OscillatorType, out: AudioNode, to?: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, Math.max(at, c.currentTime));
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    const start = Math.max(at, c.currentTime);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, start + len + 0.08);
    o.connect(g).connect(out);
    o.start(start);
    o.stop(start + len + 0.1);
  }
  private kick(at: number) { this.tone(130, at, 0.12, 0.5, 'sine', this.music, 45); }
  private hit(at: number, len: number, freq: number, vol: number, out: AudioNode = this.music) {
    const c = this.ctx!;
    const start = Math.max(at, c.currentTime);
    const n = c.createBufferSource();
    n.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + len);
    n.connect(f).connect(g).connect(out);
    n.start(start); n.stop(start + len + 0.02);
  }

  effect(id: 'pop' | 'tada' | 'crash' | 'splash' | 'chime' | 'swish' | 'sneeze' | 'clap' | 'freeze' | 'bell' | 'drop') {
    if (!this.ctx || this.ctx.state !== 'running' || !this.effectVolume) return;
    const t = this.ctx.currentTime;
    const v = this.effectVolume;
    const out = this.master!;
    const seq = (ns: string[], gap: number, len: number, vol: number, type: OscillatorType = 'triangle') => ns.forEach((n, i) => this.tone(hz(n), t + i * gap, len, vol * v, type, out));
    if (id === 'pop') this.tone(420, t, 0.08, 0.16 * v, 'sine', out, 840);
    else if (id === 'tada') seq(['C5', 'E5', 'G5', 'C6'], 0.07, 0.25, 0.16);
    else if (id === 'chime') seq(['E6', 'C6'], 0.12, 0.35, 0.12, 'sine');
    else if (id === 'bell') seq(['G5', 'E5', 'G5', 'C6'], 0.16, 0.4, 0.14, 'sine');
    else if (id === 'freeze') seq(['C7', 'G6', 'E6'], 0.05, 0.3, 0.1, 'sine');
    else if (id === 'crash') for (let i = 0; i < 6; i++) { this.tone(260 - i * 18, t + i * 0.055, 0.05, 0.2 * v, 'square', out, 120); this.hit(t + i * 0.055, 0.05, 1200, 0.12 * v, out); }
    else if (id === 'drop') this.tone(300, t, 0.07, 0.22 * v, 'triangle', out, 140);
    else if (id === 'splash') this.hit(t, 0.3, 900, 0.16 * v, out);
    else if (id === 'swish') this.hit(t, 0.22, 3000, 0.1 * v, out);
    else if (id === 'sneeze') { this.hit(t, 0.18, 1500, 0.22 * v, out); this.tone(620, t, 0.14, 0.1 * v, 'sawtooth', out, 300); }
    else if (id === 'clap') for (let i = 0; i < 8; i++) this.hit(t + i * 0.13 + Math.random() * 0.05, 0.05, 1400, 0.13 * v, out);
  }
  babble(line: string, seed: number) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const n = Math.min(9, line.replace(/[^가-힣]/g, '').length);
    const base = 380 + ((seed * 47) % 160);
    for (let i = 0; i < n; i++) this.tone(base * (1 + ((line.charCodeAt(i) || 0) % 7) * 0.04), this.ctx.currentTime + i * 0.125, 0.07, 0.13 * this.effectVolume, 'triangle', this.master!, base * 1.12);
  }
}
const CHORDS: Record<string, [string, string, string]> = { C: ['C4', 'E4', 'G4'], F: ['F4', 'A4', 'C5'], G: ['G4', 'B4', 'D5'], Am: ['A4', 'C5', 'E5'], Dm: ['D4', 'F4', 'A4'], Em: ['E4', 'G4', 'B4'], D: ['D4', 'F#4', 'A4'], 'A#': ['A#4', 'D5', 'F5'] };
const chord = (n: string) => CHORDS[n].map(hz);
