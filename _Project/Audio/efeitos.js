// =========================================================
// Efeitos sonoros (SFX), sintetizados. Uso: TTT.Audio.tecla(), TTT.Audio.acerto(combo)...
//
// Princípios (sound design de jogos):
//  - tudo no tom da música (Lá menor pentatônico) para soar como parte dela;
//  - sons que tocam MUITO (tecla) variam um pouco de altura/volume para não cansar;
//  - sons que INFORMAM (erro, dano, perigo) são sempre iguais, para serem reconhecidos;
//  - camadas curtas (corpo + clique + cauda) em vez de um bipe só;
//  - estilo osu!: cada palavra certa é uma nota que SOBE na escala com o combo;
//    marcos de combo tocam um "finish"; perder um combo grande toca o "combo break".
//
// m = motor (Scripts/nucleo/audio.js): m.tom(freq, dur, {...}), m.ruido(dur, {...}),
//     m.nota(midi), m.variar(semitons), m.abaixar(seg), m.abafarPor(seg)
// =========================================================
(() => {
  const PENTA = [0, 3, 5, 7, 10];   // Lá menor pentatônico: A C D E G
  const LA4 = 69;
  // n-ésima nota da escala a partir de "base" (MIDI)
  const grau = (n, base = LA4) => base + 12 * Math.floor(n / 5) + PENTA[((n % 5) + 5) % 5];

  // "pluck" curto: corpo triangular + brilho uma oitava acima + clique
  function pluck(m, midi, { vol = 0.07, dur = 0.14, atraso = 0 } = {}) {
    const f = m.nota(midi);
    m.tom(f, dur, { tipo: 'triangle', vol, atraso });
    m.tom(f * 2, dur * 0.6, { tipo: 'sine', vol: vol * 0.35, atraso });
    m.ruido(0.012, { vol: vol * 0.4, filtro: 'highpass', freq: 5000, atraso });
  }

  // gorgolejo: gota líquida (tinta)
  function gota(m, freq, { vol = 0.06, dur = 0.12, atraso = 0 } = {}) {
    m.tom(freq, dur, { tipo: 'sine', vol, fim: freq * 2.2, atraso });
  }

  // papel: ruído seco e agudo
  function papel(m, { vol = 0.07, dur = 0.14, freq = 3600, atraso = 0 } = {}) {
    m.ruido(dur, { vol, filtro: 'highpass', freq, q: 0.7, atraso });
  }

  function prato(m, { vol = 0.06, dur = 0.5, atraso = 0 } = {}) {
    m.ruido(dur, { vol, filtro: 'highpass', freq: 6500, q: 0.5, atraso });
  }

  function bumbo(m, { vol = 0.25, atraso = 0 } = {}) {
    m.tom(150, 0.22, { tipo: 'sine', vol, fim: 42, atraso });
    m.ruido(0.02, { vol: vol * 0.3, filtro: 'highpass', freq: 3000, atraso });
  }

  TTT.Audio.registrar({
    // "tic" macio de máquina de escrever (varia: toca centenas de vezes)
    tecla(m) {
      const v = m.variar(1);
      m.ruido(0.03, { vol: 0.045 * m.variar(0.15), filtro: 'bandpass', freq: 3200 * v, q: 2.5 });
      m.tom(1800 * v, 0.022, { tipo: 'sine', vol: 0.02 });
    },

    // palavra certa: o "hitsound". A nota sobe na escala com o combo (volta a cada 2 oitavas)
    acerto(m, combo = 1) {
      const n = Math.max(0, combo - 1) % 10;
      pluck(m, grau(n), { vol: 0.075 });
    },

    // marcos de combo: "finish" (acorde arpejado rápido + prato)
    combo10(m) {
      [57, 60, 64, 69].forEach((midi, i) => pluck(m, midi + 12, { vol: 0.06, atraso: i * 0.035 }));
      prato(m, { vol: 0.05, atraso: 0.02 });
    },
    combo25(m) {
      [60, 64, 67, 72, 76].forEach((midi, i) => pluck(m, midi + 12, { vol: 0.06, atraso: i * 0.03 }));
      prato(m, { vol: 0.07, dur: 0.8, atraso: 0.02 });
      bumbo(m, { vol: 0.18 });
    },

    // combo grande perdido: descida + música abafada um instante
    quebraCombo(m) {
      m.tom(660, 0.35, { tipo: 'triangle', vol: 0.07, fim: 110 });
      m.tom(330, 0.35, { tipo: 'sine', vol: 0.05, fim: 70 });
      m.abafarPor(0.4);
    },

    // letra errada: "tuc" grave, curto e sempre igual (informa, não agride)
    erro(m) {
      m.tom(140, 0.09, { tipo: 'sine', vol: 0.14, fim: 90 });
      m.ruido(0.02, { vol: 0.03, filtro: 'lowpass', freq: 900 });
    },

    // palavra fechada errada: o tuc mais pesado (custa vida)
    palavraErrada(m) {
      m.tom(120, 0.16, { tipo: 'sine', vol: 0.18, fim: 60 });
      m.tom(98, 0.16, { tipo: 'triangle', vol: 0.06, fim: 55 });
      m.ruido(0.06, { vol: 0.05, filtro: 'lowpass', freq: 700 });
    },

    apagar(m) { m.ruido(0.025, { vol: 0.03, filtro: 'bandpass', freq: 1400 * m.variar(1), q: 3 }); },

    // tiro saindo: "fiu" curto, baixo no mix (o acerto já é o som principal)
    disparo(m) { m.tom(600 * m.variar(0.5), 0.08, { tipo: 'triangle', vol: 0.025, fim: 1400 }); },

    // tiro acertando um borrão: palma curta
    acertoInimigo(m) {
      m.ruido(0.06, { vol: 0.06 * m.variar(0.2), filtro: 'bandpass', freq: 1200 * m.variar(1.5), q: 1.2 });
    },

    // camada do carimbo arrancada: papel rasgando curto
    rasgar(m) {
      papel(m, { vol: 0.07 * m.variar(0.2), dur: 0.1, freq: 2600 });
      m.ruido(0.07, { vol: 0.05, filtro: 'bandpass', freq: 1300, q: 1, atraso: 0.02 });
    },

    // borrão morto: um timbre por tipo, sempre com um corpo grave embaixo
    morte(m, tipo) {
      const v = m.variar(0.6);
      switch (tipo) {
        case 'grande':    // o maior baque
          bumbo(m, { vol: 0.28 });
          m.tom(82 * v, 0.4, { tipo: 'triangle', vol: 0.1, fim: 40 });
          m.ruido(0.3, { vol: 0.07, filtro: 'lowpass', freq: 1400 });
          break;
        case 'respingo':  // bolha que estoura
          m.tom(260 * v, 0.14, { tipo: 'sine', vol: 0.1, fim: 1100 });
          m.ruido(0.05, { vol: 0.09, filtro: 'highpass', freq: 3000, atraso: 0.12 });
          [0, 1, 2].forEach((i) => gota(m, m.nota(grau(i * 2)) * 0.8, { vol: 0.04, atraso: 0.16 + i * 0.05 }));
          break;
        case 'gotinha':   // "plic"
          gota(m, 620 * v, { vol: 0.06, dur: 0.07 });
          break;
        case 'carimbo':   // folha rasgada ao meio + madeira
          bumbo(m, { vol: 0.16 });
          papel(m, { vol: 0.1, dur: 0.32, freq: 2000 });
          m.tom(220, 0.07, { tipo: 'square', vol: 0.03, fim: 120, filtro: 1200 });
          break;
        case 'traca':     // asas falhando, caindo
          for (let i = 0; i < 6; i++) m.ruido(0.03, { vol: 0.06, filtro: 'bandpass', freq: 2400 - i * 280, q: 3, atraso: i * 0.06 });
          m.tom(900 * v, 0.4, { tipo: 'triangle', vol: 0.035, fim: 160 });
          break;
        case 'corretivo': // cacos
          m.ruido(0.05, { vol: 0.08, filtro: 'highpass', freq: 5000 });
          [4, 2, 5, 1].forEach((n, i) => m.tom(m.nota(grau(n, 93)) * v, 0.16, { tipo: 'sine', vol: 0.03, atraso: i * 0.035 }));
          break;
        case 'atirador':  // murcha, vazando
          bumbo(m, { vol: 0.16 });
          m.tom(420 * v, 0.45, { tipo: 'sawtooth', vol: 0.035, fim: 70, filtro: 900 });
          gota(m, 180, { vol: 0.05, dur: 0.2, atraso: 0.18 });
          break;
        default:          // mancha: baque molhado
          bumbo(m, { vol: 0.2 });
          m.ruido(0.18, { vol: 0.05, filtro: 'lowpass', freq: 2200 * v });
          gota(m, 150 * v, { vol: 0.05, dur: 0.14, atraso: 0.04 });
      }
    },

    // atirador lança tinta: cuspe molhado / traça: zumbido de asas
    lancarTinta(m) {
      m.tom(300, 0.13, { tipo: 'sine', vol: 0.06, fim: 130 });
      m.ruido(0.06, { vol: 0.04, filtro: 'bandpass', freq: 900, q: 1.5 });
    },
    lancarTraca(m) {
      for (let i = 0; i < 4; i++) m.tom(520 + (i % 2) * 120, 0.04, { tipo: 'triangle', vol: 0.035, atraso: i * 0.04 });
    },

    // tinta na palavra: respingo + chiado do pavio / traça: duas notas trocadas de lugar
    corromper(m) {
      gota(m, 210, { vol: 0.07, dur: 0.1 });
      m.ruido(0.3, { vol: 0.035, filtro: 'highpass', freq: 6000, atraso: 0.06 });
    },
    espelhar(m) {
      m.tom(m.nota(81), 0.09, { tipo: 'triangle', vol: 0.045 });
      m.tom(m.nota(76), 0.09, { tipo: 'triangle', vol: 0.045, atraso: 0.08 });
      m.tom(m.nota(81), 0.12, { tipo: 'triangle', vol: 0.045, atraso: 0.16 });
    },
    // pavio apagado a tempo: "tsss" + nota de alívio
    desarmar(m) {
      m.ruido(0.18, { vol: 0.06, filtro: 'highpass', freq: 4200 });
      pluck(m, 76, { vol: 0.05, atraso: 0.08 });
      pluck(m, 84, { vol: 0.05, atraso: 0.15 });
    },
    // pavio acabou: estouro seco, bem diferente do borrão que encosta
    explosaoTinta(m) {
      m.ruido(0.05, { vol: 0.16, filtro: 'highpass', freq: 1800 });
      m.ruido(0.45, { vol: 0.12, filtro: 'lowpass', freq: 1100 });
      m.tom(190, 0.3, { tipo: 'square', vol: 0.06, fim: 45, filtro: 1000 });
      m.abaixar(0.5, 0.3);
      m.abafarPor(0.6);
    },

    // vida baixa: coração (tum-tum)
    coracao(m) {
      m.tom(62, 0.14, { tipo: 'sine', vol: 0.16, fim: 45 });
      m.tom(55, 0.16, { tipo: 'sine', vol: 0.12, fim: 40, atraso: 0.2 });
    },

    // vida perdida: baque grave, música abaixa e abafa
    dano(m) {
      m.tom(110, 0.35, { tipo: 'sine', vol: 0.25, fim: 38 });
      m.ruido(0.2, { vol: 0.08, filtro: 'lowpass', freq: 800 });
      m.abaixar(0.5, 0.3);
      m.abafarPor(0.6);
    },

    // sensor de ré: sempre igual, mais agudo quanto mais perto
    perigo(m, nivel = 0) { m.tom(880 + nivel * 440, 0.05, { tipo: 'square', vol: 0.02, filtro: 3000 }); },

    escudo(m) {
      m.tom(500, 0.35, { tipo: 'sine', vol: 0.08, fim: 2000 });
      m.tom(1320, 0.5, { tipo: 'sine', vol: 0.03, detune: 12, atraso: 0.05 });
      m.tom(1320, 0.5, { tipo: 'sine', vol: 0.03, detune: -12, atraso: 0.05 });
      prato(m, { vol: 0.03, dur: 0.4 });
    },

    // palavra colorida paga: arpejo pentatônico subindo
    bonus(m, id) {
      if (id === 'escudo') { // sino em quintas
        [69, 76, 81].forEach((midi, i) => {
          m.tom(m.nota(midi), 0.5, { tipo: 'sine', vol: 0.06, atraso: i * 0.09 });
          m.tom(m.nota(midi) * 2.01, 0.35, { tipo: 'sine', vol: 0.02, atraso: i * 0.09 });
        });
      } else if (id === 'vida') { // cura: acorde quente que abre
        [60, 64, 67, 72].forEach((midi, i) => m.tom(m.nota(midi), 0.6, { tipo: 'triangle', vol: 0.05, ataque: 0.08, atraso: i * 0.04 }));
        pluck(m, 88, { vol: 0.04, atraso: 0.22 });
      } else {
        [0, 2, 4, 7].forEach((n, i) => pluck(m, grau(n, 81), { vol: 0.05, atraso: i * 0.05 }));
      }
    },
    // errou a palavra colorida: o arpejo do bônus, ao contrário
    bonusPerdido(m) { [4, 2, 0].forEach((n, i) => m.tom(m.nota(grau(n, 69)), 0.12, { tipo: 'triangle', vol: 0.05, atraso: 0.05 + i * 0.07 })); },
    // TAB: rajada de teclas
    completar(m) {
      for (let i = 0; i < 5; i++) m.ruido(0.025, { vol: 0.05, filtro: 'bandpass', freq: 2600 + i * 350, q: 2.5, atraso: i * 0.028 });
      pluck(m, 81, { vol: 0.04, atraso: 0.14 });
    },
    // bônus que não pode ser usado agora
    negado(m) {
      m.tom(196, 0.07, { tipo: 'square', vol: 0.03, filtro: 900 });
      m.tom(185, 0.1, { tipo: 'square', vol: 0.03, filtro: 900, atraso: 0.09 });
    },

    onda(m) { [57, 64, 69].forEach((midi, i) => pluck(m, midi, { vol: 0.05, atraso: i * 0.07 })); },
    ondaForte(m) {
      bumbo(m, { vol: 0.22 });
      [57, 64, 69, 72].forEach((midi, i) => pluck(m, midi, { vol: 0.06, atraso: 0.05 + i * 0.06 }));
      prato(m, { vol: 0.05, dur: 0.7, atraso: 0.05 });
    },

    // capítulo: o sininho de fim de linha da máquina + o carro voltando
    capitulo(m) {
      m.tom(2093, 0.7, { tipo: 'sine', vol: 0.06 });
      m.tom(4190, 0.4, { tipo: 'sine', vol: 0.02 });
      m.ruido(0.22, { vol: 0.04, filtro: 'bandpass', freq: 1800, q: 2, atraso: 0.12 });
      pluck(m, 72, { vol: 0.05, atraso: 0.3 });
      pluck(m, 76, { vol: 0.05, atraso: 0.36 });
    },
    ondaConcluida(m) { [72, 69, 76].forEach((midi, i) => pluck(m, midi, { vol: 0.05, atraso: i * 0.08 })); },

    // contagem 3, 2, 1 e "já" (n = 0)
    contagem(m, n) {
      if (n > 0) m.tom(m.nota(57), 0.12, { tipo: 'square', vol: 0.035, filtro: 1400 });
      else [81, 88].forEach((midi) => pluck(m, midi, { vol: 0.05, dur: 0.3 }));
    },
    passoTutorial(m) { [69, 72, 76].forEach((midi, i) => pluck(m, midi, { vol: 0.045, atraso: i * 0.06 })); },
    dica(m) { m.tom(m.nota(84), 0.12, { tipo: 'sine', vol: 0.035 }); m.tom(m.nota(91), 0.18, { tipo: 'sine', vol: 0.025, atraso: 0.07 }); },

    notaS(m) {
      [60, 64, 69, 76, 81].forEach((midi, i) => pluck(m, midi + 12, { vol: 0.055, atraso: 0.05 + i * 0.04 }));
      prato(m, { vol: 0.07, dur: 0.9, atraso: 0.05 });
    },
    melhorWpm(m) { // subida rápida: "mais veloz"
      for (let i = 0; i < 7; i++) m.tom(m.nota(grau(i, 69)), 0.09, { tipo: 'triangle', vol: 0.045, atraso: 0.05 + i * 0.035 });
      prato(m, { vol: 0.03, atraso: 0.3 });
    },
    // manuscrito concluído: fanfarra
    vitoria(m) {
      [[57, 0], [64, 0.12], [69, 0.24], [72, 0.36], [76, 0.48]].forEach(([midi, t]) => pluck(m, midi, { vol: 0.07, dur: 0.3, atraso: t }));
      [69, 76, 81].forEach((midi) => m.tom(m.nota(midi), 1, { tipo: 'triangle', vol: 0.05, atraso: 0.6 }));
      prato(m, { vol: 0.07, dur: 1, atraso: 0.6 });
      for (let i = 0; i < 5; i++) papel(m, { vol: 0.03, dur: 0.1, atraso: 0.2 + i * 0.13 });
      m.abaixar(1.4, 0.35);
    },

    // relatório da onda: a nota "carimba"
    carimbo(m) {
      m.tom(90, 0.18, { tipo: 'sine', vol: 0.2, fim: 50 });
      m.ruido(0.03, { vol: 0.06, filtro: 'bandpass', freq: 1500, q: 1 });
    },

    // borrão entrando: pingo discreto no comum, assinatura curta nos especiais (no tom da música)
    chegada(m, tipo) {
      if (tipo === 'comum') { gota(m, 240 * m.variar(2), { vol: 0.025, dur: 0.09 }); return; }
      const motivos = {
        atirador:  [64, 60],
        respingo:  [76, 79, 81],
        carimbo:   [45, 45],
        traca:     [81, 79, 81, 79],
        corretivo: [72],
        grande:    [45],
      }[tipo] || [];
      motivos.forEach((midi, i) => {
        m.tom(m.nota(midi), tipo === 'corretivo' ? 0.4 : 0.09, {
          tipo: tipo === 'carimbo' ? 'square' : 'triangle', vol: 0.045, atraso: i * 0.08,
          filtro: 2500, fim: tipo === 'corretivo' ? m.nota(60) : null,
        });
      });
    },

    // fim de jogo: acorde descendo
    derrota(m) {
      [69, 64, 60, 57, 45].forEach((midi, i) => {
        m.tom(m.nota(midi), 0.4, { tipo: 'triangle', vol: 0.07, atraso: i * 0.16, filtro: 2000 });
      });
      m.abaixar(2, 0.2);
    },

    // menus: clique suave e confirmação em duas notas
    navegar(m) { m.tom(m.nota(81), 0.035, { tipo: 'sine', vol: 0.035 }); },
    confirmar(m) {
      pluck(m, 76, { vol: 0.045 });
      pluck(m, 81, { vol: 0.045, atraso: 0.06 });
    },
  });
})();
