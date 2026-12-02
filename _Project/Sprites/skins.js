// =========================================================
// Skins do macaco (pixel art). Cada uma veste o sprite base (Sprites/macaco.js).
//
//  paleta   troca cores do corpo: B contorno, b pelo, f rosto, k olhos, m boca
//  roupa    torso: 4 linhas de 14, por cima das linhas 10 a 13 do macaco
//  atras    camadas desenhadas antes do corpo
//  camadas  por cima do corpo e por baixo do rosto (olhos e boca seguem visíveis)
//  frente   por cima de tudo (tapa-olho, visor)
//           cada camada: { dx, dy, matriz }, a partir do canto do macaco (14×14)
//  braco    { manga, contorno, mao, grossura }
//  semBoca  a boca fica coberta
//  capitulo quantos capítulos da biblioteca liberam a skin
//
// Letras das matrizes: K preto  D cinza-escuro  G cinza  W branco  R vermelho  O laranja
//   Y amarelo  V verde  E verde-escuro  A azul  L azul-claro  P roxo  S rosa  M marrom
//   N marrom-escuro  F pele
// =========================================================
(() => {
  const C = TTT.CORES;
  TTT.SPRITES = TTT.SPRITES || {};

  TTT.SPRITES.tintas = {
    K: C.preto, D: C.cinzaEscuro, G: C.cinza, W: C.branco, R: C.vermelho, O: C.laranja, Y: C.amarelo,
    V: C.verde, E: C.verdeEscuro, A: C.azul, L: C.azulClaro, P: C.roxo, S: C.rosa,
    M: C.marrom, N: C.marromEscuro, F: C.pele,
  };
  const repetir = (linha, n) => Array.from({ length: n }, () => linha);

  TTT.SPRITES.skins = [
    { id: 'classico', nome: 'MACACO', capitulo: 0 },
    {
      id: 'terno', nome: 'DE TERNO', capitulo: 1,
      roupa: ['..DDDWWWWDDD..', '.DDDDWRRWDDDD.', '.DDDDDRRDDDDD.', 'DDDDDDRRDDDDDD'],
      braco: { manga: C.cinzaEscuro, contorno: C.preto },
    },
    {
      id: 'cozinheiro', nome: 'COZINHEIRO', capitulo: 3,
      camadas: [{
        dx: 0, dy: -6, matriz: [
          '...WWWW.WWW...', '..WWWWWWWWWW..', '..WWGWWWWGWW..', '...WWGWWGWW...',
          '...WWWWWWWW...', '...WWWWWWWW...', '...GGGGGGGG...',
        ],
      }],
      roupa: ['..WWRRRRRRWW..', '.WWWWWRRWWWWW.', '.WWWKWWWWKWWW.', 'WWWWKWWWWKWWWW'],
      braco: { manga: C.branco, contorno: C.cinza },
    },
    {
      id: 'detetive', nome: 'DETETIVE', capitulo: 5,
      camadas: [{
        dx: -1, dy: -4, matriz: [
          '....DDDDDDDD....', '...DDDGGDDDDD...', '...DDDDDDDDDD...', '...RRRRRRRRRR...', 'DDDDDDDDDDDDDDDD',
        ],
      }],
      roupa: ['..OOOWWWWOOO..', '.OOOOOKKOOOOO.', '.OOOKOKKOKOOO.', 'OOOOOOKKOOOOOO'],
      braco: { manga: C.laranja, contorno: C.marrom },
    },
    {
      id: 'cauboi', nome: 'CAUBÓI', capitulo: 7,
      camadas: [{
        dx: -2, dy: -4, matriz: [
          '.....OOO..OOO.....', '....OOOOOOOOOO....', '....OOOOOOOOOO....', 'O...RRRRYYRRRR...O', 'OOOOOOOOOOOOOOOOOO',
        ],
      }],
      roupa: ['..RRRRRRRRRR..', '.NNARRRRRRANN.', '.NNAAARRAAANN.', 'NNNAAAYYAAANNN'],
      braco: { manga: C.azulClaro, contorno: C.azul },
    },
    {
      id: 'pirata', nome: 'PIRATA', capitulo: 9,
      camadas: [{
        dx: -1, dy: -4, matriz: [
          '.....DDDDDD.....', '...DDDWWWWDDD...', '..DDDDWDDWDDDD..', '.DDDDDDWWDDDDDD.', 'YYYYYYYYYYYYYYYY',
        ],
      }],
      frente: [{ dx: 7, dy: 3, matriz: ['..KK', '.KK.', 'KKK.', 'KKK.'] }],
      roupa: ['..RRWWWWWWRR..', '.RRRWRRRRWRRR.', '.RRRWWWWWWRRR.', 'RRRRWRRRRWRRRR'],
      braco: { manga: C.vermelho, contorno: C.roxo },
    },
    {
      id: 'viking', nome: 'VIKING', capitulo: 11,
      camadas: [
        {
          dx: -2, dy: -4, matriz: [
            '.W..............W.', 'WW..............WW', 'WWW..GGGGGGGG..WWW', '.WWWGGGGYYGGGGWWW.',
            '..WWGGGGYYGGGGWW..', '....YYYYYYYYYY....',
          ],
        },
        { dx: 0, dy: 8, matriz: ['...OO....OO...', '...OOOOOOOO...', '....OOOOOO....', '.....OOOO.....'] },
      ],
      roupa: ['..DEEOOOOEED..', '.DEEEOOOOEEED.', '.EEEEEOOEEEEE.', 'EEEYYYYYYYYEEE'],
      braco: { manga: C.verdeEscuro, contorno: C.marromEscuro },
    },
    {
      id: 'arabe', nome: 'ÁRABE', capitulo: 13,
      camadas: [{
        dx: 0, dy: -1, matriz: [
          '...WWWWWWWW...', '..WWWWWWWWWW..', '.WWRWWRWWRWWW.', '.KKKKKKKKKKKK.', 'WWWW......WWWW',
          ...repetir('WWW........WWW', 2), 'RWW........WWR', ...repetir('WWW........WWW', 2), 'WRWW......WWRW',
        ],
      }],
      roupa: ['WWWWWWYYWWWWWW', 'WWWWWWYYWWWWWW', '.WWWWWYYWWWWW.', 'WWWWWWYYWWWWWW'],
      braco: { manga: C.branco, contorno: C.cinza },
    },
    {
      id: 'samurai', nome: 'SAMURAI', capitulo: 15,
      camadas: [{
        dx: 0, dy: -5, matriz: [
          'Y............Y', 'YY..........YY', '.YYY..YY..YYY.', '..YYRRYYRRYY..', '..RRRRYYRRRR..',
          '.RRRRRRRRRRRR.', '.PPPPPPPPPPPP.', 'RR..........RR', 'RR..........RR', 'PP..........PP',
          'RR..........RR', 'RR..........RR', 'PP..........PP',
        ],
      }],
      roupa: ['RRYYRRRRRRYYRR', 'PPRPPPPPPPPRPP', 'RRRRRYYYYRRRRR', 'PPRPPPPPPPPRPP'],
      braco: { manga: C.roxo, contorno: C.marromEscuro },
    },
    {
      id: 'ninja', nome: 'NINJA', capitulo: 17, semBoca: true,
      atras: [{ dx: 11, dy: 2, matriz: ['..RRR.', '.RRRRR', '..R.RR', '.....R'] }],
      camadas: [{
        dx: 0, dy: 0, matriz: [
          '....DDDDDD....', '...DDDDDDDD...', '..DDDDDDDDDD..', '.RRRRRGGRRRRR.', '..............', '..............',
          '..DDDDDDDDDD..', '...DDDDDDDD...', '...DDDDDDDD...', '....DDDDDD....',
        ],
      }],
      roupa: ['..DDDDKKDDDD..', '.DDDDDDKDDDDD.', '.DDDDDDDKDDDD.', 'DDRRRRRRRRRRDD'],
      braco: { manga: C.cinzaEscuro, contorno: C.preto },
    },
    {
      id: 'mago', nome: 'MAGO', capitulo: 19,
      camadas: [
        {
          dx: -1, dy: -9, matriz: [
            '.........PP.....', '........PPP.....', '.......PPP......', '......PPYP......', '......PPPP......',
            '.....PYPPPP.....', '.....PPPPYP.....', '....PPPPPPPP....', '....YYYYYYYY....', 'PPPPPPPPPPPPPPPP',
          ],
        },
        { dx: 0, dy: 8, matriz: ['...WW....WW...', '...WWWWWWWW...', '....WWWWWW....', '.....WWWW.....', '......WW......'] },
      ],
      roupa: ['..PPPWWWWPPP..', '.PPYPWWWWPYPP.', '.PPPPPWWPPPPP.', 'PPYPPPPPPPPYPP'],
      braco: { manga: C.roxo, contorno: C.azul },
    },
    {
      id: 'robo', nome: 'ROBÔ', capitulo: 21,
      paleta: { B: C.cinzaEscuro, b: C.cinza, f: C.azulClaro, m: C.azul },
      atras: [{ dx: 6, dy: -4, matriz: ['RR', 'GG', 'GG', 'GG'] }],
      camadas: [{ dx: -1, dy: 4, matriz: ['YY............YY', 'YY............YY'] }],
      roupa: ['..GGGGGGGGGG..', '.GGDDDDDDDDGG.', '.GGDRDYDVDDGG.', 'GGGDDDDDDDDGGG'],
      braco: { manga: C.cinza, contorno: C.cinzaEscuro, mao: C.amarelo },
    },
    {
      id: 'neves', nome: 'DAS NEVES', capitulo: 23,
      paleta: { B: C.cinza, b: C.branco, f: C.azulClaro, m: C.azul },
      camadas: [{ dx: 0, dy: -2, matriz: ['...W..W..W....', '...WWWWWWWW...'] }],
      roupa: ['.GWWWWWWWWWWG.', 'GWWGWWWWWWGWWG', 'WWWWWGWWGWWWWW', 'WWGWWWWWWWWGWW'],
      braco: { manga: C.branco, contorno: C.cinza, mao: C.azulClaro, grossura: 1.3 },
    },
    {
      id: 'astronauta', nome: 'ASTRONAUTA', capitulo: 25,
      frente: [{
        dx: -1, dy: -2, matriz: [
          '....WWWWWWWW....', '..WWW......WWW..', '.WW..........WW.', 'WW............WW',
          'W..LL..........W', 'W..L...........W', 'W..L...........W', ...repetir('W..............W', 2),
          'WW............WW', '.WW..........WW.', '..GGGGGGGGGGGG..',
        ],
      }],
      roupa: ['..WWWWWWWWWW..', '.WWDDDDDDDDWW.', '.WWDRDLDVDDWW.', 'WWWDDDDDDDDWWW'],
      braco: { manga: C.branco, contorno: C.cinza, mao: C.laranja, grossura: 1.15 },
    },
    {
      id: 'gorila', nome: 'GORILA', capitulo: 27,
      paleta: { B: C.preto, b: C.cinzaEscuro, f: C.cinza },
      atras: [{ dx: -3, dy: 9, matriz: ['....DDDDDDDDDDDD....', '..DDDDDDDDDDDDDDDD..', ...repetir('.DDDDDDDDDDDDDDDDDD.', 2), 'DDDDDDDDDDDDDDDDDDDD'] }],
      camadas: [
        { dx: 0, dy: -1, matriz: ['....DDDDDD....'] },
        { dx: 3, dy: 3, matriz: ['DDDDDDDD', 'KKK..KKK'] },
      ],
      roupa: ['.DDDDDDDDDDDD.', 'DDGGGGDDGGGGDD', 'DDGGGGDDGGGGDD', 'DDDDDDGGDDDDDD'],
      braco: { manga: C.cinzaEscuro, contorno: C.preto, mao: C.cinza, grossura: 1.5 },
    },
    {
      id: 'shakespeare', nome: 'SHAKESPEARE', capitulo: 29,
      camadas: [
        { dx: 0, dy: 0, matriz: ['..............', '....FFFFFF....', '...FFFFFFFF...', '....FFFFFF....'] },
        { dx: 0, dy: 3, matriz: ['NN..........NN', 'NN..........NN', 'NN..........NN', 'NN..........NN', '.NN........NN.'] },
        { dx: 0, dy: 9, matriz: ['..WGWGWGWGWG..', '.WGWGWGWGWGWW.'] },
      ],
      frente: [{ dx: 11, dy: -4, matriz: ['..W', '.WW', '.WG', 'WW.', 'W..', 'K..'] }],
      roupa: ['..PPPPPPPPPP..', '.PPPYPPPPYPPP.', '.PPPPYPPYPPPP.', 'PPYPPPYYPPPYPP'],
      braco: { manga: C.roxo, contorno: C.marromEscuro },
    },
  ];
})();
