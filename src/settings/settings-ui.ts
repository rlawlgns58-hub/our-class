// 부모 설정. 3초 길게 누르고 곱셈 문제를 풀어야 열린다. 여기에는 글을 쓴다.
import { HAIR_COLORS, HAIR_IDS, PAINTS } from '../kids/wardrobe';
import { personalityFor } from '../kids/personality';
import { EVENTS } from '../play/events';
import type { Game } from '../play/game';
import { ACTIONS } from '../play/actions';
import { describe } from '../debug/debug-panel';
import { parseBest } from '../voice/parser';
import type { Friend } from '../voice/names';
import { Listener } from '../voice/listener';
import { el, icon } from './dom';
import { saveOptions, type Options } from './options';
import { addHeard, forgetRoster, readRoster, SAMPLE, saveRoster, squash, type AddResult, type Gender, type Roster } from './roster';

const HAIR_NAMES: Record<string, string> = { short: '짧은 머리', bowl: '바가지 머리', bob: '단발', pigtails: '양갈래', ponytail: '하나로 묶음', buns: '똥머리 둘', curly: '곱슬', long: '긴 머리', spiky: '삐죽 머리', braids: '땋은 머리', sideswept: '옆으로 넘김',
  sprout: '사과머리', topknot: '위로 묶음', lowbuns: '낮은 똥머리', highpony: '높이 묶음', sidepony: '옆으로 묶음', twintails: '긴 양갈래', curls: '꼬불 양갈래', wavy: '물결 머리', princess: '일자 앞머리 긴 머리', halfup: '반묶음', longbraids: '긴 땋은 머리', onebraid: '하나로 땋음', crownbraid: '왕관 땋기', bobcurl: '동글 단발', shortbang: '짧은 앞머리 단발', pixie: '귀여운 커트',
  afro: '뽀글 머리', cloud: '구름 머리', parted: '가르마', sweep: '올림 머리', mohawk: '닭 볏 머리', dandelion: '민들레 머리', buzz: '까까머리', wolf: '층진 머리' };
const ADDED: Record<AddResult, string> = {
  added: '발음을 더했어요.', known: '이미 잘 알아듣는 발음이에요.', 'too-short': '너무 짧게 들렸어요. 다시 해 볼까요?', 'too-long': '이름 말고 다른 말도 들렸어요. 이름만 불러 주세요.',
  command: '명령어와 똑같이 들려서 더하지 않았어요.', 'other-friend': '다른 친구 이름과 겹쳐서 더하지 않았어요.',
};
type TabId = 'friends' | 'voice' | 'events' | 'etc';

export interface SettingsHost {
  game: Game; options: Options; ear: Listener;
  rosterChanged(): void; optionsChanged(): void;
  pauseEar(on: boolean): void;
}

export async function saveFile(name: string, text: string): Promise<boolean> {
  const w = window as unknown as { claude?: { use(n: string): Promise<{ save(o: { filename: string; data: string }): Promise<unknown> } | null> } };
  if (w.claude) {
    try { const d = await w.claude.use('downloads'); if (!d) return false; await d.save({ filename: name, data: text }); return true; } catch { return false; }
  }
  const a = el('a', { download: name, href: URL.createObjectURL(new Blob([text], { type: 'application/json' })) });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}

