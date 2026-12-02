// =========================================================
// Persistência local (recordes, preferências).
// Tudo envolto em try/catch: aba anônima ou storage bloqueado
// não pode quebrar o jogo.
// =========================================================
TTT.Armazenamento = (() => {
  const PREFIXO = 'tectectec:';

  function ler(chave, padrao) {
    try {
      const valor = localStorage.getItem(PREFIXO + chave);
      return valor === null ? padrao : JSON.parse(valor);
    } catch (e) {
      return padrao;
    }
  }

  function gravar(chave, valor) {
    try { localStorage.setItem(PREFIXO + chave, JSON.stringify(valor)); } catch (e) { /* sem storage */ }
  }

  function recorde(modo, dificuldade) {
    return ler(`recorde:${modo}:${dificuldade}`, 0);
  }

  // Retorna { recorde, novo } já considerando a pontuação informada
  function registrarPontuacao(modo, dificuldade, pontos) {
    const anterior = recorde(modo, dificuldade);
    if (pontos > anterior) {
      gravar(`recorde:${modo}:${dificuldade}`, pontos);
      return { recorde: pontos, novo: pontos > 0 };
    }
    return { recorde: anterior, novo: false };
  }

  function maiorRecorde() {
    let maior = 0;
    for (const modo of Object.keys(TTT.MODOS)) {
      for (const dif of Object.keys(TTT.DIFICULDADES)) {
        maior = Math.max(maior, recorde(modo, dif));
      }
    }
    return maior;
  }

  function apagarRecordes() {
    for (const modo of Object.keys(TTT.MODOS)) {
      for (const dif of Object.keys(TTT.DIFICULDADES)) {
        try { localStorage.removeItem(`${PREFIXO}recorde:${modo}:${dif}`); } catch (e) { /* sem storage */ }
      }
    }
  }

  // ---------------- progressão do escritor ----------------
  // chaves: xp (número), visual ({ skin, maquina }), historico ([{ wpm, ... }]),
  // capitulos (índices de TTT.TEXTOS já concluídos)
  const MAX_HISTORICO = 20;
  const TEMPO_MINIMO_HISTORICO = 15; // s: partidas curtas demais não entram no gráfico

  function perfil() {
    const visual = ler('visual', {});
    return {
      xp: ler('xp', 0),
      skin: visual.skin || 'classico',
      maquina: visual.maquina || 'classica',
    };
  }

  function escolherVisual(mudancas) {
    const atual = perfil();
    gravar('visual', {
      skin: mudancas.skin ?? atual.skin,
      maquina: mudancas.maquina ?? atual.maquina,
    });
  }

  function historico() { return ler('historico', []); }
  function capitulosConcluidos() { return ler('capitulos', []); }

  // Soma a XP da partida, guarda o WPM no histórico e os capítulos na biblioteca.
  // Devolve { ganho, antes, depois, desbloqueados[], novosCapitulos, entrouNoHistorico }
  function registrarPartida(r) {
    const P = TTT.PROGRESSAO;
    const xpAntes = ler('xp', 0);
    const ganho = P.xpDaPartida(r);
    const xpDepois = xpAntes + ganho;
    gravar('xp', xpDepois);
    const antes = { xp: xpAntes, ...P.nivelDe(xpAntes) };
    const depois = { xp: xpDepois, ...P.nivelDe(xpDepois) };

    const entrouNoHistorico = r.tempo >= TEMPO_MINIMO_HISTORICO;
    if (entrouNoHistorico) {
      const lista = historico();
      lista.push({ wpm: r.wpm, precisao: r.precisao, modo: r.modo, dif: r.dificuldade, data: Date.now() });
      gravar('historico', lista.slice(-MAX_HISTORICO));
    }

    const lidos = new Set(capitulosConcluidos());
    const capitulosAntes = lidos.size;
    let novosCapitulos = 0;
    for (const i of r.capitulosConcluidos || []) {
      if (lidos.has(i)) continue;
      lidos.add(i);
      novosCapitulos++;
    }
    gravar('capitulos', [...lidos].sort((a, b) => a - b));

    const desbloqueados = ler('tudoLiberado', false) ? [] : P.desbloqueadosEntre(
      { nivel: antes.nivel, capitulos: capitulosAntes }, { nivel: depois.nivel, capitulos: lidos.size });

    return { ganho, antes, depois, desbloqueados, novosCapitulos, entrouNoHistorico };
  }

  function apagarProgresso() {
    for (const chave of ['xp', 'visual', 'historico', 'capitulos', 'tiposVistos', 'tudoLiberado']) {
      try { localStorage.removeItem(PREFIXO + chave); } catch (e) { /* sem storage */ }
    }
  }

  // ---------------- textos do jogador ("MEU TEXTO") ----------------
  // Não são apagados pelo APAGAR PROGRESSO: têm o próprio botão de apagar.
  const MAX_TEXTOS = 10;

  function textosProprios() { return ler('textos-proprios', []); }

  // mesmo título substitui; o mais recente fica no topo. Devolve false se a lista está cheia.
  function salvarTextoProprio({ titulo, texto, repetir }) {
    const lista = textosProprios();
    const i = lista.findIndex((t) => t.titulo === titulo);
    if (i === -1 && lista.length >= MAX_TEXTOS) return false;
    if (i !== -1) lista.splice(i, 1);
    lista.unshift({ titulo, texto, repetir: !!repetir });
    gravar('textos-proprios', lista);
    return true;
  }

  function apagarTextoProprio(indice) {
    const lista = textosProprios();
    lista.splice(indice, 1);
    gravar('textos-proprios', lista);
  }

  // ---------------- onboarding ----------------
  // dicas na hora já mostradas, liga/desliga, e borrões já encontrados (almanaque)
  function dicaVista(id) { return ler('dicasVistas', []).includes(id); }
  function marcarDica(id) {
    const vistas = ler('dicasVistas', []);
    if (!vistas.includes(id)) gravar('dicasVistas', [...vistas, id]);
  }
  function reverDicas() { gravar('dicasVistas', []); }
  function dicasLigadas() { return ler('dicasLigadas', true); }

  function tiposEncontrados() { return ler('tiposVistos', ['comum']); }
  function encontrarTipo(tipo) {
    const lista = tiposEncontrados();
    if (!lista.includes(tipo)) gravar('tiposVistos', [...lista, tipo]);
  }

  // efeitos visuais; sem escolha, respeita o "reduzir movimento" do sistema
  function intensidade() {
    const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return ler('intensidade', reduzir ? 'reduzida' : 'normal');
  }

  return {
    ler, gravar, intensidade, recorde, registrarPontuacao, maiorRecorde, apagarRecordes,
    perfil, escolherVisual, historico, capitulosConcluidos, registrarPartida, apagarProgresso,
    textosProprios, salvarTextoProprio, apagarTextoProprio, MAX_TEXTOS,
    dicaVista, marcarDica, reverDicas, dicasLigadas, tiposEncontrados, encontrarTipo,
  };
})();
