import { h } from '../components/dom';
import type { ScreenCtx } from './context';
import { getSeed } from '../../data/seeds/seeds';
import { QUESTS } from '../../data/quests';

export function openQuest(ctx: ScreenCtx, greeting: string) {
  const { state, modal } = ctx;
  modal.open('📜 Pedidos do Zeca', (body) => {
    body.append(h('div', { cls: 'greet', text: `“${greeting}”` }));
    const q = state.currentQuest();
    if (!q) { body.append(h('div', { cls: 'sub', text: 'Você cumpriu todos os pedidos! Zeca agradece de coração. 🌻' })); return; }
    const s = getSeed(q.cropId); const have = state.inv.count('crop', q.cropId);
    body.append(h('div', { cls: 'row-item' },
      h('div', { cls: 'ic', text: s.icon }),
      h('div', { cls: 'tx' }, h('b', { text: `Entregue ${q.qty}x ${s.name}` }), h('div', { cls: 'sub', text: `Você tem ${have}/${q.qty} · Recompensa: 🪙 ${q.money} + ${q.xp} XP` })),
      h('div', { cls: 'bt' }, h('button', { cls: 'btn sm', text: 'Entregar', disabled: have < q.qty, onclick: () => {
        const r = state.deliverQuest(); ctx.toast(r.msg); ctx.sfx(r.ok ? 'level' : 'error'); if (r.ok) ctx.changed(); modal.refresh();
      } }))));
    body.append(h('div', { cls: 'sub', text: `Pedido ${state.questIndex + 1} de ${QUESTS.length}` }));
  });
}
