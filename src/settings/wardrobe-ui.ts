// 옷장 화면. 글자 없이 그림만 누른다.
import * as THREE from 'three';
import { ANIMS } from '../kids/animations';
import { Body } from '../kids/body';
import type { Kid } from '../kids/kid';
import { defaultLook, HAIR_COLORS, HAIR_IDS, OUTFITS, PAINTS, type Look, type Slot } from '../kids/wardrobe';
import type { Game } from '../play/game';
import { el, icon } from './dom';

type Tab = 'suit' | 'top' | 'bottom' | 'shoes' | 'hat' | 'hair' | 'extra' | 'paint';
const TABS: Tab[] = ['suit', 'top', 'bottom', 'shoes', 'hat', 'hair', 'extra', 'paint'];
const NAMES: Record<Tab, string> = { suit: '옷 한 벌', top: '윗옷', bottom: '아래옷', shoes: '신발', hat: '모자', hair: '머리', extra: '안경과 가방', paint: '물감' };

/** 실제 모습을 작게 찍어 그림 단추로 쓴다. */
class Photo {
  private r: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  private body = new Body(1);
  constructor() {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#e8c8a0', 2.4));
    const s = new THREE.DirectionalLight('#ffffff', 2);
    s.position.set(2, 4, 5);
    this.scene.add(s, this.body.root);
    this.body.root.rotation.y = 0.3;
  }
  shoot(look: Look, zoom: 'body' | 'head' | 'top' | 'bottom' | 'feet'): string {
    try {
      if (!this.r) { this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); this.r.setSize(150, 150); }
      this.body.wear(look);
      this.body.apply(ANIMS.stand(0, { seed: 0, beat: 0 }));
      const [y, d] = { body: [0.66, 3.5], head: [1.02, 2.1], top: [0.56, 1.5], bottom: [0.3, 1.45], feet: [0.1, 0.95] }[zoom];
      this.cam.position.set(0, y + d * 0.12, d);
      this.cam.lookAt(0, y, 0);
      this.r.render(this.scene, this.cam);
      return this.r.domElement.toDataURL('image/png');
    } catch { return ''; }
  }
  done() { this.r?.dispose(); this.r?.forceContextLoss(); this.r = null; }
}

export class WardrobeUi {
  private root = el('div', { class: 'wardrobe', hidden: true });
  private tab: Tab = 'suit';
  private slot: Slot = 'top';
  private kid: Kid | null = null;
  private draft!: Look;
  private past: Look[] = [];
  private photo: Photo | null = null;
  private cache = new Map<string, string>();
  constructor(private game: Game, private save: (k: Kid) => void) { document.body.append(this.root); }

