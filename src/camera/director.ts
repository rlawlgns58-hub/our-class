// 카메라. 선생님 눈높이에서 보고, 부른 아이에게 부드럽게 다가간다.
import * as THREE from 'three';
import type { Kid } from '../kids/kid';

export class Director {
  readonly camera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);
  private pos = new THREE.Vector3(0, 2.1, 8);
  private look = new THREE.Vector3(0, 0.6, 0);
  private focus: Kid[] = [];
  private until = 0;
  private clock = 0;
  ox = 0;
  /** 옷장 화면에서 볼 아이 */
  mirror: Kid | null = null;
  dancing = false;
  sleeping = false;
  aspect = 1;

  resize(w: number, h: number) {
    this.aspect = w / h;
    this.camera.aspect = this.aspect;
    // 세로 화면에서도 아이들이 잘리지 않게 넓게 본다.
    this.camera.fov = this.aspect > 1.25 ? 46 : Math.min(74, (2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(29)) / this.aspect) * 180) / Math.PI);
    this.camera.updateProjectionMatrix();
  }
  on(kids: Kid[], secs = 6) { this.focus = kids; this.until = this.clock + secs; }
  /** 돌발상황 쪽을 살짝 본다. 선생님이 부른 아이를 보고 있으면 그대로 둔다. */
  notice(kids: Kid[]) { if (this.clock > this.until - 1) this.on(kids, 6); }
  wide() { this.until = 0; }
  jump(ox: number) { this.ox = ox; this.until = 0; this.pos.set(ox, 2.1, 8); this.look.set(ox, 0.6, 0); this.camera.position.copy(this.pos); }

  update(dt: number) {
    this.clock += dt;
    const wantP = new THREE.Vector3(this.ox, 2.15, 7.9);
    const wantL = new THREE.Vector3(this.ox, 0.62, 0.1);
    const kids = this.focus.filter((k) => !k.hidden);
    if (this.mirror) {
      const k = this.mirror;
      const wide = this.aspect > 1.1;
      wantP.set(this.ox + k.x - 0.7, 1.0, k.z + (wide ? 2.6 : 3.7));
      wantL.set(this.ox + k.x + (wide ? 0.68 : 0), wide ? 0.62 : -0.35, k.z);
    } else if (this.clock < this.until && kids.length && kids.length < 7) {
      let x = 0, z = 0, y = 0, spread = 0;
      for (const k of kids) { x += k.x; z += k.z; y += k.y; }
      x /= kids.length; z /= kids.length; y /= kids.length;
      for (const k of kids) spread = Math.max(spread, Math.hypot(k.x - x, k.z - z));
      const back = 2.75 + spread * 1.5 + (this.aspect < 1 ? 0.5 : 0);
      const dx = -x * 0.4, dz = 7.9 - z;
      const d = Math.hypot(dx, dz) || 1;
      wantP.set(this.ox + x + (dx / d) * back, 1.3 + spread * 0.15 + (z < -1 ? 0.45 : 0) + y * 0.6, z + (dz / d) * back);
      wantL.set(this.ox + x, 0.68 + y, z);
    } else if (this.sleeping) {
      wantP.set(this.ox, 4.6, 6.4);
      wantL.set(this.ox, 0.1, 1.5);
    } else if (this.dancing) {
      wantP.x += Math.sin(this.clock * 0.35) * 1.3;
      wantP.z = 7.6;
      wantP.y = 2.3;
    } else {
      wantP.x += Math.sin(this.clock * 0.12) * 0.25;
    }
    const k = 1 - Math.exp(-2.6 * dt);
    this.pos.lerp(wantP, k);
    this.look.lerp(wantL, 1 - Math.exp(-3.4 * dt));
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
  }
}
