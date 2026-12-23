import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DebugPanel } from './debug/debug-panel';
import type { Kid } from './kids/kid';
import { ACTIONS } from './play/actions';
import { Game } from './play/game';
import { el, icon } from './settings/dom';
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
  renderer.toneMappingExposure = 0.92;

  const found = await firstRoster();
  const curtainEl = el('div', { class: 'curtain' });
  document.body.append(curtainEl);
  let wardrobe: WardrobeUi;
  const game = new Game(structuredClone(found ?? SAMPLE), {
    curtain(mid) {
      curtainEl.classList.add('shut');
      setTimeout(() => { mid(); setTimeout(() => curtainEl.classList.remove('shut'), 250); }, 600);
    },
    openWardrobe(k) { wardrobe.open(k); },
    saveLook(k) { keepLook(k); },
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
  /** 부른 아이 옆에 뜨는 그림 단추 */
  const showPics = (kid: Kid | null) => {
    clearTimeout(picTimer);
    const who = kid ? kid.name : '얘들아';
    const list: [string, string][] = kid
      ? [['sit', '앉아'], ['play', '놀아'], ['tidy', '정리해'], ['come', '이리 와'], ['dance', '춤춰'], ['splits', '다리 찢어'], ['suit', '옷 입히기 하자']]
      : [['sit', '매트에 모여'], ['play', '놀아'], ['tidy', '정리해'], ['dance', game.dance.on ? '그만' : '춤춰'], [game.place === 'in' ? 'out' : 'inside', game.place === 'in' ? '밖에 나가자' : '교실로 들어가자'], ['snack', '간식 먹어'], ['nap', game.day.phase === 'nap' ? '일어나' : '낮잠 자']];
    pics.replaceChildren(...list.map(([i, say]) => el('button', { 'aria-label': say, onclick: () => { hidePics(); panel.show(game.hearText(`${who} ${say}`)); } }, icon(i === 'dance' && say === '그만' ? 'close' : i))));
    pics.classList.add('open');
    picTimer = window.setTimeout(hidePics, 9000);
  };
  bell.onclick = () => { game.sound.effect('bell'); game.kids.forEach((k) => { k.attention = 4; }); game.director.wide(); showPics(null); };
  closet.onclick = () => { hidePics(); game.openWardrobe(); };

  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerup', (e) => {
    if (wardrobe.isOpen) return;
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
  const hints = () => { ear.hints = [...game.roster.friends.flatMap((f) => [f.name, ...f.heardAs]), ...ACTIONS.filter((a) => !a.refuse).map((a) => a.say)]; };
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
  let quality = Math.min(devicePixelRatio, 2);
  const resize = () => { renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false); game.director.resize(innerWidth, innerHeight); };
  addEventListener('resize', resize);
  resize();

  let last = performance.now();
  let slow = 0, frames = 0, since = last;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    renderer.render(game.scene, game.director.camera);
    frames++;
    if (now - since > 2000) {
      const fps = (frames * 1000) / (now - since);
      // 30장 아래로 떨어지면 화질을 조금씩 낮춰 부드러움을 지킨다.
      if (fps < 33 && document.visibilityState === 'visible') { if (++slow >= 2 && quality > 0.75) { quality = Math.max(0.75, quality * 0.8); slow = 0; resize(); } else if (slow >= 3 && game.scene.environmentIntensity) { renderer.shadowMap.autoUpdate = true; } } else slow = 0;
      frames = 0; since = now;
    }
  };
  if (!new URLSearchParams(location.search).has('step')) renderer.setAnimationLoop(frame);
  Object.assign(window, { tick: (secs: number, draw = true) => { for (let t = 0; t < secs; t += 1 / 30) game.update(1 / 30); if (draw) renderer.render(game.scene, game.director.camera); } });
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { void game.sound.ctx?.suspend(); ear.stop(); } else { void game.sound.ctx?.resume(); if (earOn) ear.start(); } });

  // ── 시작 ──
  game.paused = true;
  hud.hidden = true;
  const go = () => {
    const splash = el('div', { class: 'splash' }, el('button', { 'aria-label': '시작', onclick: () => {
      splash.remove();
      hud.hidden = false;
      game.sound.unlock();
      game.sound.effect('bell');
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
