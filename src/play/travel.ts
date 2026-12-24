// 장소 옮기기. 교실은 2층, 급식실과 놀이터는 1층, 강당은 3층이라 층이 다르면 계단으로 간다.
import type { Kid, Step } from '../kids/kid';
import type { Heard } from '../voice/parser';
import { LANE } from '../world/stairs';
import type { PlaceId } from './actions';
import type { Game } from './game';
import { perform } from './perform';

const FLOOR: Record<PlaceId, number> = { out: 1, cafe: 1, in: 2, gym: 3 };
/** 문으로 들어와 처음 서는 곳: 문 앞 자리와 안쪽 방향 */
const ENTRY: Record<PlaceId, { x: number; z: number; way: 1 | -1 }> = { in: { x: -6, z: -2.9, way: 1 }, out: { x: 5.9, z: 1.7, way: -1 }, cafe: { x: -6.2, z: 2.6, way: 1 }, gym: { x: -7.2, z: 2.4, way: 1 } };
const SPEED = 1.25;
const GAP = 0.56;

export class Travel {
  on = false;
  /** 계단을 걷는 중 */
  climbing = false;
  private t = 0;
  private dir = 1;
  private to: PlaceId = 'in';
  private pending: Heard | null = null;
  constructor(private g: Game) {}

  /** 가는 길에 들은 말은 도착해서 한다. */
  hear(h: Heard) {
    const { g } = this;
    if (this.climbing && h.actions.some((a) => a.id === 'faster' || a.id === 'laps')) { g.say(g.kids[0], '뛰면 안 돼요'); return; }
    const rest = h.clauses.filter((c) => c.action.id !== 'lead');
    if (rest.length < h.clauses.length && g.leaders.length) { g.sound.effect('pop'); g.say(g.leaders[0], '내가 앞장'); }
    if (rest.length) this.pending = { ...h, clauses: rest };
  }

  go(to: PlaceId, then?: () => void, careful = false) {
    const { g } = this;
    if (this.on) return;
    if (g.place === to) { then?.(); return; }
    const from = g.place as PlaceId;
    this.on = true;
    this.to = to;
    this.pending = null;
    g.settle();
    const legs: [number, number][] = [];
    for (let f = FLOOR[from]; f !== FLOOR[to];) { const n = f + Math.sign(FLOOR[to] - f); legs.push([f, n]); f = n; }
    // 바깥놀이는 자주 오가니 계단을 건너뛴다.
    const stairs = !(from === 'in' && to === 'out') && !(from === 'out' && to === 'in') && legs.length > 0;
    const arrive = () => this.arrive(to, then, careful);
    if (!stairs) {
      g.kids.forEach((k, i) => { k.order([{ go: () => g.claim(k, 'door'), run: !careful, anim: careful ? 'coverMouth' : undefined, face: careful ? 'calm' : 'joy' }, { anim: careful ? 'stand' : 'wave', secs: 30, face: careful ? 'calm' : 'joy' }], 'order', i * 0.04); });
      if (careful) g.say(g.kids[0], '조심조심 나가요');
      g.later(careful ? 4 : 2.2, () => g.curtain(arrive));
      return;
    }
    const climb = (n: number): void => { g.curtain(() => { if (n < legs.length) this.climb(legs[n], careful, () => climb(n + 1)); else arrive(); }); };
    if (careful) { g.kids.forEach((k, i) => k.order([{ go: () => g.claim(k, 'door'), anim: 'coverMouth' }, { anim: 'stand', secs: 30 }], 'order', i * 0.1)); g.say(g.kids[0], '조심조심 나가요'); g.later(4, () => climb(0)); return; }
    // 한 줄로 서고, 다 서면 앞사람부터 걸어 나간다.
    const row = g.lined();
    const ready = new Set<Kid>();
    let start = Infinity, told = false, clock = 0;
    row.forEach((k, i) => k.order([
      { go: () => g.claim(k, 'line', i), run: true, face: 'joy' },
      { anim: 'attention', secs: 40, face: 'happy', start: () => { ready.add(k); }, until: () => clock > start + i * 0.32 },
      { go: () => g.claim(k, 'door'), face: 'joy' },
      { anim: 'attention', secs: 40, face: 'joy' },
    ], 'order', i * 0.06));
    this.wait = (dt) => {
      clock += dt;
      if (start === Infinity && (ready.size === g.kids.length || clock > 9)) { start = clock + 1.4; }
      if (start < Infinity && !told) { told = true; g.say(row[0], g.leaders.length ? '내가 앞장' : '줄 섰어요'); }
      if (clock > start + 2.6) { this.wait = null; climb(0); }
    };
  }
  private wait: ((dt: number) => void) | null = null;

