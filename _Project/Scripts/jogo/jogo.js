// =========================================================
// Jogo — loop principal, ondas, digitação, pontuação e render.
//
// Dinâmica: o texto corrido fica na página (embaixo, estilo monkeytype).
// Cada palavra certa vira um tiro contra os borrões de tinta que descem
// até o macaco. Atiradores lançam gotas que corrompem palavras à frente.
//
// Estados: 'contagem' -> 'jogando' <-> 'pausado'
//                         'jogando' -> 'derrota' -> 'fim'
//                         'jogando' -> 'vitoria' -> 'fim' (texto próprio concluído)
//                         (qualquer) -> 'fim' via encerrar()
// =========================================================
(() => {
  const { LARGURA, ALTURA, CORES, FONTE } = TTT;

  const ESCALA = 3;                              // tamanho do pixel do macaco
  const PAGINA = { x: 20, y: 340, w: LARGURA - 40, h: ALTURA - 340 - 8 };
  // o papel da máquina "entra" na página: a base da cena fica um pouco abaixo do topo dela
  const BASE_CENA = PAGINA.y + 5 * ESCALA;
  const GEO = TTT.Sprites.geometria(LARGURA / 2, BASE_CENA, ESCALA);
  const JOGADOR = GEO.centro;                    // ponto que os inimigos perseguem
  const RAIO_COLISAO = 30;
  const FONTE_PAGINA_MIN = 18;   // px no canvas (desktop)
  const FONTE_PAGINA_MAX = 28;
  const TAMANHO_NA_TELA = 12;    // px reais desejados na tela, mesmo com o canvas encolhido

  const VISUAL = TTT.Borroes.VISUAL; // cores de cada tipo de borrão: [corpo, brilho]

  // modificadores de cada tipo sobre o borrão comum da onda
  const TIPOS = {
    grande:    { vida: 2, vel: 0.7 },
    respingo:  { vida: 0.8, vel: 1 },
    carimbo:   { vida: 0.9, vel: 0.7, camadas: 3 },
    traca:     { vida: 0.8, vel: 0.9 },
    corretivo: { vida: 0.6, vel: 1 },
  };

  // pill mostrada na primeira aparição de cada tipo na partida
  const NOVO = {
    atirador:  'NOVO: ATIRADOR · CORROMPE PALAVRAS',
    respingo:  'NOVO: RESPINGO · ESTOURA EM GOTINHAS',
    carimbo:   'NOVO: CARIMBO · 3 CAMADAS',
    traca:     'NOVO: TRAÇA · ESPELHA PALAVRAS',
    corretivo: 'NOVO: CORRETIVO · ESCONDE O TEXTO',
  };

  const DIST_PERIGO = 140;   // px até o macaco em que o alerta de perigo começa

  // combo de palavras certas multiplica o dano dos tiros
  function multiplicador(combo) {
    if (combo >= 25) return 2;
    if (combo >= 10) return 1.5;
    return 1;
  }

  class Jogo {
    // eventos: { aoAtualizarHud(hud), aoFim(resultado) }
    constructor(canvas, eventos) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.eventos = eventos;
      this.raf = null;
      this.estado = 'parado';
      this._quadro = this._quadro.bind(this);
      this.estrelas = Array.from({ length: 50 }, () => ({
        x: Math.random() * LARGURA,
        y: Math.random() * PAGINA.y,
        v: 6 + Math.random() * 20,
        t: Math.random() < 0.2 ? 4 : 2,
      }));
    }

    // ---------------- ciclo de vida ----------------
    // textoProprio (opcional): { titulo, capitulos: [{ titulo, texto }], repetir } — "MEU TEXTO"
    // opcoes: { tutorial } — primeira partida: 3 cartões antes das ondas (ScriptableObjects/tutorial.js)
    iniciar(modoId, difId, tecladoId, textoProprio = null, opcoes = {}) {
      this.partidaId = (this.partidaId || 0) + 1; // invalida o quadro de uma partida anterior
      this.textoProprio = textoProprio;
      this.modo = TTT.MODOS[modoId];
      this.dif = TTT.DIFICULDADES[difId] || TTT.DIFICULDADES.normal;
      this.teclado = TTT.TECLADOS[tecladoId] || TTT.TECLADOS.abnt2;

      // Bônus que curam vida não fazem sentido no modo zen (não há vida)
      const tiposBonus = Object.keys(TTT.BONUS).filter((id) => {
        const def = TTT.BONUS[id];
        return (def.usos || def.instantaneo) && (this.modo.temVida || !def.cura);
      });
      this.pagina = new TTT.Pagina({
        acentos: this.teclado.acentos,
        chanceBonus: this.dif.chanceBonus,
        tiposBonus,
        textos: textoProprio?.capitulos,
        repetir: textoProprio?.repetir,
      });

      this.inimigos = [];
      this.tiros = [];
      this.gotas = [];
      this.particulas = [];
      this.mortes = [];          // borrões morrendo (só visual)
      this.aneis = [];           // ondas de choque (só visual)
      this.vidaMax = this.dif.vida;   // blocos de vida (ScriptableObjects/config.js)
      this.vida = this.vidaMax;
      this.onda = 0;
      this.filaOnda = [];        // tipos que ainda vão entrar nesta onda, em ordem
      this.timerSpawn = 0;
      this.respiro = null;       // segundos de calma até a próxima onda (null = não está em respiro)
      this.tiposEnsinados = new Set(); // tipos que já tiveram a onda de apresentação
      this.stats = {
        pontos: 0, acertos: 0, erros: 0, caracteres: 0,
        palavras: 0, palavrasErradas: 0, abatidos: 0, desarmadas: 0, capitulos: 0,
        perdidas: 0, combo: 0, maiorCombo: 0, tempo: 0,
        apagadas: 0, tabsUsados: 0,
      };
      // onboarding: tutorial da 1ª partida (passo atual) e dicas na hora (fila, uma de cada vez)
      this.tutorial = opcoes.tutorial ? { passo: -1, base: null, espera: 0, tempo: 0 } : null;
      this.dicasLigadas = TTT.Armazenamento.dicasLigadas();
      this.filaDicas = [];
      this.dicaAtual = null;
      this.manuscrito = [];
      this.capitulosConcluidos = []; // índices de TTT.TEXTOS terminados nesta partida
      this.visual = TTT.Armazenamento.perfil(); // skin e máquina escolhidas
      this.usosTab = 0;      // usos do AUTO-COMPLETAR (pagos pela palavra especial rosa)
      this.usosEscudo = 0;   // usos do ESCUDO (pagos pela palavra especial azul)
      this.tremor = 0;           // 0..1; o deslocamento cresce com o quadrado
      this.congelado = 0;        // micropausa do combate
      this.esperaPausa = 0;      // evita micropausas em sequência
      this.flashErro = 0;
      this.aviso = null;
      this.avisoBonus = null;
      this.macaco = new TTT.Macaco();
      this.tiposVistos = new Set();
      this.perigo = null;     // { nivel 0..1, lado: 'esq' | 'dir' | 'centro' }
      this.timerBip = 0;
      this.timerCoracao = 0;  // batida com a vida baixa
      // relatório ao fim de cada onda (só na sobrevivência)
      this.ondas = [];          // { onda, wpm, precisao, vidaPerdida, nota } de cada onda concluída
      this.relatorio = null;    // cartão (aguardando ESPAÇO) ou faixa compacta do fim da onda
      this.definirIntensidade(TTT.Armazenamento.intensidade());
      this.modoRelatorio = TTT.Armazenamento.ler('relatorioOnda', 'inteligente');
      this.inicioOnda = null;   // retrato das estatísticas no começo da onda
      this.vidaPerdidaOnda = 0;

      // Em tela pequena (celular) o canvas encolhe; aumentamos a fonte para continuar legível
      const escalaTela = (this.canvas.clientWidth || LARGURA) / LARGURA;
      this.tamPagina = Math.round(Math.min(FONTE_PAGINA_MAX,
        Math.max(FONTE_PAGINA_MIN, TAMANHO_NA_TELA / escalaTela)));
      // limites que o recuo dos inimigos respeita
      this.area = { largura: LARGURA, margem: 8, topo: 24 };

      this.estado = 'contagem';
      this.contagem = this.tutorial ? 2 : 3;

      this.parar();
      this.ultimoT = performance.now();
      this.raf = requestAnimationFrame(this._quadro);
    }

    parar() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
    }

    get pausado() { return this.estado === 'pausado'; }

    pausar() {
      if (this.estado !== 'jogando' && this.estado !== 'contagem') return false;
      this.estadoAntesPausa = this.estado;
      this.estado = 'pausado';
      return true;
    }

    continuar() {
      if (this.estado !== 'pausado') return;
      this.estado = this.estadoAntesPausa;
      this.ultimoT = performance.now();
    }

    encerrar(motivo = 'desistiu') {
      if (this.estado === 'fim' || this.estado === 'parado') return;
      this.estado = 'fim';
      this.parar();
      this.eventos.aoFim(this.resultado(motivo));
    }

    // ---------------- entrada ----------------
    // Letras e espaço vão para a página; ela diz o que aconteceu.
    teclar(tecla) {
      if (this.estado !== 'jogando') return;
      if (this.relatorio?.aguardando) { if (tecla === ' ') this.continuarRelatorio(); return; }
      const ev = this.pagina.digitar(tecla === ' ' ? ' ' : tecla.toLowerCase());
      if (!ev) return;

      if (ev.tipo === 'acerto') {
        this.stats.acertos++;
        this.macaco.teclar();
        TTT.Audio.tecla();
      } else if (ev.tipo === 'erro') {
        this._errarTecla(ev);
      } else {
        this._fecharPalavra(ev);
      }
    }

    // Backspace: apaga a última letra; com tudo=true (Ctrl+Backspace) apaga a palavra atual.
    // Na palavra vazia, reabre a anterior se ela foi fechada errada: desfaz a contagem dela.
    apagar(tudo = false) {
      if (this.estado !== 'jogando' || this.relatorio?.aguardando) return;
      const r = this.pagina.apagar(tudo);
      if (!r) return;
      this.stats.apagadas++;
      if (r.reabriu) {
        const s = this.stats;
        s.palavrasErradas = Math.max(0, s.palavrasErradas - 1);
        this.manuscrito.pop();
        if (r.reabriu.fimTrecho) {
          s.capitulos = Math.max(0, s.capitulos - 1);
          s.pontos -= 200;
          this.capitulosConcluidos.pop();
          // devolve a cura do capítulo (senão fechar e reabrir viraria vida infinita)
          if (r.reabriu.curaCapitulo) {
            this.vida = Math.max(0.5, this.vida - r.reabriu.curaCapitulo);
            r.reabriu.curaCapitulo = 0;
          }
        }
      }
      this.macaco.teclar();
      TTT.Audio.apagar();
    }

    // Bônus "auto-completar": TAB (com usos acumulados) termina a palavra atual.
    // Exige pelo menos 2 letras já digitadas, todas certas.
    autocompletar() {
      if (this.estado !== 'jogando' || this.relatorio?.aguardando || this.usosTab <= 0) return false;
      const ev = this.pagina.completarAtual();
      if (!ev) return false;
      this.usosTab--;
      this.stats.tabsUsados++;
      this.stats.acertos += ev.faltam;
      TTT.Audio.completar();
      this._fecharPalavra(ev);
      return true;
    }

    // ENTER (com usos do bônus ESCUDO): onda que empurra os borrões próximos
    // e apaga a tinta da página (pavios e gotas a caminho).
    usarEscudo() {
      if (this.estado !== 'jogando' || this.relatorio?.aguardando || this.usosEscudo <= 0) return false;
      this.usosEscudo--;
      TTT.Audio.escudo();
      this.macaco.tocar('escudo');
      this._explodir(JOGADOR.x, JOGADOR.y, CORES.azulClaro, 26);
      this._anel(JOGADOR.x, JOGADOR.y, 220, CORES.azulClaro);
      this._tremer(0.35);

      const raio = 220;    // só empurra quem está perto
      const empurrao = 100;
      for (const a of this.inimigos) {
        if (!a.vivo) continue;
        const dx = a.x - JOGADOR.x;
        const dy = a.y - JOGADOR.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > raio) continue;
        a.x = Math.min(Math.max(a.x + (dx / d) * empurrao, this.area.margem + a.raio),
          LARGURA - this.area.margem - a.raio);
        a.y = Math.min(Math.max(a.y + (dy / d) * empurrao, this.area.topo), JOGADOR.y - 10);
        a.recuo = 90; // recuo máximo, decai sozinho
      }

      for (const g of this.gotas) this._explodir(g.x, g.y, CORES.azulClaro, 6);
      this.gotas = [];
      this.pagina.limparCorrupcao();
      this.pagina.desfazerEspelhos();
      return true;
    }

    _errarTecla(ev) {
      if (ev.perdeuBonus) this.avisoBonus = { texto: 'BÔNUS PERDIDO', tempo: 1.2, cor: CORES.vermelho };
      if (ev.perdeuBonus) TTT.Audio.bonusPerdido();
      this.stats.erros++;
      this._dica('erro_letra');
      this._tremer(0.15);
      this.flashErro = 0.12;
      TTT.Audio.erro();
      this.macaco.tocar('erro');
      this._perderVida(this.dif.dano.tecla);
    }

    // Espaço (ou TAB) fechou a palavra: certa dispara, errada só pula.
    _fecharPalavra(ev) {
      const s = this.stats;
      const w = ev.palavra;
      this.macaco.palavra();
      this.manuscrito.push(w.digitado);

      if (ev.ok) {
        s.palavras++;
        s.caracteres += w.texto.length + 1; // + o espaço (padrão de WPM do monkeytype)
        s.combo++;
        s.maiorCombo = Math.max(s.maiorCombo, s.combo);
        if (s.combo === 10) this._dica('combo10');
        // hitsound: a nota sobe na escala com o combo; marcos tocam o "finish"
        if (s.combo === 10 || s.combo === 25) this.macaco.tocar(`combo${s.combo}`);
        if (s.combo === 25) this._confete(26);
        if (s.combo === 25) TTT.Audio.combo25();
        else if (s.combo === 10) TTT.Audio.combo10();
        else TTT.Audio.acerto(s.combo);
        s.pontos += Math.round(w.texto.length * 10 * (1 + Math.min(s.combo, 50) * 0.1));
        this._disparar(w.texto, Math.round(w.texto.replace(/[.,]/g, '').length * multiplicador(s.combo)));
        if (this.pagina.bonusAtivo(w)) TTT.Bonus.ativar(this, w.bonus); // paga o bônus da palavra especial
        else if (this.pagina.respiro) this._bonusDoRespiro();
        if (ev.desarmou) {
          s.desarmadas++;
          s.pontos += 50;
          this.avisoBonus = { texto: 'TINTA DESARMADA +50', tempo: 1.2, cor: CORES.amarelo };
          TTT.Audio.desarmar();
        }
      } else {
        s.palavrasErradas++;
        this._dica('palavra_errada');
        this._zerarCombo();
        TTT.Audio.palavraErrada();
        this.macaco.tocar('palavraErrada');
        // fechar a palavra errada custa vida (corrigir antes do espaço não custa)
        if (this._perderVida(this.dif.dano.palavraErrada)) {
          const d = this.dif.dano.palavraErrada;
          this.avisoBonus = { texto: `PALAVRA ERRADA -${d === 0.5 ? '1/2' : d} VIDA`, tempo: 1, cor: CORES.vermelho };
          this._tremer(0.3);
        }
        if (ev.explodiu) this._explodirPalavra(w);
      }

      if (ev.capitulo) {
        s.capitulos++;
        this.capitulosConcluidos.push(w.indiceTexto);
        s.pontos += 200;
        // concluir um capítulo cura um pouco (guardado na palavra: o Backspace pode desfazer)
        w.curaCapitulo = this._curar(this.dif.curaCapitulo || 0);
        this.aviso = { texto: `CAPÍTULO ${ev.capitulo} CONCLUÍDO`, tempo: 1.6 };
        this.macaco.tocar('capitulo');
        this._confete(18);
        TTT.Audio.capitulo();
      }

      // o texto do jogador chegou ao fim (sem repetir): vitória
      if (ev.fimTexto) {
        this._confete(60);
        TTT.Audio.vitoria();
        this.estado = 'vitoria'; // o macaco comemora antes dos resultados
        this.timerFim = 1.6;
        this.aviso = { texto: 'MANUSCRITO CONCLUÍDO!', tempo: 99 };
        this.macaco.tocar('vitoria');
      }
    }

    // Mira no inimigo mais perto do macaco que ainda não vai morrer com os tiros a caminho
    _disparar(palavra, dano) {
      const alvo = this._proximoAlvo();
      if (!alvo) return; // ninguém para acertar: a palavra só vale pontos
      const tiro = new TTT.Tiro(GEO.disparo.x, GEO.disparo.y, alvo, palavra, dano);
      // carimbo: enquanto há camadas livres, o tiro só vai gastar uma camada
      if (alvo.camadas - alvo.tirosAbsorvidos > 0) {
        tiro.absorve = true;
        alvo.tirosAbsorvidos++;
      } else {
        alvo.danoPendente += dano;
      }
      this.tiros.push(tiro);
      TTT.Audio.disparo();
    }

    // quem leva o próximo tiro: o mais perto que ainda não vai morrer com os tiros a caminho
    _proximoAlvo() {
      let alvo = null;
      let melhor = Infinity;
      let reserva = null;
      let melhorReserva = Infinity;
      for (const a of this.inimigos) {
        if (!a.vivo) continue;
        const d = Math.hypot(a.x - JOGADOR.x, a.y - JOGADOR.y);
        const camadasLivres = a.camadas - a.tirosAbsorvidos > 0;
        if ((camadasLivres || a.vida - a.danoPendente > 0) && d < melhor) { alvo = a; melhor = d; }
        if (d < melhorReserva) { reserva = a; melhorReserva = d; }
      }
      return alvo || reserva;
    }

    _acertarInimigo(tiro) {
      const a = tiro.alvo;
      if (tiro.absorve) {
        a.tirosAbsorvidos = Math.max(0, a.tirosAbsorvidos - 1);
        if (!a.vivo) return;
        a.camadas = Math.max(0, a.camadas - 1);
        a.empurrar(1);
        this._explodir(a.x, a.y, CORES.cinza, 8);
        this._morrer(a, 'camada');
        TTT.Audio.rasgar();
        return;
      }
      a.danoPendente = Math.max(0, a.danoPendente - tiro.dano);
      if (!a.vivo) return;
      a.vida -= tiro.dano;
      a.empurrar(tiro.dano);
      this._explodir(a.x, a.y, CORES.amarelo, 4);
      if (a.vida > 0) { TTT.Audio.acertoInimigo(); return; }
      a.vivo = false;
      this.stats.abatidos++;
      this.stats.pontos += a.vidaMax * 5;
      this._explodir(a.x, a.y, VISUAL[a.tipo][1], a.tipo === 'gotinha' ? 8 : 22, 'tinta');
      const forte = a.tipo === 'grande' || a.tipo === 'carimbo';
      this._tremer(forte ? 0.45 : a.tipo === 'gotinha' ? 0.1 : 0.22);
      if (forte) {
        this._anel(a.x, a.y, 90, CORES.branco);
        this._micropausa(0.06);
      }
      this._morrer(a);
      TTT.Audio.morte(a.tipo);
      if (a.tipo === 'respingo') this._estourarRespingo(a);
    }

    // Respiro entre ondas (sem borrões): toda palavra certa paga um bônus sorteado
    _bonusDoRespiro() {
      const tipos = Object.keys(TTT.BONUS).filter((id) => {
        const def = TTT.BONUS[id];
        if (def.cura && (!this.modo.temVida || this.vida >= this.vidaMax)) return false;
        return Boolean(def.usos || def.instantaneo);
      });
      if (tipos.length) TTT.Bonus.ativar(this, TTT.Texto.sortear(tipos));
    }

    // animação de morte; o inimigo já não existe para o jogo
    _morrer(inimigo, tipo) {
      if (this.mortes.length >= 24) this.mortes.shift();
      this.mortes.push(TTT.Borroes.criarMorte(inimigo, tipo));
    }

    // Respingo estoura em 3 gotinhas rápidas, em leque (não contam na fila da onda)
    _estourarRespingo(a) {
      for (let i = -1; i <= 1; i++) {
        this.inimigos.push(new TTT.Inimigo({
          x: Math.min(Math.max(a.x + i * 26, 20), LARGURA - 20),
          y: a.y - 6 + Math.abs(i) * 10,
          vel: this._velocidade() * 1.8,
          vida: 2,
          tipo: 'gotinha',
          raio: 8,
        }));
      }
    }

    // ---------------- ondas e spawn ----------------
    _novaOnda() {
      this.onda++;
      this.relatorio = null;
      const s = this.stats;
      this.inicioOnda = { acertos: s.acertos, erros: s.erros, caracteres: s.caracteres, tempo: s.tempo };
      this.vidaPerdidaOnda = 0;
      this.filaOnda = this._montarOnda();
      this.timerSpawn = 1;
      const forte = this._ritmoOnda(this.onda) > 1;
      this.aviso = { texto: forte ? `ONDA ${this.onda} · FORTE` : `ONDA ${this.onda}`, tempo: 2 };
      if (forte) TTT.Audio.ondaForte();
      else TTT.Audio.onda();
    }

    // Dente de serra: cada 4ª onda é forte e a seguinte dá um alívio
    _ritmoOnda(onda) {
      if (onda % 4 === 0) return 1.35;
      if (onda > 4 && onda % 4 === 1) return 0.85;
      return 1;
    }

    // Composição da onda por orçamento (como o "Director" do Risk of Rain):
    // cada tipo custa pontos (TTT.INIMIGOS); tipos recém-liberados entram uma vez,
    // garantidos, no começo da onda (ensinar antes de testar); o resto do orçamento
    // é gasto em sorteios ponderados. A fila sai em ordem crescente de força.
    _montarOnda(onda = this.onda) {
      const tabela = this.dif.inimigos || {};
      const custo = (tipo) => TTT.INIMIGOS[tipo].custo;
      const { base, porOnda } = this.dif.orcamento;
      let orcamento = (base + porOnda * (onda - 1)) * this._ritmoOnda(onda);
      const conta = {};
      const maximo = (tipo, regra) => {
        if (regra.maxDepois && onda >= regra.maxDepois.onda) return regra.maxDepois.max;
        return regra.max ?? Infinity;
      };

      const ensinar = [];
      const liberados = Object.entries(tabela).filter(([, regra]) => onda >= regra.onda);
      for (const [tipo] of liberados) {
        if (this.tiposEnsinados.has(tipo)) continue;
        this.tiposEnsinados.add(tipo);
        ensinar.push(tipo);
        conta[tipo] = 1;
        orcamento -= custo(tipo);
      }

      const resto = [];
      while (orcamento >= custo('comum')) {
        const opcoes = [['comum', TTT.INIMIGOS.comum.peso]];
        for (const [tipo, regra] of liberados) {
          if (ensinar.includes(tipo)) continue; // na onda de apresentação, o tipo novo vem sozinho
          if (custo(tipo) <= orcamento && (conta[tipo] || 0) < maximo(tipo, regra)) opcoes.push([tipo, regra.peso]);
        }
        let sorteio = Math.random() * opcoes.reduce((s, [, peso]) => s + peso, 0);
        let tipo = opcoes[0][0];
        for (const [t, peso] of opcoes) {
          sorteio -= peso;
          if (sorteio <= 0) { tipo = t; break; }
        }
        resto.push(tipo);
        conta[tipo] = (conta[tipo] || 0) + 1;
        orcamento -= custo(tipo);
      }

      // intensidade crescente dentro da onda (com um pouco de mistura)
      const ordenado = resto
        .map((tipo) => ({ tipo, chave: custo(tipo) + Math.random() * 1.5 }))
        .sort((a, b) => a.chave - b.chave)
        .map((x) => x.tipo);
      return [...ensinar, ...ordenado];
    }

    _maxNaTela() {
      const { base, porOnda, teto } = this.dif.maxNaTela;
      return Math.min(teto, Math.floor(base + porOnda * (this.onda - 1)));
    }

    _intervaloSpawn() {
      const base = Math.max(1.6, 4.2 - this.onda * 0.25) * this.dif.ritmo;
      return base * (0.7 + Math.random() * 0.6);
    }

    _velocidade() {
      return this.dif.velocidade * (1 + this.dif.aceleracao * (this.onda - 1));
    }

    // tira o próximo tipo da fila da onda e o coloca na tela
    _criarInimigo() {
      const tipo = this.filaOnda.shift();
      const vida = Math.round(this.dif.vidaInimigo + (this.onda - 1) * this.dif.vidaPorOnda);
      const vel = this._velocidade() * (0.85 + Math.random() * 0.3);
      // sorteia algumas posições e fica com a mais longe dos recém-nascidos
      const vizinhos = this.inimigos.filter((a) => a.y < 80);
      let x = 0;
      let melhorDist = -1;
      for (let i = 0; i < 8; i++) {
        const cand = 50 + Math.random() * (LARGURA - 100);
        const dist = Math.min(Infinity, ...vizinhos.map((a) => Math.abs(a.x - cand)));
        if (dist > melhorDist) { x = cand; melhorDist = dist; }
      }
      this._adicionarInimigo(tipo, x, vel, vida);
    }

    _adicionarInimigo(tipo, x, vel, vida) {
      const mod = TIPOS[tipo];
      if (mod) {
        vida = Math.max(2, Math.round(vida * mod.vida));
        vel *= mod.vel;
      }
      this.inimigos.push(new TTT.Inimigo({ x, y: -24, vel, vida, tipo, camadas: mod?.camadas || 0 }));
      TTT.Audio.chegada(tipo);
      TTT.Armazenamento.encontrarTipo(tipo); // almanaque do manual
      this._dica(`inimigo_${tipo}`);
      if (NOVO[tipo] && !this.tiposVistos.has(tipo)) {
        this.tiposVistos.add(tipo);
        this.avisoBonus = { texto: NOVO[tipo], tempo: 2.4, cor: VISUAL[tipo][1] };
      }
    }

    // ?debug: cria na hora um borrão do tipo pedido
    debugCriar(tipo) {
      if (this.estado !== 'jogando') return;
      const vida = Math.round(this.dif.vidaInimigo + (this.onda - 1) * this.dif.vidaPorOnda);
      this._adicionarInimigo(tipo, 80 + Math.random() * (LARGURA - 160), this._velocidade(), vida);
    }

    // Atirador lança uma gota de tinta (corromper); traça lança uma traça (espelhar).
    // O alvo é uma palavra livre um pouco à frente do cursor.
    _lancarGota(origem, efeito = 'corromper') {
      const aCaminho = this.gotas.filter((g) => g.efeito === efeito).length;
      const limite = efeito === 'espelhar' ? this.dif.maxEspelhadas || 0 : this.dif.maxCorrompidas;
      const ativos = efeito === 'espelhar' ? this.pagina.espelhadas : this.pagina.corrompidas;
      if (ativos + aCaminho >= limite) return;
      const alvo = this.pagina.alvoCorrupcao();
      if (!alvo) return;
      origem.achatar(7); // coice do lançamento
      this.gotas.push(new TTT.Gota(origem.x, origem.y + origem.raio, alvo, 320 * this.dif.velProjetil, efeito));
      if (efeito === 'espelhar') TTT.Audio.lancarTraca();
      else TTT.Audio.lancarTinta();
    }

    _gotaChegou(gota) {
      // se o jogador já passou da palavra, cai em outra mais à frente
      const w = this.pagina.podeCorromper(gota.palavra) ? gota.palavra : this.pagina.alvoCorrupcao();
      const espelhar = gota.efeito === 'espelhar';
      this._explodir(gota.x, gota.y, espelhar ? CORES.marrom : CORES.roxo, 8);
      if (!w) return;
      if (espelhar) this.pagina.espelhar(w);
      else this.pagina.corromper(w, this.dif.pavio);
      this._dica(espelhar ? 'espelhada' : 'tinta');
      if (espelhar) TTT.Audio.espelhar();
      else TTT.Audio.corromper();
    }

    // ---------------- dano / derrota ----------------
    // combo zerado; perder um combo grande toca o "combo break"
    _zerarCombo() {
      if (this.stats.combo >= 10) TTT.Audio.quebraCombo();
      this.stats.combo = 0;
    }

    _atingiuJogador(inimigo) {
      inimigo.vivo = false;
      this._zerarCombo();
      this.stats.perdidas++;
      this._explodir(inimigo.x, inimigo.y, CORES.vermelho, 14, 'tinta');
      this._morrer(inimigo, 'comum'); // espatifa no macaco
      this._tremer(0.7);
      this._micropausa(0.08);
      TTT.Audio.dano();
      this.macaco.tocar('dano');
      this._perderVida(this.dif.dano.borrao);
    }

    // palavra corrompida explodiu (pavio acabou ou foi digitada errada)
    _explodirPalavra(w) {
      this._zerarCombo();
      this.stats.perdidas++;
      this._explodir(w._x ?? LARGURA / 2, w._y ?? PAGINA.y + 40, CORES.vermelho, 16);
      this._tremer(0.6);
      this._micropausa(0.08);
      this.avisoBonus = { texto: 'A TINTA EXPLODIU', tempo: 1.2, cor: CORES.vermelho };
      TTT.Audio.explosaoTinta();
      this.macaco.tocar('dano');
      this._perderVida(this.dif.dano.tinta);
    }

    // Vida em blocos (passos de ½). Só na sobrevivência e fora do tutorial.
    // Devolve true se tirou vida.
    _perderVida(blocos) {
      if (!blocos || !this.modo.temVida || this.tutorial || this.estado !== 'jogando') return false;
      this.vidaPerdidaOnda += Math.min(blocos, this.vida);
      this.vida = Math.max(0, this.vida - blocos);
      this._verificarDerrota();
      return true;
    }

    // Cura sem passar do máximo; devolve quanto curou de fato
    _curar(blocos) {
      if (!blocos || !this.modo.temVida) return 0;
      const antes = this.vida;
      this.vida = Math.min(this.vidaMax, this.vida + blocos);
      return this.vida - antes;
    }

    // ---------------- onboarding: dicas na hora ----------------
    // Mostra a dica só na primeira vez (em qualquer partida). Não durante o tutorial.
    _dica(id) {
      if (this.tutorial || !this.dicasLigadas || !TTT.DICAS[id]) return;
      if (TTT.Armazenamento.dicaVista(id)) return;
      TTT.Armazenamento.marcarDica(id);
      this.filaDicas.push(TTT.DICAS[id]);
    }

    // ---------------- onboarding: tutorial da 1ª partida ----------------
    _proximoPasso() {
      const t = this.tutorial;
      t.passo++;
      const passo = TTT.TUTORIAL.passos[t.passo];
      if (!passo) { this._concluirTutorial(); return; }
      t.base = { ...this.stats };
      t.tempo = 0;
      TTT.Audio.passoTutorial();
      passo.preparar?.(this);
    }

    // fim (ou PULAR na pausa): libera as ondas e avisa o main.js para não mostrar de novo
    _concluirTutorial() {
      if (!this.tutorial) return;
      this.tutorial = null;
      this.eventos.aoTutorialConcluido?.();
      if (this.estado === 'jogando' || this.estado === 'pausado') this._novaOnda();
    }

    pularTutorial() { this._concluirTutorial(); }

    _atualizarTutorial(dt) {
      const t = this.tutorial;
      const passo = TTT.TUTORIAL.passos[t.passo];
      if (!passo) return;
      t.tempo += dt;
      // pausa curta entre passos ("BOA!")
      if (t.espera > 0) {
        t.espera -= dt;
        if (t.espera <= 0) this._proximoPasso();
        return;
      }
      if (passo.duracao) {
        if (t.tempo >= passo.duracao) this._proximoPasso();
        return;
      }
      if (passo.concluido?.(this, t.base)) {
        this.avisoBonus = { texto: 'BOA!', tempo: 0.8, cor: CORES.verde };
        t.espera = 0.8;
        return;
      }
      passo.garantir?.(this); // recoloca o que sumiu (o borrão): o passo nunca trava
    }

    // usado pelos passos (ScriptableObjects/tutorial.js): borrão bem lento e fraco
    tutorialCriarBorrao() {
      this._adicionarInimigo('comum', LARGURA / 2 + (Math.random() * 240 - 120), 6, 6);
    }

    // retângulo que o holofote ilumina (ou null)
    _areaDestaque(alvo) {
      if (alvo === 'palavra') {
        const w = this.pagina.palavra;
        if (!w || w._x == null) return null;
        const larg = Math.max(w._larg, 40);
        return { x: w._x - larg / 2 - 10, y: w._y - this.tamPagina - 4, w: larg + 20, h: this.tamPagina * 2 + 8 };
      }
      if (alvo === 'inimigo') {
        const a = this.inimigos[0];
        if (!a) return null;
        const m = a.raio + 16;
        return { x: a.x - m, y: a.y - m - 8, w: m * 2, h: m * 2 + 8 };
      }
      return null;
    }

    // Cartão do passo (coach mark): película escura com um "furo" no alvo,
    // caixa grande com o texto (trecho-chave em amarelo), pontos de progresso
    // e uma ponta apontando para o alvo.
    _desenharTutorial(c, t) {
      const tu = this.tutorial;
      if (!tu || this.estado !== 'jogando' && this.estado !== 'pausado') return;
      const passo = TTT.TUTORIAL.passos[tu.passo];
      if (!passo) return;
      const area = tu.espera > 0 ? null : this._areaDestaque(passo.alvo);

      // película com recorte (4 retângulos em volta da área iluminada).
      // Só cobre o combate: a página do texto fica sempre legível (o jogador precisa ver o que digitar)
      c.save();
      c.beginPath();
      c.rect(0, 0, LARGURA, PAGINA.y);
      c.clip();
      c.fillStyle = 'rgba(0, 0, 0, 0.6)';
      if (area) {
        c.fillRect(0, 0, LARGURA, area.y);
        c.fillRect(0, area.y + area.h, LARGURA, ALTURA - area.y - area.h);
        c.fillRect(0, area.y, area.x, area.h);
        c.fillRect(area.x + area.w, area.y, LARGURA - area.x - area.w, area.h);
      } else {
        c.fillRect(0, 0, LARGURA, ALTURA);
      }
      c.restore();
      if (area) { // contorno do alvo (por cima da página, se o alvo for a palavra)
        c.strokeStyle = CORES.amarelo;
        c.lineWidth = 2;
        c.strokeRect(Math.round(area.x) + 1, Math.round(area.y) + 1, Math.round(area.w) - 2, Math.round(area.h) - 2);
      }

      // texto quebrado em linhas; o trecho "destaque" fica amarelo
      const TAM = 16;
      const ALT_LINHA = 28;
      const LARG_MAX = 620;
      c.font = `${TAM}px ${FONTE}`;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      const ini = passo.texto.indexOf(passo.destaque);
      const fim = ini + (passo.destaque || '').length;
      const linhas = [[]];
      let larguraLinha = 0;
      let pos = 0;
      for (const palavra of passo.texto.split(' ')) {
        const larg = c.measureText(`${palavra} `).width;
        if (larguraLinha + larg > LARG_MAX && linhas[linhas.length - 1].length) {
          linhas.push([]);
          larguraLinha = 0;
        }
        linhas[linhas.length - 1].push({ palavra, amarela: ini >= 0 && pos >= ini && pos < fim, larg });
        larguraLinha += larg;
        pos += palavra.length + 1;
      }

      const total = TTT.TUTORIAL.passos.length;
      const larguraCaixa = LARG_MAX + 60;
      const alturaCaixa = 30 + linhas.length * ALT_LINHA + 26;
      const cx = LARGURA / 2;
      const y0 = PAGINA.y - 40 - alturaCaixa; // logo acima da página
      const x0 = cx - larguraCaixa / 2;
      const entrada = Math.min(1, tu.tempo / 0.18); // "pop" curto ao aparecer
      c.globalAlpha = entrada;
      c.fillStyle = CORES.fundo;
      c.fillRect(x0, y0, larguraCaixa, alturaCaixa);
      c.fillStyle = CORES.amarelo;
      c.fillRect(x0, y0, larguraCaixa, 4);
      c.fillRect(x0, y0 + alturaCaixa - 4, larguraCaixa, 4);
      c.fillRect(x0, y0, 4, alturaCaixa);
      c.fillRect(x0 + larguraCaixa - 4, y0, 4, alturaCaixa);

      linhas.forEach((linha, i) => {
        const largura = linha.reduce((soma, p) => soma + p.larg, 0);
        let x = cx - largura / 2;
        const y = y0 + 30 + i * ALT_LINHA;
        for (const p of linha) {
          c.fillStyle = tu.espera > 0 ? CORES.verde : p.amarela ? CORES.amarelo : CORES.branco;
          c.fillText(p.palavra, x, y);
          x += p.larg;
        }
      });

      // progresso: um quadradinho por passo
      for (let i = 0; i < total; i++) {
        c.fillStyle = i <= tu.passo ? CORES.amarelo : CORES.cinzaEscuro;
        c.fillRect(cx - total * 10 + i * 20 + 4, y0 + alturaCaixa - 20, 10, 10);
      }

      // ponta apontando para o alvo (para baixo se o alvo está abaixo do cartão)
      if (area) {
        const alvoX = Math.min(x0 + larguraCaixa - 30, Math.max(x0 + 30, area.x + area.w / 2));
        const abaixo = area.y > y0 + alturaCaixa;
        const pulo = Math.round(Math.abs(Math.sin(t * 5)) * 4);
        c.fillStyle = CORES.amarelo;
        for (let i = 0; i < 6; i++) {
          const largura = (6 - i) * 4;
          const y = abaixo ? y0 + alturaCaixa + 2 + i * 3 + pulo : y0 - 4 - i * 3 - pulo;
          c.fillRect(Math.round(alvoX - largura / 2), y, largura, 3);
        }
      }
      c.globalAlpha = 1;
    }

    // dica na hora: pill em destaque no topo da página (onde o olho já está)
    _desenharDica(c) {
      const d = this.dicaAtual;
      if (!d || this.estado === 'derrota' || this.estado === 'fim') return;
      c.font = `10px ${FONTE}`;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      const rotulo = 'DICA';
      const largRotulo = c.measureText(rotulo).width + 16;
      const largTexto = c.measureText(d.texto).width + 20;
      const total = largRotulo + largTexto;
      const x = Math.round(LARGURA / 2 - total / 2);
      const y = PAGINA.y + 10;
      const alt = 24;
      c.globalAlpha = Math.min(1, d.tempo * 3, (3.5 - d.tempo) * 6 + 0.2);
      c.fillStyle = CORES.preto;
      c.fillRect(x - 2, y - 2, total + 4, alt + 4);
      c.fillStyle = CORES.amarelo;
      c.fillRect(x, y, largRotulo, alt);
      c.fillStyle = CORES.azul;
      c.fillRect(x + largRotulo, y, largTexto, alt);
      c.fillStyle = CORES.preto;
      c.fillText(rotulo, x + 8, y + alt / 2 + 1);
      c.fillStyle = CORES.branco;
      c.fillText(d.texto, x + largRotulo + 10, y + alt / 2 + 1);
      c.globalAlpha = 1;
    }

    // ---------------- relatório ao fim da onda ----------------
    // Compara o fim da onda com o retrato do começo: WPM, precisão e vida perdida,
    // mais a nota (TTT.RELATORIO_ONDA). Só na sobrevivência e fora do tutorial.
    _fecharOnda() {
      if (!this.modo.temVida || this.tutorial || !this.inicioOnda) return;
      const s = this.stats;
      const ini = this.inicioOnda;
      const acertos = s.acertos - ini.acertos;
      const erros = s.erros - ini.erros;
      const minutos = Math.max(s.tempo - ini.tempo, 5) / 60;
      const wpm = Math.round((s.caracteres - ini.caracteres) / 5 / minutos);
      const precisao = acertos + erros ? Math.round((acertos / (acertos + erros)) * 100) : 100;
      const vidaPerdida = this.vidaPerdidaOnda;
      const regra = TTT.RELATORIO_ONDA.notas.find((n) => precisao >= n.precisaoMin && vidaPerdida <= n.vidaPerdidaMax);
      const anterior = this.ondas[this.ondas.length - 1] || null;
      // recorde da rodada só conta com algumas ondas de base e uma melhora perceptível
      const melhorWpm = this.ondas.length >= 2 && wpm >= Math.max(...this.ondas.map((o) => o.wpm)) + 3;
      const dados = { onda: this.onda, wpm, precisao, vidaPerdida, nota: regra.nota, cor: regra.cor };
      this.ondas.push(dados);
      // vale parar? onda forte, nota extrema (S ou C) ou melhor WPM da rodada
      const motivo = this._ritmoOnda(this.onda) > 1 ? 'ONDA FORTE VENCIDA!'
        : regra.nota === 'S' ? 'ONDA PERFEITA!'
          : melhorWpm ? 'MELHOR WPM DA RODADA!'
            : regra.nota === 'C' ? 'RESPIRE E CORRIJA ANTES DO ESPAÇO'
              : null;
      const aguardando = this.modoRelatorio === 'esperar'
        || (this.modoRelatorio === 'inteligente' && Boolean(motivo));
      this.relatorio = { ...dados, anterior, melhorWpm, motivo, aguardando, tempo: 0, carimbou: false };
      TTT.Audio.ondaConcluida();
    }

    // Intensidade da música (as camadas trocam no próximo compasso):
    // 0 calma (contagem, tutorial, respiro, relatório) · 1 onda · 2 combo 10+/perigo · 3 combo 25+/onda forte
    _atualizarMusica() {
      if (this.estado === 'fim' || this.estado === 'derrota') return;
      let n = 1;
      if (this.estado === 'contagem' || this.tutorial || this.relatorio || this.respiro !== null) n = 0;
      else if (this.stats.combo >= 25 || this._ritmoOnda(this.onda) > 1) n = 3;
      else if (this.stats.combo >= 10 || this.perigo) n = 2;
      TTT.Musica.intensidade(n);
    }

    // ESPAÇO (ou toque) depois do bloqueio: fecha o cartão e a próxima onda começa
    continuarRelatorio() {
      const r = this.relatorio;
      if (!r || !r.aguardando || r.tempo < TTT.RELATORIO_ONDA.bloqueio) return false;
      this.relatorio = null;
      this.respiro = null;
      this._novaOnda();
      return true;
    }

    _animarRelatorio(dt) {
      const r = this.relatorio;
      r.tempo += dt;
      if (!r.carimbou && r.tempo >= 0.6) {
        r.carimbou = true; // a nota "carimba"
        TTT.Audio.carimbo();
        if (r.nota === 'S') { TTT.Audio.notaS(); this._confete(30); }
        else if (r.melhorWpm) TTT.Audio.melhorWpm();
      }
    }

    // Cartão "ONDA N CONCLUÍDA" na área de cima (vazia no respiro), sem cobrir a página
    _desenharRelatorio(c) {
      const r = this.relatorio;
      const larg = 600;
      const alt = 168;
      const x0 = Math.round(LARGURA / 2 - larg / 2);
      const y0 = 40;
      c.globalAlpha = Math.min(1, r.tempo / 0.2);

      c.fillStyle = 'rgba(15, 15, 27, 0.94)';
      c.fillRect(x0, y0, larg, alt);
      c.fillStyle = CORES.amarelo;
      c.fillRect(x0, y0, larg, 4);
      c.fillRect(x0, y0 + alt - 4, larg, 4);
      c.fillRect(x0, y0, 4, alt);
      c.fillRect(x0 + larg - 4, y0, 4, alt);

      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.font = `14px ${FONTE}`;
      c.fillStyle = CORES.amarelo;
      c.fillText(`ONDA ${r.onda} CONCLUÍDA`, LARGURA / 2, y0 + 24);

      // nota: aparece aos 0,6 s, grande, e encolhe (carimbo)
      if (r.tempo >= 0.6) {
        const k = Math.min(1, (r.tempo - 0.6) / 0.15);
        const tam = Math.round(72 - 24 * k);
        c.font = `${tam}px ${FONTE}`;
        c.fillStyle = CORES[r.cor];
        c.fillText(r.nota, x0 + 90, y0 + 92);
        c.font = `8px ${FONTE}`;
        c.fillStyle = CORES.cinza;
        c.fillText('NOTA', x0 + 90, y0 + 132);
      }

      // números da onda, contando de 0 até o valor; seta compara com a onda anterior
      const p = Math.min(1, r.tempo / 0.6);
      const ant = r.anterior;
      const linhas = [
        ['WPM', String(Math.round(r.wpm * p)), ant && Math.sign(r.wpm - ant.wpm)],
        ['PRECISÃO', `${Math.round(r.precisao * p)}%`, ant && Math.sign(r.precisao - ant.precisao)],
        ['VIDA', r.vidaPerdida ? `-${String(r.vidaPerdida).replace('.', ',')}` : 'SEM DANO!',
          ant && Math.sign(ant.vidaPerdida - r.vidaPerdida)], // perder menos é melhor
      ];
      linhas.forEach(([rotulo, valor, tendencia], i) => {
        const y = y0 + 60 + i * 28;
        c.textAlign = 'left';
        c.font = `9px ${FONTE}`;
        c.fillStyle = CORES.cinza;
        c.fillText(rotulo, x0 + 190, y);
        c.font = `16px ${FONTE}`;
        c.fillStyle = rotulo === 'VIDA' && !r.vidaPerdida ? CORES.verde : CORES.branco;
        c.fillText(valor, x0 + 320, y);
        if (ant && p >= 1) this._desenharTendencia(c, x0 + 540, y, tendencia);
      });
      // por que parou (onda forte, perfeita, recorde, nota C)
      if (r.motivo && p >= 1) {
        c.font = `8px ${FONTE}`;
        c.fillStyle = r.nota === 'C' ? CORES.laranja : CORES.amarelo;
        c.textAlign = 'center';
        c.fillText(r.motivo, LARGURA / 2, y0 + 42);
      }

      // total da rodada
      const s = this.stats;
      const total = s.acertos + s.erros;
      const precisaoTotal = total ? Math.round((s.acertos / total) * 100) : 100;
      c.textAlign = 'center';
      c.font = `8px ${FONTE}`;
      c.fillStyle = CORES.azulClaro;
      c.fillText(`RODADA: ${s.pontos} PTS · ${this._wpm()} WPM · ${precisaoTotal}% · ${TTT.Texto.formatarTempo(s.tempo)}`,
        LARGURA / 2, y0 + alt - 18);

      // chamada para continuar (aparece depois do bloqueio, piscando)
      if (r.tempo >= TTT.RELATORIO_ONDA.bloqueio && Math.floor(r.tempo / 0.5) % 2 === 0) {
        c.font = `10px ${FONTE}`;
        c.fillStyle = CORES.amarelo;
        c.fillText('ESPAÇO: PRÓXIMA ONDA', LARGURA / 2, y0 + alt + 16);
      }
      c.globalAlpha = 1;
    }

    // Faixa compacta (onda comum): uma linha só, durante o respiro, sem parar o jogo
    _desenharRelatorioCompacto(c) {
      const r = this.relatorio;
      const restante = this.respiro ?? 1;
      c.globalAlpha = Math.max(0, Math.min(1, r.tempo / 0.2, restante / 0.4));
      const larg = 560;
      const alt = 34;
      const x0 = Math.round(LARGURA / 2 - larg / 2);
      const y0 = 60;
      c.fillStyle = 'rgba(15, 15, 27, 0.92)';
      c.fillRect(x0, y0, larg, alt);
      c.fillStyle = CORES[r.cor];
      c.fillRect(x0, y0, 6, alt);
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `16px ${FONTE}`;
      c.fillText(r.nota, x0 + 18, y0 + alt / 2 + 1);
      c.font = `9px ${FONTE}`;
      c.fillStyle = CORES.branco;
      const vida = r.vidaPerdida ? `-${String(r.vidaPerdida).replace('.', ',')} VIDA` : 'SEM DANO';
      c.fillText(`ONDA ${r.onda} · ${r.wpm} WPM · ${r.precisao}% · ${vida}`, x0 + 50, y0 + alt / 2 + 1);
      c.globalAlpha = 1;
    }

    // seta da comparação com a onda anterior: ▲ melhorou, ▼ piorou, = igual
    _desenharTendencia(c, x, y, tendencia) {
      if (!tendencia) {
        c.fillStyle = CORES.cinza;
        c.fillRect(x - 6, y - 4, 12, 3);
        c.fillRect(x - 6, y + 2, 12, 3);
        return;
      }
      c.fillStyle = tendencia > 0 ? CORES.verde : CORES.vermelho;
      for (let i = 0; i < 5; i++) {
        const largura = (i + 1) * 3;
        const yy = tendencia > 0 ? y - 6 + i * 3 : y + 6 - i * 3;
        c.fillRect(Math.round(x - largura / 2), yy, largura, 3);
      }
    }

    _verificarDerrota() {
      if (this.vida > 0 && this.vida <= 3) this._dica('vida_baixa');
      if (this.vida > 0 || this.estado !== 'jogando') return;
      this.vida = 0;
      this.estado = 'derrota';
      this.timerFim = 1.8;
      this.aviso = { texto: 'FIM DE JOGO', tempo: 99 };
      this.macaco.tocar('derrota');
      this._explodir(JOGADOR.x, JOGADOR.y, CORES.marrom, 12);
      TTT.Audio.derrota();
      TTT.Musica.queda();
    }

    // ---------------- efeitos (a intensidade vem de OPÇÕES) ----------------
    definirIntensidade(id) {
      this.fx = TTT.INTENSIDADES.find((i) => i.id === id) || TTT.INTENSIDADES[0];
    }

    _explodir(x, y, cor, qtd, tipo) {
      for (let i = 0; i < Math.ceil(qtd * this.fx.particulas); i++) this._particula(x, y, cor, tipo);
    }

    _particula(x, y, cor, tipo) {
      if (this.particulas.length >= this.fx.maxParticulas) this.particulas.shift();
      this.particulas.push(new TTT.Particula(x, y, cor, tipo));
    }

    _confete(qtd) {
      if (!this.fx.extras) return;
      const cores = [CORES.amarelo, CORES.rosa, CORES.azulClaro, CORES.verde, CORES.branco];
      for (let i = 0; i < Math.ceil(qtd * this.fx.particulas); i++) {
        this._particula(JOGADOR.x + (i % 2 ? 60 : -60), JOGADOR.y, cores[i % cores.length], 'confete');
      }
    }

    _anel(x, y, raio, cor) {
      if (this.fx.extras) this.aneis.push({ x, y, raio, cor, t: 0, dur: 0.35 });
    }

    _tremer(forca) { this.tremor = Math.max(this.tremor, forca); }

    _micropausa(seg) {
      if (!this.fx.micropausa || this.esperaPausa > 0) return;
      this.congelado = seg;
      this.esperaPausa = 0.4;
    }

    // ---------------- loop ----------------
    _quadro(t) {
      const dt = Math.min(0.05, (t - this.ultimoT) / 1000);
      this.ultimoT = t;
      const id = this.partidaId;
      this._atualizar(dt);
      // a partida acabou e outra começou neste mesmo quadro: este laço para
      if (id !== this.partidaId) return;
      this._desenhar();
      if (this.estado !== 'parado') this.eventos.aoAtualizarHud(this.hud());
      if (this.estado !== 'fim') this.raf = requestAnimationFrame(this._quadro);
    }

    _atualizar(dt) {
      if (this.estado === 'pausado' || this.estado === 'fim') return;

      // micropausa: o combate quase para; o relógio do WPM e a digitação seguem normais
      const real = dt;
      this.esperaPausa = Math.max(0, this.esperaPausa - real);
      if (this.congelado > 0) {
        this.congelado -= real;
        dt *= 0.06;
      }

      for (const e of this.estrelas) {
        e.y += e.v * dt;
        if (e.y > PAGINA.y) { e.y = 0; e.x = Math.random() * LARGURA; }
      }
      for (const p of this.particulas) p.atualizar(dt);
      this.particulas = this.particulas.filter((p) => p.vida > 0);
      for (const n of this.aneis) n.t += dt;
      this.aneis = this.aneis.filter((n) => n.t < n.dur);
      for (const m of this.mortes) m.t += dt;
      this.mortes = this.mortes.filter((m) => m.t < m.dur);
      this.tremor = Math.max(0, this.tremor - real * 1.8);
      this._animarMacaco(real);
      this.flashErro = Math.max(0, this.flashErro - dt);
      if (this.aviso && (this.aviso.tempo -= dt) <= 0) this.aviso = null;
      if (this.avisoBonus && (this.avisoBonus.tempo -= dt) <= 0) this.avisoBonus = null;
      if (this.dicaAtual && (this.dicaAtual.tempo -= dt) <= 0) this.dicaAtual = null;
      if (this.relatorio && this.estado === 'jogando') this._animarRelatorio(dt);
      this._atualizarMusica();
      if (!this.dicaAtual && this.filaDicas.length) {
        this.dicaAtual = { texto: this.filaDicas.shift(), tempo: 3.5 };
        TTT.Audio.dica();
      }

      if (this.estado === 'contagem') {
        const antes = Math.ceil(this.contagem);
        this.contagem -= dt;
        const agora = Math.ceil(this.contagem);
        if (agora !== antes) TTT.Audio.contagem(agora);
        if (this.contagem <= 0) {
          this.estado = 'jogando';
          if (this.tutorial) this._proximoPasso();
          else this._novaOnda();
        }
        return;
      }

      if (this.estado === 'derrota' || this.estado === 'vitoria') {
        this.timerFim -= dt;
        if (this.timerFim <= 0) this.encerrar(this.estado === 'vitoria' ? 'concluiu' : 'derrota');
        return;
      }

      // ---- jogando ----
      // relatório da onda na tela: tudo congela (inclusive o relógio do WPM) até o ESPAÇO
      if (this.relatorio?.aguardando) return;
      this.stats.tempo += real;

      if (this.tutorial) {
        // 1ª partida: as ondas esperam o tutorial; o passo atual cria o borrão
        this._atualizarTutorial(dt);
      } else if (this.filaOnda.length > 0) {
        // com a tela cheia, o próximo espera uma vaga
        this.timerSpawn -= dt;
        if (this.timerSpawn <= 0 && this.inimigos.length < this._maxNaTela()) {
          this._criarInimigo();
          this.timerSpawn = this._intervaloSpawn();
        }
      } else if (this.inimigos.length === 0) {
        // onda limpa: um respiro antes da próxima
        if (this.respiro === null) {
          this._fecharOnda();
          this.respiro = this.dif.respiro;
          if (this.relatorio?.aguardando) return; // espera o ESPAÇO (continuarRelatorio)
          // faixa compacta: respiro um pouco maior para dar tempo de bater o olho
          if (this.relatorio) this.respiro = Math.max(this.respiro, TTT.RELATORIO_ONDA.respiroCompacto);
        }
        this.respiro -= dt;
        if (this.respiro <= 0) {
          this.respiro = null;
          this._novaOnda();
        }
      }

      for (const a of this.inimigos) {
        if (!a.vivo) continue;
        a.atualizar(dt, JOGADOR.x, JOGADOR.y, this.area);
        const dist = Math.hypot(a.x - JOGADOR.x, a.y - JOGADOR.y);
        a.animar(dt, Math.min(1, Math.max(0, (DIST_PERIGO - dist) / (DIST_PERIGO - RAIO_COLISAO))));

        if (a.lancador) {
          a.tempoTiro -= dt;
          if (a.tempoTiro <= 0 && a.y > 20 && a.y < JOGADOR.y - 90) {
            this._lancarGota(a, a.tipo === 'traca' ? 'espelhar' : 'corromper');
            a.tempoTiro = 3.5 + Math.random() * 3;
          }
        }
        if (dist < RAIO_COLISAO + a.raio * 0.5) this._atingiuJogador(a);
        if (this.estado !== 'jogando') return;
      }

      for (const tiro of this.tiros) if (tiro.atualizar(dt)) this._acertarInimigo(tiro);

      for (const g of this.gotas) {
        const w = g.palavra;
        const destino = w._x != null ? { x: w._x, y: w._y } : { x: LARGURA / 2, y: PAGINA.y + 40 };
        if (g.atualizar(dt, destino)) this._gotaChegou(g);
        else if (g.efeito !== 'espelhar' && Math.random() < 0.3 * this.fx.particulas) this._particula(g.x, g.y, CORES.roxo, 'tinta');
      }

      for (const w of this.pagina.atualizar(dt)) {
        this._explodirPalavra(w);
        if (this.estado !== 'jogando') return;
      }

      this.tiros = this.tiros.filter((tiro) => tiro.vivo);
      this.gotas = this.gotas.filter((g) => g.vivo);
      this.inimigos = this.inimigos.filter((a) => a.vivo);
      // corretivo vivo: névoa na página (só a palavra atual e a próxima aparecem)
      this.pagina.nevoa = this.inimigos.some((a) => a.tipo === 'corretivo');
      this.pagina.vidaCheia = this.vida >= this.vidaMax;
      this.pagina.respiro = this.respiro !== null && !this.tutorial;
      this._atualizarContexto(dt);
    }

    // O macaco olha para o borrão mais próximo; com pouca vida, sua e treme
    _animarMacaco(dt) {
      let perto = null;
      let menor = Infinity;
      for (const a of this.inimigos) {
        const d = Math.hypot(a.x - JOGADOR.x, a.y - JOGADOR.y);
        if (a.vivo && d < menor) { menor = d; perto = a; }
      }
      const vidaBaixa = this.modo.temVida && this.vida > 0 && this.vida <= this.vidaMax * 0.3;
      if (vidaBaixa && this.estado === 'jogando' && !this.relatorio?.aguardando) {
        this.timerCoracao -= dt;
        if (this.timerCoracao <= 0) {
          TTT.Audio.coracao();
          this.timerCoracao = 1.1;
        }
      } else this.timerCoracao = 0;
      this.macaco.atualizar(dt, {
        olhar: perto && { x: (perto.x - JOGADOR.x) / (menor || 1), y: (perto.y - JOGADOR.y) / (menor || 1) },
        vidaBaixa,
        tremor: this.fx.tremor,
      });
    }

    // Leva a informação dos inimigos para perto do texto: o próximo alvo
    // (etiqueta acima da palavra atual) e o perigo (moldura pulsante + bip).
    _atualizarContexto(dt) {
      const alvo = this._proximoAlvo();
      this.alvoAtual = alvo;
      this.pagina.alvo = alvo ? {
        cor: VISUAL[alvo.tipo][0], brilho: VISUAL[alvo.tipo][1], quadrado: alvo.tipo === 'carimbo',
        vida: alvo.vida, vidaMax: alvo.vidaMax, camadas: alvo.camadas, camadasMax: alvo.camadasMax,
      } : null;

      let perto = null;
      let menor = Infinity;
      for (const a of this.inimigos) {
        const d = Math.hypot(a.x - JOGADOR.x, a.y - JOGADOR.y);
        if (d < menor) { menor = d; perto = a; }
      }
      if (!perto || menor > DIST_PERIGO) { this.perigo = null; this.timerBip = 0; return; }
      const nivel = Math.min(1, (DIST_PERIGO - menor) / (DIST_PERIGO - RAIO_COLISAO));
      const lado = perto.x < JOGADOR.x - 60 ? 'esq' : perto.x > JOGADOR.x + 60 ? 'dir' : 'centro';
      this.perigo = { nivel, lado };
      this.timerBip -= dt;
      if (this.timerBip <= 0) {
        TTT.Audio.perigo(nivel);
        this.timerBip = 0.6 - nivel * 0.45;
      }
    }

    // ---------------- render ----------------
    _desenhar() {
      const c = this.ctx;
      c.save();
      c.fillStyle = CORES.fundo;
      c.fillRect(0, 0, LARGURA, ALTURA);

      // o tremor mexe só no combate: a página do texto fica parada
      const forca = this.tremor * this.tremor * 14 * this.fx.tremor;
      const tremeX = Math.round((Math.random() * 2 - 1) * forca);
      const tremeY = Math.round((Math.random() * 2 - 1) * forca);
      c.translate(tremeX, tremeY);

      for (const e of this.estrelas) {
        c.fillStyle = e.t > 2 ? CORES.cinzaEscuro : CORES.azul;
        c.fillRect(Math.round(e.x), Math.round(e.y), e.t, e.t);
      }

      const t = performance.now() / 1000;
      for (const m of this.mortes) TTT.Borroes.desenharMorte(c, m);
      for (const a of this.inimigos) TTT.Borroes.desenhar(c, a, t);
      if (this.estado === 'jogando' && this.alvoAtual?.vivo) this._desenharMira(c, this.alvoAtual, t);

      if (this.estado !== 'fim') {
        TTT.Sprites.desenharCena(c, LARGURA / 2, BASE_CENA, ESCALA, {
          macaco: this.macaco, texto: '', skin: this.visual.skin, maquina: this.visual.maquina,
        });
      }

      for (const n of this.aneis) {
        const p = n.t / n.dur;
        c.strokeStyle = n.cor;
        c.lineWidth = Math.max(1, 8 * (1 - p));
        c.beginPath();
        c.arc(n.x, n.y, n.raio * (1 - (1 - p) ** 3), 0, Math.PI * 2);
        c.stroke();
      }

      c.translate(-tremeX, -tremeY);
      this.pagina.desenhar(c, PAGINA, this.tamPagina, this.estado !== 'pausado');
      if (this.estado === 'jogando' || this.estado === 'pausado') {
        this._desenharPerigo(c, t);
        this._desenharRadar(c, t);
        this._desenharDica(c);
        if (this.relatorio?.aguardando) this._desenharRelatorio(c);
        else if (this.relatorio) this._desenharRelatorioCompacto(c);
      }

      for (const g of this.gotas) {
        const gx = Math.round(g.x);
        const gy = Math.round(g.y);
        if (g.efeito === 'espelhar') {
          // traça voando: corpo marrom e asas batendo
          const asa = Math.floor(t * 12) % 2 ? 6 : 3;
          c.fillStyle = CORES.cinza;
          c.fillRect(gx - 4 - asa, gy - 3, asa, 6);
          c.fillRect(gx + 4, gy - 3, asa, 6);
          c.fillStyle = CORES.marrom;
          c.fillRect(gx - 3, gy - 5, 6, 10);
          continue;
        }
        c.fillStyle = CORES.roxo;
        c.fillRect(gx - 5, gy - 5, 10, 10);
        c.fillStyle = CORES.rosa;
        c.fillRect(gx - 3, gy - 3, 4, 4);
      }

      c.font = `12px ${FONTE}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (const tiro of this.tiros) {
        if (this.fx.extras) tiro.rastro.forEach(([x, y], i) => { // rastro que afina
          const l = 2 + i;
          c.fillStyle = i < 3 ? CORES.laranja : CORES.amarelo;
          c.globalAlpha = 0.15 + i * 0.07;
          c.fillRect(Math.round(x - l / 2), Math.round(y - l / 2), l, l);
        });
        c.globalAlpha = 1;
        c.fillStyle = CORES.preto;
        c.fillText(tiro.palavra, tiro.x + 2, tiro.y + 2);
        c.fillStyle = CORES.amarelo;
        c.fillText(tiro.palavra, tiro.x, tiro.y);
      }

      // aviso de bônus: pill pequena acima do macaco
      if (this.avisoBonus && this.estado !== 'derrota' && this.estado !== 'fim') {
        const b = this.avisoBonus;
        c.font = `${14}px ${FONTE}`;
        const metade = c.measureText(b.texto).width / 2;
        const y = JOGADOR.y - 62;
        c.fillStyle = 'rgba(15, 15, 27, 0.92)';
        c.fillRect(LARGURA / 2 - metade - 12, y - 13, metade * 2 + 24, 26);
        c.strokeStyle = b.cor;
        c.lineWidth = 2;
        c.strokeRect(LARGURA / 2 - metade - 11, y - 12, metade * 2 + 22, 24);
        c.fillStyle = b.cor;
        c.fillText(b.texto, LARGURA / 2, y);
      }

      for (const p of this.particulas) {
        // encolhe no fim; sobre o texto fica quase transparente
        const resta = Math.min(1, p.vida / (p.vidaMax * 0.4));
        let l = Math.max(2, p.tam * resta);
        let a = l;
        if (p.tipo === 'tinta') a += Math.min(8, Math.abs(p.vy) / 45);
        else if (p.tipo === 'confete') l = Math.max(1, l * Math.abs(Math.cos(p.giro)));
        c.globalAlpha = p.y > PAGINA.y ? 0.3 : 1;
        c.fillStyle = p.cor;
        c.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, Math.round(l), Math.round(a));
      }
      c.globalAlpha = 1;
      c.restore();

      if (this.flashErro > 0) {
        c.strokeStyle = CORES.vermelho;
        c.lineWidth = 8;
        c.strokeRect(4, 4, LARGURA - 8, ALTURA - 8);
      }

      // cartão do tutorial por cima de tudo (fora do tremor)
      if (this.tutorial) this._desenharTutorial(c, performance.now() / 1000);

      if (this.estado === 'contagem') {
        this._textoCentral(String(Math.ceil(this.contagem)), 64, CORES.amarelo);
      } else if (this.aviso) {
        this._textoCentral(this.aviso.texto, 28, this.estado === 'derrota' ? CORES.vermelho : CORES.amarelo);
      }

      if (this.estado === 'pausado') {
        c.fillStyle = 'rgba(15, 15, 27, 0.5)';
        c.fillRect(0, 0, LARGURA, ALTURA);
      }
    }

    // colchete amarelo nos cantos do próximo alvo
    _desenharMira(c, a, t) {
      const m = a.raio + (a.tipo === 'carimbo' ? a.camadas * 4 : 0) + 6 + Math.round(Math.sin(t * 8) * 2);
      const l = 8;
      const cx = Math.round(a.x);
      const cy = Math.round(a.y);
      c.fillStyle = CORES.amarelo;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x = cx + sx * m;
        const y = cy + sy * m;
        c.fillRect(sx < 0 ? x : x - l, y - 1, l, 3);
        c.fillRect(x - 1, sy < 0 ? y : y - l, 3, l);
      }
    }

    // Radar na borda de cima da página: um marcador por inimigo, na posição x dele.
    // Cresce conforme ele se aproxima e pisca em vermelho quando está perto.
    _desenharRadar(c, t) {
      const x0 = PAGINA.x + 6;
      const x1 = PAGINA.x + PAGINA.w - 6;
      const longe = JOGADOR.y + 24;
      for (const a of this.inimigos) {
        const d = Math.hypot(a.x - JOGADOR.x, a.y - JOGADOR.y);
        const p = Math.max(0, Math.min(1, 1 - d / longe));
        const larg = Math.round(6 + p * 12);
        const alt = Math.round(3 + p * 7);
        const x = Math.round(Math.min(x1 - larg / 2, Math.max(x0 + larg / 2, a.x)) - larg / 2);
        const pisca = d < DIST_PERIGO && Math.floor(t * 8) % 2 === 0;
        c.globalAlpha = 0.45 + p * 0.55;
        c.fillStyle = pisca ? CORES.vermelho : VISUAL[a.tipo][1];
        c.fillRect(x, PAGINA.y + 4, larg, alt);
        if (a === this.alvoAtual) {
          c.fillStyle = CORES.amarelo;
          c.fillRect(x, PAGINA.y + 4 + alt + 1, larg, 2);
        }
      }
      c.globalAlpha = 1;
    }

    // Moldura da página pulsando em vermelho, do lado de onde vem o perigo
    _desenharPerigo(c, t) {
      if (!this.perigo) return;
      const { nivel, lado } = this.perigo;
      const ritmo = 3 + nivel * 7;
      c.globalAlpha = (0.35 + 0.65 * nivel) * (0.5 + 0.5 * Math.sin(t * ritmo * Math.PI));
      c.fillStyle = CORES.vermelho;
      const { x, y, w, h } = PAGINA;
      const e = 6;
      c.fillRect(x, y, w, e);
      if (lado !== 'dir') c.fillRect(x, y, e, h);
      if (lado !== 'esq') c.fillRect(x + w - e, y, e, h);
      c.globalAlpha = 1;
    }

    // Borrão de tinta em pixel art: contorno ondulando, olhos e barra de vida
    _textoCentral(texto, tamanho, cor) {
      const c = this.ctx;
      const y = 150;
      c.font = `${tamanho}px ${FONTE}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = CORES.roxo;
      c.fillText(texto, LARGURA / 2 + 4, y + 4);
      c.fillStyle = cor;
      c.fillText(texto, LARGURA / 2, y);
    }

    // ---------------- dados p/ interface ----------------
    hud() {
      const s = this.stats;
      const mult = multiplicador(s.combo);
      return {
        pontos: s.pontos,
        onda: Math.max(1, this.onda),
        combo: mult > 1 ? `${s.combo} ×${mult}` : String(s.combo),
        wpm: this._wpm(),
        vida: Math.max(0, this.vida),
        vidaMax: this.vidaMax,
        bonusChips: TTT.Bonus.chips(this),
      };
    }

    _wpm() {
      // padrão de mercado: 5 caracteres = 1 palavra; só conta palavras certas; ignora os primeiros segundos
      const minutos = Math.max(this.stats.tempo, 5) / 60;
      return Math.round(this.stats.caracteres / 5 / minutos);
    }

    resultado(motivo) {
      const s = this.stats;
      const total = s.acertos + s.erros;
      return {
        motivo,
        modo: this.modo.id,
        modoNome: this.modo.nome,
        dificuldade: this.dif.id,
        dificuldadeNome: this.dif.nome,
        tecladoNome: this.teclado.nome,
        pontos: s.pontos,
        onda: Math.max(1, this.onda),
        palavras: s.palavras,
        acertos: s.acertos,
        erros: s.erros,
        precisao: total ? Math.round((s.acertos / total) * 100) : 100,
        wpm: this._wpm(),
        maiorCombo: s.maiorCombo,
        tempo: s.tempo,
        manuscrito: this.manuscrito.slice(),
        capitulos: s.capitulos,
        // a biblioteca é só dos capítulos do jogo (texto próprio não tem índice)
        ondas: this.ondas.slice(),
        capitulosConcluidos: this.capitulosConcluidos.filter((i) => i != null),
        textoProprio: this.textoProprio ? { titulo: this.textoProprio.titulo } : null,
      };
    }
  }

  TTT.Jogo = Jogo;
  // desenho de um borrão fora da partida (cartões do manual)
  TTT.Jogo.desenharBorrao = (c, a, t = 0) => TTT.Borroes.desenhar(c, a, t);
})();
