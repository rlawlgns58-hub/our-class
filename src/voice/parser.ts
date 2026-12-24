// 받아 적은 글에서 누구에게 무엇을 하라는 말인지 찾는다.
import { ACTIONS, EVERYONE, type Action } from '../play/actions';
import { isHangul, soundDistance, toSounds } from './hangul';
import { callNames, isSurname, oneLetterAt, similarFriends, type Friend, type NameHit } from './names';

export interface ActionHit {
  id: string;
  say: string;
  /** "앉지 마"처럼 하지 말라는 말 */
  negated: boolean;
  refuse: boolean;
  at: number;
  /** 실제로 들린 부분 */
  part: string;
}

/** 누가 무엇을 하라는 말 한 토막 */
export interface Clause {
  who: string[] | 'all' | null;
  unsure: string[];
  action: ActionHit;
  /** 따라 할 대상 */
  target?: string | 'teacher';
  /** 앞 명령 뒤부터 이 명령까지의 글. 옷과 색을 찾을 때 쓴다. */
  words: string;
}

export interface Heard {
  text: string;
  names: NameHit[];
  /** 누구인지 하나로 고를 수 없을 때의 후보들 */
  unsure: string[];
  everyone: boolean;
  actions: ActionHit[];
  clauses: Clause[];
  /** 이름과 명령 말고도 못 알아들은 말이 남았는지 */
  leftover: boolean;
}

const MASK = '|';
/** 이름으로 잘못 잡으면 안 되는 말 */
const NOT_NAMES = new Set(
  ('선생님 안녕 안녕하세요 이제 우리 여기 저기 거기 이거 저거 그거 빨리 같이 다시 조금 많이 진짜 정말 오늘 내일 지금 ' +
    '주세요 하세요 볼까 볼까요 해봐 해보자 그래 아니 아니야 네네 하나 그리고 그럼 이렇게 저렇게 친구 친구야 ' +
    '너희 너희들 우리는 놀이 놀이터 나무 나비 노래 누나 언니 오빠 엄마 아빠 아가 아기 나도 나는 너는 너도').split(' '),
);
const NEGATION = /^(?:하|추|치|[가-힣])?지(?:마|말)/;
const MAX_ACTION_DISTANCE = 0.16;

interface Letter { ch: string; word: number; first: boolean }

function letters(text: string): Letter[] {
  const out: Letter[] = [];
  text.normalize('NFC').split(/[^가-힣]+/).filter(Boolean).forEach((word, w) => {
    [...word].filter(isHangul).forEach((ch, i) => out.push({ ch, word: w, first: i === 0 }));
  });
  return out;
}

