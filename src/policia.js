import { EF } from './efeitostiro.js';
import { curto } from './util.js';
import { largar } from './vida.js';
// Polícia: estrelas de procurado, viaturas que perseguem pelas ruas (usando o GPS)
// e policiais que descem para prender (1-2 estrelas) ou atirar (3+ estrelas).
// Também cuida do dono do carro roubado que às vezes vem tomar o carro de volta.
import * as THREE from 'three';
import { luzEvento } from './luzes.js';
import { Veiculo } from './veiculos.js';
import { criarPessoa, sentar } from './pessoas.js';
import { ESTRADAS, sortearPontoDeRua } from './estradas.js';
import { chao } from './terreno.js';
import { rota } from './gps.js';
import { bateParede } from './colisao.js';

const PONTOS = [0, 1, 4, 9, 16, 26]; // pontos de crime para cada estrela
const VIATURAS = [0, 1, 2, 3, 4, 5]; // viaturas atrás de você em cada nível

const matSirene = [
  new THREE.MeshBasicMaterial({ color: '#ff2a2a', toneMapped: false }),
  new THREE.MeshBasicMaterial({ color: '#2a5bff', toneMapped: false }),
];
const matSireneApagada = new THREE.MeshStandardMaterial({ color: '#3a3a44', roughness: 0.4 });
const matFaixa = new THREE.MeshStandardMaterial({ color: '#1d3f8f', roughness: 0.5 });
const matPreto = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.6 });

export function policialNovo(r = Math.random, sentado = true) {
  if (!sentado) return criarPessoa({ r, policial: true });
  return criarPessoa({ r, simples: true, pele: undefined, camisa: '#3b4a63', calca: '#26324a', bermuda: false, estilo: 'bone', bone: '#1d2638', sapato: '#111111', logo: '#f2c230' });
}

// viatura: carro branco com faixa azul, capô preto e giroflex no teto
function criarViatura(x, z, ang) {
  // carro popular branco (mesmo modelo detalhado do trânsito) com faixa azul e giroflex
  const v = new Veiculo('viatura', '#f4f4f2', x, z, ang);
  const alvo = v.modelo;
  for (const sd of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 3.2), matFaixa);
    f.position.set(sd * 0.806, 0.7, -0.05); alvo.add(f);
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 3.2), matPreto);
    f2.position.set(sd * 0.806, 0.6, -0.05); alvo.add(f2);
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.32), matPreto);
  base.position.set(0, 1.47, -0.3); alvo.add(base);
  const luzes = [];
  for (const sd of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.28), matSireneApagada);
    l.position.set(sd * 0.28, 1.56, -0.3); alvo.add(l); luzes.push(l);
  }
  v.giroflex = luzes;
  return v;
}

