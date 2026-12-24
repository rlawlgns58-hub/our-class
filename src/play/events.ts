// 돌발상황 표. 새 상황은 여기에 한 항목을 더한다.
//
// 놀림거리가 되지 않게 지키는 것:
// - 몸 실수, 때리기, 따돌림, 외모·먹는 양, 등수·비교는 넣지 않는다.
// - 누가 울거나 넘어지면 옆 친구가 다가와 돕는다. 웃는 친구는 없다.
// - 울기, 다투기, 쏟기, 넘어지기는 돌아가며 겪는다 (fair).
import type * as THREE from 'three';
import type { Kid } from '../kids/kid';
import { PROPS } from '../world/props';
import type { Line } from '../voice/lines';
import type { Game } from './game';
import { LONG, SCENES, toEvent } from './scenes';

type Where = 'in' | 'out' | 'cafe' | 'gym';
export type Fair = 'cry' | 'fight' | 'spill' | 'fall';
export interface Happening {
  def: EventDef;
  kids: Kid[];
  helper: Kid | null;
  t: number;
  props: THREE.Object3D[];
  solved: boolean;
  flag: boolean;
}
export interface EventDef {
  id: string;
  /** 부모 설정에 보이는 이름 */
  label: string;
  count: 1 | 2;
  where: Where | 'any' | Where[];
  /** 고르게 돌려야 하는 종류 */
  fair?: Fair;
  /** 이 명령을 들으면 풀린다 */
  solve: string[];
  /** 풀리면서 그 명령도 그대로 하는 것 */
  alsoDo?: string[];
  /** 이름만 불러도 풀린다 */
  byName?: boolean;
  /** 물어본 것이라 무슨 말로 대답해도 풀린다 */
  free?: boolean;
  /** scenes.ts에서 온 상황 */
  extra?: boolean;
  /** 풀린 뒤 소품을 남겨 두는 시간(초) */
  keep?: (by: string | null) => number;
  /** 소품을 치우는 법. 없으면 떼어 내기만 한다. */
  drop?: (o: THREE.Object3D) => void;
  begin(g: Game, h: Happening): void;
  tick?(g: Game, h: Happening): void;
  good(g: Game, h: Happening, by: string): void;
  /** 저절로 풀릴 때. 없으면 조용히 하던 놀이로 돌아간다. */
  fade?(g: Game, h: Happening): void;
}

const put = (g: Game, h: Happening, o: THREE.Object3D, x: number, y: number, z: number, k: Kid) => {
  o.position.set(x, y, z);
  k.area.group.add(o);
  h.props.push(o);
  return o;
};
const thanks = (g: Game, k: Kid, line: Line | '', anim = 'cheer') =>
  k.order([{ anim, secs: 1.8, face: 'joy', yaw: 0, say: line }], 'event');
/** 옆 친구가 다가와 돕는다. */
const callHelper = (g: Game, h: Happening, anim: string, prop?: 'tissue', line: Line = '괜찮아?') => {
  const who = h.kids[0];
  const f = g.nearest(who, (k) => !k.busy && !h.kids.includes(k));
  if (!f) return;
  h.helper = f;
  f.order([
    { go: () => g.near(f, who, 0.62), run: true, start: () => { if (prop) g.hold(f, prop); } },
    { anim, secs: LONG, face: 'calm', say: line, yaw: undefined, start: (k) => { k.yaw = Math.atan2(who.x - k.x, who.z - k.z); k.lookAt = who; }, end: () => g.hold(f, null) },
  ], 'event');
};

