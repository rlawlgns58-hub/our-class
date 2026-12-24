// 마이크. 브라우저 음성 인식(ko-KR)을 쓰고, 끊기면 바로 다시 듣는다. 녹음은 남기지 않는다.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type EarState = 'off' | 'starting' | 'on' | 'blocked' | 'unsupported' | 'no-mic' | 'network';
export type LocalState = 'unknown' | 'ready' | 'downloadable' | 'none';

const Recognition: any = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
const LANG = 'ko-KR';
/** 갤럭시탭의 크롬은 큰 화면에서 자기를 데스크톱 리눅스라고 소개하기도 한다. */
const ANDROID = /Android/i.test(navigator.userAgent) || (/Linux/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export class Listener {
  state: EarState = Recognition ? 'off' : 'unsupported';
  /** 말소리를 기기 안에서 글자로 바꿀 수 있는지 */
  local: LocalState = 'unknown';
  onstate: (s: EarState) => void = () => {};
  onheard: (candidates: string[], final: boolean) => void = () => {};
  onspeech: (on: boolean) => void = () => {};
  /** 아이들이 말하는 동안 들어온 결과는 버린다. */
  ignore: () => boolean = () => false;
  hints: string[] = [];
  private rec: any = null;
  private wanted = false;
  private fails = 0;
  private useHints = true;
  private pending: string[] | null = null;
  private once = false;

  static get supported() { return !!Recognition; }

  async checkLocal(): Promise<LocalState> {
    try {
      if (!Recognition?.available) return (this.local = 'none');
      const s = await Recognition.available({ langs: [LANG], processLocally: true });
      this.local = s === 'available' ? 'ready' : s === 'downloadable' || s === 'downloading' ? 'downloadable' : 'none';
    } catch { this.local = 'none'; }
    return this.local;
  }
  async installLocal(): Promise<boolean> {
    try { const ok = await Recognition.install({ langs: [LANG], processLocally: true }); await this.checkLocal(); return !!ok; } catch { return false; }
  }

  /** once면 한마디만 듣고 멈춘다 (발음 등록, 시험). */
  start(once = false) {
    if (!Recognition) return;
    this.once = once;
    this.wanted = true;
    this.fails = 0;
    this.open();
  }
  stop() {
    this.wanted = false;
    this.pending = null;
    try { this.rec?.abort(); } catch { /* 이미 멈춤 */ }
    this.rec = null;
    this.set('off');
  }
  private set(s: EarState) { if (s !== this.state) { this.state = s; this.onstate(s); } }

  private open() {
    if (!this.wanted || this.rec) return;
    const r = new Recognition();
    this.rec = r;
    r.lang = LANG;
    r.interimResults = true;
    r.maxAlternatives = 5;
    r.continuous = !this.once && !ANDROID;
    // 힌트 목록은 기기 안 인식에서만 쓸 수 있다.
    if (this.local === 'ready') {
      try { r.processLocally = true; } catch { /* 옛 브라우저 */ }
      const Phrase = (window as any).SpeechRecognitionPhrase;
      if (this.useHints && Phrase && 'phrases' in r) {
        try { r.phrases = this.hints.map((h) => new Phrase(h, 4)); } catch { this.useHints = false; }
      }
    }
    if (this.state !== 'on') this.set('starting');
    r.onstart = () => { this.fails = 0; this.set('on'); };
    r.onspeechstart = () => this.onspeech(true);
    r.onspeechend = () => this.onspeech(false);
    r.onresult = (e: any) => {
      if (this.rec !== r) return;
      if (this.ignore()) { this.pending = null; return; }
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const list = Array.from({ length: res.length }, (_, k) => String(res[k].transcript).trim()).filter(Boolean);
        if (!list.length) continue;
        // 안드로이드는 말하는 도중의 글도 확신 0인 채로 "끝"이라고 준다. 진짜 끝은 onend에서 한 번만 처리한다.
        const final = res.isFinal && !(ANDROID && res[0].confidence === 0);
        this.pending = final ? null : list;
        this.onheard(list, final);
        if (final && this.once) this.wanted = false;
      }
    };
    r.onerror = (e: any) => {
      const err = e.error as string;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        if (this.local === 'ready' && err === 'service-not-allowed') { this.local = 'none'; return; }
        this.wanted = false;
        this.set('blocked');
      } else if (err === 'audio-capture') { this.wanted = false; this.set('no-mic'); }
      else if (err === 'phrases-not-supported') this.useHints = false;
      else if (err === 'language-not-supported') this.local = 'none';
      else if (err === 'network') { this.fails += 2; this.set('network'); }
    };
    r.onend = () => {
      if (this.rec !== r) return;
      this.rec = null;
      this.onspeech(false);
      // 안드로이드에서는 마지막 결과 없이 끝나기도 한다.
      if (this.pending) { const p = this.pending; this.pending = null; this.onheard(p, true); if (this.once) this.wanted = false; }
      if (this.once) { this.wanted = false; this.set(this.state === 'on' || this.state === 'starting' ? 'off' : this.state); return; }
      if (!this.wanted) { if (this.state === 'on' || this.state === 'starting') this.set('off'); return; }
      this.fails++;
      setTimeout(() => this.open(), Math.min(4000, 120 * this.fails));
    };
    try { r.start(); } catch { this.rec = null; if (this.fails++ < 5) setTimeout(() => this.open(), 400); else { this.wanted = false; this.set('blocked'); } }
  }
}
