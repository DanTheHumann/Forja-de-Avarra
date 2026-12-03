# Forja de Avarra — Campanha completa (Atos I a V)

Protótipo jogável da campanha inteira do GDD de Forja de Avarra: Atos I (*O Despertar*), II (*Além das planícies*), III (*As profundezas de Avarra*), IV (*A era da magia*) e V (*O destino de Avarra*), com epílogo e pós-jogo.
Feito com React 18, TypeScript, Vite e Canvas 2D. Toda a pixel art é gerada por código, sem assets externos.

## Executar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes de lógica (vitest)
npm run build      # typecheck + build de produção
```

## Controles (PC)

| Ação | Tecla |
|---|---|
| Mover | WASD / setas |
| Mirar | Mouse |
| Atacar / usar / minerar / construir | Clique esquerdo (arco: segure e solte) |
| Rolamento (invulnerável) | Espaço |
| Interagir (Forja, baú, caverna, colheita) | E ou clique direito |
| Barra de atalhos | 1–9 / roda do mouse |
| Inventário + fabricação | I (ou Tab) |
| Mapa / Bestiário e objetivos | M / B |
| Modo de testes | F1 |

**Celular/tablet:** joystick virtual à esquerda; ⚔ ataca (segure para arco e maça; a mira é automática no inimigo mais próximo), ↻ rola, E interage; 🎒 abre o inventário. Toque nos atalhos para trocar de item.

## O que existe no slice

- **Mundo procedural determinístico** em chunks de 32×32 (planícies, Floresta Esmeralda, rios, lagos, áreas rochosas, ruínas) com alterações persistentes.
- **Cavernas** em uma segunda camada, com escavação livre, minérios (carvão, cobre e ferro mais longe da origem), baús antigos e linha de visão: não se enxerga através das paredes.
- **Ciclo de dia e noite** com iluminação dinâmica (tochas, Forja, Nexus).
- **Combate com as 6 armas do GDD**: espada (arco multialvo), lança (estocada longa), arco (carga + flechas), rapieira (estocada rápida, um alvo), chakram (atravessa e retorna) e maça com corrente (gira por contato e é lançada); rolamento com i-frames, recuo, críticos e efeitos (veneno, sangramento, teia, regeneração, força).
- **Criaturas com IA própria**: Goblin (cerca o alvo e pode largar a arma que usava), Arqueiro Goblin (mantém distância), Lobo (matilha que circula e dá botes à noite), Aranha (salto com veneno), Escaravelho (encouraçado) e Ovelhaca (passiva, foge).
- **Equipamentos**: material × raridade × modificador (afixos estilo Terraria, filtrados por categoria e com pesos por raridade), durabilidade, reparo, reforja e reciclagem.
- **Essências**: Ovelhaca (espada não letal), Aranha (teia no arco), Escaravelho (picareta mais forte) e Lobo (sangramento).
- **Forja e Nexus**: reativação, raio de influência (regenera a vida e alimenta as torres), bigorna para equipamentos de cobre e ferro.
- **Armaduras e acessórios**: 1 espaço de armadura (couro leve, cobre intermediária, ferro pesada — defesa reduz o dano proporcionalmente) e 2 de acessório (botas, amuleto de regeneração, lanterna, anel magnético, amuleto antídoto).
- **Áudio procedural** (WebAudio, sem arquivos): efeitos para golpes, mineração, coleta, fabricação, Nexus e hordas; música ambiente generativa que muda entre dia, noite, caverna e combate. Botão 🔊 para silenciar.
- **Controles touch** com mira automática, além de teclado e mouse.
- **Construção** em grade com pré-visualização, **agricultura** (arar, plantar, irrigar e colher trigo e baga-lunar), **baús**, **fornalha**.
- **Defesa**: hordas noturnas sinalizadas com antecedência, barricadas e torres de flechas. Um Nexus derrotado fica enfraquecido até o amanhecer, sem perda permanente.
- **Morte**: o jogador renasce na Forja, e metade dos recursos carregados fica num saco recuperável.
- **UI**: HUD, inventário (busca, ordenação, dividir pilhas, favoritos, lixeira, comparação no tooltip), fabricação (1 / 5 / máx / quantidade personalizada), painel da Forja, bestiário progressivo, minimapa e mapa.
- **Salvamento** versionado em localStorage (v7, com migrações v1 → … → v7; inclui animais domesticados, chefes derrotados, registros, focos, altares, âncora e o estado da campanha) e salvamento automático a cada 60 s.
- **Modo de testes (F1)**: gerar itens e criaturas, teleportar, mudar a hora, desligar a iluminação, mostrar hitboxes, ver FPS, reativar a Forja, simular uma invasão, revelar o mapa e ver a distribuição de modificadores.

## Ato II — Além das planícies

Começa depois de reativar a Forja e repelir a primeira invasão.

- **Pecuária**: domestique a Ovelhaca (trigo) e a Cocatriz (sementes) clicando nelas com a comida na mão. Animais alimentados produzem lã, leite ou ovos. Dois animais alimentados perto um do outro geram um filhote, e a reprodução pode gerar essências. Os animais ficam perto de onde foram alimentados; use cercas para contê-los.
- **Cavernas Intermediárias**: uma passagem antiga leva da primeira caverna até uma fenda. A camada profunda é rica em ferro e geodos arcanos e abriga o **Golem de Pedra**, que golpeia o chão em área com aviso visual.
- **Novas essências**: Cocatriz (espada/rapieira petrificam) e Golem (maça com mais impacto).
- **Guardião do Nexus**: forje o Selo do Guardião e ofereça-o à Forja. O chefe golpeia em área, investe e dispara anéis de energia. Em 66% e 33% de vida ele ergue um escudo sustentado por três núcleos; destruí-los o deixa atordoado e vulnerável. Se o jogador cair, o selo é devolvido.
- **Forja Desperta (nível 2)**: o Coração do Guardião amplia a influência do Nexus (raio 8 → 13) e libera as **máquinas**:
  - Irrigador: mantém o solo arado irrigado.
  - Coletor: recolhe itens soltos para um baú adjacente.
  - Alimentador: alimenta os animais usando um baú adjacente.
  - Fundidor Rúnico: funde minério do baú à esquerda e entrega lingotes no baú à direita.

  Cada máquina mostra uma luz de status: verde trabalhando, âmbar aguardando, vermelha sem energia.

## Ato III — As profundezas de Avarra

Começa depois de derrotar o Guardião e evoluir a Forja.

- **Cavernas Profundas** (4ª camada): a passagem antiga continua pelas Cavernas Intermediárias até uma fenda. Lá embaixo há lava, prata (exige picareta de ferro), gemas, Salamandras (cospem fogo e causam queimadura) e Esqueletos armados.
- **Ruínas Enterradas e Registros**: salas ancestrais com baús e inscrições. Seis registros contam a história da civilização de Avarra e do Colapso; ficam no Bestiário (B).
- **Prata — afinidade mágica**: armas, ferramentas e armadura de prata. As essências ficam 50% mais potentes, e o dano contra construtos e mortos-vivos sobe 15%.
- **Essências raras**: Salamandra (queimadura, compatível com quase todas as armas) e Matriarca (flechas atravessam e enredam).
- **Automação intermediária**:
  - Extrator: ao lado de uma rocha, extrai pedra ou cobre sem quebrá-la.
  - Transportadores: esteiras direcionais que levam itens até baús. A direção segue a mira; clicar numa esteira com outra na mão a gira.
  - Combinados com o Fundidor Rúnico, formam linhas de produção.
- **Chefe regional (opcional) — Matriarca das Teias**: desperta ao entrar no ninho nas Cavernas Intermediárias. Dispara rajadas de teia, salta sobre a presa e chama filhotes. Volta 3 dias depois de derrotada.
- **Titã das Profundezas**: desperta na arena ancestral. As placas minerais absorvem 80% do dano até serem quebradas, e ele as regenera uma vez na metade da vida. Ataques:
  - ondas de impacto em anel (role através delas);
  - desmoronamentos telegrafados que destroem os pilares da arena;
  - golpes em área.
- **Forja Arcana (nível 3)**: o Núcleo do Titã amplia o Nexus (raio 16) e libera joias especializadas — Anel de Rubi (+12% de dano), Anel de Safira (+8% de crítico) e Amuleto Ancestral (rolamento mais rápido, imune a queimadura).
- **Farinha de osso**: acelera plantações.

## Ato IV — A era da magia

Começa depois de derrotar o Titã e levar a Forja ao nível 3.

- **Floresta de Cristal** (a leste; há um bosque garantido): árvores e aglomerados de cristal dão **cristais mágicos** (os aglomerados exigem picareta de prata).
- **Mithril** nas Cavernas Profundas (exige picareta de prata): o material mais forte, leve e rápido, com armas, ferramentas e armadura.
- **Forja Etérea (nível 4)**: ritual com 12 cristais, 6 lingotes de mithril e 10 de pó arcano. Raio do Nexus 20.
- **Torres elementais**:
  - Fogo: incendeia.
  - Gelo: deixa os inimigos lentos.
  - Raios: descarga que salta entre até 3 inimigos.
- **Automação avançada**:
  - Armazém Rúnico: a fabricação perto da Forja passa a usar também os baús dentro do Nexus.
  - Colheitadeira: colhe, replanta e entrega numa esteira ou num baú.
  - O Fundidor agora funde também prata e mithril.
- **Terras Corrompidas** (ao sul): o solo corrompido impede a regeneração e drena vida; o **Amuleto Purificador** protege. Lobos Corrompidos e Espectros (atravessam paredes) surgem dos **Focos de Corrupção** — destrua 3 para purificar a terra ao redor deles.
- **Equipamentos especiais** (com fragmentos corrompidos):
  - Lâmina Cristalina: dispara estilhaços a cada golpe.
  - Arco Prismático: três flechas pelo preço de uma.
  - Chakram da Tempestade: raio encadeado a cada acerto.
- **Chefe opcional — Cavaleiro Esquecido**: na fortaleza das Terras Corrompidas. A guarda bloqueia golpes frontais; ataque nas janelas depois dos combos dele ou role para as costas. Se a guarda for testada três vezes, ele revida. A **Essência do Cavaleiro** dá contra-ataque: o primeiro golpe depois de um rolamento é crítico e causa dano dobrado.

## Ato V — O destino de Avarra

Começa depois de purificar 3 Focos de Corrupção e despertar a Forja Etérea.

- **Altares Ancestrais e Provações**: três altares guardam os **artefatos antigos**:
  - na Floresta de Cristal;
  - na arena do Titã;
  - no oeste das Terras Corrompidas.

  Ative um altar para enfrentar três ondas de guardiões (cair ou se afastar interrompe a Provação). Cada Provação concede um artefato e uma **essência extraordinária**:
  - **Fênix**: os golpes restauram vida.
  - **Dragão**: fogo, gelo e raios.
  - **Vazio**: ignora a defesa e atravessa escudos e placas.
- **Âncora do Nexus**: viagem rápida entre a âncora e a Forja.
- **Forja Primordial (nível 5)**: os três artefatos liberam o material **primordial** (equipamentos finais e armadura), a **Chave do Santuário** e o raio do Nexus 26.
- **Santuário de Avarra** (extremo sul, além das Terras Corrompidas): portão selado que só a Chave abre. Lá dentro está o último registro, *A Origem do Colapso*.
- **Soberano da Corrupção** — chefe final em três fases:
  1. Orbes teleguiados, feixes giratórios, invocação de criaturas e teleporte.
  2. A arena é corrompida por poças de energia e um escudo é sustentado por quatro Pilares.
  3. O Colapso: ondas de impacto duplas e desmoronamentos periódicos.
- **Epílogo**: ao vencer, um painel encerra a campanha com estatísticas da jornada e o registro final. O Soberano deixa a **Coroa do Soberano**.

## Pós-jogo

- **Ecos dos Chefes** (painel da Forja): versões fortalecidas (vida ×1,8, dano ×1,4) de todos os chefes derrotados, com recompensas.
- Objetivos extras: bestiário completo, todos os registros e 10 focos purificados.
- O mundo continua aberto para explorar, construir e automatizar.

## Fora do escopo

Distribuidor e filtro de automação, os biomas restantes do GDD (pântano, deserto, cordilheira, terras vulcânicas), os demais chefes opcionais da lista do GDD (Rei Goblin, Ent Ancestral, Basilisco, Verme, Dragão da Geada etc.) e a Essência de Grifo.

## Publicar como página única

`npm run build` e depois embutir `dist/assets/*.js` e `*.css` em um único HTML (`artifact/forja-de-avarra.html`).

## Direção artística (Estilo 4) — em transição

A arte está migrando para a direção do *Concept Board — Estilo 4* (pixel art medieval quente, contornos seletivos, luz de cima e da esquerda). Tudo continua gerado por código em Canvas 2D.

- `src/render/art/palette.ts` — paleta oficial: rampas de 5 tons por material, contorno (`INK`), direção da luz, sombras.
- `src/render/art/pixel.ts` — `PixelGrid`: primitivas (retângulo, linha, elipse com luz, polígono, matriz de caracteres), contorno seletivo, luz de borda, sombra de contato e pontilhado ordenado.
- `src/render/art/cache.ts` — cache de sprites: cada sprite é desenhado uma vez e reaproveitado como canvas.
- `src/render/art/anim.ts` / `shadow.ts` — proporções, velocidades e quadros de animação; sombra projetada em pixel.
- `src/render/art/sprites/` — sprites já migrados: Daniel, Ovelhaca, Cocatriz, Goblin, Árvore, Pedra, Grama, Forja e Nexus.
- **Galeria**: modo de testes (F1) → *Galeria de arte*: sprites lado a lado, em todas as direções, animações e escalas, uma cena de amostra e a paleta.

## Estrutura

```
src/engine   loop-agnóstico: RNG, ruído, colisão, input
src/content  dados: tiles, itens, modificadores, essências, criaturas, receitas, loot
src/world    geração procedural e gerenciamento de chunks
src/game     regras: jogo, IA, equipamento, inventário, fabricação, save
src/render   sprites procedurais e renderizador Canvas (render/art: nova direção artística)
src/ui       React: HUD, painéis, modo de testes
tests/       vitest
```
