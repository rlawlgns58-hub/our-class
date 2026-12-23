// 누가 누구를 따라 하기. 0.4초 늦게 따라 한다 (kid.ts에서 지난 자세를 읽는다).
import type { Kid } from '../kids/kid';
import type { Game } from './game';
import { TRICK_IDS, trickSteps } from './tricks';

export function followersOf(leader: Kid, kids: Kid[]) { return kids.filter((k) => k.mimicOf === leader || k.wantsToMimic === leader); }

export function startMimic(game: Game, followers: Kid[], leader: Kid) {
  // 서로 따라 하게 되면 나중 명령만 남긴다.
  for (let k: Kid | null = leader, n = 0; k && n < 30; k = k.mimicOf ?? k.wantsToMimic, n++) {
    const next: Kid | null = k.mimicOf ?? k.wantsToMimic;
    if (next && followers.includes(next)) { game.dance.leave(k); k.order([]); break; }
  }
  const group = followers.filter((f) => f !== leader);
  const all = group.length > 3;
  if (all && leader.doing !== 'dance') leader.order([{ go: () => game.claim(leader, 'front', 0), run: true }]);
  group.forEach((f, i) => {
    game.dance.leave(f);
    f.order(
      [{ go: () => (all ? game.claim(f, 'dance', i) : beside(leader, i)), run: true }, { anim: 'stand', secs: 0, start: (k) => { k.mimicOf = leader; } }],
      'mimic',
      0.15 + i * 0.12,
    );
    f.wantsToMimic = leader;
  });
}
const beside = (leader: Kid, i: number) => {
  const side = (i % 2 ? -1 : 1) * (0.85 + Math.floor(i / 2) * 0.8);
  const g = leader.area.grid;
  const flip = g.free(leader.x + side, leader.z) ? 1 : -1;
  return { x: leader.x + side * flip, z: leader.z, yaw: leader.yaw };
};

export function updateMimic(game: Game, dt: number) {
  for (const leader of game.kids) {
    const fans = game.kids.filter((k) => k.mimicOf === leader);
    if (!fans.length) continue;
    // 대상이 가만히 있으면 스스로 하나 시작한다.
    if (!leader.busy) {
      leader.restless += dt;
      if (leader.restless > 1.1) {
        leader.restless = 0;
        leader.order(trickSteps(game, leader, TRICK_IDS[Math.floor(Math.random() * TRICK_IDS.length)], false));
      }
    } else leader.restless = 0;
    // 대상이 멀리 가면 옆으로 따라간다.
    if (fans.length <= 3 && !leader.walking) {
      fans.forEach((f, i) => {
        if (f.area !== leader.area || f.distance(leader) > 1.9 + Math.floor(i / 2) * 0.8) startMimic(game, [f], leader);
      });
    }
  }
}
