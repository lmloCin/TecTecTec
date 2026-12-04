// =========================================================
// Página — o texto corrido, no estilo do monkeytype.
//
// O texto inteiro fica visível (3 linhas) e é digitado em sequência:
//  - letra certa fica clara; letra errada fica vermelha e o cursor segue;
//  - letras além do fim da palavra viram "extras" vermelhas;
//  - Backspace corrige a palavra atual; vazia, volta para a anterior se ela ficou errada;
//  - Espaço fecha a palavra: certa (dispara) ou errada (pula, sem tiro).
//  - Ponto ou vírgula no fim da palavra entram sozinhos ao digitar a última letra.
//
// Palavras especiais:
//  - bonus: colorida; fechada sem nenhum erro paga o bônus.
//  - corrompida: atingida pela tinta de um atirador; tem um pavio.
//    Digitar certo desarma; errar ou deixar o pavio acabar explode.
//  - espelhada: uma traça inverteu as letras; digita-se como está escrito.
//
// Névoa (borrão corretivo vivo): só a palavra atual e a próxima ficam legíveis.
//
// A Página não conhece o jogo: devolve eventos e o Jogo reage.
// =========================================================
(() => {
  const C = TTT.CORES;
  const COR_PENDENTE = '#646b8c';
  const COR_EXTRA = '#a3002f';
  const COR_BONUS = { autocompletar: C.rosa, escudo: C.azulClaro, vida: C.verde };
  const LINHAS_VISIVEIS = 3;
  const PALAVRAS_A_FRENTE = 45; // quantas palavras manter preparadas além do cursor
  const MAX_EXTRAS = 8;

  function embaralhar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  class Pagina {
    // opc: { acentos, chanceBonus, tiposBonus, textos?, repetir? }
    // textos: capítulos do jogador ("MEU TEXTO"), em ordem; sem eles, os trechos
    // do jogo (TTT.TEXTOS) são embaralhados e encadeados sem fim.
    // repetir: com textos próprios, recomeça ao terminar (senão o texto acaba).
    constructor(opc) {
      this.acentos = opc.acentos;
      this.chanceBonus = opc.chanceBonus;
      this.tiposBonus = opc.tiposBonus;
      this.textosProprios = opc.textos || null;
      this.repetir = !!opc.repetir;
      this.proximoProprio = 0;
      this.esgotado = false; // texto próprio sem repetir: não há mais trechos
      this.palavras = [];
      this.atual = 0;
      this.capitulos = 0;
      this.ordem = [];
      this.ultimaTecla = 0;
      this.nevoa = false;
      this.respiro = false;  // o Jogo liga entre as ondas: toda palavra certa paga um bônus
      this.vidaCheia = true; // o Jogo atualiza (começa cheia): com a vida cheia, o bônus de vida fica inativo
      this.alvo = null;   // próximo alvo do tiro (o Jogo preenche): etiqueta acima da palavra atual
      this._abastecer();
    }

    get palavra() { return this.palavras[this.atual]; }

    // ---------------- texto ----------------
    _abastecer() {
      while (!this.esgotado && this.palavras.length - this.atual < PALAVRAS_A_FRENTE) this._adicionarTrecho();
    }

    // próximo trecho: { trecho, indice (em TTT.TEXTOS ou null), ultimo }
    _proximoTrecho() {
      const proprios = this.textosProprios;
      if (proprios) {
        if (this.proximoProprio >= proprios.length) this.proximoProprio = 0; // só chega aqui repetindo
        const i = this.proximoProprio++;
        const ultimo = !this.repetir && this.proximoProprio >= proprios.length;
        if (ultimo) this.esgotado = true;
        return { trecho: proprios[i], indice: null, ultimo };
      }
      if (!this.ordem.length) this.ordem = embaralhar(TTT.TEXTOS.map((_, i) => i));
      const indice = this.ordem.pop();
      return { trecho: TTT.TEXTOS[indice], indice, ultimo: false };
    }

    _adicionarTrecho() {
      const { trecho, indice, ultimo } = this._proximoTrecho();
      const texto = this.acentos ? trecho.texto : TTT.Texto.normalizar(trecho.texto);
      const partes = texto.trim().split(/\s+/);
      const capitulo = ++this.capitulos;
      partes.forEach((p, i) => {
        this.palavras.push({
          texto: p,
          digitado: '',
          status: 'pendente', // 'pendente' | 'ok' | 'errada'
          bonus: this._sortearBonus(p),
          corrompida: null,   // { pavio, max }
          espelhada: false,   // traça inverteu as letras (texto original em "original")
          original: null,
          capitulo,
          titulo: trecho.titulo,
          indiceTexto: indice, // posição em TTT.TEXTOS (biblioteca de capítulos)
          fimTrecho: i === partes.length - 1,
          fimTexto: ultimo && i === partes.length - 1, // última palavra do texto do jogador
          _x: null, _y: null, _larg: 0,
        });
      });
    }

    // no máximo uma palavra especial pendente por vez
    _sortearBonus(texto) {
      if (!this.tiposBonus.length || texto.replace(/[.,]/g, '').length < 4) return null;
      if (Math.random() >= this.chanceBonus) return null;
      if (this.palavras.some((w) => w.status === 'pendente' && w.bonus)) return null;
      return this.tiposBonus[Math.floor(Math.random() * this.tiposBonus.length)];
    }

    // bônus de cura não vale (nem aparece) com a vida cheia
    bonusAtivo(w) {
      return !!w.bonus && !(this.vidaCheia && TTT.BONUS[w.bonus].cura);
    }

    // ---------------- entrada ----------------
    // Devolve um evento: { tipo: 'acerto'|'erro', palavra, perdeuBonus }
    // ou o evento de fechar palavra (ver _fechar). null = tecla ignorada.
    digitar(ch) {
      const w = this.palavra;
      if (!w || ch.length !== 1) return null;
      this.ultimaTecla = performance.now();

      if (ch === ' ') {
        if (!w.digitado) return null; // espaço no começo da palavra não faz nada
        return this._fechar();
      }
      // pontuação final já preenchida sozinha: digitar o ponto ou a vírgula de novo não conta
      if (w.digitado === w.texto && /[.,]$/.test(w.texto) && (ch === '.' || ch === ',')) return null;
      if (w.digitado.length >= w.texto.length + MAX_EXTRAS) return null;

      const i = w.digitado.length;
      const certo = i < w.texto.length && w.texto[i] === ch;
      w.digitado += ch;
      if (certo) {
        // só falta a pontuação final ("." ou ","): entra sozinha
        if (/^[.,]+$/.test(w.texto.slice(w.digitado.length)) && w.digitado === w.texto.slice(0, w.digitado.length)) {
          w.digitado = w.texto;
        }
        return { tipo: 'acerto', palavra: w };
      }

      const perdeuBonus = this.bonusAtivo(w);
      w.bonus = null;
      return { tipo: 'erro', palavra: w, perdeuBonus };
    }

    // { tipo: 'palavraOk'|'palavraErrada', ok, palavra, desarmou, explodiu, capitulo }
    _fechar() {
      const w = this.palavra;
      const ok = w.digitado === w.texto;
      w.status = ok ? 'ok' : 'errada';
      const ev = { tipo: ok ? 'palavraOk' : 'palavraErrada', ok, palavra: w };
      if (w.corrompida) {
        if (ok) ev.desarmou = true;
        else ev.explodiu = true;
        w.corrompida = null;
      }
      if (w.fimTrecho) ev.capitulo = w.capitulo;
      if (w.fimTexto) ev.fimTexto = true;
      this.atual++;
      this._abastecer();
      return ev;
    }

    // Backspace (tudo=false) ou Ctrl+Backspace (tudo=true).
    // Com a palavra atual vazia, volta para a anterior se ela foi fechada errada
    // (palavra certa fica travada: o tiro já saiu).
    // Devolve false (nada apagado), true (apagou) ou { reabriu: palavra }.
    apagar(tudo = false) {
      let w = this.palavra;
      if (!w) return false;
      let reabriu = null;
      if (!w.digitado) {
        const anterior = this.palavras[this.atual - 1];
        if (!anterior || anterior.status !== 'errada') return false;
        this.atual--;
        anterior.status = 'pendente';
        reabriu = anterior;
        w = anterior;
      }
      w.digitado = tudo ? '' : w.digitado.slice(0, -1);
      this.ultimaTecla = performance.now();
      return reabriu ? { reabriu } : true;
    }

    // TAB: termina a palavra atual se já houver 2+ letras e todas certas
    completarAtual() {
      const w = this.palavra;
      if (!w || w.digitado.length < 2 || !w.texto.startsWith(w.digitado)) return null;
      const faltam = w.texto.length - w.digitado.length;
      w.digitado = w.texto;
      const ev = this._fechar();
      ev.faltam = faltam;
      return ev;
    }

    // ---------------- ataques na página (atiradores e traças) ----------------
    // palavra livre (comum, sem tinta e sem traça), ainda não começada
    _livre(w) {
      return w.status === 'pendente' && !w.bonus && !w.corrompida && !w.espelhada;
    }

    // uma palavra livre entre as 3 seguintes ao cursor (alvo de gota ou traça)
    alvoCorrupcao() {
      const candidatas = [];
      for (let i = this.atual + 1; i <= this.atual + 3 && i < this.palavras.length; i++) {
        const w = this.palavras[i];
        if (this._livre(w) && w.texto.length >= 3) candidatas.push(w);
      }
      return candidatas.length ? TTT.Texto.sortear(candidatas) : null;
    }

    podeCorromper(w) {
      return !!w && this._livre(w) && w !== this.palavra && this.palavras.includes(w);
    }

    // Traça: inverte as letras ("macaco" -> "ocacam"), mantendo a pontuação final.
    // Se inverter não muda nada (palíndromo), embaralha.
    espelhar(w) {
      const m = w.texto.match(/^(.*?)([.,]*)$/);
      const letras = [...m[1]];
      let novas = [...letras].reverse();
      for (let t = 0; t < 10 && novas.join('') === m[1]; t++) {
        novas = [...letras];
        for (let i = novas.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [novas[i], novas[j]] = [novas[j], novas[i]];
        }
      }
      w.original = w.texto;
      w.texto = novas.join('') + m[2];
      w.espelhada = true;
    }

    get espelhadas() {
      return this.palavras.reduce((n, w) => n + (w.espelhada && w.status === 'pendente' ? 1 : 0), 0);
    }

    // ESCUDO: devolve o texto original das palavras espelhadas ainda não começadas
    desfazerEspelhos() {
      for (const w of this.palavras) {
        if (!w.espelhada || w.status !== 'pendente' || w.digitado) continue;
        w.texto = w.original;
        w.original = null;
        w.espelhada = false;
      }
    }

    corromper(w, pavio) {
      w.corrompida = { pavio, max: pavio };
    }

    get corrompidas() {
      return this.palavras.reduce((n, w) => n + (w.corrompida ? 1 : 0), 0);
    }

    // ESCUDO: apaga todos os pavios
    limparCorrupcao() {
      for (const w of this.palavras) w.corrompida = null;
    }

    // consome os pavios; devolve as palavras que explodiram
    atualizar(dt) {
      const explodidas = [];
      for (const w of this.palavras) {
        if (!w.corrompida) continue;
        w.corrompida.pavio -= dt;
        if (w.corrompida.pavio <= 0) {
          w.corrompida = null;
          explodidas.push(w);
        }
      }
      return explodidas;
    }

    // ---------------- render ----------------
    // Quebra em linhas pela largura (fonte monoespaçada), mostra 3 linhas
    // com a atual na do meio (exceto no começo) e descarta as já lidas.
    desenhar(c, ret, tamFonte, piscar) {
      c.font = `${tamFonte}px ${TTT.FONTE}`;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      const cw = c.measureText('m').width;
      const margem = Math.round(tamFonte * 1.2);
      const colunas = Math.max(10, Math.floor((ret.w - margem * 2) / cw));
      const alturaLinha = Math.max(44, Math.round(tamFonte * 1.9));

      // layout
      let linha = 0;
      let col = 0;
      for (const w of this.palavras) {
        const tam = Math.max(w.texto.length, w.digitado.length);
        if (col > 0 && col + tam > colunas) { linha++; col = 0; }
        w._linha = linha;
        w._col = col;
        col += tam + 1;
      }
      if (!this.palavra) return; // texto do jogador acabou (a partida está encerrando)
      const primeira = Math.max(0, this.palavra._linha - 1);
      if (primeira > 0) {
        const descartar = this.palavras.findIndex((w) => w._linha >= primeira);
        this.palavras.splice(0, descartar);
        this.atual -= descartar;
        for (const w of this.palavras) w._linha -= primeira;
      }

      // folha
      c.fillStyle = '#16162a';
      c.fillRect(ret.x, ret.y, ret.w, ret.h);
      c.fillStyle = C.azul;
      c.fillRect(ret.x, ret.y, ret.w, 4);
      c.fillRect(ret.x, ret.y + ret.h - 4, ret.w, 4);
      c.fillRect(ret.x, ret.y, 4, ret.h);
      c.fillRect(ret.x + ret.w - 4, ret.y, 4, ret.h);

      // capítulo atual, discreto (como o "english" do monkeytype)
      const atual = this.palavra;
      c.font = `8px ${TTT.FONTE}`;
      c.fillStyle = COR_PENDENTE;
      c.fillText(`CAP. ${atual.capitulo} · ${atual.titulo.toUpperCase()}`, ret.x + margem, ret.y + 16);
      c.font = `${tamFonte}px ${TTT.FONTE}`;

      const topo = ret.y + 22 + Math.max(0, (ret.h - 22 - alturaLinha * LINHAS_VISIVEIS) / 2);
      const agora = performance.now();

      for (let i = 0; i < this.palavras.length; i++) {
        const w = this.palavras[i];
        if (w._linha >= LINHAS_VISIVEIS) { w._x = null; w._y = null; continue; }
        const x0 = ret.x + margem + w._col * cw;
        const y = Math.round(topo + (w._linha + 0.5) * alturaLinha);
        const tam = Math.max(w.texto.length, w.digitado.length);
        w._x = x0 + (tam * cw) / 2;
        w._y = y;
        w._larg = tam * cw;
        const oculta = this.nevoa && i > this.atual + 1 && w.status === 'pendente';
        this._desenharPalavra(c, w, x0, y, cw, tamFonte, agora, oculta);

        if (i === this.atual) {
          this._desenharEtiqueta(c, x0, y, tamFonte);
          const piscando = agora - this.ultimaTecla > 500;
          if (!piscando || !piscar || Math.floor(agora / 450) % 2 === 0) {
            c.fillStyle = C.amarelo;
            c.fillRect(Math.round(x0 + w.digitado.length * cw) - 2, y - Math.round(tamFonte * 0.7), 3, Math.round(tamFonte * 1.4));
          }
        }
      }
    }

    // Etiqueta de mira: mini-ícone do próximo alvo + vida (e camadas do carimbo),
    // no vão entre as linhas, logo acima da palavra atual.
    _desenharEtiqueta(c, x0, y, tamFonte) {
      const a = this.alvo;
      if (!a) return;
      const topo = y - Math.round(tamFonte * 0.7) - 14;
      const x = Math.round(x0);
      c.fillStyle = 'rgba(15, 15, 27, 0.85)';
      c.fillRect(x - 2, topo - 2, 52, 12);
      // ícone
      c.fillStyle = a.cor;
      if (a.quadrado) c.fillRect(x, topo, 8, 8);
      else { c.fillRect(x + 2, topo, 4, 8); c.fillRect(x, topo + 2, 8, 4); }
      c.fillStyle = a.brilho;
      c.fillRect(x + 2, topo + 2, 2, 2);
      // camadas (carimbo) ou vida
      if (a.camadas > 0) {
        for (let k = 0; k < a.camadasMax; k++) {
          c.fillStyle = k < a.camadas ? C.branco : C.azul;
          c.fillRect(x + 12 + k * 8, topo + 1, 6, 6);
        }
      } else {
        c.fillStyle = C.azul;
        c.fillRect(x + 12, topo + 2, 36, 4);
        c.fillStyle = C.verde;
        c.fillRect(x + 12, topo + 2, Math.round(36 * Math.max(0, a.vida) / a.vidaMax), 4);
      }
    }

    _desenharPalavra(c, w, x0, y, cw, tamFonte, agora, oculta) {
      let corPendente = COR_PENDENTE;
      if (this.bonusAtivo(w)) corPendente = COR_BONUS[w.bonus];
      else if (this.respiro && w.status === 'pendente') { // respiro: as cores dos bônus se revezam
        const cores = Object.values(COR_BONUS);
        corPendente = cores[(Math.floor(agora / 220) + w._col) % cores.length];
      }
      if (w.corrompida) {
        // pisca mais rápido quando o pavio está acabando
        const urgencia = w.corrompida.pavio / w.corrompida.max;
        const ritmo = urgencia < 0.35 ? 120 : 260;
        corPendente = Math.floor(agora / ritmo) % 2 ? C.vermelho : C.laranja;
        // pavio: barra que encolhe embaixo da palavra
        const larg = w.texto.length * cw;
        c.fillStyle = C.azul;
        c.fillRect(x0, y + Math.round(tamFonte * 0.85), larg, 4);
        c.fillStyle = urgencia < 0.35 ? C.vermelho : C.laranja;
        c.fillRect(x0, y + Math.round(tamFonte * 0.85), Math.round(larg * urgencia), 4);
      }

      const tam = Math.max(w.texto.length, w.digitado.length);

      // névoa do corretivo: blocos na cor da palavra no lugar das letras
      if (oculta) {
        c.fillStyle = corPendente;
        const alt = Math.round(tamFonte * 0.7);
        for (let i = 0; i < w.texto.length; i++) {
          c.fillRect(Math.round(x0 + i * cw + cw * 0.15), y - Math.round(alt / 2), Math.round(cw * 0.7), alt);
        }
        return;
      }

      // palavra espelhada pela traça: sublinhado pontilhado marrom
      if (w.espelhada && w.status === 'pendente') {
        c.fillStyle = C.marrom;
        for (let px = 0; px < w.texto.length * cw; px += 8) {
          c.fillRect(Math.round(x0 + px), y + Math.round(tamFonte * 0.75), 4, 3);
        }
      }

      for (let i = 0; i < tam; i++) {
        let ch;
        let cor;
        if (i >= w.texto.length) {
          ch = w.digitado[i];
          cor = COR_EXTRA;
        } else if (i < w.digitado.length) {
          ch = w.texto[i];
          cor = w.digitado[i] === w.texto[i] ? C.branco : C.vermelho;
        } else {
          ch = w.texto[i];
          cor = corPendente;
        }
        c.fillStyle = cor;
        c.fillText(ch, x0 + i * cw, y + 1);
      }

      if (w.status === 'errada') {
        c.fillStyle = C.vermelho;
        c.fillRect(x0, y + Math.round(tamFonte * 0.75), tam * cw, 2);
      }
    }
  }

  TTT.Pagina = Pagina;
})();
