// 알아들은 말을 아이들의 행동으로 바꾼다.
import type { Kid, Step } from '../kids/kid';
import { outfit, outfitFor, paintFor, type Look, type Slot } from '../kids/wardrobe';
import { slideSteps, swingSteps } from '../kids/brain';
import type { Clause, Heard } from '../voice/parser';
import type { Line } from '../voice/lines';
import { PLAIN } from './actions';
import { DANCE_ACTIONS } from './dance';
import type { Game } from './game';
import { startMimic } from './mimic';
import { isTrick, trickSteps } from './tricks';

/** 장난기 많은 아이가 한 번쯤 뜸을 들일 수 있는 명령 */
const MAY_DAWDLE = new Set(['sit', 'stand', 'go-seat', 'line-up', 'tidy', 'come-front', 'gather-mat', 'nap', 'quiet']);
const INDOOR = new Set(['chair', 'blocks', 'house', 'book', 'art', 'sink', 'locker', 'window', 'mirror', 'toilet', 'nap', 'basket']);
const PRAISE: Record<string, Line> = { good: '헤헤, 고맙습니다!', best: '야호!', thanks: '저도 고마워요!', pretty: '고맙습니다!', okay: '네, 괜찮아요!', 'no-cry': '네, 안 울어요!', love: '저도 사랑해요!', congrats: '고맙습니다!' };
const SILENT = new Set(['freeze', 'unfreeze', 'faster', 'slower', 'music-off', 'yes']);

