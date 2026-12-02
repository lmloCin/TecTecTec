// =========================================================
// Progressão entre partidas: XP do escritor, níveis, títulos e desbloqueios cosméticos.
// Skins e visuais de máquina vêm dos capítulos (um item por capítulo novo da biblioteca);
// as cores da máquina vêm dos níveis. Os desenhos ficam em _Project/Sprites.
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

  const SKINS = TTT.SPRITES.skins;
  const MAQUINAS = TTT.SPRITES.maquinas;

  // progresso = { nivel, capitulos } (capitulos = quantos da biblioteca já foram concluídos)
  const liberado = (item, p) => (item.capitulo != null ? p.capitulos >= item.capitulo : p.nivel >= item.nivel);
  const requisito = (item) => (item.capitulo != null
    ? `${item.capitulo} CAPÍTULO${item.capitulo === 1 ? '' : 'S'}` : `NÍVEL ${item.nivel}`);

  // itens que passaram a valer entre dois momentos do progresso
  const desbloqueadosEntre = (antes, depois) => [...SKINS, ...MAQUINAS]
    .filter((item) => !liberado(item, antes) && liberado(item, depois));

  // próximo item da coleção (o de menor número de capítulos ainda travado), ou null
  const proximoItem = (p) => [...SKINS, ...MAQUINAS]
    .filter((item) => item.capitulo != null && !liberado(item, p))
    .sort((a, b) => a.capitulo - b.capitulo)[0] || null;

  TTT.PROGRESSAO = {
    XP, custoNivel, nivelDe, xpDaPartida,
    TITULOS, tituloDe,
    SKINS, MAQUINAS, liberado, requisito, desbloqueadosEntre, proximoItem,
    skin: (id) => SKINS.find((s) => s.id === id) || SKINS[0],
    maquina: (id) => MAQUINAS.find((m) => m.id === id) || MAQUINAS[0],
  };
})();
