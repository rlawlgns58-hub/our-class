// 유치원 전체를 잇는 곳: 아이들, 장소, 말, 돌발상황, 카메라
import * as THREE from 'three';
import { Director } from '../camera/director';
import { idle } from '../kids/brain';
import { Kid, type Place, type Step } from '../kids/kid';
import { personalityFor } from '../kids/personality';
import { defaultLook, OUTFITS, type Look } from '../kids/wardrobe';
import type { Roster } from '../settings/roster';
import { parse, parseBest, REMEMBER_MS, type Heard } from '../voice/parser';
import type { Friend } from '../voice/names';
import type { Line } from '../voice/lines';
import { Speaker } from '../voice/speaker';
import { Classroom, type Area, type Sky, type Toy } from '../world/classroom';
import { Playground } from '../world/playground';
import { PROPS, type PropId } from '../world/props';
import type { SpotKind } from '../world/spots';
import { Dance } from './dance';
import { Events } from './events';
import { updateMimic } from './mimic';
import { Sound } from './music';
import { perform } from './perform';
import { Day } from './schedule';

export interface GameUi {
  curtain(mid: () => void): void;
  openWardrobe(k: Kid): void;
  saveLook(k: Kid): void;
}

export class Game {
  readonly scene = new THREE.Scene();
  readonly sound = new Sound();
  readonly speaker = new Speaker(this.sound);
  readonly director = new Director();
  readonly room: Classroom;
  readonly yard = new Playground();
  readonly dance = new Dance(this.sound);
  readonly day = new Day(this);
  readonly events = new Events(this);
  kids: Kid[] = [];
  place: 'in' | 'out' = 'in';
  frozen = false;
  paused = false;
  dressing = false;
  mischief = true;
  /** "선생님 따라 해" 뒤에는 이름을 말하지 않아도 모두 따라 한다 */
  echo = false;
  afterTidy = false;
  slider: Kid | null = null;
  private memory: { kids: Kid[]; before: Kid[]; at: number } = { kids: [], before: [], at: -1e9 };
  private hemi = new THREE.HemisphereLight('#fff6e6', '#d9a978', 1.75);
  private sun = new THREE.DirectionalLight('#fff1d6', 2.3);
  private wantLight = { hemi: 1.75, sun: 2.3, color: new THREE.Color('#fff1d6'), bg: new THREE.Color('#ffe9cf') };
  private bg = new THREE.Color('#ffe9cf');
  private quick = new Map<string, number>();