export function perform(g: Game, h: Heard) {
  const touched = new Set<Kid>();
  let replied = false;
  const reply = (kids: Kid[], line: Line = '네!') => {
    if (replied || !kids.length) return;
    replied = true;
    // 한꺼번에 대답하면 못 알아들으니 한 명이 대표로 말한다.
    const k = kids.find((x) => x.nature.shy < 0.5) ?? kids[0];
    g.say(k, line);
  };
  /** 앞 명령에 이어지면 뒤에 붙이고, 아니면 하던 일을 멈추고 한다. */
  const give = (kids: Kid[], make: (k: Kid, i: number) => Step[], id = '') => {
    kids.forEach((k, i) => {
      const steps = make(k, i);
      if (touched.has(k)) { k.then(steps); return; }
      g.events.drop(k);
      g.dance.leave(k);
      let first: Step[] = [];
      if (MAY_DAWDLE.has(id) && !k.owes && g.mischief && !touched.size && Math.random() < k.nature.mischief * 0.28) {
        k.owes = true;
        first = [{ anim: 'shy', secs: 3.6, face: 'joy', say: '헤헤, 조금만요!' }];
        replied = true;
      } else k.owes = false;
      touched.add(k);
      k.order([...first, ...steps], 'order', kids.length > 2 ? 0.2 + ((k.id * 0.37) % 1) * 1.1 : 0.12);
    });
  };

  for (let n = 0; n < h.clauses.length; n++) {
    const c = h.clauses[n];
    const id = c.action.id;
    if (c.unsure.length) { g.askWho(c.unsure); return; }
    const named = Array.isArray(c.who) ? g.byName(c.who) : null;
    const who: Kid[] | 'all' | null = c.who === 'all' ? 'all' : named?.length ? named : null;

    if (c.action.refuse) {
      if (/때려|때리|밀어|꼬집/.test(c.action.part)) reply(named ?? [g.kids[0]], '그러면 아파요');
      continue; // 놀리는 말에는 아무도 웃지 않고 하던 놀이를 이어 간다.
    }
    const ev = g.events.hear(id, who);
    if (ev.skip) { replied = true; continue; }

    // 이름 없이 말하면 8초 안에 부른 아이, 없으면 모두
    let kids = ev.kids ?? (who === 'all' ? g.kids : who ?? g.recent() ?? g.kids);
    if (!c.action.negated && !SILENT.has(id)) g.remember(kids);
    kids = kids.filter((k) => !k.hidden || k.doing === 'order');
    const everyone = kids.length === g.kids.length;
    if (!everyone && !DANCE_ACTIONS.has(id)) g.director.on(kids, 7);
    else if (!DANCE_ACTIONS.has(id)) g.director.wide();

    // 자리가 다른 장소에 있으면 다 같이 옮겨 가서 이어 한다.
    const spec = PLAIN[id];
    const needIn = (spec?.at && INDOOR.has(spec.at)) || ['snack', 'nap', 'toilet', 'go-home', 'costume', 'change-clothes', 'wardrobe'].includes(id);
    if ((needIn && g.place === 'out') || (id === 'slide' && g.place === 'in')) {
      const rest = h.clauses.slice(n).map((x) => ({ ...x, who: x.who ?? (everyone ? 'all' as const : kids.map((k) => k.name)) }));
      reply(kids);
      g.travel(needIn ? 'in' : 'out', () => perform(g, { ...h, clauses: rest }));
      return;
    }

    if (c.action.negated) { notDo(g, id, kids, give); reply(kids); continue; }
    if (DANCE_ACTIONS.has(id)) { dance(g, id, kids, everyone, touched); reply(kids, everyone ? '와아!' : '네!'); continue; }
    if (isTrick(id)) { give(kids, (k, i) => trickSteps(g, k, id, i === 0, kids.length > 2 ? i : undefined)); reply(kids); continue; }
    if (id in PRAISE) { praise(g, id, kids, everyone, reply); continue; }
    if (spec) {
      give(kids, (k) => {
        if (id === 'clap' && k.animName === 'chair') return [{ anim: 'chairClap', secs: spec.secs, face: 'joy', yaw: k.yaw }, { anim: 'chair', secs: 20, yaw: k.yaw }];
        const seated = k.animName === 'sit' || k.animName === 'sitWiggle';
        const steps: Step[] = [];
        if (spec.at) steps.push({ go: () => g.claim(k, spec.at!, everyone ? k.id : undefined), run: spec.run });
        steps.push({
          anim: id === 'clap' && seated ? 'sitClap' : spec.anim, secs: spec.secs, face: spec.face, yaw: spec.facing ? 0 : undefined,
          say: spec.say && kids[0] === k ? spec.say : undefined,
          start: () => {
            if (id === 'water') g.hold(k, 'cup');
            if (id === 'teeth') g.hold(k, 'brush');
            if (id === 'book') g.hold(k, 'bookOpen');
            if (id === 'tissue') g.hold(k, 'tissue');
            if (id === 'wash-hands') g.sound.effect('splash');
            if (id === 'clap') g.sound.effect('clap');
          },
          end: () => {
            if (['water', 'teeth', 'book', 'tissue'].includes(id)) g.hold(k, null);
            if (id === 'blocks') g.room.dropToy(k.x + 0.5, k.z + 0.5);
          },
        });
        if (id === 'attention') steps.push({ anim: 'bow', secs: 2 });
        return steps;
      }, id);
      if (!spec.say || everyone) reply(kids);
      else replied = true;
      continue;
    }
    SPECIAL[id]?.({ g, kids, everyone, c, give, reply });
  }
}

interface Ctx {
  g: Game; kids: Kid[]; everyone: boolean; c: Clause;
  give: (kids: Kid[], make: (k: Kid, i: number) => Step[], id?: string) => void;
  reply: (kids: Kid[], line?: Line) => void;
}
const isSitting = (k: Kid) => /^(sit|chair|read|doze|whisper|eat)/.test(k.animName);

