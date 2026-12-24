// 시키지 않을 때 스스로 하는 일
import type { Game } from '../play/game';
import type { SpotKind } from '../world/spots';
import type { Face } from './body';
import type { Kid, Step } from './kid';

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

const PLAY: { at: SpotKind; anim: string; face?: Face }[] = [
  { at: 'blocks', anim: 'build', face: 'happy' }, { at: 'blocks', anim: 'build', face: 'happy' },
  { at: 'house', anim: 'cook', face: 'happy' }, { at: 'book', anim: 'read' }, { at: 'art', anim: 'draw', face: 'happy' },
];

export function idle(game: Game, kid: Kid) {
  const { phase } = game.day;
  const small = (anim: string, secs: number, face?: Face): Step => ({ anim, secs, face });

  if (phase === 'nap') { kid.queue = [{ go: () => game.claim(kid, 'nap', kid.id) }, { anim: 'sleep', secs: 60, face: 'asleep' }]; return; }
  if (phase === 'snack') {
    kid.queue = [{ go: () => game.claim(kid, 'chair', kid.id) }, { anim: 'eat', secs: between(10, 18), face: pick(['happy', 'joy', 'calm']) }, small('chair', between(1, 3), 'happy')];
    return;
  }
  if (phase === 'lunch' && kid.area === game.cafe) {
    // 다른 일을 하고 온 아이도 자리로 돌아와 앉는다.
    kid.queue = [{ go: () => game.claim(kid, 'chair', kid.id) }, small('chair', between(4, 8), 'happy')];
    return;
  }
  if (phase === 'meeting' || phase === 'arrive') {
    kid.lookAt = Math.random() < 0.3 ? game.nearest(kid) : null;
    kid.queue = [{ go: () => game.claim(kid, 'mat', kid.id) }, small(Math.random() < 0.2 ? 'sitWiggle' : 'sit', between(3, 8), pick(['calm', 'happy']))];
    return;
  }
  if (kid.area === game.yard) return outside(game, kid);
  if (kid.area === game.gym) return inGym(game, kid);
  if (kid.area === game.cafe) return inCafe(game, kid);
  if (kid.area !== game.room) { kid.queue = [small('stand', 2)]; return; }

  const r = Math.random();
  const buddy = game.kids.find((k) => k.name === kid.nature.buddy);
  kid.lookAt = null;
  if (r < 0.62) {
    const free = PLAY.filter((p) => kid.area.spots.room(p.at));
    const p = pick(free.length ? free : PLAY);
    const steps: Step[] = [{ go: () => game.claim(kid, p.at) }, { ...small(p.anim, between(9, 20), p.face), end: (k) => {
      if (p.anim === 'build' && Math.random() < 0.6) game.room.dropToy(k.x + between(-0.5, 0.5), k.z + between(0.3, 0.8));
    } }];
    kid.queue = steps;
  } else if (r < 0.8) {
    const mate = buddy && !buddy.busy ? buddy : game.nearest(kid);
    if (!mate) { kid.queue = [small('stand', 3)]; return; }
    kid.queue = [
      { go: () => game.near(kid, mate, 0.7) },
      { ...small(pick(['talk', 'talk', 'clap', 'shy']), between(3, 6), 'happy'), start: (k) => { k.lookAt = mate; k.yaw = Math.atan2(mate.x - k.x, mate.z - k.z); if (!mate.busy) mate.lookAt = k; }, end: (k) => { if (mate.lookAt === k) mate.lookAt = null; k.lookAt = null; }, yaw: undefined },
    ];
  } else if (r < 0.9) {
    kid.queue = [{ go: () => game.claim(kid, 'mat') }, small('sit', between(5, 10), 'happy')];
  } else {
    kid.queue = [{ go: () => game.wander(kid), run: kid.nature.active > 0.75 && Math.random() < 0.3 }, small(pick(['stand', 'stretch', 'model', 'wave', 'stand']), 2.4, 'happy')];
  }
}

