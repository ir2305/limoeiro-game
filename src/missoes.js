// Dinheiro, missões e as lanchonetes por dentro.
// Tudo conversa com o jogo pelo objeto X (passado em main.js): posição, veículo, mapa, mensagens.
import { curto } from './util.js';
import { E, N } from './esticar.js';
import * as THREE from 'three';
import { chao, BARRAGEM } from './terreno.js';
import { distRua } from './estradas.js';
import { bate } from './colisao.js';
import { rota } from './gps.js';
import { Veiculo } from './veiculos.js';
import { criarPessoa, sentar } from './pessoas.js';
import { criarPessoaRB, RB, maosEm } from './rocketbox.js';
import { CASAS } from './bairros.js';
import { LANCHONETES, ALTURA_SALA } from './pizzarias.js';
import { BARBEARIAS, criarCadeira } from './barbearia.js';
import { ACADEMIAS, criarTreino } from './academia.js';
import { BOATE, criarNoite } from './boate.js';
import { criarRitmo } from './ritmo.js';
import { CORRIDA, PONTO_CORRIDA } from './pista.js';
import { ATACAREJO, POSTOS } from './saida.js';
import { CONTORNO, ESTRADAS, naRua } from './estradas.js';
import { X as PX, ZCA } from './terreno.js';

const $ = (id) => document.getElementById(id);
const real = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const CHAVE = 'limoeiro-dinheiro';

// onde começa cada serviço (a pé, de moto ou de carro). Os da lanchonete ficam no balcão, por dentro
export const PONTOS = [
  { id: 'churras', tipo: 'entrega', x: PX(518) - 80, z: ZCA - 22.4, nome: 'Comida Caseira da Cidade Alta', letra: 'E', cor: '#e2612a' },
  { id: 'frutas', tipo: 'entrega', x: -137.6, z: -86, nome: 'Galpão das Frutas', letra: 'E', cor: '#2a7d4f' },
  { id: 'taxi1', tipo: 'corrida', x: -12, z: 306, nome: 'Ponto da rodoviária', letra: 'T', cor: '#e8b52a' },
  { id: 'taxi2', tipo: 'corrida', x: PX(515) - 6, z: ZCA + 30, nome: 'Ponto da praça da Cidade Alta', letra: 'T', cor: '#e8b52a' },
  { id: 'racha1', tipo: 'racha', x: 60, z: 87.5, nome: 'Corrida até a Barragem', letra: 'C', cor: '#c62828' },
  { id: 'racha2', tipo: 'racha', x: -384, z: 2006, novo: true, nome: 'Volta do Contorno', letra: 'C', cor: '#c62828' },
  { id: 'racha3', tipo: 'racha', x: PONTO_CORRIDA[0], z: PONTO_CORRIDA[1], novo: true, nome: 'Motocross: 2 voltas', letra: '🏁', cor: '#e2612a' },
  { id: 'frete', tipo: 'frete', x: -394, z: 1862, novo: true, nome: 'Frete do Atacarejo', letra: 'F', cor: '#1f3f8f' },
  { id: 'resgate', tipo: 'resgate', x: 103.4, z: 306, nome: 'Moto roubada (Delegacia)', letra: 'R', cor: '#1f2f4a' },
];

