// 강당과 놀이터에서 하는 체육과 놀이.
// 이기고 지는 것, 순위, 탈락은 없다. 모두 끝까지 함께 한다.
import type * as THREE from 'three';
import type { Kid, Step } from '../kids/kid';
import { PROPS } from '../world/props';
import { BEAM, HOOPS, PARACHUTE, VAULT } from '../world/gym';
import { Activity, Legs, Turns } from './activity';
import type { Game } from './game';

const BALLS = ['#f0785a', '#ffc94d', '#5aa9e6', '#7cc47f', '#b79be8'];

/** 체조: 줄 맞춰 서서 음악에 맞춰 여러 동작을 이어 한다. */
export class PeClass extends Activity {
  readonly id = 'gym-class';
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    g.sound.play('march');
    const moves = ['march', 'armCircle', 'sideBend', 'squat', 'jack', 'armsWide', 'march'];
    kids.forEach((k, i) => k.order([
      { go: () => g.claim(k, 'dance', i), run: true, face: 'joy' },
      { anim: 'attention', secs: 30, yaw: 0, until: () => this.t > 3.2 },
      // 모두 같은 때에 같은 동작을 한다.
      { anim: 'march', secs: 60, face: 'joy', yaw: 0, ride: () => ({ anim: moves[Math.min(moves.length - 1, Math.floor((this.t - 3.2) / 4.6))], animT: (this.t - 3.2) % 4.6 }), until: () => this.t > 3.2 + moves.length * 4.6 },
      { anim: 'stretch', secs: 10, face: 'happy', yaw: 0 },
    ], 'order', i * 0.05));
  }
  private count = 4;
  protected tick() {
    if (this.t > this.count) { this.count += 9; this.g.say(this.kids[Math.floor(Math.random() * this.kids.length)], '하나 둘'); }
    if (this.t > 37) this.finish();
  }
  protected clean() { this.g.sound.stop(); }
}

/** 달리기: 넓게 두 바퀴 돌고 온다. */
export function laps(g: Game, k: Kid, i: number): Step[] {
  const r = g.place === 'gym' ? [4.4, -2.4, 4.4] : [3.4, -0.4, 4.2];
  const loop = [[r[0], r[2]], [r[0], r[1]], [-r[0], r[1]], [-r[0], r[2]]];
  const wide = (i % 3) * 0.35;
  return [
    ...Array.from({ length: 9 }, (_, n): Step => { const [x, z] = loop[n % 4]; return { go: { x: x + Math.sign(x) * wide, z: z + (n % 4 === 0 || n % 4 === 3 ? 1 : -1) * wide }, run: true, face: 'joy' }; }),
    { go: () => g.claim(k, 'dance', i), face: 'joy' }, { anim: 'cheer', secs: 2, face: 'joy', yaw: 0, say: i === 0 ? '더 할래요' : undefined },
  ];
}

/** 둘이 마주 보고 공 주고받기 */
export class BallPairs extends Activity {
  readonly id = 'ball';
  private sets: { a: Kid; b: Kid; ball: THREE.Object3D; t: number }[] = [];
  constructor(g: Game, pairs: [Kid, Kid][]) {
    super(g, pairs.flat());
    pairs.forEach(([a, b], i) => {
      const x = pairs.length === 1 ? 0 : i % 2 ? 2 : -2, z = 3.6 - Math.floor(i / 2) * 1.15;
      const ball = PROPS.ball(BALLS[i % 5]);
      ball.visible = false;
      a.area.group.add(ball);
      const set = { a, b, ball, t: -1 };
      this.sets.push(set);
      const one = (k: Kid, s: number, anim: string): Step[] => [
        { go: { x: x + s * 1.05, z, yaw: (-s * Math.PI) / 2 }, run: true, face: 'joy' },
        { anim: 'stand', secs: 20, yaw: (-s * Math.PI) / 2, face: 'joy', until: () => set.t >= 0 },
        { anim, secs: 28, face: 'joy', yaw: (-s * Math.PI) / 2, ride: () => ({ animT: set.t }) },
      ];
      a.order(one(a, -1, 'tossA')); b.order(one(b, 1, 'tossB'));
    });
    g.later(2.5, () => { if (!this.over) g.say(this.kids[0], '공 간다'); });
  }
  protected tick(dt: number) {
    for (const s of this.sets) {
      if (s.t < 0) { if (s.a.now?.anim === 'stand' && s.b.now?.anim === 'stand' && !s.a.walking && !s.b.walking) { s.t = 0; s.ball.visible = true; } else continue; }
      s.t += dt;
      const c = s.t % 3.4, back = c >= 1.7, u = c % 1.7;
      const [p, q] = back ? [s.b, s.a] : [s.a, s.b];
      const hand = (k: Kid, d: number) => ({ x: k.x + Math.sin(k.yaw) * d, z: k.z + Math.cos(k.yaw) * d });
      const from = hand(p, 0.34), to = hand(q, 0.34);
      const fly = Math.min(1, Math.max(0, (u - 0.22) / 0.85));
      s.ball.position.set(from.x + (to.x - from.x) * fly, 0.62 + Math.sin(fly * Math.PI) * 0.55, from.z + (to.z - from.z) * fly);
      s.ball.rotation.set(0, 0, (back ? 1 : -1) * fly * 5);
    }
    if (this.t > 30) this.finish();
  }
  leave(k: Kid) {
    const s = this.sets.find((o) => o.a === k || o.b === k);
    if (s) { s.ball.removeFromParent(); this.sets = this.sets.filter((o) => o !== s); const mate = s.a === k ? s.b : s.a; this.kids = this.kids.filter((o) => o !== mate); mate.order([]); }
    super.leave(k);
  }
  protected clean() { this.sets.forEach((s) => s.ball.removeFromParent()); this.sets = []; }
}

