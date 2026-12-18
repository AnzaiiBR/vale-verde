# Arquitetura

- `src/game/config.ts` e `src/data/**`: **toda** a configuração de balanceamento (preços, níveis, dias de crescimento, XP).
- `src/game/farming|inventory|progression|economy|time`: lógica pura, **sem Phaser** — pode migrar para um servidor Node.js no multiplayer.
- `src/game/scenes`: `BootScene` gera os sprites em pixel art por código e carrega o save; `GameScene` liga lógica ↔ mundo visual.
- `src/ui/Hud.ts`: interface em DOM/CSS sobre o canvas.
- `src/storage/repositories/SaveRepository.ts`: **interface** de persistência (Repository Pattern). `storage/indexeddb` é a implementação local. Para PostgreSQL, crie `ApiSaveRepository` e troque a linha em `src/storage/index.ts`.

## Regras de cultivo
`FarmingSystem.advanceDay()`: planta só soma `daysGrown` se `watered`; a terra seca todo dia. Estágios 0–2 crescendo, 3 pronta. Plantas com `harvests > 1` rebrotam.

## Estado e regras
`GameState` concentra dinheiro, inventário, terras, ferramentas, construções e missões, além das regras de loja e economia. Não depende de Phaser nem do navegador, então pode rodar num servidor no futuro multiplayer. `Land` controla a posse de terrenos e calcula a cerca. As telas (`src/ui/screens`) só chamam métodos do `GameState`.

## Saves
`SaveData` v2; `storage/saveFormat.ts` valida e migra saves v1 e arquivos importados.

## Próximos passos
Arte em pixel art para ícones da interface, mais NPCs e missões, animais, estações com efeito visual, multiplayer (API Node.js + PostgreSQL via nova implementação de `SaveRepository`).


## Evolução da casa
- A casa começa no nível 1 (Casa Azul).
- O jogador interage com a porta usando `E` para abrir o menu da casa.
- As melhorias são compradas em sequência: nível 2 por 1.500 moedas, nível 3 por 5.000 e nível 4 por 15.000.
- O nível é salvo em `houseLevel` no formato de save v3. Saves v1/v2 são migrados automaticamente para casa nível 1.
- Os quatro sprites ficam em `src/assets/houses/`; `GameScene.syncHouseSprite()` troca somente a textura e mantém o restante do mundo e das mecânicas.


## Correção do corredor de entrada
- Casa movida dois tiles para oeste (`CONFIG.house.x = 8`) para abrir espaço junto à trilha.
- Baú de vendas reposicionado em `(21, 14)`, fora do corredor central.
- Corredor `x=17..18`, `y=8..17` reservado contra geração de obstáculos e decoração bloqueante.
- Porta e interação da casa continuam vinculadas ao tile relativo à posição da casa.


## Lago da fazenda
- Composição visual baseada na cena de pesca incluída no FarmRanchLife, recortada para uso no mapa.
- Área configurada em `CONFIG.pond` (tiles 38..50, 6..15).
- A colisão segue uma máscara elíptica aproximada; margens e píer oeste ficam caminháveis.
- Peixes saltam ocasionalmente usando a animação `fish_jump_32x16_4f.png`.
- Para reposicionar ou redimensionar, alterar `pond` em `src/game/config.ts`; ajustar a escala/offset em `GameScene.buildGround()` se mudar as dimensões do recorte.
- Casa configurada na posição preferida: `house: { x: 10, y: 5 }`.


## Interior da casa
- A porta externa abre a cena `HouseInterior`, com o mapa da fazenda pausado ao fundo.
- O interior usa quatro fundos próprios (`src/assets/interiors/house_interior_1.png` até `_4.png`), escolhidos pelo nível da casa.
- WASD/setas movimentam o personagem; `E` na porta retorna à fazenda.
- `E` na cama abre o menu da casa (melhorias e dormir); `E` no baú abre o inventário.
- O estado do jogador e do mundo externo permanece na instância pausada de `GameScene`.
- O relógio do jogo continua avançando dentro da casa; dormir avança o dia e atualiza plantações/animais.


### Ajuste de enquadramento do interior
- Ao entrar, a câmera não usa mais limites de mundo que a prendiam no canto superior esquerdo.
- A cena usa fundo preto e centraliza a sala no viewport.
- O zoom é calculado para caber a sala na tela, com margens pretas ao redor.
- O enquadramento e a posição da dica de interação são recalculados ao redimensionar a janela.


## Interior redesenhado com Cozy Interiors
- O interior foi redesenhado com tiles e móveis individuais do pacote CozyInteriors.
- Inclui piso de madeira, paredes de madeira, cama, armário, lareira animada, sofá, mesa, cadeira, baú, estante, tapete, janela, quadro, relógio, luminária e plantas.
- A partir do nível 2, a casa recebe um fogão animado; níveis 3 e 4 recebem decoração adicional.
- Os móveis sólidos possuem colisões próprias; paredes laterais, parede superior e parede inferior bloqueiam a passagem, mantendo a porta de saída livre.
- Os sprites utilizados e os arquivos de licença/README do pacote estão em `src/assets/cozy/`.


## Solo arado e menu de desenvolvedor
- Os talhões usam `tilled_soil_autotile.png`, um spritesheet com 16 combinações de borda para formar canteiros orgânicos, além de 16 variantes molhadas.
- Ao arar um tile, os quatro vizinhos são redesenhados para que as bordas se conectem sem criar uma placa marrom retangular.
- O menu de desenvolvedor abre/fecha com F2.
- O menu permite adicionar $1.000 ou $10.000 e pausar/retomar somente o relógio do jogo; o personagem pode continuar andando quando o menu estiver fechado.


### Atualização do menu de desenvolvedor
- F2 abre o menu com ações para adicionar dinheiro e XP, além de pausar/retomar o relógio.
- Os cliques são capturados por um listener global de `pointerdown` da cena e convertidos para coordenadas locais do menu, em vez de depender das hit-areas dos filhos do Container.
- O XP adicional passa por `GameState.gainXp`, preservando as regras normais de progressão e desbloqueios.


### Ajuste adicional do modo dev
- Aumentadas as áreas de clique dos controles para evitar que a linha de XP seja interpretada como pausa do relógio.
- A ação de XP atualiza somente os atributos do jogador (sem atualizar a hotbar desnecessariamente).
- F3 alterna pausar/retomar o relógio como atalho de segurança.
- F4 adiciona 100 XP enquanto o menu de desenvolvedor está aberto.
