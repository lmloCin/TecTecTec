// =========================================================
// Entidades do jogo
//  Inimigo   -> borrão de tinta que desce até o macaco (tem vida). Tipos:
//               comum, atirador (lança gotas), respingo (estoura em gotinhas),
//               gotinha, carimbo (camadas que absorvem tiros), traca (espelha
//               palavras da página) e corretivo (esconde o texto à frente)
//  Tiro      -> palavra certa disparada pelo macaco (causa dano)
//  Gota      -> tinta lançada por um atirador (corrompe uma palavra da página)
//               ou traça lançada por uma traça (espelha uma palavra)
//  Particula -> efeito visual de explosão
// =========================================================
(() => {
  class Inimigo {
    constructor({ x, y, vel, vida, tipo = 'comum', camadas = 0, raio = null }) {
      this.x = x;
      this.y = y;
      this.vel = vel;
      this.vida = vida;
      this.vidaMax = vida;
      this.tipo = tipo;
      this.camadas = camadas;        // carimbo: cada tiro tira uma camada antes da vida
      this.camadasMax = camadas;
      this.tirosAbsorvidos = 0;      // tiros a caminho que só vão gastar camada
      this.vivo = true;
      this.recuo = 0;
      this.flash = 0;            // pisca branco ao levar dano
      this.danoPendente = 0;     // dano dos tiros a caminho (evita mirar à toa)
      this.tempoTiro = 2 + Math.random() * 2;
      this.semente = Math.random() * 10;
      this.raio = raio ?? Math.min(28, 12 + Math.round(vida * 0.6));
    }

    get atirador() { return this.tipo === 'atirador'; }   // lança gotas que corrompem palavras
    get lancador() { return this.tipo === 'atirador' || this.tipo === 'traca'; }

    get meiaLargura() { return this.raio; }

    // cada tiro empurra o inimigo para trás (feedback)
    empurrar(forca) {
      this.recuo = Math.min(this.recuo + 12 + forca * 3, 90);
      this.flash = 0.08;
    }

    // area = { largura, margem, topo }: limites da tela que o recuo não pode ultrapassar
    atualizar(dt, destinoX, destinoY, area) {
      const dx = destinoX - this.x;
      const dy = destinoY - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      const v = this.vel - this.recuo * 3;
      let x = this.x + (dx / dist) * v * dt;
      let y = this.y + (dy / dist) * v * dt;

      // Andando para trás (recuo), o inimigo não sai da tela. Se ele ainda está
      // entrando (parte fora), o recuo só não o empurra mais para fora.
      if (v < 0 && area) {
        const xMin = area.margem + this.meiaLargura;
        const xMax = area.largura - area.margem - this.meiaLargura;
        x = Math.min(Math.max(x, Math.min(this.x, xMin)), Math.max(this.x, xMax));
        y = Math.max(y, Math.min(this.y, area.topo));
      }

      this.x = x;
      this.y = y;
      this.recuo = Math.max(0, this.recuo - 120 * dt);
      this.flash = Math.max(0, this.flash - dt);
    }
  }

  class Tiro {
    constructor(x, y, alvo, palavra, dano) {
      this.x = x;
      this.y = y;
      this.alvo = alvo;
      this.palavra = palavra;
      this.dano = dano;
      this.vivo = true;
    }

    // retorna true quando chega no alvo
    atualizar(dt) {
      const dx = this.alvo.x - this.x;
      const dy = this.alvo.y - this.y;
      const dist = Math.hypot(dx, dy);
      const passo = 900 * dt;
      if (dist <= passo + 4) {
        this.vivo = false;
        return true;
      }
      this.x += (dx / dist) * passo;
      this.y += (dy / dist) * passo;
      return false;
    }
  }

  // Voa até a posição (na tela) de uma palavra da página.
  // A posição é lida a cada quadro porque a página rola.
  class Gota {
    // efeito: 'corromper' | 'espelhar'
    constructor(x, y, palavra, vel, efeito = 'corromper') {
      this.x = x;
      this.y = y;
      this.palavra = palavra;
      this.vel = vel;
      this.efeito = efeito;
      this.vivo = true;
    }

    // destino = { x, y }; retorna true quando chega
    atualizar(dt, destino) {
      const dx = destino.x - this.x;
      const dy = destino.y - this.y;
      const dist = Math.hypot(dx, dy);
      const passo = this.vel * dt;
      if (dist <= passo + 4) {
        this.vivo = false;
        return true;
      }
      this.x += (dx / dist) * passo;
      this.y += (dy / dist) * passo;
      return false;
    }
  }

  class Particula {
    constructor(x, y, cor) {
      const angulo = Math.random() * Math.PI * 2;
      const vel = 60 + Math.random() * 220;
      this.x = x;
      this.y = y;
      this.vx = Math.cos(angulo) * vel;
      this.vy = Math.sin(angulo) * vel;
      this.vida = 0.4 + Math.random() * 0.5;
      this.cor = cor;
      this.tam = Math.random() < 0.5 ? 4 : 6;
    }

    atualizar(dt) {
      this.vy += 300 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vida -= dt;
    }
  }

  TTT.Inimigo = Inimigo;
  TTT.Tiro = Tiro;
  TTT.Gota = Gota;
  TTT.Particula = Particula;
})();
