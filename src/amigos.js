// Jogar junto (Parte 74): cada um roda a sua cidade; pela "sala" da página (window.claude → room) vai só o necessário:
// onde estou, o que faço, em que veículo, a hora e o que falei. Trânsito, polícia e missões são de cada um.
// Tudo que chega de fora é conferido (números, tamanhos, tipos) e texto só entra na tela por textContent.
import * as THREE from 'three';
import { Jogador } from './jogador.js';
import { Veiculo, TIPOS } from './veiculos.js';
import { RB, CIVIS_RB } from './rocketbox.js';
import { modeloArma, ARMAS } from './arma.js';
import { curto } from './util.js';

const CORES = ['#ffb02e', '#35c4ff', '#ff6b9d', '#7ddb5a', '#c792ff', '#ff7a4d', '#4fe0c0'], MAX = 7, ATRASO = 170;
const ESTILOS = ['rua', 'motoneta', 'trilha', 'esportiva'];
const FRASES = ['Bora!', 'Vem cá!', 'Tô chegando', 'Me segue', 'Espera aí', 'Olha a polícia!', 'Kkkkk', 'Valeu!'];
const num = (v, lim = 1e4, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : d), r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const texto = (s, n) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '');
const semente = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; p?.append(e); return e; };

export function criarAmigos(X) {
  const $ = (i) => document.getElementById(i), gente = new Map(), entrei = Date.now(), bt = $('bt-amigos'), painel = $('amigos'), log = $('conversa'), tags = $('nomes');
  let sala = null, ligado = false, nick = '', falas = [], tEnvio = 0, ultimo = '', tVivo = 0, vHora = 0, tiros = 0, balasAnt = null, armaAnt = null, tLista = 0, aberto = false, meuCarro = null;
  let corpo = 2 * Math.floor(Math.random() * 6); // como o amigo me vê: par = homem, ímpar = mulher (lista CIVIS_RB)
  try { nick = texto(localStorage.getItem('limoeiro-nome'), 14); const c = localStorage.getItem('limoeiro-corpo'); if (/^\d+$/.test(c || '')) corpo = +c % 12; } catch (e) { /* ok */ }

  // ---------- o que eu mando ----------
  const meuEstado = () => {
    const J = X.jogador, v = X.veiculo(), porta = X.porta(), A = X.arma.estado, m = J.modelo.position, o = { n: nick, h: r3(X.hora()), hv: vHora, e: entrei, s: tiros, b: corpo };
    if (porta) { o.p = [r2(porta[0]), 0, r2(porta[1])]; o.i = 1; return o; }
    if (v) { const q = v.modelo.position, R = v.modelo.rotation; o.p = [r2(q.x), r2(q.y), r2(q.z)]; o.v = [v.tipo, v.estilo || 0, typeof v.cor === 'string' ? v.cor : 0, r2(v.ang), r2(v.vel), r2(v.esterco || 0), r2(R.x), r2(R.z), v.explodiu ? 1 : 0]; return o; }
    o.p = [r2(m.x), r2(J.manobra ? m.y : J.pos.y), r2(m.z)]; o.g = r2(curto(J.giro)); o.k = r2(J.velAtual); o.d = r2(Math.atan2(J.dmx ?? 0, J.dmz ?? 1));
    let f = 0; if (J.noChao) f |= 1; if (J.nadando) f |= 2; if (J.abaixado) f |= 4; if (X.caido()) f |= 8; if (J.mirando !== false && J.armado) f |= 16; o.f = f;
    if (A.armado) { o.a = A.atual; o.m = r2(J.pitchMira || 0); }
    return o;
  };
  const mandar = (dt) => {
    const A = X.arma.estado, b = A.balas; if (A.armado && armaAnt === A.atual && balasAnt !== null && b < balasAnt) tiros = (tiros + 1) % 1000; balasAnt = b; armaAnt = A.atual;
    tEnvio -= dt; tVivo -= dt; if (tEnvio > 0) return; tEnvio = 0.08;
    const e = meuEstado(), k = JSON.stringify([e.p, e.v, e.g, e.k, e.f, e.a, e.m, e.s, e.n, e.i, e.hv, e.b]); if (k === ultimo && tVivo > 0) return; // parado: não gasta internet
    ultimo = k; tVivo = 2; e.t = Date.now() - entrei; sala.presence({ j: e, c: falas }).catch(() => {});
  };

  // ---------- quem chega ----------
  const novo = (p) => {
    const h = semente(p.peer), usadas = new Set([...gente.values()].map((g) => g.cor)), cor = CORES.find((c, i) => i >= h % 3 && !usadas.has(c)) || CORES[h % CORES.length];
    const G = { id: p.peer, cor, nome: 'Amigo', est: [], off: Infinity, J: null, v: null, chave: '', visto: null, tag: el('div', 'nome', tags), x: 0, y: 0, z: 0, pronto: false, tiros: null, arma: null, armas: {} };
    G.tag.style.setProperty('--cor', cor); G.nm = el('b', '', G.tag); G.dist = el('i', '', G.tag); G.fala = el('p', '', G.tag); gente.set(p.peer, G); return G;
  };
  const sumir = (G) => { if (G.J) { X.cena.remove(G.J.modelo); G.J = null; } largar(G, true); G.tag.remove(); gente.delete(G.id); };
  const ler = (G, p, agora) => {
    const j = p.presence?.j; if (!j || !Array.isArray(j.p)) return false;
    const nome = texto(j.n, 14) || 'Amigo'; if (nome !== G.nome || !G.nm.textContent) { G.nome = nome; G.nm.textContent = nome; tLista = 0; }
    const e = { t: num(j.t, 1e12), x: num(j.p[0]), y: num(j.p[1], 500), z: num(j.p[2]), g: num(j.g, 7), k: num(j.k, 12), d: num(j.d, 7), f: num(j.f, 255, 1) | 0, a: Number.isInteger(j.a) && ARMAS[j.a] ? j.a : null, m: num(j.m, 1.6), i: !!j.i, v: null };
    if (Array.isArray(j.v) && Object.hasOwn(TIPOS, j.v[0])) { const w = j.v; e.v = { tipo: w[0], estilo: ESTILOS.includes(w[1]) ? w[1] : undefined, cor: /^#[0-9a-f]{6}$/i.test(w[2]) ? w[2] : null, ang: num(w[3], 1e3), vel: num(w[4], 80), est: num(w[5], 2), rx: num(w[6], 4), rz: num(w[7], 4) }; }
    const L = G.est[G.est.length - 1]; if (!L || e.t > L.t) { G.off = Math.min(G.off + 0.5, agora - e.t); G.est.push(e); if (G.est.length > 12) G.est.shift(); }
    const bo = Math.abs(num(j.b, 11)) | 0; if (bo !== G.bo) { G.bo = bo; if (G.J) { X.cena.remove(G.J.modelo); G.J = null; G.arma = null; G.armas = {}; } }
    const s = num(j.s, 1000) | 0; if (G.tiros !== null && s !== G.tiros) G.atirou = true; G.tiros = s;
    G.hora = { h: num(j.h, 24), v: num(j.hv, 1e6), e: num(j.e, 1e14) };
    const C = Array.isArray(p.presence.c) ? p.presence.c.slice(-4) : []; const ini = G.visto === null; if (ini) G.visto = 0;
    for (const c of C) { const id = Array.isArray(c) ? num(c[0], 1e14) : 0; if (id <= G.visto) continue; G.visto = id; const tx = texto(c[1], 120); if (tx && !ini) ouvir(G, tx); }
    return true;
  };
  const mudou = (ch) => {
    const agora = performance.now(), vivos = new Set();
    for (const p of ch.peers) { if (p.sameTab || p.kind !== 'viewer' || !p.presence?.j) continue; if (!gente.has(p.peer) && gente.size >= MAX) continue; vivos.add(p.peer);
      let G = gente.get(p.peer); const chegou = !G; if (chegou) G = novo(p); if (G.ref === p) continue; G.ref = p; ler(G, p, agora);
      if (chegou) { avisar(G, 'entrou no mapa'); tLista = 0; } }
    for (const G of [...gente.values()]) if (!vivos.has(G.id)) { avisar(G, 'saiu do mapa'); sumir(G); tLista = 0; }
    contar();
  };
  // a mesma hora para todos: vale a de quem mexeu no relógio por último; sem ninguém mexer, a de quem chegou primeiro
  const acertarHora = () => { let M = { v: vHora, e: entrei, h: null }; for (const G of gente.values()) if (G.hora && (G.hora.v > M.v || (G.hora.v === M.v && G.hora.e < M.e))) M = G.hora; if (M.h === null) return; let d = M.h - X.hora(); if (d > 12) d -= 24; if (d < -12) d += 24; vHora = M.v; if (Math.abs(d) > 0.12) X.porHora(M.h); };

  // ---------- o amigo na minha cidade ----------
  const vestir = (G) => { const n = CIVIS_RB[G.bo || 0]; G.J = new Jogador(X.cena, RB.bases[n] ? n : undefined); G.J.semAgua = true; G.J.extraBate = null; };
  const armar = (G, a) => {
    if (G.arma === a) return; G.arma = a; const d = a === null ? null : ARMAS[a], J = G.J; for (const m of Object.values(G.armas)) m.visible = false;
    J.tipoArma = d?.tipo || null; J.armaId = d?.id || null; if (!d || d.id === 'soco' || !J.suporteArma) return;
    if (!G.armas[d.id]) { G.armas[d.id] = modeloArma(d.id); J.suporteArma.add(G.armas[d.id]); } G.armas[d.id].visible = true;
  };
  // pegou um carro: se ele está parado na minha cidade também, some daqui (senão ficavam dois). Largou: fica estacionado de verdade, eu posso pegar
  const pegar = (G, w) => {
    const V = X.veiculos; let m = null, md = 11; for (const v of V) { if (v.tipo !== w.tipo || v === X.veiculo() || v.ia || v.npc || v.pol || v.motorista || v.explodiu || (w.cor && v.cor !== w.cor)) continue; const d = Math.hypot(v.pos.x - G.x, v.pos.z - G.z); if (d < md) { md = d; m = v; } }
    if (m) tirar(m); if (G.deixou && G.deixou !== m && G.deixou !== X.veiculo() && V.includes(G.deixou) && Math.hypot(G.deixou.pos.x - X.jogador.pos.x, G.deixou.pos.z - X.jogador.pos.z) > 60) tirar(G.deixou); G.deixou = null;
    G.v = new Veiculo(w.tipo, w.cor, G.x, G.z, w.ang, w.estilo); X.cena.add(G.v.modelo);
  };
  const tirar = (v) => { const i = X.veiculos.indexOf(v); if (i >= 0) X.veiculos.splice(i, 1); X.cena.remove(v.modelo); if (v.vaga) { v.vaga.usada = false; v.vaga = null; } };
  const largar = (G, some) => { const v = G.v; G.v = null; G.chave = ''; if (!v) return; if (some || X.veiculos.length > 170 || !Number.isFinite(v.pos.x)) { X.cena.remove(v.modelo); return; } v.vel = v.vx = v.vz = v.w = v.esterco = 0; v.guiado = false; v.inclina = 0; v.casa = [v.pos.x, v.pos.z, v.ang]; v.pos.y = X.chao(v.pos.x, v.pos.z).h; v.ajustarAoChao(0); X.veiculos.push(v); G.deixou = v; };

  const mover = (G, dt, agora) => {
    const E = G.est, alvo = agora - G.off - ATRASO; if (!E.length) return; let a = E[0], b = a; for (let i = 0; i < E.length; i++) { b = E[i]; if (b.t >= alvo) break; a = b; }
    let u = b.t > a.t ? Math.max(0, Math.min(1, (alvo - a.t) / (b.t - a.t))) : 1; if (b.t - a.t > 1500) u = alvo >= b.t - 100 ? 1 : 0; // ficou parado e voltou a andar: não desliza devagar
    const pulo = Math.hypot(b.x - a.x, b.z - a.z) > 45; if (pulo) u = 1; const mix = (p, q) => p + (q - p) * u, mixA = (p, q) => p + curto(q - p) * u, S = u > 0.5 ? b : a;
    G.x = mix(a.x, b.x); G.y = mix(a.y, b.y); G.z = mix(a.z, b.z); G.S = S; G.pronto = true; if (G.v && S.v) { G.v.pos.set(G.x, G.y, G.z); G.v.ang = S.v.ang; }
    const P = X.camera.position, d = G.longe = Math.hypot(G.x - P.x, G.z - P.z), some = S.i || d > 420;
    if (some) { if (G.J) G.J.modelo.visible = false; if (G.v && S.i) largar(G); if (G.v) G.v.modelo.visible = false; if (!S.v && G.v) largar(G); return; }
    if (!G.J) vestir(G); const J = G.J; J.modelo.visible = true;
    if (S.v) {
      const w = S.v, k = w.tipo + w.cor + w.estilo; if (G.chave !== k) { largar(G); pegar(G, w); G.chave = k; armar(G, null); }
      const v = G.v, A = a.v && b.v ? [a.v, b.v] : [w, w]; v.ang = mixA(A[0].ang, A[1].ang); v.vel = mix(A[0].vel, A[1].vel); v.esterco = mix(A[0].est, A[1].est); v.pos.set(G.x, G.y, G.z);
      v.modelo.position.set(G.x, G.y, G.z); v.modelo.rotation.set(mixA(A[0].rx, A[1].rx), v.ang, mixA(A[0].rz, A[1].rz), 'YXZ'); v.detalhe(P.x, P.z, X.leve ? 45 : 80, 420, X.leve ? 40 : 90); v.modelo.visible = true;
      v.animarRodas(dt);
      if (d < 160) { if (v.spec.montado) J.montar(v, dt); else J.sentarCarro(v, dt); } else J.modelo.visible = false;
      return;
    }
    if (G.v) largar(G);
    armar(G, S.a); J.pos.set(G.x, G.y, G.z); J.giro = mixA(a.g, b.g); const v = J.velAtual = mix(a.k, b.k), dir = mixA(a.d, b.d); J.dmx = Math.sin(dir); J.dmz = Math.cos(dir);
    J.noChao = !!(S.f & 1); J.nadando = !!(S.f & 2); J.abaixado = !!(S.f & 4); J.abaixoK = (J.abaixoK || 0) + ((J.abaixado ? 1 : 0) - (J.abaixoK || 0)) * Math.min(1, dt * 8); J.vy = dt > 0 ? Math.max(-9, Math.min(6, (G.y - (G.yA ?? G.y)) / dt)) : 0; G.yA = G.y;
    J.armado = S.a !== null; J.mirando = !!(S.f & 16); J.pitchMira = S.m; J.yawMira = J.giro; J.tempo += dt; if (J.nadando) { J.fNado = (J.fNado || 0) + dt * (1.9 + v * 1.75); J.qNado = v > 0.55 ? 1 : 0; }
    if (G.atirou) { G.atirou = false; J.coice(0.5); if (d < 200) X.som.tiro(ARMAS[S.a]?.id || 'pistola', d); }
    if (d > 160 && (G.pula = !G.pula)) { J.modelo.position.copy(J.pos); return; }
    if (S.f & 8) { J.modelo.position.copy(J.pos); J.modelo.rotation.set(0, J.giro, 0); J.pose3d('Death', dt); return; }
    const sg = Math.sin(J.giro), cg = Math.cos(J.giro); J.fase += dt * v * 3; if (J.boneco3d) J.animar3d(dt, v, J.dmx * sg + J.dmz * cg, J.dmx * cg - J.dmz * sg, v > 0.15 ? 1 : 0, sg, cg); else J.modelo.position.copy(J.pos);
  };

  // ---------- nome e fala em cima da cabeça ----------
  const V = new THREE.Vector3(), rotulo = (G, esconde) => {
    const t = G.tag; if (esconde || !G.pronto) { t.style.display = 'none'; return; }
    V.set(G.x, G.y + (G.S.v ? (TIPOS[G.S.v.tipo].caminhao || TIPOS[G.S.v.tipo].onibus ? 3.6 : 2.15) : 2.05), G.z).project(X.camera); const fora = V.z > 1 || Math.abs(V.x) > 1.05 || Math.abs(V.y) > 1.05; if (fora) { t.style.display = 'none'; return; }
    t.style.display = ''; t.style.transform = `translate(${((V.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-V.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    const m = dist(G); if (G.m !== m) { G.m = m; G.dist.textContent = m; } if (G.tFala && performance.now() > G.tFala) { G.tFala = 0; G.fala.textContent = ''; }
  };
  const dist = (G) => { const d = Math.hypot(G.x - X.jogador.pos.x, G.z - X.jogador.pos.z); return d < 12 ? '' : d < 1000 ? Math.round(d / 5) * 5 + ' m' : (d / 1000).toFixed(1) + ' km'; };

  // ---------- conversa ----------
  const linha = (nome, cor, tx, aviso) => { const p = el('p', aviso ? 'av' : '', log), b = el('b', '', p, nome + (aviso ? ' ' : ': ')); b.style.color = cor; p.append(tx); while (log.children.length > 5) log.firstChild.remove(); setTimeout(() => p.classList.add('some'), 9000); setTimeout(() => p.remove(), 10000); };
  const avisar = (G, tx) => linha(G.nome, G.cor, tx, true);
  const ouvir = (G, tx) => { G.fala.textContent = tx; G.tFala = performance.now() + 7000; linha(G.nome, G.cor, tx); if (!aberto) bt.classList.add('novo'); try { navigator.vibrate?.(25); } catch (e) { /* ok */ } };
  const falar = (tx) => { tx = texto(tx, 120); if (!tx) return; falas = [...falas, [Math.max(Date.now(), (falas[falas.length - 1]?.[0] || 0) + 1), tx]].slice(-4); linha(nick || 'Você', '#fff', tx); ultimo = ''; tEnvio = 0; if (!gente.size) linha('Aviso', '#ffb02e', 'só você está no mapa agora', true); };

  // ---------- painel ----------
  const contar = () => { bt.textContent = gente.size ? 'AMIGOS · ' + gente.size : 'AMIGOS'; bt.classList.toggle('tem', gente.size > 0); };
  const lista = () => {
    const L = $('am-lista'); L.textContent = ''; if (!ligado) { el('p', 'vazio', L, 'Ligando a sala...'); return; }
    if (!gente.size) { el('p', 'vazio', L, 'Só você no mapa. Quando um amigo abrir o jogo, ele aparece aqui.'); return; }
    for (const G of gente.values()) { const l = el('div', 'am', L), b = el('b', '', l, G.nome); b.style.color = G.cor; el('i', '', l, G.S?.i ? 'dentro de um lugar' : G.pronto ? dist(G) || 'do seu lado' : '');
      const i = el('button', '', l, 'IR ATÉ'); i.type = 'button'; i.onclick = () => { if (!G.pronto) return; const m = X.irAte(G.x, G.z); if (m) linha('Aviso', '#ffb02e', m, true); else abrir(false); };
      const g = el('button', '', l, 'GPS'); g.type = 'button'; g.onclick = () => { X.marcar([G.x, G.z]); abrir(false); }; }
  };
  const abrir = (s, foco) => { if (!sala) return; aberto = s; painel.classList.toggle('ve', s); bt.classList.remove('novo'); if (s) { X.soltar(); $('am-nome').value = nick; lista(); if (foco) $('am-txt').focus(); } else document.activeElement?.blur?.(); };
  for (const f of FRASES) { const b = el('button', '', $('am-frases'), f); b.type = 'button'; b.onclick = () => { falar(f); abrir(false); }; }
  const vestirEu = (f) => { corpo = corpo % 2 === f ? (corpo + 2) % 12 : f; try { localStorage.setItem('limoeiro-corpo', corpo); } catch (e) { /* ok */ } pintarCorpo(); };
  const pintarCorpo = () => [0, 1].forEach((f) => { const b = $(f ? 'am-m' : 'am-h'), meu = corpo % 2 === f; b.textContent = (f ? 'MULHER' : 'HOMEM') + (meu ? ' · roupa ' + ((corpo >> 1) + 1) : ''); b.classList.toggle('forte', meu); });
  $('am-h').onclick = () => vestirEu(0); $('am-m').onclick = () => vestirEu(1); pintarCorpo();
  bt.addEventListener('click', () => abrir(!aberto)); $('am-x').addEventListener('click', () => abrir(false));
  $('am-form').addEventListener('submit', (e) => { e.preventDefault(); falar($('am-txt').value); $('am-txt').value = ''; abrir(false); });
  $('am-nome').addEventListener('change', (e) => { nick = texto(e.target.value, 14); try { localStorage.setItem('limoeiro-nome', nick); } catch (x) { /* ok */ } ultimo = ''; });
  for (const q of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart', 'wheel']) painel.addEventListener(q, (e) => { e.stopPropagation(); if (e.key === 'Escape') abrir(false); }, { passive: true }); // escrevendo, o boneco não anda
  addEventListener('keydown', (e) => { if (e.code === 'Enter' && !e.repeat && !aberto && sala && !/INPUT|BUTTON/.test(document.activeElement?.tagName || '')) { e.preventDefault(); abrir(true, true); } });

  // ---------- ligar ----------
  (async () => {
    let s = null; try { s = await window.claude?.use?.('room'); } catch (e) { /* sem sala: joga sozinho */ } if (!s) return;
    const morreu = () => { if (!sala) return; sala = null; for (const G of [...gente.values()]) sumir(G); bt.classList.remove('ve'); painel.classList.remove('ve'); aberto = false; };
    sala = s; bt.classList.add('ve'); document.body.classList.add('com-sala'); s.onConnection((c) => { ligado = c; if (aberto) lista(); if (c) ultimo = ''; }, morreu); s.onPeers(mudou, morreu);
  })();

  return {
    gente, falar, abrir,
    mexeuHora() { let m = vHora; for (const G of gente.values()) m = Math.max(m, G.hora?.v || 0); vHora = m + 1; ultimo = ''; },
    pontos: () => [...gente.values()].filter((G) => G.pronto).map((G) => [G.x, G.z, G.cor, G.nome]),
    passo(dt) {
      if (!sala) return; mandar(dt); if (!gente.size) return; const agora = performance.now(), esconde = !!X.porta() || document.body.classList.contains('mapa-aberto');
      acertarHora(); for (const G of gente.values()) { mover(G, dt, agora); rotulo(G, esconde || G.S?.i); } if (aberto && (tLista -= dt) <= 0) { tLista = 1; if (!painel.contains(document.activeElement) || document.activeElement.tagName !== 'BUTTON') lista(); }
    },
  };
}
