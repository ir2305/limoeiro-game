// O personagem: anda, corre, pula e não atravessa paredes
import * as THREE from 'three';
import { chao } from './terreno.js';
import { bate } from './colisao.js';
import { criarPessoa, animarPessoa } from './pessoas.js';

export class Jogador {
  constructor(cena) {
    this.pos = new THREE.Vector3(6, 0, -30);
    this.vy = 0;
    this.noChao = true;
    this.giro = Math.PI;
    this.fase = 0;
    this.velAtual = 0;
    this.modelo = this.criarModelo();
    cena.add(this.modelo);
    this.pos.y = chao(this.pos.x, this.pos.z).h;
  }

  criarModelo() {
    // camisa verde com faixa amarela, bermuda azul, boné branco
    this.boneco = criarPessoa({ pele: '#b5794a', camisa: '#1f8a45', faixa: '#f2c230', calca: '#283b73', bermuda: true, estilo: 'bone', bone: '#f4f4f2', sapato: '#f2f2f2', detalhado: true, logo: '#1f8a45', corCabelo: '#1b1410' });
    this.pernas = this.boneco.pernas; this.bracos = this.boneco.bracos;
    this.tempo = 0;
    return this.boneco.grupo;
  }

  podeIr(x, z, yAtual) {
    const c = chao(x, z);
    if (!c.ok) return false;
    if (c.h - yAtual > 1.0) return false; // degrau muito alto
    if (bate(x, z, 0.4)) return false;
    return !(this.extraBate && this.extraBate(x, z));
  }

  // pose sentado na moto ou bicicleta
  montar(v) {
    const [x, z] = v.ponto(0, v.tipo === 'moto' ? -0.3 : -0.3);
    this.modelo.position.set(x, v.pos.y + (v.tipo === 'moto' ? 0.28 : 0.2), z);
    this.modelo.rotation.copy(v.modelo.rotation);
    const b = this.boneco;
    b.corpo.position.y = 0; b.corpo.rotation.x = 0.15;
    b.pernas.forEach((p, i) => { p.rotation.x = -1.35 + (v.tipo === 'bicicleta' ? Math.sin(this.fase + i * Math.PI) * 0.45 : 0); });
    b.joelhos.forEach((j, i) => { j.rotation.x = 1.45 + (v.tipo === 'bicicleta' ? Math.cos(this.fase + i * Math.PI) * 0.35 : 0); });
    b.bracos.forEach((k) => { k.rotation.x = -1.05; });
    b.cotovelos.forEach((c) => { c.rotation.x = -0.35; });
    if (v.tipo === 'bicicleta') this.fase += v.vel * 0.016 * 1.5;
    this.pos.set(v.pos.x, v.pos.y, v.pos.z);
  }

  atualizar(dt, ent, yawCam) {
    const fx = -Math.sin(yawCam), fz = -Math.cos(yawCam); // para frente (para onde a câmera olha)
    const rx = Math.cos(yawCam), rz = -Math.sin(yawCam); // para a direita
    let mx = fx * ent.frente + rx * ent.lado, mz = fz * ent.frente + rz * ent.lado;
    const len = Math.hypot(mx, mz);
    const correndo = ent.correr;
    const alvo = len > 0.01 ? (this.armado ? 4.2 : correndo ? 10 : 5) : 0;
    this.velAtual += (alvo - this.velAtual) * Math.min(1, dt * 10);
    if (len > 0.01) {
      mx /= len; mz /= len;
      const passo = this.velAtual * dt;
      const nx = this.pos.x + mx * passo, nz = this.pos.z + mz * passo;
      if (this.podeIr(nx, this.pos.z, this.pos.y)) this.pos.x = nx;
      if (this.podeIr(this.pos.x, nz, this.pos.y)) this.pos.z = nz;
      const alvoGiro = this.armado ? Math.atan2(fx, fz) : Math.atan2(mx, mz);
      let d = alvoGiro - this.giro;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.giro += d * Math.min(1, dt * 12);
    }
    // pulo e gravidade
    const solo = chao(this.pos.x, this.pos.z).h;
    if (ent.pular && this.noChao) { this.vy = 7.5; this.noChao = false; }
    this.vy -= 22 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= solo) {
      this.pos.y = solo; this.vy = 0; this.noChao = true;
    } else if (this.noChao && this.pos.y - solo < 0.6) {
      this.pos.y = solo; this.vy = 0; // desce ladeira grudado no chão
    } else this.noChao = false;
    // animação de andar
    const v = this.velAtual;
    this.tempo += dt;
    this.fase += dt * (v > 6 ? v * 1.25 : v * 1.9);
    animarPessoa(this.boneco, this.fase, v, this.noChao, this.tempo);
    const b = this.boneco;
    if (this.armado) {
      // de frente para onde a câmera olha, braço esticado mirando
      if (len <= 0.01) {
        let d = Math.atan2(fx, fz) - this.giro; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        this.giro += d * Math.min(1, dt * 14);
      }
      const mira = this.pitchMira || 0;
      b.bracos[0].rotation.set(-Math.PI / 2 + mira, 0, 0.12);
      b.cotovelos[0].rotation.x = 0;
      if (this.tipoArma === 'longa') { // arma grande: as duas mãos para a frente
        b.bracos[1].rotation.set(-1.5 + mira, 0, -0.8);
        b.cotovelos[1].rotation.x = -0.15;
      } else {
        b.bracos[1].rotation.set(-1.25 + mira, 0, -0.55);
        b.cotovelos[1].rotation.x = -0.5;
      }
      b.corpo.rotation.x = 0;
    } else {
      b.bracos[0].rotation.y = 0; b.bracos[0].rotation.z = -0.08; b.bracos[1].rotation.z = 0.08;
      if (this.golpe > 0) { // soco ou tacada
        const t = this.golpe / 0.3;
        b.bracos[0].rotation.x = this.tipoArma === 'corpo' ? -2.4 + (1 - t) * 2.0 : b.bracos[0].rotation.x;
        b.cotovelos[0].rotation.x = -0.2;
        if (this.tipoArma === 'corpo') b.bracos[1].rotation.x = -1.2;
      }
    }
    this.modelo.position.copy(this.pos);
    this.modelo.rotation.set(0, this.giro, 0);
  }
}
