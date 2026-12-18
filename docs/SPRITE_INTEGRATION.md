# Integração visual Farm & Ranch Life

A lógica do jogo foi preservada; esta alteração substitui apenas recursos visuais e animações.

## Recursos integrados
- Jogador: `06_Characters_Tools/Outfits/player/player_overalls_walk_idle_sheet.png` (16x32, 6x4).
- Ações do jogador: `hoe`, `water`, `chop`, `mine`, `harvest`, `plant_seeds` (32x32, 4 direções).
- NPCs: `seed_seller` (Bento), `travelling_merchant` (Rita), `grandpa_farmer` (Zeca).
- Animais: galinha buff, pintinho buff e vaca jersey (spritesheets 4x12).
- Caminho: `gravel_full_2v.png`; cercas: `fence_log_4bit.png` com conexão 4-bit.
- Árvores: frames maduros de macieira e cerejeira.
- Construções: barn nível 1, coop nível 1, artisan shed e market stall de vegetais.
- Caixa de envio: `shipping_bin_lid_open_4f.png`.
- Culturas: parsnip usado visualmente para nabo e radish para cenoura; demais culturas preservam seus sprites atuais.

## Escala e animações
O mundo utiliza tiles de 32x32. Assets de 16x16 e 16x32 são exibidos em escala 2x. Sprites 32x32 de ação são exibidos em escala 2x. O filtro pixel-art permanece ativo.

## Licença
Consulte `src/assets/FarmRanchLife/LICENSE.txt` e `README.txt`. O pacote pode integrar um jogo maior, mas não pode ser redistribuído como coleção de assets independente.
