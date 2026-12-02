// =========================================================
// main.js — liga telas, botões, teclado e o jogo.
// =========================================================
(() => {
  const $ = (id) => document.getElementById(id);

  let ultimaPartida = { modo: 'sobrevivencia', dif: 'normal', texto: null };
  let textoEscolhido = null;   // { titulo, texto, repetir } vindo da tela MEU TEXTO (null = textos do jogo)
  let bloqueioTeclado = 0; // evita "Enter/Espaço" acidental ao cair nos resultados

  // ---------------- layout do teclado (ABNT2 / US) ----------------
  // Preferência salva; sem ela, pt-* começa em ABNT2 e o resto em US.
  const tecladoSalvo = TTT.Armazenamento.ler('teclado', null);
  let teclado = TTT.TECLADOS[tecladoSalvo]
    ? tecladoSalvo
    : (navigator.language || '').toLowerCase().startsWith('pt') ? 'abnt2' : 'us';

  // No Chrome dá para perguntar ao navegador qual tecla fica à direita do L:
  // "ç" = ABNT2. Só vale enquanto o jogador não escolheu manualmente.
  if (!tecladoSalvo && navigator.keyboard?.getLayoutMap) {
    navigator.keyboard.getLayoutMap()
      .then((mapa) => {
        if (TTT.Armazenamento.ler('teclado', null)) return;
        teclado = mapa.get('Semicolon') === 'ç' ? 'abnt2' : 'us';
        atualizarBotoesTeclado();
      })
      .catch(() => { /* bloqueado (iframe, permissão): fica a suposição pelo idioma */ });
  }

  function atualizarBotoesTeclado() {
    const t = TTT.TECLADOS[teclado];
    for (const btn of document.querySelectorAll('.js-teclado')) {
      btn.innerHTML = `TECLADO: ${t.nome}<small>${t.descricao}</small>`;
    }
    atualizarOpcoes();
  }

  const jogo = new TTT.Jogo($('jogo'), {
    aoAtualizarHud: atualizarHud,
    aoFim: (resultado) => TTT.Telas.ir('resultados', resultado),
    // tutorial da 1ª partida concluído (ou pulado): não aparece de novo
    aoTutorialConcluido: () => TTT.Armazenamento.gravar('viuTutorial', true),
  });

  if (TTT.DEBUG) TTT.jogoAtual = jogo; // acesso pelo console para testes

  // ---------------- HUD ----------------
  const cacheHud = {};
  function definir(id, valor) {
    if (cacheHud[id] === valor) return;
    cacheHud[id] = valor;
    $(id).textContent = valor;
  }

  function atualizarHud(h) {
    definir('hud-pontos', h.pontos);
    definir('hud-onda', h.onda);
    definir('hud-combo', h.combo);
    definir('hud-wpm', h.wpm);

    // chips de bônus (usos ativos), Rechaveado só quando muda
    const chaveChips = JSON.stringify(h.bonusChips);
    if (cacheHud.chips !== chaveChips) {
      cacheHud.chips = chaveChips;
      $('hud-bonus').innerHTML = h.bonusChips
        .map((c) => `<span class="bonus-chip ${c.id}">${c.texto}</span>`)
        .join('');
    }

    atualizarVida(h.vida, h.vidaMax);
  }

  // Vida em blocos: um <span> por bloco (cheio / meio / vazio). Os que mudaram
  // piscam: vermelho ao perder, amarelo ao ganhar. Com 3 ou menos, pulsam.
  function atualizarVida(vida, maximo) {
    const caixa = $('hud-vida');
    if (cacheHud.vidaMax !== maximo) {
      cacheHud.vidaMax = maximo;
      cacheHud.vida = vida;
      caixa.innerHTML = '<span class="bloco"></span>'.repeat(Math.ceil(maximo));
    }
    const anterior = cacheHud.vida;
    if (anterior === vida && caixa.dataset.pronto) return;
    caixa.dataset.pronto = '1';
    cacheHud.vida = vida;

    const blocos = caixa.children;
    for (let i = 0; i < blocos.length; i++) {
      const estado = vida >= i + 1 ? 'cheio' : vida >= i + 0.5 ? 'meio' : 'vazio';
      const antes = anterior >= i + 1 ? 2 : anterior >= i + 0.5 ? 1 : 0;
      const agora = estado === 'cheio' ? 2 : estado === 'meio' ? 1 : 0;
      const b = blocos[i];
      b.className = `bloco ${estado}`;
      if (agora < antes) { void b.offsetWidth; b.classList.add('perdeu'); }
      else if (agora > antes) { void b.offsetWidth; b.classList.add('ganhou'); }
    }
    caixa.classList.toggle('vida-baixa', vida <= 3);
    $('hud-vida-num').textContent = `${String(vida).replace('.', ',')}/${maximo}`;
  }

  // ---------------- teclado virtual (celular / tablet) ----------------
  // Teclados virtuais quase não geram keydown útil (Android manda "Unidentified")
  // e ainda usam composição (IME). Por isso lemos o que chega no <input> invisível.
  const entrada = $('entrada-mobile');
  const SENTINELA = '  '; // sempre há algo para o Backspace apagar (senão ele não gera evento)
  const TOQUE = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  let composto = 0;       // quantos caracteres da composição atual já foram enviados ao jogo

  $('btn-teclado').hidden = !TOQUE;

  function restaurarEntrada() {
    entrada.value = SENTINELA;
    try { entrada.setSelectionRange(SENTINELA.length, SENTINELA.length); } catch (e) { /* ok */ }
  }

  // precisa rodar dentro de um toque/clique, senão o navegador não abre o teclado
  function abrirTeclado() {
    if (!TOQUE) return;
    composto = 0;
    restaurarEntrada();
    entrada.focus();
  }

  function enviarTexto(texto) {
    for (const ch of texto) jogo.teclar(ch); // o espaço fecha a palavra
  }

  entrada.addEventListener('compositionstart', () => { composto = 0; });
  entrada.addEventListener('compositionend', () => { composto = 0; restaurarEntrada(); });

  entrada.addEventListener('input', (e) => {
    const ativo = TTT.Telas.atual === 'jogo' && !jogo.pausado;
    const tipo = e.inputType || '';

    // Durante a composição o IME reenvia a palavra inteira ("m", "ma", "mac"...):
    // mandamos só o que é novo, e o que encolheu vira Backspace.
    if (e.isComposing || tipo === 'insertCompositionText') {
      const atual = e.data || '';
      if (ativo) {
        if (atual.length > composto) enviarTexto(atual.slice(composto));
        else for (let i = atual.length; i < composto; i++) jogo.apagar();
      }
      composto = atual.length;
      return;
    }

    if (ativo) {
      if (tipo === 'insertLineBreak') jogo.usarEscudo();
      else if (tipo.startsWith('delete')) jogo.apagar(tipo === 'deleteWordBackward');
      else if (e.data) enviarTexto(e.data);
      else if (entrada.value.length < SENTINELA.length) jogo.apagar(); // navegador sem inputType
    }
    restaurarEntrada();
  });

  // tocar na área do jogo (re)abre o teclado
  $('palco').addEventListener('click', () => {
    if (TTT.Telas.atual !== 'jogo' || jogo.pausado) return;
    jogo.continuarRelatorio(); // relatório da onda na tela: tocar também continua
    abrirTeclado();
  });

  // Chips de bônus do rodapé (TAB ×N / ESCUDO ×N) também são botões: tocar usa o bônus.
  // preventDefault no touchstart/mousedown impede que o toque tire o foco do campo
  // invisível, então o teclado virtual continua aberto.
  function usarChip(e) {
    const chip = e.target.closest('.bonus-chip');
    if (!chip || TTT.Telas.atual !== 'jogo' || jogo.pausado) return;
    e.preventDefault();
    const usou = chip.classList.contains('escudo') ? jogo.usarEscudo() : jogo.autocompletar();
    if (!usou) {
      // ex.: TAB sem 2 letras digitadas — avisa que o toque foi recebido, mas não valeu
      chip.classList.remove('negado');
      void chip.offsetWidth; // reinicia a animação
      chip.classList.add('negado');
      TTT.Audio.negado();
    }
  }
  $('hud-bonus').addEventListener('touchstart', usarChip, { passive: false });
  $('hud-bonus').addEventListener('mousedown', usarChip);

  // ---------------- pausa ----------------
  function pausar() {
    if (!jogo.pausar()) return;
    TTT.Audio.abafar(true); // música abafada enquanto pausado
    atualizarOpcoes();      // volumes na pausa
    $('btn-pular-tutorial').hidden = !jogo.tutorial; // só enquanto o tutorial da 1ª partida está ativo
    $('overlay-pausa').hidden = false;
    $('overlay-pausa').querySelector('.btn').focus(); // tira o foco do input: fecha o teclado virtual
  }

  function despausar() {
    TTT.Audio.abafar(false);
    $('overlay-pausa').hidden = true;
    document.activeElement?.blur();
    jogo.continuar();
    abrirTeclado();
  }

  // ---------------- ações dos botões ----------------
  const acoes = {
    // JOGAR do menu: textos do jogo
    'ir-jogar'() {
      textoEscolhido = null;
      TTT.Telas.ir('modo');
    },
    'voltar-modo'() { TTT.Telas.ir(textoEscolhido ? 'meu-texto' : 'menu'); },
    jogar(btn) {
      ultimaPartida = { modo: btn.dataset.modo, dif: btn.dataset.dif || 'normal', texto: textoEscolhido };
      TTT.Telas.ir('jogo', ultimaPartida);
    },
    'pular-tutorial'() {
      jogo.pularTutorial();
      despausar();
    },
    'ver-tutorial'(btn) {
      TTT.Armazenamento.gravar('viuTutorial', false);
      btn.innerHTML = 'TUTORIAL LIGADO<small>APARECE NA PRÓXIMA PARTIDA</small>';
    },
    aba(btn) { mostrarAba(btn.dataset.aba, btn.closest('.tela')); },
    // relatório ao fim da onda: inteligente <-> sempre esperar <-> automático
    'alternar-relatorio'(btn, dir = 1) {
      const modos = TTT.RELATORIO_ONDA.modos;
      const atual = TTT.Armazenamento.ler('relatorioOnda', 'inteligente');
      const i = modos.findIndex((m) => m.id === atual);
      TTT.Armazenamento.gravar('relatorioOnda', modos[(i + dir + modos.length) % modos.length].id);
      atualizarOpcoes();
    },
    'alternar-intensidade'(btn, dir = 1) {
      const lista = TTT.INTENSIDADES;
      const i = lista.findIndex((n) => n.id === TTT.Armazenamento.intensidade());
      const novo = lista[(i + dir + lista.length) % lista.length].id;
      TTT.Armazenamento.gravar('intensidade', novo);
      jogo.definirIntensidade(novo); // na pausa, já vale para a partida
      atualizarOpcoes();
    },
    'alternar-dicas'() {
      TTT.Armazenamento.gravar('dicasLigadas', !TTT.Armazenamento.dicasLigadas());
      atualizarOpcoes();
    },
    'rever-dicas'(btn) {
      TTT.Armazenamento.reverDicas();
      btn.innerHTML = 'DICAS LIBERADAS<small>VÃO APARECER DE NOVO NAS PARTIDAS</small>';
    },
    'jogar-novamente'() { TTT.Telas.ir('jogo', ultimaPartida); },
    continuar() { despausar(); },
    pausar() { pausar(); },
    teclado() { abrirTeclado(); },
    encerrar() {
      $('overlay-pausa').hidden = true;
      jogo.encerrar('desistiu');
    },
    'sair-menu'() {
      $('overlay-pausa').hidden = true;
      TTT.Telas.ir('menu');
    },
    'alternar-som'() {
      TTT.Audio.ligado = !TTT.Audio.ligado;
      atualizarOpcoes();
    },
    // diagnóstico (útil no Safari): toca notas e mostra o estado do áudio no botão
    // 1º bipe: direto na saída (sem o mixer). 2º: acorde pelo mixer do jogo.
    'testar-som'(btn) {
      TTT.Audio.garantir();
      TTT.Audio.bipeDireto();
      setTimeout(() => TTT.Audio.combo10(), 700);
      TTT.Musica.tocar('menu');
      setTimeout(() => {
        btn.innerHTML = `TESTAR SOM<small>1º BIPE: DIRETO · 2º: PELO JOGO<br>${TTT.Audio.diagnostico()}<br>${TTT.Audio.mixer()}</small>`;
      }, 900);
    },
    // MÚSICA / EFEITOS em passos de 10%: clique avança (e dá a volta); ←/→ descem/sobem sem dar a volta
    volume(btn, dir) {
      const qual = btn.dataset.volume;
      const atual = Math.round(TTT.Audio.volume(qual) * 10);
      const novo = dir == null ? (atual >= 10 ? 0 : atual + 1) : Math.max(0, Math.min(10, atual + dir));
      TTT.Audio.definirVolume(qual, novo / 10);
      if (qual === 'efeitos') TTT.Audio.acerto(5); // amostra do volume novo
      atualizarOpcoes();
    },
    'alternar-teclado'(btn, dir = 1) {
      const ids = Object.keys(TTT.TECLADOS);
      teclado = ids[(ids.indexOf(teclado) + dir + ids.length) % ids.length];
      TTT.Armazenamento.gravar('teclado', teclado);
      atualizarBotoesTeclado();
    },
    // ações destrutivas: o primeiro clique só arma o botão
    'apagar-recordes'(btn) {
      if (!btn.dataset.armado) {
        btn.dataset.armado = '1';
        btn.innerHTML = 'TEM CERTEZA?<small>CLIQUE DE NOVO PARA APAGAR OS RECORDES</small>';
        return;
      }
      TTT.Armazenamento.apagarRecordes();
      delete btn.dataset.armado;
      btn.innerHTML = 'RECORDES APAGADOS';
    },
    // pede confirmação: o primeiro clique só arma o botão
    'apagar-progresso'(btn) {
      if (!btn.dataset.armado) {
        btn.dataset.armado = '1';
        btn.innerHTML = 'TEM CERTEZA?<small>CLIQUE DE NOVO PARA APAGAR</small>';
        return;
      }
      TTT.Armazenamento.apagarProgresso();
      delete btn.dataset.armado;
      btn.innerHTML = 'PROGRESSO APAGADO';
    },
    'vestir'(btn) {
      const { campo, id } = btn.dataset;
      TTT.Armazenamento.escolherVisual({ [campo]: id });
      montarColecao();
      document.querySelector(`.cartao-visual[data-campo="${campo}"][data-id="${id}"]`)?.focus();
    },
    'ler-capitulo'(btn) {
      const t = TTT.TEXTOS[Number(btn.dataset.indice)];
      $('bib-titulo').textContent = t.titulo.toUpperCase();
      $('bib-texto').textContent = t.texto;
      $('bib-leitura').hidden = false;
    },
  };

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    TTT.Audio.garantir();
    if (btn.dataset.ir) {
      TTT.Audio.confirmar();
      TTT.Telas.ir(btn.dataset.ir);
    } else if (acoes[btn.dataset.acao]) {
      TTT.Audio.confirmar();
      acoes[btn.dataset.acao](btn);
    }
  });

  // ---------------- telas ----------------
  TTT.Telas.registrar('menu', {
    aoEntrar() {
      $('menu-recorde').textContent = TTT.Armazenamento.maiorRecorde();
      const { nivel } = TTT.PROGRESSAO.nivelDe(TTT.Armazenamento.perfil().xp);
      $('menu-perfil').textContent = `NÍVEL ${nivel} · ${TTT.PROGRESSAO.tituloDe(nivel)} ›`;
      TTT.MenuMacaco.iniciar();
    },
    aoSair() { TTT.MenuMacaco.parar(); },
  });

  TTT.Telas.registrar('opcoes', {
    aoEntrar() {
      const tela = $('tela-opcoes');
      atualizarOpcoes();
      mostrarAba('audio', tela);
      // textos originais (depois de "TEM CERTEZA?", "SALVO", diagnóstico...)
      const textos = {
        'apagar-recordes': 'APAGAR RECORDES<small>PONTUAÇÕES MÁXIMAS DE CADA MODO</small>',
        'apagar-progresso': 'APAGAR PROGRESSO<small>NÍVEL, VISUAIS, BIBLIOTECA E HISTÓRICO</small>',
        'rever-dicas': 'REVER DICAS<small>MOSTRA DE NOVO AS DICAS JÁ VISTAS</small>',
        'ver-tutorial': 'VER TUTORIAL DE NOVO<small>APARECE NA PRÓXIMA PARTIDA</small>',
        'testar-som': 'TESTAR SOM<small>TOCA UMA NOTA E MOSTRA O ESTADO DO ÁUDIO</small>',
      };
      for (const [acao, html] of Object.entries(textos)) {
        const btn = tela.querySelector(`[data-acao="${acao}"]`);
        delete btn.dataset.armado;
        btn.innerHTML = html;
      }
    },
  });

  TTT.Telas.registrar('jogo', {
    semFocoAutomatico: true,
    aoEntrar(partida) {
      const modo = TTT.MODOS[partida.modo];
      const dif = TTT.DIFICULDADES[partida.dif] || TTT.DIFICULDADES.normal;
      const nomeModo = partida.texto ? 'MEU TEXTO' : modo.nome;
      $('hud-modo').textContent = modo.temVida ? `${nomeModo} · ${dif.nome}` : `${nomeModo}${partida.texto ? ' · ZEN' : ''}`;
      $('hud-vida-box').hidden = !modo.temVida;
      // nova partida: remonta os blocos sem piscar
      delete cacheHud.vidaMax;
      delete $('hud-vida').dataset.pronto;
      $('overlay-pausa').hidden = true;
      // o texto do jogador é preparado com o teclado atual (com ou sem acentos)
      const fonte = partida.texto;
      const textoProprio = fonte ? {
        titulo: fonte.titulo,
        repetir: fonte.repetir,
        capitulos: TTT.Texto.prepararProprio(fonte.texto, {
          acentos: TTT.TECLADOS[teclado].acentos, titulo: fonte.titulo,
        }).capitulos,
      } : null;
      // primeira partida (ou "VER TUTORIAL DE NOVO"): 3 cartões antes das ondas
      const tutorial = !TTT.Armazenamento.ler('viuTutorial', false);
      jogo.iniciar(partida.modo, partida.dif, teclado, textoProprio, { tutorial });
      abrirTeclado(); // ainda dentro do clique em "JOGAR": o celular permite abrir o teclado
    },
    aoSair() { jogo.parar(); },
  });

  TTT.Telas.registrar('resultados', {
    semFocoAutomatico: true,
    aoEntrar: mostrarResultados,
  });

  TTT.Telas.registrar('escritor', { aoEntrar: mostrarEscritor });
  TTT.Telas.registrar('colecao', {
    aoEntrar() {
      montarColecao();
      mostrarAba('skins', $('tela-colecao'));
    },
  });

  // ---------------- MEU TEXTO ----------------
  Object.assign(acoes, TTT.MeuTexto.acoes);
  TTT.MeuTexto.configurar({
    acentos: () => TTT.TECLADOS[teclado].acentos,
    jogar(texto) {
      textoEscolhido = texto;
      TTT.Telas.ir('modo');
    },
  });
  TTT.Telas.registrar('meu-texto', {
    semFocoAutomatico: true,
    aoEntrar: () => TTT.MeuTexto.aoEntrar(),
    aoSair: () => TTT.MeuTexto.aoSair(),
  });

  // Escolha do modo: com texto próprio, mostra qual é e o VOLTAR volta para MEU TEXTO
  TTT.Telas.registrar('modo', {
    aoEntrar() {
      $('modo-texto').hidden = !textoEscolhido;
      $('modo-texto').textContent = textoEscolhido ? `TEXTO: ${textoEscolhido.titulo}` : '';
      $('tela-modo').dataset.voltar = textoEscolhido ? 'meu-texto' : 'menu';
    },
  });

  // ---------------- onboarding ----------------
  // Abas (manual e opções): mostra o painel "aba-<id>" da tela e marca a aba
  function mostrarAba(id, tela) {
    if (!tela) return;
    for (const btn of tela.querySelectorAll('.btn-aba')) {
      const ativa = btn.dataset.aba === id;
      btn.classList.toggle('ativa', ativa);
      btn.setAttribute('aria-selected', ativa);
    }
    for (const painel of tela.querySelectorAll('.painel')) {
      painel.hidden = painel.id !== `aba-${id}`;
    }
    if (id === 'inimigos') montarAlmanaque();
  }

  // cartões dos borrões: sprite + 1 linha; os ainda não encontrados ficam "???"
  function montarAlmanaque() {
    const vistos = new Set(TTT.Armazenamento.tiposEncontrados());
    const caixa = $('almanaque');
    caixa.innerHTML = '';
    for (const item of TTT.ALMANAQUE) {
      const visto = vistos.has(item.tipo);
      const cartao = document.createElement('div');
      cartao.className = `cartao${visto ? '' : ' cartao-oculto'}`;
      const tela = document.createElement('canvas');
      tela.width = 72;
      tela.height = 72;
      tela.className = 'pixel';
      const c = tela.getContext('2d');
      const vida = item.tipo === 'grande' ? 24 : 12;
      const a = new TTT.Inimigo({ x: 36, y: 40, vel: 0, vida, tipo: item.tipo, camadas: item.tipo === 'carimbo' ? 3 : 0 });
      TTT.Jogo.desenharBorrao(c, a, 0);
      if (!visto) {
        // silhueta: pinta tudo o que foi desenhado de uma cor só
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = TTT.CORES.cinzaEscuro;
        c.fillRect(0, 0, tela.width, tela.height);
      }
      const nome = document.createElement('h3');
      nome.textContent = visto ? item.nome : '???';
      const texto = document.createElement('p');
      texto.textContent = visto ? item.texto : 'AINDA NÃO ENCONTRADO.';
      cartao.append(tela, nome, texto);
      caixa.appendChild(cartao);
    }
    $('almanaque-contagem').textContent = `ENCONTRADOS: ${vistos.size}/${TTT.ALMANAQUE.length}`;
  }

  TTT.Telas.registrar('como-jogar', {
    aoEntrar() {
      mostrarAba('controles', $('tela-como-jogar'));
      $('tela-como-jogar').querySelector('[data-acao="ver-tutorial"]').innerHTML =
        'VER TUTORIAL DE NOVO<small>APARECE NA PRÓXIMA PARTIDA</small>';
    },
  });
  // setas trocam de aba: focar uma aba já a mostra
  for (const btn of document.querySelectorAll('.btn-aba')) {
    btn.addEventListener('focus', () => mostrarAba(btn.dataset.aba, btn.closest('.tela')));
  }
  TTT.Telas.registrar('biblioteca', { aoEntrar: mostrarBiblioteca });

  // ---------------- progressão ----------------
  // largura da barra de XP; com animar=false pula a transição (posição inicial)
  function barraXp(el, n, animar = true) {
    el.classList.toggle('sem-transicao', !animar);
    el.style.width = `${Math.round((n.xpNoNivel / n.xpProximo) * 100)}%`;
  }

  function mostrarEscritor() {
    const P = TTT.PROGRESSAO;
    const perfil = TTT.Armazenamento.perfil();
    const n = P.nivelDe(perfil.xp);
    $('esc-titulo').textContent = `NÍVEL ${n.nivel} · ${P.tituloDe(n.nivel)}`;
    barraXp($('esc-xp-barra'), n, false);
    $('esc-xp').textContent = `${n.xpNoNivel} / ${n.xpProximo} XP`;
    const p = progressoAtual();
    const prox = P.proximoItem(p);
    $('esc-proximo').textContent = prox
      ? `PRÓXIMO: ${prox.nome} COM ${P.requisito(prox)}` : 'COLEÇÃO DOS CAPÍTULOS COMPLETA!';

    const itens = [...P.SKINS, ...P.MAQUINAS];
    $('btn-colecao').innerHTML =
      `COLEÇÃO<small>${itens.filter((i) => P.liberado(i, p)).length}/${itens.length} VISUAIS</small>`;
    $('btn-biblioteca').innerHTML =
      `BIBLIOTECA<small>${TTT.Armazenamento.capitulosConcluidos().length}/${TTT.TEXTOS.length} CAPÍTULOS</small>`;

    const canvas = $('esc-macaco');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    TTT.Sprites.desenharCena(ctx, canvas.width / 2, canvas.height - 4, 4, {
      texto: P.tituloDe(n.nivel).toLowerCase(), skin: perfil.skin, maquina: perfil.maquina,
    });
  }

  function progressoAtual() {
    if (TTT.Armazenamento.ler('tudoLiberado', false)) return { nivel: Infinity, capitulos: Infinity };
    return {
      nivel: TTT.PROGRESSAO.nivelDe(TTT.Armazenamento.perfil().xp).nivel,
      capitulos: TTT.Armazenamento.capitulosConcluidos().length,
    };
  }

  // COLEÇÃO: um cartão por visual; os travados aparecem em silhueta, com o requisito
  function montarColecao() {
    const P = TTT.PROGRESSAO;
    const perfil = TTT.Armazenamento.perfil();
    const p = progressoAtual();
    const grupos = [['skin', P.SKINS, 'colecao-skins'], ['maquina', P.MAQUINAS, 'colecao-maquinas']];
    for (const [campo, lista, caixa] of grupos) {
      $(caixa).innerHTML = '';
      for (const item of lista) {
        const livre = P.liberado(item, p);
        const usando = perfil[campo] === item.id;
        const btn = document.createElement('button');
        btn.className = `btn cartao-visual${usando ? ' usando' : ''}${livre ? '' : ' cartao-oculto'}`;
        btn.disabled = !livre;
        Object.assign(btn.dataset, { acao: 'vestir', campo, id: item.id });
        const tela = document.createElement('canvas');
        tela.width = 150;
        tela.height = 140;
        tela.className = 'pixel';
        const c = tela.getContext('2d');
        TTT.Sprites.desenharCena(c, 75, 134, 3, { skin: perfil.skin, maquina: perfil.maquina, [campo]: item.id });
        if (!livre) {
          c.globalCompositeOperation = 'source-atop';
          c.fillStyle = TTT.CORES.cinzaEscuro;
          c.fillRect(0, 0, tela.width, tela.height);
        }
        const nome = document.createElement('span');
        nome.textContent = livre ? item.nome : '???';
        const estado = document.createElement('small');
        estado.textContent = !livre ? P.requisito(item) : usando ? 'EM USO' : 'USAR';
        btn.append(tela, nome, estado);
        $(caixa).appendChild(btn);
      }
    }
    $('colecao-contagem').textContent = p.capitulos === Infinity
      ? 'TUDO LIBERADO' : `${p.capitulos}/${TTT.TEXTOS.length} CAPÍTULOS · NÍVEL ${p.nivel}`;
  }

  // Comando: na COLEÇÃO, segurar L (ou o título, no toque) por 3 s libera todos os visuais.
  // Repetir desfaz. Não mexe nos capítulos, na XP nem na biblioteca.
  const TEMPO_LIBERAR = 3;
  let segurando = null;

  function soltarLiberar() {
    if (!segurando) return;
    clearInterval(segurando);
    segurando = null;
    if (TTT.Telas.atual === 'colecao') montarColecao();
  }

  function segurarLiberar() {
    if (segurando || TTT.Telas.atual !== 'colecao') return;
    const inicio = performance.now();
    segurando = setInterval(() => {
      if (TTT.Telas.atual !== 'colecao') { soltarLiberar(); return; }
      const p = (performance.now() - inicio) / 1000 / TEMPO_LIBERAR;
      if (p < 1) {
        const cheios = Math.floor(p * 12);
        $('colecao-contagem').textContent = `SEGURE [${'#'.repeat(cheios)}${'-'.repeat(12 - cheios)}]`;
        return;
      }
      alternarTudoLiberado();
      soltarLiberar();
    }, 60);
  }

  function alternarTudoLiberado() {
    const A = TTT.Armazenamento;
    const P = TTT.PROGRESSAO;
    const ligar = !A.ler('tudoLiberado', false);
    A.gravar('tudoLiberado', ligar);
    if (ligar) { TTT.Audio.notaS(); return; }
    // desfez: o que não foi conquistado volta para o padrão
    const perfil = A.perfil();
    const p = progressoAtual();
    if (!P.liberado(P.skin(perfil.skin), p)) A.escolherVisual({ skin: P.SKINS[0].id });
    if (!P.liberado(P.maquina(perfil.maquina), p)) A.escolherVisual({ maquina: P.MAQUINAS[0].id });
    TTT.Audio.negado();
  }

  document.addEventListener('keydown', (e) => {
    if (!e.repeat && e.key.toLowerCase() === 'l' && !e.ctrlKey && !e.metaKey && !e.altKey) segurarLiberar();
  });
  document.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'l') soltarLiberar(); });
  window.addEventListener('blur', soltarLiberar);
  const tituloColecao = document.querySelector('#tela-colecao h2');
  tituloColecao.addEventListener('pointerdown', segurarLiberar);
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) tituloColecao.addEventListener(ev, soltarLiberar);
  tituloColecao.addEventListener('contextmenu', (e) => e.preventDefault()); // toque longo no celular

  function mostrarBiblioteca() {
    const lidos = new Set(TTT.Armazenamento.capitulosConcluidos());
    $('bib-contagem').textContent = `${lidos.size}/${TTT.TEXTOS.length} CAPÍTULOS`;
    $('bib-leitura').hidden = true;
    const lista = $('bib-lista');
    lista.innerHTML = '';
    TTT.TEXTOS.forEach((t, i) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-capitulo';
      if (lidos.has(i)) {
        btn.dataset.acao = 'ler-capitulo';
        btn.dataset.indice = i;
        btn.textContent = `${i + 1}. ${t.titulo.toUpperCase()}`;
      } else {
        btn.disabled = true;
        btn.textContent = `${i + 1}. ???`;
      }
      lista.appendChild(btn);
    });
  }

  function mostrarProgresso(r) {
    const P = TTT.PROGRESSAO;
    const p = TTT.Armazenamento.registrarPartida(r);
    const subiu = p.depois.nivel > p.antes.nivel;
    $('res-nivel').textContent = `NÍVEL ${p.depois.nivel} · ${P.tituloDe(p.depois.nivel)}`;
    $('res-xp-ganho').textContent = `+${p.ganho} XP`;
    $('res-xp-texto').textContent = `${p.depois.xpNoNivel} / ${p.depois.xpProximo} XP`;
    $('res-subiu').hidden = !subiu;
    $('res-subiu').textContent = subiu ? `SUBIU PARA O NÍVEL ${p.depois.nivel}!` : '';
    $('res-desbloqueio').hidden = !p.desbloqueados.length;
    $('res-desbloqueio').textContent = `DESBLOQUEADO: ${p.desbloqueados.map((d) => d.nome).join(', ')} (VEJA EM ESCRITOR › COLEÇÃO)`;
    $('res-ver-escritor').hidden = !p.desbloqueados.length;
    $('res-capitulos').hidden = !p.novosCapitulos;
    $('res-capitulos').textContent = `NOVOS CAPÍTULOS NA BIBLIOTECA: ${p.novosCapitulos}`;

    // barra: parte de onde estava (ou do zero, se subiu de nível) e anda até o novo valor
    const barra = $('res-xp-barra');
    barraXp(barra, subiu ? { xpNoNivel: 0, xpProximo: 1 } : p.antes, false);
    void barra.offsetWidth; // aplica a posição inicial antes de animar
    requestAnimationFrame(() => barraXp(barra, p.depois));

    desenharHistorico(p.entrouNoHistorico);
  }

  // Evolução da rodada: uma barra por onda (WPM), na cor da nota da onda
  function desenharOndas(ondas) {
    $('res-ondas-box').hidden = ondas.length < 2;
    if (ondas.length < 2) return;
    const canvas = $('res-ondas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const maior = Math.max(10, ...ondas.map((o) => o.wpm));
    const passo = canvas.width / Math.max(ondas.length, 12);
    ondas.forEach((o, i) => {
      const alt = Math.max(2, Math.round((o.wpm / maior) * (canvas.height - 6)));
      ctx.fillStyle = TTT.CORES[o.cor] || TTT.CORES.cinza;
      ctx.fillRect(Math.round(i * passo + 1), canvas.height - alt, Math.max(2, Math.round(passo - 3)), alt);
    });
    // melhor onda: nota primeiro (S > A > B > C), depois WPM
    const ordem = TTT.RELATORIO_ONDA.notas.map((n) => n.nota);
    const melhor = ondas.slice().sort((a, b) => ordem.indexOf(a.nota) - ordem.indexOf(b.nota) || b.wpm - a.wpm)[0];
    const contagem = ordem
      .map((n) => [n, ondas.filter((o) => o.nota === n).length])
      .filter(([, q]) => q)
      .map(([n, q]) => `${n}×${q}`)
      .join(' ');
    $('res-ondas-legenda').textContent =
      `MELHOR ONDA: ${melhor.onda} (${melhor.nota}, ${melhor.wpm} WPM) · NOTAS: ${contagem}`;
  }

  // barras com o WPM das últimas partidas; a desta partida em amarelo
  function desenharHistorico(incluiAtual) {
    const canvas = $('res-historico');
    const ctx = canvas.getContext('2d');
    const lista = TTT.Armazenamento.historico();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!lista.length) {
      $('res-media').textContent = 'JOGUE MAIS PARA VER SUA EVOLUÇÃO';
      return;
    }
    const maior = Math.max(10, ...lista.map((h) => h.wpm));
    const passo = canvas.width / 20;
    lista.forEach((h, i) => {
      const alt = Math.max(2, Math.round((h.wpm / maior) * (canvas.height - 6)));
      const atual = incluiAtual && i === lista.length - 1;
      ctx.fillStyle = atual ? TTT.CORES.amarelo : TTT.CORES.azulClaro;
      ctx.fillRect(Math.round(i * passo + 1), canvas.height - alt, Math.max(2, Math.round(passo - 3)), alt);
    });
    const ultimas = lista.slice(-10);
    const media = Math.round(ultimas.reduce((s, h) => s + h.wpm, 0) / ultimas.length);
    $('res-media').textContent = `MÉDIA DAS ÚLTIMAS ${ultimas.length}: ${media} WPM`;
  }

  // Preenche os valores das linhas de ajuste (OPÇÕES e pausa): [data-valor] e [data-desc]
  function atualizarOpcoes() {
    const id = TTT.Armazenamento.ler('relatorioOnda', 'inteligente');
    const modo = TTT.RELATORIO_ONDA.modos.find((m) => m.id === id) || TTT.RELATORIO_ONDA.modos[0];
    const t = TTT.TECLADOS[teclado];
    const fx = TTT.INTENSIDADES.find((n) => n.id === TTT.Armazenamento.intensidade()) || TTT.INTENSIDADES[0];
    const valores = {
      intensidade: fx.nome,
      som: TTT.Audio.ligado ? 'LIGADO' : 'DESLIGADO',
      musica: `${Math.round(TTT.Audio.volume('musica') * 100)}%`,
      efeitos: `${Math.round(TTT.Audio.volume('efeitos') * 100)}%`,
      dicas: TTT.Armazenamento.dicasLigadas() ? 'LIGADAS' : 'DESLIGADAS',
      relatorio: modo.nome,
      teclado: t.nome,
    };
    const descricoes = { intensidade: fx.descricao, relatorio: modo.descricao, teclado: t.descricao };
    for (const el of document.querySelectorAll('[data-valor]')) el.textContent = valores[el.dataset.valor] ?? '';
    for (const el of document.querySelectorAll('[data-desc]')) el.textContent = descricoes[el.dataset.desc] ?? '';
  }

  function mostrarResultados(r) {
    // texto próprio não conta para o recorde (textos diferentes não são comparáveis)
    const { recorde, novo } = r.textoProprio
      ? { recorde: TTT.Armazenamento.recorde(r.modo, r.dificuldade), novo: false }
      : TTT.Armazenamento.registrarPontuacao(r.modo, r.dificuldade, r.pontos);

    $('res-titulo').textContent = r.motivo === 'concluiu' ? 'MANUSCRITO CONCLUÍDO!'
      : r.motivo === 'derrota' ? 'FIM DE JOGO' : 'PARTIDA ENCERRADA';
    const partes = r.modo === 'zen' ? [r.modoNome] : [r.modoNome, r.dificuldadeNome];
    if (r.textoProprio) partes.unshift(`MEU TEXTO: ${r.textoProprio.titulo}`);
    $('res-sub').textContent = [...partes, `TECLADO ${r.tecladoNome}`].join(' · ');
    $('res-recorde').hidden = !novo;
    $('res-pontos').textContent = r.pontos;
    $('res-onda').textContent = r.onda;
    $('res-palavras').textContent = r.palavras;
    $('res-wpm').textContent = r.wpm;
    $('res-precisao').textContent = `${r.precisao}%`;
    $('res-combo').textContent = r.maiorCombo;
    $('res-tempo').textContent = TTT.Texto.formatarTempo(r.tempo);
    $('res-melhor').textContent = recorde;
    mostrarProgresso(r);
    desenharOndas(r.ondas || []);

    // O tema: quão improvável seria um macaco digitar isso por acaso?
    const texto = r.manuscrito.join(' ');
    if (texto) {
      $('res-texto').textContent = texto;
      const expoente = Math.floor(texto.length * Math.log10(27)); // 26 letras + espaço
      $('res-chance').textContent =
        `CHANCE DE UM MACACO DIGITAR ISSO AO ACASO: 1 EM 10^${expoente}`;
    } else {
      $('res-texto').textContent = '(PÁGINA EM BRANCO... O MACACO AINDA ESTÁ PENSANDO.)';
      $('res-chance').textContent = '';
    }

    bloqueioTeclado = performance.now() + 800;
    setTimeout(() => {
      if (TTT.Telas.atual === 'resultados') TTT.Telas.focarPrimeiroBotao('resultados');
    }, 800);
  }

  // ---------------- teclado ----------------
  document.addEventListener('keydown', (e) => {
    TTT.Audio.garantir();

    if (performance.now() < bloqueioTeclado) {
      e.preventDefault();
      return;
    }

    if (TTT.Telas.atual === 'jogo' && !jogo.pausado) {
      if (e.key === 'Escape') { e.preventDefault(); pausar(); return; }
      if (e.key === 'Tab') { e.preventDefault(); jogo.autocompletar(); return; }
      if (e.key === 'Enter') { e.preventDefault(); jogo.usarEscudo(); return; } // libera a onda do escudo
      // com o campo do teclado virtual focado, letras, espaço e Backspace chegam pelo evento
      // "input" (no Android o keydown nem sempre impede o caractere; tratar aqui contaria 2x)
      if (e.target === entrada) return;
      if (e.key === ' ') { e.preventDefault(); jogo.teclar(' '); return; } // fecha a palavra
      if (e.key === 'Backspace') { e.preventDefault(); jogo.apagar(e.ctrlKey || e.altKey || e.metaKey); return; }
      if (TTT.DEBUG && ['1', '2', '3'].includes(e.key)) {
        TTT.Bonus.ativar(jogo, ['autocompletar', 'escudo', 'vida'][Number(e.key) - 1]);
        return;
      }
      // ?debug: 4..7 criam um borrão especial na hora
      if (TTT.DEBUG && ['4', '5', '6', '7'].includes(e.key)) {
        jogo.debugCriar(['respingo', 'carimbo', 'traca', 'corretivo'][Number(e.key) - 4]);
        return;
      }
      if (e.ctrlKey || e.metaKey) return;
      // e.key === 'Dead' (acento morto) é ignorado; a letra acentuada vem no próximo evento
      if (e.key.length === 1) {
        e.preventDefault();
        jogo.teclar(e.key);
      }
      return;
    }

    navegarMenu(e);
  });

  function navegarMenu(e) {
    const escopo = TTT.Telas.atual === 'jogo'
      ? $('overlay-pausa')
      : document.querySelector('.tela.ativa');
    if (!escopo) return;

    // num campo de texto (MEU TEXTO), setas movem o cursor e Esc só sai do campo
    const campo = e.target.closest?.('input, textarea');
    if (campo && campo.type !== 'file') {
      if (e.key === 'Escape') { e.preventDefault(); campo.blur(); }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      if (TTT.Telas.atual === 'jogo') despausar();
      else if (TTT.Telas.voltar()) TTT.Audio.navegar();
      return;
    }

    const delta = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!delta) return;
    e.preventDefault();

    // ←/→ numa linha de ajuste mudam o valor; numa aba, vão para a aba vizinha
    const lateral = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    const focado = document.activeElement;
    if (lateral && focado?.classList.contains('ajuste') && acoes[focado.dataset.acao]) {
      acoes[focado.dataset.acao](focado, delta);
      TTT.Audio.navegar();
      return;
    }
    if (lateral && focado?.classList.contains('btn-aba')) {
      const abas = [...focado.parentElement.querySelectorAll('.btn-aba')];
      abas[(abas.indexOf(focado) + delta + abas.length) % abas.length].focus();
      TTT.Audio.navegar();
      return;
    }

    const botoes = [...escopo.querySelectorAll('.btn:not([disabled])')].filter((b) => b.offsetParent !== null);
    if (!botoes.length) return;
    const i = botoes.indexOf(document.activeElement);
    const proximo = i === -1 ? 0 : (i + delta + botoes.length) % botoes.length;
    botoes[proximo].focus();
    TTT.Audio.navegar();
  }

  // pausa automática ao trocar de aba/janela
  window.addEventListener('blur', () => {
    if (TTT.Telas.atual === 'jogo') pausar();
  });

  // ---------------- música por tela ----------------
  // jogo: faixa adaptativa; resto: faixa calma do menu (nos resultados, depois da queda da derrota)
  let esperaTrilha = null;
  TTT.Telas.aoMudar = (id) => {
    clearTimeout(esperaTrilha);
    if (id !== 'jogo') TTT.Audio.abafar(false);
    if (id === 'jogo') TTT.Musica.tocar('jogo');
    else if (id === 'resultados') esperaTrilha = setTimeout(() => TTT.Musica.tocar('menu'), 1600);
    else TTT.Musica.tocar('menu');
  };

  // ---------------- início ----------------
  atualizarBotoesTeclado();
  TTT.Telas.ir('menu');
})();
