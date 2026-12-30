// O personagem: anda, corre, pula e não atravessa paredes
import { curto } from './util.js';
import { pernas } from './corpo.js';
import * as THREE from 'three';
import { chao } from './terreno.js';
import { bate } from './colisao.js';
import { agachar, fundura, planejar, poseAr, momento, poseMao, poseMuro, poseNado, roteiro } from './acrobacia.js';
import { criarPessoa, animarPessoa, suavizar, zerarSuave, USAR3D } from './pessoas.js';
import { M3D, criarPessoa3D, locomocao3D, locomocaoArmada3D } from './pessoas3d.js';
import { RB, JOGADOR_RB, criarPessoaRB, locomocaoRB, montarRB, sentarCarroRB, fotoPose, misturarPose, passarPerna, maosEm, corpoMole, atirarMontado } from './rocketbox.js';

const _qW = new THREE.Quaternion(), _qD = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3();
const _da = new THREE.Vector3(), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3(), _mb = new THREE.Matrix4();
const _om = new THREE.Vector3(), _mp = new THREE.Vector3(), _fw = new THREE.Vector3(), _ri = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0);

const MEIOPI = Math.PI / 2;
export class Jogador {
  constructor(cena, corpo) { // corpo: outro boneco (o amigo do jogar junto)
    this.corpoRB = corpo;
    this.pos = new THREE.Vector3(-66, 0, -4);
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
    // boneco antigo (usado em cima da moto/bicicleta) e o boneco 3D animado (a pé)
    this.boneco = criarPessoa({ simples: true, pele: '#b5794a', camisa: '#1f8a45', faixa: '#f2c230', calca: '#283b73', bermuda: true, estilo: 'bone', bone: '#f4f4f2', sapato: '#f2f2f2', detalhado: true, logo: '#1f8a45', corCabelo: '#1b1410' });
    this.pernas = this.boneco.pernas; this.bracos = this.boneco.bracos;
    this.tempo = 0;
    const g = new THREE.Group();
    g.add(this.boneco.grupo);
    if ((RB.pronto || M3D.pronto) && USAR3D.ligado) {
      this.boneco3d = RB.pronto ? criarPessoaRB({ modeloRB: this.corpoRB || JOGADOR_RB, altura: 1 }) : criarPessoa3D({ modelo: 'homem_moletom' });
      g.add(this.boneco3d.grupo);
      this.boneco.grupo.visible = false;
      // suporte da arma na mão direita: a cada quadro é apontado para a mira
      this.suporteMao = new THREE.Object3D();
      this.boneco3d.mao.add(this.suporteMao);
      this.suporteArma = new THREE.Group();
      this.suporteArma.position.y = this.boneco3d.rb ? 0.27 : 0.3; // a coronha fica na palma da mão
      this.suporteMao.add(this.suporteArma);
    }
    return g;
  }

  // mostra o boneco 3D a pé, ou o antigo em cima da moto
  usar3d(sim) {
    if (!this.boneco3d) return;
    this.boneco3d.grupo.visible = sim;
    this.boneco.grupo.visible = !sim;
  }

  // poses especiais do boneco 3D (roubar carro, morrer...)
  pose3d(nome, dt) {
    if (!this.boneco3d) return false;
    this.usar3d(true);
    if (this.boneco3d.rb) { this.boneco3d.miraForca = 0; this.boneco3d.giroQuadril = 0; }
    this.boneco3d.anim.fixar(nome); this.boneco3d.anim.atualizar(dt, 10);
    return true;
  }

  // coice: a força entra de uma vez numa mola; arma pesada sobe mais e demora mais para voltar
  coice(f) { this.recuoL = Math.random() * 2 - 1; this.vRecuo = (this.vRecuo || 0) + 9 * f; this.kRecuo = 260 - 130 * Math.min(1.2, f); }
  // tem parede colada na frente? (a arma não entra nela: o cano sobe)
  paredeNaFrente() { const L = this.tipoArma === 'longa' ? { sub: 0.75, escopeta: 1.05, fuzil: 1.05, sniper: 1.25 }[this.armaId] || 0.9 : 0.72, s = Math.sin(this.giro), c = Math.cos(this.giro), x = this.pos.x - c * 0.15, z = this.pos.z + s * 0.15; for (let k = 0.45; k <= L; k += 0.2) if (bate(x + s * k, z + c * k, 0.03)) return true; return false; }
  molaRecuo(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, K = this.kRecuo || 220;
    for (let i = 0; i < n; i++) { this.vRecuo = (this.vRecuo || 0) + (-K * (this.recuo || 0) - 19 * (this.vRecuo || 0)) * h; this.recuo = Math.max(-0.03, Math.min(0.75, (this.recuo || 0) + this.vRecuo * h)); }
  }

  podeIr(x, z, yAtual) {
    const c = chao(x, z);
    if (!c.ok) { const f = fundura(x, z); if (!(f > -0.36) || this.semAgua) return false; } // rio: entra andando e nada
    if (c.h - yAtual > (this.noChao ? 1.0 : 0.5)) return false; // degrau muito alto
    if (bate(x, z, 0.4)) return false;
    return !(this.extraBate && this.extraBate(x, z));
  }

