// 선생님의 눈. 교실을 걸어 다니며 보고, 아이를 부르면 그쪽으로 고개를 돌린다.
// 방향은 아이들과 같이 0이면 +z, π이면 -z를 본다.
import * as THREE from 'three';
import { turn, type Kid } from '../kids/kid';
import type { Area } from '../world/classroom';

const EYE = 1.52;
/** 눈이 어지럽지 않게 천천히 걷고 돈다. 갑자기 움직이거나 멈추지 않는다. */
const WALK = 2.0;
const TURN = 1.15;
/** 저절로 고개를 돌릴 때의 가장 빠른 속도 */
const GLANCE = 0.95;
const KEYS: Record<string, string> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
/** 따라가는 값. 속도가 부드럽게 붙었다가 줄어든다. */
class Glide {
  v = 0;
  step(d: number, time: number, max: number, dt: number) {
    const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    // d는 남은 거리. 한 번에 따라갈 만큼만 잘라 가장 빠른 속도를 지킨다.
    const c = THREE.MathUtils.clamp(d, -max * time, max * time);
    const t = (this.v - w * c) * dt;
    this.v = (this.v - w * t) * e;
    return c + (t - c) * e;
  }
}

export class Director {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);
  x = 0; z = 6.2; y = 0;
  yaw = Math.PI;
  pitch = -0.14;
  private area!: Area;
  private held = new Set<string>();
  /** 화면 단추로 움직이기: 앞뒤, 돌기 */
  pad = { go: 0, turn: 0 };
  private focus: Kid[] = [];
  private until = 0;
  private whole = 0;
  private clock = 0;
  /** 마지막으로 손으로 움직인 때 */
  private touched = -99;
  private fov = 58;
  private base = 58;
  private speed = { go: 0, spin: 0 };
  private lookYaw = new Glide();
  private lookPitch = new Glide();
  private blocked = 0;
  private aspect = 1;
  /** 옷장 화면에서 볼 아이 */
  mirror: Kid | null = null;
  /** 얼굴과 머리를 꾸밀 때는 가까이서 본다. */
  close = false;
  private pos = new THREE.Vector3();
  private look = new THREE.Vector3();
  private blend = 0;
  /** 계단에서 줄 앞에 서서 함께 걷는다. 손으로 움직이면 멈춘다. */
  guide: (() => { x: number; z: number; yaw: number; pitch: number }) | null = null;

  resize(w: number, h: number) {
    this.aspect = w / h;
    this.camera.aspect = this.aspect;
    // 세로 화면에서도 아이들이 잘리지 않게 넓게 본다.
    this.base = this.aspect > 1.25 ? 58 : Math.min(80, (2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(33)) / this.aspect) * 180) / Math.PI);
  }
  get walking() { return this.held.size > 0 || !!this.pad.go || !!this.pad.turn; }
  get ox() { return this.area.ox; }

  /** 누른 키가 움직이는 키면 참 */
  key(code: string, down: boolean): boolean {
    const k = KEYS[code];
    if (!k) return false;
    if (down) this.held.add(k); else this.held.delete(k);
    return true;
  }
  letGo() { this.held.clear(); this.pad.go = this.pad.turn = 0; }
  drag(dx: number, dy: number) {
    this.touched = this.clock;
    this.yaw += dx * 0.0032;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0028, -0.9, 0.5);
  }

  on(kids: Kid[], secs = 6) { this.focus = kids; this.until = this.clock + secs; }
  /** 움직이는 친구들을 눈으로 따라간다. 아이가 직접 둘러보는 동안에는 끌어당기지 않는다. */
  track(kids: Kid[]) { if (this.clock - this.touched > 4 && (this.clock > this.until || this.focus === this.tracked)) this.on(this.tracked = kids, 1.5); }
  private tracked: Kid[] = [];
  /** 돌발상황 쪽을 살짝 본다. 선생님이 부른 아이를 보고 있으면 그대로 둔다. */
  /** aim은 바라볼 높이. 바닥의 물건은 낮게, 하늘은 높게 본다. */
  notice(kids: Kid[], aim = 0.66) { if (this.clock > this.until - 1) { this.on(kids, 5); this.aim = aim; } }
  private aim = 0.66;
  /** 반 전체를 본다. */
  wide() { this.until = 0; this.whole = this.clock + 5; }
  enter(area: Area, at: { x: number; z: number; yaw: number } = area.stand) {
    this.area = area;
    this.x = at.x; this.z = at.z; this.yaw = at.yaw;
    this.pitch = -0.14;
    this.until = this.whole = 0;
    this.touched = -99;
    this.fov = this.base;
    this.speed.go = this.speed.spin = this.lookYaw.v = this.lookPitch.v = 0;
    this.guide = null;
  }
  /** 이 장소에서 아이가 선생님을 보는 방향 */
  facing(k: { x: number; z: number }) { return Math.atan2(this.x - k.x, this.z - k.z); }
  /** 선생님 앞 d만큼, 옆으로 side만큼 떨어진 곳 */
  ahead(d: number, side = 0) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return { x: this.x + s * d - c * side, z: this.z + c * d + s * side };
  }
  /** 그 자리를 보고 있는지. 숨은 친구를 찾을 때 쓴다. */
  sees(p: { x: number; z: number }, far: number, half = 0.6) {
    const dx = p.x - this.x, dz = p.z - this.z;
    return Math.hypot(dx, dz) < far && Math.abs(turn(this.yaw, Math.atan2(dx, dz))) < half;
  }

  private can(x: number, z: number) {
    const { bounds: b, grid: g } = this.area;
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false;
    const inside = x > g.x0 && x < g.x0 + g.w && z > g.z0 && z < g.z0 + g.d;
    return !inside || g.free(x, z);
  }
  /** 아이 앞에서는 멈춘다. 지나가게 옆으로는 갈 수 있다. */
  private bump(x: number, z: number) {
    // 오래 막혀 있으면 갇히지 않게 지나간다.
    return this.blocked < 0.6 && this.crowd.some((k) => !k.hidden && k.area === this.area && k.distance({ x, z }) < 0.62 && k.distance({ x, z }) < k.distance(this));
  }
  private crowd: Kid[] = [];
  private move(dx: number, dz: number) {
    const stuck = !this.can(this.x, this.z);
    const { bounds: b } = this.area;
    if (stuck || (this.can(this.x + dx, this.z) && !this.bump(this.x + dx, this.z))) this.x = THREE.MathUtils.clamp(this.x + dx, b.x0, b.x1);
    if (stuck || (this.can(this.x, this.z + dz) && !this.bump(this.x, this.z + dz))) this.z = THREE.MathUtils.clamp(this.z + dz, b.z0, b.z1);
  }

  update(dt: number, kids: Kid[]) {
    this.clock += dt;
    this.crowd = kids;
    const h = this.held;
    const go = (h.has('up') ? 1 : 0) - (h.has('down') ? 1 : 0) + this.pad.go;
    const spin = (h.has('left') ? 1 : 0) - (h.has('right') ? 1 : 0) + this.pad.turn;
    if (this.mirror) this.letGo();
    const ease = 1 - Math.exp(-7 * dt);
    this.speed.go += (THREE.MathUtils.clamp(go, -0.7, 1) * WALK - this.speed.go) * ease;
    this.speed.spin += (THREE.MathUtils.clamp(spin, -1, 1) * TURN - this.speed.spin) * ease;
    if (go || spin) { this.touched = this.clock; this.guide = null; this.lookYaw.v = this.lookPitch.v = 0; }
    if (!this.mirror && (Math.abs(this.speed.go) > 0.02 || Math.abs(this.speed.spin) > 0.01)) {
      this.yaw += this.speed.spin * dt;
      const x0 = this.x, z0 = this.z, d = this.speed.go * dt;
      this.move(Math.sin(this.yaw) * d, Math.cos(this.yaw) * d);
      const moved = Math.hypot(this.x - x0, this.z - z0);
      this.blocked = go && moved < Math.abs(d) * 0.2 ? this.blocked + dt : Math.max(0, this.blocked - dt * 0.5);
      // 걷는 동안에는 고개가 천천히 앞을 향한다.
      if (go) this.pitch += (-0.14 - this.pitch) * (1 - Math.exp(-0.8 * dt));
    } else if (this.guide) {
      const p = this.guide();
      const k = 1 - Math.exp(-3 * dt);
      this.x += (p.x - this.x) * k; this.z += (p.z - this.z) * k;
      if (this.clock - this.touched > 2.5) this.glance(p.yaw, p.pitch, dt);
    } else this.turnToKids(dt, kids);

    const floor = this.area.floorAt?.(this.x) ?? 0;
    this.y += (floor - this.y) * (1 - Math.exp(-6 * dt));
    if (Math.abs(floor - this.y) > 1.5) this.y = floor;
    const eye = new THREE.Vector3(this.area.ox + this.x, this.y + EYE, this.z);
    const to = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(4).add(eye);
    let fov = this.fov;
    if (this.mirror) {
      const k = this.mirror, wide = this.aspect > 1.1;
      const n = this.close ? 0.62 : 1;
      const at = new THREE.Vector3(this.area.ox + k.x - 0.7 * n, 1.0, k.z + (wide ? 2.6 : 3.7) * n);
      const see = new THREE.Vector3(this.area.ox + k.x + (wide ? 0.68 : 0) * n, this.close ? (wide ? 0.82 : 0.3) : wide ? 0.62 : -0.35, k.z);
      if (!this.blend) { this.pos.copy(eye); this.look.copy(to); }
      this.blend = 1;
      const s = 1 - Math.exp(-3 * dt);
      this.pos.lerp(at, s); this.look.lerp(see, s);
      fov = this.aspect > 1.25 ? 46 : 60;
    } else if (this.blend > 0) {
      // 옷장에서 돌아올 때만 부드럽게 옮겨 간다.
      this.blend = Math.max(0, this.blend - dt / 0.8);
      const s = 1 - this.blend;
      this.pos.lerp(eye, s); this.look.lerp(to, s);
    }
    const free = !this.mirror && this.blend === 0;
    this.camera.position.copy(free ? eye : this.pos);
    this.camera.lookAt(free ? to : this.look);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-4 * dt)); this.camera.updateProjectionMatrix(); }
    if (this.camera.aspect !== this.aspect) { this.camera.aspect = this.aspect; }
  }

  /** 손을 대지 않고 있으면 부른 아이나 반 전체 쪽으로 고개를 돌린다. */
  private turnToKids(dt: number, kids: Kid[]) {
    const here = (k: Kid) => !k.hidden && k.area === this.area;
    const near = this.clock < this.until;
    const list = (near ? this.focus : this.clock < this.whole ? kids : []).filter(here);
    let want = this.base;
    if (list.length && this.clock - this.touched > 1.4) {
      let x = 0, z = 0, y = 0;
      for (const k of list) { x += k.x; z += k.z; y += k.y; }
      x /= list.length; z /= list.length; y /= list.length;
      const d = Math.max(0.6, Math.hypot(x - this.x, z - this.z));
      let spread = 0.75;
      for (const k of list) spread = Math.max(spread, Math.hypot(k.x - x, k.z - z) + 0.75);
      this.glance(Math.atan2(x - this.x, z - this.z), THREE.MathUtils.clamp(Math.atan2(y + this.aim - EYE - this.y, d), -0.6, 0.25), dt);
      // 멀리 있는 아이는 눈여겨보듯 조금 크게 보인다.
      if (near) want = THREE.MathUtils.clamp((2 * Math.atan((spread * 1.15) / Math.min(d, 6)) * 180) / Math.PI / Math.min(1, this.aspect), this.base * 0.84, this.base);
    } else { this.lookYaw.v *= Math.exp(-6 * dt); this.lookPitch.v *= Math.exp(-6 * dt); }
    this.fov += (want - this.fov) * (1 - Math.exp(-1.5 * dt));
  }
  private glance(yaw: number, pitch: number, dt: number) {
    this.yaw += this.lookYaw.step(turn(this.yaw, yaw), 0.55, GLANCE, dt);
    this.pitch += this.lookPitch.step(pitch - this.pitch, 0.6, 0.6, dt);
  }
}
