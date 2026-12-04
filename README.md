# TecTecTec — O Macaco Infinito

Jogo de digitação web com visual 8 bits. Mistura o texto corrido do
[monkeytype](https://monkeytype.com/) com o combate do [ZType](https://zty.pe/).
Tema: o **Teorema do Macaco Infinito**. Um macaco digitando ao acaso por tempo infinito
acaba escrevendo qualquer texto. Aqui o macaco é você, e ele não tem tempo infinito.

## Como se joga

- O texto inteiro aparece na página (3 linhas) e é digitado em sequência. O espaço passa para a próxima palavra. O ponto ou a vírgula no fim da palavra entram sozinhos ao digitar a última letra.
- Cada palavra certa vira um tiro contra os borrões de tinta que descem até o macaco. O dano é igual ao número de letras, e o combo multiplica esse valor (×1,5 com 10 palavras, ×2 com 25).
- Letra errada fica vermelha, e o Backspace corrige. Uma palavra fechada com erro não atira e zera o combo, mas dá para voltar nela com Backspace e corrigir.
- Borrões vermelhos (atiradores) jogam tinta no texto (sempre numa das 3 palavras seguintes). A palavra atingida ganha um pavio: se for digitada certa a tempo, é desarmada; se não, explode e tira vida.
- Cada onda tem um orçamento de pontos que compra os borrões (o carimbo é o mais caro e raro). A cada 4 ondas vem uma onda forte, seguida de uma mais leve; entre as ondas há alguns segundos de respiro (nele, cada palavra certa paga um bônus sorteado), e um tipo novo sempre aparece sozinho primeiro. A traça surge logo na onda 2 (na onda 1 no difícil).
- Borrões especiais aparecem com as ondas:
- Respingo (verde): ao morrer, estoura em 3 gotinhas rápidas.
- Carimbo (cinza, quadrado): tem 3 camadas de papel; cada tiro tira uma camada, seja qual for o tamanho da palavra, e só depois a vida cai.
- Traça (marrom, com antenas): joga traças no texto que espelham uma palavra à frente ("macaco" vira "ocacam"); digite como está escrito. O escudo desfaz.
- Corretivo (branco): enquanto estiver vivo, só a palavra atual e a próxima ficam legíveis.
- Os inimigos aparecem perto do texto, para não precisar tirar o olho da página. Acima da palavra atual fica a vida (ou as camadas) do próximo alvo, que também ganha uma mira amarela. A borda de cima da página funciona como radar: cada inimigo tem um marcador que cresce conforme ele se aproxima. Quando um borrão chega perto, a moldura pisca em vermelho do lado de onde ele vem e toca um bip que acelera. A primeira vez que cada tipo de borrão aparece, um aviso explica o que ele faz.
- Palavras coloridas pagam bônus se forem digitadas sem erro: rosa = auto-completar (TAB), azul = escudo (ENTER), verde = +2 blocos de vida.
- Na sobrevivência a vida é contada em blocos (12 / 10 / 8 por dificuldade, com meio bloco). Fechar uma palavra errada custa ½ bloco (1 no difícil); errar a letra e corrigir antes do espaço não custa nada. Borrão que chega: 2 blocos. Tinta que explode: 1 (1,5 no difícil). Cada capítulo concluído cura 1 bloco.
- A sobrevivência não tem fim: acaba quando a vida chega a zero (ou em PAUSA › ENCERRAR). Ao fim de cada onda há um relatório. Por padrão (modo INTELIGENTE) o jogo só congela nas ondas que valem a leitura (onda forte, nota S ou C, melhor WPM da rodada) e mostra o cartão "ONDA N CONCLUÍDA" com a nota da onda (S/A/B/C), o WPM, a precisão e a vida perdida naquela onda (com seta comparando com a onda anterior) e o total da rodada. A próxima onda só começa quando você aperta ESPAÇO (ou toca na tela); o relógio fica parado, então ler não piora o WPM. Nas outras ondas aparece só uma faixa rápida (nota, WPM, precisão, vida) que some sozinha. Em OPÇÕES › RELATÓRIO DA ONDA dá para escolher SEMPRE ESPERAR ou AUTOMÁTICO (nunca para). Na tela final, o gráfico "ONDA A ONDA" mostra o WPM de cada onda na cor da nota.
- Os textos são trechos curtos e originais sobre o macaco escritor (`ScriptableObjects/textos.js`). Cada trecho é um capítulo.

## Menu

**JOGAR** em destaque, **MEU TEXTO** e **COMO JOGAR**; embaixo, pequenos, o selo de nível (abre
ESCRITOR), **OPÇÕES** e o recorde. OPÇÕES tem abas **ÁUDIO / JOGO / DADOS**, com linhas
"RÓTULO ◀ VALOR ▶" (←/→ mudam o valor); apagar dados fica separado, em vermelho, com dupla
confirmação. A pausa permite ajustar música e efeitos sem sair da partida.

## Onboarding

- **Tutorial na primeira partida** (`ScriptableObjects/tutorial.js`): 3 cartões grandes com holofote
  no alvo (digite e aperte espaço → cada palavra é um tiro → agora vêm as ondas). As ondas esperam
  e não há dano. Dá para pular pela pausa e ligar de novo no manual.
- **Dicas na hora** (`ScriptableObjects/dicas.js`): aparecem uma única vez, quando a situação
  acontece. Podem ser desligadas ou revistas em OPÇÕES.
- **Manual** em OPÇÕES › COMO JOGAR: controles, almanaque de inimigos (os não encontrados ficam
  "???") e bônus.

## Meu texto

Jogue com qualquer texto (inspirado no modo custom do monkeytype e no "type your own text" do ZType):

- Cole, escreva ou importe um `.txt`. Cada parágrafo vira um capítulo.
- O texto fica em minúsculas; aspas e travessões tipográficos viram os do teclado; o que não dá para digitar (emoji, símbolos) é removido, e a tela avisa o quê. No teclado US os acentos e o ç também saem.
- FIM DO TEXTO: ENCERRAR (terminar é vitória, "MANUSCRITO CONCLUÍDO!") ou REPETIR.
- Funciona na sobrevivência e no zen. Conta XP e entra no histórico de WPM, mas não conta para o recorde nem para a biblioteca.
- Até 10 textos salvos no navegador; o rascunho é guardado sozinho.

## Som

Tudo sintetizado em tempo real com WebAudio (sem arquivos de áudio), com uma pegada osu!:

- **Mixer**: efeitos e música em barramentos separados, com compressor no fim (nada estoura) e filtro na música (abafa na pausa e no dano).
- **Efeitos no tom da música** (Lá menor pentatônico). Cada palavra certa é um "hitsound" cuja nota **sobe na escala com o combo**; combo 10 e 25 tocam um "finish"; perder um combo grande toca o "combo break".
- **Um som por acontecimento**: cada borrão tem timbre próprio ao chegar e ao morrer; cada bônus, ataque e tipo de dano soa diferente; com a vida baixa, bate um coração.
- **Tecla variada, erro consistente**: o "tic" da tecla varia um pouco de altura e volume (não cansa); erro, dano e perigo soam sempre iguais (dá para reconhecer sem olhar).
- **Música procedural e adaptativa** (`Audio/musica.js`): menu calmo a 92 BPM; no jogo, 128 BPM com camadas que entram conforme a intensidade (pad e baixo → bumbo e chimbal → palma e arpejo com combo 10+ → melodia e pad pulsando com combo 25+ ou onda forte). As camadas trocam sempre no início do compasso.
- **OPÇÕES**: SOM (mudo geral), MÚSICA e EFEITOS (0 a 100%).

Referências: variação contra a fadiga de repetição (A Sound Effect; SFX Engine), consistência nos sons que informam (Audiokinetic), agendamento antecipado de notas ("A tale of two clocks", web.dev).

## Efeitos visuais

Tremor proporcional ao golpe (só no combate: a página do texto não treme), micropausa do combate nos golpes
fortes, rastro nos tiros, respingos de tinta, anéis de choque e confete nos marcos. Em OPÇÕES › JOGO ou na pausa,
**EFEITOS VISUAIS** escolhe NORMAL, REDUZIDA ou DESLIGADA; sem escolha, segue o "reduzir movimento" do sistema.

## Progressão

Entre partidas o macaco evolui como escritor (`ScriptableObjects/progressao.js`):

- XP por partida: 1 por palavra certa, 25 por capítulo e 10 por onda alcançada (só na sobrevivência). Multiplicador: fácil ×1, normal ×1,25, difícil ×1,5, zen ×0,75.
- Cada nível custa `100 + 60 × (nível − 1)` XP. Os títulos vão de APRENDIZ a SHAKESPEARE (nível 20).
- Cada capítulo novo na biblioteca libera um item da COLEÇÃO, alternando: 15 skins do macaco (de terno, samurai, astronauta, gorila...) nos ímpares e 15 visuais da máquina (antiga, teclado gamer, piano, nave...) nos pares. Subir de nível libera as cores da máquina. Escolha em ESCRITOR › COLEÇÃO.
- Comando: na COLEÇÃO, segure **L** (ou o título, no celular) por 3 segundos para liberar todos os visuais sem fazer os capítulos. Repetir desfaz; capítulos e XP não mudam.
- A BIBLIOTECA (dentro de ESCRITOR) guarda os capítulos que você já concluiu, para reler.
- A tela de resultados mostra a XP ganha, a barra de nível, o que foi desbloqueado e um gráfico do WPM das últimas 20 partidas.
- Tudo fica no navegador (localStorage). Para zerar, use OPÇÕES › APAGAR PROGRESSO.

Referências de design: monkeytype (texto, cursor, erros), ZType e The Typing of the Dead
(digitar é atirar), The Textorcist (digitar um texto inteiro sob ataque; aqui os ataques
chegam *dentro* do texto para o jogador não precisar dividir a atenção).

## Como rodar

Sem build e sem dependências. Duas opções:

1. Abrir o `index.html` direto no navegador; ou
2. Rodar o servidor local (Node) e acessar http://localhost:8080:

```bash
node servidor.js
```

Para usar os atalhos de teste (teclas 1, 2 e 3 ativam os bônus; 4, 5, 6 e 7 criam respingo, carimbo, traça e corretivo), acesse `?debug`.

## Estrutura

Segue a organização usual de projetos de jogos (estilo Unity/Godot): tudo o que é do jogo
fica em `_Project/`, separado por tipo de asset. Como é um jogo web sem engine, os "assets"
também são código: a pixel art é uma matriz de caracteres e os sons são sintetizados.
A regra é: **pastas de assets descrevem o jogo; `Scripts/` executa.**

```
index.html                  ponto de entrada: todas as telas (<section class="tela">)
servidor.js                 servidor estático de desenvolvimento
_Project/
  Animations/
    macaco.js               poses do macaco (dano, combo, bônus, derrota...)
  Audio/
    efeitos.js              efeitos sonoros (hitsounds no tom da música, combo, dano...)
    musica.js               música procedural adaptativa (sequenciador + camadas por intensidade)
  Fonts/
    PressStart2P-Regular.ttf  fonte pixel (local, funciona sem internet)
    OFL.txt                 licença da fonte (SIL Open Font License)
  Materials/                (vazia) shaders/efeitos de tela, se surgirem
  Prefabs/
    entidades.js            objetos do jogo: Inimigo (borrão e seus tipos), Tiro, Gota (tinta ou traça), Particula
  ScriptableObjects/
    config.js               cores, modos, dificuldades e constantes
    textos.js               trechos (capítulos) que o jogador digita
    bonus.js                definições dos bônus (nome, duração, efeito)
    progressao.js           XP, níveis, títulos e regras de desbloqueio
    tutorial.js             os 3 passos do tutorial da 1ª partida
    dicas.js                dicas na hora e textos do almanaque do manual
  Scripts/
    main.js                 liga telas, botões, teclado (físico e virtual) e o jogo
    nucleo/                 serviços genéricos
      telas.js              gerenciador de telas (navegação)
      audio.js              sintetizador WebAudio
      armazenamento.js      recordes, preferências e progresso (localStorage)
      texto.js              utilitários (normalizar acentos, formatar tempo)
      mola.js               transições suaves (mola)
    jogo/
      jogo.js               loop, ondas, combate, pontuação e render
      borroes.js            desenha os borrões e a morte de cada tipo
      pagina.js             texto corrido estilo monkeytype (digitação, cursor, palavras especiais)
      macaco.js             anima o macaco (mãos, corpo, rosto, máquina) com molas
      sprites.js            desenha a cena (macaco, máquina, papel)
      bonus.js              ativa, conta o tempo e expira bônus
    ui/
      menu-macaco.js        animação do macaco no menu
      meu-texto.js          tela MEU TEXTO (colar/importar/salvar texto próprio)
  Sprites/
    macaco.js               pixel art do macaco (matriz + paleta + expressões)
    skins.js                as 15 skins do macaco
    maquinas.js             os visuais da máquina
  UI/
    style.css               visual 8 bits das telas (paleta PICO-8)
Addons/                     (vazia) código de terceiros, se algum for adicionado
Docs/
  fluxo-telas.md            fluxo de navegação, wireframes e regras
  Apresentacoes/            slides das entregas semanais
```

Pastas vazias levam um `.gitkeep` para existirem no Git.

## Arquitetura do código

Padrões clássicos de programação de jogos (*Game Programming Patterns*, Robert Nystrom):

- **Game Loop**: `jogo.js` separa `_atualizar(dt)` (lógica) de `_desenhar()` (render) a cada quadro.
- **Máquina de estados**: telas (menu → modo → jogo → resultados) e partida
  (contagem → jogando ⇄ pausado → derrota → fim).
- **Entidades/Prefabs**: `Inimigo`, `Tiro`, `Gota` e `Particula` com `atualizar(dt)` próprio.
- **Orientação a dados**: dificuldades, textos e bônus são tabelas em `ScriptableObjects/`.
- **Eventos**: o jogo avisa a interface (`aoAtualizarHud`, `aoFim`) sem conhecer o HTML.

## Cronograma

- [x] **Semana 1**: planejamento e design (regras, pontuação, métricas, tecnologias)
- [x] **Semana 2**: protótipo das telas, fluxo de navegação, menu, tela de jogo e resultados
- [ ] Próximas semanas: sorteio de bônus durante a partida (inclusive negativos), textos personalizados, polimento de sons e efeitos
