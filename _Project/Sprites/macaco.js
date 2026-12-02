// =========================================================
// Sprite: o macaco (pixel art em matriz de caracteres).
// Cada caractere é um pixel; a paleta diz a cor de cada letra
// e "." é transparente. Desenhado por Scripts/jogo/sprites.js.
// =========================================================
TTT.SPRITES = TTT.SPRITES || {};

TTT.SPRITES.macaco = {
  matriz: [
    '....BBBBBB....',
    '...BbbbbbbB...',
    '..BbbbbbbbbB..',
    '.BBbffbbffbBB.',
    'BffbffffffbffB',
    'BffbffffffbffB',
    '.BBbffffffbBB.',
    '...bffffffb...',
    '...bffffffb...',
    '....bffffb....',
    '..BbbbbbbbbB..',
    '.BbbbffffbbbB.',
    '.BbbffffffbbB.',
    'BbbbffffffbbbB',
  ],
  paleta: {
    B: TTT.CORES.marromEscuro, // contorno
    b: TTT.CORES.marrom,       // pelo
    f: TTT.CORES.pele,         // rosto e barriga
    k: TTT.CORES.preto,        // olhos e narinas
    m: TTT.CORES.roxo,         // boca
    w: TTT.CORES.branco,       // dentes
  },
  // o rosto é desenhado por cima, conforme a expressão: [x, y, largura, altura, cor]
  olhos: {
    abertos:   [[5, 5, 1, 1, 'k'], [8, 5, 1, 1, 'k']],   // estes seguem o olhar
    fechados:  [[4.6, 5.4, 1.6, 0.4, 'k'], [7.8, 5.4, 1.6, 0.4, 'k']],
    apertados: [
      [4.4, 4.7, 0.9, 0.5, 'k'], [5.1, 5.2, 0.9, 0.5, 'k'], [4.4, 5.7, 0.9, 0.5, 'k'],
      [8.7, 4.7, 0.9, 0.5, 'k'], [8, 5.2, 0.9, 0.5, 'k'], [8.7, 5.7, 0.9, 0.5, 'k'],
    ],
    felizes: [
      [4.4, 5.3, 0.7, 0.6, 'k'], [5, 4.7, 0.7, 0.6, 'k'], [5.6, 5.3, 0.7, 0.6, 'k'],
      [7.7, 5.3, 0.7, 0.6, 'k'], [8.3, 4.7, 0.7, 0.6, 'k'], [8.9, 5.3, 0.7, 0.6, 'k'],
    ],
  },
  bocas: {
    neutra:  [[6, 7, 2, 1, 'k'], [6, 8, 2, 1, 'm']],
    sorriso: [[5, 7, 4, 0.7, 'k'], [5.4, 7.7, 3.2, 0.7, 'm'], [6, 8.4, 2, 0.6, 'm']],
    aberta:  [[5.4, 6.8, 3.2, 2.2, 'k'], [6, 8, 2, 1, 'm']],
    careta:  [[5, 7, 4, 1.6, 'k'], [5.3, 7.3, 1, 1, 'w'], [6.5, 7.3, 1, 1, 'w'], [7.7, 7.3, 1, 1, 'w']],
  },
};