  // pose sentado na moto ou bicicleta
  // voadora (k = 0..1 do pulo): pose montada por IK em cima da animação parada
  voar(k, dt) {
    if (!this.boneco3d?.rb) { this.pose3d('Jump', dt); return; }
    this.usar3d(true);
    this.modelo.position.copy(this.pos); this.modelo.rotation.set(0, this.giro, 0);
    const p = this.boneco3d;
    p.miraForca = 0; p.giroQuadril = 0; p.golpeInfo = null; p.guarda = false; p.porta = null; p.voadora = k;
    p.anim.fixar('Idle'); p.anim.atualizar(dt, 10);
    p.voadora = null;
  }

  // dentro do carro: o boneco aparece sentado ao volante (como no San Andreas), não some mais
  sentarCarro(v, dt = 1 / 60) {
    if (!this.boneco3d?.rb) { this.modelo.visible = false; this.pos.copy(v.pos); return; }
    this.modelo.visible = true;
    this.usar3d(true);
    this.modelo.position.copy(v.modelo.position); this.modelo.quaternion.copy(v.modelo.quaternion);
    if (this.suporteArma) this.suporteArma.visible = !!this.miraV;
    this.volante = (this.volante || 0) + ((v.esterco ?? v.direcao ?? 0) - (this.volante || 0)) * Math.min(1, dt * 8);
    sentarCarroRB(this.boneco3d, v.tipo, this.volante, dt, v.tranco || 0, v.trancoL || 0);
    if (this.miraV) atirarMontado(this.boneco3d, this.armaId, this.miraV, v.spec.meioLarg);
    this.boneco3d.grupo.rotation.set(0, 0, 0);
    this.pos.set(v.pos.x, v.pos.y, v.pos.z);
    this.montado = true;
  }

  // pose em pé guardada, para misturar com a sentada na hora de entrar e de sair
  fotoEmPe() { if (!this.boneco3d?.rb) return null; this.modelo.updateMatrixWorld(true); this.boneco3d.grupo.position.set(0, 0, 0); this.pose3d('Idle', 1); return fotoPose(this.boneco3d); }
  fotoJa() { return this.boneco3d?.rb ? fotoPose(this.boneco3d) : null; }
  misturar(foto, k) { if (foto) misturarPose(this.boneco3d, foto, k); }
  perna(lado, k) { passarPerna(this.boneco3d, lado, k); }
  mole(t, k) { if (this.boneco3d?.rb) corpoMole(this.boneco3d, t, k); }
  maos(x, y, z, k, so = 0) { if (this.boneco3d?.rb) maosEm(this.boneco3d, x, y, z, k, so); }

