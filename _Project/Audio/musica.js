// =========================================================
// Música procedural e adaptativa (sintetizada em tempo real).
//
// Sequenciador com agendamento antecipado ("A tale of two clocks", web.dev):
// um timer de 25 ms agenda, pelo relógio do AudioContext, as notas dos
// próximos ~120 ms em semicolcheias. Assim o ritmo não engasga quando o jogo pesa.
//
// Faixas (Lá menor, Am – F – C – G, ciclos de 8 compassos com pequenas variações):
//   menu: 92 BPM, pad + baixo + arpejo lento
//   jogo: 128 BPM, camadas por INTENSIDADE (trocam só no início do compasso):
//     0  pad + baixo                         (contagem, respiro, relatório, tutorial)
//     1  + bumbo e chimbal                   (onda em andamento)
//     2  + palma e arpejo                    (combo 10+ ou perigo)
//     3  + melodia e pad "pulsando"          (combo 25+ ou onda forte)
//
// API: TTT.Musica.tocar('menu'|'jogo'), parar(fade), intensidade(n), queda()
// =========================================================
TTT.Musica = (() => {
  const A = TTT.Audio;
  const m = A.motor;

  // acordes (MIDI, voicing fechado) e fundamental do baixo de cada compasso
  const ACORDES = [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]]; // Am F C G
  const BAIXO = [45, 41, 48, 43];
  const FAIXAS = {
    menu: { bpm: 92 },
    jogo: { bpm: 128 },
  };

  let atual = null;      // faixa tocando
  let pendente = null;   // pedida antes do primeiro gesto (sem AudioContext ainda)
  let timer = null;
  let proximo = 0;       // tempo (contexto) da próxima semicolcheia
  let passo = 0;         // semicolcheia desde o início da faixa
  let alvo = 0;          // intensidade pedida pelo jogo
  let nivel = 0;         // intensidade valendo (muda no compasso)
  let saida = null;      // ganho da trilha (para os fades)
  let trocando = null;

  const semi = () => 60 / FAIXAS[atual].bpm / 4;

  function agendar(p, t) {
    const s16 = semi();
    const compasso = Math.floor(p / 16);
    const passoNoCompasso = p % 16;
    const ciclo = Math.floor(compasso / 8);
    const idx = compasso % 4;
    const acorde = ACORDES[idx];
    const raiz = BAIXO[idx];
    const opc = (extra) => ({ quando: t, barramento: saida, ...extra });

    if (passoNoCompasso === 0) nivel = atual === 'jogo' ? alvo : 0;

    // ---------- menu: calmo ----------
    if (atual === 'menu') {
      if (passoNoCompasso === 0) pad(acorde, s16 * 16, t, 0.010);
      if (passoNoCompasso === 0 || passoNoCompasso === 8) {
        m.tom(m.nota(raiz), s16 * 6, opc({ tipo: 'triangle', vol: 0.06, ataque: 0.02, filtro: 500 }));
      }
      if (passoNoCompasso % 4 === 2) {
        const ordem = [0, 1, 2, 1];
        const n = acorde[ordem[(passoNoCompasso >> 2) % 4]] + 12;
        m.tom(m.nota(n), s16 * 3, opc({ tipo: 'triangle', vol: 0.02, ataque: 0.01, filtro: 1600 }));
      }
      return;
    }

    // ---------- jogo ----------
    // pad: nota longa; no nível 3 "pulsa" a cada tempo (efeito sidechain)
    if (nivel >= 3) {
      if (passoNoCompasso % 4 === 0) pad(acorde, s16 * 3.8, t, 0.012, 0.09);
    } else if (passoNoCompasso === 0) {
      pad(acorde, s16 * 16, t, 0.011);
    }

    // baixo: mais movimentado com a onda rolando; nota de passagem no fim de alguns ciclos
    const passosBaixo = nivel >= 1 ? [0, 3, 6, 8, 11, 14] : [0, 8];
    if (passosBaixo.includes(passoNoCompasso)) {
      let n = raiz;
      if (passoNoCompasso === 14 && idx === 3 && ciclo % 2 === 1) n = BAIXO[0] + 2; // passagem
      m.tom(m.nota(n), s16 * 2.2, opc({ tipo: 'triangle', vol: 0.08, ataque: 0.005, filtro: 450 }));
      m.tom(m.nota(n), s16 * 2.2, opc({ tipo: 'sine', vol: 0.06, ataque: 0.005 }));
    }

    if (nivel >= 1) {
      if (passoNoCompasso % 4 === 0) {                     // bumbo
        m.tom(150, 0.2, opc({ vol: 0.2, fim: 42 }));
      }
      if (passoNoCompasso % 4 === 2) {                     // chimbal aberto no contratempo
        m.ruido(0.07, opc({ vol: 0.03, filtro: 'highpass', freq: 7000, q: 0.7 }));
      }
    }

    if (nivel >= 2) {
      if (passoNoCompasso === 4 || passoNoCompasso === 12) { // palma
        m.ruido(0.13, opc({ vol: 0.06, filtro: 'bandpass', freq: 1500, q: 0.8 }));
      }
      if (passoNoCompasso % 2 === 1) {                     // chimbal fechado
        m.ruido(0.025, opc({ vol: 0.012, filtro: 'highpass', freq: 9000 }));
      }
      if (passoNoCompasso % 2 === 0) {                     // arpejo (sobe ou sobe-desce, alterna por ciclo)
        const ordem = ciclo % 2 ? [0, 1, 2, 1] : [0, 1, 2, 0];
        const n = acorde[ordem[(passoNoCompasso >> 1) % 4]] + 12 + (passoNoCompasso >= 8 ? 12 : 0);
        m.tom(m.nota(n), s16 * 1.6, opc({ tipo: 'triangle', vol: 0.025, ataque: 0.004, filtro: 2600 }));
      }
    }

    if (nivel >= 3) {                                      // melodia simples sobre o acorde
      const motivo = { 0: 2, 3: 1, 6: 0, 10: 1, 12: 2 };
      if (motivo[passoNoCompasso] != null) {
        const n = acorde[motivo[passoNoCompasso]] + 12;
        m.tom(m.nota(n), s16 * 2.5, opc({ tipo: 'square', vol: 0.014, ataque: 0.01, filtro: 1900 }));
      }
    }
  }

  // pad: duas serras desafinadas por nota, filtradas, ataque lento
  function pad(acorde, dur, t, vol, ataque = 0.25) {
    for (const n of acorde) {
      for (const detune of [-7, 7]) {
        m.tom(m.nota(n), dur, { quando: t, barramento: saida, tipo: 'sawtooth', vol, ataque, filtro: 900, detune });
      }
    }
  }

  function tick() {
    const ctx = m.ctx;
    if (!ctx || !atual) return;
    // contexto parado (aba escondida) ou atrasado: recomeça a grade a partir de agora
    if (proximo < ctx.currentTime - 0.25) proximo = ctx.currentTime + 0.05;
    try {
      while (proximo < ctx.currentTime + 0.12) {
        agendar(passo, proximo);
        proximo += semi();
        passo++;
      }
    } catch (e) {
      console.warn('[música] erro no sequenciador:', e);
      clearInterval(timer);
      timer = null;
    }
  }

  function iniciar(id) {
    const ctx = m.ctx;
    atual = id;
    passo = 0;
    nivel = 0;
    proximo = ctx.currentTime + 0.08;
    saida.gain.cancelScheduledValues(ctx.currentTime);
    saida.gain.setValueAtTime(0.0001, ctx.currentTime);
    saida.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.8);
    clearInterval(timer);
    timer = setInterval(tick, 25);
    tick();
  }

  function tocar(id) {
    if (!FAIXAS[id]) return;
    if (!m.ctx) { pendente = id; return; }
    if (atual === id && timer && !trocando) return;
    clearTimeout(trocando);
    trocando = null;
    if (!timer) { iniciar(id); return; }
    // crossfade: a faixa atual some e a nova entra
    const ctx = m.ctx;
    saida.gain.cancelScheduledValues(ctx.currentTime);
    saida.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    trocando = setTimeout(() => { trocando = null; iniciar(id); }, 450);
  }

  function parar(fade = 0.5) {
    pendente = null;
    if (!m.ctx || !timer) { atual = null; return; }
    const ctx = m.ctx;
    clearTimeout(trocando);
    saida.gain.cancelScheduledValues(ctx.currentTime);
    saida.gain.setTargetAtTime(0.0001, ctx.currentTime, fade / 4);
    trocando = setTimeout(() => {
      trocando = null;
      clearInterval(timer);
      timer = null;
      atual = null;
    }, fade * 1000);
  }

  A.aoIniciar((ctx) => {
    saida = ctx.createGain();
    saida.gain.value = 0.0001;
    saida.connect(m.no.musica);
    if (pendente) { const id = pendente; pendente = null; iniciar(id); }
  });

  return {
    tocar,
    parar,
    queda() { parar(1.5); }, // derrota: a música some
    intensidade(n) { alvo = Math.max(0, Math.min(3, n)); },
    get faixa() { return atual; },
    get nivel() { return nivel; },
  };
})();
