// 여럿이 함께 하는 놀이의 공통 틀. 한 번에 하나만 한다.
import type { Kid, Ride } from '../kids/kid';
import type { Game } from './game';

export abstract class Activity {
  abstract readonly id: string;
  t = 0;
  over = false;
  constructor(readonly g: Game, public kids: Kid[]) {}
  update(dt: number) { this.t += dt; this.tick(dt); }
  protected tick(_dt: number): void {}
  /** 다른 일을 시킨 아이는 놀이에서 빠진다. */
  leave(k: Kid) { this.kids = this.kids.filter((o) => o !== k); if (!this.kids.length) this.finish(false); }
  /** 숨은 아이를 눌렀거나 이름을 부름. 놀이가 알아서 했으면 참 */
  called(_k: Kid): boolean { return false; }
  /** 명령이 아닌 말을 들음 */
  heard(): boolean { return false; }
  /** 소품을 치운다. */
  protected clean(): void {}
  finish(happy = true) {
    if (this.over) return;
    this.over = true;
    this.clean();
    if (this.g.activity === this) this.g.activity = null;
    const all = this.kids;
    this.kids = [];
    all.forEach((k) => k.order(happy ? [{ anim: 'cheer', secs: 2, face: 'joy', yaw: 0 }] : []));
    if (happy && all.length) this.g.say(all[Math.floor(Math.random() * all.length)], '더 할래요');
  }
}

/** 차례 지키기. 앞사람이 비켜야 다음 사람이 간다. */
export class Turns {
  private list: Kid[] = [];
  join(k: Kid) { if (!this.list.includes(k)) this.list.push(k); }
  place(k: Kid) { return Math.max(0, this.list.indexOf(k)); }
  first(k: Kid) { return this.list[0] === k || !this.list.includes(k); }
  done(k: Kid) { this.list = this.list.filter((o) => o !== k); }
}

/** 길 찾기 없이 가고 싶은 쪽으로 걷거나 뛴다. 가구에는 부딪혀 미끄러진다. */
export class Legs {
  private stride = 0;
  moving = false;
  private yaw: number;
  constructor(private k: Kid) { this.yaw = k.yaw; }
  /** dx, dz는 가고 싶은 방향(길이 무관), speed가 0이면 선다. */
  move(dx: number, dz: number, speed: number, dt: number): Ride {
    const { k } = this;
    const d = Math.hypot(dx, dz);
    this.moving = d > 0.001 && speed > 0.05;
    let { x, z } = k;
    k.legs = k.clock;
    if (this.moving) {
      const nx = x + (dx / d) * speed * dt, nz = z + (dz / d) * speed * dt;
      const g = k.area.grid, out = !g.free(x, z);
      if (out || g.free(nx, z)) x = nx;
      if (out || g.free(x, nz)) z = nz;
      this.stride += speed * dt * (speed > 1.7 ? 5.2 : 7.4);
      this.yaw = Math.atan2(dx, dz);
    }
    return { x, z, yaw: this.yaw, anim: !this.moving ? 'stand' : speed > 1.7 ? 'run' : 'walk', animT: this.moving ? this.stride : k.clock };
  }
}
