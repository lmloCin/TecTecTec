// =========================================================
// Motor de áudio (WebAudio, tudo sintetizado: sem arquivos).
//
// Mixer:  efeitos ─┐
//         música ──┴─(passa-baixa "abafar")─(ducking)─> master -> compressor -> saída
//
// O AudioContext só pode nascer após um gesto do usuário (regra de autoplay),
// por isso main.js chama garantir() em cliques/teclas. Quem precisa do
// contexto pronto (a música) se inscreve em aoIniciar().
//
// Efeitos sonoros: _Project/Audio/efeitos.js   Música: _Project/Audio/musica.js
// =========================================================
TTT.Audio = (() => {
  let ctx = null;
  let ligado = TTT.Armazenamento.ler('som', true);
  const volumes = { musica: 0.8, efeitos: 1, ...TTT.Armazenamento.ler('volumes', {}) };
  const ouvintes = [];
  const no = {}; // nós do mixer

  function criarMixer() {
    no.compressor = ctx.createDynamicsCompressor();
    no.compressor.threshold.value = -14;
    no.compressor.knee.value = 12;
    no.compressor.ratio.value = 4;
    no.compressor.attack.value = 0.003;
    no.compressor.release.value = 0.2;
    no.compressor.connect(ctx.destination);

    no.master = ctx.createGain();
    no.master.gain.value = ligado ? 0.9 : 0;
    no.master.connect(no.compressor);

    no.efeitos = ctx.createGain();
    no.efeitos.gain.value = volumes.efeitos;
    no.efeitos.connect(no.master);

    no.musica = ctx.createGain();
    no.musica.gain.value = volumes.musica;
    no.filtroMusica = ctx.createBiquadFilter();
    no.filtroMusica.type = 'lowpass';
    no.filtroMusica.frequency.value = 18000;
    no.duck = ctx.createGain();
    // sem encadear connect(): no Safari antigo connect() não devolve o nó
    no.musica.connect(no.filtroMusica);
    no.filtroMusica.connect(no.duck);
    no.duck.connect(no.master);

    // ruído branco em cache (um buffer só para todos os efeitos)
    const n = ctx.sampleRate;
    no.ruido = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = no.ruido.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }

  // diagnóstico: no ?debug, o console mostra o estado do áudio
  const avisar = (...msg) => { if (TTT.DEBUG) console.info('[áudio]', ...msg); };
  let erroAvisado = false;
  let ultimoErro = null;
  let tocados = 0;
  function falhou(e) {
    ultimoErro = e;
    if (erroAvisado) return;
    erroAvisado = true;
    console.warn('[áudio] erro ao tocar som (o jogo continua):', e);
  }

  // Precisa rodar DENTRO de um gesto (clique, toque, tecla): cria o contexto,
  // retoma-o e toca um buffer mudo (o "destravamento" que o Safari/iOS exige).
  function garantir() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { avisar('WebAudio indisponível neste navegador'); return; }
        ctx = new AC({ latencyHint: 'interactive' });
        ctx.onstatechange = () => avisar('estado:', ctx.state);
        criarMixer();
        avisar('contexto criado, estado:', ctx.state, 'taxa:', ctx.sampleRate);
        for (const fn of ouvintes) fn(ctx);
      }
      // 'suspended' ou 'interrupted' (Safari): retoma dentro do gesto
      if (ctx.state !== 'running') {
        const p = ctx.resume();
        if (p && p.catch) p.catch((e) => { ultimoErro = e; avisar('resume recusado:', e); });
        const mudo = ctx.createBufferSource();
        mudo.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        mudo.connect(ctx.destination);
        mudo.start(0);
      }
    } catch (e) {
      falhou(e);
    }
  }

  // destrava no primeiro gesto de qualquer tipo (antes de qualquer outro handler)
  for (const tipo of ['pointerdown', 'mousedown', 'touchend', 'keydown', 'click']) {
    window.addEventListener(tipo, garantir, { capture: true, passive: true });
  }

  const destino = (barramento) => (barramento && typeof barramento === 'object' ? barramento : no[barramento || 'efeitos']);

  // Nota com envelope (ataque curto = sem estalo) e queda exponencial.
  // quando: tempo absoluto do contexto (música); atraso: relativo a agora (efeitos)
  function tom(freq, dur, {
    tipo = 'sine', vol = 0.1, ataque = 0.003, fim = null, atraso = 0, quando = null,
    filtro = null, detune = 0, barramento = 'efeitos',
  } = {}) {
    if (!ctx || !ligado) return;
    const t = quando ?? ctx.currentTime + atraso;
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    if (detune) osc.detune.setValueAtTime(detune, t);
    if (fim) osc.frequency.exponentialRampToValueAtTime(fim, t + dur);
    ganho.gain.setValueAtTime(0.0001, t);
    ganho.gain.linearRampToValueAtTime(vol, t + Math.min(ataque, dur * 0.5));
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(ganho);
    let saida = ganho;
    if (filtro) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filtro;
      ganho.connect(f);
      saida = f;
    }
    saida.connect(destino(barramento));
    osc.start(t);
    osc.stop(t + dur + 0.05);
    tocados++;
  }

  // Ruído filtrado (clique, chimbal, prato, palma)
  function ruido(dur, {
    vol = 0.1, filtro = 'bandpass', freq = 2000, q = 1, atraso = 0, quando = null, barramento = 'efeitos',
  } = {}) {
    if (!ctx || !ligado) return;
    const t = quando ?? ctx.currentTime + atraso;
    const fonte = ctx.createBufferSource();
    fonte.buffer = no.ruido;
    const f = ctx.createBiquadFilter();
    f.type = filtro;
    f.frequency.value = freq;
    f.Q.value = q;
    const ganho = ctx.createGain();
    ganho.gain.setValueAtTime(vol, t);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    fonte.connect(f);
    f.connect(ganho);
    ganho.connect(destino(barramento));
    fonte.start(t, Math.random() * 0.5);
    fonte.stop(t + dur + 0.05);
  }

  const nota = (midi) => 440 * 2 ** ((midi - 69) / 12);
  // fator aleatório de até ±"semitons" (para sons que tocam muito: evita cansar)
  const variar = (semitons) => 2 ** (((Math.random() * 2 - 1) * semitons) / 12);

  // música abafada (pausa, dano): passa-baixa com rampa suave
  function abafar(sim, rampa = 0.15) {
    if (!ctx) return;
    no.filtroMusica.frequency.setTargetAtTime(sim ? 500 : 18000, ctx.currentTime, rampa);
  }

  // abafa só por um instante (golpe)
  function abafarPor(seg) {
    if (!ctx) return;
    const f = no.filtroMusica.frequency;
    const agora = ctx.currentTime;
    f.cancelScheduledValues(agora);
    f.setTargetAtTime(420, agora, 0.02);
    f.setTargetAtTime(18000, agora + seg, 0.15);
  }

  // ducking: a música abaixa por um instante para o efeito importante aparecer
  function abaixar(seg = 0.4, nivel = 0.35) {
    if (!ctx) return;
    const g = no.duck.gain;
    const agora = ctx.currentTime;
    g.cancelScheduledValues(agora);
    g.setTargetAtTime(nivel, agora, 0.02);
    g.setTargetAtTime(1, agora + seg, 0.2);
  }

  function definirVolume(qual, valor) {
    volumes[qual] = valor;
    TTT.Armazenamento.gravar('volumes', { musica: volumes.musica, efeitos: volumes.efeitos });
    if (ctx) no[qual].gain.setTargetAtTime(valor, ctx.currentTime, 0.05);
  }

  // aba escondida: suspende o áudio (o timer da música fica lento em segundo plano)
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });

  const motor = {
    tom, ruido, nota, variar, abafar, abafarPor, abaixar,
    get ctx() { return ctx; },
    get agora() { return ctx ? ctx.currentTime : 0; },
    no,
  };

  const api = {
    garantir,
    motor,
    abafar,
    aoIniciar(fn) { if (ctx) fn(ctx); else ouvintes.push(fn); },
    get ligado() { return ligado; },
    // para diagnosticar no console: TTT.Audio.estado / TTT.Audio.diagnostico()
    get estado() { return ctx ? ctx.state : 'sem contexto (falta um clique/tecla)'; },
    // bipe cru: oscilador direto na saída, sem passar pelo mixer do jogo
    bipeDireto() {
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = 660;
        g.gain.value = 0.2;
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } catch (e) { falhou(e); }
    },
    // valores do mixer (para ver se algo zerou o volume)
    mixer() {
      if (!ctx) return '';
      const v = (n) => Math.round(no[n].gain.value * 100);
      return `MASTER ${v('master')} · EFEITOS ${v('efeitos')} · MÚSICA ${v('musica')} · DUCK ${v('duck')} · FILTRO ${Math.round(no.filtroMusica.frequency.value)}`;
    },
    diagnostico() {
      const partes = [`ESTADO: ${ctx ? ctx.state.toUpperCase() : 'SEM CONTEXTO'}`];
      if (ctx) partes.push(`${ctx.sampleRate} HZ`, `${tocados} SONS`);
      if (!ligado) partes.push('SOM DESLIGADO');
      if (ultimoErro) partes.push(`ERRO: ${String(ultimoErro.name || ultimoErro).toUpperCase()} ${String(ultimoErro.message || '').slice(0, 60)}`);
      return partes.join(' · ');
    },
    set ligado(valor) {
      ligado = valor;
      TTT.Armazenamento.gravar('som', valor);
      if (ctx) no.master.gain.setTargetAtTime(valor ? 0.9 : 0, ctx.currentTime, 0.05);
    },
    volume(qual) { return volumes[qual]; },
    definirVolume,

    // Cada efeito registrado vira um método: registrar({ tecla(s) {...} }) -> TTT.Audio.tecla()
    // Argumentos extras chegam depois do motor: acerto(s, combo) -> TTT.Audio.acerto(12)
    registrar(efeitos) {
      for (const [nome, tocar] of Object.entries(efeitos)) {
        api[nome] = (...args) => {
          if (!ctx || !ligado) return;
          try { tocar(motor, ...args); } catch (e) { falhou(e); } // som nunca derruba o jogo
        };
      }
    },
  };
  return api;
})();
