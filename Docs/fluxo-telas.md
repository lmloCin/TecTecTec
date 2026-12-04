# TecTecTec — Protótipo de telas e fluxo de navegação (Semana 2)

## Fluxo de navegação

```mermaid
flowchart TD
    M[Menu inicial] -->|JOGAR| MO[Escolha do modo]
    M -->|MEU TEXTO| MT[Meu texto: colar, importar .txt, salvar]
    M -->|COMO JOGAR| CJ[Manual: controles, inimigos, bônus]
    M -->|OPÇÕES pequeno| OP[Opções: abas ÁUDIO / JOGO / DADOS]
    M -->|selo NÍVEL · TÍTULO| ES[Escritor: nível, visual]
    ES -->|BIBLIOTECA| BI[Biblioteca de capítulos]
    BI -->|VOLTAR / ESC| ES
    ES -->|VOLTAR / ESC| M
    CJ -->|VOLTAR / ESC| M


    MT -->|JOGAR COM ESTE TEXTO| MO
    MT -->|VOLTAR / ESC| M

    MO -->|SOBREVIVÊNCIA| DI[Dificuldade]
    MO -->|ZEN| J[Tela de jogo]
    DI -->|FÁCIL / NORMAL / DIFÍCIL| J

    J -->|ESC / trocar de janela| P[Pausa]
    P -->|CONTINUAR / ESC| J
    P -->|ENCERRAR PARTIDA| R[Resultados]
    P -->|MENU PRINCIPAL| M
    J -->|vida chegou a 0| R
    J -->|terminou o texto do jogador| R

    R -->|JOGAR DE NOVO| J
    R -->|MENU / ESC| M
    R -.->|VER ESCRITOR, se desbloqueou algo| ES

    OP -->|VOLTAR / ESC| M
    MO -->|VOLTAR / ESC: menu ou Meu texto| M
    DI -->|VOLTAR / ESC| MO
```

O menu principal segue o padrão "uma ação primária dominante": JOGAR em destaque, MEU TEXTO e
COMO JOGAR como secundárias. Utilidades ficam pequenas embaixo: o selo de perfil
("NÍVEL 7 · CRONISTA ›", abre ESCRITOR), OPÇÕES (com engrenagem) e o recorde.

OPÇÕES é dividida em 3 abas de nome simples: **ÁUDIO** (som, música, efeitos, testar som),
**JOGO** (teclado, relatório da onda, dicas, rever dicas, ver tutorial) e **DADOS** (apagar
recordes/progresso, em vermelho, separados e com dupla confirmação). Cada ajuste é uma linha
"RÓTULO ◀ VALOR ▶": ↑/↓ escolhem a linha, ←/→ mudam o valor (←/→ numa aba troca de aba).
A pausa também tem MÚSICA e EFEITOS, para ajustar sem sair da partida.
Referências: Apple "Designing for games" (ação primária), Bugnet e Game Developer (settings em
categorias, volume no pause), Toptal "Settings UX", diretrizes de acessibilidade do Xbox.

## Onboarding (aprender jogando)

Em vez de uma lista de regras, três camadas:

1. **Tutorial dentro da primeira partida** (3 cartões, uns 10 s; PULAR TUTORIAL na pausa): as ondas
   esperam. Cada cartão é grande e fica logo acima da página, com um holofote: a tela escurece e só
   o alvo fica aceso (a palavra atual, depois o borrão). Os passos são "digite a palavra e aperte
   espaço", "cada palavra certa vira um tiro" e "agora vêm as ondas". Sem dano durante o tutorial.
   Optamos por integrar em vez de um treino separado: em jogos simples, tutoriais separados quase
   não mudam o engajamento, e ensinar no contexto funciona melhor (Andersen et al., CHI 2012, com
   mais de 45 mil jogadores). Fases de tutorial à parte tendem a quebrar a imersão.
2. **Dicas na hora**: na primeira vez que algo acontece (erro, palavra errada, combo 10, tinta,
   traça, corretivo, carimbo, vida baixa, bônus), aparece uma pill "DICA" em destaque no topo da
   página, com um som, uma única vez. Ensinam o resto do jogo no momento em que importa. OPÇÕES tem DICAS ligadas/desligadas e REVER DICAS.
3. **Manual** (OPÇÕES › COMO JOGAR): abas CONTROLES (teclas desenhadas), INIMIGOS (almanaque com
   sprite e uma linha; os ainda não encontrados aparecem como "???") e BÔNUS, e o botão
   VER TUTORIAL DE NOVO (volta na próxima partida).

Referências: "Text-Based Game Tutorials Don't Work" (GDevelop), Roblox Creator Docs
("Onboarding techniques"), Apple ("Onboarding for Games") e o Almanaque do Plants vs. Zombies.

ESCRITOR tem COLEÇÃO (skins do macaco e visuais da máquina; os travados aparecem em silhueta, com o
número de capítulos que falta) e BIBLIOTECA.

