// =========================================================
// Utilitários de texto
// =========================================================
TTT.Texto = {
  // "ação" -> "acao" (usado pelo bônus "Sem acentos")
  normalizar(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  },

  sortear(lista) {
    return lista[Math.floor(Math.random() * lista.length)];
  },

  formatarTempo(segundos) {
    const s = Math.floor(segundos);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  },

  // Texto do jogador ("MEU TEXTO") -> capítulos digitáveis.
  // Tudo em minúsculas (a digitação já é case-insensitive); aspas e travessões
  // tipográficos viram os do teclado; o que não dá para digitar é removido.
  // Cada parágrafo (linha em branco entre eles) vira um capítulo.
  // Devolve { capitulos: [{ titulo, texto }], palavras, removidos: [caracteres] }
  prepararProprio(bruto, { acentos = true, titulo = 'MEU TEXTO' } = {}) {
    const TROCAS = [
      [/[“”„«»″]/g, '"'], [/[‘’‚´`′]/g, "'"], [/[—–‐‑]/g, '-'], [/…/g, '...'], [/\t/g, ' '],
    ];
    let texto = (bruto || '').replace(/\r\n?/g, '\n');
    for (const [de, para] of TROCAS) texto = texto.replace(de, para);
    texto = texto.toLowerCase();
    if (!acentos) texto = TTT.Texto.normalizar(texto);

    const permitido = /[a-z0-9áàâãäéèêëíìîïóòôõöúùûüçñ.,;:!?'"\-\s]/;
    const removidos = new Set();
    let limpo = '';
    for (const ch of texto) {
      if (permitido.test(ch)) limpo += ch;
      else { removidos.add(ch); limpo += ' '; }
    }

    const paragrafos = limpo
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter((p) => p.length);
    const nome = (titulo || '').trim() || 'MEU TEXTO';
    const capitulos = paragrafos.map((p, i) => ({
      titulo: paragrafos.length > 1 ? `${nome} · ${i + 1}` : nome,
      texto: p,
    }));
    const palavras = capitulos.reduce((n, c) => n + c.texto.split(' ').length, 0);
    return { capitulos, palavras, removidos: [...removidos].filter((c) => c.trim()) };
  },
};