export function criarPolicia(cena, ctx) {
  const { veiculos, pedestres, particulas, som } = ctx;
  let busca = null, tVer = 0; // busca = última vez que viram você: { x, z, r }
  let pontos = 0, nivel = 0, tempoFuga = 0, tempoSpawn = 0, piscar = 0, denuncia = null;
  const viaturas = [];
  const rotasSpawn = ESTRADAS.filter((e) => e.tipo === 'avenida' || e.tipo === 'rua');
  const luzGiro = luzEvento('#ff3030', 30, 2);

  const nivelDe = (p) => { let n = 0; for (let i = 1; i < PONTOS.length; i++) if (p >= PONTOS[i]) n = i; return n; };
  const subir = (p, teto = 5) => {
    const antes = nivel, lim = Math.max(pontos, (PONTOS[teto + 1] ?? PONTOS[5] + 7) - 0.01);
    pontos = Math.min(PONTOS[5] + 6, lim, pontos + p);
    nivel = nivelDe(pontos);
    if (nivel > 0) tempoFuga = 0;
    if (nivel > antes) { if (!antes) tempoSpawn = Math.max(tempoSpawn, chegada); ctx.mensagem(nivel === 1 ? 'A polícia está atrás de você!' : nivel + ' estrelas: a polícia vem com tudo!'); }
  };
  // Regra tirada do GTA San Andreas e do V: bater em carro comum NÃO é crime; encostar de leve em alguém também não.
  // Crime pequeno vai somando e esfria sozinho; só com 1 ponto cheio vem a primeira estrela.
  // Crime sem ninguém ver não dá estrela. Policial por perto vê na hora; se for gente comum,
  // alguém corre, para longe do perigo e liga (dá para impedir). Muito crime junto chama a polícia de qualquer jeito.
  const VISTA = { tiro: 55, agressao: 32, morte: 38, roubo: 32, explosao: 110, policial: 999 };
  let pendente = 0, chegada = 3, avisoT = 0;
  const policialVendo = (x, z) => {
    for (const v of viaturas) {
      if (!v.pol.ativo) continue;
      if (v.pol.dentro.length && Math.hypot(v.pos.x - x, v.pos.z - z) < 48 && enxerga(v.pos.x, v.pos.z, x, z)) return true;
      for (const q of v.pol.fora) if (!q.morto && !q.removido && Math.hypot(q.pos.x - x, q.pos.z - z) < 48 && enxerga(q.pos.x, q.pos.z, x, z)) return true;
    }
    return false;
  };
  const crime = (p, tipo = 'agressao', vitima = null) => {
    const j = ctx.jogadorPos(), teto = tipo === 'tiro' ? 1 : 5; // só atirar para o alto não passa de 1 estrela
    if (p <= 0 && !(tipo === 'morte' && pendente > 0)) return;
    if (tipo === 'policial' || policialVendo(j.x, j.z)) { chegada = 2.5; subir(p, teto); return; }
    if (nivel > 0 && tempoFuga < 6) { subir(p * 0.45, teto); return; } // a polícia já está em cima
    if (denuncia) { denuncia.p = Math.min(12, denuncia.p + p); if (tipo !== 'tiro') denuncia.teto = 5; return; }
    pendente = Math.min(8, pendente + p);
    if (pendente < 1) return; // bobagem: ninguém perde tempo ligando
    const w = pedestres.testemunha(j.x, j.z, VISTA[tipo] ?? 35, enxerga, vitima);
    if (w) {
      denuncia = { q: w, p: pendente, teto, x: j.x, z: j.z }; pendente = 0;
      w.ligar = { x: j.x, z: j.z, t: 3.2 + Math.random() * 2.5, fim: () => { const d = denuncia; denuncia = null; if (!d) return; chegada = 7 + Math.random() * 5; subir(Math.max(1, d.p), d.teto); } };
      if (!['foge', 'caido', 'levanta', 'liga'].includes(w.estado)) { largar(w); w.estado = 'foge'; w.t = 9; w.fx = j.x; w.fz = j.z; } else w.t = Math.max(w.t, 9);
      if (avisoT <= 0) { avisoT = 12; ctx.mensagem('Alguém viu e vai chamar a polícia!'); }
    } else if (pendente >= 6) { chegada = 9; const k = pendente; pendente = 0; subir(k * 0.6, teto); } // barulho demais: a vizinhança chama
  };
  const definirNivel = (n) => { pontos = PONTOS[n]; nivel = n; tempoFuga = 0; };

  // ponto numa rua longe da vista, para a viatura aparecer
  const lugarSpawn = (px, pz) => {
    for (let k = 0; k < 40; k++) {
      // ponto de rua a 85–150 m (pela grade das ruas: no mapa grande sortear no mapa todo quase nunca acerta)
      const p = sortearPontoDeRua(px, pz, 85, 150, (e) => rotasSpawn.includes(e) && !e.anel);
      if (!p) return null;
      const e = p.e, i = p.i, x = p.x, z = p.z;
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      if (!chao(x, z).ok) continue;
      let ang = Math.atan2(bx - ax, bz - az);
      if ((px - x) * Math.sin(ang) + (pz - z) * Math.cos(ang) < 0) ang += Math.PI; // de frente para você
      if (veiculos.some((o) => Math.hypot(o.pos.x - x, o.pos.z - z) < 7)) continue;
      const teste = { pos: { x, z }, spec: { meioComp: 2.15, meioLarg: 0.92 } };
      if (Veiculo.prototype.colisao.call(teste, x, z, ang, veiculos) !== null) continue;
      if (Veiculo.prototype.colisao.call(teste, x + Math.sin(ang) * 6, z + Math.cos(ang) * 6, ang, veiculos) !== null) continue;
      return [x, z, ang];
    }
    return null;
  };

  const sentarNaViatura = (v, p, motorista) => {
    sentar(p);
    p.grupo.position.set(motorista ? 0.36 : -0.36, -0.02, 0.05); p.grupo.scale.setScalar(0.92);
    p.grupo.rotation.set(0, 0, 0); p.grupo.visible = true;
    v.modelo.add(p.grupo);
  };

  const novaViatura = () => {
    const j = ctx.jogadorPos();
    const lugar = lugarSpawn(j.x, j.z);
    if (!lugar) return;
    const v = criarViatura(...lugar);
    const motorista = policialNovo(), parceiro = policialNovo();
    sentarNaViatura(v, motorista, true); sentarNaViatura(v, parceiro, false);
    v.npc = motorista;
    v.pol = { ativo: true, dentro: [motorista, parceiro], fora: [], rota: null, i: 1, tRota: 0, preso: 0, re: 0, tiro: 1 };
    v.motorista = 'policia';
    cena.add(v.modelo); veiculos.push(v); viaturas.push(v);
  };

  const removerViatura = (v) => {
    cena.remove(v.modelo);
    const i = veiculos.indexOf(v); if (i >= 0) veiculos.splice(i, 1);
    const k = viaturas.indexOf(v); if (k >= 0) viaturas.splice(k, 1);
    for (const q of v.pol.fora) pedestres.remover(q);
  };

  // policiais descem da viatura
  const descer = (v) => {
    const P = v.pol;
    if (v.npc && P.dentro.includes(v.npc)) v.npc = null;
    for (const [i, p] of P.dentro.entries()) {
      const [x, z] = v.ponto(i === 0 ? 1.7 : -1.7, 0.2);
      v.modelo.remove(p.grupo);
      const q = pedestres.adicionarAgente(policialNovo(Math.random, false), x, z, { hostil: true, policial: true, vida: 100, vidaMax: 100, colete: true, carro: v, velCorre: 6, cerebro: cerebroPolicial, tiro: 0.6 + Math.random() });
      P.fora.push(q);
    }
    P.dentro = [];
    v.motorista = null; v.alvoPorta = 1; v.fecharEm = 0.6;
  };
  // policial volta para a viatura
  const embarcar = (q) => {
    const v = q.carro, P = v.pol;
    pedestres.remover(q);
    P.fora = P.fora.filter((o) => o !== q);
    const p = policialNovo(); // dentro do carro usa o boneco simples, sentado
    sentarNaViatura(v, p, P.dentro.length === 0);
    P.dentro.push(p);
    if (P.dentro.length === 1) v.npc = p;
    v.motorista = 'policia';
  };

  // linha de visão (sem parede grande no meio)
  const enxerga = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2);
    for (let i = 1; i < n; i++) if (bateParede(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
    return true;
  };

  const atirarNoJogador = (ox, oy, oz, dist) => {
    const j = ctx.jogadorPos();
    som.tiro('pistola', dist); EF.npc(ox, oy, oz, Math.atan2(j.x - ox, j.z - oz));
    const chance = Math.max(0.12, 0.42 - dist / 70);
    if (Math.random() < chance) {
      const carro = ctx.emVeiculo();
      if (carro && !carro.spec.montado) { ctx.danificar(carro, 5, null); ctx.ferir(2); particulas.faiscas(carro.pos.x, carro.pos.y + 0.8, carro.pos.z, 2); }
      else { ctx.ferir(9); particulas.faiscas(j.x, j.y + 1.2, j.z, 1); }
    } else particulas.poeira(j.x + (Math.random() - 0.5) * 3, j.y, j.z + (Math.random() - 0.5) * 3, 0.4);
  };

  // cérebro do policial a pé (chamado todo quadro quando está atacando)
  function cerebroPolicial(q, dt, L) {
    const v = q.carro;
    if (q.modo === 'carro') {
      if (L < 2.6 && v && !v.explodiu && v.pol.ativo) embarcar(q);
      return;
    }
    const noCarro = ctx.emVeiculo();
    q.alcance = nivel >= 3 ? 11 : noCarro ? 2.2 : 1.2;
    const j = ctx.jogadorPos();
    const p3 = q.p.is3d ? q.p.anim : null;
    if (nivel >= 3 && L < 30) {
      // mira com a pistola e atira
      if (p3 && L <= q.alcance + 0.5) p3.fixar(q.tiro < 0.35 ? 'Idle_Gun_Shoot' : 'Idle_Gun_Pointing');
      q.p.bracos[0].rotation.x = -1.5; q.p.cotovelos[0].rotation.x = 0;
      q.p.bracos[1].rotation.x = -1.3; q.p.cotovelos[1].rotation.x = -0.3;
      q.tiro -= dt;
      if (q.tiro <= 0) {
        q.tiro = 0.8 + Math.random() * 0.7;
        if (enxerga(q.pos.x, q.pos.z, j.x, j.z)) {
          const [mx, mz] = [q.pos.x + Math.sin(q.giro) * 0.7, q.pos.z + Math.cos(q.giro) * 0.7];
          atirarNoJogador(mx, q.pos.y + 1.45, mz, L);
        }
      }
      q.prender = 0;
    } else if (L < q.alcance + 0.4) {
      // dá voz de prisão: segura você
      q.p.bracos.forEach((b) => { b.rotation.x = -1.3; });
      if (p3) p3.fixar('Interact');
      const carro = ctx.emVeiculo();
      if (!carro || Math.abs(carro.vel) < 1.5) {
        q.prender = (q.prender || 0) + dt;
        if (q.prender > (carro ? 1.6 : 1.1)) { q.prender = 0; ctx.prender(); }
      }
    } else q.prender = 0;
  }

  // para onde cada pessoa brava corre
  pedestres.definirAlvo((q) => {
    if (q.medico) return q.medico(q); // socorrista: vai para onde a ambulância mandar
    const j = ctx.jogadorPos();
    if (q.policial) {
      const v = q.carro, carroOk = v && !v.explodiu && v.pol.ativo && v.motorista !== ctx.jogador;
      const longe = Math.hypot(j.x - q.pos.x, j.z - q.pos.z) > (ctx.emVeiculo() ? 28 : 70);
      if (carroOk && (nivel === 0 || longe)) { q.modo = 'carro'; return { x: v.pos.x, z: v.pos.z }; }
      q.modo = 'jogador';
      if (nivel === 0) return null; // sem carro e sem crime: vai embora
      return { x: j.x, z: j.z };
    }
    if (q.dono) return { x: j.x, z: j.z };
    return null;
  });

  // dono do carro roubado
  function cerebroDono(q, dt, L) {
    q.tempo = (q.tempo || 0) + dt;
    if (q.tempo > 35 || L > 80 || q.apanhou >= 2) { q.hostil = false; return; }
    const carro = ctx.emVeiculo();
    if (carro === q.dono) {
      if (L < 3.2 && Math.abs(carro.vel) < 4) {
        q.p.bracos.forEach((b) => { b.rotation.x = -1.4; });
        if (q.p.is3d) q.p.anim.fixar('Interact');
        q.puxa = (q.puxa || 0) + dt;
        if (q.puxa > 0.7) retomar(q);
      } else q.puxa = 0;
    } else if (!carro && L < 1.6) {
      // briga: soco
      q.soco = (q.soco ?? 0.3) - dt;
      const fase = Math.max(0, q.soco) / 0.8;
      const braco = q.ladoSoco ? 0 : 1;
      q.p.bracos[braco].rotation.x = -1.5 + fase * 0.6; q.p.cotovelos[braco].rotation.x = -0.2;
      q.p.bracos[1 - braco].rotation.x = -0.9; q.p.cotovelos[1 - braco].rotation.x = -1.6;
      if (q.p.is3d) q.p.anim.fixar(q.ladoSoco ? 'Punch_Left' : 'Punch_Right');
      if (q.soco <= 0) { q.soco = 0.85; q.ladoSoco = !q.ladoSoco; ctx.ferir(7); som.soco(); ctx.tremer(0.25); }
    }
  }
  // o dono tira você do carro e vai embora com ele
  function retomar(q) {
    const v = q.dono;
    ctx.expulsar(v);
    pedestres.remover(q);
    const p = criarPessoa({ simples: true });
    sentar(p, v.tipo === 'moto');
    if (v.tipo === 'moto') p.grupo.position.set(0, 0.27, -0.3);
    else p.grupo.position.set(0.42, 0.12, v.tipo === 'picape' ? 0.25 : -0.1);
    p.grupo.visible = true;
    v.modelo.add(p.grupo); v.npc = p;
    if (v.iaOrig) {
      const ia = v.iaOrig; v.iaOrig = null;
      // continua a rota do ponto mais perto de onde o carro está
      let melhor = ia.s, dm = 1e9;
      for (const sg of ia.seg) for (let u = 0; u <= 1; u += 0.05) {
        const x = sg.a[0] + (sg.b[0] - sg.a[0]) * u, z = sg.a[1] + (sg.b[1] - sg.a[1]) * u;
        const d = Math.hypot(x - v.pos.x, z - v.pos.z);
        if (d < dm) { dm = d; melhor = sg.ini + sg.L * u; }
      }
      ia.s = Math.max(2.2, Math.min(ia.total - 2.2, melhor)); ia.fuga = 8; ia.pausa = 0;
      v.ia = ia;
    }
    v.solto = false;
    ctx.mensagem('Te puxaram e tomaram de volta!');
  }
  const donoBravo = (q, v) => {
    q.hostil = true; q.dono = v; q.cerebro = cerebroDono; q.alcance = 1.2; q.velCorre = 5.8; q.apanhou = 0;
  };

  // ---------- dirigir a viatura atrás do alvo ----------
  const dirigir = (v, dt, ax, az, parar) => {
    const P = v.pol;
    const d = Math.hypot(ax - v.pos.x, az - v.pos.z);
    P.tRota -= dt;
    if (P.tRota <= 0) { P.tRota = 1.2; P.rota = d > 30 ? rota(v.pos.x, v.pos.z, ax, az) : null; P.i = 1; }
    let tx = ax, tz = az;
    if (P.rota) {
      while (P.i < P.rota.length - 1 && Math.hypot(P.rota[P.i][0] - v.pos.x, P.rota[P.i][1] - v.pos.z) < 9) P.i++;
      [tx, tz] = P.rota[Math.min(P.i, P.rota.length - 1)];
    }
    // longe da câmera: anda "nos trilhos" pela rota do GPS (não fica presa em nada)
    const cam = ctx.jogadorPos();
    if (P.rota && Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z) > 80) {
      const L = Math.hypot(tx - v.pos.x, tz - v.pos.z) || 1, passo = Math.min(L, 22 * dt);
      v.pos.x += (tx - v.pos.x) / L * passo; v.pos.z += (tz - v.pos.z) / L * passo;
      v.ang = Math.atan2(tx - v.pos.x, tz - v.pos.z) || v.ang;
      v.vel = 22; v.vx = Math.sin(v.ang) * 22; v.vz = Math.cos(v.ang) * 22; P.preso = 0; P.travado = 0;
      v.animarRodas(dt); v.ajustarAoChao(dt);
      return d;
    }
    let da = Math.atan2(tx - v.pos.x, tz - v.pos.z) - v.ang;
    da = curto(da);
    const ent = { frente: 0, lado: 0, pular: false };
    if (P.re > 0) {
      P.re -= dt; ent.frente = -1; ent.lado = Math.max(-1, Math.min(1, da * 2));
    } else {
      const velAlvo = parar && d < 14 ? 0 : Math.abs(da) > 1.3 ? 7 : Math.min(27, 9 + Math.cos(da) * 18);
      ent.lado = Math.max(-1, Math.min(1, -da * 2.4));
      ent.frente = v.vel < velAlvo - 1 ? 1 : v.vel > velAlvo + 2 ? -1 : 0;
      ent.pular = Math.abs(da) > 0.9 && v.vel > 14;
      if (ent.frente > 0 && Math.abs(v.vel) < 1.2) {
        P.preso += dt; P.travado = (P.travado || 0) + dt;
        if (P.preso > 1.4) { P.preso = 0; P.re = 1.2; }
      } else { P.preso = 0; if (Math.abs(v.vel) > 4) P.travado = 0; }
    }
    v.dirigir(dt, ent, veiculos);
    return d;
  };

  const atualizar = (dt) => {
    const j = ctx.jogadorPos(), carroJ = ctx.emVeiculo();
    piscar += dt; avisoT -= dt; pendente = Math.max(0, pendente - dt * 0.05); if (nivel === 0) pontos = Math.max(0, pontos - dt * 0.05);
    // a testemunha caiu, morreu ou sumiu antes de ligar: ninguém ficou sabendo
    if (denuncia && (denuncia.q.removido || denuncia.q.morto || !denuncia.q.ligar || denuncia.q.estado === 'caido')) { const d = denuncia; denuncia = null; d.q.ligar = null; pendente = Math.min(8, pendente + d.p * 0.7); if (d.q.morto || d.q.estado === 'caido') crime(0, 'morte', d.q); } // outra pessoa pode ter visto
    if (denuncia && denuncia.q.estado !== 'foge' && denuncia.q.estado !== 'liga' && denuncia.q.estado !== 'levanta') { denuncia.q.estado = 'foge'; denuncia.q.t = 6; denuncia.q.fx = denuncia.x; denuncia.q.fz = denuncia.z; }
    // a polícia está vendo você? Precisa de linha de visão: casa e muro no meio escondem
    let perto = false, dMin = 1e9, viatPerto = null;
    const alcV = carroJ ? 75 : 60; tVer -= dt; const olha = tVer <= 0; if (olha) tVer = 0.25;
    for (const v of viaturas) {
      const d = Math.hypot(v.pos.x - j.x, v.pos.z - j.z);
      if (v.pol.ativo && d < dMin) { dMin = d; viatPerto = v; }
      if (olha) v.pol.ve = v.pol.ativo && d < alcV && v.pol.dentro.length > 0 && (d < 12 || enxerga(v.pos.x, v.pos.z, j.x, j.z));
      if (v.pol.ve) perto = true;
      for (const q of v.pol.fora) { if (olha) { const dq = Math.hypot(q.pos.x - j.x, q.pos.z - j.z); q.ve = !q.morto && !q.removido && dq < 55 && (dq < 8 || enxerga(q.pos.x, q.pos.z, j.x, j.z)); } if (q.ve && !q.morto && !q.removido) perto = true; }
    }
    if (nivel > 0) {
      if (!busca) busca = { x: j.x, z: j.z, r: 0, some: false }; busca.r = 70 + nivel * 22;
      if (perto) { tempoFuga = 0; busca.x = j.x; busca.z = j.z; if (busca.some) { busca.some = false; ctx.mensagem('A polícia achou você!'); } }
      else {
        const fora = Math.hypot(j.x - busca.x, j.z - busca.z) > busca.r; tempoFuga += dt * (fora ? 1.6 : 0.8); // fora da área azul eles desistem mais rápido
        if (tempoFuga > 2 && !busca.some) { busca.some = true; ctx.mensagem('Perderam você de vista! Saia da área azul do mapa'); }
        if (tempoFuga > 11 + nivel * 4) { nivel = 0; pontos = 0; tempoFuga = 0; pendente = 0; busca = null; ctx.mensagem('Você despistou a polícia!'); }
      }
    } else busca = null;
    // chama mais viaturas
    const ativas = viaturas.filter((v) => v.pol.ativo && !v.explodiu).length;
    tempoSpawn -= dt;
    if (nivel > 0 && ativas < VIATURAS[nivel] && tempoSpawn <= 0) { tempoSpawn = 2.5; novaViatura(); }

    for (let i = viaturas.length - 1; i >= 0; i--) {
      const v = viaturas[i], P = v.pol;
      const d = Math.hypot(v.pos.x - j.x, v.pos.z - j.z);
      if (ctx.roubando() === v) { v.vel = 0; v.vx = v.vz = 0; continue; }
      if (v.explodiu || v.motorista === ctx.jogador) P.ativo = false;
      if (v.motorista === ctx.jogador && P.dentro.length) {
        // você roubou a viatura: o parceiro desce bravo
        for (const p of P.dentro) {
          if (p.grupo.parent !== v.modelo) continue;
          v.modelo.remove(p.grupo);
          const [x, z] = v.ponto(-1.8, 0.2);
          P.fora.push(pedestres.adicionarAgente(policialNovo(Math.random, false), x, z, { hostil: true, policial: true, vida: 100, vidaMax: 100, colete: true, carro: null, velCorre: 6, cerebro: cerebroPolicial, tiro: 1 }));
        }
        P.dentro = [];
      }
      // giroflex
      const ligado = P.ativo && (nivel > 0 || P.fora.length > 0);
      const f = Math.floor(piscar * 6) % 2;
      v.giroflex.forEach((l, k) => { l.material = ligado ? (k === f ? matSirene[k] : matSireneApagada) : (v.motorista === ctx.jogador && v.sirene && f === k ? matSirene[k] : matSireneApagada); });
      if (!P.ativo) {
        P.fora.forEach((q) => { if (q.modo === 'carro') q.modo = 'jogador'; });
        if (d > 200) removerViatura(v);
        continue;
      }
      if (P.dentro.length && v.motorista === 'policia') {
        if (nivel === 0) {
          // vai embora: dirige para longe e some
          const ax = v.pos.x + (v.pos.x - j.x), az = v.pos.z + (v.pos.z - j.z);
          dirigir(v, dt, ax, az, false);
          if (d > 160) removerViatura(v);
        } else if (P.fora.length === 0 || P.fora.every((q) => q.removido || q.morto)) {
          if (busca?.some) { // perderam você: cada viatura vasculha um ponto da área
            if (!P.vasc || Math.hypot(P.vasc[0] - v.pos.x, P.vasc[1] - v.pos.z) < 14 || (P.tVasc -= dt) < 0) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * busca.r * 0.85; P.vasc = [busca.x + Math.sin(a) * r, busca.z + Math.cos(a) * r]; P.tVasc = 14; P.tRota = 0; }
            dirigir(v, dt, P.vasc[0], P.vasc[1], false);
          } else { P.vasc = null; dirigir(v, dt, j.x, j.z, true); }
          const parado = !carroJ || Math.abs(carroJ.vel) < 2;
          if (d < 15 && Math.abs(v.vel) < 2 && parado) descer(v);
          // atira de dentro do carro quando está muito procurado
          if (nivel >= 4 && d < 25 && carroJ) {
            P.tiro -= dt;
            if (P.tiro <= 0) { P.tiro = 1.1 + Math.random(); if (enxerga(v.pos.x, v.pos.z, j.x, j.z)) atirarNoJogador(v.pos.x, v.pos.y + 1.3, v.pos.z, d); }
          }
          if (d > 260 || (P.travado > 9 && d > 40)) removerViatura(v);
        } else {
          // ainda tem policial fora: espera parado
          v.dirigir(dt, { frente: Math.abs(v.vel) > 0.5 ? -1 : 0, lado: 0, pular: false }, veiculos);
        }
      }
      P.fora = P.fora.filter((q) => !q.removido);
    }
    // luz da sirene (na viatura mais perto)
    if (viatPerto && nivel > 0 && dMin < 80) {
      luzGiro.position.set(viatPerto.pos.x, viatPerto.pos.y + 2.2, viatPerto.pos.z);
      luzGiro.color.set(Math.floor(piscar * 6) % 2 ? '#2a5bff' : '#ff2a2a');
      luzGiro.intensity = 60 * (1 - ctx.dia() * 0.7);
    } else luzGiro.intensity = 0;
    const mv = ctx.emVeiculo?.(), minha = mv?.sirene ? mv.tipo : null; som.sirene(Math.max(minha === 'viatura' ? 0.7 : 0, nivel > 0 && viatPerto ? Math.max(0, 1 - dMin / 120) : 0));
  };

  // tudo zera (preso ou morreu)
  const zerar = () => {
    pontos = 0; nivel = 0; tempoFuga = 0; pendente = 0; if (denuncia) { denuncia.q.ligar = null; denuncia.q.p.telefone = false; if (denuncia.q.estado === 'liga') { denuncia.q.estado = 'foge'; denuncia.q.t = 2; } denuncia = null; }
    for (const v of [...viaturas]) removerViatura(v);
    for (const q of pedestres.lista) if (q.dono) { q.hostil = false; }
  };

  const pontosMapa = () => {
    const pts = [];
    if (denuncia) pts.push([denuncia.q.pos.x, denuncia.q.pos.z, '#ffd23f']); // testemunha: ponto amarelo
    const cor = Math.floor(piscar * 4) % 2 ? '#2a5bff' : '#ff2a2a';
    for (const v of viaturas) if (v.pol.ativo) pts.push([v.pos.x, v.pos.z, cor]);
    for (const v of viaturas) for (const q of v.pol.fora) if (!q.removido && !q.morto) pts.push([q.pos.x, q.pos.z, '#7fa8ff']);
    for (const q of pedestres.lista) if (q.dono && q.hostil && !q.removido) pts.push([q.pos.x, q.pos.z, '#ff9b2a']);
    return pts;
  };

  // para o radar: área de busca, se estão vendo agora, e para onde cada um olha
  const radar = () => (nivel > 0 && busca ? { x: busca.x, z: busca.z, r: busca.r, some: busca.some, t: piscar, cones: [...viaturas.filter((v) => v.pol.ativo && v.pol.dentro.length).map((v) => [v.pos.x, v.pos.z, v.ang, 48]), ...viaturas.flatMap((v) => v.pol.fora.filter((q) => !q.morto && !q.removido).map((q) => [q.pos.x, q.pos.z, q.giro, 30]))] } : null);

  return {
    radar, enxerga, crime, atualizar, zerar, donoBravo, pontosMapa, definirNivel,
    get nivel() { return nivel; }, get denuncia() { return denuncia; }, get pontos() { return pontos; }, get pendente() { return pendente; }, get fugindo() { return nivel > 0 && tempoFuga > 2; },
    viaturas, dirigir, lugarSpawn,
  };
}
