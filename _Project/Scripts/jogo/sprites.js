// =========================================================
// Renderização da cena: o macaco na máquina de escrever.
// Os sprites (matrizes de pixel art) ficam em _Project/Sprites;
// aqui cada caractere vira um "pixel" de tamanho u no canvas.
// =========================================================
TTT.Sprites = (() => {
  const C = TTT.CORES;
  const MACACO = TTT.SPRITES.macaco;

  function desenharMatriz(ctx, matriz, x, y, u, paleta) {
    for (let l = 0; l < matriz.length; l++) {
      const linha = matriz[l];
      for (let c = 0; c < linha.length; c++) {
        const cor = paleta[linha[c]];
        if (!cor) continue;
        ctx.fillStyle = cor;
        ctx.fillRect(x + c * u, y + l * u, u, u);
      }
    }
  }

  // Retângulo com as bordas arredondadas para o pixel: esticar e achatar sem frestas
  function ret(ctx, x, y, l, a) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    ctx.fillRect(x0, y0, Math.max(1, Math.round(x + l) - x0), Math.max(1, Math.round(y + a) - y0));
  }

  // Braço do ombro até a mão: dobra para fora conforme a mão sobe
  function braco(ctx, cx, topo, u, lado, mao, ombroY) {
    const ox = lado * 5;
    const sobe = Math.min(1, Math.max(0, (ombroY - mao.y) / 10));
    const qx = (ox + mao.x) / 2 + lado * 6 * sobe;
    const qy = (ombroY + mao.y) / 2;
    const n = Math.max(6, Math.ceil(Math.hypot(mao.x - ox, mao.y - ombroY) * 2));
    const pontos = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const s = 1 - t;
      pontos.push([s * s * ox + 2 * s * t * qx + t * t * mao.x, s * s * ombroY + 2 * s * t * qy + t * t * mao.y]);
    }
    if (sobe > 0.1) { // contorno: destaca o braço do corpo
      ctx.fillStyle = C.marromEscuro;
      for (const [x, y] of pontos) ret(ctx, cx + (x - 1.4) * u, topo + (y - 1.4) * u, 2.8 * u, 2.8 * u);
    }
    ctx.fillStyle = C.marrom;
    for (const [x, y] of pontos) ret(ctx, cx + (x - 1) * u, topo + (y - 1) * u, 2 * u, 2 * u);
    ctx.fillStyle = C.pele;
    ret(ctx, cx + (mao.x - 1) * u, topo + (mao.y - 0.2) * u, 2 * u, (1 + sobe) * u);
  }

  const PARADO = new TTT.Macaco();

  // Layout da cena, de cima para baixo (em unidades u):
  //   macaco (14u) | rolo (2u) | corpo da máquina (10u) | papel saindo pela frente (5u)
  const ALTURA_PAPEL = 5;
  const ALTURA_MAQUINA = 10;
  const LARGURA_PAPEL = 28;

  function topoMaquina(base, u) {
    return base - (ALTURA_PAPEL + ALTURA_MAQUINA) * u;
  }

  // Pontos de referência da cena (usados pelo jogo para mirar/colidir)
  function geometria(cx, base, u) {
    const topo = topoMaquina(base, u);
    return {
      centro: { x: cx, y: topo - 10 * u },             // rosto do macaco
      disparo: { x: cx, y: topo },                      // de onde saem as letras
      papel: { x: cx, y: base - (ALTURA_PAPEL / 2) * u },
    };
  }

  // Papel embaixo do teclado com o texto datilografado: o que já foi digitado,
  // uma letra errada (em vermelho, temporária) e o cursor piscando
  function desenharPapel(ctx, cx, base, u, opc) {
    const esquerda = cx - (LARGURA_PAPEL / 2) * u;
    // começa 1u mais alto: essa faixa fica escondida sob a máquina (papel "saindo" dela)
    ctx.fillStyle = C.branco;
    ctx.fillRect(esquerda, base - (ALTURA_PAPEL + 1) * u, LARGURA_PAPEL * u, (ALTURA_PAPEL + 1) * u);

    const tamanho = opc.tamanhoFonte || Math.max(6, Math.round(u * 1.6));
    let x = esquerda + u;
    const y = base - (ALTURA_PAPEL / 2) * u;
    ctx.font = `${tamanho}px ${TTT.FONTE}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // se não couber, mostra só o final (como a folha correndo na máquina)
    const larguraLetra = ctx.measureText('m').width;
    const cabe = Math.floor((LARGURA_PAPEL * u - 2 * u) / larguraLetra) - 1 - (opc.erro ? 1 : 0);
    const texto = (opc.texto || '').slice(-cabe);

    ctx.fillStyle = C.preto;
    ctx.fillText(texto, x, y);
    x += ctx.measureText(texto).width;

    if (opc.erro) {
      ctx.fillStyle = C.vermelho;
      ctx.fillText(opc.erro, x, y);
      x += ctx.measureText(opc.erro).width;
    }
    if (opc.cursor) {
      ctx.fillStyle = C.preto;
      ctx.fillRect(Math.round(x + 1), Math.round(y + tamanho / 2), tamanho - 2, 2);
    }
  }

  // cx = centro horizontal, base = chão, u = tamanho do pixel
  // opc.macaco = TTT.Macaco (animado); sem ele, a cena sai parada
  // opc.texto / opc.erro / opc.cursor / opc.tamanhoFonte -> papel
  // opc.acessorio / opc.maquina -> visual escolhido (ids de TTT.PROGRESSAO)
  function desenharCena(ctx, cx, base, u, opc = {}) {
    const m = opc.macaco || PARADO;
    const chao = topoMaquina(base, u);
    const topo = chao + Math.round(Math.max(-1, Math.min(1, m.maquina.valor)) * u);
    const x0 = cx - 15 * u;

    const P = TTT.PROGRESSAO;
    const maquina = P ? P.maquina(opc.maquina) : { corpo: C.cinzaEscuro, topo: C.cinza, teclas: C.branco };
    const acessorio = P ? P.acessorio(opc.acessorio) : null;

    // corpo: estica e achata a partir da base (atrás do rolo)
    const { sx, sy } = m.corpo;
    const treme = () => (Math.random() * 2 - 1) * m.tremor;
    const tx = m.corpo.x.valor + treme();
    const ty = m.corpo.y.valor + treme() * 0.5;
    const px = (col, lin, l, a) => ret(ctx,
      cx + (tx + (col - 7) * sx.valor) * u, chao + (ty - 2 + (lin - 14) * sy.valor) * u,
      l * sx.valor * u, a * sy.valor * u);
    const pixels = (s, dx, dy) => s.matriz.forEach((linha, l) => {
      for (let col = 0; col < linha.length; col++) {
        const cor = s.paleta[linha[col]];
        if (!cor) continue;
        ctx.fillStyle = cor;
        px(dx + col, dy + l, 1, 1);
      }
    });
    const tracos = (lista, dx, dy) => {
      for (const [x, y, l, a, cor] of lista) {
        ctx.fillStyle = MACACO.paleta[cor];
        px(x + dx, y + dy, l, a);
      }
    };
    pixels(MACACO, 0, 0);
    const abertos = m.olhos === 'abertos';
    tracos(MACACO.olhos[m.olhos], abertos ? m.olhar.x.valor * 0.5 : 0, abertos ? m.olhar.y.valor * 0.4 : 0);
    tracos(MACACO.bocas[m.boca], 0, 0);
    if (acessorio?.matriz) pixels(acessorio, acessorio.dx, acessorio.dy);
    desenharPapel(ctx, cx, base, u, opc);

    // rolo + botões laterais
    ctx.fillStyle = C.preto;
    const rx = x0 + Math.round(m.rolo.valor * u); // o carro anda enquanto digita
    ctx.fillRect(rx - 2 * u, topo - 2 * u, 34 * u, 2 * u);
    ctx.fillStyle = C.cinza;
    ctx.fillRect(rx - 4 * u, topo - 2 * u, 2 * u, 2 * u);
    ctx.fillRect(rx + 32 * u, topo - 2 * u, 2 * u, 2 * u);

    // corpo da máquina (cores do visual escolhido)
    ctx.fillStyle = maquina.corpo;
    ctx.fillRect(x0, topo, 30 * u, 10 * u);
    ctx.fillStyle = maquina.topo;
    ctx.fillRect(x0, topo, 30 * u, u);
    ctx.fillStyle = C.preto;
    ctx.fillRect(x0, topo + 9 * u, 30 * u, u);

    // teclas (3 fileiras); uma lista de cores alterna tecla a tecla (arco-íris)
    const cores = Array.isArray(maquina.teclas) ? maquina.teclas : [maquina.teclas];
    for (let r = 0; r < 3; r++) {
      for (let k = 3 + r; k < 27 - r; k += 2) {
        ctx.fillStyle = cores[(k + r) % cores.length];
        const afunda = m.teclaAtiva?.r === r && m.teclaAtiva.k === k ? Math.ceil(u / 2) : 0;
        ctx.fillRect(x0 + k * u, topo + (3 + r * 2) * u + afunda, u, u - afunda);
      }
    }

    m.maos.forEach((mao, i) => braco(ctx, cx + tx * u, topo, u, i ? 1 : -1,
      { x: mao.x.valor, y: mao.y.valor }, -4 + ty * 0.5));

    for (const f of m.faiscas) {
      ctx.fillStyle = C[f.cor];
      ret(ctx, cx + f.x * u, topo + f.y * u, u, u);
    }
    ctx.fillStyle = C.branco;
    for (const f of m.folhas) {
      const l = (0.6 + Math.abs(Math.cos(f.giro)) * 3) * u; // gira de lado
      ret(ctx, cx + f.x * u - l / 2, topo + f.y * u, l, 4 * u);
    }
  }

  return { desenharCena, desenharMatriz, geometria };
})();