/** 낮은 골대에 한 명씩 공을 넣는다. */
export class Shooting extends Activity {
  readonly id = 'shoot';
  private flying: { o: THREE.Object3D; t: number; from: [number, number]; to: [number, number] }[] = [];
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    const lines = [new Turns(), new Turns()];
    let cheers = 0;
    kids.forEach((k, i) => {
      const n = kids.length > 1 ? i % 2 : 1, hoop = HOOPS[n], q = lines[n];
      const face = (hoop.side * Math.PI) / 2;
      const spot = () => ({ x: hoop.x - hoop.side * (1.35 + q.place(k) * 0.62), z: hoop.z, yaw: face });
      q.join(k);
      let ball: THREE.Object3D | null = null;
      k.order([
        { go: spot, run: true, face: 'joy' },
        ...this.wait(q, k, spot),
        { anim: 'shoot', secs: 1.5, face: 'effort', yaw: face,
          start: () => { ball = PROPS.ball(BALLS[i % 5]); ball.position.set(0, 0.75, 0.24); k.body.root.add(ball); },
          ride: (t) => { if (ball && t > 0.55) { const o = ball; ball = null; k.area.group.add(o); this.flying.push({ o, t: 0, from: [k.x + Math.sin(k.yaw) * 0.25, 1.15], to: [hoop.x - hoop.side * 0.26, hoop.z] }); } return {}; },
          end: () => { ball?.removeFromParent(); } },
        { anim: 'tada', secs: 1.4, face: 'joy', yaw: 0, start: () => { g.sound.effect('tada'); if (cheers++ % 3 === 0) g.say(k, '골인'); g.applaud(k); }, end: () => q.done(k) },
        { go: () => g.claim(k, 'mat', k.id) }, { anim: 'sitClap', secs: 8, face: 'joy', start: () => this.leave(k) },
      ], 'order', i * 0.08);
    });
  }
  private wait(q: Turns, k: Kid, spot: () => { x: number; z: number; yaw: number }): Step[] {
    let at = 0;
    const w: Step = { anim: 'stand', secs: 90, face: 'happy', start: () => { at = q.place(k); }, until: () => q.place(k) !== at || at === 0, end: () => { if (!this.over && q.place(k) > 0) k.queue.unshift({ go: spot }, w); } };
    return [w];
  }
  protected tick(dt: number) { this.fly(dt); }
  private fly(dt: number) {
    for (const f of [...this.flying]) {
      f.t += dt;
      const u = Math.min(1, f.t / 0.75);
      if (u < 1) f.o.position.set(f.from[0] + (f.to[0] - f.from[0]) * u, 1.15 + (1.56 - 1.15) * u + Math.sin(u * Math.PI) * 0.75, f.to[1]);
      else { const d = f.t - 0.75; f.o.position.set(f.to[0], Math.max(0.14, 1.56 - 4 * d * d - 0.5 * d), f.to[1]); if (d > 0.9) { f.o.removeFromParent(); this.flying.splice(this.flying.indexOf(f), 1); } }
    }
  }
  protected clean() { for (const f of this.flying) f.o.removeFromParent(); this.flying = []; }
}

