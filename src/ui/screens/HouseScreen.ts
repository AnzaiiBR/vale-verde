import { h } from '../components/dom';
import type { ScreenCtx } from './context';
import { HOUSE_UPGRADES } from '../../data/house';

/**
 * Menu da casa: permite dormir e comprar somente o próximo nível disponível.
 * A evolução é persistida no save pelo GameState.
 */
export function openHouseScreen(ctx: ScreenCtx, onUpgraded: () => void, onSleep: () => void, onClose?: () => void) {
  const { state, modal } = ctx;
  modal.open('🏡 Sua casa', (body) => {
    const current = HOUSE_UPGRADES[state.houseLevel - 1];
    body.append(
      h('div', { cls: 'greet', text: `Lar doce lar! Sua casa está no nível ${state.houseLevel}.` }),
      h('div', { cls: 'wallet', text: `🪙 ${state.money} · Casa: ${current?.name ?? 'Nível ' + state.houseLevel}` }),
    );

    const list = h('div', { cls: 'list' });
    body.append(list);

    for (const house of HOUSE_UPGRADES) {
      const isCurrent = house.level === state.houseLevel;
      const isPast = house.level < state.houseLevel;
      const isNext = house.level === state.houseLevel + 1;
      const status = isCurrent ? '🏡 Sua casa atual' : isPast ? '✅ Já construída' : isNext ? `🪙 ${house.price}` : '🔒 Melhore a casa anterior primeiro';
      const button = h('button', {
        cls: 'btn sm',
        text: isCurrent ? 'Atual' : isPast ? 'Concluído' : 'Melhorar',
        disabled: !isNext || state.money < house.price,
        onclick: () => {
          const result = state.buyHouseUpgrade();
          ctx.toast(result.msg);
          ctx.sfx(result.ok ? 'level' : 'error');
          if (result.ok) {
            ctx.changed();
            onUpgraded();
          }
          modal.refresh();
        },
      });
      list.append(h('div', { cls: 'row-item' + (isNext ? ' focus' : '') + (!isCurrent && !isPast && !isNext ? ' locked' : '') },
        h('div', { cls: 'ic', text: isCurrent ? '🏡' : house.level === 4 ? '🏰' : '🏠' }),
        h('div', { cls: 'tx' },
          h('b', { text: `Nível ${house.level} — ${house.name}` }),
          h('div', { cls: 'sub', text: house.description }),
        ),
        h('div', { cls: 'pr', text: status }),
        h('div', { cls: 'bt' }, button),
      ));
    }

    body.append(
      h('div', { cls: 'sub', text: 'As melhorias mudam a aparência da casa. Novas funções internas poderão ser adicionadas em futuras atualizações.' }),
      h('button', { cls: 'btn', text: '🌙 Dormir e avançar para o próximo dia', onclick: onSleep }),
    );
  }, onClose);
}
