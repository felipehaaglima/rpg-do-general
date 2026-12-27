# RPG do General — protótipo da arena

Protótipo jogável no browser para testar a ideia central:

- Você movimenta só o general.
- Dois guerreiros contratados lutam ao lado com IA simples de posicionamento.
- Cada personagem tem 2 skills; você comanda as 6 sem abrir menu.
- Skill de área entra em modo foco: o tempo desacelera, você mira, confirma com ataque e o controle volta ao general.
- 3 ondas, boss com área telegrafada, ferreiro NPC que cura, corações e anúncio fake ao morrer.

## Como rodar

Opção simples: abrir `index.html` no navegador.

Para testar no celular pela rede de casa, sirva a pasta:

```powershell
python -m http.server 5173 --bind ::
```

Ou, no Windows, dê dois cliques em `iniciar-servidor.bat`.

Depois, no celular conectado no mesmo Wi-Fi:

- IPv4 da rede local: `http://IP-DO-PC:5173`
- IPv6: `http://[SEU-IPV6]:5173`
  - Os colchetes são obrigatórios no IPv6.

Para descobrir os IPs no Windows:

```powershell
ipconfig
```

Use preferencialmente o IPv4 da rede local em casa. Se o Windows Firewall perguntar, permita só em rede privada. Feche o servidor com `Ctrl+C` quando terminar de testar.

## Controles

### Controle Xbox

- Analógico esquerdo: mover o general
- Analógico direito: mirar / mover a área da magia
- RB: ataque leve
- RT: ataque pesado/carregável
- B: toque rola, segurar corre
- A: pula
- X: interage perto do NPC; em combate, skill 1 do general
- Y: skill 2 do general
- LB + X/Y: skills do contratado 1
- LT + X/Y: skills do contratado 2
- No modo foco: RB confirma a magia, B cancela

### Teclado e mouse

- WASD/setas: mover
- Mouse: mirar
- Clique esquerdo: ataque leve
- Clique direito: ataque pesado/carregável
- Shift: toque rola, segurar corre
- Espaço: pula
- F: interage com o ferreiro
- Q/E: skills do general
- Segurar 1 + Q/E: skills do contratado 1
- Segurar 2 + Q/E: skills do contratado 2
- Enter: começa a próxima onda
- P/Esc: pausa ou cancela a mira

### Touch

- Joystick virtual à esquerda
- Botões à direita para leve, pesado, pulo, rolamento e as 6 skills
- Em skill de área, arraste na arena para posicionar e toque em “Confirmar magia”

## Estrutura

- `index.html` — tela, menu de classe, morte/corações e botões touch
- `styles.css` — layout responsivo e controles touch
- `game.js` — jogo inteiro, comentado em português
- `CONCEITO.md` — documento da ideia, facções, monetização e perguntas abertas
- `iniciar-servidor.bat` — sobe servidor local na porta 5173

## Onde mexer para balancear

No começo de `game.js`:

- `CONFIG` — velocidade do modo foco, corações iniciais e nome do boss
- `CLASSES` — vida, velocidade, dano e skills de knight/arqueiro/healer
- `SKILLS` — mana, cooldown, raio e descrição das magias
- `PARTY_RECIPES` — quem acompanha cada classe de general
- `createEnemy` — vida, dano e velocidade dos mobs/boss
- `spawnWave` — composição das 3 ondas

## Limites conhecidos do protótipo

- Arte é placeholder desenhada no Canvas, sem sprites finais.
- Companheiros usam IA simples de posicionamento e ataque básico automático.
- Anúncio e compra são fake, só para testar o fluxo de corações.
- Save, conta, inventário, contratação de verdade e mundo fora da arena ainda não existem.