/** 둘이 하는 일. 한 명만 부르면 옆 친구가 짝이 된다. */
function pairs(g: Game, kids: Kid[], everyone: boolean): [Kid, Kid][] {
  const list = [...kids];
  if (!everyone && list.length === 1) { const f = g.partner(list[0]); return f ? [[list[0], f]] : []; }
  const out: [Kid, Kid][] = [];
  while (list.length > 1) {
    const a = list.shift()!;
    list.sort((x, y) => a.distance(x) - a.distance(y));
    out.push([a, list.shift()!]);
  }
  return out;
}
function together({ g, kids, everyone, give, reply }: Ctx, left: string, right: string, secs: number, gap: number, line: Line, faceOther = true) {
  const ps = pairs(g, kids, everyone);
  ps.forEach(([a, b], i) => {
    const p = everyone ? { x: ((i % 4) - 1.5) * 1.5, z: 2.4 - Math.floor(i / 4) * 1.3 } : g.open(a, 0.9);
    const yaw = faceOther ? Math.PI / 2 : 0;
    // 마주 볼 때도 얼굴이 보이게 살짝 앞으로 돈다.
    give([a], () => [{ go: { x: p.x - gap / 2, z: p.z, yaw: yaw * 0.72 } }, { anim: left, secs, face: 'joy', say: i === 0 ? line : undefined, start: () => { a.lookAt = faceOther ? b : null; }, end: () => { a.lookAt = null; } }]);
    give([b], () => [{ go: { x: p.x + gap / 2, z: p.z, yaw: -yaw * 0.72 } }, { anim: right, secs, face: 'joy', start: () => { b.lookAt = faceOther ? a : null; }, end: () => { b.lookAt = null; } }]);
    if (!everyone) g.director.on([a, b], 7);
  });
  if (!ps.length) reply(kids);
}