export function parse(text: string, friends: Friend[]): Heard {
  const src = letters(text);
  const chars = src.map((l) => l.ch);
  const view = () => chars.join('');
  const mask = (at: number, len: number) => chars.fill(MASK, at, at + len);

  const names: NameHit[] = [];
  const unsure: string[] = [];
  const mentions: NameHit[] = [];
  const addName = (hit: NameHit) => {
    mentions.push(hit);
    if (!names.some((n) => n.name === hit.name)) names.push(hit);
  };

  // 1. 글자가 정확히 맞는 이름, 그다음 등록한 발음. 긴 것부터.
  const literal = (how: 'exact' | 'heardAs', list: { name: string; key: string }[]) => {
    for (const { name, key } of list.sort((x, y) => y.key.length - x.key.length)) {
      for (let at = view().indexOf(key); at >= 0; at = view().indexOf(key, at + 1)) {
        const end = at + key.length - 1;
        // 두 낱말에 걸친 우연한 일치("앉아 윤…")는 이름이 아니다.
        if (src[at].word !== src[end].word && !src[at].first) continue;
        if (src[end + 1]?.word === src[end].word && src[end + 1].ch === '색') continue; // "하늘색"
        addName({ name, how, distance: 0, at });
        mask(at, key.length);
      }
    }
  };
  literal('exact', friends.filter((f) => f.name.length > 1).map((f) => ({ name: f.name, key: f.name })));
  literal('heardAs', friends.flatMap((f) => f.heardAs.map((key) => ({ name: f.name, key: key.replace(/\s/g, '') }))
    .filter((x) => x.key.length > 1)));

  // 외자 이름은 낱말 전체가 이름을 부르는 모양일 때만 이름이다. 명령 속의 같은 글자는 명령으로 둔다.
  const single = friends.flatMap((f) => [...callNames(f, friends), ...f.heardAs].filter((k) => k.length === 1).map((key) => ({ name: f.name, key })));
  const familyOf = (name: string, family: string) => friends.some((f) => f.name === name && (f.family ?? (f.name.length > 1 ? f.name[0] : '')) === family);
  if (single.length) {
    const now = view();
    const orders = ACTIONS.flatMap((x) => [...now.matchAll(new RegExp(x.match, 'g'))].filter((m) => m[0]).map((m) => [m.index, m.index + m[0].length]));
    const starts = src.flatMap((l, i) => (l.first ? [i] : []));
    starts.forEach((from, w) => {
      const word = now.slice(from, starts[w + 1]);
      for (const { name, key } of single) {
        const at = NOT_NAMES.has(word) ? -1 : oneLetterAt(word, key, starts.length === 1, (n) => orders.some(([s]) => s === from + n));
        if (at < 0 || orders.some(([s, e]) => s <= from + at && e > from + at)) continue;
        // "한늘아"처럼 다른 친구를 잘못 받아 적은 말일 수 있으면 짐작하지 않는다.
        if (at && !familyOf(name, word.slice(0, at)) && similarFriends(word, friends.filter((f) => f.name.length > 1 && f.name !== name)).length) continue;
        addName({ name, how: 'exact', distance: 0, at: from + at });
        mask(from, at + 1);
        // "김 솔아"의 성
        const before = w ? now.slice(starts[w - 1], from) : '';
        if (!at && isSurname(before) && !single.some((x) => x.key === before)) mask(starts[w - 1], before.length);
        break;
      }
    });
  }

  const everyoneAt = view().search(EVERYONE);
  if (everyoneAt >= 0) mask(everyoneAt, view().match(EVERYONE)![0].length);

  // 2. 정확히 맞는 명령
  const actions: ActionHit[] = [];
  const found: { action: Action; at: number; len: number }[] = [];
  for (const action of ACTIONS) {
    for (const m of view().matchAll(new RegExp(action.match, 'g'))) {
      if (m[0]) found.push({ action, at: m.index, len: m[0].length });
    }
  }
  found.sort((x, y) => y.len - x.len || x.at - y.at);
  const whole = view();
  const taken: [number, number][] = [];
  for (const { action, at, len } of found) {
    if (taken.some(([s, e]) => at < e && at + len > s)) continue;
    taken.push([at, at + len]);
    const rest = whole.slice(at + len);
    const negated =
      NEGATION.test(rest) || (whole[at + len - 1] === '지' && /^[마말]/.test(rest));
    actions.push({ id: action.id, say: action.say, negated, refuse: !!action.refuse, at, part: whole.slice(at, at + len) });
  }
  for (const [s, e] of taken) {
    mask(s, e - s);
    // 명령 뒤에 붙은 어미("-세요", "-ㄹ까")는 이름 찾기에서 뺀다.
    const word = src[e - 1].word;
    for (let i = e; i < chars.length && src[i].word === word && chars[i] !== MASK; i++) chars[i] = MASK;
  }

  // 3. 남은 부분에서만 비슷한 소리를 찾는다.
  const rest: { word: string; at: number; words: number }[] = [];
  let open = false;
  src.forEach((l, i) => {
    if (chars[i] === MASK) { open = false; return; }
    if (!open || l.first) rest.push({ word: '', at: i, words: l.word });
    rest.at(-1)!.word += chars[i];
    open = true;
  });
  // 이름을 떼고 남은 토씨는 한두 글자이고 낱말의 처음이 아니다.
  const pieces = rest.filter((r) => src[r.at].first && !NOT_NAMES.has(r.word));
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    const next = pieces[i + 1];
    const joined = next && next.words === p.words + 1 ? p.word + next.word : '';
    const options = [p.word, joined].filter((w) => w.length > 1 && w.length <= 7);
    let best: { similar: ReturnType<typeof similarFriends>; joined: boolean } | undefined;
    for (const w of options) {
      const similar = similarFriends(w, friends);
      if (similar.length && (!best || similar[0].distance < best.similar[0].distance)) {
        best = { similar, joined: w === joined };
      }
    }
    const act = options
      .flatMap((w) => (actions.length ? [] : ACTIONS.filter((x) => !x.refuse).map((action) => {
        const target = toSounds(action.say).jamo;
        return { action, joined: w === joined, size: target.length, d: soundDistance(toSounds(w).jamo, target) / target.length };
      })))
      .filter((x) => x.size >= 3 && x.d <= MAX_ACTION_DISTANCE)
      .sort((x, y) => x.d - y.d)[0];
    if (act && (!best || act.d < best.similar[0].distance)) {
      actions.push({ id: act.action.id, say: act.action.say, negated: false, refuse: false, at: p.at, part: act.action.say.replace(/\s/g, '') });
      if (act.joined) i++;
    } else if (best) {
      if (best.similar.length === 1) addName({ ...best.similar[0], how: 'sound', at: p.at });
      else unsure.push(...best.similar.map((s) => s.name).filter((n) => !unsure.includes(n)));
      if (best.joined) i++;
    }
  }

  names.sort((x, y) => x.at - y.at);
  mentions.sort((x, y) => x.at - y.at);
  actions.sort((x, y) => x.at - y.at);
  const doubt = unsure.filter((n) => !names.some((x) => x.name === n));
  return {
    text, names, actions, unsure: doubt,
    everyone: everyoneAt >= 0,
    clauses: clausesOf(src, mentions, doubt, everyoneAt, actions),
    leftover: pieces.some((p) => p.word.length > 1 && !mentions.some((n) => n.at === p.at)) || rest.some((r) => NOT_NAMES.has(r.word)),
  };
}