/** 평균대, 뜀틀. 장애물 넘기는 둘을 이어서 한다. */
export class Course extends Activity {
  readonly id = 'course';
  constructor(g: Game, kids: Kid[], parts: ('beam' | 'vault')[]) {
    super(g, kids);
    let said = 0;
    const shout = (k: Kid) => { g.sound.effect('tada'); if (said++ % 3 === 0) g.say(k, '넘었어요'); };
    const beam = new Turns(), vault = new Turns();
    if (parts[0] === 'beam') kids.forEach((k) => beam.join(k)); else kids.forEach((k) => vault.join(k));
    const L = BEAM.z1 - BEAM.z0;
    const make: Record<'beam' | 'vault', (k: Kid) => Step[]> = {
      beam: (k) => {
        const spot = () => ({ x: BEAM.x + beam.place(k) * 0.56, z: BEAM.z0 - 0.6, yaw: beam.place(k) ? -Math.PI / 2 : 1e-4 });
        return [
          { go: () => { beam.join(k); return spot(); }, run: true, face: 'joy' }, ...this.wait(beam, k, spot),
          {
            anim: 'balance', secs: 5, face: 'effort',
            ride: (t) => { const u = Math.min(1, t / 4.7); if (u > 0.42) beam.done(k); return { x: BEAM.x, z: BEAM.z0 - 0.35 + u * (L + 0.75), y: BEAM.y * Math.min(1, u * 9, (1 - u) * 9), yaw: 1e-4, animT: t * 5.5 }; },
            end: () => { beam.done(k); k.y = 0; },
          },
          { anim: 'tada', secs: 1, face: 'proud', yaw: 0, start: () => { if (parts.length === 1) { shout(k); g.applaud(k); } } },
        ];
      },
      vault: (k) => {
        const spot = () => { const q = vault.place(k); return { x: VAULT.x - Math.floor(q / 6) * 0.7, z: VAULT.z + 2.2 + (q % 6) * 0.56, yaw: Math.PI }; };
        return [
          { go: () => { vault.join(k); return spot(); }, run: true, face: 'joy' }, ...this.wait(vault, k, spot),
          {
            anim: 'run', secs: 1.9, face: 'effort', start: () => g.sound.effect('swish'),
            ride: (t) => {
              const z0 = VAULT.z + 2.2;
              if (t < 0.75) return { x: VAULT.x, z: z0 - (t / 0.75) * 1.35, y: 0, yaw: Math.PI, anim: 'run', animT: t * 14 };
              const u = Math.min(1, (t - 0.75) / 0.85);
              if (u > 0.9) vault.done(k);
              return { x: VAULT.x, z: z0 - 1.35 - u * 2.35, y: Math.sin(Math.min(1, u * 1.02) * Math.PI) * 0.62 + (u > 0.9 ? 0.05 : 0), yaw: Math.PI, anim: u < 0.94 ? 'vault' : 'stand', animT: u * 0.85 };
            },
            end: () => { vault.done(k); k.y = 0; },
          },
          { anim: 'tada', secs: 1.3, face: 'proud', yaw: 0, start: () => { shout(k); g.applaud(k); } },
        ];
      },
    };
    kids.forEach((k, i) => k.order([...parts.flatMap((p) => make[p](k)), { go: () => g.claim(k, 'mat', k.id) }, { anim: 'sitClap', secs: 8, face: 'joy', start: () => this.leave(k) }], 'order', i * 0.08));
    this.drop = (k) => { beam.done(k); vault.done(k); };
  }
  private drop: (k: Kid) => void;
  private wait(q: Turns, k: Kid, spot: () => { x: number; z: number; yaw: number }): Step[] {
    let at = 0;
    const w: Step = { anim: 'stand', secs: 120, face: 'happy', start: () => { at = q.place(k); }, until: () => q.place(k) !== at || at === 0, end: () => { if (!this.over && q.place(k) > 0) k.queue.unshift({ go: spot }, w); } };
    return [w];
  }
  leave(k: Kid) { this.drop(k); super.leave(k); }
}

