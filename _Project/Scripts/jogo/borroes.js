// =========================================================
// Desenho dos borrões e das mortes deles.
// O movimento (molas, piscadas, raiva) é calculado em Prefabs/entidades.js;
// aqui só se desenha. As mortes são apenas visuais: o inimigo já saiu do jogo.
// =========================================================
TTT.Borroes = (() => {
  const C = TTT.CORES;
  const G = 4; // tamanho do "pixel" dos borrões

  // cores de cada tipo de borrão: [corpo, brilho]
  const VISUAL = {
    comum:     [C.roxo, C.rosa],
    grande:    [C.roxo, C.rosa],
    atirador:  [C.vermelho, C.laranja],
    respingo:  [C.verdeEscuro, C.verde],
    gotinha:   [C.verdeEscuro, C.verde],
    carimbo:   [C.cinzaEscuro, C.cinza],
    traca:     [C.marrom, C.laranja],
    corretivo: [C.cinza, C.branco],
  };

  // duração de cada morte, em segundos
  const DURACAO = {
    comum: 0.55, grande: 0.7, gotinha: 0.3, respingo: 0.18, carimbo: 0.55,
    traca: 0.7, corretivo: 0.6, atirador: 0.65, camada: 0.5,
  };

  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

  // retângulo com bordas arredondadas para o pixel: escala sem frestas
  function ret(c, x, y, l, a) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    c.fillRect(x0, y0, Math.max(1, Math.round(x + l) - x0), Math.max(1, Math.round(y + a) - y0));
  }

  // corpo em blocos: redondo e ondulado, ou quadrado (carimbo)
  function corpo(c, cx, cy, r, sx, sy, t, semente, quadrado, cor) {
    for (let gy = -r; gy <= r; gy += G) {
      for (let gx = -r; gx <= r; gx += G) {
        if (!quadrado) {
          const ang = Math.atan2(gy, gx);
          const lim = r * (0.8 + 0.2 * Math.sin(ang * 5 + t * 3 + semente));
          if (gx * gx + gy * gy > lim * lim) continue;
        }
        c.fillStyle = cor(gx, gy);
        ret(c, cx + gx * sx, cy + gy * sy, G * sx, G * sy);
      }
    }
  }

  // ---------------- borrão vivo ----------------
  function desenhar(c, a, t) {
    const r = a.raio;
    const [corBase, brilhoBase] = VISUAL[a.tipo] || VISUAL.comum;
    const branco = a.flash > 0;
    const inchado = 1 + a.raiva * (0.1 + 0.06 * Math.sin(t * 16)) + a.carga * 0.16;
    const sx = limitar(a.sx.valor, 0.55, 1.6) * inchado;
    const sy = limitar(a.sy.valor, 0.55, 1.6) * inchado;
    const cx = Math.round(a.x);
    const cy = Math.round(a.y);

    // carimbo: folhas de papel atrás do corpo, uma por camada restante
    if (a.tipo === 'carimbo') {
      for (let k = a.camadas; k >= 1; k--) {
        const mx = (r + k * 4) * sx;
        const my = (r + k * 4) * sy;
        c.fillStyle = k % 2 ? C.branco : C.cinza;
        ret(c, cx - mx, cy - my, mx * 2, my * 2);
        c.fillStyle = C.fundo;
        ret(c, cx - mx + 2, cy - my + 2, mx * 2 - 4, my * 2 - 4);
      }
    }
    // traça: antenas
    if (a.tipo === 'traca') {
      const balanco = Math.sin(t * 6 + a.semente) * 2;
      const topo = cy - r * sy;
      c.fillStyle = C.laranja;
      ret(c, cx - 8 + balanco, topo - 8, 2, 10);
      ret(c, cx + 6 - balanco, topo - 8, 2, 10);
      ret(c, cx - 10 + balanco, topo - 10, 4, 4);
      ret(c, cx + 6 - balanco, topo - 10, 4, 4);
    }

    corpo(c, cx, cy, r, sx, sy, t, a.semente, a.tipo === 'carimbo', (gx, gy) => {
      if (branco) return C.branco;
      return gy < -r * 0.35 && gx < -r * 0.1 ? brilhoBase : corBase;
    });
    rosto(c, a, cx, cy, sx, sy);

    if (a.vida < a.vidaMax) {
      const larg = r * 2;
      const y = cy - r * sy - 10;
      c.fillStyle = C.azul;
      ret(c, cx - r, y, larg, 4);
      c.fillStyle = C.laranja; // o que acabou de perder esvazia devagar
      const vista = larg * Math.max(0, a.vidaVista) / a.vidaMax;
      if (vista >= 1) ret(c, cx - r, y, vista, 4);
      c.fillStyle = C.verde;
      const viva = larg * Math.max(0, a.vida) / a.vidaMax;
      if (viva >= 1) ret(c, cx - r, y, viva, 4);
    }
  }

  function rosto(c, a, cx, cy, sx, sy) {
    const fechado = a.dor > 0 || a.piscada > 0;
    // gotinha: pequena demais para olhos grandes
    if (a.tipo === 'gotinha') {
      c.fillStyle = C.preto;
      ret(c, cx - 3 * sx, cy - 1, 2, fechado ? 1 : 2);
      ret(c, cx + 2 * sx, cy - 1, 2, fechado ? 1 : 2);
      return;
    }
    for (const lado of [-1, 1]) {
      const ex = cx + lado * 6 * sx - 3 - (lado > 0 ? -1 : 2);
      const ey = cy - 4 * sy;
      if (fechado) {
        c.fillStyle = C.preto;
        ret(c, ex, ey + 2, 6, 2);
      } else {
        c.fillStyle = C.branco;
        ret(c, ex, ey, 6, 6);
        c.fillStyle = C.preto;
        ret(c, ex + 2 + a.olhar.x * 2, ey + 2 + a.olhar.y * 2, 2, 2);
      }
      // perto do macaco: sobrancelha franzida
      if (a.raiva > 0.25 && !fechado) {
        c.fillStyle = C.preto;
        ret(c, ex + (lado < 0 ? 0 : 3), ey - 2, 3, 2);
        ret(c, ex + (lado < 0 ? 3 : 0), ey, 3, 2);
      }
    }
    if (a.raiva > 0.25 || a.dor > 0) {
      c.fillStyle = C.preto;
      const l = a.dor > 0 ? 4 : 8;
      ret(c, cx - l / 2, cy + 5 * sy, l, 3);
    }
  }

  // ---------------- mortes ----------------
  // a = inimigo que saiu do jogo; tipo 'camada' = folha arrancada do carimbo
  function criarMorte(a, tipo = a.tipo) {
    const n = 5 + Math.floor(a.raio / 6);
    return {
      tipo, x: a.x, y: a.y, raio: a.raio, semente: a.semente, t: 0,
      dur: DURACAO[tipo] || DURACAO.comum,
      lado: Math.random() < 0.5 ? -1 : 1,
      // pingos da mancha, cacos do corretivo, filetes do atirador
      partes: Array.from({ length: n }, (_, i) => ({
        ang: (i / n) * Math.PI * 2 + Math.random() * 0.6,
        dist: 0.7 + Math.random() * 0.7, tam: 4 + Math.random() * 6,
      })),
    };
  }

  function desenharMorte(c, m) {
    const p = Math.min(1, m.t / m.dur);
    const [cor, brilho] = VISUAL[m.tipo] || VISUAL.comum;
    const r = m.raio;
    const clarao = m.t < 0.05;
    const pinta = clarao ? C.branco : cor;
    const sai = 1 - (1 - p) * (1 - p); // rápido no começo, freia no fim

    switch (m.tipo) {
      case 'respingo': { // incha e estoura
        const e = 1 + sai * 0.5;
        corpo(c, m.x, m.y, r, e, e, m.t * 4, m.semente, false, () => (Math.floor(m.t * 40) % 2 ? C.branco : brilho));
        break;
      }
      case 'carimbo': { // rasga em duas metades que caem
        for (const lado of [-1, 1]) {
          const x = m.x + lado * sai * 26;
          const y = m.y + p * p * 46;
          corpo(c, x, y, r, 1 - p * 0.5, 1 - p * 0.5, 0, 0, true, (gx, gy) => {
            const dente = Math.round(gy / G) % 2 ? G : 0;
            return (lado < 0 ? gx < dente : gx >= dente) ? pinta : 'rgba(0,0,0,0)';
          });
        }
        break;
      }
      case 'traca': { // cai rodopiando
        const giro = Math.cos(m.t * 22);
        const e = 1 - p * 0.6;
        const x = m.x + m.lado * sai * 24;
        const y = m.y + p * p * 70;
        c.fillStyle = C.cinza;
        ret(c, x - 12 * Math.abs(giro) - 3, y - 4, 8 * Math.abs(giro) + 2, 8 * e);
        ret(c, x + 4 * Math.abs(giro) + 3, y - 4, 8 * Math.abs(giro) + 2, 8 * e);
        corpo(c, x, y, r, Math.max(0.2, Math.abs(giro)) * e, e, m.t, m.semente, false, () => pinta);
        break;
      }
      case 'corretivo': { // racha em cacos
        for (const f of m.partes) {
          const d = r * 0.4 + sai * 34 * f.dist;
          const tam = (f.tam + r * 0.3) * (1 - p);
          c.fillStyle = clarao ? C.branco : p > 0.5 ? C.cinzaEscuro : cor;
          ret(c, m.x + Math.cos(f.ang) * d - tam / 2, m.y + Math.sin(f.ang) * d + p * p * 24 - tam / 2, tam, tam * 0.7);
        }
        break;
      }
      case 'atirador': { // murcha e vaza para baixo
        corpo(c, m.x, m.y + r * p, r, 1 + sai * 0.3, Math.max(0.15, 1 - sai), m.t, m.semente, false, () => pinta);
        m.partes.forEach((f, i) => {
          const x = m.x + (i / (m.partes.length - 1) - 0.5) * r * 1.8;
          c.fillStyle = i % 2 ? brilho : cor;
          ret(c, x, m.y + r * 0.5, 4, (8 + f.dist * 26 * sai) * (1 - p));
        });
        break;
      }
      case 'camada': { // folha arrancada: voa girando
        const l = r * 2 * Math.max(0.15, Math.abs(Math.cos(m.t * 14))) * (1 - p * 0.4);
        const x = m.x + m.lado * sai * 40;
        const y = m.y - sai * 22 + p * p * 60;
        c.fillStyle = C.branco;
        ret(c, x - l / 2, y - r, l, r * 2 * (1 - p * 0.6));
        break;
      }
      default: { // vira mancha: espalha, achata e some
        const e = 1 + sai * 0.5;
        const some = p < 0.5 ? 1 : 1 - (p - 0.5) * 2;
        corpo(c, m.x, m.y, r, e * some, (1 - sai * 0.55) * some, 0, m.semente, false, () => pinta);
        for (const f of m.partes) {
          const d = r * (0.8 + sai * f.dist);
          const tam = f.tam * some;
          if (tam < 1) continue;
          c.fillStyle = clarao ? C.branco : brilho;
          ret(c, m.x + Math.cos(f.ang) * d - tam / 2, m.y + Math.sin(f.ang) * d * 0.7 - tam / 2, tam, tam + p * 6);
        }
      }
    }
  }

  return { VISUAL, desenhar, criarMorte, desenharMorte };
})();