Resultados também mostram o progresso do escritor: XP ganha, barra de nível, desbloqueios,
novos capítulos na biblioteca e o gráfico de WPM das últimas 20 partidas.

Toda a navegação funciona **só com o teclado** (setas + Enter + Esc), já que o jogador
está com as mãos no teclado o tempo todo. O mouse também funciona.

## Wireframes

```
MENU INICIAL                         ESCOLHA DO MODO / DIFICULDADE
+----------------------------------+ +----------------------------------+
|           TECTECTEC              | |         ESCOLHA O MODO           |
|  O TEOREMA DO MACACO INFINITO    | |                                  |
|                                  | |   [ SOBREVIVÊNCIA          ]     |
|        (macaco digitando)        | |     barra de vida...             |
|                                  | |   [ ZEN                    ]     |
|        [ JOGAR        ]          | |     infinito, sem vida           |
|        [ COMO JOGAR   ]          | |   [ VOLTAR                 ]     |
|        [ OPÇÕES       ]          | |                                  |
|        [ TEXTOS (breve)]         | |                                  |
|          RECORDE 1234            | |                                  |
+----------------------------------+ +----------------------------------+

TELA DE JOGO                         RESULTADOS
+----------------------------------+ +----------------------------------+
| MODO  PONTOS  ONDA  COMBO WPM VIDA| |        FIM DE JOGO               |
+----------------------------------+ |   SOBREVIVÊNCIA · NORMAL          |
|   (borrão)        (borrão verm.) | |        NOVO RECORDE!             |
|        "palavra" <- tiro         | | [PONTOS][ONDA][PALAVRAS][WPM]    |
|          (macaco/máquina)        | | [PRECISÃO][COMBO][TEMPO][RECORDE]|
|+--------------------------------+| | +------------------------------+ |
||no primeiro dia, deram ao ma|caco|| | | O MANUSCRITO DO MACACO       | |
||uma máquina de escrever, um ...  || | | no primeiro dia, deram ...   | |
+----------------------------------+ | | chance: 1 em 10^42           | |
| bônus ativos            ESC pausa| | +------------------------------+ |
+----------------------------------+ | [JOGAR DE NOVO]  [MENU]          |
                                     +----------------------------------+
```

## Regras implementadas