const SPECIAL: Record<string, (x: Ctx) => void> = {
  sit: ({ g, kids, c, give, reply }) => {
    const chair = /자리|의자/.test(c.action.part) && g.place === 'in';
    const mat = /매트/.test(c.action.part);
    give(kids, (k) => {
      if (chair) return [{ go: () => g.claim(k, 'chair', k.id) }, { anim: 'chair', secs: 50, face: 'happy' }];
      const steps: Step[] = [];
      if (mat || (kids.length > 3 && !isSitting(k))) steps.push({ go: () => g.claim(k, 'mat', k.id) });
      else if (!k.area.grid.free(k.x, k.z) && !isSitting(k)) steps.push({ go: () => g.claim(k, 'mat') });
      steps.push({ anim: k.animName === 'chair' ? 'chair' : 'sit', secs: 50, face: 'happy', yaw: k.animName === 'chair' ? k.yaw : steps.length ? undefined : 0 });
      return steps;
    }, 'sit');
    reply(kids);
  },
  stand: ({ g, kids, everyone, give, reply }) => {
    const napping = g.day.phase === 'nap';
    if (napping && everyone) g.day.set('free');
    give(kids, (k) => {
      const lying = /sleep|lie|doze/.test(k.animName) || napping;
      return [
        ...(lying ? [{ anim: 'stretch', secs: 2.2, face: 'sleepy' as const, yaw: 0 }] : []),
        { anim: 'stand', secs: 25, face: 'happy', yaw: 0 },
      ];
    }, 'stand');
    reply(kids, napping ? '잘 잤어요!' : '네!');
  },
  'hand-up': ({ kids, give, reply }) => {
    give(kids, (k) => (k.animName === 'chair' ? [{ anim: 'chairHandUp', secs: 12, face: 'joy', yaw: k.yaw }, { anim: 'chair', secs: 20, yaw: k.yaw }] : k.animName.startsWith('sit') ? [{ anim: 'sitHandUp', secs: 12, face: 'joy', yaw: 0 }, { anim: 'sit', secs: 20 }] : [{ anim: 'handUp', secs: 12, face: 'joy', yaw: 0 }]));
    reply(kids, '저요, 저요!');
  },
  'go-out': ({ g, kids, reply }) => { reply(kids, '와, 신난다!'); if (g.place === 'in') g.travel('out'); },
  'go-in': ({ g, kids, reply }) => { reply(kids); if (g.place === 'out') g.travel('in'); },
  play: ({ g, kids, everyone, reply }) => {
    if (everyone) g.day.set('free');
    kids.forEach((k) => { g.events.drop(k); g.dance.leave(k); k.order([], 'order'); });
    if (g.day.phase !== 'free') kids.forEach((k) => k.order([{ go: () => g.claim(k, g.place === 'in' ? 'blocks' : 'sand') }, { anim: g.place === 'in' ? 'build' : 'sandplay', secs: 20, face: 'joy' }]));
    reply(kids, '와, 신난다!');
  },
  slide: ({ g, kids, give, reply }) => {
    if (g.day.phase !== 'free') g.day.set('free');
    give(kids, (k, i) => (kids.length > 4 && i % 3 === 2 && k.area.spots.room('swing') ? swingSteps(g, k) : slideSteps(g, k)));
    reply(kids, '와, 신난다!');
  },
  mimic: ({ g, kids, everyone, c, reply }) => {
    if (c.target === 'teacher') { g.echo = true; g.director.wide(); reply(g.kids, '네, 선생님!'); return; }
    let leader = c.target ? g.byName([c.target])[0] : undefined;
    let fans = kids;
    if (c.who === null && leader) {
      const r = g.recentBefore(leader);
      fans = r.length ? r : g.kids;
    }
    if (!leader) leader = g.nearest(kids[0], (k) => !kids.includes(k)) ?? undefined;
    if (!leader) return;
    const L = leader;
    fans = fans.filter((k) => k !== L);
    if (!fans.length) return;
    fans.forEach((k) => g.events.drop(k));
    startMimic(g, fans, L);
    if (everyone || fans.length > 5) g.director.wide(); else g.director.on([L, ...fans], 9);
    reply(fans);
  },
  freeze: ({ g }) => g.freeze(),
  unfreeze: ({ g }) => g.unfreeze(),
  faster: ({ g }) => g.sound.setRate(g.sound.rate + 0.2),
  slower: ({ g }) => g.sound.setRate(g.sound.rate - 0.2),
  'music-off': ({ g, reply }) => endDance(g, reply),
  stop: (x) => {
    const { g, kids, everyone, reply } = x;
    g.echo = false;
    if (g.frozen) g.unfreeze();
    if (g.dance.on && (everyone || g.dance.dancers.some((d) => kids.includes(d)))) { endDance(g, reply); return; }
    for (const k of kids) {
      if (k.doing === 'idle') continue;
      g.events.drop(k);
      k.order([{ anim: 'stand', secs: 2.5, face: 'happy', yaw: 0 }]);
    }
    reply(kids);
  },
  walk: ({ kids, give, reply }) => { give(kids.filter((k) => k.now?.run), () => [{ anim: 'attention', secs: 1.5, face: 'happy', yaw: 0 }]); reply(kids, '네, 걸을게요'); },
  'no-fight': ({ kids, reply }) => reply(kids, '네, 사이좋게 놀게요'),
  costume: (x) => wear(x),
  'change-clothes': (x) => wear(x),
  recolor: (x) => wear(x),
  'hat-on': (x) => wear(x),
  'hat-off': (x) => wear(x),
  'glasses-on': (x) => wear(x),
  'glasses-off': (x) => wear(x),
  wardrobe: ({ g, kids, everyone }) => g.openWardrobe(everyone ? undefined : kids[0]),
  tidy: ({ g, kids, everyone, give, reply }) => {
    give(kids, (k) => tidySteps(g, k, kids[0] === k), 'tidy');
    reply(kids, '네, 정리할게요!');
    if (everyone && g.day.phase === 'free') g.afterTidy = true;
  },
  snack: ({ g, kids, everyone, give, reply }) => {
    if (everyone) g.day.set('snack');
    give(kids, (k) => [{ go: () => g.claim(k, 'chair', k.id) }, { anim: 'eat', secs: 22, face: 'joy', say: kids[0] === k ? '잘 먹겠습니다!' : undefined }]);
    if (!everyone) g.room.tableware.visible = true;
    reply(kids, '와, 간식이다!');
  },
  toilet: ({ g, kids, give, reply }) => {
    give(kids.slice(0, 1), (k) => g.toiletSteps(k));
    give(kids.slice(1), (k) => [{ go: () => g.claim(k, 'toilet') }, { anim: 'stand', secs: 1 }, ...g.toiletSteps(k)]);
    reply(kids, '다녀오겠습니다!');
  },
  nap: ({ g, kids, everyone, give, reply }) => {
    if (everyone) g.day.set('nap');
    else g.room.beds.visible = true;
    give(kids, (k) => [{ go: () => g.claim(k, 'nap', k.id) }, { anim: 'sleep', secs: 45, face: 'asleep' }], 'nap');
    reply(kids, '안녕히 주무세요');
  },
  'go-home': ({ g }) => g.day.leave(),
  sorry: (x) => together(x, 'sorry', 'sorry', 2.8, 0.8, '미안해'),
  hug: (x) => {
    const { g, kids, everyone, give, reply } = x;
    if (!everyone && kids.length === 1) { give(kids, (k) => [{ go: () => g.claim(k, 'front', 0), run: true }, { anim: 'hug', secs: 3, face: 'joy', yaw: 0, start: () => g.hearts(k) }]); reply(kids, '선생님, 좋아요!'); return; }
    together(x, 'hug', 'hug', 3, 0.44, '좋아!');
  },
  'hold-hands': (x) => together(x, 'holdL', 'holdR', 8, 0.72, '손 잡자!', false),
  'play-together': (x) => together(x, 'build', 'build', 14, 0.95, '같이 놀자!'),
  yield: (x) => together(x, 'give', 'cheer', 3, 0.85, '너 먼저 해'),
  share: (x) => together(x, 'give', 'cheer', 3, 0.85, '같이 나눠 쓰자'),
  help: (x) => together(x, 'give', 'cheer', 3, 0.8, '내가 도와줄게!'),
  yes: () => {},
};

