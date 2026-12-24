// 아이 한 명: 걷고, 자세를 바꾸고, 할 일을 차례로 한다.
import * as THREE from 'three';
import type { Area } from '../world/classroom';
import type { Point } from '../world/pathfinding';
import { ANIMS, HEAD, MOVES, NEVER_MIMIC, TRICKS, type Pose } from './animations';
import { blend, Body, type Face } from './body';
import type { Personality } from './personality';
import type { Gender } from '../settings/roster';
import type { Line } from '../voice/lines';
import type { Look } from './wardrobe';

export interface Place {
  x: number; z: number; yaw?: number; y?: number;
  /** 자리에 앉기 전에 거치는 빈 곳 */
  via?: Point;
  seat?: boolean;
}
export interface Ride { x?: number; z?: number; y?: number; yaw?: number; anim?: string; animT?: number }

export interface Step {
  go?: Place | (() => Place | null);
  run?: boolean;
  /** 몸짓 이름. ANIMS, TRICKS, `move:이름` */
  anim?: string;
  secs?: number;
  face?: Face;
  yaw?: number;
  say?: Line | '';
  start?: (k: Kid) => void;
  end?: (k: Kid) => void;
  /** 참이 되면 일찍 끝난다 */
  until?: (k: Kid) => boolean;
  /** 시간에 따라 자리를 직접 정한다 (미끄럼틀, 둥글게 돌기) */
  ride?: (t: number, k: Kid) => Ride;
}
export type Doing = 'idle' | 'order' | 'event' | 'dance' | 'mimic';

export interface KidWorld {
  beat(): number;
  frozen(): boolean;
  /** 선생님(카메라) 위치. 아이가 있는 장소 기준 */
  teacher(k: Kid): THREE.Vector3;
  /** 아이가 선 곳에서 선생님을 보는 방향 */
  facing(k: Kid): number;
  speak(k: Kid, line: Line): void;
  step(k: Kid): void;
  /** 가려는 곳에 다른 친구가 있으면 그 옆의 빈 곳 */
  room(k: Kid, p: Place): Place;
}

