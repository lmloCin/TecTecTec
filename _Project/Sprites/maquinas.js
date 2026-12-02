// =========================================================
// Visuais da máquina. Unidades em pixels do sprite: x de 0 a 30 (largura do corpo),
// y a partir do topo da máquina (negativo = acima, para o lado do macaco).
//
//  corpo, topo, base   cores do corpo, da faixa de cima e da faixa de baixo
//  teclas              cor, lista (alterna tecla a tecla) ou 'rgb' (onda de cores)
//  formato             'teclas' (padrão) | 'piano' | 'botoes'
//  rolo                { cor, ponta } ou false (sem rolo)
//  atras, frente       detalhes [x, y, largura, altura, cor]: atrás do corpo da máquina / por cima.
//                      cor em lista pisca no tempo
//  capitulo            quantos capítulos da biblioteca liberam o visual (nivel = cores por nível)
// =========================================================
(() => {
  const C = TTT.CORES;
  TTT.SPRITES = TTT.SPRITES || {};

  const ARCO_IRIS = [C.vermelho, C.laranja, C.amarelo, C.verde, C.azulClaro, C.rosa];
  TTT.SPRITES.arcoIris = ARCO_IRIS;

  TTT.SPRITES.maquinas = [
    { id: 'classica', nome: 'CLÁSSICA', nivel: 1, corpo: C.cinzaEscuro, topo: C.cinza, teclas: C.branco },
    // cores liberadas por nível
    { id: 'vermelha', nome: 'VERMELHA', nivel: 2, corpo: C.roxo, topo: C.vermelho, teclas: C.branco },
    { id: 'azul', nome: 'AZUL', nivel: 4, corpo: C.azul, topo: C.azulClaro, teclas: C.branco },
    { id: 'verde', nome: 'VERDE', nivel: 6, corpo: C.verdeEscuro, topo: C.verde, teclas: C.branco },
    { id: 'dourada', nome: 'DOURADA', nivel: 10, corpo: C.marrom, topo: C.amarelo, teclas: C.laranja },
    { id: 'arcoiris', nome: 'ARCO-ÍRIS', nivel: 20, corpo: C.cinzaEscuro, topo: C.cinza, teclas: ARCO_IRIS },

    // visuais liberados pelos capítulos
    {
      id: 'antiga', nome: 'MÁQUINA ANTIGA', capitulo: 2,
      corpo: C.marromEscuro, topo: C.amarelo, base: C.amarelo, teclas: C.amarelo, rolo: { cor: C.cinzaEscuro, ponta: C.amarelo },
      frente: [[0, 1, 1, 8, C.amarelo], [29, 1, 1, 8, C.amarelo], [11, 1, 8, 1, C.laranja]],
    },
    {
      id: 'gamer', nome: 'TECLADO GAMER', capitulo: 4,
      corpo: C.preto, topo: C.cinzaEscuro, base: C.cinzaEscuro, teclas: 'rgb', rolo: false,
      frente: [
        [0, 0, 30, 1, ARCO_IRIS], [0, 1, 1, 8, ARCO_IRIS], [29, 1, 1, 8, ARCO_IRIS], [2, -1, 5, 1, C.cinzaEscuro], [23, -1, 5, 1, C.cinzaEscuro],
      ],
    },
    {
      id: 'retro', nome: 'COMPUTADOR RETRÔ', capitulo: 6,
      corpo: C.pele, topo: C.branco, base: C.marrom, teclas: C.cinzaEscuro, rolo: false,
      frente: [[2, -1, 26, 1, C.pele], [22, 8, 6, 1, C.cinzaEscuro], [3, 8, 1, 1, [C.vermelho, C.roxo]], [5, 8, 1, 1, C.laranja], [6, 8, 1, 1, C.amarelo], [7, 8, 1, 1, C.verde]],
    },
    {
      id: 'piano', nome: 'PIANO', capitulo: 8,
      corpo: C.preto, topo: C.marrom, base: C.marrom, formato: 'piano', teclas: C.branco, rolo: false,
      frente: [[0, 0, 1, 10, C.marrom], [29, 0, 1, 10, C.marrom], [-1, -1, 32, 1, C.marrom]],
    },
    {
      id: 'doce', nome: 'DE DOCE', capitulo: 10,
      corpo: C.rosa, topo: C.branco, base: C.marrom, teclas: [C.branco, C.verde, C.amarelo, C.azulClaro], rolo: { cor: C.marrom, ponta: C.vermelho },
      frente: [[2, 1, 2, 2, C.branco], [8, 1, 1, 1, C.branco], [13, 1, 3, 2, C.branco], [20, 1, 1, 1, C.branco], [25, 1, 2, 2, C.branco]],
    },
    {
      id: 'selva', nome: 'DA SELVA', capitulo: 12,
      corpo: C.marrom, topo: C.verde, base: C.verdeEscuro, teclas: C.pele, rolo: { cor: C.verdeEscuro, ponta: C.verde },
      frente: [
        [0, 0, 4, 2, C.verdeEscuro], [1, 2, 1, 3, C.verde], [26, 0, 4, 2, C.verdeEscuro], [28, 2, 1, 4, C.verde],
        [0, 6, 2, 1, C.amarelo], [5, -1, 3, 1, C.verde], [22, -1, 3, 1, C.verde],
      ],
    },
    {
      id: 'fliperama', nome: 'FLIPERAMA', capitulo: 14,
      corpo: C.azul, topo: C.rosa, base: C.rosa, formato: 'botoes', teclas: [C.vermelho, C.amarelo, C.verde, C.azulClaro], rolo: false,
      frente: [[0, 0, 1, 10, C.rosa], [29, 0, 1, 10, C.rosa], [4, 3, 1, 4, C.cinza], [3, 1, 3, 3, C.vermelho], [2, 7, 5, 1, C.preto], [10, 8, 10, 1, [C.amarelo, C.laranja]]],
    },
    {
      id: 'pirata', nome: 'BAÚ PIRATA', capitulo: 16,
      corpo: C.marrom, topo: C.amarelo, base: C.marromEscuro, teclas: C.amarelo, rolo: { cor: C.marromEscuro, ponta: C.amarelo },
      frente: [[1, 1, 1, 8, C.amarelo], [28, 1, 1, 8, C.amarelo], [0, 5, 2, 1, C.marromEscuro], [28, 5, 2, 1, C.marromEscuro], [14, 8, 2, 2, C.amarelo], [3, 8, 2, 1, [C.vermelho, C.rosa]], [25, 8, 2, 1, [C.azulClaro, C.branco]]],
    },
    {
      id: 'dj', nome: 'MESA DE DJ', capitulo: 18,
      corpo: C.cinzaEscuro, topo: C.preto, base: C.preto, formato: 'botoes', teclas: ARCO_IRIS, rolo: false,
      frente: [
        [1, 2, 6, 6, C.preto], [3, 4, 2, 2, [C.rosa, C.azulClaro]], [23, 2, 6, 6, C.preto], [25, 4, 2, 2, [C.azulClaro, C.rosa]],
        [8, 1, 14, 1, [C.verde, C.amarelo]],
      ],
    },
    {
      id: 'gelo', nome: 'DE GELO', capitulo: 20,
      corpo: C.azulClaro, topo: C.branco, base: C.azul, teclas: C.branco, rolo: { cor: C.branco, ponta: C.azulClaro },
      frente: [[2, 10, 1, 3, C.azulClaro], [7, 10, 1, 2, C.branco], [12, 10, 1, 3, C.azulClaro], [19, 10, 1, 2, C.azulClaro], [24, 10, 1, 3, C.branco], [28, 10, 1, 2, C.azulClaro], [1, 2, 1, 2, C.branco], [27, 7, 2, 1, C.branco]],
    },
    {
      id: 'lava', nome: 'DE LAVA', capitulo: 22,
      corpo: C.marromEscuro, topo: C.laranja, base: C.vermelho, teclas: [C.amarelo, C.laranja], rolo: { cor: C.marromEscuro, ponta: C.vermelho },
      frente: [
        [1, 1, 1, 4, [C.laranja, C.vermelho]], [2, 4, 1, 3, [C.vermelho, C.laranja]], [28, 2, 1, 3, [C.vermelho, C.laranja]], [27, 5, 1, 4, [C.laranja, C.amarelo]],
        [5, 8, 6, 1, [C.vermelho, C.laranja]], [18, 8, 7, 1, [C.laranja, C.vermelho]],
      ],
    },
    {
      id: 'steampunk', nome: 'STEAMPUNK', capitulo: 24,
      corpo: C.marrom, topo: C.laranja, base: C.marromEscuro, teclas: C.pele, rolo: { cor: C.laranja, ponta: C.amarelo },
      frente: [
        [0, 1, 2, 2, C.amarelo], [0, 7, 2, 2, C.amarelo], [28, 1, 2, 2, C.amarelo], [28, 7, 2, 2, C.amarelo],
        [-2, 2, 2, 6, C.laranja], [30, 2, 2, 6, C.laranja], [13, 8, 4, 1, [C.verde, C.verdeEscuro]],
      ],
      atras: [[1, -6, 2, 6, C.laranja], [0, -7, 4, 1, C.amarelo], [27, -6, 2, 6, C.laranja], [26, -7, 4, 1, C.amarelo]],
    },
    {
      id: 'neon', nome: 'NEON', capitulo: 26,
      corpo: C.fundo, topo: C.rosa, base: C.azulClaro, teclas: [C.rosa, C.azulClaro], rolo: { cor: C.azul, ponta: C.rosa },
      frente: [[0, 0, 1, 10, [C.rosa, C.roxo]], [29, 0, 1, 10, [C.azulClaro, C.azul]]],
    },
    {
      id: 'nave', nome: 'NAVE ESPACIAL', capitulo: 28,
      corpo: C.cinza, topo: C.branco, base: C.cinzaEscuro, teclas: [C.azulClaro, C.verde, C.vermelho], rolo: false,
      frente: [
        [-3, 5, 3, 4, C.cinzaEscuro], [30, 5, 3, 4, C.cinzaEscuro], [-5, 7, 2, 2, C.vermelho], [33, 7, 2, 2, C.vermelho],
        [-2, 9, 2, 2, [C.laranja, C.amarelo]], [30, 9, 2, 2, [C.amarelo, C.laranja]], [12, -1, 6, 1, C.azulClaro], [2, 8, 2, 1, [C.vermelho, C.cinzaEscuro]], [26, 8, 2, 1, [C.cinzaEscuro, C.verde]],
      ],
    },
    {
      id: 'reliquia', nome: 'RELÍQUIA DE OURO', capitulo: 30,
      corpo: C.amarelo, topo: C.branco, base: C.laranja, teclas: C.roxo, rolo: { cor: C.laranja, ponta: C.vermelho },
      frente: [
        [0, 0, 2, 10, C.laranja], [28, 0, 2, 10, C.laranja], [0, 4, 2, 2, C.vermelho], [28, 4, 2, 2, C.vermelho],
        [14, 8, 2, 1, C.azulClaro], [6, 1, 1, 1, [C.branco, C.amarelo]], [22, 7, 1, 1, [C.amarelo, C.branco]], [26, 2, 1, 1, [C.branco, C.amarelo]],
      ],
      atras: [[3, -4, 2, 4, C.amarelo], [25, -4, 2, 4, C.amarelo], [3, -5, 2, 1, C.vermelho], [25, -5, 2, 1, C.vermelho]],
    },
  ];
})();