/** 이름 뒤 토씨로 따라 하는 아이와 따라 할 대상을 가린다. */
function role(src: Letter[], hit: NameHit): 'subject' | 'object' | null {
  let tail = '';
  for (let i = hit.at; i < src.length && src[i].word === src[hit.at].word; i++) tail += src[i].ch;
  const key = tail.startsWith(hit.name) ? hit.name : hit.how === 'exact' ? tail[0] : hit.name;
  const at = tail.indexOf(key);
  if (at >= 0) tail = tail.slice(at + key.length);
  if (/(?:을|를|처럼)$/.test(tail)) return 'object';
  if (/^이?(?:가|은|는)$/.test(tail) || (at < 0 && /(?:가|은|는)$/.test(tail))) return 'subject';
  return null;
}

function clausesOf(src: Letter[], names: NameHit[], unsure: string[], everyoneAt: number, actions: ActionHit[]): Clause[] {
  // 이름 글자가 옷이나 색 이름으로 읽히지 않게 가린다.
  const plain = src.map((l) => l.ch);
  for (const n of names) if (n.how === 'exact') plain.fill(MASK, n.at, n.at + (plain.slice(n.at, n.at + n.name.length).join('') === n.name ? n.name.length : 1));
  const out: Clause[] = [];
  let from = -1;
  actions.forEach((action, i) => {
    const last = i === actions.length - 1;
    let here = names.filter((n) => n.at > from && n.at < action.at);
    const allHere = everyoneAt > from && everyoneAt < action.at;
    // "앉아, 하늘아"처럼 이름이 뒤에 온 경우
    const after = last ? names.filter((n) => n.at > action.at) : [];
    const words = plain.slice(from + 1, action.at + action.part.length).join('');
    const clause: Clause = { who: null, unsure: [], action, words };
    if (action.id === 'mimic') {
      if (/선생님/.test(words)) clause.target = 'teacher';
      else {
        const roles = here.map((n) => role(src, n));
        let t = roles.lastIndexOf('object');
        if (t < 0 && here.length && roles.at(-1) !== 'subject') t = here.length - 1;
        if (t >= 0) {
          clause.target = here[t].name;
          here = here.filter((_, k) => k !== t);
        }
      }
    }
    if (allHere) clause.who = 'all';
    else if (here.length) clause.who = here.map((n) => n.name);
    else if (after.length) clause.who = after.map((n) => n.name);
    else if (last && everyoneAt > action.at) clause.who = 'all';
    else if (out.length && !clause.target) clause.who = out.at(-1)!.who;
    if (!clause.who) clause.unsure = unsure;
    out.push(clause);
    from = action.at;
  });
  return out;
}

function score(h: Heard): number {
  const who = h.names.length
    ? Math.max(...h.names.map((n) => (n.how === 'sound' ? 2 - 2 * n.distance : 3)))
    : h.everyone ? 3 : h.unsure.length ? 1 : 0;
  return who + (h.actions.length ? 2 : 0);
}

/** 인식기가 준 후보 여러 개 가운데 아는 이름과 명령이 든 것을 고른다. 비슷하면 앞의 후보. */
export function parseBest(candidates: string[], friends: Friend[]): Heard {
  return candidates
    .map((c, i) => ({ h: parse(c, friends), i }))
    .map(({ h, i }) => ({ h, s: score(h) - i * 0.15 }))
    .reduce((x, y) => (y.s > x.s ? y : x)).h;
}

export type Target = { kind: 'kids'; names: string[] } | { kind: 'everyone' } | { kind: 'unsure'; names: string[] };

export const REMEMBER_MS = 8000;

/** 이름 없이 명령만 하면 8초 안에 부른 아이, 없으면 전체. */
export class TargetMemory {
  private last: { names: string[]; time: number } | null = null;

  resolve(h: Heard, now: number, remember = true): Target | null {
    if (h.names.length) {
      const names = h.names.map((n) => n.name);
      if (remember) this.last = { names, time: now };
      return { kind: 'kids', names };
    }
    if (h.everyone) {
      if (remember) this.last = null;
      return { kind: 'everyone' };
    }
    if (h.unsure.length) return { kind: 'unsure', names: h.unsure };
    if (!h.actions.length) return null;
    if (this.last && now - this.last.time <= REMEMBER_MS) return { kind: 'kids', names: this.last.names };
    return { kind: 'everyone' };
  }
}
