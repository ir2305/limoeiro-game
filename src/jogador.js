// O personagem: anda, corre, pula e não atravessa paredes
import * as THREE from 'three';
import { chao } from './terreno.js';
import { bate } from './colisao.js';
import { criarPessoa, animarPessoa, suavizar, zerarSuave } from './pessoas.js';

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
    b.corpo.position.set(0, 0, 0); b.corpo.rotation.set(0.15, 0, 0); b.superior.rotation.set(0, 0, 0); zerarSuave(b);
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
    this.velAtual += (alvo - this.velAtual) * (1 - Math.exp(-dt * (alvo < this.velAtual ? 9 : 6))); // arranca e para com peso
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
      this.giro += d * (1 - Math.exp(-dt * 11));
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
    // ---------- animação de andar (procedural) ----------
    const v = this.velAtual;
    this.tempo += dt;
    // direção do passo em relação ao corpo (para andar de lado e de costas mirando)
    const sg = Math.sin(this.giro), cg = Math.cos(this.giro);
    const fLoc = len > 0.01 ? mx * sg + mz * cg : 1, lLoc = len > 0.01 ? mx * cg - mz * sg : 0;
    // passada no tamanho certo para o pé não "patinar": ~1,8 m por ciclo andando, ~3,1 m correndo
    const ciclo = v > 6 ? 3.1 : 1.8;
    const sentido = this.armado && fLoc < -0.3 ? -1 : 1;
    this.fase += dt * v / ciclo * Math.PI * 2 * sentido;
    animarPessoa(this.boneco, this.fase, v, this.noChao, this.tempo);
    const b = this.boneco;
    // inclinação pela aceleração (para a frente ao arrancar, para trás ao frear) e nas curvas
    const vxAg = len > 0.01 ? mx * v : 0, vzAg = len > 0.01 ? mz * v : 0;
    const ax = (vxAg - (this.vxAnt || 0)) / Math.max(dt, 1e-3), az = (vzAg - (this.vzAnt || 0)) / Math.max(dt, 1e-3);
    this.vxAnt = vxAg; this.vzAnt = vzAg;
    const aFrente = ax * sg + az * cg, aLado = ax * cg - az * sg;
    const giroVel = (this.giro - (this.giroAnt ?? this.giro)) / Math.max(dt, 1e-3); this.giroAnt = this.giro;
    const alvoIncl = Math.max(-0.22, Math.min(0.28, Math.atan2(aFrente, 9.8) * 0.45));
    const alvoRol = Math.max(-0.2, Math.min(0.2, -Math.atan2(v * Math.max(-6, Math.min(6, giroVel)), 9.8) * 0.35 - Math.atan2(aLado, 9.8) * 0.2));
    this.incl = (this.incl || 0) + (alvoIncl - (this.incl || 0)) * Math.min(1, dt * 6);
    this.rol = (this.rol || 0) + (alvoRol - (this.rol || 0)) * Math.min(1, dt * 6);
    if (this.noChao) { b.corpo.rotation.x += this.incl; b.corpo.rotation.z += this.rol; }
    // aterrissagem do pulo: amortece nos joelhos
    if (!this.estavaNoChao && this.noChao) this.pouso = 0.22;
    this.estavaNoChao = this.noChao;
    if (this.pouso > 0) {
      this.pouso -= dt; const k = Math.max(0, this.pouso) / 0.22;
      b.corpo.position.y -= k * 0.16; b.pernas.forEach((l) => { l.rotation.x -= k * 0.5; }); b.joelhos.forEach((j) => { j.rotation.x += k * 0.9; });
    }
    if (this.armado) {
      // de frente para onde a câmera olha; as pernas andam de lado/de costas (passo lateral)
      if (len <= 0.01) {
        let d = Math.atan2(fx, fz) - this.giro; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        this.giro += d * Math.min(1, dt * 14);
      }
      if (v > 0.3 && this.noChao) {
        const sn = Math.sin(this.fase), ladoK = Math.abs(lLoc), frenteK = Math.abs(fLoc);
        b.pernas.forEach((l, i) => { l.rotation.x *= 0.25 + frenteK * 0.75; l.rotation.z = (i ? -1 : 1) * sn * 0.28 * ladoK * Math.sign(lLoc || 1) + (i ? 1 : -1) * 0.04; });
        b.corpo.rotation.y *= 0.3; // quadril quase parado: tronco firme para mirar
      } else b.pernas.forEach((l, i) => { l.rotation.z = (i ? 1 : -1) * 0.06; }); // base firme, pés afastados
      const mira = this.pitchMira || 0;
      b.superior.rotation.set(-mira * 0.35, 0, 0); // o tronco acompanha a mira para cima/baixo
      const bm = mira * 0.65;
      // balanço da arma: passo andando, respiração parado, e o coice do tiro
      this.recuo = Math.max(0, (this.recuo || 0) - dt * 4);
      const balanco = v > 0.3 ? Math.sin(this.fase * 2) * 0.035 : Math.sin(this.tempo * 1.4) * 0.012;
      const lateral = v > 0.3 ? Math.cos(this.fase) * 0.025 : Math.cos(this.tempo * 0.9) * 0.01;
      b.bracos[0].rotation.set(-Math.PI / 2 + bm + balanco - this.recuo, lateral, 0.12);
      b.cotovelos[0].rotation.x = -this.recuo * 0.6;
      if (this.tipoArma === 'longa') { // arma grande: as duas mãos para a frente
        b.bracos[1].rotation.set(-1.5 + bm + balanco - this.recuo * 0.8, lateral, -0.8);
        b.cotovelos[1].rotation.x = -0.15;
      } else {
        b.bracos[1].rotation.set(-1.25 + bm + balanco - this.recuo * 0.8, lateral, -0.55);
        b.cotovelos[1].rotation.x = -0.5;
      }
      b.corpo.rotation.x = this.noChao ? this.incl * 0.4 : 0;
    } else {
      b.pernas.forEach((l) => { l.rotation.z = 0; });
      b.bracos[0].rotation.y = 0; b.bracos[0].rotation.z = -0.08; b.bracos[1].rotation.z = 0.08;
      if (this.golpe > 0) { // soco ou tacada: o tronco gira junto com o golpe
        const t = this.golpe / 0.3;
        b.bracos[0].rotation.x = this.tipoArma === 'corpo' ? -2.4 + (1 - t) * 2.0 : b.bracos[0].rotation.x;
        b.cotovelos[0].rotation.x = -0.2;
        if (this.tipoArma === 'corpo') b.bracos[1].rotation.x = -1.2;
        b.superior.rotation.y = (t - 0.5) * 0.6;
      }
    }
    // tudo junto fica suave: a troca entre parado, andando, correndo, mirando e no ar não dá tranco
    suavizar(b, dt, 10);
    this.modelo.position.copy(this.pos);
    this.modelo.rotation.set(0, this.giro, 0);
  }
}
