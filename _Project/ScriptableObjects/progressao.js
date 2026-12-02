// =========================================================
// Progressão entre partidas: XP do escritor, níveis, títulos e
// desbloqueios cosméticos (acessórios do macaco e cores da máquina).
// A persistência fica em Scripts/nucleo/armazenamento.js.
// =========================================================
(() => {
  const C = TTT.CORES;

  // XP de uma partida
  const XP = {
    palavra: 1,     // por palavra certa
    capitulo: 25,   // por capítulo concluído
    onda: 10,       // por onda alcançada (só na sobrevivência)
    multiplicador: { facil: 1, normal: 1.25, dificil: 1.5, zen: 0.75 },
  };

  // custo para ir do nível n ao n+1
  function custoNivel(n) { return 100 + 60 * (n - 1); }

  // { nivel, xpNoNivel, xpProximo }
  function nivelDe(xpTotal) {
    let nivel = 1;
    let resto = Math.max(0, xpTotal);
    while (resto >= custoNivel(nivel)) {
      resto -= custoNivel(nivel);
      nivel++;
    }
    return { nivel, xpNoNivel: resto, xpProximo: custoNivel(nivel) };
  }

  function xpDaPartida(r) {
    const mult = r.modo === 'zen' ? XP.multiplicador.zen : (XP.multiplicador[r.dificuldade] || 1);
    let xp = r.palavras * XP.palavra + (r.capitulos || 0) * XP.capitulo;
    if (r.modo !== 'zen') xp += r.onda * XP.onda;
    return Math.round(xp * mult);
  }

  // [nível mínimo, título]
  const TITULOS = [
    [1, 'APRENDIZ'],
    [3, 'DATILÓGRAFO'],
    [6, 'CRONISTA'],
    [9, 'ROMANCISTA'],
    [12, 'POETA'],
    [15, 'BARDO'],
    [20, 'SHAKESPEARE'],
  ];

  function tituloDe(nivel) {
    let titulo = TITULOS[0][1];
    for (const [min, nome] of TITULOS) if (nivel >= min) titulo = nome;
    return titulo;
  }

  // Acessórios: matriz de pixels (como TTT.SPRITES.macaco) desenhada por cima
  // do macaco; dx/dy em pixels do sprite, a partir do canto do macaco (14×14).
  const ACESSORIOS = [
    { id: 'nenhum', nome: 'NENHUM', nivel: 1 },
    {
      id: 'oculos', nome: 'ÓCULOS', nivel: 3, dx: 3, dy: 4,
      matriz: ['.PP..PP.', 'PakPPkaP', '.PP..PP.'],
      paleta: { P: C.preto, a: C.azulClaro, k: C.preto },
    },
    {
      id: 'coco', nome: 'CHAPÉU-COCO', nivel: 5, dx: 2, dy: -4,
      matriz: ['...PPPP...', '..PPPPPP..', '..PPPPPP..', '..PRRRRP..', 'PPPPPPPPPP'],
      paleta: { P: C.preto, R: C.vermelho },
    },
    {
      id: 'boina', nome: 'BOINA', nivel: 8, dx: 2, dy: -3,
      matriz: ['....V....', '.VVVVVVV.', 'VVVVVVVVV', '.vvvvvvv.'],
      paleta: { V: C.vermelho, v: C.roxo },
    },
    {
      id: 'louros', nome: 'COROA DE LOUROS', nivel: 12, dx: 1, dy: -1,
      matriz: ['....g..g....', '.gG.G..G.Gg.', 'gG........Gg', '.g........g.'],
      paleta: { g: C.verde, G: C.verdeEscuro },
    },
    {
      id: 'pena', nome: 'PENA', nivel: 15, dx: 11, dy: -4,
      matriz: ['..W', '.WW', '.Wc', 'WW.', 'W..', 'k..'],
      paleta: { W: C.branco, c: C.cinza, k: C.preto },
    },
  ];

  // Máquinas: cores do corpo, da faixa de cima e das teclas
  const ARCO_IRIS = [C.vermelho, C.laranja, C.amarelo, C.verde, C.azulClaro, C.rosa];
  const MAQUINAS = [
    { id: 'classica', nome: 'CLÁSSICA', nivel: 1, corpo: C.cinzaEscuro, topo: C.cinza, teclas: C.branco },
    { id: 'vermelha', nome: 'VERMELHA', nivel: 2, corpo: C.roxo, topo: C.vermelho, teclas: C.branco },
    { id: 'azul', nome: 'AZUL', nivel: 4, corpo: C.azul, topo: C.azulClaro, teclas: C.branco },
    { id: 'verde', nome: 'VERDE', nivel: 6, corpo: C.verdeEscuro, topo: C.verde, teclas: C.branco },
    { id: 'dourada', nome: 'DOURADA', nivel: 10, corpo: C.marrom, topo: C.amarelo, teclas: C.laranja },
    { id: 'arcoiris', nome: 'ARCO-ÍRIS', nivel: 20, corpo: C.cinzaEscuro, topo: C.cinza, teclas: ARCO_IRIS },
  ];

  // tudo o que é liberado ao subir de nível, em ordem
  const DESBLOQUEIOS = [...ACESSORIOS, ...MAQUINAS]
    .filter((item) => item.nivel > 1)
    .sort((a, b) => a.nivel - b.nivel);

  TTT.PROGRESSAO = {
    XP, custoNivel, nivelDe, xpDaPartida,
    TITULOS, tituloDe,
    ACESSORIOS, MAQUINAS, DESBLOQUEIOS,
    acessorio: (id) => ACESSORIOS.find((a) => a.id === id) || ACESSORIOS[0],
    maquina: (id) => MAQUINAS.find((m) => m.id === id) || MAQUINAS[0],
    // primeiro desbloqueio acima do nível informado (ou null)
    proximoDesbloqueio: (nivel) => DESBLOQUEIOS.find((item) => item.nivel > nivel) || null,
  };
})();