export function criarMissoes(cena, X) {
  // ---------- dinheiro ----------
  let dinheiro = 50; try { const s = localStorage.getItem(CHAVE); if (s !== null && isFinite(+s)) dinheiro = Math.max(0, +s); } catch (e) { /* sem memória: começa com 50 */ }
  let mostrado = dinheiro; $('dinheiro').textContent = real(dinheiro);
  const ganhar = (v) => { dinheiro = Math.max(0, dinheiro + Math.round(v)); try { localStorage.setItem(CHAVE, dinheiro); } catch (e) { /* ok */ } const el = $('dinheiro'); el.classList.remove('sobe', 'desce'); void el.offsetWidth; el.classList.add(v >= 0 ? 'sobe' : 'desce'); };
  const pagar = (v) => { if (dinheiro < v) { X.mensagem('Dinheiro não dá: faltam ' + real(v - dinheiro)); X.som.batida(2); return false; } ganhar(-v); return true; };

  // ---------- painel de escolha ----------
  let opcoes = null;
  const fecharPainel = () => { opcoes = null; $('painel').classList.remove('ve'); };
  const painel = (titulo, texto, ops) => {
    opcoes = ops; const p = $('painel'); p.innerHTML = '<b></b><p></p><div></div>'; p.children[0].textContent = titulo; p.children[1].textContent = texto;
    ops.forEach(([t, f], i) => { const b = document.createElement('button'); b.textContent = (X.toque ? '' : (i + 1) + '. ') + t; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fecharPainel(); f(); }); p.children[2].appendChild(b); });
    p.classList.add('ve'); if (!X.toque && document.pointerLockElement === null) { /* o mouse já está solto */ }
  };
  const festa = (titulo, sub, ruim = false) => { const c = $('cumprida'); c.className = ''; void c.offsetWidth; c.className = 've' + (ruim ? ' ruim' : ''); c.children[0].textContent = titulo; c.children[1].textContent = sub; clearTimeout(festa.t); festa.t = setTimeout(() => { c.className = ''; }, 3600); };

  // ---------- marcas no chão ----------
  const gMarca = new THREE.CylinderGeometry(1.5, 1.5, 1.5, 24, 1, true).translate(0, 0.75, 0), mats = {};
  const matM = (cor) => mats[cor] || (mats[cor] = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  const marca = (x, z, cor, k = 1) => { const m = new THREE.Mesh(gMarca, matM(cor)); m.position.set(x, chao(x, z).h + 0.05, z); m.scale.set(k, 1, k); m.visible = false; cena.add(m); return m; };
  const SALAS = { ...LANCHONETES, ...BARBEARIAS, ...ACADEMIAS, boate: BOATE }, portas = Object.entries(SALAS).map(([id, q]) => ({ id, q, m: marca(q.porta[0], q.porta[1], q.barbearia ? '#4db0ff' : q.academia ? '#ff9f2e' : q.boate ? '#ff3fa4' : '#ffd23f', q.barbearia || q.academia ? 0.5 : 0.62) }));
  const pontos = PONTOS.map((p) => ({ p, m: marca(p.x, p.z, p.cor, p.tipo === 'entrega' ? 0.8 : 1.9) }));
  const oficinas = POSTOS.map((p) => { const s = Math.sin(p.ry), c = Math.cos(p.ry), d = p.d / 2 - 9; const x = p.x + s * d, z = p.z + c * d; return { x, z, m: marca(x, z, '#4db0ff', 1.7) }; });
  const alvoM = marca(0, 0, '#ff5c5c', 1.6), arco = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.32, 8, 28), new THREE.MeshBasicMaterial({ color: '#ff5c5c', transparent: true, opacity: 0.75, fog: false })); arco.visible = false; cena.add(arco);

  // ---------- gente das missões (cliente, passageiro, atendente) ----------
  const gente = [];
  const pessoa = (x, y, z, ry, pose = 'Idle', rb = null) => { const p = RB.pronto ? criarPessoaRB({ modeloRB: RB.bases[rb] ? rb : undefined }) : criarPessoa({ simples: true }); p.grupo.position.set(x, y, z); p.grupo.rotation.y = ry; cena.add(p.grupo); const g = { p, pose, acc: 9 }; gente.push(g); return g; };
  const tirar = (g) => { if (!g) return; cena.remove(g.p.grupo); if (g.leva) { cena.remove(g.leva); g.leva = null; } const i = gente.indexOf(g); if (i >= 0) gente.splice(i, 1); };
  const animar = (dt) => { for (const g of [...gente]) {
    const G = g.p.grupo;
    if (g.espera > 0) g.espera -= dt;
    else if (g.ir) { // andando até um ponto
      const dx = g.ir[0] - G.position.x, dz = g.ir[1] - G.position.z, d = Math.hypot(dx, dz), a = Math.min(d, (g.vel || 1.9) * dt); if (d < 0.12) { g.ir = null; g.pose = 'Idle'; g.chegou?.(); }
      else { G.position.x += dx / d * a; G.position.z += dz / d * a; G.position.y += (chao(G.position.x, G.position.z).h - G.position.y) * Math.min(1, dt * 12); g.pose = 'WalkFast'; g.olha = Math.atan2(dx, dz); }
    }
    if (g.olha !== undefined) { let q = g.olha - G.rotation.y; q = curto(q); G.rotation.y += q * Math.min(1, dt * 8); }
    if (!G.parent) continue; // já entrou em casa
    if (g.leva) { const s = Math.sin(G.rotation.y) * 0.36, q = Math.cos(G.rotation.y) * 0.36; g.leva.position.set(G.position.x + s, G.position.y + 1.08, G.position.z + q); g.leva.rotation.y = G.rotation.y; g.mao = [G.position.x + s, G.position.y + 1.08, G.position.z + q, 1, 0]; }
    // quem dança é movido pela boate
    if (!g.p.anim || g.solo || g.danca !== undefined) continue; g.acc += dt; if (g.acc > (g.mao || g.ir ? 0.02 : 0.05)) { g.p.anim.fixar(g.pose); g.p.anim.atualizar(Math.min(0.2, g.acc), 8); g.acc = 0; if (g.mao && g.p.rb) { G.updateMatrixWorld(true); maosEm(g.p, ...g.mao); } }
  } };
  // encomenda e dinheiro que passam de mão em mão
  const mPac = new THREE.MeshStandardMaterial({ color: '#c79a62', roughness: 0.9 }), mPiz = new THREE.MeshStandardMaterial({ color: '#efe6d4', roughness: 0.85 }), mNota = new THREE.MeshStandardMaterial({ color: '#5fae6b', roughness: 0.8, side: THREE.DoubleSide });
  const pacote = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mPac), nota = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.075).rotateX(-0.9), mNota); pacote.visible = nota.visible = false; pacote.castShadow = true; cena.add(pacote, nota);

  // ---------- entrar e sair das lanchonetes ----------
  let dentro = null, escuro = 0, acao = null, tranca = 1.5;
  const passar = (f) => { if (acao) return; acao = f; $('escuro').classList.add('ve'); escuro = 0.32; X.som.porta?.(); };
  const entrarSala = (id) => passar(() => {
    const q = SALAS[id], [x, z] = q.sala; dentro = { id, q, gente: [] };
    X.por(x, z + (q.fundo || 5.5) - 1.2, Math.PI, 0); tranca = 1.2; fecharPainel();
    if (q.academia) { treino.mostrar(true); diaria = false; const Y = ALTURA_SALA, S = RB.bases.Sports_Male_01 ? 'Sports_Male_01' : 'Male_Adult_09', T = RB.bases.Sports_Female_01 ? 'Sports_Female_01' : 'Female_Adult_03'; dentro.gente.push(pessoa(x + 4.6, Y, z + 4.95, Math.PI, 'Idle', T)); if (!X.leve) { dentro.gente.push(pessoa(x + 2.2, Y, z - 3.9, Math.PI, 'Idle', S), pessoa(x - 0.4, Y, z + 1.6, Math.PI * 0.8, 'Idle', S)); const e = pessoa(x + 5.7, Y + 0.17, z - 2.85, Math.PI, 'Run', T); e.p.andar = 'WalkFast'; dentro.gente.push(e); } X.mensagem('Pise no círculo amarelo de um aparelho para treinar'); return; }
    if (q.boate) { dentro.gente = noite.entrou(); return; }
    if (q.barbearia) { dentro.barbeiro = pessoa(x + 1.35, ALTURA_SALA, z - 0.4, -Math.PI * 0.6, 'Idle', 'Male_Adult_02'); dentro.gente.push(dentro.barbeiro); if (RB.pronto && !X.leve) { const s = pessoa(x - 4.3, ALTURA_SALA + 0.02, z + 1.2, Math.PI / 2, 'Sit', 'Male_Adult_05'); dentro.gente.push(s); } return; }
    dentro.gente.push(pessoa(x - 1.6, ALTURA_SALA, z - 2.95, 0)); if (RB.pronto) { dentro.gente.push(pessoa(x - 4.6, ALTURA_SALA, z + 2.4 + 0.8, Math.PI, 'Sit')); if (!X.leve) dentro.gente.push(pessoa(x + 4.9, ALTURA_SALA, z + 1.2 - 0.8, 0, 'Sit'), pessoa(x + 0.4, ALTURA_SALA, z - 3.9, Math.PI)); }
  });
  const sairSala = () => passar(() => { const q = dentro.q; if (q.academia) treino.mostrar(false); if (q.boate) noite.saiu(); for (const g of dentro.gente) tirar(g); dentro = null; fecharPainel(); X.por(q.porta[0] + Math.sin(q.olhar) * 1.7, q.porta[1] + Math.cos(q.olhar) * 1.7, q.olhar, q.olhar + Math.PI); tranca = 1.5; });

  // ---------- missões ----------
  let M = null; // { tipo, nome, t, fase, passo(dt), limpar() }
  const jog = () => X.veiculo()?.pos || X.jogador.pos;
  const perto = (x, z) => { const p = jog(); return Math.hypot(p.x - x, p.z - z); };
  const parado = () => !X.veiculo() || Math.abs(X.veiculo().vel) < 1.6;
  const alvo = (x, z, cor = '#ff5c5c') => { alvoM.material = matM(cor); alvoM.position.set(x, chao(x, z).h + 0.05, z); alvoM.visible = true; X.marcar([x, z], true); };
  const compr = (r) => r.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - r[i][0], q[1] - r[i][1]), 0);
  const fimM = () => { if (!M) return; M.limpar?.(); M = null; alvoM.visible = arco.visible = false; X.marcar(null); $('missao').classList.remove('ve'); document.body.classList.remove('emMissao'); };
  const cumprir = (v, sub) => { fimM(); ganhar(v); X.som.moeda?.(); festa('MISSÃO CUMPRIDA!', '+ ' + real(v) + (sub ? ' · ' + sub : '')); };
  const falhar = (sub) => { fimM(); festa('MISSÃO FALHOU', sub, true); };
  const comecar = (m) => { fimM(); M = m; $('missao').classList.add('ve'); document.body.classList.add('emMissao'); };

  // casa para entregar: porta virada para a rua, nem perto demais nem longe demais
  const sortearCasa = (x, z, dmin, dmax, usadas = []) => {
    for (let k = 0; k < 400; k++) {
      const c = CASAS[Math.floor(Math.random() * CASAS.length)]; if (c.comercio || !c.h) continue;
      const cx = c.ox ?? c.cx, cz = c.oz ?? c.cz, d = Math.hypot(cx - x, cz - z); if (d < dmin || d > dmax) continue;
      const s = Math.sin(c.ry), q = Math.cos(c.ry); let ok = null;
      for (let f = c.d / 2 + 1.6; f < c.d / 2 + 8; f += 0.5) { const px = cx + s * f, pz = cz + q * f, dr = distRua(px, pz); if (dr < 1.6 && dr > -1.5 && chao(px, pz).ok && !bate(px, pz, 0.5)) { ok = [px, pz]; break; } }
      if (!ok || usadas.some((u) => Math.hypot(u[0] - ok[0], u[1] - ok[1]) < 60)) continue;
      return { p: ok, casa: [cx + s * (c.d / 2 + 1.1), cz + q * (c.d / 2 + 1.1)], ry: c.ry };
    }
    return null;
  };

  const entrega = (nome, x, z, comida, n = 1 + Math.floor(Math.random() * 3)) => {
    const lista = []; let ax = x, az = z; for (let i = 0; i < n; i++) { const c = sortearCasa(ax, az, 90, 420, lista.map((q) => q.p)); if (!c) break; lista.push(c); [ax, az] = c.p; }
    if (!lista.length) { X.mensagem('Sem pedido agora, volte daqui a pouco'); return; }
    let i = 0, ganho = 0, cliente = null, est = 100;
    const m = { tipo: 'entrega', nome, t: 0, bateu(b) { if (b > 5) { est = Math.max(0, est - (b - 3) * 3); X.mensagem(est <= 0 ? 'O pedido virou bagunça!' : 'Cuidado com o pedido!'); } }, limpar() { tirar(cliente); pacote.visible = nota.visible = false; X.mochila(false); } };
    let fe = 0, te = 0, aviso = false; // fase da entrega: 0 vindo, 1 chegando em você, 2 pega, 3 paga
    const proximo = () => { const c = lista[i], p = jog(), L = compr(rota(p.x, p.z, ...c.p)); m.t += 32 + L / 7; m.L = L; m.t0 = m.t; tirar(cliente); cliente = null; fe = te = 0; aviso = false; alvo(...c.p); };
    m.passo = (dt = 0.016) => {
      const c = lista[i], d = perto(...c.p);
      m.txt = `Entregar ${comida} ${i + 1} de ${lista.length} · pedido ${Math.round(est)}%`;
      if (!cliente && d < 60) cliente = pessoa(c.casa[0], chao(...c.casa).h, c.casa[1], c.ry);
      const P = cliente?.p.grupo.position;
      if (cliente && !aviso && d < 24) { aviso = true; cliente.ir = [c.casa[0] + (c.p[0] - c.casa[0]) * 0.5, c.casa[1] + (c.p[1] - c.casa[1]) * 0.5]; } // viu você chegando e já vem saindo de casa
      if (fe && (d > 6.5 || !parado())) { fe = te = 0; alvo(...c.p); pacote.visible = nota.visible = false; if (cliente) { cliente.mao = null; cliente.ir = null; cliente.pose = 'Idle'; } } // saiu antes da hora
      if (d < 4.2 && parado() && cliente) {
        const j = jog(), v0 = X.veiculo(), h = P.y, lado = v0 ? [1, -1].map((s) => v0.ponto(s * (v0.spec.meioLarg + 0.62), 0)).sort((q, w) => Math.hypot(q[0] - P.x, q[1] - P.z) - Math.hypot(w[0] - P.x, w[1] - P.z))[0] : (() => { const L = Math.hypot(P.x - j.x, P.z - j.z) || 1; return [j.x + (P.x - j.x) / L * 0.95, j.z + (P.z - j.z) / L * 0.95]; })();
        m.t += dt; te += dt; // o relógio espera
        if (fe === 0) { fe = 1; te = 0; alvoM.visible = false; X.marcar(null); } // some o facho para dar para ver
        if (fe === 1) { const f = Math.hypot(lado[0] - P.x, lado[1] - P.z); if (f > 0.35 && te < 4) { cliente.ir = lado; cliente.vel = 2.3; } else { cliente.ir = null; cliente.pose = 'Idle'; fe = 2; te = 0; const pz = comida === 'a pizza'; pacote.material = pz ? mPiz : mPac; pacote.scale.set(pz ? 0.36 : 0.24, pz ? 0.055 : 0.28, pz ? 0.36 : 0.17); } }
        const meu = [j.x, h + (v0?.spec.montado ? 1.15 : v0 ? 1.1 : 1.12), j.z], dx = j.x - P.x, dz = j.z - P.z, D = Math.hypot(dx, dz) || 1, dele = [P.x + dx / D * 0.36, h + 1.08, P.z + dz / D * 0.36];
        if (fe >= 2) {
          cliente.olha = Math.atan2(dx, dz); const k = Math.min(1, te / 0.45), s = k * k * (3 - 2 * k), mx = (q, w, u) => q + (w - q) * u;
          if (fe === 2) { cliente.mao = [...dele, Math.min(1, te / 0.3), 0]; pacote.visible = true; pacote.position.set(mx(meu[0], dele[0], s), mx(meu[1], dele[1], s) + Math.sin(s * 3.14) * 0.12, mx(meu[2], dele[2], s)); pacote.rotation.y = cliente.olha; if (te > 0.95) { fe = 3; te = 0; } }
          else { pacote.position.set(dele[0], dele[1], dele[2]); cliente.mao = [...dele, 1, 0]; nota.visible = te < 0.55; nota.position.set(mx(dele[0], meu[0], s), mx(dele[1] + 0.12, meu[1], s) + Math.sin(s * 3.14) * 0.1, mx(dele[2], meu[2], s)); nota.rotation.y = cliente.olha; }
        }
        if (fe === 3 && te > 0.85) {
          const v = 9 + m.L * 0.03, gorj = Math.max(0, m.t / m.t0) * v * 0.6 * est / 100, tot = Math.round((v + gorj) * (est <= 0 ? 0.3 : 1)); ganho += tot; i++;
          const g = cliente, cx = pacote.clone(); g.mao = null; g.vel = 1.5; g.espera = 0.9; g.ir = c.casa; cliente = null; pacote.visible = nota.visible = false; cx.visible = true; cena.add(cx); g.leva = cx; g.chegou = () => tirar(g); setTimeout(() => tirar(g), 12000); // leva para dentro de casa
          X.som.moeda?.(); if (i < lista.length) { X.mensagem(est <= 0 ? `"Chegou todo amassado..." ${real(tot)}` : `"Valeu, meu patrão!" ${real(tot)}. Próximo pedido`); proximo(); } else cumprir(ganho, 'gorjeta incluída');
        }
      } else if (m.t <= 0) { if (ganho > 0) { const g = ganho; fimM(); ganhar(g); festa('ATRASOU!', 'Só pagaram o que chegou: ' + real(g), true); } else falhar('O cliente cansou de esperar'); }
    };
    comecar(m); X.mochila(true); proximo(); X.mensagem(`${lista.length} ${lista.length > 1 ? 'entregas' : 'entrega'}. Pega uma moto e corre!`);
  };

  const LUGARES = [['a Matriz', -8, 27], ['a rodoviária', -20, 334], ['o Hospital', -135.4, -632.5, 1], ['a FAFIDAM', -162.6, 176], ['o Atacarejo', -420, 1892, 1], ['o Supermercado Pinheiro', -90, 1919, 1], ['a Barragem', Math.round(BARRAGEM.x - 70), Math.round(BARRAGEM.z + 1), 1], ['a praça da Cidade Alta', PX(518) - 35, ZCA + 24], ['o IFCE', PX(574), ZCA + 183], ['o Bom Nome', 440, -350], ['o Roçado', -50, -522], ['a Câmara', -118, 92], ['a Delegacia', 97, 300], ['a caixa d\'água da Cidade Alta', PX(90), ZCA + 2]].map((l) => (l[1] < -1000 || l[3] ? l : [l[0], ...N(l[1], l[2])]));
  const corrida = (ponto) => {
    const v0 = X.veiculo(); if (!v0 || v0.tipo === 'bicicleta') { X.mensagem('Volte de moto ou de carro para fazer corrida'); return; }
    const p0 = jog(), ops = LUGARES.filter((l) => { const d = Math.hypot(l[1] - p0.x, l[2] - p0.z); return d > 350 && d < 4200; }), dest = [...ops[Math.floor(Math.random() * ops.length)]]; if (distRua(dest[1], dest[2]) > 1) [dest[1], dest[2]] = naRua(dest[1], dest[2], 5, 45);
    const L = compr(rota(p0.x, p0.z, dest[1], dest[2])), moto = v0.spec.montado, sp = v0.ponto(moto ? 1.6 : -1.9, -0.6);
    let pas = pessoa(sp[0], chao(...sp).h, sp[1], v0.ang + (moto ? -1 : 1) * Math.PI / 2), g = null, fase = 0, tf = 0, calma = 100;
    const m = { tipo: 'corrida', nome: moto ? 'Mototáxi' : 'Táxi', t: 45 + L / 7.5, t0: 45 + L / 7.5, bateu(b) { if (b > 5 && fase === 1) { calma = Math.max(0, calma - (b - 3) * 4); X.mensagem(calma > 0 ? '"Vai com calma, homem de Deus!"' : '"Para que eu quero descer!"'); } }, limpar() { tirar(pas); if (g) { g.grupo.parent?.remove(g.grupo); if (v0.garupa === g) v0.garupa = null; g = null; } } };
    m.passo = (dt) => {
      const v = X.veiculo(); tf += dt;
      if (fase === 0) { // sobe na garupa (ou entra pelo lado do passageiro)
        m.txt = 'Espera o passageiro subir'; if (v !== v0) { falhar('O passageiro desistiu'); return; }
        v0.vx *= 0.8; v0.vz *= 0.8; const [bx, bz] = v0.ponto(moto ? 0.35 : -0.95, moto ? -0.6 : 0.1), k = Math.min(1, dt * 4), G = pas.p.grupo; pas.pose = 'Walk'; G.position.x += (bx - G.position.x) * k; G.position.z += (bz - G.position.z) * k; G.rotation.y = Math.atan2(v0.pos.x - G.position.x, v0.pos.z - G.position.z);
        if (tf > 1.1) { tirar(pas); pas = null; g = criarPessoa({ simples: true }); sentar(g, moto); if (moto) g.grupo.position.set(0, 0.33, -0.72); else { const A = { picape: [-0.4, 0.12, 0.25] }[v0.tipo] || (v0.spec.caminhao ? [-0.55, 1.05, 2] : [-0.36, -0.1, -0.08]); g.grupo.position.set(...A); g.grupo.scale.setScalar(0.92); } v0.modelo.add(g.grupo); if (moto) v0.garupa = g; v0.susp.vr -= 1.1; v0.susp.vp += 0.5; fase = 1; alvo(dest[1], dest[2]); X.mensagem(`"Me leva para ${dest[0]}!"`); }
        return;
      }
      m.txt = `Levar para ${dest[0]} · calma ${Math.round(calma)}%`;
      if (moto && v0.garupa !== g) { g = null; falhar('O passageiro caiu da moto'); return; }
      if (v0.explodiu) { falhar('O veículo explodiu'); return; }
      if (calma <= 0) { falhar('O passageiro ficou com medo e desceu'); return; }
      if (m.t <= 0) { falhar('Demorou demais'); return; }
      if (v === v0 && perto(dest[1], dest[2]) < 7 && parado()) { const base = 12 + L * 0.05; const [ex, ez] = v0.ponto(moto ? 1.3 : -1.7, 0); m.limpar(); const s = pessoa(ex, chao(ex, ez).h, ez, v0.ang + Math.PI / 2); setTimeout(() => tirar(s), 9000); v0.susp.vr += 1.1; cumprir(base * (0.7 + 0.3 * calma / 100) + Math.max(0, m.t / m.t0) * base * 0.5, dest[0]); }
      else if (v !== v0) m.txt = 'Volte para o veículo';
    };
    comecar(m); void ponto;
  };

  const racha = (ponto) => {
    const v0 = X.veiculo(); if (!v0) { X.mensagem('A corrida é de carro ou de moto'); return; }
    const pl = ponto.id === 'racha1' ? [...[[60, 92], [440, 92], [500, 98]].map((p) => E(...p)), [1036, 179], [1095, 221], ...ESTRADAS.find((e) => e.nome === 'Rua Tenente Sebastião').pts.filter((p) => p[1] < 1130), ...ESTRADAS.find((e) => e.nome === 'Estrada das Pedrinhas').pts.slice(0, -2)] : ponto.id === 'racha3' ? CORRIDA : CONTORNO, terra = ponto.id === 'racha3';
    if (terra && v0.tipo !== 'moto') { X.mensagem('Aqui só corre de moto: pegue uma na largada'); return; }
    const cp = []; for (let i = 0; i < pl.length - 1; i++) { const [ax, az] = pl[i], [bx, bz] = pl[i + 1], L = Math.hypot(bx - ax, bz - az), n = terra ? 1 : Math.max(1, Math.round(L / 85)); for (let k = 1; k <= n; k++) cp.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
    const L = compr(pl); let i = 0, tempo = 0, larga = 3; const [ouro, prata, bronze] = terra ? [L / 12.8, L / 10.6, L / 7.8] : [L / 19, L / 14.5, L / 10];
    const m = { tipo: 'racha', nome: ponto.nome, t: null };
    const por = () => { const c = cp[i], d = cp[Math.min(i + 1, cp.length - 1)], a = i ? cp[i - 1] : pl[0]; arco.position.set(c[0], chao(c[0], c[1]).h + 2.6, c[1]); arco.rotation.y = Math.atan2((i < cp.length - 1 ? d[0] : c[0]) - a[0], (i < cp.length - 1 ? d[1] : c[1]) - a[1]); arco.visible = true; alvoM.visible = false; X.marcar(c, true); };
    m.passo = (dt) => {
      if (larga > 0) { const a = Math.ceil(larga); larga -= dt; v0.vx = v0.vz = v0.vel = 0; if (Math.ceil(larga) !== a) { X.som.bip?.(larga <= 0); X.mensagem(larga <= 0 ? 'VAI!' : String(Math.ceil(larga))); } m.txt = 'Preparar...'; return; }
      tempo += dt; m.txt = `${i} de ${cp.length} · ${tempo.toFixed(1)} s · ouro ${ouro.toFixed(0)} s`;
      if (perto(cp[i][0], cp[i][1]) < 8.5) { i++; X.som.bip?.(false); if (i >= cp.length) { const v = tempo <= ouro ? L * 0.13 : tempo <= prata ? L * 0.08 : tempo <= bronze ? L * 0.045 : 0; if (v) cumprir(v, (tempo <= ouro ? 'OURO' : tempo <= prata ? 'PRATA' : 'BRONZE') + ' em ' + tempo.toFixed(1) + ' s'); else falhar('Chegou tarde: ' + tempo.toFixed(1) + ' s'); return; } por(); }
      else if (tempo > bronze + 25) falhar('Acabou o tempo');
      else if (!X.veiculo() && (m.fora = (m.fora || 0) + dt) > 12) falhar('Abandonou a corrida'); else if (X.veiculo()) m.fora = 0;
    };
    comecar(m); por(); X.mensagem('3');
  };

  // veículo que a missão criou: some quando começa outra (se ninguém está usando), para não juntar carro parado
  const meus = []; const guardar = (v) => { meus.push(v); return v; };
  const faxina = () => { for (let i = meus.length - 1; i >= 0; i--) { const v = meus[i], p = jog(); if (v === X.veiculo() || Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 60) continue; const k = X.veiculos.indexOf(v); if (k >= 0) X.veiculos.splice(k, 1); cena.remove(v.modelo); meus.splice(i, 1); } };
  const frete = () => {
    faxina();
    const D = [['o mercadinho da Cidade Alta', PX(518) + 170, ZCA + 125], ['a Boa Fé', 60, -700], ['o Mercado da Carne', -150, -76], ['os Populares', 426, 560]].map((l) => (l[1] < -1000 || l[3] ? l : [l[0], ...N(l[1], l[2])])), d = [...D[Math.floor(Math.random() * D.length)]]; [d[1], d[2]] = naRua(d[1], d[2], 6); // a chegada é sempre no asfalto (a da Boa Fé caía num terreno atrás das casas e o caminhão ficava preso)
    let v = X.veiculos.find((q) => q.spec.caminhao && !q.ia && !q.npc && !q.explodiu && Math.hypot(q.pos.x - ATACAREJO.x, q.pos.z - ATACAREJO.z) < 90);
    if (!v) { v = guardar(new Veiculo('cacambao', null, -396, 1852, 0)); cena.add(v.modelo); X.veiculos.push(v); }
    v.vida = 160; let carga = 100; const L = compr(rota(v.pos.x, v.pos.z, d[1], d[2])); let fase = 0;
    const m = { tipo: 'frete', nome: 'Frete', t: 80 + L / 6, bateu(b) { if (b > 5 && fase) { carga = Math.max(0, carga - (b - 3) * 3.5); X.mensagem('A carga está quebrando!'); } } };
    m.passo = () => {
      if (v.explodiu) { falhar('O caminhão já era'); return; } if (m.t <= 0) { falhar('Demorou demais'); return; } if (carga <= 0) { falhar('A carga quebrou toda'); return; }
      if (!fase) { m.txt = 'Entre no caminhão'; alvoM.position.set(v.pos.x, v.pos.y, v.pos.z); if (X.veiculo() === v) { fase = 1; alvo(d[1], d[2]); X.mensagem(`Leva a carga para ${d[0]} sem bater`); } return; }
      m.txt = X.veiculo() === v ? `Levar para ${d[0]} · carga ${Math.round(carga)}%` : 'Volte para o caminhão';
      if (X.veiculo() === v && perto(d[1], d[2]) < 9 && parado()) cumprir((40 + L * 0.09) * carga / 100, 'carga ' + Math.round(carga) + '%');
    };
    comecar(m); alvo(v.pos.x, v.pos.z, '#ffd23f');
  };

  const resgate = () => {
    faxina();
    const L = [[-1200, 1210], [540, 610], [200, -705], [-330, 60], [-640, 1090], [430, 700]].map((p) => E(...p)).filter(([a, b]) => chao(a, b).ok), [x0, z0] = L[Math.floor(Math.random() * L.length)]; let x = x0, z = z0;
    for (let k = 0; k < 60 && (bate(x, z, 1.4) || !chao(x, z).ok); k++) { x = x0 + (Math.random() - 0.5) * 24; z = z0 + (Math.random() - 0.5) * 24; }
    const v = guardar(new Veiculo('moto', '#e2612a', x, z, Math.random() * 6)); cena.add(v.modelo); X.veiculos.push(v); let fase = 0, caras = [];
    const m = { tipo: 'resgate', nome: 'Moto roubada', t: null };
    m.passo = () => {
      if (v.explodiu) { falhar('A moto foi destruída'); return; }
      if (!fase) {
        m.txt = 'Ache a moto laranja roubada'; const d = perto(v.pos.x, v.pos.z);
        if (d < 26 && !caras.length) { for (const s of [-1, 1]) { const [a, b] = v.ponto(s * 2.2, 1.2), q = X.pedestres.adicionarAgente(criarPessoa(), a, b, { vida: 70 }); X.brigar(q, v); caras.push(q); } X.mensagem('Os ladrões te viram! Derrube os dois primeiro'); }
        if (X.veiculo() === v) { fase = 1; alvo(...N(100, 306)); X.mensagem('Agora leva a moto para a Delegacia'); }
        return;
      }
      m.txt = X.veiculo() === v ? 'Levar a moto para a Delegacia' : 'Volte para a moto';
      if (X.veiculo() === v && perto(...N(100, 306)) < 9 && parado()) cumprir(140, 'o dono agradece');
    };
    comecar(m); alvo(x, z);
  };

  // ---------- chegou numa marca ----------
  let naMarca = null; const cadeira = criarCadeira(cena, { ...X, som: X.som, pagar: (v) => pagar(v), passar: (f) => passar(f) });
  const ritmo = criarRitmo({ toque: X.toque }); let diaria = false; const extra = { ...X, som: X.som, pagar: (v) => pagar(v), passar: (f) => passar(f), painel: (...a) => painel(...a), fecharPainel: () => fecharPainel(), festa: (...a) => festa(...a), pessoa, tirar: (g) => tirar(g) };
  const treino = criarTreino(cena, extra, ritmo), noite = criarNoite(cena, extra, ritmo);
  const abrirBarbeiro = () => painel(dentro.q.nome, 'Fala, meu patrão! Vai dar um trato no visual?', [['Sentar na cadeira', () => cadeira.sentar(dentro.barbeiro)], ['Só olhando', () => {}]]);
  const abrirPonto = (p) => {
    const nao = ['Agora não', () => {}];
    if (p.tipo === 'entrega') painel(p.nome, 'Tem pedido para entregar. Quanto mais rápido e inteiro chegar, maior a gorjeta.', [['Fazer entregas', () => entrega(p.nome, p.x, p.z, p.id === 'frutas' ? 'as frutas' : 'o churrasco')], nao]);
    else if (p.tipo === 'corrida') painel(p.nome, X.veiculo() && X.veiculo().tipo !== 'bicicleta' ? 'Tem passageiro esperando. Dirija com calma.' : 'Venha de moto ou de carro para levar passageiro.', X.veiculo() && X.veiculo().tipo !== 'bicicleta' ? [['Levar passageiro', () => corrida(p)], nao] : [['Entendi', () => {}]]);
    else if (p.tipo === 'racha') painel(p.nome, X.veiculo() ? 'Passe em todos os arcos. Ouro, prata ou bronze pelo tempo.' : 'Venha de carro ou de moto para correr.', X.veiculo() ? [['Correr', () => racha(p)], nao] : [['Entendi', () => {}]]);
    else if (p.tipo === 'frete') painel(p.nome, 'Leve o Caçambão carregado. Cada batida desconta da carga.', [['Pegar o frete', frete], nao]);
    else if (p.tipo === 'resgate') painel('Delegacia', 'Roubaram uma moto laranja. Traga de volta e receba R$ 140. Os ladrões podem reagir.', [['Aceitar', resgate], nao]);
  };
  const abrirBalcao = () => {
    const q = dentro.q; const ops = [];
    if (!M) ops.push(['Pegar entregas', () => { const id = dentro.id; entrega(q.nome, q.porta[0], q.porta[1], id === 'hey' ? 'o hambúrguer' : 'a pizza'); }]);
    ops.push([dentro.id === 'hey' ? 'Comer um Hey Clássico (R$ 15)' : 'Comer uma fatia (R$ 12)', () => { if (pagar(dentro?.id === 'hey' ? 15 : 12)) { X.curar(); X.mensagem('Barriga cheia, vida cheia!'); } }], ['Só olhando', () => {}]);
    painel(q.nome, M ? 'Termine o serviço atual para pegar outro.' : 'Boa! Vai querer o quê?', ops);
  };

  let tVis = 0, tTxt = 0;
  const atualizar = (dt) => {
    if (acao && (escuro -= dt) <= 0) { const f = acao; acao = null; f(); setTimeout(() => $('escuro').classList.remove('ve'), 120); }
    if (tranca > 0) tranca -= dt;
    if (mostrado !== dinheiro) { const p = Math.max(1, Math.abs(dinheiro - mostrado) * Math.min(1, dt * 6)); mostrado = mostrado < dinheiro ? Math.min(dinheiro, mostrado + p) : Math.max(dinheiro, mostrado - p); $('dinheiro').textContent = real(mostrado); }
    animar(dt);
    const p = jog(), v = X.veiculo(), t = performance.now() / 1000;
    if ((tVis -= dt) <= 0) { tVis = 0.3; for (const o of [...portas, ...pontos, ...oficinas]) o.m.visible = !dentro && Math.abs(o.m.position.x - p.x) < 110 && Math.abs(o.m.position.z - p.z) < 110 && !(M && pontos.includes(o)); }
    for (const c in mats) mats[c].opacity = 0.3 + Math.sin(t * 3) * 0.09;
    if (X.fim()) { fecharPainel(); if (M) falhar('Você não chegou lá'); naMarca = null; return; }
    if (acao) return;
    if (dentro) {
      if (cadeira.ativa || treino.ativa || noite.ativa) { naMarca = null; return; }
      const [x, z] = dentro.q.sala, lx = p.x - x, lz = p.z - z;
      if (lz > (dentro.q.fundo || 5.5) - 0.75 && Math.abs(lx) < 1 && tranca <= 0) { sairSala(); return; }
      if (dentro.q.academia) { treino.ocioso(dt); const k = tranca <= 0 ? treino.perto(p.x, p.z) : null; if (k && naMarca !== k) { naMarca = k; treino.oferecer(k, painel, diaria, () => (diaria = pagar(10))); } else if (!k && naMarca) { naMarca = null; fecharPainel(); } return; }
      if (dentro.q.boate) { const k = tranca <= 0 ? noite.perto(p.x, p.z) : null; if (k && naMarca !== k) { naMarca = k; noite.abrir(k); } else if (!k && naMarca) { naMarca = null; fecharPainel(); } return; }
      if (dentro.q.barbearia) { const nc = cadeira.perto(p.x, p.z) && tranca <= 0; if (nc && naMarca !== 'cadeira') { naMarca = 'cadeira'; abrirBarbeiro(); } else if (!nc && naMarca === 'cadeira') { naMarca = null; fecharPainel(); } return; }
      const nb = lz < -0.6 && lz > -1.6 && lx > -5 && lx < 2.6; if (nb && naMarca !== 'balcao') { naMarca = 'balcao'; abrirBalcao(); } else if (!nb && naMarca === 'balcao') { naMarca = null; fecharPainel(); }
    } else {
      if (!v && tranca <= 0 && !X.ocupado()) for (const o of portas) { const d = perto(...o.q.porta); if (o.q.boate) { if (d < o.q.raio) noite.porta(() => entrarSala(o.id)); else if (d > 1.6) noite.longe(); } else if (d < (o.q.raio || 0.95)) { entrarSala(o.id); return; } }
      let q = null;
      if (!M && parado()) for (const o of pontos) if (perto(o.p.x, o.p.z) < (o.p.tipo === 'entrega' ? 2 : 3.4)) q = o;
      if (!q && v && parado() && v.tipo !== 'bicicleta') for (const o of oficinas) if (perto(o.x, o.z) < 3.6) q = o;
      if (q && q !== naMarca) { naMarca = q; if (q.p) abrirPonto(q.p); else { const dano = (v.vida ?? 100) < 99; painel('Posto', dano ? 'Quer deixar o motor novo?' : 'Tudo certo com o seu veículo.', dano ? [['Consertar (R$ 40)', () => { if (pagar(40)) { v.vida = v.spec.caminhao ? 160 : v.tipo === 'moto' ? 60 : 100; v.fogo = 0; X.mensagem('Motor consertado!'); } }], ['Agora não', () => {}]] : [['Valeu', () => {}]]); } }
      else if (!q && naMarca) { naMarca = null; fecharPainel(); }
    }
    if (M) {
      const m = M; if (m.t !== null && !dentro) m.t -= dt; m.passo(dt);
      if (M && (tTxt -= dt) <= 0) { tTxt = 0.1; $('missao').children[0].textContent = M.nome; $('missao').children[1].textContent = M.txt || ''; const s = $('missao').children[2]; s.textContent = M.t === null ? '' : Math.floor(Math.max(0, M.t) / 60) + ':' + String(Math.floor(Math.max(0, M.t) % 60)).padStart(2, '0'); s.classList.toggle('pouco', M.t !== null && M.t < 15); }
      arco.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
    }
  };
  $('missao').children[3].addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (M) falhar('Você desistiu'); });

  return {
    atualizar, ganhar, fecharPainel, painel, festa, pagar, passar, lugares: () => LUGARES,
    tecla(n) { if (!opcoes || !opcoes[n - 1]) return false; const f = opcoes[n - 1][1]; fecharPainel(); f(); return true; },
    bateu(b) { M?.bateu?.(b); },
    parar() { if (M) { try { fimM(); } catch (e) { M = null; X.marcar(null); } $('missao').classList.remove('ve'); document.body.classList.remove('emMissao'); } if (dentro) this.sairDireto(); },
    multa(tipo) { const v = Math.min(dinheiro, tipo === 'preso' ? 60 : 30); if (v > 0) ganhar(-v); return v; },
    sairDireto() { if (!dentro) return; if (dentro.q.boate) noite.saiu(); if (dentro.q.academia) treino.mostrar(false); for (const g of [...dentro.gente]) tirar(g); dentro = null; fecharPainel(); tranca = 2; document.body.classList.remove('na-cadeira'); }, usa: (v) => !!M && meus.includes(v), get dentro() { return dentro; }, get corte() { return cadeira.ativa ? cadeira : treino.ativa ? treino : noite.ativa ? noite : null; }, treino, noite, ritmo, cadeira, get painelAberto() { return !!opcoes; }, get ativa() { return M; }, get dinheiro() { return dinheiro; }, get ocupada() { return !!acao; },
    mapaPos() { return dentro ? dentro.q.porta : null; },
    _: { pessoa, tirar: (g) => tirar(g), entrarSala, sairSala, entrega, corrida, racha, frete, resgate, pontos: PONTOS, portas, sortearCasa },
  };
}
