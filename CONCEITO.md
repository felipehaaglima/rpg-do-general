# RPG do General — conceito v0.2

Data: 27/12/2026
Status: ideia em exploração, nada travado. Controles e sistema de skills definidos pelo Haag em 27/12.

## Fantasia central

Você é um general que contrata até 2 guerreiros. Você movimenta só o personagem principal. Os contratados lutam ao seu lado com IA de posicionamento por classe, e você comanda as skills deles na hora certa. Cada personagem — principal e contratados — tem 2 skills/magias próprias, vida, mana e cooldowns separados.

A graça é montar o trio: se você é arqueiro, contrata um knight para segurar a linha e um healer para sustentar. Se você é knight, contrata arqueiro e mago. A classe do general é escolha do jogador, e os contratados cobrem as fraquezas dele.

## Formato

- Browser/PWA: celular (touch), PC (teclado/mouse) e TV via Moonlight (controle).
- Offline no gameplay e no save; internet só para anúncio premiado, compra e restauração de benefício.
- Arte 2D com movimentação “3D”: arena vista de cima em 2.5D, personagem anda em X/Y, altura só para pulo, empurrão e queda, sombra no chão marcando a posição real e ordenação por profundidade.
- Batalhas difíceis estilo soulslike: stamina, esquiva com i-frames, ataques inimigos telegrafados, boss com fases, checkpoint e perda parcial de loot ao morrer.

## Controles — controle (Xbox)

- **Analógico esquerdo:** move o personagem principal.
- **RB:** ataque leve. **RT:** ataque pesado/carregável.
- **B:** toque rola (esquiva com i-frames), segurar corre gastando stamina.
- **A:** pula. RB no ar vira ataque aéreo.
- **X:** perto de NPC, interage. Em combate/perto de mob, solta a skill 1 do principal.
- **Y:** skill 2 do principal.
- **LB + X / LB + Y:** skills 1 e 2 do contratado 1.
- **LT + X / LT + Y:** skills 1 e 2 do contratado 2.

São 6 skills acessíveis sem abrir menu: 2 suas, 2 de cada contratado.

### Modo foco ao comandar skill de contratado

- Skill instantânea (cura em si, buff, provocação): sai na hora, sem tirar seu controle.
- Skill de alvo ou área: o foco passa para o contratado, o tempo desacelera um pouco, aparece a mira/área no chão e você posiciona com o analógico direito. Botão de ataque confirma, B cancela. Depois de soltar, o controle volta para o principal.
- Proposta: desacelerar para ~30% da velocidade em vez de pausar, para manter a tensão soulslike sem virar bagunça.
- Conflito do X: fora de combate e com prompt de NPC na tela, X interage; em combate, X é sempre skill. O ícone na tela mostra qual dos dois vai acontecer.

## Controles — teclado/mouse e touch (equivalentes propostos)

- **Teclado/mouse:** WASD move, mouse mira, clique esquerdo ataque leve, clique direito pesado, Espaço pula, Shift toque rola/segurar corre, F interage, Q/E skills do principal, segurar 1 + Q/E skills do contratado 1, segurar 2 + Q/E skills do contratado 2. No modo foco, mouse posiciona a área e clique confirma.
- **Touch:** joystick virtual à esquerda; à direita, ataque leve, pesado, pulo e rolamento. Dois botões de skill do principal e retratos dos contratados: tocar no retrato abre as 2 skills dele; skill de área entra em modo foco e você arrasta a mira e solta para confirmar.

## Companheiros: IA e classes

- Contratado se posiciona pela classe: knight na frente provocando, arqueiro mantendo distância e linha de visão, healer atrás do principal.
- Proposta: ataque básico automático com cooldown próprio; skill só sai quando você manda. Assim eles participam sem roubar suas decisões.
- IA desvia do básico e sai de área telegrafada simples, mas não joga por você. Dificuldade vem do boss, não de companheiro suicida.
- **Regra de facção (decidida em 27/12): guerreiro só pode ter no time pessoas da própria facção.** O general escolhe sua facção e só contrata guerreiros dela — nada de trio misto. Dentro da facção, as classes combinam livremente: elfo arqueiro, anão knight, macaco healer, orc berserker, draconiano mago elemental etc. Facção dá passiva e preço; classe dá função e as 2 skills.
- Sinergias entre skills são o coração do combo: knight provoca e junta os mobs, arqueiro marca o alvo, principal solta área; healer prende com raiz, draconiano sopra fogo.

## Morte, corações e monetização

- Guerreiro contratado cai e pode ser levantado; morte definitiva só em modo hardcore opcional.
- Se o principal cai, escolha: gastar 1 coração para reviver no lugar sem perder loot, ou voltar ao checkpoint de graça perdendo parte do loot.
- 3 corações, regenerando 1 por hora. Anúncio premiado recupera 1 coração.
- Compra única: corações ilimitados, sem anúncios e um brinde cosmético/save extra.
- Primeiras mortes e primeira área sem trava, para o jogador se apegar antes de ver monetização.

## Facções

Cada facção muda quem você contrata, preço, passiva e relação com as outras:

- **Humanos:** versáteis, bandeira/formação, buff de grupo, diplomacia mais fácil.
- **Orcs:** força bruta, fúria com vida baixa, magias de sangue/terra, baratos e leais se bem pagos.
- **Macacos:** agilidade, bastão, clones/ilusões, esquiva extra, dano em movimento.
- **Elfos:** alcance, arco e magia de natureza/vento, frágeis, caros e seletivos.
- **Anões:** tanque, escudo, runas e magia de pedra/fogo de forja, lentos e muito resistentes.
- **Draconianos:** sopro elemental, presença que assusta inimigos fracos, caríssimos e orgulhosos.

Contratar facções rivais no mesmo trio pode gerar tensão, eventos e até bônus de rivalidade — a mistura do grupo vira decisão, não só estatística.

## MVP para testar se é divertido

Antes de mundo aberto e das 6 facções, testar só o coração do jogo:

1. Uma arena 2.5D.
2. Principal de uma classe + 2 contratados de classes/facções diferentes.
3. RB/RT, rolamento, pulo, stamina e as 6 skills nos botões, incluindo modo foco com mira de área.
4. IA de posicionamento por classe e ataque básico automático dos contratados.
5. Três tipos de inimigo e 1 boss com ataques telegrafados.
6. Touch, teclado/mouse e controle funcionando.
7. Tela de morte com coração, anúncio falso e compra falsa, só para testar o fluxo.

Se comandar as 6 skills contra o boss for divertido por 10 minutos, o jogo tem base. Se não for, nenhuma facção salva.

## Perguntas abertas

- O general também é de uma facção escolhida pelo jogador, ou é sempre humano?
- Guerreiro contratado pode morrer para sempre no modo normal?
- Contratado ataca básico sozinho, ou só age quando você manda skill?
- Mundo com mapa e cidades para contratar, ou fases/arena com contratos entre batalhas?
- Nome de trabalho: Três Bandeiras, Trio de Guerra, O General e os Dois?