  // dois dedos na boca, assobia e depois levanta o braço para o motorista ver
  assobiar(t) {
    const p = this.boneco3d; if (!p?.rb) return; const s = (a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, boca = s(0, 0.16) * (1 - s(0.66, 0.8)), alto = s(0.7, 0.88) * (1 - s(1.08, 1.25)), c = p.ossos.cab.getWorldPosition(new THREE.Vector3()), sg = Math.sin(this.giro), cg = Math.cos(this.giro);
    if (boca > 0.01) maosEm(p, c.x + sg * 0.17 - cg * 0.02, c.y - 0.01, c.z + cg * 0.17 + sg * 0.02, boca, 1);
    if (alto > 0.01) { const a = 0.34 + Math.sin(t * 22) * 0.07; maosEm(p, c.x + sg * 0.16 - cg * a, c.y + 0.36, c.z + cg * 0.16 + sg * a, alto, 1); }
  }

  montar(v, dt = 1 / 60) {
    if (this.boneco3d?.rb) { // pessoa realista: sentada, mãos no guidão e pés nos pedais
      this.usar3d(true);
      this.modelo.position.copy(v.modelo.position); this.modelo.quaternion.copy(v.modelo.quaternion);
      if (v.tipo === 'bicicleta') { const pd = v.pedalando ?? 1; this.fase += (v.vel < -0.2 ? v.vel * 1.2 : v.vel > 0.3 ? (1.5 + v.vel * 0.95) * pd : 0) * dt; this.pedalPe = (this.pedalPe || 0) + ((v.pressa && pd > 0.5 ? 1 : 0) - (this.pedalPe || 0)) * Math.min(1, dt * 5); if (v.partes?.coroa) v.partes.coroa.rotation.x = this.fase; }
      if (this.suporteArma) this.suporteArma.visible = !!this.miraV;
      this.emPe = (this.emPe || 0) + ((v.tipo === 'moto' ? Math.max(v.noAr ? 1 : 0, v.terra || 0) : 0) - (this.emPe || 0)) * Math.min(1, dt * 7); // no ar e na buraqueira o piloto fica em pé na pedaleira
      montarRB(this.boneco3d, v.tipo, this.fase, dt, { giro: v.giroGuidao || 0, pe: this.pedalPe || 0, tranco: v.tranco || 0, emPe: this.emPe, atras: v.noAr ? Math.max(-1, Math.min(1, -(v.pAr || 0) * 1.6)) : 0, amort: v.amort || 0, deita: v.tipo === 'moto' && !v.noAr ? v.inclina : 0, freia: v.kFreia || 0, corre: v.tipo === 'moto' ? Math.min(1, Math.max(0, v.vel - 14) / 16) : 0 });
      if (this.miraV) atirarMontado(this.boneco3d, this.armaId, this.miraV, null);
      this.boneco3d.grupo.rotation.set(0, 0, 0);
      this.pos.set(v.pos.x, v.pos.y, v.pos.z);
      this.montado = true;
      return;
    }
    this.usar3d(false);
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
    if (this.manobra) { this.fazerManobra(dt); return; }
    const fx = -Math.sin(yawCam), fz = -Math.cos(yawCam); // para frente (para onde a câmera olha)
    const rx = Math.cos(yawCam), rz = -Math.sin(yawCam); // para a direita
    let mx = fx * ent.frente + rx * ent.lado, mz = fz * ent.frente + rz * ent.lado;
    const seco = !this.nadando; // na água não tem pulo, só braçada
    if (this.trombada > 0) { this.trombada -= dt; mx = mz = 0; }
    const len = Math.hypot(mx, mz);
    const correndo = ent.correr;
    // igual ao San Andreas: com arma na mão ele anda normal (arma baixa); só vira para a mira quando está mirando
    const rb = this.boneco3d?.rb, comArma = this.armado && this.tipoArma !== 'corpo' && this.mirando !== false;
    const trava = this.alvoTrava && !comArma; // travado num alvo com soco/facão: anda de lado olhando para ele
    // velocidades de gente: mirando de perto anda devagar; armado, passo firme; correndo, arrancada
    let alvo = len > 0.01 ? (rb ? (comArma ? (this.ads ? (correndo ? 2.5 : 1.8) : correndo ? 3.6 : 2.6) : trava && !correndo ? 2.4 : correndo ? (ent.analogico ? 6.0 + 1.9 * Math.min(1, ent.sprint) : 5.6 + 2.3 * Math.min(1, ent.sprint ?? 0.65)) : ent.analogico ? (ent.forca < 0.8 ? 1.0 + 1.4 * ent.forca / 0.8 : 4.5) : 4.2) : (this.armado ? 4.2 : correndo ? 10 : 5)) : 0;
    if (correndo && !this.nadando) alvo *= pernas(); // fôlego de academia
    if (this.armado && correndo && !comArma) alvo *= this.pesoArma || 1; // arma pesada corre menos
    // agachado: anda devagar; correr ou pular levanta
    if (this.abaixado && (correndo && !comArma || ent.pular || this.nadando || !this.noChao || this.manobra || this.fundo > 0.4)) this.abaixado = false; this.abaixoK = (this.abaixoK || 0) + ((this.abaixado ? 1 : 0) - (this.abaixoK || 0)) * Math.min(1, dt * 9); if (this.abaixado) alvo = Math.min(alvo, comArma ? 1.5 : 2.1);
    // arranca e para com peso: sem tecla ele ainda dá uns passos até parar (nada de parar seco)
    const agua = this.fundo > 0.15 ? this.fundo : 0; if (this.nadando) alvo = len > 0.01 ? (correndo ? 2.9 : 1.75) * (ent.analogico ? Math.max(0.5, Math.min(1, ent.forca)) : 1) : 0; else if (agua) alvo *= 1 - 0.5 * Math.min(1, agua / 1.2);
    if (!this.noChao && seco) alvo = len > 0.01 ? Math.max(this.velAtual * 0.985, 1.6) : this.velAtual * 0.97; // no ar vai no embalo
    this.velAtual += (alvo - this.velAtual) * (1 - Math.exp(-dt * (alvo < this.velAtual ? (rb ? (alvo > 0 ? 3.2 : 8) : 9) : (rb ? (this.velAtual < 4 ? 7.5 : 3.4) : 6))));
    if (len > 0.01) {
      mx /= len; mz /= len;
      // a direção do passo também tem inércia: mudar de lado faz uma curva curta, não um corte
      if (rb && this.dmx !== undefined) {
        const k = 1 - Math.exp(-dt * (this.nadando ? 3.5 : !this.noChao ? 1.6 : comArma ? 14 : this.velAtual > 5 ? 7 : 10));
        let ax = this.dmx + (mx - this.dmx) * k, az = this.dmz + (mz - this.dmz) * k; const L = Math.hypot(ax, az) || 1;
        if (mx * this.dmx + mz * this.dmz < -0.6 && this.velAtual > 2.5) { this.velAtual *= Math.exp(-dt * 6); } // inverter na corrida: freia antes
        this.dmx = ax / L; this.dmz = az / L;
      } else { this.dmx = mx; this.dmz = mz; }
      const alvoGiro = trava && !correndo ? Math.atan2(this.alvoTrava.x - this.pos.x, this.alvoTrava.z - this.pos.z)
        : (rb ? comArma : this.armado) ? this.yawMira ?? Math.atan2(fx, fz) : Math.atan2(this.dmx, this.dmz);
      let d = alvoGiro - this.giro;
      d = curto(d);
      // virar tem limite de velocidade (corpo tem peso): correndo vira mais aberto
      const kGiro = this.nadando ? 4 : !this.noChao ? 3 : rb && !comArma && !trava ? (this.velAtual > 5 ? 8 : 12) : comArma ? 18 : 11;
      this.giro += d * (1 - Math.exp(-dt * kGiro));
    }
    if (this.dmx !== undefined && this.velAtual > 0.02) {
      const passo = this.velAtual * dt;
      const nx = this.pos.x + this.dmx * passo, nz = this.pos.z + this.dmz * passo;
      let andou = false; const antX = this.pos.x, antZ = this.pos.z;
      if (this.podeIr(nx, this.pos.z, this.pos.y)) { this.pos.x = nx; andou = true; }
      if (this.podeIr(this.pos.x, nz, this.pos.y)) { this.pos.z = nz; andou = true; }
      if (!andou) { // bateu de frente: correndo forte ele dá com o corpo e volta; devagar só para
        if (this.velAtual > 5.2 && this.noChao && rb) { this.trombada = 0.42; this.trombou = this.velAtual; this.velAtual = 0; this.boneco3d.anim.tranco = 0.3; this.boneco3d.anim.trancoF = -1; }
        else this.velAtual *= 0.5;
      } else if (this.velAtual > 4 && Math.hypot(this.pos.x - antX, this.pos.z - antZ) < passo * 0.75) this.velAtual *= Math.exp(-dt * 2.5); // raspando na parede
    }
    // ficou dentro de um carro ou de uma parede (o carro andou por cima, caiu em lugar apertado): escorrega para o lugar livre mais perto
    if (this.noChao && !this.nadando && !this.podeIr(this.pos.x, this.pos.z, this.pos.y)) {
      this.tPreso = (this.tPreso || 0) + dt; if (this.tPreso > 0.1) { let q = this.saidaLivre; if (!q || !this.podeIr(q[0], q[1], this.pos.y) || Math.hypot(q[0] - this.pos.x, q[1] - this.pos.z) > 6) { q = null; fora: for (let r = 0.15; r < 6; r += 0.15) for (let k = 0; k < 20; k++) { const a = this.giro + k * Math.PI / 10, x = this.pos.x + Math.sin(a) * r, z = this.pos.z + Math.cos(a) * r; if (this.podeIr(x, z, this.pos.y)) { q = [x, z]; break fora; } } this.saidaLivre = q; }
        if (q) { const dx = q[0] - this.pos.x, dz = q[1] - this.pos.z, L = Math.hypot(dx, dz), a = Math.min(L, (3 + this.tPreso * 6) * dt); if (L > 0.001) { this.pos.x += dx / L * a; this.pos.z += dz / L * a; } } }
    } else { this.tPreso = 0; this.saidaLivre = null; }
    // ---------- água, pulo e gravidade ----------
    const cs = chao(this.pos.x, this.pos.z), solo = cs.h, fu = cs.ok ? null : fundura(this.pos.x, this.pos.z), tona = solo + (fu ?? -9), nada = tona - 1.3; this.fundo = fu > 0 ? fu : 0;
    if (!this.nadando && fu > 1.32 && this.pos.y <= nada + 0.05) { this.nadando = true; this.entrouAgua = Math.min(1, 0.25 + Math.max(0, -this.vy) / 11); this.vy *= 0.35; this.noChao = false; this.fNado = 0; this.caiuDe = 0; }
    else if (this.nadando && fu < 1.26) { this.nadando = false; this.noChao = true; this.vy = 0; this.pos.y = solo; }
    if (this.nadando) { // boia: a água empurra para cima até o ombro ficar de fora
      this.vy += ((nada + Math.sin(this.tempo * 2.1) * 0.025 - this.pos.y) * 26 - this.vy * 7) * dt; this.pos.y = Math.max(solo, this.pos.y + this.vy * dt); this.tona = tona;
      const f0 = this.fNado; this.fNado += dt * (1.9 + this.velAtual * 1.75); this.qNado = (this.qNado || 0) + ((this.velAtual > 0.55 ? 1 : 0) - (this.qNado || 0)) * Math.min(1, dt * 3.2); if (Math.floor(f0 / Math.PI) !== Math.floor(this.fNado / Math.PI) && this.qNado > 0.5) this.bracada = true;
    }
    this.descanso = Math.max(0, (this.descanso || 0) - dt); const apertou = ent.pular && !this.pulAnt; this.pulAnt = ent.pular;
    const dirX = Math.abs(this.dmx ?? 0) + Math.abs(this.dmz ?? 0) > 0.1 && len > 0.01 ? this.dmx : Math.sin(this.giro), dirZ = Math.abs(this.dmx ?? 0) + Math.abs(this.dmz ?? 0) > 0.1 && len > 0.01 ? this.dmz : Math.cos(this.giro);
    if (apertou && (this.noChao || this.nadando) && this.descanso <= 0 && !(this.trombada > 0) && !(this.preparo > 0) && !this.semAgua) {
      const P = rb && this.boneco3d ? planejar(this, dirX, dirZ, this.velAtual, this.veiculos || [], this.nadando) : null;
      if (P) { this.comecarManobra(P, dirX, dirZ); this.fazerManobra(dt); return; }
    }
    if (apertou && this.noChao && this.descanso <= 0 && !(this.preparo > 0) && agua < 0.8) this.preparo = this.velAtual > 2.5 ? 0.045 : 0.13; // dobra o joelho antes de sair do chão
    if (this.preparo > 0) { this.preparo -= dt; if (this.preparo <= 0) { this.preparo = 0; if (this.noChao) { this.vy = 5.7 + Math.min(0.75, this.velAtual * 0.1); this.noChao = false; this.saiu = this.velAtual; this.tAr = 0; this.trocaPe = !this.trocaPe; } } }
    if (!this.nadando) {
      // segurando o pulo no ar, de frente para um muro: agarra na beira
      if (!this.noChao && ent.pular && rb && this.vy < 3.5 && this.vy > -7 && this.tAr > 0.12 && !this.semAgua && (this.tAg = (this.tAg || 0) - dt) <= 0) { this.tAg = 0.12; const P = planejar(this, dirX, dirZ, 0, this.veiculos || [], true); if (P && P.topo > this.pos.y + 0.5) { this.comecarManobra(P, dirX, dirZ, true); this.fazerManobra(dt); return; } }
      this.vy -= 17 * dt; this.pos.y += this.vy * dt; if (!this.noChao) this.tAr = (this.tAr || 0) + dt;
      if (this.pos.y <= solo) { if (!this.noChao) { this.bateu = -this.vy; this.descanso = 0.16; if (this.vy < -13.5) this.caiuDe = -this.vy; } this.pos.y = solo; this.vy = 0; this.noChao = true; }
      else if (this.noChao && this.pos.y - solo < 0.6) { this.pos.y = solo; this.vy = 0; } // desce ladeira grudado no chão
      else this.noChao = false;
    }
    // ---------- animação de andar (procedural) ----------
    const v = this.velAtual;
    this.tempo += dt;
    // direção do passo em relação ao corpo (para andar de lado e de costas mirando)
    const sg = Math.sin(this.giro), cg = Math.cos(this.giro);
    const ux = rb ? (this.dmx ?? mx) : mx, uz = rb ? (this.dmz ?? mz) : mz, mov = len > 0.01 || (rb && v > 0.15);
    const fLoc = mov ? ux * sg + uz * cg : 1, lLoc = mov ? ux * cg - uz * sg : 0;
    // passada no tamanho certo para o pé não "patinar": ~1,8 m por ciclo andando, ~3,1 m correndo
    const ciclo = v > 6 ? 3.1 : 1.8;
    const sentido = this.armado && fLoc < -0.3 ? -1 : 1;
    this.fase += dt * v / ciclo * Math.PI * 2 * sentido;
    if (this.boneco3d) { this.animar3d(dt, v, fLoc, lLoc, len, fx, fz); return; }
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
        let d = Math.atan2(fx, fz) - this.giro; d = curto(d);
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

  animar3d(dt, v, fLoc, lLoc, len, fx, fz) {
    const p = this.boneco3d;
    this.usar3d(true);
    if (p.rb) { this.animarRB(dt, v, fLoc, lLoc, len, fx, fz); return; }
    if (this.armado && len <= 0.01) { // parado mirando: vira para onde a câmera olha
      let d = Math.atan2(fx, fz) - this.giro; d = curto(d);
      this.giro += d * Math.min(1, dt * 14);
    }
    if (this.armado && this.noChao) locomocaoArmada3D(p, v, fLoc, lLoc);
    else locomocao3D(p, v, this.noChao);
    if (this.golpe > 0) p.anim.fixar(this.armaId === 'taco' ? 'Sword_Slash' : 'Punch_Right');
    else if (this.recuo > 0.12 && this.armado && v < 0.4) p.anim.fixar('Idle_Gun_Shoot');
    this.recuo = Math.max(0, (this.recuo || 0) - dt * 4);
    p.anim.atualizar(dt, 10);
    // inclinação na arrancada/freada e nas curvas (por cima da animação)
    const vxAg = len > 0.01 ? Math.sin(this.giro) * v : 0, vzAg = len > 0.01 ? Math.cos(this.giro) * v : 0;
    const sg = Math.sin(this.giro), cg = Math.cos(this.giro);
    const ax = (vxAg - (this.vxAnt || 0)) / Math.max(dt, 1e-3), az = (vzAg - (this.vzAnt || 0)) / Math.max(dt, 1e-3);
    this.vxAnt = vxAg; this.vzAnt = vzAg;
    const giroVel = (this.giro - (this.giroAnt ?? this.giro)) / Math.max(dt, 1e-3); this.giroAnt = this.giro;
    const alvoIncl = Math.max(-0.15, Math.min(0.15, Math.atan2(ax * sg + az * cg, 9.8) * 0.3));
    const alvoRol = Math.max(-0.15, Math.min(0.15, -Math.atan2(v * Math.max(-6, Math.min(6, giroVel)), 9.8) * 0.3));
    this.incl = (this.incl || 0) + (alvoIncl - (this.incl || 0)) * Math.min(1, dt * 6);
    this.rol = (this.rol || 0) + (alvoRol - (this.rol || 0)) * Math.min(1, dt * 6);
    p.grupo.rotation.set(this.noChao ? this.incl : 0, 0, this.noChao ? this.rol : 0);
    // o peito acompanha a mira para cima e para baixo
    if (this.armado && p.peito) p.peito.rotation.x -= (this.pitchMira || 0) * 0.7;
    this.modelo.position.copy(this.pos);
    this.modelo.rotation.set(0, this.giro, 0);
    // arma na mão apontando para a mira
    if (this.suporteMao) {
      this.modelo.updateMatrixWorld(true);
      p.mao.getWorldQuaternion(_qW);
      const mira = this.armado ? (this.pitchMira || 0) : 0.9;
      _e.set(-Math.PI / 2 + mira, this.giro, 0, 'YXZ');
      _qD.setFromEuler(_e);
      this.suporteMao.quaternion.copy(_qW.invert().multiply(_qD));
      p.mao.getWorldScale(_s);
      this.suporteMao.scale.set(1 / _s.x, 1 / _s.y, 1 / _s.z);
    }
  }

  // pessoa realista: animação capturada nas pernas e camadas por cima (quadril, tronco, braços)
  animarRB(dt, v, fLoc, lLoc, len, fx, fz) {
    const p = this.boneco3d;
    if (this.montado) { this.montado = false; p.grupo.position.set(0, 0, 0); if (this.suporteArma) this.suporteArma.visible = true; }
    const comArma = this.armado && this.tipoArma !== 'corpo' && this.mirando !== false;
    const trava = this.alvoTrava && !comArma;
    if ((comArma || trava) && len <= 0.01) { // parado mirando (ou travado no alvo): o corpo vira para ele
      const ang = trava ? Math.atan2(this.alvoTrava.x - this.pos.x, this.alvoTrava.z - this.pos.z) : this.yawMira ?? Math.atan2(fx, fz);
      let d = ang - this.giro; d = curto(d);
      this.giro += d * Math.min(1, dt * (trava ? 10 : 18));
    }
    // andando armado: o tronco fica na mira e o quadril gira para o lado do passo (até ~60°);
    // para trás, as pernas andam de costas
    let tras = false, tw = 0;
    if ((comArma || trava) && this.noChao && v > 0.3) {
      let ang = Math.atan2(lLoc, fLoc);
      if (trava) { // direção do passo em relação a quem ele está olhando
        let d = Math.atan2(this.dmx ?? 0, this.dmz ?? 1) - this.giro; d = curto(d); ang = d;
      }
      tras = Math.abs(ang) > 1.9;
      tw = tras ? (ang > 0 ? ang - Math.PI : ang + Math.PI) : ang;
      tw = Math.max(-1.05, Math.min(1.05, tw));
    }
    this.quad = (this.quad || 0) + (tw - (this.quad || 0)) * Math.min(1, dt * 7);
    p.giroQuadril = this.quad;
    locomocaoRB(p, v, this.noChao, tras); p.base = true; p.parado = (p.parado || 0) + ((v < 0.35 && this.noChao ? 1 : 0) - (p.parado || 0)) * Math.min(1, dt * (v < 0.35 ? 6 : 12)); p.anda = v;
    p.miraForca = comArma ? 1 : 0;
    p.pitch = this.pitchMira || 0; p.tipoArma = this.tipoArma; p.recuo = this.recuo || 0;
    // arma baixa (sem mirar), guarda de briga e golpe do combo (camadas em rocketbox.js)
    p.porta = this.armado && !comArma && this.tipoArma !== 'corpo' ? this.tipoArma : null;
    const corpo = this.tipoArma === 'corpo';
    p.armaCorpo = corpo ? this.armaId : null;
    this.guarda = Math.max(0, (this.guarda || 0) - dt);
    p.guarda = corpo && (this.guarda > 0 || !!this.alvoTrava) && v < 5;
    p.golpeInfo = corpo && this.golpe > 0 ? { tipo: this.armaId || 'soco', n: this.golpeN || 0, t: 1 - this.golpe / (this.golpeDur || 0.4) } : null;
    if (!corpo) this.guarda = 0;
    p.suporte = this.suporteMao; p.saqueK = this.saqueK ?? null; p.saqueCostas = this.saqueCostas;
    this.molaRecuo(dt); p.recargaK = this.recargaK ?? null; p.recargaFim = !!this.recargaFim; p.bombaK = comArma || this.recargaFim ? this.bombaK ?? null : null; p.armaId = this.armaId; p.recuoL = this.recuoL || 0; p.abaixo = this.abaixoK || 0;
    this.encK = (this.encK || 0) + ((comArma && this.noChao && !(this.recargaK != null) && this.paredeNaFrente() ? 1 : 0) - (this.encK || 0)) * Math.min(1, dt * 11); p.encosta = this.encK;
    // inclinação na arrancada/freada e nas curvas (peso do corpo)
    const sg = Math.sin(this.giro), cg = Math.cos(this.giro);
    const vxAg = sg * v, vzAg = cg * v;
    const ax = (vxAg - (this.vxAnt || 0)) / Math.max(dt, 1e-3), az = (vzAg - (this.vzAnt || 0)) / Math.max(dt, 1e-3);
    this.vxAnt = vxAg; this.vzAnt = vzAg;
    const giroVel = (this.giro - (this.giroAnt ?? this.giro)) / Math.max(dt, 1e-3); this.giroAnt = this.giro;
    const alvoIncl = comArma ? 0 : Math.max(-0.12, Math.min(0.14, Math.atan2(ax * sg + az * cg, 9.8) * 0.3 + (v > 5 ? 0.05 : 0)));
    const alvoRol = Math.max(-0.14, Math.min(0.14, -Math.atan2(v * Math.max(-6, Math.min(6, giroVel)), 9.8) * 0.3));
    this.incl = (this.incl || 0) + (alvoIncl - (this.incl || 0)) * Math.min(1, dt * 5);
    this.rol = (this.rol || 0) + (alvoRol - (this.rol || 0)) * Math.min(1, dt * 5);
    p.grupo.rotation.set(this.noChao ? this.incl : 0, 0, this.noChao ? this.rol : 0);
    // pouso do pulo: afunda um pouco e volta (mola)
    if (!this.estavaNoChao && this.noChao) { const b = Math.min(1, (this.bateu || 4) / 13); this.pouso = this.pousoT = 0.2 + 0.28 * b; this.pousoF = (v > 3 ? 0.1 : 0.17) + 0.24 * b * b; this.bateu = 0; }
    this.estavaNoChao = this.noChao;
    this.pouso = Math.max(0, (this.pouso || 0) - dt); p.grupo.position.set(0, 0, 0);
    this.modelo.position.copy(this.pos);
    this.modelo.rotation.set(0, this.giro, 0);
    this.modelo.updateMatrixWorld(true);
    const soltoNo = !this.noChao || this.nadando; if (soltoNo) { p.miraForca *= this.nadando ? 0 : 1; p.guarda = false; if (this.nadando) { p.porta = null; p.golpeInfo = null; p.grupo.rotation.set(0, 0, 0); } }
    p.anim.atualizar(dt, 9);
    // ---------- por cima da captura: agachar, pose no ar, queda e natação ----------
    this.kAr = (this.kAr || 0) + ((!this.noChao && !this.nadando ? 1 : 0) - (this.kAr || 0)) * Math.min(1, dt * (this.noChao ? 14 : 11));
    if (this.suporteArma) this.suporteArma.visible = !this.nadando;
    if (this.nadando) { poseNado(p, this.qNado || 0, this.fNado, Math.min(1, v / 2.6)); return; }
    if (this.kAr > 0.02 && !comArma) poseAr(p, this.kAr, Math.max(-1, Math.min(1, this.vy / 5.2)), Math.min(1, Math.max(0, ((this.saiu || 0) - 1.2) / 3.2)), this.trocaPe);
    if (this.preparo > 0 && v <= 2.5) agachar(p, 0.24 * Math.sin(Math.min(1, (0.13 - this.preparo) / 0.09) * MEIOPI), 1);
    else if (this.pouso > 0) { const u = 1 - this.pouso / this.pousoT; agachar(p, this.pousoF * (u < 0.3 ? Math.sin(u / 0.3 * MEIOPI) : 0.5 + 0.5 * Math.cos((u - 0.3) / 0.7 * Math.PI)), v < 3 ? -0.6 * (1 - u) : 0); }
  }

  // ---------- pular com a mão, passar por cima, subir muro ----------
  comecarManobra(P, dx, dz, jaNoAr = false) {
    const { x, z, y } = this.pos, L = Math.hypot(P.p1[0] - x, P.p1[1] - z), v = Math.max(2.2, this.velAtual), dir = Math.atan2(dx, dz);
    const T = P.tipo === 'mao' ? Math.max(0.52, Math.min(0.95, L / Math.max(3.4, v * 0.92))) : P.tipo === 'cima' ? Math.max(0.95, L / Math.max(4.2, v * 0.85)) : 0.62 + 0.36 * P.h;
    const lento = P.tipo === 'mao' && !jaNoAr && (this.velAtual < 3.2 || P.h > 1.2), passo = P.tipo === 'escala' || P.tipo === 'sobe' || lento, R = passo ? roteiro(P.tipo, P.h, P.d0, L - P.d0, jaNoAr, y - P.topo, this.velAtual > 3) : null;
    this.manobra = { ...P, R, t: 0, T: R ? R[R.length - 1][0] : T, x0: x, z0: z, y0: y, v0: this.velAtual, dir, dx, dz, giro0: this.giro, jaNoAr }; this.vy = 0; this.noChao = false; this.preparo = 0; this.nadando = false; this.qNado = 0; this.pulAnt = true;
  }
  fazerManobra(dt) {
    const M = this.manobra, p = this.boneco3d, sv = (a, b, q) => { const u = Math.max(0, Math.min(1, (q - a) / (b - a))); return u * u * (3 - 2 * u); }; M.t += dt; const k = Math.min(1, M.t / M.T); this.tempo += dt;
    let d = M.dir - M.giro0; d = curto(d); this.giro = M.giro0 + d * sv(0, 0.2, k); this.dmx = M.dx; this.dmz = M.dz;
    const at = (q) => { this.pos.x = M.x0 + (M.p1[0] - M.x0) * q; this.pos.z = M.z0 + (M.p1[1] - M.z0) * q; };
    const y1 = M.agua ? M.y0 : M.y1; let fim = k >= 1;
    if (this.suporteArma) this.suporteArma.visible = false;
    p.miraForca = 0; p.giroQuadril = 0; p.golpeInfo = null; p.guarda = false; p.porta = null; p.grupo.position.set(0, 0, 0); p.grupo.rotation.set(0, 0, 0);
    let q = null; const base = p.grupo.position;
    if (M.R) { // roteiro do muro: agacha, salta, segura, firma o pé, puxa, estica o braço, sobe a perna e pula
      q = momento(M.R, M.t); this.pos.x = M.borda[0] + M.dx * q[0]; this.pos.z = M.borda[1] + M.dz * q[0]; const y = M.topo + q[1], piso = q[0] < 0 && !M.jaNoAr ? M.y0 : -1e9; this.pos.y = Math.max(y, piso); base.y = y - this.pos.y;
      const n = (i, j) => M.R.findIndex((r) => r[i] >= j), tm = M.R[Math.max(0, n(4, 0.9))][0]; if (!M.sj && M.t >= tm) { M.sj = 1; this.agarrou = true; } if (M.tipo !== 'mao' && M.t > tm + 0.12) { const pas = Math.floor((M.t - tm) / 0.3); if (pas !== M.pas && pas <= 3) { M.pas = pas; this.raspou = [M.borda[0] - M.dx * 0.1, M.topo + q[7], M.borda[1] - M.dz * 0.1]; } }
    } else if (M.tipo === 'mao') {
      at(k); const pico = Math.max(M.topo - 0.42, M.y0 + 0.35); this.pos.y = k < 0.5 ? M.y0 + (pico - M.y0) * Math.sin(k * Math.PI) : Math.max(y1, pico - (pico - y1) * (1 - Math.cos((k - 0.5) * Math.PI)) - 0);
    } else if (M.tipo === 'cima') {
      at(k); const q = this.pos.y; void q; this.pos.y = k < 0.26 ? M.y0 + (M.topo - M.y0) * sv(0, 0.26, k) + Math.sin(k / 0.26 * Math.PI) * 0.12 : k < 0.74 ? M.topo : y1 + (M.topo - y1) * (1 - ((k - 0.74) / 0.26) ** 2);
    }
    this.modelo.position.copy(this.pos); this.modelo.rotation.set(0, this.giro, 0);
    locomocaoRB(p, M.tipo === 'cima' ? 5 : 0, true); p.anim.atualizar(dt, 12); this.usar3d(true); this.modelo.updateMatrixWorld(true);
    const la = [Math.cos(this.giro), -Math.sin(this.giro)], beira = (l, f = 0.08) => _mp.set(M.borda[0] + M.dx * f + la[0] * l, M.topo + 0.05, M.borda[1] + M.dz * f + la[1] * l).clone(), w = Math.min(1, M.t / 0.1);
    if (q) poseMuro(p, q, M.borda, [M.dx, M.dz], M.topo, w); else if (M.tipo === 'mao') poseMao(p, w * (1 - 0.6 * sv(0.86, 1, k)), k, beira(0.3, Math.min(0.5, (Math.hypot(M.p1[0] - M.x0, M.p1[1] - M.z0) - M.d0) * 0.35)));
    else if (M.tipo === 'cima') { if (k < 0.26 || k > 0.74) poseAr(p, 0.9, k < 0.3 ? 0.8 : -0.8, 1, k > 0.5); }
    if (fim) {
      this.manobra = null; this.estavaNoChao = false; this.kAr = 0.8; this.descanso = 0.12; this.saiu = M.v0; this.trocaPe = !this.trocaPe; const solo = chao(this.pos.x, this.pos.z), livre = !bate(this.pos.x, this.pos.z, 0.3); if (!livre) { this.pos.x = M.p1[0]; this.pos.z = M.p1[1]; }
      this.velAtual = M.tipo === 'mao' ? (M.R ? 1.6 : Math.max(2, M.v0 * 0.9)) : M.tipo === 'cima' ? Math.max(3, M.v0 * 0.85) : 0.8;
      if (M.tipo === 'sobe') { this.pos.y = solo.h; this.noChao = true; this.bateu = 3; this.vy = 0; } else { this.vy = M.tipo === 'mao' ? (M.R ? -2 : -3.4) : M.tipo === 'cima' ? -4 : -1.2; this.tAr = 0.3; if (this.pos.y - solo.h < 0.12 && !M.agua) { this.pos.y = solo.h; this.noChao = true; this.bateu = 6; } }
      if (this.suporteArma) this.suporteArma.visible = true;
    }
  }
}
