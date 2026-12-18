import { h } from '../components/dom';
import type { ScreenCtx } from './context';
import { EXPANSIONS } from '../../data/expansions';

export function openExpansions(ctx: ScreenCtx, intro: string, focusId?: string, onBought?: () => void) {
  const { state, modal } = ctx;
  modal.open('🏞️ Terras à venda', (body) => {
    body.append(h('div', { cls: 'greet', text: `“${intro}”` }), h('div', { cls: 'wallet', text: `🪙 ${state.money} · Nível ${state.prog.level}` }));
    const list = h('div', { cls: 'list' }); body.append(list);
    for (const e of EXPANSIONS) {
      const st = state.expansionStatus(e.id); const w = e.rect.x1 - e.rect.x0 + 1, hh = e.rect.y1 - e.rect.y0 + 1;
      let req: string | null = null;
      if (st === 'locked') req = 'Compre o terreno anterior primeiro'; else if (st === 'available' && state.prog.level < e.minLevel) req = `Requer nível de agricultura ${e.minLevel}`;
      const badge = st === 'owned' ? '✅ Seu' : `🪙 ${e.price}`;
      const buy = h('button', { cls: 'btn sm', text: st === 'owned' ? 'Comprado' : 'Comprar', disabled: st !== 'available' || !!req || state.money < e.price, onclick: () => {
        const r = state.buyExpansion(e.id); ctx.toast(r.msg); ctx.sfx(r.ok ? 'level' : 'error');
        if (r.ok) { ctx.changed(); onBought?.(); } modal.refresh();
      } });
      list.append(h('div', { cls: 'row-item' + (req ? ' locked' : '') + (e.id === focusId ? ' focus' : '') },
        h('div', { cls: 'ic', text: st === 'owned' ? '🌾' : '🪧' }),
        h('div', { cls: 'tx' }, h('b', { text: e.name }), h('div', { cls: 'sub', text: `${w}x${hh} tiles (${w * hh} tiles de terra) · +${e.xp} XP ao comprar` }), req ? h('div', { cls: 'req', text: '🔒 ' + req }) : null),
        h('div', { cls: 'pr', text: badge }), h('div', { cls: 'bt' }, buy)));
    }
    list.append(h('div', { cls: 'sub', text: 'Terras compradas podem ser aradas, plantadas e receber construções. Pode haver árvores e pedras para limpar.' }));
  });
}
