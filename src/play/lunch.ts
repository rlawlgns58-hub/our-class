// 급식: 줄 서서 식판 받기 → 자리에 들고 가기 → 다 같이 인사하고 먹기 → 식판 돌려놓기
import type { Kid, Step } from '../kids/kid';
import { Activity } from './activity';
import type { Game } from './game';

const COUNTER = -3.75;
/** 배식대 앞에서 문 쪽으로 이어지는 줄 */
const queueSpot = (q: number) => (q < 4 ? { x: -4.2 - q * 0.62, z: COUNTER, yaw: Math.PI / 2 } : { x: -6.15, z: COUNTER + (q - 3) * 0.6, yaw: Math.PI });

export class Lunch extends Activity {
  readonly id = 'lunch';
  private line: Kid[] = [];
  private seats = new Map<Kid, { x: number; z: number }>();
  private state: 'serve' | 'eat' | 'tidy' = 'serve';
  private since = 0;
  private chat = 5;

  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    g.day.set('lunch');
    g.cafe.clearTrays();
    this.line = [...kids];
    kids.forEach((k, i) => k.order([{ go: () => queueSpot(this.spot(k)) }, ...this.waitTurn(k), ...this.serve(k), ...this.sitDown(k)], 'order', i * 0.12));
    g.say(kids[0], '맛있는 냄새');
  }
  private spot(k: Kid) { return Math.max(0, this.line.indexOf(k)); }
  /** 앞사람이 한 칸 가면 따라 한 칸 간다. */
  private waitTurn(k: Kid): Step[] {
    let at = -1;
    const wait: Step = {
      anim: 'stand', secs: 90, face: 'happy', start: () => { at = this.spot(k); }, until: () => this.spot(k) !== at || at === 0,
      end: () => { if (this.line.includes(k) && this.spot(k) > 0) k.queue.unshift({ go: () => queueSpot(this.spot(k)) }, wait); },
    };
    return [wait];
  }
  private serve(k: Kid): Step[] {
    const { g } = this;
    return [
      ...g.cafe.serving.map((x, i): Step[] => [
        { go: { x, z: COUNTER, yaw: Math.PI }, anim: 'carry', start: () => { if (i === 0) g.hold(k, 'tray'); if (i === 1) this.line = this.line.filter((o) => o !== k); } },
        { anim: 'carry', secs: 0.45, face: 'joy', yaw: Math.PI },
      ]).flat(),
      { anim: 'bow', secs: 0.8, face: 'joy', yaw: Math.PI, end: () => { if (this.kids.includes(k)) g.hold(k, 'trayFull'); } },
    ];
  }
  private sitDown(k: Kid): Step[] {
    const { g } = this;
    return [
      { go: () => g.claim(k, 'chair', k.id), anim: 'carry', face: 'joy' },
      {
        anim: 'chair', secs: 120, face: 'happy', until: () => this.state !== 'serve',
        start: () => { g.hold(k, null); this.seats.set(k, { x: k.x, z: k.z }); g.cafe.tray(k, true); g.sound.effect('drop'); },
      },
      { anim: 'chairClap', secs: 1.6, face: 'joy' },
      { anim: 'eat', secs: 120, face: 'joy', until: () => this.state === 'tidy', start: () => g.hold(k, 'spoon'), end: () => g.hold(k, null) },
      { anim: 'chair', secs: 0.4 + (k.id % 12) * 0.5, face: 'happy' },
      { go: () => { g.cafe.tray(this.seats.get(k) ?? k, false); this.seats.delete(k); g.hold(k, 'tray'); return g.claim(k, 'return'); }, anim: 'carry', face: 'happy' },
      { anim: 'pick', secs: 0.7, face: 'happy', end: () => { g.hold(k, null); g.sound.effect('drop'); } },
      { go: () => g.claim(k, 'mat', k.id) },
      { anim: 'sit', secs: 40, face: 'happy', start: () => this.leave(k) },
    ];
  }
  /** 한 명이 다시 받아 온다. */
  more(k: Kid) {
    const { g } = this;
    const seat = this.seats.get(k);
    if (this.state !== 'eat' || !seat) return false;
    g.cafe.tray(seat, false);
    k.order([
      { go: { x: g.cafe.serving[2], z: COUNTER, yaw: Math.PI }, anim: 'carry', face: 'joy', start: () => g.hold(k, 'tray') },
      { anim: 'carry', secs: 1, yaw: Math.PI, face: 'joy', end: () => g.hold(k, 'trayFull') },
      ...this.sitDown(k),
    ]);
    g.hold(k, 'tray');
    g.say(k, '더 주세요');
    return true;
  }
  get eating() { return this.state === 'eat'; }
  tidy() { if (this.state === 'tidy') return; if (this.state === 'serve') return; this.next('tidy'); this.g.say(this.kids[0], '잘 먹었습니다'); }
  private next(s: 'eat' | 'tidy') { this.state = s; this.since = this.t; }

  protected tick() {
    const { g } = this;
    if (this.state === 'serve' && ((this.seats.size >= this.kids.length && this.t > 3) || this.t > 80)) { this.next('eat'); g.say(this.kids[0], '잘 먹겠습니다!'); g.director.wide(); return; }
    // 문 쪽에 서 있는 줄이 보이게 한다.
    if (this.state === 'serve') g.director.track(this.kids.filter((k) => !this.seats.has(k)).slice(0, 6));
    if (this.state !== 'eat') return;
    if (this.t > this.chat && this.t - this.since > 5) { this.chat = this.t + 7 + Math.random() * 5; g.say(this.kids[Math.floor(Math.random() * this.kids.length)], '맛있어요'); }
    if (this.t - this.since > 45) this.tidy();
  }
  leave(k: Kid) {
    this.line = this.line.filter((o) => o !== k);
    const s = this.seats.get(k);
    if (s) this.g.cafe.tray(s, false);
    this.seats.delete(k);
    this.g.hold(k, null);
    super.leave(k);
  }
  protected clean() { this.g.cafe.clearTrays(); this.kids.forEach((k) => this.g.hold(k, null)); if (this.g.day.phase === 'lunch') this.g.day.set('free'); }
}
