// 재주. 끝나면 두 팔을 들어 "짠!" 하고 옆 친구들이 손뼉을 친다. 못하거나 아파하는 모습은 없다.
import { TRICKS } from '../kids/animations';
import type { Kid, Step } from '../kids/kid';
import type { Game } from './game';

export const isTrick = (id: string) => id in TRICKS;
export const TRICK_IDS = Object.keys(TRICKS);

export function trickSteps(game: Game, kid: Kid, id: string, cheer = true, seat?: number): Step[] {
  const t = TRICKS[id];
  let z0 = 0;
  return [
    { go: () => game.claim(kid, 'dance', seat), run: kid.nature.active > 0.6 },
    {
      anim: id, secs: t.secs, face: 'happy', yaw: id === 'roll' ? 0 : undefined,
      start: (k) => { z0 = k.z; game.sound.effect('swish'); },
      // 구르면 매트 위에서 앞으로 조금 나아간다.
      ride: id === 'roll' ? (s) => ({ z: z0 + Math.min(1, Math.max(0, (s - 0.4) / 1.05)) * 0.75, yaw: 0 }) : undefined,
    },
    { anim: 'tada', secs: 1.5, face: 'proud', yaw: 0, say: cheer ? '짠!' : undefined, start: (k) => { game.sound.effect('tada'); if (cheer) game.applaud(k); } },
  ];
}
