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
export function icon(name: string): SVGSVGElement {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] ?? ''}</svg>`;
  return t.content.firstElementChild as SVGSVGElement;
}
