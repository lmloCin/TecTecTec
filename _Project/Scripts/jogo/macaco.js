// =========================================================
// Animador do macaco: mãos, corpo, rosto e máquina em movimento contínuo.
// As poses ficam em _Project/Animations/macaco.js; quem desenha é sprites.js.
// Uso: macaco.teclar(), macaco.palavra(), macaco.tocar('dano'), macaco.atualizar(dt, {...})
// =========================================================
(() => {
  const MAO_X = 5;        // mãos sobre o teclado
  const MAO_ALTA = 0.3;
  const CURSO = 2.6;      // quanto a mão desce para bater na tecla

  class Macaco {
    constructor() {
      const M = TTT.Mola;
      this.maos = [
        { x: new M(-MAO_X), y: new M(MAO_ALTA) },
        { x: new M(MAO_X), y: new M(MAO_ALTA) },
      ];
      this.corpo = {
        x: new M(0, 500, 16), y: new M(0, 380, 18),
        sx: new M(1, 420, 14), sy: new M(1, 420, 14),
      };
      this.maquina = new M(0, 700, 22);   // tranco da máquina
      this.rolo = new M(0, 260, 20);      // o carro anda a cada letra e volta no fim da palavra
      this.olhar = { x: new M(0, 160, 24), y: new M(0, 160, 24) };
      this.golpes = [0, 0];
      this.lado = 0;
      this.teclaAtiva = null;             // { r, k, tempo }
      this.anim = null;
      this.tempo = 0;
      this.tempoAnim = 0;
      this.piscada = 0;
      this.proximaPiscada = 2;
      this.tremor = 0;
      this.vidaBaixa = false;
      this.folhas = [];
      this.faiscas = [];
      this.emissao = 0;
    }

    // ---------------- gatilhos ----------------
    teclar() {
      this.lado ^= 1;
      this.golpes[this.lado] = 1;
      this.maquina.vel += 10;
      this.rolo.alvo = Math.max(-2, this.rolo.alvo - 0.35);
      // tecla que afunda: do lado da mão que bateu (as colunas andam de 2 em 2)
      const r = Math.floor(Math.random() * 3);
      const n = Math.ceil((24 - r * 2) / 2);
      const coluna = Math.floor((Math.random() + this.lado) * n / 2);
      this.teclaAtiva = { r, k: 3 + r + coluna * 2, tempo: 0.09 };
    }

    // palavra fechada: o carro volta e a máquina dá um tranco maior
    palavra() {
      this.teclar();
      this.rolo.alvo = 0;
      this.rolo.vel += 30;
      this.maquina.vel += 12;
    }

    tocar(nome) {
      const def = TTT.ANIMACOES.macaco[nome];
      if (!def || (this.anim && def.prioridade < this.anim.prioridade)) return;
      this.anim = def;
      this.tempoAnim = 0;
      for (const [eixo, forca] of Object.entries(def.impulso || {})) this.corpo[eixo].vel += forca;
      for (let i = 0; i < (def.folhas || 0); i++) {
        this.folhas.push({
          x: Math.random() * 12 - 6, y: -10, vx: Math.random() * 60 - 30, vy: -45 - Math.random() * 40,
          giro: Math.random() * 6, vg: 4 + Math.random() * 6,
        });
      }
    }

    // ---------------- quadro ----------------
    // contexto: { olhar: { x, y } de -1 a 1 (ou null), vidaBaixa, tremor (multiplicador) }
    atualizar(dt, contexto = {}) {
      this.tempo += dt;
      this.vidaBaixa = !!contexto.vidaBaixa;
      if (this.anim && (this.tempoAnim += dt) >= this.anim.dur) this.anim = null;
      const a = this.anim;

      // mãos: na pose da animação ou batendo nas teclas
      this.maos.forEach((m, i) => {
        this.golpes[i] = Math.max(0, this.golpes[i] - dt * 9);
        const pose = a && (i ? a.maoD : a.maoE);
        m.x.alvo = pose ? pose[0] : (i ? MAO_X : -MAO_X);
        m.y.alvo = pose ? pose[1] : MAO_ALTA + (this.golpes[i] > 0 ? CURSO : 0);
        // bater na tecla é seco; ir para uma pose é mais solto
        m.y.rigidez = pose ? 420 : 1500;
        m.y.atrito = pose ? 24 : 55;
        m.x.atualizar(dt);
        m.y.atualizar(dt);
      });

      // corpo: pose + respiração + pulinhos
      const p = a?.corpo || {};
      const respira = Math.sin(this.tempo * (this.vidaBaixa ? 7 : 2.4)) * 0.025;
      const pulo = a?.pulo ? -Math.abs(Math.sin(this.tempoAnim * Math.PI * a.pulo.hz)) * a.pulo.altura : 0;
      this.corpo.x.alvo = p.x || 0;
      this.corpo.y.alvo = (p.y || 0) + pulo;
      this.corpo.sx.alvo = (p.sx || 1) - respira * 0.5;
      this.corpo.sy.alvo = (p.sy || 1) + respira;
      for (const mola of Object.values(this.corpo)) mola.atualizar(dt);
      this.maquina.atualizar(dt);
      this.rolo.atualizar(dt);

      const resta = a?.tremer ? 1 - this.tempoAnim / a.dur : 0;
      this.tremor = Math.max(resta * (a?.tremer || 0), this.vidaBaixa ? 0.15 : 0) * (contexto.tremor ?? 1);

      // olhar e piscadas
      this.olhar.x.alvo = contexto.olhar?.x || 0;
      this.olhar.y.alvo = contexto.olhar?.y || 0;
      this.olhar.x.atualizar(dt);
      this.olhar.y.atualizar(dt);
      this.piscada = Math.max(0, this.piscada - dt);
      if ((this.proximaPiscada -= dt) <= 0) {
        this.piscada = 0.12;
        this.proximaPiscada = 1.8 + Math.random() * 3;
      }

      if (this.teclaAtiva && (this.teclaAtiva.tempo -= dt) <= 0) this.teclaAtiva = null;
      this._efeitos(dt, a);
    }

    // faíscas (cura, escudo), suor (vida baixa) e folhas (vitória)
    _efeitos(dt, a) {
      this.emissao += dt;
      const suor = !a?.brilho && this.vidaBaixa;
      if ((a?.brilho && this.emissao > 0.05) || (suor && this.emissao > 0.5)) {
        this.emissao = 0;
        const lado = Math.random() < 0.5 ? -1 : 1;
        this.faiscas.push(suor
          ? { x: lado * 8, y: -14, vx: lado * 5, vy: 8, vida: 0.6, cor: 'azulClaro' }
          : { x: lado * (4 + Math.random() * 7), y: -3 - Math.random() * 8, vx: 0, vy: -14, vida: 0.6, cor: a.brilho });
      }
      for (const f of this.faiscas) { f.x += f.vx * dt; f.y += f.vy * dt; f.vida -= dt; }
      this.faiscas = this.faiscas.filter((f) => f.vida > 0);
      for (const f of this.folhas) {
        f.vy += 70 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.giro += f.vg * dt;
      }
      this.folhas = this.folhas.filter((f) => f.y < 40);
    }

    get olhos() {
      if (this.anim?.olhos) return this.anim.olhos;
      return this.piscada > 0 ? 'fechados' : 'abertos';
    }

    get boca() { return this.anim?.boca || 'neutra'; }
  }

  TTT.Macaco = Macaco;
})();
