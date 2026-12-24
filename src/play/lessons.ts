// 교실 수업과 약속: 출석, 이야기, 사진, 선생님 따라가기, 대피
import type { Kid } from '../kids/kid';
import { Activity, Legs } from './activity';
import type { Game } from './game';

/** 한 명씩 손을 들고 대답한다. */
export class RollCall extends Activity {
  readonly id = 'roll-call';
  private n = -1;
  private next = 3.5;
  private all: Kid[];
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    this.all = kids;
    kids.forEach((k, i) => k.order([{ go: () => g.claim(k, 'mat', k.id), run: true }, { anim: 'sit', secs: 200, face: 'happy' }], 'order', i * 0.05));
  }
  protected tick() {
    if (this.t < this.next) return;
    this.n++;
    this.next = this.t + 2;
    const k = this.all[this.n];
    if (!k) { this.finish(false); this.g.director.wide(); return; }
    if (!this.kids.includes(k)) { this.next = this.t; return; }
    k.order([{ anim: 'sitHandUp', secs: 1.9, face: 'joy' }, { anim: 'sit', secs: 200, face: 'happy' }]);
    k.attention = 3;
    this.g.director.on([k], 2.2);
    this.g.say(k, '네, 선생님!');
  }
}

/** 선생님이 이야기하는 동안 매트에 앉아 듣는다. */
export class Story extends Activity {
  readonly id = 'story';
  private ask = 9;
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    kids.forEach((k, i) => k.order([{ go: () => g.claim(k, 'mat', k.id), run: true, face: 'joy' }, { anim: 'sit', secs: 400, face: 'happy', start: () => { k.attention = 400; } }], 'order', i * 0.05));
    g.say(kids[0], '옛날이야기다');
  }
  protected tick() {
    if (this.t > this.ask) this.heard();
    if (this.t > 180) this.finish(false);
  }
  /** 이야기를 한 마디 하면 뒷이야기를 묻는다. */
  heard() { if (this.t < 4) return true; this.ask = this.t + 22; this.g.say(this.kids[Math.floor(Math.random() * this.kids.length)], '그래서요?'); return true; }
  leave(k: Kid) { k.attention = 0; super.leave(k); }
  protected clean() { this.kids.forEach((k) => { k.attention = 1; }); }
}

/** 단체 사진: 선생님 앞에 두 줄로 모여 "김치!" */
export class Photo extends Activity {
  readonly id = 'photo';
  private shot = 0;
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    const front = Math.ceil(kids.length / (kids.length > 5 ? 2 : 1));
    kids.forEach((k, i) => {
      const row = i < front ? 0 : 1, n = row ? kids.length - front : front, c = (row ? i - front : i) - (n - 1) / 2;
      const p = g.director.ahead(2.5 + row * 0.62 + (front > 4 ? 0.6 : 0), c * 0.6);
      const ok = k.area.grid.free(p.x, p.z);
      k.order([
        { go: () => (ok ? { ...p, yaw: 0 } : g.claim(k, 'front')), run: true, face: 'joy' },
        { anim: row ? (i % 2 ? 'peace' : 'cheer') : i % 3 ? 'peace' : 'model', secs: 30, face: 'joy', yaw: 0, start: () => { k.attention = 6; } },
      ], 'order', i * 0.04);
    });
    g.director.on(kids, 12);
  }
  protected tick() {
    if (!this.shot && (this.t > 7 || (this.t > 1.5 && this.kids.every((k) => !k.walking && !!k.now?.anim)))) { this.shot = this.t + 2.1; this.g.say(this.kids[0], '김치'); }
    if (this.shot > 0 && this.t > this.shot) { this.shot = -1; this.g.ui.flash(); this.g.sound.effect('chime'); this.g.later(1.8, () => this.finish(false)); }
  }
}

/** 선생님 뒤를 한 줄로 졸졸 따라간다. */
export class Follow extends Activity {
  readonly id = 'follow';
  private trail: { x: number; z: number }[] = [];
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    // 가까운 아이부터 줄을 선다.
    this.kids = [...kids].sort((a, b) => a.distance(g.director) - b.distance(g.director));
    const d = g.director;
    for (let i = 60; i >= 0; i--) this.trail.push(d.ahead(-i * 0.2));
    this.kids.forEach((k) => {
      const me = new Legs(k);
      let last = 0;
      k.order([{
        anim: 'stand', secs: 1e6, face: 'joy',
        ride: (t) => {
          const dt = t - last; last = t;
          const p = this.behind(1.15 + this.kids.indexOf(k) * 0.58);
          const dist = Math.hypot(p.x - k.x, p.z - k.z);
          if (dist < 0.12) return { yaw: d.facing(k), anim: 'stand', animT: k.clock };
          return me.move(p.x - k.x, p.z - k.z, Math.min(2.9, 0.7 + dist * 1.6), dt);
        },
      }]);
    });
    g.say(this.kids[0], '따라갈래요');
  }
  private behind(d: number) {
    let left = d;
    const { grid } = this.g.area;
    let ok = this.trail.at(-1)!;
    for (let i = this.trail.length - 1; i > 0; i--) {
      const a = this.trail[i], b = this.trail[i - 1];
      const l = Math.hypot(a.x - b.x, a.z - b.z);
      if (grid.free(a.x, a.z)) ok = a;
      if (l >= left) return ok;
      left -= l;
    }
    return ok;
  }
  protected tick() {
    const d = this.g.director, p = this.trail.at(-1)!;
    if (Math.hypot(d.x - p.x, d.z - p.z) > 0.15) { this.trail.push({ x: d.x, z: d.z }); if (this.trail.length > 160) this.trail.shift(); }
  }
}
