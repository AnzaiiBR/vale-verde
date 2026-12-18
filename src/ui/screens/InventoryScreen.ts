import { h } from '../components/dom';
import type { ScreenCtx } from './context';
import { itemInfo } from '../../data/items/items';
import { CONFIG } from '../../game/config';

export function openInventory(ctx: ScreenCtx, onClose?: () => void) {
  const { state, modal } = ctx; let picked: number | null = null; let hover: number | null = null;
  modal.open('🎒 Inventário', (body) => {
    const inv = state.inv;
    body.append(h('div', { cls: 'wallet', text: `Slots: ${inv.slots.filter(Boolean).length} / ${inv.capacity} · 🪙 ${state.money}` }));
    const info = h('div', { cls: 'sub iteminfo', text: 'Clique num item e depois noutro slot para trocar de lugar. Os 10 primeiros slots formam a barra rápida.' });
    const grid = h('div', { cls: 'grid' });
    inv.slots.forEach((s, i) => {
      const it = s ? itemInfo(s.kind, s.id) : null;
      const cell = h('div', { cls: 'cell' + (picked === i ? ' sel' : '') + (i < CONFIG.hotbarSlots ? ' hb' : ''), onclick: () => {
        if (picked === null) { if (s) picked = i; } else { if (picked !== i) { inv.swap(picked, i); ctx.changed(); } picked = null; }
        modal.refresh();
      } }, h('span', { cls: 'k', text: i < CONFIG.hotbarSlots ? String((i + 1) % 10) : '' }), it ? it.icon : '', s && s.kind !== 'tool' ? h('span', { cls: 'q', text: String(s.qty) }) : null);
      cell.addEventListener('mouseenter', () => { hover = i; info.textContent = it ? `${it.name}${s!.kind !== 'tool' ? ' x' + s!.qty : ''}${it.sell ? ` · vende por 🪙 ${it.sell}` : ''}` : 'Slot vazio'; });
      grid.append(cell);
    });
    void hover; body.append(grid, info);
  }, onClose);
}