  get isOpen() { return !this.root.hidden; }
  open(k: Kid) {
    const g = this.game;
    if (this.kid && this.kid !== k) this.release();
    this.kid = k;
    this.draft = structuredClone(k.look);
    this.past = [];
    g.dressing = true;
    g.events.drop(k);
    g.dance.leave(k);
    k.order([{ go: () => g.claim(k, 'mirror', 0), run: true }, this.stay()]);
    g.director.mirror = k;
    this.photo ??= new Photo();
    this.root.hidden = false;
    document.body.classList.add('dressing');
    this.draw();
  }
  private stay() { return { anim: 'model', secs: Infinity, face: 'joy' as const, yaw: -0.15 }; }
  private release() { const k = this.kid; if (k) k.order([{ go: () => this.game.claim(k, 'mat') }, { anim: 'sit', secs: 6, face: 'happy' }]); this.kid = null; }
  close() {
    this.release();
    this.game.director.mirror = null;
    this.game.dressing = false;
    this.root.hidden = true;
    document.body.classList.remove('dressing');
    this.photo?.done();
    this.photo = null;
  }
  private put(next: Look) {
    this.past.push(this.draft);
    this.show(next);
  }
  private show(next: Look) {
    const k = this.kid!;
    this.draft = next;
    k.order([...this.game.changeSteps(k, () => next).slice(0, 1), this.stay()]);
    this.draw();
  }
  private pic(key: string, look: Look, zoom: Parameters<Photo['shoot']>[1]) {
    let src = this.cache.get(key);
    if (src === undefined) this.cache.set(key, (src = this.photo!.shoot(look, zoom)));
    return el('img', { src, alt: '', draggable: 'false' });
  }
  private draw() {
    const d = this.draft;
    const with_ = (p: Partial<Look>, drop?: Slot): Look => { const n = { ...d, ...p, colors: { ...d.colors } }; if (drop) delete n.colors[drop]; return n; };
    const plain = { ...defaultLook(0), glasses: false, colors: {} };
    const tile = (label: string, on: boolean, img: Node, act: () => void) => el('button', { class: on ? 'tile on' : 'tile', 'aria-label': label, onclick: act }, img);
    let tiles: Node[] = [];
    if (this.tab === 'suit') tiles = OUTFITS.map((o) => tile(o.id, d.top === o.id && d.bottom === o.id, this.pic(`suit-${o.id}`, { ...plain, top: o.id, bottom: o.id, shoes: o.id, hat: o.hat ? o.id : 'none' }, 'body'), () => this.put({ ...d, top: o.id, bottom: o.id, shoes: o.id, hat: o.hat ? o.id : 'none', colors: {} })));
    if (this.tab === 'top' || this.tab === 'bottom' || this.tab === 'shoes') {
      const t = this.tab;
      tiles = OUTFITS.map((o) => tile(o.id, d[t] === o.id, this.pic(`${t}-${o.id}`, { ...plain, [t]: o.id }, t === 'shoes' ? 'feet' : t), () => this.put(with_({ [t]: o.id }, t))));
    }
    if (this.tab === 'hat') tiles = [tile('모자 벗기', d.hat === 'none', icon('close'), () => this.put(with_({ hat: 'none' }))), ...OUTFITS.filter((o) => o.hat).map((o) => tile(o.id, d.hat === o.id, this.pic(`hat-${o.id}`, { ...plain, hat: o.id }, 'head'), () => this.put(with_({ hat: o.id }, 'hat'))))];
    if (this.tab === 'hair') {
      tiles = HAIR_IDS.map((h) => tile(h, d.hair === h, this.pic(`hair-${h}-${d.hairColor}`, { ...plain, hair: h, hairColor: d.hairColor }, 'head'), () => this.put(with_({ hair: h }))));
      tiles.push(...HAIR_COLORS.map((c) => tile('머리 색', d.hairColor === c, el('i', { class: 'blob', style: `background:${c}` }), () => this.put(with_({ hairColor: c })))));
    }
    if (this.tab === 'extra') tiles = [
      tile('안경', d.glasses, this.pic('glasses', { ...plain, glasses: true }, 'head'), () => this.put(with_({ glasses: !d.glasses }))),
      tile('가방', d.bag, icon('suit'), () => this.put(with_({ bag: !d.bag }))),
    ];
    if (this.tab === 'extra') { const bag = el('img', { alt: '', src: this.bagPhoto(plain) }); (tiles[1] as HTMLElement).replaceChildren(bag); }
    if (this.tab === 'paint') tiles = PAINTS.map((p) => tile(p.id, d.colors[this.slot] === p.color, el('i', { class: 'pot', style: `--c:${p.color}` }), () => {
      if (this.slot === 'hat' && d.hat === 'none') this.slot = 'top';
      const n = with_({}); n.colors[this.slot] = p.color; this.put(n);
    }));

    const slotRow = this.tab === 'paint' && el('div', { class: 'slots' }, ...(['top', 'bottom', 'shoes', 'hat'] as Slot[]).map((s) => el('button', { class: this.slot === s ? 'on' : '', 'aria-label': NAMES[s], onclick: () => { this.slot = s; this.draw(); } }, icon(s))));
    const scroll = this.root.querySelector('.tiles')?.scrollTop ?? 0;
    this.root.replaceChildren(
      el('nav', { class: 'tabs' }, ...TABS.map((t) => el('button', { class: t === this.tab ? 'on' : '', 'aria-label': NAMES[t], onclick: () => { this.tab = t; if (t === 'top' || t === 'bottom' || t === 'shoes' || t === 'hat') this.slot = t; this.draw(); this.root.querySelector('.tiles')!.scrollTop = 0; } }, icon(t)))),
      ...(slotRow ? [slotRow] : []),
      el('div', { class: 'tiles' }, ...tiles),
      el('div', { class: 'friends' }, ...this.game.kids.map((k) => el('button', { class: k === this.kid ? 'on' : '', 'aria-label': '친구', onclick: () => { if (k !== this.kid) this.open(k); } }, this.pic(`kid-${k.id}-${JSON.stringify(k === this.kid ? d : k.look)}`, k === this.kid ? d : k.look, 'head')))),
      el('div', { class: 'acts' },
        el('button', { 'aria-label': '되돌리기', disabled: !this.past.length, onclick: () => { const p = this.past.pop(); if (p) this.show(p); } }, icon('undo')),
        el('button', { 'aria-label': '원복으로', onclick: () => this.put({ ...d, top: 'uniform', bottom: 'uniform', shoes: 'uniform', hat: 'uniform', colors: {} }) }, this.pic('suit-uniform', { ...plain, hat: 'uniform' }, 'body')),
        el('button', { class: 'go', 'aria-label': '다 입었어요', onclick: () => { this.save(this.kid!); this.close(); } }, icon('start')),
      ),
    );
    this.root.querySelector('.tiles')!.scrollTop = scroll;
  }
  private bagPhoto(plain: Look) {
    let s = this.cache.get('bag');
    if (s === undefined) { const p = this.photo as unknown as { body: Body; shoot: Photo['shoot'] }; p.body.root.rotation.y = 2.5; s = p.shoot({ ...plain, bag: true }, 'top'); p.body.root.rotation.y = 0.3; this.cache.set('bag', s); }
    return s;
  }
}
