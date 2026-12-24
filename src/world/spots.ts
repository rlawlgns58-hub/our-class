// 아이들이 서거나 앉는 자리. 한 자리에는 한 명만.
import type { Place } from '../kids/kid';

export type SpotKind =
  | 'mat' | 'chair' | 'blocks' | 'house' | 'book' | 'art' | 'sink' | 'toilet' | 'front' | 'line' | 'nap' | 'dance' | 'mirror' | 'basket' | 'window' | 'door'
  | 'slide' | 'swing' | 'sand' | 'locker'
  | 'water' | 'return' | 'hide' | 'stage' | 'flower';

export class Spots {
  private spots: { kind: SpotKind; place: Place; owner: number | null }[] = [];
  add(kind: SpotKind, ...places: Place[]) {
    for (const place of places) this.spots.push({ kind, place, owner: null });
  }
  /** 아이마다 정해진 자리가 있으면(prefer) 그 자리를, 아니면 빈 자리 중 가장 가까운 곳을 준다. */
  claim(kind: SpotKind, kid: { id: number; x: number; z: number }, prefer?: number): Place {
    const list = this.spots.filter((s) => s.kind === kind);
    if (!list.length) return { x: kid.x, z: kid.z };
    const mine = list.find((s) => s.owner === kid.id);
    if (mine && prefer === undefined) return mine.place;
    this.release(kid.id);
    const want = prefer === undefined ? undefined : list[prefer % list.length];
    const free = list.filter((s) => s.owner === null);
    const far = (s: { place: Place }) => Math.hypot(s.place.x - kid.x, s.place.z - kid.z);
    const pick = want && want.owner === null ? want : free.sort((a, b) => far(a) - far(b))[0];
    if (pick) {
      pick.owner = kid.id;
      return pick.place;
    }
    // 자리가 다 찼으면 그 옆에서 기다린다.
    const base = list[kid.id % list.length].place;
    const a = kid.id * 2.4;
    return { x: base.x + Math.cos(a) * 0.8, z: base.z + Math.abs(Math.sin(a)) * 0.8 + 0.3, yaw: base.yaw };
  }
  /** 차지하지 않고 몇 번째 자리인지만 본다. */
  at(kind: SpotKind, n: number): Place { const list = this.spots.filter((s) => s.kind === kind); return list[n % list.length].place; }
  has(kind: SpotKind) { return this.spots.some((s) => s.kind === kind); }
  room(kind: SpotKind) { return this.spots.some((s) => s.kind === kind && s.owner === null); }
  release(id: number) { for (const s of this.spots) if (s.owner === id) s.owner = null; }
}