const BASIC: EventDef[] = [
  {
    id: 'tower', label: '블록 탑이 무너져 울먹임', count: 1, where: 'in', fair: 'cry',
    solve: ['okay', 'help', 'no-cry', 'hug', 'good', 'love', 'best'],
    begin(g, h) {
      const k = h.kids[0];
      k.order([
        { go: { ...g.open(k, 1), yaw: 0.5 } },
        {
          anim: 'build', secs: 3.6, face: 'happy',
          start: () => ['#f0785a', '#ffc94d', '#5aa9e6', '#7cc47f', '#b79be8'].forEach((c, i) => put(g, h, PROPS.cube(c), k.x + Math.sin(k.yaw) * 0.42, 0.08 + i * 0.16, k.z + Math.cos(k.yaw) * 0.42, k)),
          end: () => { if (h.solved) return; h.flag = true; h.t = 0; g.sound.effect('crash'); g.director.notice(h.kids); },
        },
        { anim: 'cry', secs: LONG, face: 'cry', say: '무너졌어요' },
      ], 'event');
    },
    tick(g, h) {
      if (!h.flag) return;
      h.props.forEach((p, i) => {
        const u = Math.min(1, h.t * 1.8);
        const a = i * 1.9;
        p.position.y = Math.max(0.08, 0.08 + i * 0.16 * (1 - u * u));
        if (u < 1) { p.position.x += Math.sin(a) * 0.012 * i; p.position.z += Math.cos(a) * 0.012 * i; p.rotation.z = u * a; p.rotation.y = a; }
        else p.rotation.z = Math.round(p.rotation.z / (Math.PI / 2)) * (Math.PI / 2);
      });
      if (h.t > 3 && !h.helper) callHelper(g, h, 'give');
    },
    good(g, h, by) { thanks(g, h.kids[0], by === 'help' ? '고맙습니다!' : '다시 만들래요!'); if (h.helper) thanks(g, h.helper, '', 'clap'); g.hearts(h.kids[0]); },
  },
  {
    id: 'tug', label: '장난감 하나를 둘이 잡아당김', count: 2, where: 'in', fair: 'fight',
    solve: ['yield', 'play-together', 'sorry', 'share', 'no-fight', 'stop', 'hold-hands', 'okay'],
    begin(g, h) {
      const [a, b] = h.kids;
      const p = g.open(a, 1.1);
      const car = PROPS.toyCar();
      a.order([{ go: { x: p.x - 0.36, z: p.z, yaw: Math.PI / 2 } }, { anim: 'tug', secs: LONG, face: 'effort', yaw: Math.PI / 2, start: () => put(g, h, car, p.x, 0.62, p.z, a) }], 'event');
      b.order([{ go: { x: p.x + 0.36, z: p.z, yaw: -Math.PI / 2 }, run: true }, { anim: 'tug', secs: LONG, face: 'effort', yaw: -Math.PI / 2, say: '내가 먼저야!' }], 'event');
    },
    tick(_g, h) { const p = h.props[0]; if (p && !h.solved) { p.userData.x ??= p.position.x; p.position.x = p.userData.x + Math.sin(h.t * 4) * 0.05; } },
    good(g, h, by) {
      const [a, b] = h.kids;
      const polite = by === 'sorry';
      a.order([{ anim: polite ? 'sorry' : 'give', secs: 2.2, face: polite ? 'shy' : 'happy', yaw: Math.PI / 2, say: polite ? '미안해' : '너 먼저 해' }, { anim: 'cheer', secs: 1.5, face: 'joy', yaw: Math.PI / 2 }], 'event');
      b.order([{ anim: polite ? 'sorry' : 'stand', secs: 2.2, face: polite ? 'shy' : 'happy', yaw: -Math.PI / 2 }, { anim: 'cheer', secs: 1.5, face: 'joy', yaw: -Math.PI / 2, say: '같이 놀자!' }], 'event');
      g.hearts(a);
    },
  },
  {
    id: 'running', label: '교실에서 뛰어다님', count: 1, where: 'in',
    solve: ['walk', 'sit', 'stop', 'go-seat', 'gather-mat', 'freeze'], alsoDo: ['sit', 'go-seat', 'gather-mat'],
    begin(g, h) {
      const k = h.kids[0];
      const loop: [number, number][] = [[3.7, 0.4], [3.4, 3.4], [-3.4, 3.4], [-3.8, 0.2]];
      k.order(Array.from({ length: 16 }, (_, i) => ({ go: { x: loop[i % 4][0], z: loop[i % 4][1] }, run: true, face: 'joy' as const, say: i === 0 ? '우와아!' : undefined })), 'event');
    },
    good(g, h, by) { if (by !== 'sit' && by !== 'go-seat' && by !== 'gather-mat') thanks(g, h.kids[0], '네, 걸을게요', 'shy'); },
  },
  {
    id: 'spill', label: '우유를 쏟음 (친구가 휴지를 가져옴)', count: 1, where: 'in', fair: 'spill',
    solve: ['okay', 'wipe', 'help', 'tissue', 'tidy'],
    begin(g, h) {
      const k = h.kids[0];
      const p = g.open(k, 0.9);
      g.hold(k, 'cup');
      k.order([
        { go: { ...p, yaw: 0 } },
        { anim: 'drink', secs: 1.6, face: 'happy', yaw: 0, end: () => { g.hold(k, null); if (h.solved) return; g.sound.effect('splash'); put(g, h, PROPS.puddle(), k.x + 0.05, 0, k.z + 0.42, k); h.flag = true; h.t = 0; g.director.notice(h.kids); } },
        { anim: 'sad', secs: LONG, face: 'sad', yaw: 0, say: '쏟았어요' },
      ], 'event');
    },
    tick(g, h) { if (h.flag && h.t > 1.6 && !h.helper) callHelper(g, h, 'give', 'tissue', '여기 휴지!'); },
    good(g, h) {
      const k = h.kids[0];
      const wipe = (who: Kid) => who.order([{ anim: 'wipe', secs: 3, face: 'happy' }, { anim: 'cheer', secs: 1.5, face: 'joy', say: who === k ? '깨끗해졌어요!' : undefined }], 'event');
      h.kids.forEach(wipe);
      if (h.helper) { const f = h.helper; g.hold(f, null); f.order([{ go: { x: k.x + 0.7, z: k.z + 0.35 } }, { anim: 'wipe', secs: 2.2, face: 'happy', yaw: -1.3 }, { anim: 'cheer', secs: 1.4, face: 'joy', yaw: 0 }], 'event'); }
      const puddle = h.props[0];
      if (puddle) g.fadeProp(puddle, 3);
      h.props = [];
    },
    fade(g, h) { this.good(g, h, 'okay'); },
  },
  {
    id: 'toilet', label: '"화장실 가고 싶어요"', count: 1, where: 'in',
    solve: ['toilet', 'yes', 'okay', 'go-see'],
    begin(g, h) { const k = h.kids[0]; k.order([{ go: () => g.claim(k, 'front'), run: true }, { anim: 'hop', secs: LONG, face: 'puzzled', yaw: 0, say: '화장실 가고 싶어요' }], 'event'); },
    good(g, h) { g.toToilet(h.kids[0], 'event'); },
    fade(g, h) { g.toToilet(h.kids[0], 'event'); },
  },
  {
    id: 'show', label: '그림 자랑', count: 1, where: 'in',
    solve: ['good', 'best', 'pretty', 'love', 'thanks', 'okay', 'clap'],
    begin(g, h) {
      const k = h.kids[0];
      k.order([
        { go: () => g.claim(k, 'art'), run: true }, { anim: 'draw', secs: 2.5, face: 'happy' },
        { go: () => g.claim(k, 'front'), run: true },
        { anim: 'show', secs: LONG, face: 'proud', yaw: 0, say: '이거 보세요!', start: () => { const d = PROPS.drawing(); d.position.set(0, 0.56, 0.36); d.rotation.x = -0.12; k.body.root.add(d); h.props.push(d); g.director.notice(h.kids); } },
      ], 'event');
    },
    good(g, h) { h.kids[0].order([{ anim: 'cheer', secs: 2.4, face: 'joy', yaw: 0, say: '고맙습니다!' }], 'event'); g.hearts(h.kids[0]); },
  },
  {
    id: 'what', label: '"뭐 하고 놀까요?"', count: 1, where: 'any',
    solve: ['blocks', 'house', 'book', 'draw', 'slide', 'play', 'play-together', 'dance', 'music-on', 'sing', 'tidy', 'go-out'],
    alsoDo: ['blocks', 'house', 'book', 'draw', 'slide', 'play', 'play-together', 'dance', 'music-on', 'sing', 'tidy', 'go-out'],
    begin(g, h) { const k = h.kids[0]; k.order([{ go: () => g.claim(k, 'front') }, { anim: 'think', secs: LONG, face: 'puzzled', yaw: 0, say: '뭐 하고 놀까' }], 'event'); },
    good() { /* 시킨 놀이를 그대로 한다 */ },
  },
  {
    id: 'trip', label: '넘어짐', count: 1, where: 'any', fair: 'fall',
    solve: ['okay', 'stand', 'help', 'no-cry', 'hug'],
    begin(g, h) {
      const k = h.kids[0];
      k.order([{ go: () => g.wander(k), run: true, face: 'joy' }, { anim: 'fall', secs: LONG, face: 'sad', say: '아야!', start: () => { g.sound.effect('drop'); h.flag = true; h.t = 0; g.director.notice(h.kids); } }], 'event');
    },
    tick(g, h) { if (h.flag && h.t > 1.4 && !h.helper) callHelper(g, h, 'give', undefined, '괜찮아? 손 잡아'); },
    good(g, h) { thanks(g, h.kids[0], '이제 괜찮아요!'); if (h.helper) thanks(g, h.helper, ''); },
  },
  {
    id: 'mom', label: '엄마가 보고 싶다고 함', count: 1, where: 'in', fair: 'cry',
    solve: ['okay', 'hug', 'love', 'no-cry', 'help'],
    begin(g, h) { const k = h.kids[0]; k.order([{ go: () => g.claim(k, 'front') }, { anim: 'sad', secs: LONG, face: 'sad', yaw: 0, say: '엄마 보고 싶어요' }], 'event'); },
    good(g, h) { const k = h.kids[0]; k.order([{ anim: 'hug', secs: 2.6, face: 'happy', yaw: 0, say: '선생님, 좋아요' }, { anim: 'cheer', secs: 1.4, face: 'joy' }], 'event'); g.hearts(k); },
  },
  {
    id: 'whisper', label: '둘이 소곤소곤 떠듦', count: 2, where: 'any',
    solve: ['quiet', 'stop', 'sit'],
    begin(g, h) {
      const [a, b] = h.kids;
      const p = g.open(a, 1);
      const one = (k: Kid, o: Kid, s: number) => k.order([{ go: { x: p.x + s * 0.36, z: p.z, yaw: s * -0.6 } }, { anim: 'whisper', secs: LONG, face: 'joy', yaw: s * -0.6, say: s < 0 ? '소곤소곤' : undefined, start: () => { k.lookAt = o; } }], 'event');
      one(a, b, -1); one(b, a, 1);
    },
    good(g, h) { h.kids.forEach((k) => k.order([{ anim: 'shh', secs: 2.4, face: 'happy', yaw: 0 }, { anim: 'sit', secs: 5, face: 'happy', yaw: 0 }], 'event')); },
  },
  {
    id: 'doze', label: '꾸벅꾸벅 좀', count: 1, where: 'in',
    solve: ['stand', 'okay', 'clap'], byName: true,
    begin(g, h) { const k = h.kids[0]; k.order([{ go: () => g.claim(k, 'mat') }, { anim: 'doze', secs: LONG, face: 'sleepy' }], 'event'); },
    good(g, h) { h.kids[0].order([{ anim: 'stretch', secs: 2.2, face: 'surprised', yaw: 0, say: '네! 일어났어요!' }], 'event'); },
  },
  {
    id: 'sneeze', label: '재채기', count: 1, where: 'any',
    solve: ['tissue', 'wash-hands', 'okay', 'help'], alsoDo: ['wash-hands'],
    begin(g, h) { const k = h.kids[0]; k.order([{ anim: 'sneeze', secs: 2, face: 'effort', say: '에, 에취!' }, { anim: 'think', secs: LONG, face: 'puzzled' }], 'event'); setTimeout(() => { if (!h.solved) g.sound.effect('sneeze'); }, 900); },
    good(g, h, by) { if (by !== 'wash-hands') { const k = h.kids[0]; g.hold(k, 'tissue'); k.order([{ anim: 'eat' === by ? 'eat' : 'cry', secs: 1.6, face: 'happy', end: () => g.hold(k, null) }, { anim: 'bow', secs: 1.8, face: 'happy', say: '고맙습니다!', yaw: 0 }], 'event'); } },
  },
  {
    id: 'window', label: '창밖에 나비·비·눈', count: 2, where: ['in', 'out'],
    solve: ['go-see', 'sit', 'go-seat', 'gather-mat', 'yes'], alsoDo: ['go-see', 'sit', 'go-seat', 'gather-mat'],
    begin(g, h) {
      const [a, b] = h.kids;
      const what = g.place === 'out' ? 'day' : (['day', 'rain', 'snow'] as const)[Math.floor(Math.random() * 3)];
      if (what !== 'day') g.setWeather(what);
      const line = what === 'day' ? '나비다!' : what === 'rain' ? '비 와요!' : '눈 와요!';
      const flap = PROPS.butterfly();
      if (what === 'day') put(g, h, flap, a.x, 1.9, g.place === 'out' ? 0 : -5.2, a);
      for (const k of [a, b]) k.order([{ go: () => (g.place === 'out' ? g.wander(k) : g.claim(k, 'window')), run: true }, { anim: 'point', secs: LONG, face: 'surprised', say: k === a ? line : undefined }], 'event');
    },
    tick(_g, h) {
      const p = h.props[0];
      if (!p) return;
      const t = h.t;
      const z = p.userData.z ??= p.position.z;
      p.position.set(h.kids[0].x + Math.sin(t * 0.7) * 1.3, 1.75 + Math.sin(t * 2.1) * 0.22, z + Math.sin(t * 1.1) * 0.25);
      p.rotation.y = Math.sin(t * 0.7) * 0.6;
      const f = Math.sin(t * 16) * 1.0;
      p.children[0].rotation.y = -f; p.children[1].rotation.y = f;
    },
    good() { /* 시킨 대로 함께 보러 가거나 자리로 돌아간다 */ },
  },
  {
    id: 'lace', label: '신발 끈이 풀림', count: 1, where: 'any',
    solve: ['tie', 'help', 'come-here', 'come-front', 'okay', 'shoes'],
    begin(g, h) { const k = h.kids[0]; k.order([{ anim: 'putOn', secs: 3, face: 'puzzled' }, { anim: 'think', secs: LONG, face: 'puzzled', say: '끈이 풀렸어요' }], 'event'); },
    good(g, h) { const k = h.kids[0]; k.order([{ go: () => g.claim(k, 'front') }, { anim: 'one-leg', secs: 2.2, face: 'happy', yaw: 0 }, { anim: 'bow', secs: 1.9, face: 'joy', yaw: 0, say: '고맙습니다!' }], 'event'); },
  },
  {
    id: 'birthday', label: '생일인 친구', count: 1, where: 'in',
    solve: ['congrats', 'sing', 'clap', 'dance', 'love', 'music-on'], alsoDo: ['dance', 'music-on'],
    begin(g, h) {
      const k = h.kids[0];
      const hat = PROPS.partyHat();
      k.body.joints.head.add(hat);
      h.props.push(hat);
      k.order([{ go: () => g.claim(k, 'front', 0) }, { anim: 'show', secs: LONG, face: 'proud', yaw: 0, say: '오늘 생일이에요!', start: () => { const c = PROPS.cake(); c.position.set(0, 0.47, 0.34); c.scale.setScalar(0.8); k.body.root.add(c); h.props.push(c); g.director.notice(h.kids); } }], 'event');
    },
    good(g, h, by) {
      if (by === 'dance' || by === 'music-on') return;
      const k = h.kids[0];
      const cake = h.props[1];
      k.order([{ anim: 'show', secs: 4.5, face: 'joy', yaw: 0 }, { anim: 'cheer', secs: 2, face: 'joy', yaw: 0, say: '고마워, 얘들아!', start: () => cake?.removeFromParent() }], 'event');
      g.sound.effect('bell');
      g.kids.filter((o) => o !== k && !o.busy).forEach((o, i) => o.order([{ go: () => g.claim(o, 'dance') }, { anim: i % 2 ? 'clap' : 'cheer', secs: 4.5, face: 'joy', yaw: 0, say: i === 0 ? '생일 축하해!' : undefined }], 'order', i * 0.1));
      g.hearts(k);
    },
  },
];
export const EVENTS: EventDef[] = [...BASIC, ...SCENES.map(toEvent)];
const fits = (e: EventDef, place: string) => e.where === 'any' ? place !== 'stairs' : e.where === place || (Array.isArray(e.where) && e.where.some((w) => w === place));

