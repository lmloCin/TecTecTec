# TecTecTec — Protótipo de telas e fluxo de navegação (Semana 2)

## Fluxo de navegação

```mermaid
flowchart TD
    M[Menu inicial] -->|JOGAR| MO[Escolha do modo]
    M -->|COMO JOGAR| CJ[Como jogar]
    M -->|OPÇÕES| OP[Opções]
    M -.->|TEXTOS PRÓPRIOS - em breve| TX[Textos personalizados]

    MO -->|SOBREVIVÊNCIA| DI[Dificuldade]
    MO -->|ZEN| J[Tela de jogo]
    DI -->|FÁCIL / NORMAL / DIFÍCIL| J

    J -->|ESC / trocar de janela| P[Pausa]
    P -->|CONTINUAR / ESC| J
    P -->|ENCERRAR PARTIDA| R[Resultados]
    P -->|MENU PRINCIPAL| M
    J -->|vida chegou a 0| R

    R -->|JOGAR DE NOVO| J
    R -->|MENU / ESC| M

    CJ -->|VOLTAR / ESC| M
    OP -->|VOLTAR / ESC| M
    MO -->|VOLTAR / ESC| M
    DI -->|VOLTAR / ESC| MO
```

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
|   banana        hamlet           | |        NOVO RECORDE!             |
|            [pri]mata  <- alvo    | | [PONTOS][ONDA][PALAVRAS][WPM]    |
|      soneto          x <- projétil| | [PRECISÃO][COMBO][TEMPO][RECORDE]|
|                                  | | +------------------------------+ |
|            (macaco)              | | | O MANUSCRITO DO MACACO       | |
|          [máquina]               | | | banana hamlet soneto ...     | |
+----------------------------------+ | | chance: 1 em 10^42           | |
| bônus ativos            ESC pausa| | +------------------------------+ |
+----------------------------------+ | [JOGAR DE NOVO]  [MENU]          |
                                     +----------------------------------+
```

## Regras implementadas no protótipo

| Regra | Como está hoje |
|---|---|
| Mira | A 1ª letra digitada escolhe o alvo (projéteis têm prioridade, depois o mais próximo). Palavras já começadas também podem ser retomadas pela próxima letra delas |
| Trocar de alvo | Shift solta a palavra em foco sem apagar o que já foi digitado; para voltar a ela, basta digitar a próxima letra |
| Destruir | Completar a palavra; cada letra dispara um tiro e empurra a palavra para trás |
| Papel da máquina | Mostra o que já foi digitado da palavra em foco, com cursor; tecla errada pisca em vermelho |
| Apagar | Backspace apaga a última letra; Ctrl+Backspace apaga tudo. Sem letras digitadas, o alvo é liberado para mirar em outro |
| Celular/tablet | Teclado virtual abre ao iniciar a partida, ao tocar no jogo ou no botão TECLADO; botão PAUSA substitui o Esc; fonte das palavras cresce em telas pequenas |
| Recuo | Cada letra acertada empurra a palavra para trás, mas nunca para fora da tela |
| Teclado | Na tela de modo (e em Opções): ABNT2 traz palavras com acentos e ç; US traz tudo sem acento ("coração" → "coracao"). A escolha fica salva; sem escolha, tenta detectar o layout físico (Chrome) ou usa o idioma do navegador |
| Ondas | `4 + 2×onda` palavras por onda; palavras mais longas e rápidas a cada onda |
| Atiradores | Palavras vermelhas disparam letras vermelhas (Normal a partir da onda 2; Difícil desde a onda 1) |
| Sobrevivência | Perde vida ao errar tecla, ao ser atingido por palavra ou por projétil |
| Zen | Sem vida; só encerra pelo menu de pausa |
| Pontuação | `letras × 10 × (1 + combo × 0,1)`; projéteis valem metade |
| Métricas | Pontos, onda, palavras, WPM (5 caracteres = 1 palavra), precisão, maior combo, tempo |
| Recordes | Salvos no navegador (localStorage) por modo + dificuldade |

## Dificuldades

| | Fácil | Normal | Difícil |
|---|---|---|---|
| Velocidade inicial | 32 px/s | 44 px/s | 58 px/s |
| Aceleração por onda | +7% | +9% | +12% |
| Intervalo entre palavras | ×1,2 | ×1 | ×0,65 |
| Palavras atiradoras | não | a partir da onda 2 | desde a onda 1, 1,5× mais frequentes |
| Velocidade dos projéteis | — | ×1 | ×1,4 |
| Chance de palavra de bônus | 15% | 12% | 9% |
| Dano (palavra / projétil / erro) | 15 / 8 / 1 | 20 / 10 / 2 | 25 / 15 / 4 |

## Bônus

Os bônus chegam como **palavras coloridas** (no máximo uma por vez na tela, e nunca atiradora).
Completar a palavra **sem nenhum erro** paga o bônus; errar com ela em foco perde o prêmio e ela
vira uma palavra comum. Não há tempo de duração: os usos acumulam até serem gastos.

| Palavra | Bônus | Efeito | Como usar |
|---|---|---|---|
| Rosa | Auto-completar | +3 usos | **TAB** termina a palavra em foco (precisa de 2+ letras digitadas) |
| Azul | Escudo | +1 uso | **Espaço** (também o do teclado virtual, no celular) solta uma onda que empurra para longe as palavras perto do macaco |
| Verde | Vida | cura 25 na hora | Automático. Só aparece na Sobrevivência (o Zen não tem vida) e quando a vida não está cheia |

Os usos guardados aparecem como chips no rodapé da partida (ex.: `TAB ×2`, `ESCUDO ×1`).
Tocar (ou clicar) num chip usa o bônus, sem fechar o teclado virtual do celular. Se o uso não
vale naquele momento (ex.: TAB sem 2 letras digitadas), o chip treme em vermelho.

Para testar: abra `index.html?debug` e, durante a partida, use as teclas **1** (TAB), **2** (escudo) e **3** (vida).