  private climb([from, to]: [number, number], careful: boolean, done: () => void) {
    if (!this.on) return;
    const { g } = this;
    const s = g.stairs;
    s.floors(Math.min(from, to));
    this.dir = Math.sign(to - from);
    this.t = 0;
    this.climbing = true;
    g.show('stairs');
    const d = this.dir;
    g.lined().forEach((k, i) => {
      // 가는 길에 앞장설 친구가 바뀌면 옆으로 비켜 걸으며 자리를 바꾼다.
      let at = i, last = 0;
      k.interrupt();
      k.enter(s, d * (-3.5 - i * GAP), LANE);
      const walk: Step = {
        anim: 'walk', secs: 60, face: careful ? 'calm' : 'joy',
        ride: () => {
          const want = g.lined().indexOf(k), dt = this.t - last;
          last = this.t;
          at += Math.max(-1.6 * dt, Math.min(1.6 * dt, want - at));
          const x = Math.min(9, -3.5 - at * GAP + this.t * SPEED) * d;
          const pass = Math.min(1, Math.abs(want - at)) * (want < at ? 0.42 : 0);
          k.hidden = Math.abs(x) > 8.7;
          return { x, z: LANE + pass, y: s.stepAt(x), yaw: (d * Math.PI) / 2, anim: careful ? 'coverMouth' : 'walk', animT: this.t * SPEED * 7.4 + i * 1.3 };
        },
      };
      k.order([walk]);
      k.yaw = (d * Math.PI) / 2;
    });
    // 선생님은 줄 옆에서 한 걸음 앞서 걸으며 아이들을 돌아본다.
    const n = g.kids.length;
    const guide = () => {
      const lead = -3.5 + this.t * SPEED;
      const x = Math.max(s.bounds.x0, Math.min(s.bounds.x1, (lead + 2.3) * d));
      const mid = (lead - Math.min(n - 1, 5) * GAP * 0.5) * d;
      return { x, z: 1.1, yaw: Math.atan2(mid - x, LANE - 1.1), pitch: Math.atan2(s.floorAt(mid) + 0.75 - s.floorAt(x) - 1.5, Math.hypot(mid - x, 1.8)) };
    };
    const p = guide();
    g.director.enter(s, p);
    g.director.pitch = p.pitch;
    g.director.guide = guide;
    g.later(0.9, () => { if (this.climbing) g.say(g.kids[Math.min(1, n - 1)], careful ? '조심조심 나가요' : '한 칸 한 칸'); });
    this.wait = (dt) => {
      this.t += dt;
      if (this.t * SPEED > 11.2) { this.wait = null; this.climbing = false; done(); }
    };
  }

  private arrive(to: PlaceId, then: (() => void) | undefined, careful: boolean) {
    const { g } = this;
    const e = ENTRY[to];
    g.show(to);
    g.lined().forEach((k, i) => {
      k.interrupt();
      k.enter(g.area, e.x + (i % 4) * 0.58 * e.way, e.z + Math.floor(i / 4) * 0.58);
      k.yaw = e.way * 1.3;
      k.order([{ go: () => (careful ? g.claim(k, 'mat', i) : g.wander(k)), run: !careful, face: 'joy' }], careful ? 'order' : 'idle', i * 0.08);
    });
    this.on = false;
    g.director.wide();
    const later = this.pending;
    this.pending = null;
    if (later) perform(g, later);
    else then?.();
  }
  /** 가는 길에 무슨 일이 생겨도 계단이나 빈 복도에 남지 않고 가려던 곳에 닿는다. */
  rescue() { if (!this.on) return; this.wait = null; this.climbing = false; this.arrive(this.to, undefined, false); }
  private spent = 0;
  update(dt: number) {
    if (!this.on) { this.spent = 0; return; }
    if ((this.spent += dt) > 75) { this.rescue(); return; }
    this.wait?.(dt);
  }
}
