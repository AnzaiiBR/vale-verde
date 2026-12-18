# Vale Verde — Idle Farming RPG

Jogo de fazenda 2D (top-down, pixel art com Farm & Ranch Life) em **Phaser 3 + TypeScript + Vite**, 100% local (IndexedDB).

## Rodar
```
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # checagem de tipos + build de produção
```

## Controles
| Tecla | Ação |
|---|---|
| WASD / setas | andar |
| Espaço / J | usar o item selecionado no tile à frente (quadrado amarelo) |
| 1–0 ou clique | selecionar item da barra rápida |
| E | interagir: dormir (porta da casa), vender (caixa), NPCs, placas de terreno |
| I | inventário em grade (clique em dois slots para trocar) |
| Esc | menu: salvar, configurações, exportar/importar JSON, apagar progresso |

## Como jogar
1. Enxada (1): are a terra dentro da cerca. Regador (2): sem água no dia, a planta **não cresce**.
2. Sementes: nabo é nível 1; as demais exigem nível maior (a loja mostra o requisito).
3. Durma na porta da casa (E) para avançar o dia. Colha com Espaço e venda na caixa ao lado da casa.
4. Siga o caminho de terra pelo portão norte até a **cidade**:
   - **Seu Bento** (loja): sementes, melhorias de ferramentas, mochila maior, aspersores, venda por item.
   - **Dona Rita**: vende as 5 expansões de terra (500 / 1.500 / 4.000 / 10.000 / 25.000), em ordem. Também há **placas "à venda"** na cerca de cada terreno.
   - **Zeca**: pedidos de entrega de colheita em sequência, com recompensa em moedas e XP.
5. Terras novas têm árvores e pedras para limpar (machado/picareta). Aspersores regam sozinhos toda manhã; recolha-os com a picareta.

6. **Animais** (loja do Seu Bento, aba 🐔): pintinho (vira galinha em 3 dias), galinha (1 ovo/dia) e vaca (1 leite/dia). Eles andam pela sua fazenda e os produtos vão para o inventário quando você dorme. O limite de animais cresce com cada terreno comprado.

Autosave a cada 30 s e ao dormir. Dados em IndexedDB; configurações em localStorage.

## Status das etapas
| Etapa | Status |
|---|---|
| 1 Mapa, personagem, colisões, câmera | ✅ |
| 2 Ferramentas, plantio, rega, colheita, estágios visuais | ✅ |
| 3 Inventário em grade, loja, dinheiro, XP, bloqueio por nível | ✅ |
| 4 Expansões, cidade, NPCs, compra de terrenos | ✅ |
| 5 Calendário, dormir, salvamento, exportar/importar JSON | ✅ |
| 6 Testes e balanceamento | 🟡 lógica testada por script; falta playtest de balanceamento |

Veja `docs/ARCHITECTURE.md`. Todos os números de balanceamento estão em `src/game/config.ts` e `src/data/`.

## Créditos de arte
- Farm & Ranch Life — 16x16 Asset Pack v1.0: personagem, animações de ferramentas, NPCs, animais, caminhos, cercas, árvores, construções e duas culturas. Licença em `src/assets/FarmRanchLife/LICENSE.txt`.
- Pixel Farming Base Pack — Kettoman (CC0): grama, solo arado/molhado e sprites complementares de culturas.

## Atualização visual Farm & Ranch Life
O pacote `src/assets/FarmRanchLife/` fornece o personagem 16x32, animações de ferramentas, três NPCs, galinha/pintinho/vaca, árvore, caminho de cascalho, cercas 4-bit, celeiro/galinheiro/oficina/feira e sprites de nabo/cenoura. A licença original está em `src/assets/FarmRanchLife/LICENSE.txt`.
