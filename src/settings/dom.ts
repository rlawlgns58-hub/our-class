type Child = Node | string | null | undefined | false;
/** 글은 늘 textContent로 들어간다. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') n.className = String(v);
    else if (k === 'value') (n as unknown as HTMLInputElement).value = String(v);
    else if (k === 'checked') (n as unknown as HTMLInputElement).checked = !!v;
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c) n.append(c);
  return n;
}
const P: Record<string, string> = {
  mic: '<rect x="17" y="6" width="14" height="24" rx="7" fill="currentColor" stroke="none"/><path d="M11 23a13 13 0 0 0 26 0M24 36v7M17 43h14"/>',
  micoff: '<rect x="17" y="6" width="14" height="24" rx="7" fill="currentColor" stroke="none"/><path d="M11 23a13 13 0 0 0 26 0M24 36v7M17 43h14M8 7l32 34"/>',
  bell: '<path d="M10 35h28l-4-6V20a10 10 0 0 0-20 0v9z" fill="currentColor"/><path d="M24 10V6M20 40a4 4 0 0 0 8 0"/>',
  gear: '<path d="M7 14h34M7 34h34"/><circle cx="17" cy="14" r="6" fill="currentColor"/><circle cx="31" cy="34" r="6" fill="currentColor"/>',
  hanger: '<path d="M24 17c0-3 4-3 4-7a4 4 0 0 0-8 0M24 17L6 32c-2 2-1 5 2 5h32c3 0 4-3 2-5z" fill="none"/>',
  close: '<path d="M12 12l24 24M36 12L12 36"/>',
  undo: '<path d="M14 20h16a9 9 0 0 1 0 18H16M20 12l-8 8 8 8"/>',
  sit: '<circle cx="22" cy="11" r="6" fill="currentColor"/><path d="M22 19v11h12v11M12 20v21M12 32h10"/>',
  play: '<rect x="6" y="25" width="16" height="16" rx="3" fill="currentColor"/><rect x="26" y="25" width="16" height="16" rx="3"/><path d="M24 6l9 15H15z" fill="currentColor"/>',
  tidy: '<path d="M7 20h34l-4 21H11z" fill="currentColor"/><path d="M15 20l5-12M33 20L28 8"/>',
  come: '<path d="M24 6v25M13 21l11 11 11-11M9 42h30"/>',
  dance: '<path d="M18 36V11l20-4v24"/><circle cx="12" cy="36" r="6" fill="currentColor"/><circle cx="32" cy="31" r="6" fill="currentColor"/>',
  splits: '<circle cx="24" cy="10" r="6" fill="currentColor"/><path d="M24 17v15M4 38l20-6 20 6M10 16l14 7 14-7"/>',
  out: '<circle cx="35" cy="12" r="6" fill="currentColor"/><path d="M9 41V13h9v7c3 11 9 17 23 20M9 22h9M9 31h9"/>',
  inside: '<path d="M6 24L24 8l18 16M12 21v20h24V21M20 41V29h8v12" />',
  snack: '<path d="M8 24a16 11 0 0 1 32 0z" fill="currentColor"/><path d="M6 24h36M10 30l3 10h22l3-10"/>',
  nap: '<path d="M36 30A16 16 0 0 1 18 9a16 16 0 1 0 18 21z" fill="currentColor"/><path d="M31 9h8l-8 9h8"/>',
  lunch: '<rect x="5" y="12" width="38" height="26" rx="5"/><circle cx="16" cy="29" r="5" fill="currentColor"/><circle cx="32" cy="29" r="5" fill="currentColor"/><path d="M12 19h8M28 19h8"/>',
  more: '<path d="M8 26a16 12 0 0 0 32 0z" fill="currentColor"/><path d="M24 6v13M17 12.5h14"/>',
  tray: '<rect x="5" y="30" width="38" height="8" rx="3" fill="currentColor"/><path d="M24 5v18M16 15l8 8 8-8"/>',
  hoop: '<rect x="8" y="6" width="32" height="20" rx="3"/><path d="M15 26h18l-3 14H18z"/><rect x="19" y="13" width="10" height="7" fill="currentColor"/>',
  line: '<circle cx="9" cy="13" r="5" fill="currentColor"/><circle cx="24" cy="13" r="5" fill="currentColor"/><circle cx="39" cy="13" r="5" fill="currentColor"/><path d="M9 21v16M24 21v16M39 21v16"/>',
  gym: '<circle cx="24" cy="10" r="6" fill="currentColor"/><path d="M24 17v13M24 20L9 9M24 20L39 9M24 30l-9 12M24 30l9 12"/>',
  ball: '<circle cx="24" cy="24" r="17"/><path d="M8 19c10 6 22 6 32 0M24 7c-7 10-7 24 0 34"/>',
  vault: '<path d="M12 40V27h24v13M9 27h30"/><path d="M8 20C13 6 33 6 40 18M40 18l1-9M40 18l-9-2"/>',
  parachute: '<path d="M4 26a20 18 0 0 1 40 0c-4-4-9-4-13 0-4-4-10-4-14 0-4-4-9-4-13 0z" fill="currentColor"/><path d="M6 27l18 15 18-15"/>',
  rope: '<path d="M4 24h40"/><path d="M14 17v14M34 17v14M24 24v12"/><circle cx="24" cy="24" r="3" fill="currentColor"/>',
  run: '<circle cx="30" cy="9" r="5.5" fill="currentColor"/><path d="M27 17l-9 10 9 5-3 11M18 27l-9 3M27 18l5 7 8-2M22 18l-9 1"/>',
  hide: '<path d="M4 24c10-15 30-15 40 0-10 15-30 15-40 0z"/><path d="M8 41L40 7"/><circle cx="24" cy="24" r="6" fill="currentColor"/>',
  slide: '<path d="M10 42V8M20 42V12M10 16h10M10 26h10M20 12c10 2 8 26 22 28"/><circle cx="34" cy="20" r="5" fill="currentColor"/>',
  arrow: '<path d="M24 8L42 34H6z" fill="currentColor"/>',
  start: '<path d="M16 9l24 15-24 15z" fill="currentColor"/>',
  suit: '<path d="M16 8L5 15l5 9 5-3v20h18V21l5 3 5-9-11-7c-2 5-14 5-16 0z" fill="currentColor"/>',
  top: '<path d="M16 9L5 16l5 9 5-3v13h18V22l5 3 5-9-11-7c-2 5-14 5-16 0z"/>',
  bottom: '<path d="M12 8h24l3 32H27l-3-18-3 18H9z"/>',
  shoes: '<path d="M7 16v18h34c0-7-7-9-13-11l-6-9c-4 4-10 5-15 2zM7 34v5h34v-5"/>',
  hat: '<path d="M10 31a14 14 0 0 1 28 0zM4 31h40v5H4z"/>',
  hair: '<path d="M10 26a14 14 0 0 1 28 0c0 3-1 6-2 8 1-8-3-11-6-13-5 5-12 6-17 6 0 3 0 5 1 8-3-2-4-6-4-9z" fill="currentColor"/><path d="M14 33a10 9 0 0 0 20 0"/>',
  extra: '<circle cx="14" cy="25" r="8"/><circle cx="34" cy="25" r="8"/><path d="M22 24c1-2 3-2 4 0M4 20l2 2M44 20l-2 2"/>',
  paint: '<path d="M9 20h26v19a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3zM9 20a13 13 0 0 1 26 0"/><path d="M35 23c5 0 7 4 7 9" /><path d="M9 26h26" />',
};
// 꾸미기 화면
Object.assign(P, {
  face: '<circle cx="24" cy="24" r="18"/><circle cx="17" cy="21" r="2.6" fill="currentColor" stroke="none"/><circle cx="31" cy="21" r="2.6" fill="currentColor" stroke="none"/><path d="M16 29c4 6 12 6 16 0"/>',
  model: '<circle cx="24" cy="24" r="18"/><circle cx="17" cy="21" r="2.6" fill="currentColor" stroke="none"/><circle cx="31" cy="21" r="2.6" fill="currentColor" stroke="none"/><path d="M16 29c4 6 12 6 16 0"/>',
  eyes: '<path d="M4 24c10-15 30-15 40 0-10 15-30 15-40 0z"/><circle cx="24" cy="24" r="7" fill="currentColor"/>',
  eyeColor: '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="8" fill="currentColor"/>',
  brows: '<path d="M5 17c4-6 10-7 15-4M43 17c-4-6-10-7-15-4" stroke-width="6"/><circle cx="14" cy="30" r="3.500" fill="currentColor"/><circle cx="34" cy="30" r="3.500" fill="currentColor"/>',
  mouth: '<path d="M7 18c10 4 24 4 34 0-2 14-9 20-17 20S9 32 7 18z" fill="currentColor"/>',
  cheeks: '<circle cx="24" cy="24" r="18"/><path d="M14 27l1.600 3.400 3.700.4-2.800 2.500.8 3.700-3.300-1.900-3.300 1.900.8-3.700-2.800-2.500 3.700-.4z" fill="currentColor" stroke="none"/><circle cx="34" cy="29" r="4" fill="currentColor" stroke="none"/>',
  shape: '<ellipse cx="24" cy="24" rx="13" ry="18"/><ellipse cx="24" cy="24" rx="20" ry="14" stroke-dasharray="4 6"/>',
  skin: '<path d="M14 26V13c0-3 5-3 5 0v9V9c0-3 5-3 5 0v13V11c0-3 5-3 5 0v13V16c0-3 5-3 5 0v15c0 7-4 11-10 11-7 0-9-4-14-13-2-4 2-6 4-3z" fill="currentColor"/>',
  style: '<path d="M10 26a14 14 0 0 1 28 0c0 3-1 6-2 8 1-8-3-11-6-13-5 5-12 6-17 6 0 3 0 5 1 8-3-2-4-6-4-9z" fill="currentColor"/>',
  dye: '<path d="M24 6c8 10 12 15 12 22a12 12 0 0 1-24 0c0-7 4-12 12-22z" fill="currentColor"/>',
  glasses: '<circle cx="14" cy="25" r="8"/><circle cx="34" cy="25" r="8"/><path d="M22 24c1-2 3-2 4 0M4 20l2 2M44 20l-2 2"/>',
  pin: '<path d="M24 24C12 12 4 14 5 24s8 12 19 0zM24 24c12-12 20-10 19 0s-8 12-19 0z" fill="currentColor"/>',
  ear: '<path d="M16 22c-2-10 5-16 12-15 8 1 11 9 7 16-3 5-5 6-6 11-1 6-9 6-10 0"/><circle cx="17" cy="38" r="4.500" fill="currentColor"/>',
  neck: '<path d="M8 8c0 20 8 26 16 26S40 28 40 8"/><circle cx="24" cy="38" r="5.500" fill="currentColor"/>',
  back: '<path d="M23 25C20 11 11 6 3 9c0 8 4 10 7 11-2 5 1 8 5 8-1 5 4 9 8 5zM25 25C28 11 37 6 45 9c0 8-4 10-7 11 2 5-1 8-5 8 1 5-4 9-8 5z" fill="currentColor"/>',
  hand: '<path d="M8 42L28 22"/><path d="M33 5l3 8 8 2-6 6 1 8-7-4-7 4 1-8-6-6 8-2z" fill="currentColor"/>',
  extra: '<path d="M24 24C12 12 4 14 5 24s8 12 19 0zM24 24c12-12 20-10 19 0s-8 12-19 0z" fill="currentColor"/>',
  dice: '<rect x="7" y="7" width="34" height="34" rx="9"/><circle cx="16" cy="16" r="3" fill="currentColor"/><circle cx="32" cy="16" r="3" fill="currentColor"/><circle cx="24" cy="24" r="3" fill="currentColor"/><circle cx="16" cy="32" r="3" fill="currentColor"/><circle cx="32" cy="32" r="3" fill="currentColor"/>',
});
// 대답할 때 쓰는 그림
Object.assign(P, {
  stick: '<path d="M24 5v38M5 24h38M17 12l7-7 7 7M17 36l7 7 7-7M12 17l-7 7 7 7M36 17l7 7-7 7"/>',
  love: '<path d="M24 41C10 31 5 23 7 15c2-7 12-9 17 0 5-9 15-7 17 0 2 8-3 16-17 26z" fill="currentColor"/>',
  smile: '<circle cx="24" cy="24" r="18"/><circle cx="17" cy="20" r="2.4" fill="currentColor" stroke="none"/><circle cx="31" cy="20" r="2.4" fill="currentColor" stroke="none"/><path d="M15 28c4 7 14 7 18 0"/>',
  hug: '<circle cx="17" cy="12" r="6"/><circle cx="32" cy="15" r="5" fill="currentColor"/><path d="M7 41V30c0-7 5-10 10-10 4 0 6 2 8 5h11M41 41V30c0-4-3-7-8-7M14 32h20"/>',
  thumb: '<path d="M8 22h8v19H8z" fill="currentColor"/><path d="M16 23l8-16c5 0 6 4 5 8l-1 5h9c3 0 5 3 4 6l-3 12c-1 2-2 3-4 3H16"/>',
  star: '<path d="M24 5l6 12 13 2-9.500 9 2.500 13-12-6.500L12 41l2.500-13L5 19l13-2z" fill="currentColor"/>',
  clap: '<path d="M14 42l-6-9c-2-4 0-6 3-4l4 3V14c0-4 5-4 5 0v11M34 42l6-9c2-4 0-6-3-4l-4 3V14c0-4-5-4-5 0v11M24 4v5M14 6l2 4M34 6l-2 4"/>',
  hand: '<path d="M13 27V14c0-3 5-3 5 0v9V9c0-3 5-3 5 0v14V10c0-3 5-3 5 0v13V15c0-3 5-3 5 0v16c0 7-4 11-10 11-7 0-9-4-14-13-2-4 2-6 4-4z"/>',
  yes: '<circle cx="24" cy="24" r="17"/><path d="M15 25l7 7 12-15"/>',
  clock: '<circle cx="24" cy="24" r="18"/><path d="M24 13v12l8 5"/>',
  find: '<circle cx="20" cy="20" r="13"/><path d="M30 30l12 12"/>',
  look: '<path d="M4 24c10-15 30-15 40 0-10 15-30 15-40 0z"/><circle cx="24" cy="24" r="6" fill="currentColor"/>',
  water: '<path d="M11 8h26l-4 34H15z"/><path d="M13 21c7-4 14 4 22 0l-2 21H15z" fill="currentColor"/>',
  wash: '<path d="M24 6c8 10 12 15 12 22a12 12 0 0 1-24 0c0-7 4-12 12-22z" fill="currentColor"/>',
  band: '<rect x="3" y="16" width="42" height="16" rx="8" transform="rotate(-35 24 24)"/><path d="M19 24h10M24 19v10"/>',
  share: '<path d="M7 17h30l-8-8M41 31H11l8 8"/>',
  together: '<circle cx="14" cy="13" r="6" fill="currentColor"/><circle cx="34" cy="13" r="6" fill="currentColor"/><path d="M14 21v19M34 21v19M14 26l10 5 10-5"/>',
  sorry: '<circle cx="35" cy="19" r="6" fill="currentColor"/><path d="M29 23c-9-1-14 4-14 18M15 28l10 8"/>',
  flower: '<circle cx="24" cy="17" r="4" fill="currentColor"/><circle cx="24" cy="9" r="5"/><circle cx="32" cy="17" r="5"/><circle cx="24" cy="25" r="5"/><circle cx="16" cy="17" r="5"/><path d="M24 30v13M24 40c-6 0-9-3-10-7M24 40c6 0 9-3 10-7"/>',
  photo: '<rect x="5" y="14" width="38" height="26" rx="5"/><path d="M16 14l3-6h10l3 6"/><circle cx="24" cy="27" r="7" fill="currentColor"/>',
  book: '<path d="M24 12c-5-4-12-4-18-2v28c6-2 13-2 18 2 5-4 12-4 18-2V10c-6-2-13-2-18 2zM24 12v28"/>',
  quiet: '<circle cx="24" cy="24" r="18"/><circle cx="17" cy="19" r="2.4" fill="currentColor" stroke="none"/><circle cx="31" cy="19" r="2.4" fill="currentColor" stroke="none"/><path d="M24 25v14M19 30h10"/>',
  careful: '<path d="M24 6l20 35H4z"/><path d="M24 18v11M24 35v.500"/>',
  letgo: '<path d="M4 20c6-10 14-8 20 0 6-8 14-10 20 0-8-3-14-1-20 6-6-7-12-9-20-6z" fill="currentColor"/><path d="M14 40l10-6 10 6"/>',
  trash: '<path d="M10 15h28l-3 27H13zM6 15h36M19 15V8h10v7M20 23v11M28 23v11"/>',
  open: '<path d="M10 24h28v18H10zM10 24L5 13M38 24l5-11M24 19V5M18 10l6-6 6 6"/>',
  zip: '<path d="M18 5v38M30 5v38M18 10h6M30 15h-6M18 20h6M30 25h-6"/><rect x="19" y="29" width="10" height="13" rx="3" fill="currentColor"/>',
  tie: '<path d="M24 24C12 10 4 14 6 22s11 8 18 2zM24 24c12-14 20-10 18-2s-11 8-18 2zM24 24l-9 18M24 24l9 18"/>',
  greet: '<path d="M13 27V14c0-3 5-3 5 0v9V9c0-3 5-3 5 0v14V10c0-3 5-3 5 0v13V15c0-3 5-3 5 0v16c0 7-4 11-10 11-7 0-9-4-14-13-2-4 2-6 4-4zM38 6c3 2 5 5 5 9M5 6C3 8 2 11 2 14"/>',
  sprout: '<path d="M24 42V22M24 24C24 12 14 9 6 10c0 9 7 15 18 14zM24 20c0-9 8-13 18-12 0 9-7 14-18 12z" fill="currentColor"/><path d="M12 42h24"/>',
  party: '<path d="M6 42l10-26 16 16z" fill="currentColor"/><path d="M26 14c0-5 4-6 4-10M34 22c5 0 6-4 10-4M31 17l8-8"/>',
  strong: '<path d="M8 40V26c0-4 3-6 6-6h20c4 0 6 3 6 6v6c0 6-4 9-9 9H8zM16 20v9M24 20v9M32 20v9" fill="none"/><path d="M12 9l-3-5M24 9V3M36 9l3-5"/>',
  gift: '<rect x="7" y="20" width="34" height="22" rx="3"/><path d="M4 13h40v8H4zM24 13v29M24 13c-10 0-12-9-5-9 4 0 5 5 5 9zM24 13c10 0 12-9 5-9-4 0-5 5-5 9z"/>',
  sing: '<rect x="17" y="5" width="14" height="19" rx="7" fill="currentColor"/><path d="M12 20c0 16 24 16 24 0M24 32v11M17 43h14"/>',
  bunny: '<path d="M17 20C10 4 18 2 21 17M31 20C38 4 30 2 27 17"/><circle cx="24" cy="30" r="13"/><circle cx="19" cy="28" r="2" fill="currentColor" stroke="none"/><circle cx="29" cy="28" r="2" fill="currentColor" stroke="none"/><path d="M22 34l2 2 2-2"/>',
  toilet: '<circle cx="14" cy="9" r="5" fill="currentColor"/><circle cx="34" cy="9" r="5" fill="currentColor"/><path d="M14 17v25M8 19v11M20 19v11M34 17l-8 16h16zM31 33v9M37 33v9"/>',
  wind: '<path d="M4 18h26c8 0 8-11 1-11-4 0-5 3-5 5M4 27h34c7 0 7 11 0 11-4 0-5-2-5-5M4 36h18"/>',
});
/** 명령마다 어울리는 그림 */
export const ANSWERS: Record<string, string> = {
  okay: 'smile', 'no-cry': 'smile', hug: 'hug', love: 'love', good: 'thumb', best: 'star', pretty: 'flower', thanks: 'gift', congrats: 'party', clap: 'clap', yes: 'yes', fighting: 'strong',
  help: 'hand', 'come-here': 'come', 'come-front': 'come', wait: 'clock', yield: 'share', share: 'share', 'play-together': 'together', 'hold-hands': 'together', sorry: 'sorry', find: 'find', look: 'look', 'go-see': 'look',
  water: 'water', 'wash-hands': 'wash', wipe: 'wash', tissue: 'wash', band: 'band', zip: 'zip', tie: 'tie', open: 'open', trash: 'trash', tidy: 'tidy', careful: 'careful', 'let-go': 'letgo', quiet: 'quiet', stop: 'close', walk: 'careful', greet: 'greet', tell: 'smile',
  sit: 'sit', play: 'play', dance: 'dance', 'music-on': 'dance', sing: 'sing', photo: 'photo', story: 'book', book: 'book', blocks: 'play', house: 'inside', 'change-clothes': 'suit', snack: 'snack', lunch: 'lunch', toilet: 'toilet', flower: 'sprout', plant: 'sprout', slide: 'slide', swing: 'slide', 'go-out': 'out', 'go-in': 'inside', stand: 'gym', bunny: 'bunny', stage: 'sing', laps: 'run', 'go-seat': 'sit',
};
export function icon(name: string): SVGSVGElement {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] ?? ''}</svg>`;
  return t.content.firstElementChild as SVGSVGElement;
}