function inGym(game: Game, kid: Kid) {
  const r = Math.random();
  kid.lookAt = null;
  if (r < 0.5) kid.queue = [{ go: () => game.wander(kid), run: true, face: 'joy' }, { go: () => game.wander(kid), run: true, face: 'joy' }, { anim: pick(['jack', 'cheer', 'bunny', 'hoop']), secs: between(2, 4), face: 'joy' }];
  else if (r < 0.7) kid.queue = [{ go: () => game.claim(kid, 'stage') }, { anim: pick(['model', 'tada', 'sing', 'wave']), secs: between(3, 6), face: 'joy' }];
  else if (r < 0.85) kid.queue = [{ go: () => game.claim(kid, 'mat') }, { anim: 'sit', secs: between(4, 8), face: 'happy' }];
  else kid.queue = [{ go: () => game.wander(kid) }, { anim: pick(['stretch', 'armCircle', 'sideBend', 'talk']), secs: 3, face: 'happy' }];
}
function inCafe(game: Game, kid: Kid) {
  kid.lookAt = Math.random() < 0.5 ? game.nearest(kid) : null;
  if (Math.random() < 0.65) kid.queue = [{ go: () => game.claim(kid, 'chair', kid.id) }, { anim: 'chair', secs: between(6, 14), face: 'happy' }];
  else kid.queue = [{ go: () => game.wander(kid) }, { anim: pick(['talk', 'stand', 'wave']), secs: 3, face: 'happy' }];
}

function outside(game: Game, kid: Kid) {
  const r = Math.random();
  kid.lookAt = null;
  if (r < 0.32) kid.queue = slideSteps(game, kid);
  else if (r < 0.52 && kid.area.spots.room('swing')) kid.queue = swingSteps(game, kid);
  else if (r < 0.75) kid.queue = [{ go: () => game.claim(kid, 'sand') }, { anim: 'sandplay', secs: between(8, 16), face: 'happy' }];
  else kid.queue = [{ go: () => game.wander(kid), run: true, face: 'joy' }, { go: () => game.wander(kid), run: true, face: 'joy' }, { anim: pick(['cheer', 'wave', 'jump']), secs: 2, face: 'joy' }];
}

export function slideSteps(game: Game, kid: Kid): Step[] {
  return [
    { go: () => game.claim(kid, 'slide'), run: true },
    // 앞사람이 내려갈 때까지 기다린다.
    { anim: 'stand', secs: 70, face: 'happy', until: (k) => !game.slider || game.slider === k },
    {
      anim: 'climb', secs: 5.6, face: 'joy',
      start: (k) => { game.slider = k; k.area.spots.release(k.id); },
      ride: (t) => { const p = game.yard.slidePath(Math.min(1, t / 5.6)); return { ...p }; },
      end: (k) => { if (game.slider === k) game.slider = null; k.y = 0; },
    },
    { anim: 'cheer', secs: 1, face: 'joy' },
  ];
}
export function swingSteps(game: Game, kid: Kid): Step[] {
  const spot = game.claim(kid, 'swing');
  const rope = game.yard.swings.find((s) => Math.abs(s.position.x - spot.x) < 0.1);
  if (!rope) return [{ go: spot }, { anim: 'stand', secs: 3, face: 'happy' }];
  return [
    { go: spot },
    {
      anim: 'swing', secs: 14, face: 'joy',
      ride: (t) => {
        const a = Math.sin(t * 2.2) * 0.55 * Math.min(1, t / 3) * Math.min(1, Math.max(0, (14 - t) / 2));
        rope.rotation.x = -a;
        return { x: spot.x, z: rope.position.z + Math.sin(a) * 1.62, y: 2.0 - Math.cos(a) * 1.62 - 0.37, yaw: 0 };
      },
      end: (k) => { rope.rotation.x = 0; k.y = 0; k.z = rope.position.z + 0.75; },
    },
  ];
}
