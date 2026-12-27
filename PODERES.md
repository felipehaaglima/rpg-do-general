# Poderes — desenho v1

Regra de leitura: o jogador aprende o **botão**, não cada poder isolado.

- **Ataque leve (RB):** rápido, arco/projétil visível na direção da mira.
- **Ataque pesado (RT, carregável):** lento, dano maior, projétil perfurante ou arco maior.
- **Skill 1 (X):** controle ou suporte, cooldown curto.
- **Skill 2 (Y):** poder grande de área/suporte, cooldown longo.
- Contratados seguem o mesmo padrão: LB+X/Y e LT+X/Y.
- Ao sair, o poder mostra **nome + ícone na cor dele** sobre quem conjurou.
- Botões touch mostram ícone, nome curto, cooldown e apagam sem mana.
- Inimigo telegrafa o golpe com ❗ antes de bater; boss com área vermelha.

## Kits por classe

| Classe | Básico | Skill 1 (controle/suporte) | Skill 2 (grande) |
|---|---|---|---|
| Knight | Espada em arco; pesado atordoa e empurra | 📣 Provocar: inimigos focam o knight, ele ganha escudo | 🌀 Giro do General: puxa inimigos, gira forte, empurra, atordoa e ganha escudo |
| Arqueiro | Flecha em linha reta; pesada explode em área | 🎯 Flecha Marcante: área marcada recebe +60% de dano | 🌧️ Chuva de Flechas: dano forte contínuo e desacelera quem estiver dentro |
| Healer | Raio de luz; pesado cura o trio ao acertar | 💚 Círculo de Cura: cura quem estiver no círculo | ☀️ Bênção do General: cura forte, escudo, buff e levanta caídos |

## Stamina e combos de pulo

- Ataque leve: 10 de stamina. Pesado: 32. Rolar: 30. Pular: 24. Correr drena.
  Macaco paga metade no rolar e menos no pulo (passiva Agilidade).
- **Pulo + leve:** golpe mergulhante — knight avança cortando, arqueiro/healer
  atiram mais rápido e forte do alto.
- **Pulo + pesado:** queda especial por vocação, uma vez por pulo:
  - Knight: ☄️ Queda do Meteoro — pouso em área que atordoa.
  - Arqueiro: 🏹 Leque Celeste — 5 flechas em leque perfurantes.
  - Healer: ☀️ Nova Radiante — dano ao redor e cura no trio.

Skill de área entra em modo foco: tempo desacelera, círculo tracejado mostra
exatamente onde vai cair, ataque confirma, B/Esc cancela.

## Passivas de facção

A facção muda a passiva e o visual, nunca o que o botão faz.
O trio inteiro é da mesma facção.

| Facção | Passiva | Efeito |
|---|---|---|
| Humano | Formação | Mana regenera 40% mais rápido |
| Orc | Fúria | +15% de dano com vida abaixo da metade |
| Macaco | Agilidade | Rolar custa metade da stamina (+ velocidade) |
| Elfo | Olho élfico | 15% de chance de crítico, dano x1,6 |
| Anão | Pele de pedra | Recebe 15% menos dano (+ vida, - velocidade) |
| Draconiano | Sangue de dragão | Skills causam +15% de dano |

## Feedback de combate

- Cunha sutil mostra a mira do general; carregar o pesado acende a cunha.
- Arco do golpe de espada, anel colorido de cada skill, projétil com dono.
- Número de dano sempre; crítico e alvo marcado em dourado e maior.
- Hitstop curto no impacto forte, som curto por tipo de ação (desligável no ⚙️).
- Sem mana/cooldown: aviso sobre o personagem, sem toast escondendo a luta.

## Boss: Groth, o Quebra-Bandeiras

Padrão legível, tudo telegrafado em vermelho — o vermelho enche, quando fecha, acerta.
Pulo bem timed (alto) escapa dos golpes de chão.

- 🪓 **Combo de machado** (perto): 3 golpes em cunha, cada um avança um passo e
  mira de novo. Depois, cansa.
- 🐂 **Investida** (longe): linha vermelha mostra o caminho; se bater na parede,
  fica tonto por mais tempo.
- ☄️ **Salto esmagador** (longe): o círculo persegue devagar e trava antes de cair.
- 💨 **Cansado**: depois de cada padrão ele para — dano nele vale +50%. É a janela
  de punir com pesado e skill 2.
- **Fase 2** (metade da vida): rugido, chama 2 goblins, fica mais rápido, combo
  vira 4 golpes e libera o 🌀 giro devastador em área.

## Progressão

- **XP** por abate e por contrato; nível sobe vida (+12%), dano (+10%), mana e
  reduz cooldown das skills. Quem cai no contrato ganha metade do XP.
- **Contratos** no quadro: Fácil (90 ouro/60 XP), Médio (150/100, pede Nv. 2),
  Difícil (240/160, pede Nv. 4). Inimigos escalam; salário dos contratados sai
  da recompensa.
- **Reputação:** contratos vencidos sobem o rank (Bronze → Prata → Ouro →
  Diamante → Lendário), cada rank paga bônus na recompensa.
- **Ferreiro:** alterna ⚔️ armas e 🛡️ armaduras do trio até +5, custo crescente.
  Arma +15% dano por nível; armadura +vida e -8% dano recebido por nível.
- **Candidatos** acompanham o nível do general e têm talento: 💪 Forte,
  🧱 Resistente, 💨 Rápido, 🧠 Sábio.
- **Poções:** compra no poço da vila (25 ouro, até 3), usa com R / Start / 🧪,
  cura 40% do trio.
- **Conquistas** e **save** no aparelho: trio, ouro, rank, poções e contrato
  continuam ao reabrir o link; escolher classe no menu começa jogo novo.

## Classes novas e inimigos novos

- 🔮 **Mago:** ❄️ Nova de Gelo (congela/desacelera área) · ☄️ Meteoro (dano enorme em área).
- 🗡️ **Ladino:** 🧪 Lâmina Venenosa (veneno contínuo + marca) · 🌪️ Dança das
  Lâminas (área ao redor, intocável durante).
- 🐺 **Lobo:** rápido, chega junto. 🏹 **Goblin Arqueiro:** atira de longe e recua.
  🛡️ **Orc Escudeiro:** bloqueia 70% do dano frontal — bate pelas costas ou usa área.
- Contrato Difícil: ondas ganham reforço e o boss vira **Groth, o Devorador de
  Bandeiras**, mais rápido e invocando lobos na fase 2.

## Região, arte e mapa-múndi

- **Estrada da Floresta:** região 1920×1080 com câmera seguindo o general,
  estrada, rio, floresta, encontros no caminho, acampamento que cura e
  minimapa. Portão da vila → estrada → arena ao norte.
- **Arte:** capa, chapéu de mago, capuz de ladino, elmo de knight, árvores em
  camadas, rio, estrada e acampamento com fogueira.
- **Mapa-múndi (M / Select / 🗺️):** vila, floresta e arena abertas; cidades
  das 6 facções aparecem com nível pra desbloquear.