/** 낙하산: 둥글게 서서 함께 들어 올린다. */
export class Parachute extends Activity {
  readonly id = 'parachute';
  private up = -1;
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    const { x, z, r } = PARACHUTE;
    kids.forEach((k, i) => {
      const a = (i / kids.length) * Math.PI * 2 + 0.2;
      k.order([
        { go: { x: x + Math.sin(a) * (r + 0.28), z: z + Math.cos(a) * (r + 0.28), yaw: a + Math.PI }, run: true, face: 'joy' },
        { anim: 'lift', secs: 60, face: 'joy', yaw: a + Math.PI, ride: () => ({ animT: Math.max(0, this.up) }) },
      ], 'order', i * 0.04);
    });
  }
  protected tick(dt: number) {
    const { g } = this;
    if (this.up < 0) { if (this.kids.every((k) => k.animName === 'lift') || this.t > 8) { this.up = 0; g.gym.parachute.visible = true; g.sound.effect('swish'); g.later(1.6, () => { if (!this.over) g.say(this.kids[0], '낙하산이다'); }); } return; }
    const was = Math.floor((this.up * 1.7) / (Math.PI * 2));
    this.up += dt;
    if (Math.floor((this.up * 1.7) / (Math.PI * 2)) !== was) g.sound.effect('swish');
    g.gym.wave(this.up);
    if (this.up > 24) this.finish();
  }
  protected clean() { this.g.gym.parachute.visible = false; }
}

/** 줄다리기: 왔다 갔다 하다가 다 함께 웃으며 끝난다. */
export class TugWar extends Activity {
  readonly id = 'tug-war';
  private pull = -1;
  private sway = 0;
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    kids.forEach((k, i) => {
      const s = i % 2 ? 1 : -1, x = s * (0.85 + Math.floor(i / 2) * 0.56);
      k.order([
        { go: { x, z: 1.6 + (Math.floor(i / 2) % 2 ? 0.16 : -0.16), yaw: (-s * Math.PI) / 2 }, run: true, face: 'joy' },
        { anim: 'stand', secs: 20, face: 'happy', until: () => this.pull >= 0 },
        { anim: 'pull', secs: 60, face: 'effort', yaw: (-s * Math.PI) / 2, ride: () => ({ x: x + this.sway, animT: this.pull + (s > 0 ? 0 : 0.4) }) },
      ], 'order', i * 0.05);
    });
  }
  protected tick(dt: number) {
    const { g } = this;
    if (this.pull < 0) { if (this.kids.every((k) => !k.walking && k.now && k.now.anim !== undefined) || this.t > 7) { this.pull = 0; g.gym.rope.visible = true; g.sound.effect('bell'); g.say(this.kids[0], '영차'); } return; }
    this.pull += dt;
    this.sway = Math.sin(this.pull * 0.9) * 0.32 + Math.sin(this.pull * 2.6) * 0.06;
    g.gym.rope.position.set(this.sway, 0.6 + Math.sin(this.pull * 5.2) * 0.012, 1.6);
    if (Math.floor(this.pull / 7) !== Math.floor((this.pull - dt) / 7)) g.say(this.kids[1 % this.kids.length], '영차');
    if (this.pull > 19) this.finish();
  }
  protected clean() { this.g.gym.rope.visible = false; }
}