function endDance(g: Game, reply: Ctx['reply']) {
  g.unfreeze();
  const all = g.dance.stop();
  all.forEach((k, i) => k.order([{ anim: 'bow', secs: 1.9, face: 'joy', yaw: 0 }, { go: () => g.claim(k, g.place === 'in' ? 'chair' : 'mat', k.id) }, { anim: g.place === 'in' ? 'chair' : 'sit', secs: 12, face: 'happy' }], 'order', i * 0.05));
  if (all.length) reply(all, '재미있었다!');
}

function notDo(g: Game, id: string, kids: Kid[], give: Ctx['give']) {
  if (DANCE_ACTIONS.has(id)) { endDance(g, () => {}); return; }
  if (id === 'mimic') { kids.filter((k) => k.doing === 'mimic').forEach((k) => k.order([])); return; }
  give(kids, () => [{ anim: id === 'stand' ? 'sit' : 'stand', secs: 10, face: 'happy', yaw: 0 }]);
}

function dance(g: Game, id: string, kids: Kid[], everyone: boolean, touched: Set<Kid>) {
  if (g.frozen) g.unfreeze();
  const already = g.dance.on && kids.every((k) => g.dance.dancers.includes(k));
  if (already) { g.dance.call(id); return; }
  const solo = !everyone && kids.length < 4;
  const queued = kids.some((k) => touched.has(k));
  g.dance.start(kids, id, solo);
  kids.forEach((k, i) => {
    const steps: Step[] = [
      { go: () => { const p = solo ? g.claim(k, 'front', i) : g.claim(k, 'dance', i); k.homeSpot = p; return p; }, run: true, face: 'joy' },
      g.dance.step(k),
    ];
    if (touched.has(k)) k.then(steps);
    else { g.events.drop(k); touched.add(k); k.order(steps, 'dance', queued ? 0 : 0.1 + (i % 5) * 0.12); }
  });
  if (solo) {
    // 앞에서 추면 친구들은 손뼉으로 응원한다.
    g.kids.filter((k) => !kids.includes(k) && k.doing !== 'event').forEach((k, i) => k.order([
      { go: () => g.claim(k, 'mat', i + 8), run: true },
      { anim: 'sitClap', secs: 600, face: 'joy', until: () => !g.dance.on },
    ], 'order', 0.3 + i * 0.1));
    g.director.on(kids, 10);
  } else g.director.wide();
}

