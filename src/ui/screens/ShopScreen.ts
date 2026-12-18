import { h } from '../components/dom';
import type { ScreenCtx } from './context';
import { SEEDS } from '../../data/seeds/seeds';
import { TOOLS, itemInfo } from '../../data/items/items';
import { BUILDINGS } from '../../data/buildings/buildings';
import { ANIMALS } from '../../data/animals';
import { TOOL_UPGRADES } from '../../data/shop';
import type { Result } from '../../game/GameState';

type Tab = 'seeds' | 'tools' | 'build' | 'animals' | 'sell';
const TABS: [Tab, string][] = [['seeds', '🌱 Sementes'], ['tools', '🛠️ Ferramentas'], ['build', '🏗️ Construções'], ['animals', '🐔 Animais'], ['sell', '💰 Vender']];

export function openShop(ctx: ScreenCtx, greeting: string) {
  const { state, modal } = ctx; let tab: Tab = 'seeds';
  const act = (r: Result) => { ctx.toast(r.msg); ctx.sfx(r.ok ? 'coin' : 'error'); if (r.ok) ctx.changed(); modal.refresh(); };
  const row = (icon: string, name: string, desc: string, req: string | null, price: string, btns: { label: string; disabled?: boolean; fn: () => void }[]) =>
    h('div', { cls: 'row-item' + (req ? ' locked' : '') },
      h('div', { cls: 'ic', text: icon }),
      h('div', { cls: 'tx' }, h('b', { text: name }), h('div', { cls: 'sub', text: desc }), req ? h('div', { cls: 'req', text: '🔒 ' + req }) : null),
      h('div', { cls: 'pr', text: price }),
      h('div', { cls: 'bt' }, ...btns.map((b) => h('button', { cls: 'btn sm', text: b.label, disabled: !!req || b.disabled, onclick: b.fn }))));
  const lvlReq = (min: number) => (state.prog.level < min ? `Requer nível ${min}` : null);

  modal.open('🏪 Loja do Vale', (body) => {
    body.append(h('div', { cls: 'greet', text: `“${greeting}”` }), h('div', { cls: 'wallet', text: `🪙 ${state.money} · Nível ${state.prog.level}` }));
    body.append(h('div', { cls: 'tabs' }, ...TABS.map(([k, l]) => h('button', { cls: 'btn sm' + (k === tab ? ' on' : ''), text: l, onclick: () => { tab = k; modal.refresh(); } }))));
    const list = h('div', { cls: 'list' }); body.append(list);
    if (tab === 'seeds') {
      for (const s of SEEDS) list.append(row(s.icon, s.name, `Cresce em ${s.growDays} dias · ${s.harvests} colheita(s) · vende por 🪙 ${s.sellPrice} · ${s.xp} XP`, lvlReq(s.minLevel), `🪙 ${s.buyPrice}`,
        [{ label: 'Comprar 1', disabled: state.money < s.buyPrice, fn: () => act(state.buySeed(s.id, 1)) },
         { label: 'x10', disabled: state.money < s.buyPrice * 10, fn: () => act(state.buySeed(s.id, 10)) }]));
    } else if (tab === 'tools') {
      for (const t of TOOLS) {
        const lv = state.toolLevels[t.id]; const up = state.toolUpgrade(t.id);
        list.append(up
          ? row(t.icon, up.name, `${up.desc} (atual: nível ${lv})`, lvlReq(up.minLevel), `🪙 ${up.price}`, [{ label: 'Melhorar', disabled: state.money < up.price, fn: () => act(state.buyToolUpgrade(t.id)) }])
          : row(t.icon, t.name, `Nível máximo (${TOOL_UPGRADES[t.id].length + 1})`, null, '—', [{ label: 'Máx.', disabled: true, fn: () => {} }]));
      }
      const b = state.nextBackpack();
      list.append(b
        ? row('🎒', `Mochila de ${b.slots} slots`, `Capacidade atual: ${state.inv.capacity} slots`, lvlReq(b.minLevel), `🪙 ${b.price}`, [{ label: 'Comprar', disabled: state.money < b.price, fn: () => act(state.buyBackpack()) }])
        : row('🎒', 'Mochila', `Capacidade máxima: ${state.inv.capacity} slots`, null, '—', [{ label: 'Máx.', disabled: true, fn: () => {} }]));
    } else if (tab === 'build') {
      for (const b of BUILDINGS) {
        const mats = Object.entries(b.materials).map(([m, q]) => `${q} ${itemInfo('material', m).name} (tem ${state.inv.count('material', m)})`).join(', ');
        list.append(row(b.icon, b.name, `${b.desc}. Materiais: ${mats}`, lvlReq(b.minLevel), `🪙 ${b.price}`, [{ label: 'Comprar', disabled: state.money < b.price, fn: () => act(state.buyBuilding(b.id)) }]));
      }
      list.append(h('div', { cls: 'sub', text: 'Para construir: selecione o item e use no seu terreno. Use a picareta para recolher.' }));
    } else if (tab === 'animals') {
      list.append(h('div', { cls: 'sub', text: `Animais na fazenda: ${state.animals.length} / ${state.maxAnimals()} (cada terreno comprado aumenta o limite)` }));
      for (const a of ANIMALS) list.append(row(a.icon, a.name, a.desc, lvlReq(a.minLevel), `🪙 ${a.price}`, [{ label: 'Comprar', disabled: state.money < a.price, fn: () => act(state.buyAnimal(a.id)) }]));
    } else {
      state.inv.slots.forEach((s, i) => {
        if (!s || (s.kind !== 'crop' && s.kind !== 'material')) return;
        const info = itemInfo(s.kind, s.id);
        list.append(row(info.icon, `${info.name} x${s.qty}`, `Preço de venda: 🪙 ${info.sell} cada`, null, `🪙 ${info.sell * s.qty}`,
          [{ label: 'Vender 1', fn: () => act(state.sellSlot(i, 1)) }, { label: 'Tudo', fn: () => act(state.sellSlot(i)) }]));
      });
      if (!list.children.length) list.append(h('div', { cls: 'sub', text: 'Nada para vender. Colha plantas ou corte árvores e pedras!' }));
      else body.append(h('button', { cls: 'btn', text: '💰 Vender tudo', onclick: () => act(state.sellAll()) }));
    }
  });
}
