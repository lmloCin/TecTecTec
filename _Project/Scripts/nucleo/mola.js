// =========================================================
// Mola: aproxima um valor do alvo com aceleração, um leve excesso e acomodação.
// rigidez maior = mais rápida; atrito maior = menos balanço.
// =========================================================
TTT.Mola = class {
  constructor(valor = 0, rigidez = 420, atrito = 24) {
    this.valor = valor;
    this.alvo = valor;
    this.vel = 0;
    this.rigidez = rigidez;
    this.atrito = atrito;
  }

  // passos curtos: estável mesmo quando um quadro demora
  atualizar(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vel += ((this.alvo - this.valor) * this.rigidez - this.vel * this.atrito) * h;
      this.valor += this.vel * h;
    }
    return this.valor;
  }
};
