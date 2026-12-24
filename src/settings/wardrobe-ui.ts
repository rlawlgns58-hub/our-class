// 옷장 화면. 글자 없이 그림만 누른다.
import * as THREE from 'three';
import { CLOSET, KINDS, type Acc, type Kind } from '../kids/accessories';
import { ANIMS } from '../kids/animations';
import { Body } from '../kids/body';
import { BROWS, CHEEKS, EYES, EYE_COLORS, FACES, MOUTHS, SHAPES, type Features } from '../kids/faces';
import type { Kid } from '../kids/kid';
import { HAT_IDS, hatOf } from '../kids/outfits';
import { defaultLook, HAIR_COLORS, HAIR_IDS, OUTFITS, PAINTS, SKINS, type Look, type Slot } from '../kids/wardrobe';
import type { Game } from '../play/game';
import { el, icon } from './dom';

type Tab = 'suit' | 'top' | 'bottom' | 'shoes' | 'hat' | 'hair' | 'face' | 'extra' | 'paint';
const TABS: Tab[] = ['suit', 'face', 'hair', 'hat', 'extra', 'top', 'bottom', 'shoes', 'paint'];
const NAMES: Record<string, string> = {
  suit: '옷 한 벌', top: '윗옷', bottom: '아래옷', shoes: '신발', hat: '모자', hair: '머리', face: '얼굴', extra: '장신구', paint: '물감',
  model: '얼굴 고르기', eyes: '눈', eyeColor: '눈동자 색', brows: '눈썹', mouth: '입', cheeks: '볼 그림', shape: '얼굴형', skin: '피부색', style: '머리 모양', dye: '머리 색',
  glasses: '안경', pin: '머리핀', ear: '귀걸이', neck: '목걸이', back: '가방과 날개', hand: '손',
};
/** 탭 안에서 한 번 더 나뉘는 것 */
const PARTS: Partial<Record<Tab, string[]>> = {
  face: ['model', 'eyes', 'eyeColor', 'brows', 'mouth', 'cheeks', 'shape', 'skin'], hair: ['style', 'dye'], extra: [...KINDS], paint: ['top', 'bottom', 'shoes', 'hat'],
};
type Zoom = 'body' | 'hat' | 'head' | 'face' | 'top' | 'bottom' | 'feet' | 'ear' | 'neck' | 'hand' | 'back' | 'pin' | 'balloon';
/** 볼 높이, 거리, 옆으로 옮김, 몸을 돌린 각도 */
const SHOT: Record<Zoom, [number, number, number, number]> = {
  body: [0.7, 3.9, 0, 0.3], hat: [1.06, 2.5, 0, 0.3], head: [1.02, 2.1, 0, 0.3], face: [0.86, 1.25, 0, 0], top: [0.56, 1.5, 0, 0.3], bottom: [0.3, 1.45, 0, 0.3], feet: [0.1, 0.95, 0, 0.3],
  ear: [0.83, 1.05, 0.12, -0.75], neck: [0.63, 0.85, 0, 0.1], hand: [0.42, 1.0, 0.16, 0.2], back: [0.72, 2.5, 0, 2.6], pin: [1.0, 1.35, 0.1, -0.62], balloon: [0.95, 3.6, 0, 2.6],
};
const ACC_SHOT: Record<Kind, Zoom> = { glasses: 'face', pin: 'pin', ear: 'ear', neck: 'neck', back: 'back', hand: 'hand' };

