import { h } from '../components/dom';
import type { ScreenCtx } from './context';

export function openCredits(ctx: ScreenCtx) {
  ctx.modal.open('ℹ️ Créditos', (body) => {
    const block = (title: string, ...lines: string[]) => h('div', { cls: 'row-item' }, h('div', { cls: 'tx' }, h('b', { text: title }), ...lines.map((l) => h('div', { cls: 'sub', text: l }))));
    body.append(
      block('Arte principal, personagem, NPCs, animais e construções', 'Farm & Ranch Life — 16x16 Asset Pack v1.0. Uso comercial permitido conforme LICENSE.txt incluído no projeto.'),
      block('Terreno e culturas complementares', 'Pixel Farming Base Pack — por Kettoman (CC0 / domínio público).'),
      block('Jogo e programação', 'Vale Verde — Phaser 3 (MIT) e TypeScript.'),
    );
  });
}
