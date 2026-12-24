// 하루 일과. 시간이 아니라 선생님 말로 넘어간다.
import type { Game } from './game';

export type Phase = 'arrive' | 'meeting' | 'free' | 'snack' | 'lunch' | 'nap' | 'leave';
export class Day {
  phase: Phase = 'arrive';
  t = 0;
  constructor(private g: Game) {}
  /** 돌발상황이 일어나도 되는 때 */
  get calm() { return this.phase === 'free' || (this.phase === 'meeting' && this.t > 8); }

  set(p: Phase) {
    this.phase = p;
    this.t = 0;
    this.g.room.tableware.visible = p === 'snack';
    this.g.room.beds.visible = p === 'nap';
    if (p !== 'free' && p !== 'meeting') this.g.events.clear();
    this.g.dark = false;
    this.g.light(p === 'nap' ? 'night' : p === 'leave' ? 'evening' : 'day');
  }
  update(dt: number) {
    this.t += dt;
    if (this.phase === 'arrive' && this.t > 14) this.set('meeting');
    // 말이 없으면 자유놀이로 넘어가 저마다 논다.
    if (this.phase === 'meeting' && this.t > 30) this.set('free');
    if (this.phase === 'snack' && this.t > 90) this.set('free');
  }

  /** 등원: 한 명씩 들어와 인사하고 매트에 앉는다. */
  arrive() {
    const { g } = this;
    this.set('arrive');
    g.show('in');
    g.kids.forEach((k, i) => {
      k.interrupt();
      k.enter(g.room, -6.35, -3 + (i % 2) * 0.3);
      k.yaw = Math.PI / 2;
      k.hidden = true;
      k.order([
        { anim: 'stand', secs: 0.4 + i * 0.55, start: () => { k.hidden = true; }, end: () => { k.hidden = false; } },
        { go: { x: -3.4 + (i % 3) * 0.5, z: -0.9 + (i % 2) * 0.4 } },
        { anim: 'bow', secs: 1.7, face: 'joy', yaw: 0.6, say: i % 4 === 0 ? '선생님, 안녕하세요!' : undefined },
        { go: () => g.claim(k, 'mat', i) }, { anim: 'sit', secs: 8, face: 'happy' },
      ]);
    });
  }
  leave() {
    const { g } = this;
    this.set('leave');
    g.kids.forEach((k, i) => {
      const was = k.look;
      k.order([
        { go: () => g.claim(k, 'locker', i) },
        { anim: 'putOn', secs: 1.6, end: () => k.wear({ ...was, bag: true }) },
        { go: () => g.claim(k, 'front', i) },
        { anim: 'bow', secs: 1.9, face: 'joy', yaw: 0, say: i === 0 ? '선생님, 안녕히 계세요!' : undefined },
        { anim: 'wave', secs: 1.8, face: 'joy', yaw: 0 },
        { go: { x: -6.35, z: -3 } },
        { anim: 'stand', secs: 40, start: () => { k.hidden = true; } },
      ], 'order', i * 0.12);
    });
    this.waitGone = 0;
  }
  private waitGone = 0;
  /** 모두 나가면 새날이 밝는다. */
  checkGone(dt: number) {
    if (this.phase !== 'leave') return;
    this.waitGone += dt;
    if ((this.g.kids.every((k) => k.hidden) && this.waitGone > 3) || this.waitGone > 32) {
      this.waitGone = -99;
      this.g.curtain(() => { this.g.kids.forEach((k) => k.wear(this.g.lookOf(k))); this.arrive(); });
    }
  }
}