  constructor(public roster: Roster, private ui: GameUi) {
    this.room = new Classroom(roster.friends.length);
    this.scene.background = this.bg;
    this.scene.add(this.room.group, this.yard.group, this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 5;
    Object.assign(this.sun.shadow.camera, { left: -8.5, right: 8.5, top: 8.5, bottom: -8.5, near: 1, far: 30 });
    this.populate();
  }

  populate() {
    for (const k of this.kids) { k.interrupt(); k.body.dispose(); }
    this.kids = this.roster.friends.slice(0, 24).map((f, i) => new Kid(i, f.name, this.lookFor(f, i), personalityFor(i, f.personality), {
      beat: () => this.sound.beat,
      frozen: () => this.frozen,
      teacher: (k) => new THREE.Vector3(this.director.camera.position.x - k.area.ox, this.director.camera.position.y, this.director.camera.position.z),
      speak: (k, line) => this.say(k, line),
      step: (k) => idle(this, k),
    }, f.gender ?? null));
    this.day.arrive();
    this.showPlace();
  }
  private lookFor(f: Friend, i: number): Look {
    const d = defaultLook(i, f.gender);
    const given = (f.look && typeof f.look === 'object' ? f.look : {}) as Partial<Look>;
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    const look: Look = { ...d, ...given, colors: { ...(given.colors ?? d.colors) } };
    look.hair = str(f.hair) ?? look.hair;
    look.hairColor = str(f.hairColor) ?? look.hairColor;
    if (typeof f.glasses === 'boolean') look.glasses = f.glasses;
    if (str(f.outfitColor) && !given.top) look.colors.top = str(f.outfitColor)!;
    return look;
  }
  lookOf(k: Kid): Look { return this.lookFor(this.roster.friends[k.id], k.id); }

  // ── 말 듣기 ──
  /** 후보 여러 개 가운데 하나를 골라 실행한다. */
  hear(candidates: string[], final: boolean): Heard {
    const h = parseBest(candidates, this.roster.friends);
    const now = performance.now();
    // 급한 말은 문장이 끝나기 전에 바로 한다.
    for (const a of h.actions) {
      if (a.negated || !['freeze', 'unfreeze', 'stop'].includes(a.id)) continue;
      if (a.id === 'stop' && !this.dance.on) continue;
      if (now - (this.quick.get(a.id) ?? -1e9) < 3000) continue;
      if (!final) {
        this.quick.set(a.id, now);
        if (a.id === 'freeze') this.freeze();
        else if (a.id === 'unfreeze') this.unfreeze();
        else perform(this, { ...h, clauses: h.clauses.filter((c) => c.action.id === 'stop').slice(0, 1) });
      }
    }
    for (const k of this.byName(h.names.map((n) => n.name))) {
      if (k.attention <= 0) this.sound.effect('pop');
      k.attention = 5;
    }
    if (h.everyone) this.kids.forEach((k) => { k.attention = Math.max(k.attention, 2.5); });
    if (!final) return h;

    h.clauses = h.clauses.filter((c) => {
      const at = this.quick.get(c.action.id);
      if (at !== undefined && now - at < 3000) { this.quick.delete(c.action.id); return false; }
      return true;
    });
    const did = h.actions.length > 0;
    if (h.clauses.length) {
      if (this.echo) h.clauses.forEach((c) => { c.who ??= 'all'; });
      perform(this, h);
    }
    if (did) return h;

    if (h.names.length) {
      const kids = this.byName(h.names.map((n) => n.name));
      this.remember(kids);
      this.director.on(kids, 7);
      if (kids.map((k) => this.events.called(k)).some(Boolean)) return h;
      if (h.leftover) this.puzzled(kids[0]);
      else this.answer(kids);
    } else if (h.unsure.length) this.askWho(h.unsure);
    else if (h.everyone) { this.say(this.kids.find((k) => !k.hidden) ?? this.kids[0], '네, 선생님!'); this.director.wide(); }
    else if (h.leftover) { const k = this.recent()?.[0]; if (k) this.puzzled(k); }
    return h;
  }
  hearText(text: string) { return this.hear([text], true); }
  /** 글자만 보고 무엇을 찾았는지 알려 준다. 아이들은 움직이지 않는다. */
  look(text: string) { return parse(text, this.roster.friends); }

  private get teacher() { return this.roster.teacherCall || '선생님'; }
  /** 이름을 부르면 고개를 돌리고 대답한다. 손으로 누른 것도 같다. */
  call(k: Kid) { k.attention = 6; this.remember([k]); this.director.on([k], 8); this.sound.effect('pop'); if (!this.events.called(k)) this.answer([k]); }
  private answer(kids: Kid[]) {
    kids.forEach((k) => { k.attention = 6; if (!k.busy) k.order([{ anim: /sit|build|read/.test(k.animName) ? 'sit' : k.animName === 'chair' ? 'chair' : 'stand', secs: 5, face: 'happy', yaw: k.animName === 'chair' ? k.yaw : 0 }]); });
    this.say(kids[0], kids[0].nature.shy > 0.7 ? '네…' : '네, 선생님!');
  }
  puzzled(k: Kid) { k.attention = 4; if (!k.busy) k.order([{ anim: 'think', secs: 2.6, face: 'puzzled', yaw: 0 }]); this.say(k, '네?'); }
  /** 누구인지 헷갈리면 짐작하지 않고 둘이 함께 쳐다본다. */
  askWho(names: string[]) {
    const kids = this.byName(names);
    if (!kids.length) return;
    kids.forEach((k) => { k.attention = 5; if (!k.busy) k.order([{ anim: 'point', secs: 2.5, face: 'puzzled', yaw: 0 }]); });
    this.director.on(kids, 6);
    this.say(kids[0], '저요?');
  }
  say(k: Kid, line: Line) { k.talkUntil = k.clock + this.speaker.say(line, { seed: k.seed, shy: k.nature.shy, gender: k.gender, nth: this.kids.filter((o) => o.id < k.id && o.gender === k.gender).length }, this.teacher); }

  byName(names: string[]) { return names.map((n) => this.kids.find((k) => k.name === n)).filter((k): k is Kid => !!k); }
  remember(kids: Kid[]) {
    const one = kids.length === this.kids.length ? [] : kids;
    if (one.length !== this.memory.kids.length || one.some((k, i) => k !== this.memory.kids[i])) this.memory.before = this.memory.kids;
    this.memory.kids = one;
    this.memory.at = performance.now();
  }
  recent(): Kid[] | null { return this.memory.kids.length && performance.now() - this.memory.at <= REMEMBER_MS ? this.memory.kids : null; }
  /** "별이 따라 해" 직전에 부른 다른 아이 */
  recentBefore(leader: Kid): Kid[] {
    if (performance.now() - this.memory.at > REMEMBER_MS) return [];
    const now = this.memory.kids.filter((k) => k !== leader);
    return now.length ? now : this.memory.before.filter((k) => k !== leader);
  }

  // ── 자리 ──
  claim(k: Kid, kind: SpotKind, prefer?: number): Place {
    if (!k.area.spots.has(kind)) return { x: k.x, z: k.z };
    return k.area.spots.claim(kind, k, prefer);
  }
  /** 다른 아이 옆의 빈 곳. 자기 자신이면 한 걸음 옮길 곳. */
  near(k: Kid, o: Kid, d: number): Place {
    const back = Math.atan2(k.x - o.x, k.z - o.z);
    for (let i = 0; i < 12; i++) {
      const a = (k === o ? 0 : back) + Math.ceil(i / 2) * (i % 2 ? 0.5 : -0.5);
      const x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d;
      if (k.area.grid.free(x, z)) return { x, z, yaw: k === o ? 0 : Math.atan2(o.x - x, o.z - z) };
    }
    return { x: k.x, z: k.z };
  }
  /** 둘레가 비어 있는 곳 */
  open(k: Kid, room: number): { x: number; z: number } {
    for (let i = 0; i < 40; i++) {
      const x = -3.3 + Math.random() * 6.6, z = -0.3 + Math.random() * 3.6;
      if (k.area.grid.free(x, z) && this.kids.every((o) => o === k || o.area !== k.area || o.distance({ x, z }) > room)) return { x, z };
    }
    return { x: 0, z: 2.6 };
  }
  wander(k: Kid): Place {
    for (let i = 0; i < 30; i++) {
      const x = -4.4 + Math.random() * 8.8, z = -1.4 + Math.random() * 5;
      if (k.area.grid.free(x, z) && k.distance({ x, z }) > 1.6) return { x, z, yaw: (Math.random() - 0.5) * 1.6 };
    }
    return { x: k.x, z: k.z };
  }
  nearest(k: Kid, ok: (o: Kid) => boolean = (o) => !o.busy): Kid | null {
    return this.kids.filter((o) => o !== k && o.area === k.area && !o.hidden && ok(o)).sort((a, b) => k.distance(a) - k.distance(b))[0] ?? null;
  }
  partner(k: Kid) { const b = this.kids.find((o) => o.name === k.nature.buddy && !o.hidden); return b ?? this.nearest(k) ?? this.nearest(k, () => true); }

  // ── 장난감과 소품 ──
  toysLeft() { return this.room.toys.filter((t) => t.out && t.mesh.parent === this.room.group && !this.grabbed.has(t)).length; }
  private grabbed = new Set<Toy>();
  grabToy(k: Kid): Toy | null {
    this.grabbed.forEach((t) => { if (!t.out) this.grabbed.delete(t); });
    const t = this.room.toys.filter((o) => o.out && !this.grabbed.has(o) && o.mesh.parent === this.room.group).sort((a, b) => k.distance(a) - k.distance(b))[0];
    if (t) this.grabbed.add(t);
    return t ?? null;
  }
  /** 옮기다 만 장난감은 바닥에 내려놓는다. */
  private rescueToys() {
    for (const t of this.grabbed) {
      const held = t.mesh.parent !== this.room.group;
      const owner = this.kids.find((k) => t.mesh.parent === k.body.held);
      const working = owner ? /carry|pick/.test(owner.animName) || owner.walking : this.kids.some((k) => k.queue.some((s) => s.anim === 'pick' || s.anim === 'carry') || k.now?.anim === 'pick');
      if (working) continue;
      this.grabbed.delete(t);
      if (held && owner) { this.room.group.add(t.mesh); t.x = owner.x; t.z = owner.z + 0.3; t.mesh.position.set(t.x, 0, t.z); t.mesh.rotation.set(0, 1, 0); }
    }
  }
  private holding = new Map<Kid, THREE.Object3D>();
  hold(k: Kid, what: PropId | null) {
    this.holding.get(k)?.removeFromParent();
    this.holding.delete(k);
    if (!what) return;
    const o = PROPS[what]();
    k.body.held.add(o);
    this.holding.set(k, o);
  }
  private fading: { o: THREE.Object3D; t: number; secs: number }[] = [];
  fadeProp(o: THREE.Object3D, secs: number) { this.fading.push({ o, t: 0, secs }); }
  private floating: { o: THREE.Object3D; t: number; k: Kid; dx: number }[] = [];
  hearts(k: Kid) {
    for (let i = 0; i < 4; i++) {
      const o = PROPS.heart();
      o.castShadow = false;
      o.visible = false;
      k.area.group.add(o);
      this.floating.push({ o, t: -i * 0.22, k, dx: (i - 1.5) * 0.17 });
    }
  }
  /** 옆 친구들이 손뼉을 친다. */
  applaud(k: Kid) {
    this.sound.effect('clap');
    this.kids.filter((o) => o !== k && !o.busy && o.area === k.area && o.distance(k) < 4).slice(0, 5).forEach((o) => {
      const seat = /sit|read|build/.test(o.animName);
      o.order([{ anim: seat ? 'sitClap' : 'clap', secs: 2.2, face: 'joy', yaw: Math.atan2(k.x - o.x, k.z - o.z), start: () => { o.lookAt = k; }, end: () => { o.lookAt = null; } }]);
    });
  }

  // ── 얼음 땡 ──
  freeze() { if (this.frozen) return; this.frozen = true; this.sound.pause(); this.sound.effect('freeze'); this.director.wide(); }
  unfreeze() { if (!this.frozen) return; this.frozen = false; this.sound.resume(); this.sound.effect('pop'); }

  // ── 장소 옮기기 ──
  private traveling = false;
  travel(to: 'in' | 'out', then?: () => void) {
    if (this.traveling) return;
    this.traveling = true;
    this.events.clear();
    this.dance.stop();
    this.unfreeze();
    this.slider = null;
    this.day.set('free');
    this.director.wide();
    this.kids.forEach((k, i) => { this.hold(k, null); k.order([{ go: () => this.claim(k, 'door'), run: true, face: 'joy' }, { anim: 'wave', secs: 20, face: 'joy' }], 'order', i * 0.04); });
    this.later(2.2, () => this.curtain(() => {
      this.place = to;
      const area = to === 'in' ? this.room : this.yard;
      this.kids.forEach((k, i) => {
        k.interrupt();
        const x = to === 'in' ? -6 + (i % 3) * 0.5 : 5.9 - (i % 3) * 0.5;
        const z = to === 'in' ? -2.9 + Math.floor(i / 3) * 0.55 : 2.3 + Math.floor(i / 3) * 0.55 - 0.6;
        k.enter(area, x, Math.min(4.6, z));
        k.yaw = to === 'in' ? 1.2 : -1.2;
        k.order([{ go: () => this.wander(k), run: true, face: 'joy' }], 'idle', i * 0.08);
      });
      this.showPlace();
      this.traveling = false;
      then?.();
    }));
  }
  private showPlace() {
    this.room.group.visible = this.place === 'in';
    this.yard.group.visible = this.place === 'out';
    this.director.jump(this.place === 'in' ? 0 : this.yard.ox);
    this.light(this.day.phase === 'nap' ? 'night' : this.day.phase === 'leave' ? 'evening' : 'day');
  }
  curtain(mid: () => void) { this.sound.effect('swish'); this.ui.curtain(mid); }
  light(mode: 'day' | 'night' | 'evening') {
    const out = this.place === 'out';
    const w = this.wantLight;
    w.hemi = mode === 'night' ? 0.62 : out ? 2.0 : mode === 'evening' ? 1.45 : 1.75;
    w.sun = mode === 'night' ? 0.4 : out ? 2.9 : mode === 'evening' ? 2.2 : 2.3;
    w.color.set(mode === 'night' ? '#a8b8ff' : mode === 'evening' ? '#ffb878' : '#fff1d6');
    w.bg.set(out ? '#d8f1ff' : mode === 'night' ? '#4a5078' : '#ffe9cf');
    this.room.setSky(mode === 'day' ? this.weather : mode);
  }
  private weather: Sky = 'day';
  setWeather(s: Sky) { this.weather = s; this.room.setSky(s); this.later(70, () => { this.weather = 'day'; this.room.setSky('day'); }); }

  // ── 화장실 ──
  toToilet(k: Kid, doing: 'event' | 'order') { k.order(this.toiletSteps(k), doing); }
  toiletSteps(k: Kid): Step[] {
    return [
      { go: () => (this.place === 'in' ? { x: 6.45, z: -2.9, yaw: Math.PI / 2 } : { x: k.x, z: k.z }), run: true },
      { anim: 'stand', secs: 0.5, yaw: Math.PI / 2, start: () => { this.doorOpen = 1; } },
      { anim: 'stand', secs: 3.6, start: () => { k.hidden = true; this.doorOpen = 0; }, end: () => { k.hidden = false; this.doorOpen = 0; } },
      { go: () => this.claim(k, 'sink') }, { anim: 'wash', secs: 2.4, face: 'happy', start: () => this.sound.effect('splash') },
      { anim: 'wave', secs: 1.6, face: 'joy', yaw: 0, say: '다녀왔습니다!' },
    ];
  }
  private doorOpen = 0;

  // ── 옷 ──
  surprise(now: string, i: number) { const l = OUTFITS.filter((o) => o.id !== now); return l[(Math.floor(Math.random() * l.length) + i) % l.length].id; }
  /** 한 바퀴 도는 동안 반짝이며 바뀐다. 옷을 벗은 모습은 없다. */
  changeSteps(k: Kid, look: () => Look, speak = true): Step[] {
    let done = false;
    let y0 = 0;
    const swap = () => { if (done) return; done = true; k.wear(look()); this.sparkle(k); this.sound.effect('tada'); this.ui.saveLook(k); };
    return [
      { anim: 'cheer', secs: 1.1, face: 'joy', start: () => { y0 = k.yaw; }, ride: (t) => { if (t > 0.5) swap(); return { yaw: y0 + Math.min(1, t / 1.05) * Math.PI * 2 }; }, end: () => { swap(); k.yaw = 0; } },
      { anim: 'model', secs: 2.4, face: 'proud', yaw: 0, say: speak ? '선생님, 고맙습니다!' : undefined },
    ];
  }
  private sparkles: { o: THREE.Mesh; v: THREE.Vector3; t: number }[] = [];
  private static star = new THREE.OctahedronGeometry(0.035);
  sparkle(k: Kid) {
    for (let i = 0; i < 18; i++) {
      const o = new THREE.Mesh(Game.star, new THREE.MeshBasicMaterial({ color: ['#ffe07a', '#ffffff', '#ffb3d1', '#a8e4ff'][i % 4], transparent: true }));
      const a = i * 2.4;
      o.position.set(k.x + Math.sin(a) * 0.25, 0.2 + (i / 18) * 0.95, k.z + Math.cos(a) * 0.25);
      k.area.group.add(o);
      this.sparkles.push({ o, v: new THREE.Vector3(Math.sin(a) * 0.7, 0.35, Math.cos(a) * 0.7), t: 0 });
    }
  }
  openWardrobe(k?: Kid) {
    const open = () => { const kid = k ?? this.recent()?.[0] ?? this.kids.find((o) => !o.hidden) ?? this.kids[0]; this.ui.openWardrobe(kid); };
    if (this.place === 'out') this.travel('in', open); else open();
  }

  // ── 매 프레임 ──
  private timers: { left: number; run: () => void }[] = [];
  later(secs: number, run: () => void) { this.timers.push({ left: secs, run }); }
  update(dt: number) {
    if (this.paused) return;
    for (const t of [...this.timers]) { t.left -= dt; if (t.left <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.run(); } }
    this.sound.update();
    this.day.update(dt);
    this.day.checkGone(dt);
    if (!this.frozen) this.events.update(dt);
    updateMimic(this, dt);
    // 앞사람을 먼저 움직여야 따라 하는 아이가 밀리지 않는다.
    for (const k of this.kids) k.update(dt, this.kids);
    this.rescueToys();
    if (this.afterTidy && this.toysLeft() === 0 && this.kids.every((k) => k.doing !== 'order' || k.animName === 'sit')) { this.afterTidy = false; if (this.day.phase === 'free') this.day.set('meeting'); }
    this.director.dancing = this.dance.on && !this.dance.solo;
    this.director.sleeping = this.day.phase === 'nap';
    this.director.update(dt);
    // 카메라 바로 앞을 지나는 아이가 화면을 가리지 않게 한다.
    const cam = this.director.camera.position;
    for (const k of this.kids) if (!k.hidden) k.body.root.visible = Math.hypot(k.x + k.area.ox - cam.x, k.z - cam.z) > 1.15;
    this.effects(dt);
  }
  private effects(dt: number) {
    const k = 1 - Math.exp(-1.8 * dt);
    const w = this.wantLight;
    this.hemi.intensity += (w.hemi - (this.dance.on && this.place === 'in' ? 0.55 : 0) - this.hemi.intensity) * k;
    this.sun.intensity += (w.sun - (this.dance.on && this.place === 'in' ? 0.7 : 0) - this.sun.intensity) * k;
    this.sun.color.lerp(w.color, k);
    this.bg.lerp(w.bg, k);
    const ox = this.place === 'in' ? 0 : this.yard.ox;
    this.sun.position.set(ox + 4.5, 10, 7.5);
    this.sun.target.position.set(ox, 0, -0.6);
    // 색색의 불빛
    const { disco, toiletDoor, outDoor } = this.room;
    disco.visible = this.dance.on && this.place === 'in';
    if (disco.visible) {
      const b = this.sound.beat;
      disco.children.forEach((s, i) => {
        const a = b * 0.22 + i * 0.9;
        s.position.set(Math.sin(a) * (1.4 + (i % 3)), 0.025 + i * 0.001, 1.3 + Math.cos(a * 1.3) * 1.8);
        ((s as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.3 * Math.abs(Math.cos(b * Math.PI + i));
      });
    }
    toiletDoor.rotation.y += ((this.doorOpen ? -1.2 : 0) - toiletDoor.rotation.y) * Math.min(1, dt * 8);
    const leaving = this.traveling || this.day.phase === 'leave' || (this.day.phase === 'arrive' && this.day.t < 8);
    outDoor.rotation.y += ((leaving ? 1.3 : 0) - outDoor.rotation.y) * Math.min(1, dt * 5);
    for (const f of [...this.floating]) {
      f.t += dt;
      f.o.visible = f.t > 0;
      f.o.position.set(f.k.x + f.dx, f.k.y + 1.25 + f.t * 0.35, f.k.z + 0.1);
      f.o.scale.setScalar(Math.max(0.001, Math.min(1, f.t * 5) * (1 - Math.max(0, f.t - 1) / 0.7)));
      if (f.t > 1.7) { f.o.removeFromParent(); this.floating.splice(this.floating.indexOf(f), 1); }
    }
    for (const s of [...this.sparkles]) {
      s.t += dt;
      s.o.position.addScaledVector(s.v, dt);
      s.o.rotation.y += dt * 6;
      (s.o.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - s.t / 0.9);
      if (s.t > 0.9) { s.o.removeFromParent(); (s.o.material as THREE.Material).dispose(); this.sparkles.splice(this.sparkles.indexOf(s), 1); }
    }
    for (const f of [...this.fading]) {
      f.t += dt;
      f.o.scale.setScalar(Math.max(0.001, 1 - f.t / f.secs));
      if (f.t > f.secs) { f.o.removeFromParent(); this.fading.splice(this.fading.indexOf(f), 1); }
    }
  }
  area(): Area { return this.place === 'in' ? this.room : this.yard; }
}
