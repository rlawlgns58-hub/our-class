import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DebugPanel } from './debug/debug-panel';
import type { Kid } from './kids/kid';
import { ACTIONS, type PlaceId } from './play/actions';
import { Game } from './play/game';
import { ANSWERS, el, icon } from './settings/dom';
import { loadOptions, saveOptions } from './settings/options';
import { loadRoster, readRoster, SAMPLE, saveRoster, type Roster } from './settings/roster';
import { genderPick, rosterFromNames, rosterPicker, SettingsUi } from './settings/settings-ui';
import { WardrobeUi } from './settings/wardrobe-ui';
import { Listener } from './voice/listener';

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
const debug = new URLSearchParams(location.search).has('debug');
const options = loadOptions();
const ear = new Listener();
void ear.checkLocal();

async function firstRoster(): Promise<Roster | null> {
  const saved = loadRoster();
  if (saved) return saved;
  // 개발 중에는 옆에 있는 명단 파일을 읽는다. 배포본에는 이 코드가 들어가지 않는다.
  if (import.meta.env.DEV) {
    try { const r = await fetch('/friends.local.json'); if (r.ok) return readRoster(await r.text()); } catch { /* 파일이 없으면 예시 이름 */ }
  }
  return null;
}

async function boot() {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch { document.body.append(el('div', { class: 'sheet' }, el('div', { class: 'card' }, el('h2', {}, '3D 화면을 열 수 없어요'), el('p', {}, '크롬 설정에서 그래픽 가속을 켜거나 다른 기기에서 열어 주세요.')))); return; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.83;

  const found = await firstRoster();
  const curtainEl = el('div', { class: 'curtain' });
  const eyelids = el('div', { class: 'eyelids' }, el('i'), el('i'));
  const flashEl = el('div', { class: 'flash' });
  document.body.append(eyelids, flashEl, curtainEl);
  let wardrobe: WardrobeUi;
  let offer: (k: Kid | null, ids: string[]) => void = () => {};
  const game = new Game(structuredClone(found ?? SAMPLE), {
    curtain(mid) {
      curtainEl.classList.add('shut');
      setTimeout(() => { try { mid(); } finally { setTimeout(() => curtainEl.classList.remove('shut'), 250); } }, 600);
    },
    openWardrobe(k) { wardrobe.open(k); },
    restyle(change) { wardrobe.restyle(change); },
    saveLook(k) { keepLook(k); },
    eyes(shut) { eyelids.classList.toggle('shut', shut); },
    offer(k, ids) { offer(k, ids); },
    flash() { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); },
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  game.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  game.scene.environmentIntensity = 0.28;
  pmrem.dispose();
  const keepLook = (k: Kid) => {
    const f = game.roster.friends[k.id];
    f.look = k.look;
    f.hair = f.hairColor = f.outfitColor = f.glasses = null;
    saveRoster(game.roster);
  };
  wardrobe = new WardrobeUi(game, keepLook);
  (window as unknown as { game: Game }).game = game;

  const applyOptions = () => {
    game.sound.musicVolume = options.music;
    game.sound.effectVolume = options.effects;
    game.sound.level();
    game.speaker.volume = options.voice;
    game.mischief = options.mischief;
    game.events.off = new Set(options.off);
    const show = options.typing || debug;
    panel.root.hidden = !show;
    document.body.classList.toggle('typing-on', show);
  };

  // ── 단추 ──
  const hud = el('div', { class: 'hud' });
  const mic = el('button', { class: 'mic', 'aria-label': '마이크' }, icon('micoff'));
  const bell = el('button', { 'aria-label': '모두 부르기' }, icon('bell'));
  const closet = el('button', { 'aria-label': '옷 입히기' }, icon('hanger'));
  const gear = el('button', { 'aria-label': '부모 설정 (3초 누르기)' }, icon('gear'));
  const pics = el('div', { class: 'pics' });
  hud.append(el('div', { class: 'corner left' }, mic), el('div', { class: 'corner right' }, closet, bell), el('div', { class: 'corner up' }, gear), pics);
  document.body.append(hud);
  const panel = new DebugPanel(game, debug);
  document.body.append(panel.root);

  let picTimer = 0;
  const hidePics = () => { pics.replaceChildren(); pics.classList.remove('open'); };
  const PLACES: [string, string, PlaceId][] = [['inside', '교실로 가자', 'in'], ['lunch', '밥 먹으러 가자', 'cafe'], ['hoop', '강당 가자', 'gym'], ['out', '밖에 나가자', 'out']];
  const busy = (list: [string, string][]): [string, string][] => (game.dance.on || game.activity ? [['close', '그만'], ...list] : list);
  /** 장소마다 많이 하는 일 */
  const HERE: Record<PlaceId | 'stairs', () => [string, string][]> = {
    in: () => busy([['sit', '매트에 모여'], ['line', '한 줄로 서'], ['play', '놀아'], ['tidy', '정리해'], ['dance', '춤춰'], ['hide', '숨바꼭질 하자'], ['snack', '간식 먹어'], ['nap', game.day.phase === 'nap' ? '일어나' : '낮잠 자']]),
    cafe: () => (game.day.phase === 'lunch' ? [['more', '더 먹을 사람'], ['tray', '식판 정리해']] : busy([['lunch', '밥 먹자'], ['line', '한 줄로 서']])),
    gym: () => busy([['sit', '모여 앉아'], ['line', '한 줄로 서'], ['gym', '체조하자'], ['ball', '공놀이 하자'], ['vault', '장애물 넘기 하자'], ['parachute', '낙하산 놀이 하자'], ['rope', '줄다리기 하자'], ['run', '잡기 놀이 하자'], ['hide', '숨바꼭질 하자']]),
    out: () => busy([['sit', '모여 앉아'], ['slide', '미끄럼틀 타'], ['play', '놀아'], ['ball', '공놀이 하자'], ['run', '잡기 놀이 하자'], ['hide', '숨바꼭질 하자']]),
    stairs: () => [],
  };
  /** 부른 아이 옆에 뜨는 그림 단추 */
  /** 겪고 있는 일에 해 줄 수 있는 말 */
  const answers = (ids: string[]) => ids.slice(0, 3).map((id): [string, string] => [ANSWERS[id] ?? 'smile', ACTIONS.find((a) => a.id === id)!.say]);
  let offered = false;
  offer = (k, ids) => {
    // 아이가 직접 연 그림은 건드리지 않는다.
    if (wardrobe.isOpen || (pics.classList.contains('open') && !offered)) return;
    if (!k) { if (offered) hidePics(); return; }
    showPics(k, answers(ids), 25000);
    offered = true;
  };
  const showPics = (kid: Kid | null, only?: [string, string][], stay = 9000) => {
    clearTimeout(picTimer);
    offered = false;
    const who = kid ? kid.name : '얘들아';
    const now = kid && !only ? game.events.of(kid) : undefined;
    const list: [string, string][] = only ?? (now ? answers(now.def.solve) : kid
      ? [['sit', '앉아'], ['play', '놀아'], ['tidy', '정리해'], ['come', '이리 와'], ['dance', '춤춰'], ['splits', '다리 찢어'], ['suit', '옷 입히기 하자']]
      : [...HERE[game.place](), ...(game.activity || game.dance.on || !game.day.calm ? [] : [['gift', '무슨 일이야']] as [string, string][]), ...PLACES.filter(([, , p]) => p !== game.place).map(([i, s]): [string, string] => [i, s])]);
    pics.replaceChildren(...list.map(([i, say]) => el('button', { 'aria-label': say, onclick: () => { hidePics(); panel.show(game.hearText(`${who} ${say}`)); } }, icon(say === '그만' ? 'close' : i))));
    pics.classList.toggle('many', !kid);
    pics.classList.toggle('few', list.length < 4);
    pics.classList.add('open');
    picTimer = window.setTimeout(hidePics, stay);
  };
  bell.onclick = () => { game.sound.effect('bell'); game.kids.forEach((k) => { k.attention = 4; }); game.director.wide(); showPics(null); };
  closet.onclick = () => { hidePics(); game.openWardrobe(); };

  // ── 걸어 다니기 ──
  const { director } = game;
  /** 화살표 키는 글자 칸을 누른 뒤에도 늘 걷고 도는 데 쓴다. */
  const forWalking = (e: KeyboardEvent) => {
    if (game.paused || wardrobe.isOpen || e.ctrlKey || e.metaKey || e.altKey) return false;
    const t = e.target;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return t.id === 'say';
    return !document.querySelector('.sheet:not([hidden])');
  };
  addEventListener('keydown', (e) => { if (forWalking(e) && director.key(e.code, true)) { e.preventDefault(); if (pics.classList.contains('many')) hidePics(); } });
  addEventListener('keyup', (e) => { director.key(e.code, false); });
  addEventListener('blur', () => { director.letGo(); rest(); });
  // 태블릿과 휴대폰: 왼쪽 아래 조이스틱. 위아래로 밀면 걷고, 옆으로 밀면 돈다. 살짝 밀면 천천히 간다.
  const knob = el('i', {}, icon('stick'));
  const pad = el('div', { class: 'pad', role: 'application', 'aria-label': '조이스틱. 밀어서 걸어요' }, knob);
  let thumb: number | null = null;
  const push = (e: PointerEvent) => {
    const r = pad.getBoundingClientRect(), far = r.width * 0.34;
    let x = (e.clientX - r.left - r.width / 2) / far, y = (e.clientY - r.top - r.height / 2) / far;
    const d = Math.hypot(x, y);
    if (d > 1) { x /= d; y /= d; }
    knob.style.transform = `translate(${x * far}px,${y * far}px)`;
    // 가운데 근처는 멈춤. 똑바로 밀 때 조금 비뚤어도 돌지 않게 옆은 더 너그럽게 본다.
    const soft = (v: number, rest: number) => (Math.abs(v) < rest ? 0 : Math.sign(v) * (Math.abs(v) - rest) / (1 - rest));
    director.pad.go = -soft(y, 0.18);
    director.pad.turn = -soft(x, 0.28);
  };
  const rest = () => { thumb = null; pad.classList.remove('on'); knob.style.transform = ''; director.pad.go = director.pad.turn = 0; };
  pad.addEventListener('pointerdown', (e) => { if (thumb !== null) return; e.preventDefault(); thumb = e.pointerId; pad.setPointerCapture(e.pointerId); pad.classList.add('on'); if (pics.classList.contains('many')) hidePics(); push(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === thumb) push(e); });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) pad.addEventListener(end, (e) => { if (e.pointerId === thumb) rest(); });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  hud.append(pad);
  const touch = matchMedia('(pointer: coarse)');
  const showPad = () => document.body.classList.toggle('touch', touch.matches);
  // 키보드 덮개를 낀 태블릿도 화면을 만지면 조이스틱이 나온다.
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);
  touch.addEventListener('change', showPad);
  showPad();
  let drag: { id: number; x: number; y: number; far: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => { (document.activeElement as HTMLElement | null)?.blur(); if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || wardrobe.isOpen) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.far += Math.hypot(dx, dy);
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.far > 8) director.drag(dx, dy);
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });

  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerup', (e) => {
    const looked = !drag || drag.id !== e.pointerId || drag.far > 8;
    if (drag?.id === e.pointerId) drag = null;
    if (wardrobe.isOpen || looked) return;
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), game.director.camera);
    // 작은 손가락도 누르기 쉽게 몸보다 넉넉한 공으로 판정한다.
    const at = new THREE.Vector3();
    let best: Kid | null = null, near = Infinity;
    for (const k of game.kids) {
      if (k.hidden) continue;
      for (const [y, r] of [[0.95, 0.4], [0.4, 0.34]]) {
        const s = new THREE.Sphere(at.set(k.x + k.area.ox, k.y + y * (/sit|build|read|doze|sleep|lie/.test(k.animName) ? 0.72 : 1), k.z), r);
        const p = ray.ray.intersectSphere(s, new THREE.Vector3());
        if (p && p.distanceTo(ray.ray.origin) < near) { near = p.distanceTo(ray.ray.origin); best = k; }
      }
    }
    if (best) { game.call(best); showPics(best); return; }
    if (game.place === 'in' && ray.intersectObject(game.room.closet, true).length) { game.openWardrobe(); return; }
    hidePics();
    game.director.wide();
  });

  // ── 마이크 ──
  const hints = () => { ear.hints = [...game.roster.friends.flatMap((f) => [f.name, ...(f.family ? [f.family + f.name] : []), ...f.heardAs]), ...ACTIONS.filter((a) => !a.refuse).map((a) => a.say)]; };
  const wire = () => {
    ear.ignore = () => game.speaker.busy;
    ear.onspeech = (on) => { mic.classList.toggle('talk', on); game.sound.duck(on); };
    ear.onheard = (list, final) => { game.sound.duck(!final); const h = game.hear(list, final); if (final) panel.show(h); };
    ear.onstate = (s) => { mic.classList.toggle('on', s === 'on' || s === 'starting'); mic.replaceChildren(icon(s === 'on' || s === 'starting' ? 'mic' : 'micoff')); };
  };
  wire();
  let earOn = false;
  const toggleEar = (on: boolean) => { earOn = on; hints(); if (on) ear.start(); else ear.stop(); };
  mic.onclick = () => { game.sound.unlock(); const on = !(ear.state === 'on' || ear.state === 'starting'); options.mic = on; saveOptions(options); toggleEar(on); };

  const settings = new SettingsUi({
    game, options, ear,
    rosterChanged: () => { game.populate(); hints(); }, optionsChanged: applyOptions,
    pauseEar: (on) => { if (on) ear.stop(); else { ear.stop(); wire(); if (earOn) ear.start(); } },
  });
  settings.gate(gear);
  applyOptions();

  // ── 크기와 화질 ──
  // 보통 화면에서도 가장자리가 매끈하게 한 배 반으로 그려서 줄인다. 아주 큰 화면에서는 그릴 점의 수를 막아 둔다.
  const best = () => Math.max(1, Math.min(2, Math.max(devicePixelRatio, 1.5), Math.sqrt(5e6 / (innerWidth * innerHeight))));
  let ease = 1;
  const resize = () => { renderer.setPixelRatio(Math.max(0.8, best() * ease)); renderer.setSize(innerWidth, innerHeight, false); game.director.resize(innerWidth, innerHeight); };
  addEventListener('resize', resize);
  resize();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', resize);

  let last = performance.now();
  let slow = 0, frames = 0, since = last;
  /** 화질을 낮추기 전의 빠르기. 낮춰도 빨라지지 않으면 되돌리고 그만둔다. */
  let before = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    game.update(dt);
    renderer.render(game.scene, director.camera);
    frames++;
    if (now - since <= 2500) return;
    const fps = (frames * 1000) / (now - since);
    frames = 0; since = now;
    if (document.hidden || game.paused) { slow = 0; return; }
    if (before) {
      if (fps < before * 1.12 && fps > 24) { ease /= 0.8; resize(); before = Infinity; }
      else if (before !== Infinity) before = 0;
    }
    slow = fps < 48 ? slow + 1 : 0;
    if (slow >= 2 && !before && ease > 0.45) { before = fps; ease *= 0.8; slow = 0; resize(); }
  };
  if (!new URLSearchParams(location.search).has('step')) renderer.setAnimationLoop(frame);
  Object.assign(window, { tick: (secs: number, draw = true) => { for (let t = 0; t < secs; t += 1 / 30) game.update(1 / 30); if (draw) renderer.render(game.scene, game.director.camera); } });
  document.addEventListener('visibilitychange', () => { director.letGo(); rest(); last = since = performance.now(); frames = 0; if (document.hidden) { void game.sound.ctx?.suspend(); ear.stop(); } else { void game.sound.ctx?.resume(); if (earOn) ear.start(); } });

  // ── 시작 ──
  game.paused = true;
  hud.hidden = true;
  /** 노는 동안 태블릿 화면이 꺼지지 않게 한다. */
  const awake = () => { if (!document.hidden && !game.paused) void navigator.wakeLock?.request('screen').catch(() => {}); };
  document.addEventListener('visibilitychange', awake);
  const go = () => {
    const splash = el('div', { class: 'splash' }, el('button', { 'aria-label': '시작', onclick: () => {
      splash.remove();
      hud.hidden = false;
      game.sound.unlock();
      game.sound.effect('bell');
      if (document.body.classList.contains('touch') && !options.typing) void document.documentElement.requestFullscreen?.().catch(() => {});
      awake();
      game.paused = false;
      game.day.arrive();
      if (options.mic && Listener.supported) toggleEar(true);
    } }, icon('start')));
    document.body.append(splash);
  };
  game.update(0);
  if (options.noticed) go();
  else void setup(go);

  async function setup(next: () => void) {
    let hasMic = false;
    try { hasMic = !!(await navigator.mediaDevices?.enumerateDevices())?.some((d) => d.kind === 'audioinput'); } catch { /* 알 수 없음 */ }
    const note = el('p', { class: 'note', role: 'status' });
    const names = el('textarea', { id: 'names', 'aria-label': '친구 이름', placeholder: '하늘, 바다, 별이, 솔이' });
    const typing = el('input', { id: 'typing', type: 'checkbox', checked: options.typing || !hasMic || !Listener.supported });
    const sheet = el('div', { class: 'sheet' });
    let draft: Roster | null = found;
    const list = el('div', { class: 'who' });
    const showList = () => list.replaceChildren(...(draft?.friends ?? []).map((f) => el('div', { class: 'row spread' }, f.name, genderPick(f.name, f.gender, (g) => { f.gender = g; }))));
    const use = (r: Roster) => { game.roster = r; saveRoster(r); game.populate(); };
    names.oninput = () => {
      const before = draft?.friends ?? [];
      draft = rosterFromNames(names.value);
      draft?.friends.forEach((f, i) => { draft!.friends[i] = before.find((b) => b.name === f.name) ?? f; });
      showList();
    };
    showList();
    const count = found ? `친구 ${found.friends.length}명이 들어 있어요.` : '넣지 않으면 예시 친구 네 명으로 시작해요.';
    sheet.append(el('div', { class: 'card setup' },
      el('h1', {}, '우리 반 유치원'),
      el('p', {}, '아이가 선생님이 되어 친구들을 부르고 시키는 놀이예요. 시작하기 전에 보호자가 한 번만 준비해 주세요.'),
      el('h3', {}, '우리 반 친구'), el('p', { class: 'dim' }, `성을 빼고 이름만 넣어요. 이름 옆에서 성별을 고르면 목소리가 달라져요. 이 브라우저에만 저장돼요. ${count}`),
      names, el('div', { class: 'row' }, rosterPicker((r) => { draft = r; names.value = ''; showList(); note.textContent = `친구 ${r.friends.length}명을 불러왔어요.`; }, (t) => { note.textContent = t; })), note, list,
      el('h3', {}, '마이크'), el('p', { class: 'dim' }, '크롬은 말소리를 브라우저 회사 서버로 보내 글자로 바꿔요. 이 놀이는 녹음을 저장하지 않아요. 마이크 단추를 켤 때만 들어요.'),
      el('h3', {}, '움직이기'), el('p', { class: 'dim' }, '선생님 눈으로 아이들을 봐요. 위아래 화살표 키로 걷고, 양옆 화살표 키로 돌아요. 태블릿과 휴대폰에서는 화면 왼쪽 아래 조이스틱을 밀어요.'),
      el('label', { class: 'check' }, typing, '글자로 말하는 칸 보이기'),
      el('button', { class: 'main', onclick: () => {
        if (draft) use(draft);
        options.noticed = true;
        options.typing = typing.checked;
        saveOptions(options);
        applyOptions();
        sheet.remove();
        next();
      } }, '준비 끝')));
    document.body.append(sheet);
  }
}
void boot();

// 홈 화면에 설치해 인터넷 없이도 열 수 있게 한다. 따로 배포했을 때만 켠다.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window && location.protocol === 'https:') {
  document.head.append(el('link', { rel: 'manifest', href: './manifest.webmanifest' }));
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