export class Events {
  live: Happening[] = [];
  /** 풀렸지만 소품이 잠깐 남은 것 */
  private kept: Happening[] = [];
  off = new Set<string>();
  private wait = 24;
  private had: Record<Fair, Set<number>> = { cry: new Set(), fight: new Set(), spill: new Set(), fall: new Set() };
  /** 한 번씩 다 나올 때까지 같은 상황을 되풀이하지 않는다. */
  private seen = new Set<string>();
  private rest = new Map<number, number>();
  constructor(private g: Game) {}

  /** 같은 종류를 모두 한 번씩 겪기 전에는 같은 아이를 다시 고르지 않는다. */
  private choose(def: EventDef): Kid[] | null {
    const here = def.fair ? this.had[def.fair] : null;
    if (here && this.g.kids.every((k) => here.has(k.id))) here.clear();
    let pool = this.g.kids.filter((k) => !k.busy && !k.hidden && !here?.has(k.id));
    // 최근에 겪은 아이는 뒤로
    pool = pool.map((k) => ({ k, r: (this.rest.get(k.id) ?? 0) + Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.k);
    if (def.fair === 'fight' && pool.length === 1) { const extra = this.g.kids.find((k) => !k.busy && k !== pool[0]); if (extra) pool.push(extra); }
    return pool.length >= def.count ? pool.slice(0, def.count) : null;
  }

  /** 지금 벌어진 상황을 겪는 아이의 상황 */
  of(k: Kid) { return this.live.find((h) => !h.solved && h.kids.includes(k)); }
  /** 선생님이 시켜서 일어나는 상황. 놀고 있던 아이도 불러온다. */
  call(id: string, first?: Kid) {
    const def = EVENTS.find((e) => e.id === id);
    if (!def) return null;
    const free = this.g.kids.filter((k) => !k.hidden && k.area === this.g.area && k !== first).sort((a, b) => Number(a.busy) - Number(b.busy) || Math.random() - 0.5);
    const kids = [...(first ? [first] : []), ...free].slice(0, def.count);
    if (kids.length < def.count) return null;
    kids.forEach((k) => { this.drop(k); this.g.hold(k, null); });
    return this.trigger(id, kids);
  }
  /** 이 장소에서 일어날 수 있는 것 가운데 아직 안 나온 하나 */
  next(): Happening | null {
    let list = EVENTS.filter((e) => !this.off.has(e.id) && fits(e, this.g.place) && !this.live.some((h) => h.def.id === e.id));
    const fresh = list.filter((e) => !this.seen.has(e.id));
    if (fresh.length) list = fresh; else list.forEach((e) => this.seen.delete(e.id));
    for (let n = 0; n < 6 && list.length; n++) { const h = this.trigger(list[Math.floor(Math.random() * list.length)].id); if (h) return h; }
    return null;
  }
  trigger(id: string, who?: Kid[]): Happening | null {
    const def = EVENTS.find((e) => e.id === id);
    if (!def) return null;
    if (!fits(def, this.g.place)) return null;
    const kids = who ?? this.choose(def);
    if (!kids) return null;
    kids.forEach((k) => { this.g.dance.leave(k); if (def.fair) this.had[def.fair].add(k.id); this.rest.set(k.id, performance.now() / 1000); });
    const h: Happening = { def, kids, helper: null, t: 0, props: [], solved: false, flag: false };
    this.live.push(h);
    this.seen.add(id);
    this.wait = Math.max(this.wait, 14);
    def.begin(this.g, h);
    if (!def.extra) { this.g.ui.offer(kids[0], def.solve.slice(0, 3)); if (def.id !== 'doze' && def.id !== 'tower' && def.id !== 'spill') this.g.director.notice(kids); }
    return h;
  }

  update(dt: number) {
    for (const h of this.kept) { h.t += dt; if (h.def.extra) h.def.tick?.(this.g, h); }
    for (const h of [...this.live]) {
      h.t += dt;
      h.def.tick?.(this.g, h);
      if (h.t > (h.def.extra ? 60 : 45)) this.finish(h, null);
    }
    if (!this.g.day.calm || this.g.activity || this.g.travel.on || this.g.dance.on || this.g.paused || this.g.dressing) return;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = 32 + Math.random() * 18;
      if (this.live.length < 2) this.next();
    }
  }

  /**
   * 명령이 지금 벌어진 상황을 푸는지 본다.
   * skip이면 명령은 여기서 끝난 것이고, kids가 있으면 그 아이들이 명령을 이어서 한다.
   */
  hear(id: string, who: Kid[] | 'all' | null): { solved: boolean; skip: boolean; kids?: Kid[] } {
    const hits = this.live.filter((h) => !h.solved && h.def.solve.includes(id) && (who === null || who === 'all' || h.kids.some((k) => who.includes(k))));
    if (!hits.length) return { solved: false, skip: false };
    let skip = true;
    const kids: Kid[] = [];
    for (const h of hits) {
      const also = !!h.def.alsoDo?.includes(id);
      if (also) { skip = false; kids.push(...h.kids); }
      this.finish(h, id);
    }
    // "블록 해"는 물어본 아이에게 한 말이다. "춤추자"와 "보러 가자"는 모두에게 한 말이다.
    const forAll = ['dance', 'music-on', 'go-see', 'go-out', 'slide'].includes(id);
    return { solved: true, skip, kids: who === null && !forAll && kids.length ? kids : undefined };
  }
  /** 명령이 아닌 말을 들음. 아이가 물어본 것이 있으면 그 대답으로 듣는다. */
  heard(who: Kid[]): boolean {
    const h = this.live.find((e) => !e.solved && e.def.free && (!who.length || e.kids.some((k) => who.includes(k))));
    if (h) this.finish(h, 'say');
    return !!h;
  }
  called(k: Kid): boolean {
    const h = this.live.find((e) => !e.solved && e.def.byName && e.kids.includes(k));
    if (h) this.finish(h, 'name');
    return !!h;
  }
  /** 아이가 다른 명령을 받으면 그 상황은 끝난다. */
  drop(k: Kid) {
    this.g.activity?.leave(k);
    for (const h of [...this.live]) {
      if (h.helper === k) h.helper = null;
      if (h.kids.includes(k)) { h.solved = true; this.clean(h); h.kids.filter((o) => o !== k && o.doing === 'event').forEach((o) => o.order([])); this.freeHelper(h); }
    }
  }
  private freeHelper(h: Happening) { const f = h.helper; if (f && f.doing === 'event' && f.now?.secs === LONG) f.order([{ anim: 'stand', secs: 0.8, face: 'happy' }], 'event'); }
  private clean(h: Happening, keep = 0) {
    this.live = this.live.filter((e) => e !== h);
    if (!this.live.length) this.g.ui.offer(null, []);
    const away = () => { this.kept = this.kept.filter((o) => o !== h); h.props.forEach((p) => (h.def.drop ? h.def.drop(p) : p.removeFromParent())); };
    if (!keep) away();
    else { h.t = 0; this.kept.push(h); this.g.later(keep, away); }
  }
  private finish(h: Happening, by: string | null) {
    if (h.solved) return;
    h.solved = true;
    if (by) { this.g.sound.effect('chime'); h.def.good(this.g, h, by); }
    else if (h.def.fade) h.def.fade(this.g, h);
    else for (const k of h.kids) if (k.doing === 'event') k.order([{ anim: 'stretch', secs: 2, face: 'happy' }], 'event');
    this.freeHelper(h);
    this.clean(h, h.def.keep?.(by) ?? (h.def.id === 'birthday' ? 7 : 0));
  }
  clear() { for (const h of [...this.live]) { h.solved = true; this.clean(h); } }
}