const ON_FEET = /^(?:stand|hand(?:Up|Down|Head)|model|cheer|clap|wave|bow|attention|think|shy|stretch|talk|count|sing|hug|sorry|shh|drink|point|sneeze|putOn|tada)$/;
const TAU = Math.PI * 2;
export const turn = (from: number, to: number) => {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
const V = new THREE.Vector3();

export class Kid {
  x = 0; z = 0; y = 0; yaw = 0;
  readonly body: Body;
  readonly seed: number;
  area!: Area;
  doing: Doing = 'idle';
  queue: Step[] = [];
  now: Step | null = null;
  t = 0;
  hidden = false;
  /** 마지막에 부른 뒤 선생님을 바라보는 시간 */
  attention = 0;
  /** 바라볼 다른 아이 */
  lookAt: Kid | null = null;
  delay = 0;
  /** 딴짓을 한 뒤라 다음 말은 꼭 따른다 */
  owes = false;
  mimicOf: Kid | null = null;
  /** 따라 하려고 걸어가는 중 */
  wantsToMimic: Kid | null = null;
  restless = 0;
  /** 춤출 때 돌아올 자리 */
  homeSpot: { x: number; z: number } | null = null;
  animName = 'stand';
  talkUntil = 0;
  clock = Math.random() * 10;
  /** 낮잠·간식 등 자세를 오래 지킨다 */
  mood: Face = 'calm';
  private path: Point[] | null = null;
  private stuck = 0;
  /** 꽉 막혀서 잠깐 사이로 빠져나가는 시간 */
  squeeze = 0;
  /** Legs로 걷는 중(놀이)이면 이 시각이 지금이다 */
  legs = -1;
  private walkT = 0;
  private pose: Pose = ANIMS.stand(0, { seed: 0, beat: 0 }).slice() as Pose;
  readonly history: { t: number; pose: Pose }[] = [];
  private blinkAt = 2;
  private hoop: THREE.Object3D | null = null;
  private headYaw = 0;
  private headPitch = 0;

  constructor(readonly id: number, public name: string, public look: Look, public nature: Personality, private world: KidWorld, public gender: Gender | null = null) {
    this.seed = id * 1.7 + 0.3;
    this.body = new Body(id, name);
    this.body.wear(look);
    this.body.root.userData.kid = this;
  }

  enter(area: Area, x: number, z: number) {
    this.area?.spots.release(this.id);
    this.area = area;
    this.x = x; this.z = z; this.y = 0;
    this.path = null;
    this.placeYaw = undefined;
    area.group.add(this.body.root);
  }
  wear(look: Look) { this.look = look; this.body.wear(look); }

  /** 하던 일을 멈추고 새 일을 시작한다. */
  order(steps: Step[], doing: Doing = 'order', delay = 0) {
    this.interrupt();
    this.queue = steps;
    this.doing = doing;
    this.delay = delay;
  }
  then(steps: Step[]) {
    // 자세를 지키고 있던 중이면 끝내고 이어서 한다.
    if (this.now && this.now.secs !== undefined && this.now.secs > 20) this.now = { ...this.now, secs: 0 };
    this.queue = this.queue.filter((s) => !(s.secs && s.secs > 20));
    this.queue.push(...steps);
    if (this.doing === 'idle') this.doing = 'order';
  }
  interrupt() {
    const cut = this.now;
    this.now = null;
    this.path = null;
    this.queue = [];
    this.mimicOf = this.wantsToMimic = null;
    this.y = 0;
    this.lookAt = null;
    this.hidden = false;
    this.setHoop(false);
    cut?.end?.(this);
  }
  get busy() { return this.doing !== 'idle'; }
  get walking() { return !!this.path; }
  /** 걸어가는 곳. 서 있으면 null */
  get goal(): Place | null { return this.path ? this.target : null; }
  /** 곧 자리를 뜬다 */
  get leaving() { return !this.path && !!this.queue[0]?.go && (this.delay > 0 || !this.now); }
  /** 겹쳤을 때 비켜날 수 있는 정도. 0이면 움직이지 않는다. */
  get give(): number {
    if (this.hidden || this.y > 0.08 || this.squeeze > 0) return 0;
    if (this.path) return this.target?.via && this.path.length <= 1 ? 0 : 1;
    if (this.clock - this.legs < 0.2) return 1;
    if (this.now?.ride || this.target?.seat || this.target?.via) return 0;
    return /^(?:stand|walk|run|attention|think|wave|talk|point|shy|cheer|clap|tada|count|sing|hand)/.test(this.animName) ? 0.12 : 0;
  }
  get pose_() { return this.pose; }

  distance(o: { x: number; z: number }) { return Math.hypot(o.x - this.x, o.z - this.z); }

  private setHoop(on: boolean) {
    if (on && !this.hoop) {
      this.hoop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 10, 40), new THREE.MeshStandardMaterial({ color: '#ff5f8f', roughness: 0.4 }));
      this.hoop.castShadow = true;
      this.body.root.add(this.hoop);
    }
    if (this.hoop) this.hoop.visible = on;
  }

  private nextStep() {
    this.now = this.queue.shift() ?? null;
    this.t = 0;
    if (!this.now) { this.doing = 'idle'; return; }
    const s = this.now;
    if (s.go) {
      const p = typeof s.go === 'function' ? s.go() : s.go;
      if (p) this.walkTo(p);
      else this.target = null;
    } else {
      this.target = null;
      // 의자에 앉아 있다가 서서 하는 일을 시키면 빈 곳으로 먼저 나온다.
      if (!s.ride && this.y < 0.1 && ON_FEET.test(s.anim ?? 'stand') && !this.area.grid.free(this.x, this.z)) {
        const [x, z] = this.area.grid.exit(this.x, this.z);
        this.walkTo({ x, z });
      }
    }
    if (!this.path) this.arrive();
  }
  private target: Place | null = null;
  private facing = 0;
  /** 선생님이 조금 움직일 때마다 돌지는 않고, 많이 비켜서면 몸을 돌린다. */
  private faceTeacher() {
    const to = this.world.facing(this);
    if (Math.abs(turn(this.facing, to)) > 0.3) this.facing = to;
    return this.facing;
  }
  /** 자리가 정해 준 방향 */
  private placeYaw: number | undefined;
  private started = false;
  /** 정해진 자리에서 시작하는 놀이를 하러 가는 중 */
  private get exact() { return !!this.now?.ride || !!this.queue[0]?.ride; }
  private walkTo(want: Place) {
    const p = want.seat || want.via || want.y || this.exact ? want : this.world.room(this, want);
    this.target = p;
    this.started = false;
    if (this.distance(p) < 0.12) { this.path = null; return; }
    const to: Point = p.via ?? [p.x, p.z];
    this.path = this.distance({ x: to[0], z: to[1] }) < 0.1 ? [] : this.area.grid.path([this.x, this.z], to);
    if (p.via) this.path.push([p.x, p.z]);
    this.stuck = this.squeeze = 0;
    this.y = 0;
  }
  private arrive() {
    this.path = null;
    if (this.target) { this.x = this.target.x; this.z = this.target.z; this.y = this.target.y ?? 0; this.placeYaw = this.target.yaw; }
    this.started = true;
    this.t = 0;
    const s = this.now!;
    if (s.say) this.world.speak(this, s.say);
    s.start?.(this);
  }

  update(dt: number, others: Kid[]) {
    this.clock += dt;
    this.attention = Math.max(0, this.attention - dt);
    const frozen = this.world.frozen() && this.doing !== 'event';
    if (frozen) { this.freezeWobble(); return; }

    if (this.delay > 0) this.delay -= dt;
    else if (!this.now && this.queue.length) this.nextStep();
    else if (!this.now && this.doing !== 'mimic') { this.doing = 'idle'; this.world.step(this); }

    // 곧 움직일 아이는 그때까지 하던 자세를 지킨다. 의자에서 벌떡 서지 않게.
    let anim = !this.now && /^(?:sit|chair|eat|read|build|draw|sleep|lie|doze|sandplay)/.test(this.animName) ? this.animName : 'stand';
    let animT = this.clock;
    let face: Face = this.mood;
    let wantYaw = this.yaw;
    let quick = 11;
    const s = this.now;

    if (this.path && s) {
      const speed = (s.run ? 2.7 : 1.35) * (0.88 + this.nature.active * 0.3);
      this.walk(dt, speed, others);
      anim = s.anim === 'carry' || s.anim === 'coverMouth' ? s.anim : s.run ? 'run' : 'walk';
      this.walkT += dt * speed * (s.run ? 5.2 : 7.4);
      animT = this.walkT;
      quick = 18;
      wantYaw = this.heading;
      face = s.face ?? this.mood;
    } else if (s && this.started) {
      this.t += dt;
      anim = s.anim ?? 'stand';
      animT = this.t;
      face = s.face ?? this.mood;
      wantYaw = s.yaw ?? this.placeYaw ?? (this.doing === 'order' ? 0 : this.yaw);
      // 0은 "선생님을 보고"라는 뜻이다. 선생님이 걸어 다니면 그쪽으로 몸을 돌린다.
      if (wantYaw === 0 && (s.yaw === 0 || !this.target?.seat)) wantYaw = this.faceTeacher();
      if (s.ride) {
        const r = s.ride(this.t, this);
        if (r.x !== undefined) this.x = r.x;
        if (r.z !== undefined) this.z = r.z;
        if (r.y !== undefined) this.y = r.y;
        if (r.yaw !== undefined) wantYaw = r.yaw;
        if (r.anim) anim = r.anim;
        if (r.animT !== undefined) animT = r.animT;
      }
      const secs = s.secs ?? (anim in TRICKS ? TRICKS[anim].secs : 0);
      if (this.t >= secs || s.until?.(this)) {
        s.end?.(this);
        if (this.now === s) {
          this.now = null;
          if (!this.queue.length && this.doing !== 'mimic') this.doing = 'idle';
          // 다음 할 일이 있으면 바로 이어 간다. 중간에 멍하니 서지 않게.
          if (this.queue.length) this.nextStep();
        }
      }
    }

    this.animName = anim;
    this.setHoop(anim === 'hoop');
    let target: Pose;
    if (this.mimicOf && !this.path) {
      const h = this.mimicOf.history;
      const then = this.mimicOf.clock - 0.4;
      const okay = !NEVER_MIMIC.has(this.mimicOf.animName);
      target = (okay ? (h.find((e) => e.t >= then) ?? h.at(-1))?.pose : undefined) ?? ANIMS.stand(animT, { seed: this.seed, beat: 0 });
      wantYaw = this.mimicOf.yaw;
      this.setHoop(this.mimicOf.animName === 'hoop');
      face = 'happy';
      quick = 20;
    } else if (anim.startsWith('move:')) {
      target = MOVES[anim.slice(5)](this.world.beat(), 0.75 + this.nature.active * 0.45 - this.nature.shy * 0.25, this.seed);
      quick = 24;
      if (face === 'calm') face = 'joy';
    } else {
      const def = TRICKS[anim]?.anim ?? ANIMS[anim] ?? ANIMS.stand;
      target = def(animT, { seed: this.seed, beat: this.world.beat() });
      if (anim in TRICKS) { quick = 20; if (face === 'calm') face = 'happy'; }
    }
    blend(this.pose, target, 1 - Math.exp(-quick * dt));
    this.yaw += turn(this.yaw, wantYaw) * (1 - Math.exp(-8 * dt));
    this.record();
    this.lookAround(dt, anim);
    this.show(face);
  }

  private record() {
    this.history.push({ t: this.clock, pose: this.pose.slice() as Pose });
    while (this.history.length && this.history[0].t < this.clock - 0.7) this.history.shift();
  }

  private freezeWobble() {
    const w = Math.sin(this.clock * 9 + this.seed) * 0.012;
    this.body.root.rotation.z = w;
    if (this.clock > this.blinkAt) this.blinkAt = this.clock + 2;
    this.body.face(this.id % 3 === 0 ? 'joy' : this.id % 3 === 1 ? 'surprised' : 'effort', false, 0);
  }

  private heading = 0;
  private walk(dt: number, speed: number, others: Kid[]) {
    const path = this.path!;
    if (!path.length) { this.arrive(); return; }
    const last = path.length === 1;
    const [tx, tz] = path[0];
    let dx = tx - this.x, dz = tz - this.z;
    const d = Math.hypot(dx, dz);
    const move = speed * dt;
    if (d <= Math.max(move, last ? 0.03 : 0.15)) {
      path.shift();
      if (!path.length) this.arrive();
      return;
    }
    dx /= d; dz /= d;
    this.squeeze = Math.max(0, this.squeeze - dt);
    if (this.stuck > 0.4 && !last && this.area.grid.clear([this.x, this.z], path[1])) { path.shift(); this.stuck = 0; return; }
    // 다 왔는데 친구가 서 있으면 그 옆에 선다.
    if (this.stuck > 0.7 && last && d < 0.8 && !this.target!.seat && !this.target!.via && !this.target!.y && !this.exact) { this.target = { ...this.target!, x: this.x, z: this.z }; this.arrive(); return; }
    if (this.stuck > (this.exact ? 1 : 2.5)) { this.squeeze = 0.8; this.stuck = 0; }
    // 가까운 친구를 피해 옆으로 비킨다. 꽉 막혔을 때만 잠깐 사이로 빠져나간다.
    let px = 0, pz = 0;
    if (!this.squeeze && !(last && d < 0.45)) {
      for (const o of others) {
        if (o === this || o.area !== this.area || o.hidden) continue;
        const ox = this.x - o.x, oz = this.z - o.z;
        const od = Math.hypot(ox, oz) || 0.01;
        if (od > 0.8) continue;
        // 등 뒤에 있는 친구는 신경 쓰지 않는다.
        if (ox * dx + oz * dz > 0.1) continue;
        const f = (0.8 - od) / 0.8;
        const side = ox * dz - oz * dx >= 0 ? 1 : -1;
        px += (ox / od) * f * 0.9 + dz * side * f * 1.2;
        pz += (oz / od) * f * 0.9 - dx * side * f * 1.2;
      }
      // 선생님 앞은 비켜 지나간다.
      const t = this.world.teacher(this);
      const ox = this.x - t.x, oz = this.z - t.z, od = Math.hypot(ox, oz) || 0.01;
      if (od < 0.9) { const f = (0.9 - od) / 0.9, side = ox * dz - oz * dx >= 0 ? 1 : -1; px += (ox / od) * f + dz * side * f * 1.4; pz += (oz / od) * f - dx * side * f * 1.4; }
    }
    let vx = dx + px, vz = dz + pz;
    const v = Math.hypot(vx, vz) || 1;
    vx /= v; vz /= v;
    const nx = this.x + vx * move, nz = this.z + vz * move;
    const inSeat = this.target?.via && last;
    if (inSeat || this.area.grid.free(nx, nz) || !this.area.grid.free(this.x, this.z)) { this.x = nx; this.z = nz; }
    else { this.x += dx * move; this.z += dz * move; }
    const after = Math.hypot(tx - this.x, tz - this.z);
    // 무대처럼 높은 자리는 마지막 걸음에 올라선다.
    if (inSeat && this.target!.y) this.y = this.target!.y * Math.max(0, 1 - after / 0.5);
    this.stuck = after > d - move * 0.35 ? this.stuck + dt : Math.max(0, this.stuck - dt * 0.4);
    this.heading = Math.atan2(vx, vz);
  }

  private lookAround(dt: number, anim: string) {
    let wy = 0, wp = 0;
    const noLook = anim === 'sleep' || anim === 'lie' || anim === 'roll' || anim === 'doze' || anim in TRICKS;
    if (!noLook && !this.mimicOf) {
      let to: THREE.Vector3 | null = null;
      if (this.attention > 0) to = this.world.teacher(this);
      else if (this.lookAt) to = V.set(this.lookAt.x, 1 + this.lookAt.y, this.lookAt.z);
      if (to) {
        wy = THREE.MathUtils.clamp(turn(this.yaw, Math.atan2(to.x - this.x, to.z - this.z)), -1.15, 1.15);
        wp = THREE.MathUtils.clamp(-Math.atan2(to.y - 0.95 - this.y, Math.hypot(to.x - this.x, to.z - this.z)), -0.45, 0.3);
      }
    }
    const k = 1 - Math.exp(-9 * dt);
    this.headYaw += (wy - this.headYaw) * k;
    this.headPitch += (wp - this.headPitch) * k;
  }

  private show(face: Face) {
    const { body } = this;
    body.root.visible = !this.hidden;
    body.root.position.set(this.x, this.y, this.z);
    body.root.rotation.set(0, this.yaw, 0);
    body.apply(this.pose);
    const head = body.joints.head.rotation;
    const strength = Math.min(1, Math.abs(this.headYaw) + Math.abs(this.headPitch));
    head.x = this.pose[HEAD + 3] * (1 - strength * 0.6) + this.headPitch;
    head.y = this.pose[HEAD + 4] * (1 - strength) + this.headYaw * 0.75;
    body.joints.spine.rotation.y += this.headYaw * 0.25;
    if (this.hoop?.visible) {
      this.hoop.position.set(this.pose[1] * 2.2, this.pose[0] + 0.06, this.pose[2] * 2.2);
      this.hoop.rotation.set(Math.PI / 2 + this.pose[3], this.pose[5], 0);
    }
    if (this.clock > this.blinkAt + 0.13) this.blinkAt = this.clock + 1.8 + Math.random() * 3.5;
    const talking = this.clock < this.talkUntil;
    body.face(this.attention > 0 && face === 'calm' ? 'happy' : face, this.clock > this.blinkAt, talking ? 0.35 + 0.65 * Math.abs(Math.sin(this.clock * 13)) : 0);
  }
}
