// =========================================================
// Tela MEU TEXTO: o jogador cola, digita ou importa (.txt) um texto
// para jogar com ele. Cada parágrafo vira um capítulo.
// O preparo (minúsculas, aspas, caracteres removidos) fica em
// TTT.Texto.prepararProprio; aqui só a interface e os textos salvos.
// main.js liga as ações (TTT.MeuTexto.acoes) e o callback de jogar.
// =========================================================
TTT.MeuTexto = (() => {
  const $ = (id) => document.getElementById(id);
  const MIN_PALAVRAS = 5;

  let repetir = false;
  let apagarArmado = null;   // índice do texto salvo com o "X" armado (2º clique apaga)
  let cfg = { acentos: () => true, jogar: () => {} };

  function atual() {
    return {
      titulo: $('mt-titulo').value.trim().toUpperCase() || 'MEU TEXTO',
      texto: $('mt-texto').value,
      repetir,
    };
  }

  function guardarRascunho() {
    TTT.Armazenamento.gravar('rascunho', { ...atual(), titulo: $('mt-titulo').value });
  }

  function preparar() {
    const t = atual();
    return TTT.Texto.prepararProprio(t.texto, { acentos: cfg.acentos(), titulo: t.titulo });
  }

  function atualizar() {
    const p = preparar();
    const caps = p.capitulos.length;
    $('mt-resumo').textContent = p.palavras
      ? `${p.palavras} PALAVRA${p.palavras === 1 ? '' : 'S'} · ${caps} CAPÍTULO${caps === 1 ? '' : 'S'}`
      : '0 PALAVRAS';

    const avisos = [];
    if (p.palavras && p.palavras < MIN_PALAVRAS) avisos.push(`MÍNIMO DE ${MIN_PALAVRAS} PALAVRAS`);
    if (p.removidos.length) avisos.push(`SERÃO REMOVIDOS: ${p.removidos.slice(0, 12).join(' ')}`);
    if (!cfg.acentos() && /[^\x00-\x7f]/.test($('mt-texto').value)) avisos.push('TECLADO US: ACENTOS E Ç SERÃO REMOVIDOS');
    $('mt-aviso').hidden = !avisos.length;
    $('mt-aviso').textContent = avisos.join(' · ');

    $('mt-jogar').disabled = p.palavras < MIN_PALAVRAS;
    $('mt-salvar').disabled = !p.palavras;
    $('mt-fim').innerHTML = `FIM DO TEXTO: ${repetir ? 'REPETIR' : 'ENCERRAR'}`
      + `<small>${repetir ? 'O TEXTO RECOMEÇA' : 'TERMINAR É VITÓRIA'}</small>`;
  }

  function listarSalvos() {
    const lista = TTT.Armazenamento.textosProprios();
    $('mt-salvos-box').hidden = !lista.length;
    const caixa = $('mt-salvos');
    caixa.innerHTML = '';
    lista.forEach((t, i) => {
      const palavras = TTT.Texto.prepararProprio(t.texto).palavras;
      const linha = document.createElement('div');
      linha.className = 'mt-salvo';

      const carregar = document.createElement('button');
      carregar.className = 'btn btn-capitulo';
      carregar.dataset.acao = 'mt-carregar';
      carregar.dataset.indice = i;
      carregar.innerHTML = `${t.titulo}<small>${palavras} PALAVRAS</small>`;

      const apagar = document.createElement('button');
      apagar.className = 'btn btn-mini btn-sec';
      apagar.dataset.acao = 'mt-apagar';
      apagar.dataset.indice = i;
      apagar.textContent = apagarArmado === i ? 'APAGAR?' : 'X';
      apagar.title = 'Apagar texto salvo';

      linha.append(carregar, apagar);
      caixa.appendChild(linha);
    });
  }

  function carregar({ titulo, texto, repetir: rep }) {
    $('mt-titulo').value = titulo === 'MEU TEXTO' ? '' : (titulo || '');
    $('mt-texto').value = texto || '';
    repetir = !!rep;
    atualizar();
    guardarRascunho();
  }

  // botão com um texto temporário de retorno ("SALVO!")
  function piscarBotao(btn, texto) {
    const original = btn.innerHTML;
    btn.textContent = texto;
    setTimeout(() => { btn.innerHTML = original; }, 1200);
  }

  const acoes = {
    'mt-jogar'() {
      const p = preparar();
      if (p.palavras < MIN_PALAVRAS) return;
      guardarRascunho();
      cfg.jogar(atual());
    },
    'mt-fim'() {
      repetir = !repetir;
      atualizar();
      guardarRascunho();
    },
    'mt-salvar'(btn) {
      const t = atual();
      if (!preparar().palavras) return;
      const ok = TTT.Armazenamento.salvarTextoProprio(t);
      piscarBotao(btn, ok ? 'SALVO!' : `LISTA CHEIA (${TTT.Armazenamento.MAX_TEXTOS})`);
      apagarArmado = null;
      listarSalvos();
    },
    'mt-importar'() { $('mt-arquivo').click(); },
    'mt-limpar'() {
      carregar({ titulo: '', texto: '', repetir: false });
      $('mt-texto').focus();
    },
    'mt-carregar'(btn) {
      const t = TTT.Armazenamento.textosProprios()[Number(btn.dataset.indice)];
      if (!t) return;
      carregar(t);
      $('mt-texto').focus();
    },
    'mt-apagar'(btn) {
      const i = Number(btn.dataset.indice);
      if (apagarArmado !== i) {
        apagarArmado = i;
      } else {
        TTT.Armazenamento.apagarTextoProprio(i);
        apagarArmado = null;
      }
      listarSalvos();
    },
  };

  $('mt-texto').addEventListener('input', () => { atualizar(); guardarRascunho(); });
  $('mt-titulo').addEventListener('input', () => { atualizar(); guardarRascunho(); });

  $('mt-arquivo').addEventListener('change', (e) => {
    const arquivo = e.target.files && e.target.files[0];
    e.target.value = ''; // permite importar o mesmo arquivo de novo
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = () => {
      const texto = String(leitor.result || '').slice(0, 5000);
      const titulo = $('mt-titulo').value || arquivo.name.replace(/\.[^.]+$/, '').slice(0, 30);
      carregar({ titulo: titulo.toUpperCase(), texto, repetir });
      $('mt-texto').focus();
    };
    leitor.readAsText(arquivo);
  });

  return {
    acoes,
    // cfg: { acentos(): boolean (teclado atual), jogar({ titulo, texto, repetir }) }
    configurar(opcoes) { cfg = { ...cfg, ...opcoes }; },
    aoEntrar() {
      apagarArmado = null;
      const rascunho = TTT.Armazenamento.ler('rascunho', null);
      if (rascunho) carregar(rascunho);
      else atualizar();
      listarSalvos();
      $('mt-texto').focus();
    },
    aoSair() { guardarRascunho(); },
  };
})();