function praise(g: Game, id: string, kids: Kid[], everyone: boolean, reply: Ctx['reply']) {
  // 칭찬은 하던 일을 끊지 않는다.
  kids.forEach((k) => { k.attention = 3; if (!k.busy) k.order([{ anim: /sit/.test(k.animName) ? 'sitClap' : 'cheer', secs: 1.8, face: 'joy', yaw: 0 }]); });
  if (id === 'love' || !everyone) g.hearts(kids[0]);
  if (id === 'love' && everyone) kids.forEach((k) => g.hearts(k));
  g.sound.effect('chime');
  reply(kids, PRAISE[id]);
}

/** 말로 갈아입기. 한 바퀴 도는 동안 바로 새 옷이 된다. */
function wear({ g, kids, c, give, reply }: Ctx) {
  const words = c.words;
  const suit = outfitFor(words);
  const paint = paintFor(words);
  const change = (l: Look, i: number): Look => {
    const n: Look = { ...l, colors: { ...l.colors } };
    const id = c.action.id;
    if (id === 'hat-off') n.hat = 'none';
    else if (id === 'glasses-on') n.glasses = true;
    else if (id === 'glasses-off') n.glasses = false;
    else if (id === 'hat-on') { n.hat = suit ?? (n.hat !== 'none' ? n.hat : outfit(n.top).hat ? n.top : 'uniform'); if (paint) n.colors.hat = paint; }
    else if (id === 'recolor' && paint) {
      const slot: Slot = /모자/.test(words) ? 'hat' : /바지|치마/.test(words) ? 'bottom' : /신발/.test(words) ? 'shoes' : 'top';
      if (slot === 'hat' && n.hat === 'none') n.hat = 'uniform';
      n.colors[slot] = paint;
    } else {
      const next = suit ?? g.surprise(l.top, i);
      n.top = n.bottom = n.shoes = next;
      n.hat = outfit(next).hat ? next : 'none';
      n.colors = paint ? { top: paint } : {};
    }
    return n;
  };
  give(kids, (k, i) => g.changeSteps(k, () => change(k.look, i), i === 0));
  reply(kids);
}

export function tidySteps(g: Game, k: Kid, first: boolean): Step[] {
  if (g.place === 'out') return [{ go: () => g.wander(k) }, { anim: 'pick', secs: 1 }, { go: () => g.wander(k), anim: 'carry' }, { anim: 'cheer', secs: 1.5, face: 'joy' }];
  let toy: ReturnType<Game['grabToy']> = null;
  const again = (): Step[] => [
    { go: () => { toy = g.grabToy(k); return toy ? { x: toy.x, z: toy.z + 0.28, yaw: Math.PI } : g.near(k, k, 0.4); } },
    { anim: 'pick', secs: 0.9, end: () => { if (toy) { k.body.held.add(toy.mesh); toy.mesh.position.set(-0.05, 0, 0.12); toy.mesh.visible = true; } } },
    { go: () => g.claim(k, 'basket'), anim: 'carry', face: 'happy' },
    {
      anim: 'pick', secs: 0.8, face: 'happy',
      end: () => {
        if (toy) { toy.mesh.visible = false; g.room.group.add(toy.mesh); toy.out = false; toy = null; g.sound.effect('drop'); }
        k.area.spots.release(k.id);
        if (g.toysLeft() > 0) k.queue.unshift(...again());
      },
    },
  ];
  const nothing = g.toysLeft() === 0;
  return [
    ...(nothing ? [{ go: () => g.claim(k, k.id % 2 ? 'chair' : 'book') }, { anim: 'pick', secs: 1 }] as Step[] : again()),
    { go: () => g.claim(k, 'mat', k.id) },
    { anim: 'sit', secs: 15, face: 'proud', say: first ? '다 치웠어요!' : undefined },
  ];
}
