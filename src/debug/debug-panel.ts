// 마이크 없이 글자로 말하는 칸. ?debug로 열거나 부모 설정에서 켠다.
import type { Game } from '../play/game';
import { EVENTS } from '../play/events';
import { el } from '../settings/dom';
import type { Heard } from '../voice/parser';

export function describe(h: Heard): { who: string; what: string } {
  const how = { exact: '', heardAs: ' (등록한 발음)', sound: ' (비슷한 소리)' };
  const who = [...h.names.map((n) => n.name + how[n.how]), h.everyone ? '모두' : '', h.unsure.length ? `${h.unsure.join('? ')}? (헷갈림)` : ''].filter(Boolean).join(', ');
  const what = h.clauses.map((c) => (c.action.negated ? `${c.action.say} (하지 않기)` : c.action.say) + (c.target ? ` → ${c.target === 'teacher' ? '선생님' : c.target}` : '')).join(', ');
  return { who: who || '이름 없음', what: what || '명령 없음' };
}

export class DebugPanel {
  readonly root: HTMLElement;
  private out = el('output', { class: 'found' });
  constructor(game: Game, events: boolean) {
    const input = el('input', { id: 'say', type: 'text', autocomplete: 'off', enterkeyhint: 'send', placeholder: '예: 얘들아 춤추자', 'aria-label': '글자로 말하기' });
    const form = el('form', { onsubmit: (e: Event) => {
      e.preventDefault();
      const t = input.value.trim();
      if (!t) return;
      this.show(game.hearText(t));
      input.value = '';
    } }, input, el('button', { type: 'submit' }, '말하기'));
    this.root = el('section', { class: 'typing' }, this.out, form);
    if (events) {
      this.root.prepend(el('div', { class: 'quick' }, ...EVENTS.map((e) => el('button', { onclick: () => { if (!game.events.trigger(e.id)) this.out.textContent = '지금은 이 상황을 일으킬 수 없어요'; } }, e.label))));
    }
  }
  show(h: Heard) { const d = describe(h); this.out.textContent = `“${h.text}” ${d.who} / ${d.what}`; }
}