| Regra | Como está hoje |
|---|---|
| Texto corrido | A página mostra 3 linhas do texto (estilo monkeytype). O jogador digita em sequência; Espaço fecha a palavra e passa para a próxima |
| Erros | Letra errada fica vermelha e o cursor segue; letras além do fim viram "extras". Backspace corrige (e volta para a palavra anterior se ela foi fechada errada); Ctrl+Backspace apaga a palavra atual |
| Tiro | Palavra fechada certa dispara contra o borrão mais perto do macaco. Dano = letras × multiplicador do combo (×1,5 com 10, ×2 com 25) |
| Palavra errada | Fechada com erro: não atira, zera o combo e fica sublinhada em vermelho |
| Borrões | Inimigos sem texto, com vida (barrinha). Descem até o macaco; cada tiro os empurra para trás |
| Atiradores | Borrões vermelhos jogam uma gota de tinta numa palavra entre as 3 seguintes ao cursor. Ela pisca e ganha um pavio: digitar certo desarma (+50); errar ou deixar o pavio acabar explode |
| Respingo | Borrão verde: ao morrer, estoura em 3 gotinhas rápidas (vida 2) |
| Carimbo | Borrão cinza quadrado com 3 camadas: cada tiro tira uma camada (qualquer dano), depois a vida cai |
| Traça | Borrão marrom com antenas: lança traças que espelham uma palavra à frente; digita-se como está escrito. O escudo desfaz |
| Corretivo | Borrão branco: enquanto vivo, só a palavra atual e a próxima ficam legíveis (as outras viram blocos) |
| Contexto na página | Etiqueta acima da palavra atual com a vida/camadas do próximo alvo (mira amarela nele); radar na borda de cima da página (um marcador por inimigo, cresce com a proximidade); moldura pulsa em vermelho do lado do perigo + bip que acelera; aviso "NOVO: ..." na primeira aparição de cada tipo |
| Textos | Trechos curtos e originais (`textos.js`), embaralhados e encadeados. Cada trecho é um capítulo (+200 ao concluir) |
| Bônus | Palavras coloridas no texto, uma por vez: rosa = AUTO-COMPLETAR (TAB termina a palavra com 2+ letras certas), azul = ESCUDO (ENTER empurra os borrões e apaga a tinta), verde = VIDA (+2 blocos). Erro dentro dela perde o prêmio. No celular, tocar nos chips TAB e ESCUDO do rodapé usa o bônus sem fechar o teclado. Com a vida cheia, o bônus de vida não aparece |
| Teclado | ABNT2 traz o texto com acentos e ç; US traz tudo sem acento ("coração" → "coracao") |
| Ondas | Cada onda tem um orçamento de pontos (`base + porOnda × (onda − 1)`) gasto em borrões: comum 1, respingo 1,5, traça 1,5, atirador 2, grande 2, corretivo 3, carimbo 5. A cada 4 ondas vem uma ONDA FORTE (orçamento ×1,35), e a seguinte é mais leve (×0,85). Um tipo novo entra sozinho na onda em que é liberado. Há um limite de borrões na tela ao mesmo tempo e alguns segundos de respiro entre as ondas |
| Sobrevivência | Vida em **blocos** (como corações, com meio bloco): 12 / 10 / 8 por dificuldade. Perde vida quando **fecha uma palavra errada** (½ bloco; 1 no difícil), quando um borrão chega ao macaco (2) e quando a tinta explode (1; 1,5 no difícil). Errar uma letra e corrigir antes do espaço não custa vida. Cura: palavra verde (+2) e capítulo concluído (+1). No HUD, os blocos piscam em vermelho ao perder e em amarelo ao ganhar, e pulsam com 3 ou menos |
| Zen | Sem vida; só encerra pelo menu de pausa |
| Som | Música calma no menu e adaptativa no jogo (camadas por intensidade: onda, combo 10+, combo 25+/onda forte). Pausa abafa a música; dano abafa e abaixa por um instante; derrota faz a música sumir. OPÇÕES: SOM, MÚSICA e EFEITOS (0–100%) |
| Fim de onda | Modo INTELIGENTE (padrão): o jogo só congela nas ondas que valem a leitura — onda forte, nota S ou C, melhor WPM da rodada (o cartão diz o motivo); nas outras, uma faixa compacta aparece no respiro e some sozinha. OPÇÕES › RELATÓRIO DA ONDA: INTELIGENTE / SEMPRE ESPERAR / AUTOMÁTICO. Quando congela (relógio parado), um cartão no alto da tela mostra "ONDA N CONCLUÍDA": nota (S = precisão ≥ 98% e sem dano; A = ≥ 95% e até 1 bloco; B = ≥ 90%; C = abaixo), WPM, precisão e vida perdida da onda, com seta ▲/▼ em relação à onda anterior, e o total da rodada. A próxima onda começa no ESPAÇO (ou toque), ignorado nos primeiros 0,8 s para ninguém pular sem querer. Os resultados finais ganham o gráfico "ONDA A ONDA". Referências: score screens entre fases como respiro e sensação de avanço (TV Tropes, "Score Screen"); resultado claro e recompensador em vez de lista de números (Bugnet); nota por desempenho (Friday Night Funkin') |
| Pontuação | Palavra: `letras × 10 × (1 + combo × 0,1)`; borrão abatido: `vida × 5`; tinta desarmada: 50; capítulo: 200 |
| Métricas | Pontos, onda, palavras certas, WPM (caracteres das palavras certas ÷ 5 por minuto), precisão por tecla, maior combo, tempo |
| Manuscrito | Nos resultados aparece o texto exatamente como foi digitado, com os erros |
| Recordes | Salvos no navegador (localStorage) por modo + dificuldade |

## Dificuldades

| | Fácil | Normal | Difícil |
|---|---|---|---|
| Velocidade inicial dos borrões | 13 px/s | 17 px/s | 22 px/s |
| Aceleração por onda | +6% | +8% | +10% |
| Vida do borrão (onda 1 / por onda) | 6 / +1,5 | 8 / +2 | 10 / +2,5 |
| Orçamento da onda (base + por onda) | 4 + 1,2 | 5 + 1,6 | 6 + 2 |
| Borrões na tela (máx.) | 3 → 7 | 4 → 9 | 5 → 11 |
| Respiro entre ondas | 4 s | 3 s | 2,5 s |
| Pavio da tinta / máx. palavras corrompidas | — | 7 s / 2 | 5 s / 3 |
| Vida (blocos) | 12 | 10 | 8 |
| Dano em blocos (borrão / tinta / palavra errada / tecla) | 2 / 1 / ½ / 0 | 2 / 1 / ½ / 0 | 2 / 1,5 / 1 / 0 |
| Onda em que aparece: traça / respingo / atirador / grande / corretivo / carimbo | 2 / 3 / — / 4 / 7 / 9 | 2 / 2 / 3 / 4 / 5 / 7 | 1 / 1 / 2 / 3 / 4 / 5 |
| Carimbo | raro, 1 por onda | raro, 1 por onda (2 a partir da 12) | até 2 por onda |
| Máx. palavras espelhadas | 1 | 2 | 3 |

Para testar: abra `index.html?debug` e, durante a partida, use as teclas **1** (TAB), **2** (escudo) e **3** (vida); **4** a **7** criam respingo, carimbo, traça e corretivo.