/** 실제 모습을 작게 찍어 그림 단추로 쓴다. 한꺼번에 찍으면 화면이 멈칫하니 조금씩 나눠 찍는다. */
class Photo {
  private r: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  private body = new Body(1);
  private cache = new Map<string, string>();
  private queue: { key: string; look: Look; zoom: Zoom; img: HTMLImageElement }[] = [];
  private frame = 0;
  constructor() {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#e8c8a0', 2.4));
    const s = new THREE.DirectionalLight('#ffffff', 2);
    s.position.set(2, 4, 5);
    this.scene.add(s, this.body.root);
  }
  private shoot(look: Look, zoom: Zoom): string {
    try {
      if (!this.r) { this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); this.r.setSize(192, 192); }
      this.body.wear(look);
      this.body.face('happy', false, 0);
      this.body.apply(ANIMS.stand(0, { seed: 0, beat: 0 }));
      const [y, d, x, turn] = SHOT[zoom];
      this.body.root.rotation.y = turn;
      this.cam.position.set(x, y + d * 0.12, d);
      this.cam.lookAt(x, y, 0);
      this.r.render(this.scene, this.cam);
      return this.r.domElement.toDataURL('image/webp', 0.9);
    } catch { return ''; }
  }
  /** 새로 그린 화면에서는 예전 화면의 그림을 기다리지 않는다. */
  fresh() { this.queue = []; }
  /** first는 늘 보이는 그림(친구들, 원복)이라 먼저 찍는다. */
  img(key: string, look: Look, zoom: Zoom, first = false): HTMLImageElement {
    const src = this.cache.get(key);
    const img = el('img', { alt: '', draggable: 'false', src, class: src ? '' : 'wait' });
    if (!src) { this.queue[first ? 'unshift' : 'push']({ key, look, zoom, img }); this.frame ||= requestAnimationFrame(this.work); }
    return img;
  }
  private work = () => {
    this.frame = 0;
    const until = performance.now() + 9;
    do {
      const j = this.queue.shift();
      if (!j) return;
      let src = this.cache.get(j.key);
      if (!src) { src = this.shoot(j.look, j.zoom); if (src) { this.cache.set(j.key, src); if (this.cache.size > 700) this.cache.delete(this.cache.keys().next().value!); } }
      if (src) { j.img.src = src; j.img.classList.remove('wait'); }
    } while (performance.now() < until);
    if (this.queue.length) this.frame = requestAnimationFrame(this.work);
  };
  rest() { this.queue = []; this.r?.dispose(); this.r?.forceContextLoss(); this.r = null; }
}

const any = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const maybe = <T>(p: number, list: readonly T[]): T | undefined => (Math.random() < p ? any(list) : undefined);

export class WardrobeUi {
  private root = el('div', { class: 'wardrobe', hidden: true });
  private tab: Tab = 'suit';
  private part: Partial<Record<Tab, string>> = {};
  private kid: Kid | null = null;
  private draft!: Look;
  private past: Look[] = [];
  private photo = new Photo();
  private spoke = 0;
  constructor(private game: Game, private save: (k: Kid) => void) { document.body.append(this.root); }

  get isOpen() { return !this.root.hidden; }
  open(k: Kid) {
    const g = this.game;
    if (this.kid && this.kid !== k) this.release();
    this.kid = k;
    this.draft = structuredClone(k.look);
    this.past = [];
    g.dressing = true;
    g.speaker.hush();
    g.events.drop(k);
    g.dance.leave(k);
    k.order([{ go: () => g.claim(k, 'mirror', 0), run: true }, this.stay()]);
    g.director.mirror = k;
    this.root.hidden = false;
    document.body.classList.add('dressing');
    this.draw();
  }
  private stay() { return { anim: 'model', secs: Infinity, face: 'happy' as const, yaw: this.behind ? 2.7 : -0.15 }; }
  /** 가방과 날개를 고를 때는 등을 보여 준다. */
  private get behind() { return this.tab === 'extra' && this.part.extra === 'back'; }
  private release() { const k = this.kid; if (k) k.order([{ go: () => this.game.claim(k, 'mat') }, { anim: 'sit', secs: 6, face: 'happy' }]); this.kid = null; }
  close() {
    this.release();
    this.game.director.mirror = null;
    this.game.director.close = false;
    this.game.dressing = false;
    this.root.hidden = true;
    document.body.classList.remove('dressing');
    this.photo.rest();
  }
  /** 말로 바꾸기 */
  restyle(change: (l: Look) => Look) { if (this.isOpen) this.put(change(this.draft), true); }
  /** 옷은 한 바퀴 돌며, 얼굴과 머리와 장신구는 바라보는 채로 바로 바뀐다. */
  private put(next: Look, spin = false) { this.past.push(this.draft); if (this.past.length > 60) this.past.shift(); this.show(next, spin); }
  private show(next: Look, spin: boolean) {
    const k = this.kid!, g = this.game;
    this.draft = next;
    if (spin) k.order([...g.changeSteps(k, () => next).slice(0, 1), this.stay()]);
    else {
      // 돌고 있던 중이면 멈춘다. 멈추면서 먼저 고른 옷으로 바뀌니 그다음에 입힌다.
      if (k.now?.anim === 'cheer') k.order([this.stay()]);
      k.wear(next); g.sparkle(k); g.sound.effect('pop'); this.save(k);
    }
    if (performance.now() - this.spoke > 9000 && Math.random() < 0.4) { this.spoke = performance.now(); g.later(spin ? 1 : 0.3, () => { if (this.isOpen && this.kid === k) g.say(k, any(['마음에 들어', '어울려?'] as const)); }); }
    this.draw();
  }
  private surprise(): Look {
    const d = this.draft, suit = any(OUTFITS), mix = Math.random() < 0.4, on: Acc = { glasses: maybe(0.35, CLOSET.glasses), pin: maybe(0.5, CLOSET.pin), ear: maybe(0.3, CLOSET.ear), neck: maybe(0.4, CLOSET.neck), back: maybe(0.45, CLOSET.back), hand: maybe(0.4, CLOSET.hand) };
    return {
      ...d, top: suit.id, bottom: mix ? any(OUTFITS).id : suit.id, shoes: mix ? any(OUTFITS).id : suit.id, hat: Math.random() < 0.7 ? (mix || !suit.hat ? any(HAT_IDS) : suit.id) : 'none',
      hair: any(HAIR_IDS), hairColor: any(HAIR_COLORS), face: { ...any(FACES) }, colors: {}, acc: on, glasses: !!on.glasses, bag: !!on.back,
    };
  }