export function rosterPicker(done: (r: Roster) => void, note: (t: string) => void): HTMLElement {
  const input = el('input', { type: 'file', accept: '.json,application/json', id: 'roster-file', class: 'file', onchange: async () => {
    const f = input.files?.[0];
    if (!f) return;
    try { const r = readRoster(await f.text()); done(r); } catch { note('명단 파일을 읽지 못했어요. friends.local.json 파일인지 확인해 주세요.'); }
    input.value = '';
  } });
  return el('label', { class: 'button', for: 'roster-file' }, '명단 파일 불러오기', input);
}
/** 여자, 남자 가운데 고른다. 고른 것을 다시 누르면 비운다. */
export function genderPick(name: string, now: Gender | null | undefined, change: (g: Gender | null) => void): HTMLElement {
  let g = now ?? null;
  const buttons = ([['girl', '여자'], ['boy', '남자']] as const).map(([id, t]) => el('button', { type: 'button', 'aria-label': `${name} ${t}`, onclick: () => { g = g === id ? null : id; paint(); change(g); } }, t));
  const paint = () => buttons.forEach((b, i) => { const on = g === (i ? 'boy' : 'girl'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  paint();
  return el('span', { class: 'chips' }, ...buttons);
}
export function rosterFromNames(text: string): Roster | null {
  const names = [...new Set(text.split(/[\s,./·]+/).map(squash).filter(Boolean))];
  return names.length ? { teacherCall: '선생님', friends: names.slice(0, 24).map((name) => ({ name, heardAs: [] })) } : null;
}

export class SettingsUi {
  private root = el('div', { class: 'sheet', hidden: true });
  private tab: TabId = 'friends';
  private picked = 0;
  private note = '';
  constructor(private host: SettingsHost) { document.body.append(this.root); }
  get isOpen() { return !this.root.hidden; }

  /** 톱니를 3초 누르면 곱셈 문제가 나온다. */
  gate(button: HTMLElement) {
    let timer = 0;
    const off = () => { clearTimeout(timer); button.classList.remove('holding'); };
    const on = (e: Event) => { e.preventDefault(); off(); button.classList.add('holding'); timer = window.setTimeout(() => { off(); this.ask(); }, 3000); };
    button.addEventListener('pointerdown', on);
    for (const n of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(n, off);
    button.addEventListener('contextmenu', (e) => e.preventDefault());
    button.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) on(e); });
    button.addEventListener('keyup', off);
  }
  private ask() {
    const a = 3 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4);
    const input = el('input', { id: 'gate', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': `${a} 곱하기 ${b}` });
    this.root.hidden = false;
    this.root.replaceChildren(el('div', { class: 'card gate' },
      el('h2', {}, `${a} × ${b} = ?`), el('p', {}, '보호자 확인이에요.'),
      el('form', { onsubmit: (e: Event) => { e.preventDefault(); if (Number(input.value) === a * b) this.open(); else { input.value = ''; input.focus(); } } }, input, el('button', { type: 'submit' }, '확인')),
      el('button', { class: 'plain', onclick: () => this.close() }, '닫기')));
    input.focus();
  }
  open(tab: TabId = 'friends') { this.tab = tab; this.host.game.paused = true; this.host.pauseEar(true); this.root.hidden = false; this.draw(); }
  close() {
    this.root.hidden = true;
    if (this.host.game.paused) { this.host.game.paused = false; this.host.pauseEar(false); }
  }
  private say(t: string) { this.note = t; this.draw(); }
  private store() { if (!saveRoster(this.host.game.roster)) this.note = '이 브라우저가 저장을 막고 있어요. 새로고침하면 바뀐 내용이 사라져요.'; }

  private draw() {
    const top = this.root.querySelector('.body')?.scrollTop ?? 0;
    const tabs: [TabId, string][] = [['friends', '친구'], ['voice', '소리 시험'], ['events', '돌발상황'], ['etc', '그 밖에']];
    const body = { friends: () => this.friends(), voice: () => this.voice(), events: () => this.events(), etc: () => this.etc() }[this.tab]();
    this.root.replaceChildren(el('div', { class: 'card big' },
      el('header', {}, el('h2', {}, '부모 설정'), el('button', { class: 'x', 'aria-label': '닫기', onclick: () => this.close() }, icon('close'))),
      el('nav', {}, ...tabs.map(([id, t]) => el('button', { class: id === this.tab ? 'on' : '', onclick: () => { this.tab = id; this.note = ''; this.draw(); } }, t))),
      el('p', { class: 'note', role: 'status' }, this.note),
      el('div', { class: 'body' }, ...body)));
    this.root.querySelector('.body')!.scrollTop = top;
  }

  // ── 친구 ──
  private friends(): Node[] {
    const { game } = this.host;
    const r = game.roster;
    this.picked = Math.min(this.picked, r.friends.length - 1);
    const f = r.friends[this.picked];
    const kid = game.kids[this.picked];
    const update = (next: Roster, note: string) => { game.roster = next; this.store(); this.host.rosterChanged(); this.say(note); };
    const add = el('input', { id: 'new-name', type: 'text', placeholder: '성을 뺀 이름', autocomplete: 'off', 'aria-label': '새 친구 이름' });
    let newGender: Gender | null = null;
    const look = (key: 'hair' | 'hairColor' | 'glasses', v: unknown) => {
      const l = { ...game.lookOf(kid), [key]: v };
      f.look = l; f[key] = v; this.store(); kid.wear(game.lookOf(kid)); this.draw();
    };
    const nature = personalityFor(this.picked, f.personality);
    const trait = (key: 'active' | 'mischief' | 'shy', label: string) => el('label', { class: 'row' }, label, el('input', { id: `trait-${key}`, type: 'range', min: 0, max: 1, step: 0.05, value: nature[key], onchange: (e: Event) => { f.personality = { ...nature, [key]: Number((e.target as HTMLInputElement).value) }; kid.nature = personalityFor(this.picked, f.personality); this.store(); this.draw(); } }));
    return [
      el('div', { class: 'chips' }, ...r.friends.map((x, i) => el('button', { class: i === this.picked ? 'on' : '', onclick: () => { this.picked = i; this.note = ''; this.draw(); } }, x.name))),
      el('form', { class: 'row', onsubmit: (e: Event) => { e.preventDefault(); const n = squash(add.value); if (!n) return; if (r.friends.some((x) => x.name === n)) { this.say('이미 있는 이름이에요.'); return; } if (r.friends.length >= 24) { this.say('친구는 24명까지 넣을 수 있어요.'); return; } this.picked = r.friends.length; update({ ...r, friends: [...r.friends, { name: n, heardAs: [], gender: newGender }] }, '친구를 더했어요.'); } }, add, genderPick('새 친구', null, (g) => { newGender = g; }), el('button', { type: 'submit' }, '친구 더하기')),
      el('hr'),
      el('h3', {}, f.name),
      this.rename(f, update),
      el('div', { class: 'row spread' }, '성별', genderPick(f.name, f.gender, (g) => { f.gender = g; kid.gender = g; this.store(); kid.wear(game.lookOf(kid)); this.draw(); }), el('button', { onclick: () => { game.sound.unlock(); game.say(kid, '우리 이름표 보세요'); } }, '목소리 듣기')),
      el('label', { class: 'row' }, '머리 모양', this.select('hair', HAIR_IDS.map((h) => [h, HAIR_NAMES[h] ?? h]), kid.look.hair, (v) => look('hair', v))),
      el('div', { class: 'row' }, '머리 색', el('span', { class: 'dots' }, ...HAIR_COLORS.map((c) => el('button', { class: kid.look.hairColor === c ? 'dot on' : 'dot', style: `background:${c}`, 'aria-label': '머리 색', onclick: () => look('hairColor', c) })))),
      el('div', { class: 'row' }, '윗옷 색', el('span', { class: 'dots' }, ...PAINTS.map((p) => el('button', { class: kid.look.colors.top === p.color ? 'dot on' : 'dot', style: `background:${p.color}`, 'aria-label': p.id, onclick: () => { const l = game.lookOf(kid); f.look = { ...l, colors: { ...l.colors, top: p.color } }; f.outfitColor = p.color; this.store(); kid.wear(game.lookOf(kid)); this.draw(); } })))),
      el('label', { class: 'row' }, '안경', el('input', { id: 'glasses', type: 'checkbox', checked: kid.look.glasses, onchange: (e: Event) => look('glasses', (e.target as HTMLInputElement).checked) })),
      trait('active', '활발함'), trait('mischief', '장난기'), trait('shy', '수줍음'),
      el('label', { class: 'row' }, '단짝', this.select('buddy', [['', '없음'], ...r.friends.filter((x) => x !== f).map((x) => [x.name, x.name] as [string, string])], nature.buddy ?? '', (v) => { f.personality = { ...nature, buddy: v || null }; kid.nature = personalityFor(this.picked, f.personality); this.store(); })),
      r.friends.length > 1 && el('button', { class: 'plain danger', onclick: () => { const friends = r.friends.filter((x) => x !== f); update({ ...r, friends }, `${f.name} 친구를 뺐어요.`); } }, '이 친구 빼기'),
      el('hr'),
      el('div', { class: 'row' }, rosterPicker((n) => { this.picked = 0; update(n, `친구 ${n.friends.length}명을 불러왔어요.`); }, (t) => this.say(t)),
        el('button', { onclick: async () => this.say((await saveFile('friends.local.json', JSON.stringify(game.roster, null, 2))) ? '명단 파일을 저장했어요.' : '파일을 저장하지 못했어요.') }, '명단 내보내기')),
      el('p', { class: 'dim' }, '이름, 성별, 발음은 이 브라우저에만 저장돼요. 성은 넣지 않아도 돼요. 성을 붙여 불러도 알아들어요. 이름이 한 글자면 그 한 글자만 적어 주세요.'),
    ].filter(Boolean) as Node[];
  }
  private rename(f: Friend, update: (r: Roster, n: string) => void) {
    const input = el('input', { id: 'rename', type: 'text', value: f.name, autocomplete: 'off', 'aria-label': '이름' });
    return el('form', { class: 'row', onsubmit: (e: Event) => {
      e.preventDefault();
      const n = squash(input.value);
      const r = this.host.game.roster;
      if (!n || n === f.name) return;
      if (r.friends.some((x) => x.name === n)) { this.say('이미 있는 이름이에요.'); return; }
      update({ ...r, friends: r.friends.map((x) => (x === f ? { ...x, name: n, call: undefined, ...(n.length === 1 && f.name.length === 2 && f.name.endsWith(n) ? { family: f.name[0] } : { family: undefined, heardAs: [] }) } : x)) }, '이름을 바꿨어요.');
    } }, input, el('button', { type: 'submit' }, '이름 바꾸기'));
  }
  private select(id: string, items: [string, string][], value: string, change: (v: string) => void) {
    const s = el('select', { id: `sel-${id}`, onchange: () => change(s.value) }, ...items.map(([v, t]) => el('option', { value: v }, t)));
    s.value = value;
    return s;
  }

  // ── 소리 시험: 1단계 ──
  private marks = new Map<string, boolean>();
  private live = { text: '', who: '', what: '' };
  private listening = '';
  private hearOnce(key: string, got: (list: string[]) => void) {
    const { ear } = this.host;
    if (this.listening) { ear.stop(); this.listening = ''; this.draw(); return; }
    this.listening = key;
    const oldHeard = ear.onheard, oldState = ear.onstate, oldIgnore = ear.ignore;
    let done = false;
    const finish = (note?: string) => { if (done) return; done = true; ear.onheard = oldHeard; ear.onstate = oldState; ear.ignore = oldIgnore; this.listening = ''; if (note !== undefined) this.note = note; if (this.isOpen) this.draw(); };
    ear.ignore = () => false;
    ear.onheard = (list, final) => {
      const h = parseBest(list, this.host.game.roster.friends);
      const d = describe(h);
      this.live = { text: h.text, who: d.who, what: d.what };
      if (final) { got(list); finish(); } else this.draw();
    };
    ear.onstate = (s) => {
      if (s === 'blocked') finish('마이크를 쓸 수 없어요. 주소창의 마이크 표시를 눌러 허용해 주세요. 허용한 뒤 화면이 새로 열리면 다시 눌러 주세요.');
      else if (s === 'no-mic') finish('연결된 마이크를 찾지 못했어요.');
      else if (s === 'network') finish('인터넷 연결 문제로 소리를 글자로 바꾸지 못했어요.');
      else if (s === 'off') finish('아무 말도 들리지 않았어요. 다시 눌러 주세요.');
    };
    this.note = '';
    this.draw();
    ear.start(true);
  }
  private voice(): Node[] {
    const { game, ear } = this.host;
    const r = game.roster;
    this.picked = Math.min(this.picked, r.friends.length - 1);
    const f = r.friends[this.picked];
    const can = Listener.supported;
    const typed = el('input', { id: 'try', type: 'text', placeholder: '예: 김하늘 앞으로 나와', autocomplete: 'off', 'aria-label': '글자로 시험하기' });
    const items = [...r.friends.map((x, i) => ({ key: `n:${x.name}`, label: i % 2 ? `${x.name} (성 붙여서)` : x.name, ok: (h: ReturnType<typeof parseBest>) => h.names.length === 1 && h.names[0].name === x.name && !h.unsure.length })),
      ...['sit', 'stand', 'play', 'tidy', 'come-front'].map((id) => ({ key: `c:${id}`, label: ACTIONS.find((a) => a.id === id)!.say, ok: (h: ReturnType<typeof parseBest>) => h.actions[0]?.id === id }))];
    const done = items.filter((i) => this.marks.has(i.key));
    const hit = done.filter((i) => this.marks.get(i.key)).length;
    const need = Math.ceil(items.length * 0.8);
    const localText = { unknown: '확인하는 중이에요.', ready: '이 기기 안에서 바로 글자로 바꿔요. 말소리가 밖으로 나가지 않아요.', downloadable: '한국어 묶음을 내려받으면 이 기기 안에서만 처리할 수 있어요.', none: '이 브라우저는 말소리를 브라우저 회사 서버로 보내 글자로 바꿔요. 녹음은 저장하지 않아요.' }[ear.local];
    return [
      el('div', { class: 'heard' }, el('b', {}, this.live.text || '들린 말이 여기에 나와요'), el('dl', {}, el('dt', {}, '찾은 이름'), el('dd', {}, this.live.who || '아직 없음'), el('dt', {}, '찾은 명령'), el('dd', {}, this.live.what || '아직 없음'))),
      el('div', { class: 'row' }, el('button', { class: this.listening === 'free' ? 'rec' : '', disabled: !can, onclick: () => this.hearOnce('free', () => {}) }, this.listening === 'free' ? '듣는 중' : '눌러서 말하기'),
        el('form', { class: 'row grow', onsubmit: (e: Event) => { e.preventDefault(); const h = game.look(typed.value); const d = describe(h); this.live = { text: h.text, who: d.who, what: d.what }; const t = typed.value; this.draw(); const again = this.root.querySelector<HTMLInputElement>('#try')!; again.value = t; again.select(); } }, typed, el('button', { type: 'submit' }, '글자로 시험'))),
      !can && el('p', { class: 'dim' }, '이 브라우저는 음성 인식을 지원하지 않아요. 크롬에서 열어 주세요.'),
      el('p', { class: 'dim' }, localText, ear.local === 'downloadable' && el('button', { class: 'plain', onclick: async () => { this.say('내려받는 중이에요. 몇 분 걸릴 수 있어요.'); this.say((await ear.installLocal()) ? '이제 기기 안에서 처리해요.' : '내려받지 못했어요.'); } }, '내려받기')),
      el('hr'),
      el('h3', {}, '발음 등록'),
      el('p', { class: 'dim' }, '친구를 고르고 아이가 그 이름을 세 번 부르게 해 주세요. 다르게 받아 적힌 글자도 그 친구로 알아듣게 돼요.'),
      el('div', { class: 'chips' }, ...r.friends.map((x, i) => el('button', { class: i === this.picked ? 'on' : '', onclick: () => { this.picked = i; this.note = ''; this.draw(); } }, x.name))),
      el('div', { class: 'row' }, el('button', { class: this.listening === 'reg' ? 'rec' : '', disabled: !can, onclick: () => this.hearOnce('reg', (list) => { this.note = `“${list[0]}” ${ADDED[addHeard(r, f.name, list[0])]}`; this.store(); }) }, this.listening === 'reg' ? '듣는 중' : `${f.name} 부르기`)),
      el('div', { class: 'chips small' }, ...f.heardAs.map((h) => el('span', {}, h, el('button', { 'aria-label': `${h} 지우기`, onclick: () => { f.heardAs = f.heardAs.filter((x) => x !== h); this.store(); this.draw(); } }, '×')))),
      this.addTyped(r, f),
      el('hr'),
      el('h3', {}, '아이와 시험하기'),
      el('p', {}, el('b', {}, `${items.length}개 중 ${hit}개 맞음`), ` (${done.length}개 해 봄, ${need}개 이상이면 통과)`),
      el('p', { class: 'dim' }, '귓속말로 알려 준 뒤 단추를 누르고 아이가 말하게 해 주세요. 결과는 저절로 표시돼요.'),
      el('div', { class: 'marks' }, ...items.map((it) => el('button', { disabled: !can, class: `${this.marks.has(it.key) ? (this.marks.get(it.key) ? 'ok' : 'no') : ''}${this.listening === it.key ? ' rec' : ''}`, onclick: () => this.hearOnce(it.key, (list) => { this.marks.set(it.key, it.ok(parseBest(list, r.friends))); }) }, it.label, el('i', {}, this.marks.has(it.key) ? (this.marks.get(it.key) ? '맞음' : '틀림') : '')))),
      el('button', { class: 'plain', onclick: () => { this.marks.clear(); this.draw(); } }, '처음부터 다시'),
    ].filter(Boolean) as Node[];
  }
  private addTyped(r: Roster, f: Friend) {
    const input = el('input', { id: 'heard-as', type: 'text', placeholder: '들리는 대로 적기', autocomplete: 'off', 'aria-label': '발음 직접 적기' });
    return el('form', { class: 'row', onsubmit: (e: Event) => { e.preventDefault(); if (!input.value.trim()) return; const res = addHeard(r, f.name, input.value); this.store(); this.say(ADDED[res]); } }, input, el('button', { type: 'submit' }, '직접 더하기'));
  }

  // ── 돌발상황 ──
  private events(): Node[] {
    const { options } = this.host;
    return [
      el('p', { class: 'dim' }, '끄면 그 상황은 일어나지 않아요.'),
      el('p', { class: 'dim' }, `모두 ${EVENTS.length}가지예요. 조금씩 다르게 돌아가며 나와요.`),
      ...EVENTS.map((e) => el('label', { class: 'row' }, e.label, el('input', { id: `ev-${e.id}`, type: 'checkbox', checked: !options.off.includes(e.id), onchange: (x: Event) => { const on = (x.target as HTMLInputElement).checked; options.off = on ? options.off.filter((o) => o !== e.id) : [...options.off, e.id]; saveOptions(options); this.host.optionsChanged(); } }))),
    ];
  }

  // ── 그 밖에 ──
  private etc(): Node[] {
    const { options, game } = this.host;
    const change = () => { saveOptions(options); this.host.optionsChanged(); };
    const vol = (key: 'music' | 'effects' | 'voice', label: string) => el('label', { class: 'row' }, label, el('input', { id: `vol-${key}`, type: 'range', min: 0, max: 1, step: 0.05, value: options[key], onchange: (e: Event) => { options[key] = Number((e.target as HTMLInputElement).value); change(); } }));
    const flag = (key: 'typing' | 'mischief', label: string) => el('label', { class: 'row' }, label, el('input', { id: `opt-${key}`, type: 'checkbox', checked: options[key], onchange: (e: Event) => { options[key] = (e.target as HTMLInputElement).checked; change(); } }));
    const call = el('input', { id: 'teacher', type: 'text', value: game.roster.teacherCall ?? '선생님', autocomplete: 'off', onchange: () => { game.roster.teacherCall = call.value.trim() || '선생님'; this.store(); } });
    return [
      vol('music', '음악 크기'), vol('effects', '효과음 크기'), vol('voice', '아이들 목소리 크기'),
      flag('typing', '글자로 말하는 칸 보이기'), flag('mischief', '가끔 딴짓하기'),
      el('label', { class: 'row' }, '선생님을 부르는 말', call),
      el('hr'),
      el('button', { class: 'plain danger', onclick: () => { forgetRoster(); game.roster = structuredClone(SAMPLE); this.picked = 0; this.host.rosterChanged(); this.say('이 기기에서 이름과 발음을 모두 지우고 예시 친구로 바꿨어요.'); } }, '이 기기에서 명단 지우기'),
    ];
  }
}