/** 무궁화 꽃이 피었습니다: 선생님에게 살금살금 다가오다가 딱 멈춘다. */
export class RedLight extends Activity {
  readonly id = 'red-light';
  /** 0보다 크면 다가오는 시간, 작으면 멈춘 시간 */
  private go = 0;
  private still = 0;
  private legs = new Map<Kid, Legs>();
  private ready = false;
  private poses = ['armsWide', 'model', 'handHead', 'peace', 'bunny', 'handUp', 'armsFront', 'lion'];
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    const back = g.place === 'gym' ? -3.4 : g.place === 'out' ? -0.3 : -0.35;
    kids.forEach((k, i) => {
      const col = i % 8, row = Math.floor(i / 8);
      const x = (col - (Math.min(8, kids.length) - 1) / 2) * 0.95;
      const me = new Legs(k);
      this.legs.set(k, me);
      const pace = 0.55 + k.nature.active * 0.3;
      let last = 0;
      k.order([
        { go: { x, z: back + row * 0.6, yaw: 0 }, run: true, face: 'joy' },
        { anim: 'stand', secs: 20, face: 'joy', yaw: 0, until: () => this.ready },
        {
          anim: 'stand', secs: 300, face: 'joy',
          ride: (t) => {
            const dt = t - last; last = t;
            const a = this.spread(i, kids.length);
            const tx = g.director.x + Math.sin(a) * 0.95, tz = g.director.z + Math.cos(a) * 0.95;
            const d = Math.hypot(tx - k.x, tz - k.z);
            if (this.go > 0 && d > 0.12) return me.move(tx - k.x, tz - k.z, pace, dt);
            const yaw = g.director.facing(k);
            if (this.go > 0) return { yaw, anim: 'hop' };
            return { yaw, anim: this.poses[(i + this.round) % this.poses.length], animT: 0.8 + i * 0.1 };
          },
        },
      ], 'order', i * 0.04);
    });
  }
  private round = 0;
  /** 선생님을 바라보고 선 아이들이 앞쪽에 부채꼴로 모인다. */
  private spread(i: number, n: number) { return this.g.director.yaw + ((i + 0.5) / n - 0.5) * 2.6; }
  /** 선생님이 다시 말하면 또 다가온다. */
  call() { if (!this.ready) return; this.go = 2.4; this.still = 0; this.round++; this.g.sound.effect('swish'); }
  protected tick(dt: number) {
    const { g } = this;
    if (!this.ready) { if (this.kids.every((k) => !k.walking && k.now) || this.t > 8) { this.ready = true; this.call(); } return; }
    if (this.go > 0) {
      this.go -= dt;
      const near = this.kids.filter((k) => Math.hypot(k.x - g.director.x, k.z - g.director.z) < 1.15).length;
      if (near >= Math.min(3, this.kids.length)) { const k = this.kids.reduce((a, b) => (b.distance(g.director) < a.distance(g.director) ? b : a)); this.finish(false); g.say(k, '선생님 잡았다'); g.sound.effect('tada'); this.party(); return; }
      if (this.go <= 0) { g.sound.effect('freeze'); this.still = 4.2; if (this.round % 2) g.later(0.8, () => { if (!this.over && this.go <= 0) g.say(this.kids[Math.floor(Math.random() * this.kids.length)], '안 움직였어요'); }); }
    } else if ((this.still -= dt) < 0) this.call();
  }
  private party() { this.g.kids.filter((k) => k.area === this.g.area && !k.busy).forEach((k) => k.order([{ anim: 'cheer', secs: 2.6, face: 'joy', yaw: 0 }])); }
}

/** 잡기 놀이: 잡으면 술래가 바뀔 뿐 아무도 빠지지 않는다. */
export class Tag extends Activity {
  readonly id = 'tag';
  private it: Kid;
  private rest = 2.5;
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    this.it = kids[Math.floor(Math.random() * kids.length)];
    kids.forEach((k, i) => {
      const me = new Legs(k);
      let last = 0, hx = 0, hz = 0;
      k.order([{ anim: 'cheer', secs: 0.8, face: 'joy' }, {
        anim: 'run', secs: 300, face: 'joy',
        ride: (t) => {
          const dt = t - last; last = t;
          const it = this.it;
          if (k === it) {
            if (this.rest > 0) return { yaw: k.yaw + dt * 2, anim: 'cheer' };
            const near = this.kids.filter((o) => o !== k).sort((a, b) => k.distance(a) - k.distance(b))[0];
            if (!near) return {};
            return me.move(near.x - k.x, near.z - k.z, 2.15, dt);
          }
          // 술래에게서 멀어지되 벽 쪽으로 몰리지 않게 가운데로 돌아온다.
          const d = Math.max(0.3, k.distance(it));
          const zc = 1.2;
          const danger = d < 3 ? (3 - d) / 3 : 0;
          let x = ((k.x - it.x) / d) * danger * 2.4 - k.x * 0.09, z = ((k.z - it.z) / d) * danger * 2.4 - (k.z - zc) * 0.12;
          const a = t * 0.7 + i * 2.1;
          x += Math.sin(a) * 0.45; z += Math.cos(a * 1.3) * 0.45;
          for (const o of this.kids) if (o !== k && o !== it) { const e = k.distance(o); if (e < 0.7) { x += ((k.x - o.x) / (e || 1)) * 0.6; z += ((k.z - o.z) / (e || 1)) * 0.6; } }
          const e = Math.max(0.3, k.distance(g.director));
          if (e < 1.6) { x += ((k.x - g.director.x) / e) * 1.6; z += ((k.z - g.director.z) / e) * 1.6; }
          const s = 1 - Math.exp(-5 * dt);
          hx += (x - hx) * s; hz += (z - hz) * s;
          return me.move(hx, hz, danger > 0.05 || e < 1.6 ? 2.0 : 1.2, dt);
        },
      }], 'order', 0);
    });
    g.say(kids[(kids.indexOf(this.it) + 1) % kids.length], '나 잡아 봐라');
  }
  protected tick(dt: number) {
    const { g } = this;
    if (!this.kids.includes(this.it)) this.it = this.kids[0];
    if (this.rest > 0) { this.rest -= dt; return; }
    const got = this.kids.find((k) => k !== this.it && k.distance(this.it) < 0.55);
    if (got) { g.say(this.it, '잡았다'); g.sound.effect('pop'); this.it = got; this.rest = 1.8; }
    // 선생님도 함께 잡을 수 있다.
    const mine = this.kids.find((k) => k !== this.it && k.distance(g.director) < 0.85);
    if (mine && g.director.walking) { g.say(mine, '들켰다'); g.hearts(mine); g.sound.effect('pop'); this.it = mine; this.rest = 1.8; }
    if (this.t > 45) this.finish();
  }
}