  private draw() {
    const { photo } = this, d = this.draft, tab = this.tab;
    const parts = PARTS[tab], part = parts ? this.part[tab] ?? parts[0] : '';
    photo.fresh();
    const with_ = (p: Partial<Look>, drop?: Slot): Look => { const n = { ...d, ...p, colors: { ...d.colors } }; if (drop) delete n.colors[drop]; return n; };
    const plain: Look = { ...defaultLook(0), glasses: false, colors: {} };
    const tile = (label: string, on: boolean, img: Node, act: () => void) => el('button', { class: on ? 'tile on' : 'tile', 'aria-label': label, onclick: act }, img);
    const blob = (c: string) => el('i', { class: 'blob', style: `background:${c}` });
    // 얼굴은 지금 친구의 피부색과 머리로 보여 줘야 고르기 쉽다.
    const me: Look = { ...plain, skin: d.skin, hair: d.hair, hairColor: d.hairColor, face: d.face };
    const mine = `${d.skin}${d.hair}${d.hairColor}`;
    const faceTile = (label: string, f: Features, on: boolean) => { const sig = Object.values(f).join(); return tile(label, on, photo.img(`face-${mine}-${sig}`, { ...me, face: f }, 'face'), () => this.put(with_({ face: f }))); };
    const each = (key: keyof Features, ids: string[]) => ids.map((id) => faceTile(`${NAMES[key]} ${id}`, { ...d.face, [key]: id }, d.face[key] === id));

    let tiles: Node[] = [];
    if (tab === 'suit') tiles = OUTFITS.map((o) => tile(o.id, d.top === o.id && d.bottom === o.id, photo.img(`suit-${o.id}`, { ...plain, top: o.id, bottom: o.id, shoes: o.id, hat: o.hat ? o.id : 'none' }, 'body'), () => this.put({ ...d, top: o.id, bottom: o.id, shoes: o.id, hat: o.hat ? o.id : 'none', colors: {} }, true)));
    if (tab === 'top' || tab === 'bottom' || tab === 'shoes') tiles = OUTFITS.map((o) => tile(o.id, d[tab] === o.id, photo.img(`${tab}-${o.id}`, { ...plain, [tab]: o.id }, tab === 'shoes' ? 'feet' : tab), () => this.put(with_({ [tab]: o.id }, tab), true)));
    if (tab === 'hat') tiles = [tile('모자 벗기', d.hat === 'none', icon('close'), () => this.put(with_({ hat: 'none' }))), ...HAT_IDS.map((h) => tile(h, d.hat === h, photo.img(`hat-${h}`, { ...plain, hat: h }, 'hat'), () => this.put(with_({ hat: h }, 'hat'))))];
    if (tab === 'hair') tiles = part === 'style'
      ? HAIR_IDS.map((h) => tile(h, d.hair === h, photo.img(`hair-${h}-${d.hairColor}`, { ...plain, hair: h, hairColor: d.hairColor }, 'head'), () => this.put(with_({ hair: h }))))
      : HAIR_COLORS.map((c) => tile('머리 색', d.hairColor === c, blob(c), () => this.put(with_({ hairColor: c }))));
    if (tab === 'face') {
      if (part === 'model') { const now = Object.values(d.face).join(); tiles = FACES.map((f, i) => faceTile(`얼굴 ${i + 1}`, { ...f }, Object.values(f).join() === now)); }
      else if (part === 'eyeColor') tiles = EYE_COLORS.map((c) => tile('눈동자 색', d.face.eyeColor === c, blob(c), () => this.put(with_({ face: { ...d.face, eyeColor: c } }))));
      else if (part === 'skin') tiles = SKINS.map((c) => tile('피부색', d.skin === c, blob(c), () => this.put(with_({ skin: c }))));
      else tiles = each(part as keyof Features, { eyes: Object.keys(EYES), brows: BROWS, mouth: MOUTHS, cheeks: CHEEKS, shape: Object.keys(SHAPES) }[part]!);
    }
    if (tab === 'extra') {
      const kind = part as Kind;
      const now = kind === 'glasses' ? (d.glasses ? d.acc.glasses ?? 'round' : '') : kind === 'back' ? (d.bag ? d.acc.back ?? 'bag' : '') : d.acc[kind] ?? '';
      const wear = (id: string | undefined): Look => ({ ...with_({ acc: { ...d.acc, [kind]: id } }), ...(kind === 'glasses' ? { glasses: !!id } : kind === 'back' ? { bag: !!id } : {}) });
      tiles = [tile(`${NAMES[kind]} 빼기`, !now, icon('close'), () => this.put(wear(undefined))), ...CLOSET[kind].map((id) => tile(id, now === id, photo.img(`acc-${kind}-${id}`, { ...plain, hair: kind === 'ear' ? 'topknot' : 'short', top: kind === 'neck' ? 'pajama' : plain.top, acc: { [kind]: id }, glasses: kind === 'glasses', bag: kind === 'back' }, /balloon/.test(id) ? 'balloon' : ACC_SHOT[kind]), () => this.put(wear(now === id ? undefined : id))))];
    }
    if (tab === 'paint') tiles = PAINTS.map((p) => tile(p.id, d.colors[part as Slot] === p.color, el('i', { class: 'pot', style: `--c:${p.color}` }), () => {
      const slot: Slot = part === 'hat' && !hatOf(d.hat) ? 'top' : (part as Slot);
      const n = with_({}); n.colors[slot] = p.color; this.put(n);
    }));

    this.game.director.close = tab === 'face' || tab === 'hair' || tab === 'hat' || (tab === 'extra' && ['glasses', 'pin', 'ear', 'neck'].includes(part));
    const pose = this.kid?.now;
    if (pose?.anim === 'model') pose.yaw = this.stay().yaw;
    const place = `${tab}/${part}`;
    const before = this.root.querySelector<HTMLElement>('.tiles');
    const scroll = before?.dataset.place === place ? before.scrollTop : 0;
    this.root.replaceChildren(
      el('nav', { class: 'tabs' }, ...TABS.map((t) => el('button', { class: t === tab ? 'on' : '', 'aria-label': NAMES[t], onclick: () => { this.tab = t; this.draw(); } }, icon(t)))),
      ...(parts ? [el('div', { class: 'slots' }, ...parts.map((s) => el('button', { class: part === s ? 'on' : '', 'aria-label': NAMES[s], onclick: () => { this.part[tab] = s; this.draw(); } }, icon(s))))] : []),
      el('div', { class: 'tiles', 'data-place': place }, ...tiles),
      el('div', { class: 'friends' }, ...this.game.kids.map((k) => { const l = k === this.kid ? d : k.look; return el('button', { class: k === this.kid ? 'on' : '', 'aria-label': '친구', onclick: () => { if (k !== this.kid) this.open(k); } }, photo.img(`kid-${JSON.stringify(l)}`, l, 'head', true)); })),
      el('div', { class: 'acts' },
        el('button', { 'aria-label': '되돌리기', disabled: !this.past.length, onclick: () => { const p = this.past.pop(); if (p) this.show(p, false); } }, icon('undo')),
        el('button', { 'aria-label': '원복으로', onclick: () => this.put({ ...d, top: 'uniform', bottom: 'uniform', shoes: 'uniform', hat: 'uniform', colors: {} }, true) }, photo.img('suit-uniform', { ...plain, hat: 'uniform' }, 'body', true)),
        el('button', { class: 'dice', 'aria-label': '깜짝 변신', onclick: () => this.put(this.surprise(), true) }, icon('dice')),
        el('button', { class: 'go', 'aria-label': '다 입었어요', onclick: () => { this.save(this.kid!); this.close(); } }, icon('start')),
      ),
    );
    const now = this.root.querySelector<HTMLElement>('.tiles')!;
    now.scrollTop = scroll;
  }
}