/** 숨바꼭질: 선생님이 눈을 감은 사이에 숨는다. */
export class HideSeek extends Activity {
  readonly id = 'hide-seek';
  private seeking = false;
  private hiding: Kid[];
  constructor(g: Game, kids: Kid[]) {
    super(g, kids);
    this.hiding = [...kids];
    const order = kids.map((_, i) => i).sort(() => Math.random() - 0.5);
    kids.forEach((k, i) => k.order([
      { go: () => g.claim(k, 'hide', order[i]), run: true, face: 'joy' },
      { anim: 'crouch', secs: 240, face: 'joy' },
    ], 'order', i * 0.05));
    g.say(kids[0], '빨리 숨자');
    g.later(1.2, () => { if (!this.over) g.ui.eyes(true); });
    g.later(3.4, () => { if (!this.over) g.say(kids[kids.length - 1], '하나, 둘, 셋, 넷, 다섯!'); });
  }
  protected tick() {
    const { g } = this;
    if (!this.seeking) { if (this.t > 8.5) { this.seeking = true; g.ui.eyes(false); this.kids.filter((k) => k.walking).forEach((k) => { k.area.spots.release(k.id); k.order([{ anim: 'crouch', secs: 240, face: 'joy' }]); }); } return; }
    // 가까이 가서 들여다보면 찾은 것이다.
    for (const k of this.hiding) if (g.director.sees(k, 2.1, 0.7)) { this.found([k]); return; }
    if (this.t > 150) this.found([...this.hiding]);
  }
  found(kids: Kid[]) {
    const { g } = this;
    const list = kids.filter((k) => this.hiding.includes(k));
    if (!list.length || !this.seeking) return false;
    this.hiding = this.hiding.filter((k) => !list.includes(k));
    g.say(list[0], '들켰다');
    g.sound.effect('tada');
    g.director.on(list, 3);
    list.forEach((k) => k.order([{ anim: 'cheer', secs: 1.8, face: 'joy', yaw: 0 }, { go: () => g.claim(k, 'mat', k.id), run: true }, { anim: 'sitClap', secs: 200, face: 'joy' }]));
    if (!this.hiding.length) g.later(3, () => this.finish());
    return true;
  }
  /** "찾았다": 이름을 말했으면 그 아이, 아니면 보고 있는 쪽의 가장 가까운 아이 */
  spotted(named: Kid[] | null) {
    const d = this.g.director;
    const near = [...this.hiding].sort((a, b) => a.distance(d) - b.distance(d));
    return this.found(named ?? (near.find((k) => d.sees(k, 9, 0.5)) ? [near.find((k) => d.sees(k, 9, 0.5))!] : near.slice(0, 1)));
  }
  comeOut() { return this.found([...this.hiding]); }
  called(k: Kid) { return this.found([k]); }
  leave(k: Kid) { this.hiding = this.hiding.filter((o) => o !== k); super.leave(k); }
  protected clean() { this.g.ui.eyes(false); }
}
