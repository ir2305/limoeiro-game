// Trânsito: carros andando sozinhos pelas avenidas e ruas
import { ESTRADAS, sortearPontoDeRua, trechosPerto } from './estradas.js';
import { ROTATORIA } from './terreno.js';
import { Veiculo } from './veiculos.js';
import { rng, curto } from './util.js';
import { criarPessoa, sentar } from './pessoas.js';
import { vestirTaxi } from './taxi.js';

const CORES = ['#f4f4f2', '#b9bcc2', '#1d1f24', '#c1121f', '#1d4e89', '#5b6168', '#e9c46a', '#f4f4f2'];

const segDe = (e) => { // rua em trechos com o comprimento somado
  if (e._seg) return e._seg; const seg = []; let total = 0;
  for (let k = 0; k < e.pts.length - 1; k++) { const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]); seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L; }
  return (e._seg = { seg, total });
};
// faixa do carro: na mão única escolhe a da esquerda ou a da direita; com canteiro, o meio da pista da direita
const faixaDe = (e, r) => (e.mao ? (e.w > 10.5 ? (r() < 0.5 ? -1 : 1) * e.w / 4 : 0.9) : e.canteiro ? e.w / 4 + 0.7 : e.tipo === 'avenida' ? e.w / 4 : e.w / 4 - 0.4);

// senta um motorista novo no veículo (no começo e quando um carro batido volta para a rua)
export function porMotorista(v, r = Math.random) {
  const tipo = v.tipo, npc = criarPessoa({ r, simples: true }); sentar(npc, tipo === 'moto');
  if (tipo === 'moto') npc.grupo.position.set(0, 0.27, -0.3);
  else if (['vintao', 'bobEsponja', 'cacambao', 'onibus', 'onibusAzul'].includes(tipo)) npc.grupo.position.set(0.55, 1.05, { vintao: 0.45, bobEsponja: 3.0, cacambao: 2.1, onibus: 5, onibusAzul: 5 }[tipo]);
  else if (tipo === 'picape') npc.grupo.position.set(0.4, 0.12, 0.25);
  else { npc.grupo.position.set(0.36, -0.1, -0.08); npc.grupo.scale.setScalar(0.92); } // sentado baixo: a cabeça não sai pelo teto
  v.modelo.add(npc.grupo); v.npc = npc;
}

export function criarTransito(cena, todos, qtd = 24, garupaChance = 0.3, semaforos = null, taxis = 3) {
  const r = rng(4242);
  const rotas = ESTRADAS.filter((e) => !e.anel && (e.tipo === 'avenida' || (e.tipo === 'rua' && (Math.abs(e.v0[0]) < 260 || r() < 0.6))));
  const carros = [];
  const rotaSet = new Set(rotas);
  for (let i = 0; i < qtd + taxis; i++) {
    const taxi = i >= qtd, e = rotas[(taxi ? (i - qtd) * 7 : i) % rotas.length];
    const seg = []; let total = 0;
    for (let k = 0; k < e.pts.length - 1; k++) {
      const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
      seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
    }
    const q = r();
    // Limoeiro tem moto em todo canto: um terço do trânsito é moto
    const tipo = taxi ? 'carro' : q < 0.12 ? 'picape' : q < 0.42 ? 'moto' : q < 0.38 ? 'sapao' : q < 0.46 ? 'escadinha' : e.tipo === 'avenida' && q < 0.53 ? ['vintao', 'bobEsponja', 'cacambao', 'onibus'][Math.floor(r() * 4)] : r() < 0.55 ? 'popular' : 'carro';
    const v = new Veiculo(tipo, taxi ? '#f4f4f2' : CORES[Math.floor(r() * CORES.length)], 0, 0, 0); if (taxi) vestirTaxi(v);
    v.ia = { seg, total, s: 10 + r() * (total - 20), dir: e.mao || r() < 0.5 ? 1 : -1, faixa: faixaDe(e, r), alvo: 9 + r() * 5, e };
    { const p = (() => { let s = v.ia.s, q = seg.find((k) => s >= k.ini && s <= k.ini + k.L) || seg[0]; const u = (s - q.ini) / q.L; return [q.a[0] + (q.b[0] - q.a[0]) * u, q.a[1] + (q.b[1] - q.a[1]) * u, Math.atan2((q.b[0] - q.a[0]) * v.ia.dir, (q.b[1] - q.a[1]) * v.ia.dir)]; })(); v.pos.x = p[0] - Math.cos(p[2]) * v.ia.faixa; v.pos.z = p[1] + Math.sin(p[2]) * v.ia.faixa; v.ang = p[2]; } // já nasce no lugar
    v.ia.prio = i;
    // motorista dentro do carro (ou em cima da moto)
    porMotorista(v, r);
    if (tipo === 'moto' && r() < garupaChance) { // garupa
      const g = criarPessoa({ r, simples: true }); sentar(g, true);
      g.grupo.position.set(0, 0.33, -0.72); v.modelo.add(g.grupo); v.garupa = g;
    }
    cena.add(v.modelo);
    carros.push(v); todos.push(v);
  }

  // chegou no fim da rua: entra em outra, respeitando a mão. O caminho novo já vem pronto como uma linha só:
  // a curva saindo de onde o carro está (ou a volta na rotatória) e depois a faixa da rua escolhida
  const RT = ROTATORIA;
  const virar = (v) => {
    const ia = v.ia, x = ia.F ? ia.F[0] : v.pos.x, z = ia.F ? ia.F[1] : v.pos.z, hx = Math.sin(v.ang), hz = Math.cos(v.ang), op = [];
    const roda = Math.hypot(x - RT.x, z - RT.z) < 36;
    for (const t of trechosPerto(x, z)) {
      const e = t.e; if (e === ia.e || !rotaSet.has(e)) continue;
      const base = roda ? [RT.x, RT.z] : [x, z];
      const u = Math.max(0, Math.min(1, ((base[0] - t.ax) * t.dx + (base[1] - t.az) * t.dz) / t.L2)); if (Math.hypot(base[0] - t.ax - t.dx * u, base[1] - t.az - t.dz * u) > (roda ? 20 : t.w / 2 + 6)) continue;
      const S = segDe(e), s = S.seg[t.i].ini + S.seg[t.i].L * u, L = Math.sqrt(t.L2);
      for (const d of e.mao ? [1] : [1, -1]) { if ((d > 0 ? S.total - s : s) < 30) continue; if (!roda && (t.dx * hx + t.dz * hz) / L * d < -0.75) continue; op.push({ e, S, s, d }); }
    }
    if (v.spec.caminhao && op.some((q) => q.e.tipo === 'avenida')) for (let k = op.length - 1; k >= 0; k--) if (op[k].e.tipo !== 'avenida') op.splice(k, 1); // caminhão prefere avenida, mas entra em rua em vez de dar a volta no lugar
    if (!op.length) { // rua sem saída: meia-volta de verdade, fazendo o arco
      if (ia.e.mao) return false; const S = segDe(ia.e); let m = null;
      for (const q of S.seg) { const dx = (q.b[0] - q.a[0]) / q.L, dz = (q.b[1] - q.a[1]) / q.L, u = Math.max(0, Math.min(q.L, (x - q.a[0]) * dx + (z - q.a[1]) * dz)), d = Math.hypot(x - q.a[0] - dx * u, z - q.a[1] - dz * u); if (!m || d < m.d) m = { d, s: q.ini + u, k: dx * hx + dz * hz }; }
      const d = m.k > 0 ? -1 : 1; if (m.d > 12 || (d > 0 ? S.total - m.s : m.s) < 30) return false; op.push({ e: ia.e, S, s: m.s, d, volta: true });
    }
    const o = op[Math.floor(r() * op.length)], f = faixaDe(o.e, r), P = [[x, z]];
    // rua nova no sentido em que vai andar, já deslocada para a faixa
    const eixo = [], S = o.S, pega = (s) => { const sg = S.seg.find((q) => s >= q.ini && s <= q.ini + q.L) || S.seg[S.seg.length - 1], u = (s - sg.ini) / sg.L; return [sg.a[0] + (sg.b[0] - sg.a[0]) * u, sg.a[1] + (sg.b[1] - sg.a[1]) * u]; };
    const s0 = Math.max(0.5, Math.min(S.total - 0.5, o.s + o.d * (o.volta ? 5 : roda ? 4 : o.e.w / 2 + 3))); eixo.push(pega(s0));
    const nos = S.seg.map((q) => [q.ini, q.a]).concat([[S.total, S.seg[S.seg.length - 1].b]]); if (o.d < 0) nos.reverse();
    for (const [s, p] of nos) if ((s - s0) * o.d > 1) eixo.push(p);
    const faixa = eixo.map((p, i) => { const a = eixo[Math.max(0, i - 1)], b = eixo[Math.min(eixo.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [p[0] - dz / L * f, p[1] + dx / L * f]; });
    if (o.volta) { const lx = hz, lz = -hx, q = (faixa[0][0] - x) * lx + (faixa[0][1] - z) * lz, sg = q < 0 ? -1 : 1, R = Math.max(2.2, Math.abs(q) / 2); for (let k = 1; k <= 6; k++) { const a = k / 6 * Math.PI; P.push([x + hx * Math.sin(a) * R * 1.3 + lx * sg * (1 - Math.cos(a)) * R, z + hz * Math.sin(a) * R * 1.3 + lz * sg * (1 - Math.cos(a)) * R]); } }
    else if (roda) { // dá a volta na rotatória pela direita
      const a0 = Math.atan2(z - RT.z, x - RT.x) - 0.3; let a1 = Math.atan2(faixa[0][1] - RT.z, faixa[0][0] - RT.x) + 0.3; while (a1 > a0) a1 -= Math.PI * 2;
      const n = Math.max(1, Math.ceil((a0 - a1) / 0.35)); for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; P.push([RT.x + Math.cos(a) * (RT.r + 1), RT.z + Math.sin(a) * (RT.r + 1)]); }
    } else {
      const E = faixa[0], q = faixa[1] || E, ql = Math.hypot(q[0] - E[0], q[1] - E[1]) || 1, ex = (q[0] - E[0]) / ql, ez = (q[1] - E[1]) / ql, den = hx * ez - hz * ex; // onde as duas direções se cruzam
      let c = [(x + E[0]) / 2, (z + E[1]) / 2]; if (Math.abs(den) > 0.2) { const k = ((E[0] - x) * ez - (E[1] - z) * ex) / den; if (k > 0 && k < 30) c = [x + hx * k, z + hz * k]; }
      for (let k = 1; k < 6; k++) { const u = k / 6, w = 1 - u; P.push([w * w * x + 2 * w * u * c[0] + u * u * E[0], w * w * z + 2 * w * u * c[1] + u * u * E[1]]); }
    }
    P.push(...faixa);
    const seg = []; let total = 0; for (let k = 0; k < P.length - 1; k++) { const L = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); if (L < 0.05) continue; seg.push({ a: P[k], b: P[k + 1], L, ini: total }); total += L; }
    ia.e = o.e; ia.seg = seg; ia.total = total; ia.dir = 1; ia.s = 0.1; ia.faixa = 0; ia.curva = o.volta ? 4 : roda ? 6 : 2.4; ia.novo = true; return true;
  };

  // trânsito sempre perto de você: carro muito longe "renasce" numa rua a uns 100–200 m (fora da vista)
  let tRec = 0, iRec = 0, tTaxi = 6;
  // de vez em quando passa um táxi: sem nenhum por perto, traz um para uma rua fora da vista
  const trazerTaxi = (cx, cz) => {
    const T = carros.filter((v) => v.taxi && v.ia && v.npc && !v.motorista && !v.explodiu && !v.ia.chamada).map((v) => [Math.hypot(v.pos.x - cx, v.pos.z - cz), v]).sort((a, b) => a[0] - b[0]); if (!T.length || T[0][0] < 110 || T[T.length - 1][0] < 200) return; T.reverse(); // vem o que está mais longe
    const passa = (e) => segDe(e).seg.some((q) => { const dx = (q.b[0] - q.a[0]) / q.L, dz = (q.b[1] - q.a[1]) / q.L, u = Math.max(0, Math.min(q.L, (cx - q.a[0]) * dx + (cz - q.a[1]) * dz)); return Math.hypot(cx - q.a[0] - dx * u, cz - q.a[1] - dz * u) < 38; }); // rua que passa perto de você
    for (let k = 0; k < 8; k++) { const p = sortearPontoDeRua(cx, cz, 95, 170, (e) => rotaSet.has(e) && (k > 5 || passa(e)), r); if (!p) continue; if (colocar(T[0][1], p)) { const v = T[0][1], ia = v.ia; if (!ia.e.mao && (cx - v.pos.x) * Math.sin(v.ang) + (cz - v.pos.z) * Math.cos(v.ang) < 0) { ia.dir *= -1; v.ang += Math.PI; const c = Math.cos(v.ang), s = Math.sin(v.ang); v.pos.x = p.x - c * ia.faixa; v.pos.z = p.z + s * ia.faixa; } return; } } // já vem no seu rumo
  };
  const colocar = (v, p) => { // põe o carro na rua, na faixa certa, a partir de um ponto sorteado
    const e = p.e;
    const seg = []; let total = 0, s0 = 0;
    for (let k = 0; k < e.pts.length - 1; k++) {
      const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
      if (k === p.i) s0 = total + L * p.f;
      seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
    }
    if (total < 40 || s0 < 10 || s0 > total - 10) return false;
    const sg = seg[p.i], px = p.x, pz = p.z;
    const ia = v.ia; ia.seg = seg; ia.total = total; ia.s = s0; ia.dir = e.mao || r() < 0.5 ? 1 : -1; ia.e = e; ia.novo = false; ia.desv = 0;
    ia.faixa = faixaDe(e, r);
    const dx = (sg.b[0] - sg.a[0]) / sg.L * ia.dir, dz = (sg.b[1] - sg.a[1]) / sg.L * ia.dir;
    v.pos.x = px - dz * ia.faixa; v.pos.z = pz + dx * ia.faixa; v.ang = Math.atan2(dx, dz); v.vel = ia.alvo * 0.6; ia.F = null;
    v.ajustarAoChao(0); return true;
  };
  const reciclar = (cx, cz) => {
    for (let n = 0; n < carros.length; n++) {
      const v = carros[(iRec = (iRec + 1) % carros.length)];
      if (!v.ia || !v.npc || v.motorista || v.explodiu || Math.hypot(v.pos.x - cx, v.pos.z - cz) < 280 || v.ia.chamada) continue;
      for (let tent = 0; tent < 6; tent++) {
        const pesado = v.spec.caminhao;
        // ponto de rua a 100–200 m (pela grade das ruas, que o mapa é grande)
        const p = sortearPontoDeRua(cx, cz, 100, 200, (e) => rotaSet.has(e) && (!pesado || e.tipo === 'avenida'), r);
        if (!p) return;
        if (colocar(v, p)) return;
      }
      return;
    }
  };

  const atualizar = function (dt, obstaculos, cx = 0, cz = 0, aoBuzinar = null) {
    if ((tRec += dt) > 0.7) { tRec = 0; reciclar(cx, cz); }
    if ((tTaxi -= dt) < 0) { tTaxi = 12 + r() * 14; trazerTaxi(cx, cz); }
    for (const v of carros) {
      const visto = Math.abs(v.pos.x - cx) < 90 && Math.abs(v.pos.z - cz) < 90;
      if (v.npc) v.npc.grupo.visible = visto;
      if (v.garupa) v.garupa.grupo.visible = visto && !!v.npc;
      if (v.motorista || !v.ia) continue; // o jogador pegou este carro
      const ia = v.ia;
      // tem alguém na frente? então freia
      const s = Math.sin(v.ang), c = Math.cos(v.ang);
      let livre = 1, sinal = false, desv = 0;
      for (const o of obstaculos) {
        if (o === v.pos) continue;
        const dx = o.x - v.pos.x, dz = o.z - v.pos.z, frente = dx * s + dz * c;
        if (frente <= 0 || frente > 16) continue;
        const q = o.dono, comp = q ? q.spec.meioComp || 2 : 0.3, at = dx * c - dz * s, lado = Math.abs(at);
        const lim = q ? v.spec.meioLarg + (Math.abs(Math.sin(q.ang - v.ang)) > 0.6 ? comp * 0.8 : q.spec.meioLarg) + 0.2 : v.spec.meioLarg + 0.5; if (lado > lim) { if (o.bici && lado < lim + 0.6 && Math.abs(ia.desv) > 0.15 && !desv) desv = ia.desv; if (q && lado < lim + 0.7 && Math.abs(ia.desv) > 0.15 && (!q.ia || !q.npc) && Math.abs(q.vel) < (q.motorista ? 1.3 : 0.4) && !desv) desv = ia.desv; continue; } // (continua desviado até passar)
        let k = Math.max(0, Math.min(1, (frente - (v.spec.meioComp || 2) - comp - 1.4) / 8));
        if (q && k < 0.9) {
          const seu = q.motorista && Math.abs(q.vel) < 1.3 && (ia.parado0 > (ia.apito > 0 ? 0.8 : 2.2) || ia.rodeia > 0), parado = seu || (Math.abs(q.vel) < 0.4 && !q.motorista), virado = Math.cos(q.ang - v.ang);
          // carro estacionado ou largado na beira: desvia por fora em vez de esperar para sempre
          if (seu) ia.rodeia = 1.5; // você parou na frente (ou ficou cara a cara numa rua estreita): ele não espera para sempre, passa por fora
          if (parado && (seu || !q.ia || !q.npc)) { desv = Math.max(-2.6, Math.min(2.6, (at > 0 ? -1 : 1) * (Math.abs(ia.desv || 0) + lim - lado + 0.35))); if (lim - lado < 1.9 || ia.parado0 > 4 || seu) k = Math.max(k, seu ? 0.22 : 0.4); }
          // dois carros travados no cruzamento: um deles tem a vez
          else if (q.ia && virado < 0.75 && (ia.prio < q.ia.prio || ia.parado0 > 5) && q.vel < 1.2 && ia.parado0 > 0.4) k = Math.max(k, 0.45);
          else if (q.ia && ia.parado0 > 14 && !(q.ia.sinal > 0)) k = Math.max(k, 0.4); // nó sem saída: passa
        }
        if (o.bici) { desv = Math.max(-2.2, Math.min(2.2, (at > 0 ? -1 : 1) * (Math.abs(ia.desv || 0) + lim - lado + 0.45))); k = Math.max(k, frente > 3.4 ? 0.45 : 0.12); } // ultrapassa a bicicleta por fora
        else
        // gente parada na pista: buzina, espera um pouco e contorna devagar
        if (!q && ia.parado0 > 4) { desv = Math.max(-2, Math.min(2, (at > 0 ? -1 : 1) * (Math.abs(ia.desv || 0) + lim - lado + 0.3))); k = Math.max(k, 0.16); ia.contorna = 3; }
        else if (!q && ia.contorna > 0) { ia.contorna -= dt; k = Math.max(k, 0.16); }
        if (k < livre) { livre = k; ia.bloq = o; }
      }
      { const S = atualizar.sirene; if (S && S !== v) { const s2 = Math.sin(S.ang), c2 = Math.cos(S.ang), dx = v.pos.x - S.pos.x, dz = v.pos.z - S.pos.z, f = dx * s2 + dz * c2; if (f > 1 && f < 45 && Math.abs(dx * c2 - dz * s2) < 7 && Math.cos(v.ang - S.ang) > -2) { livre = Math.min(livre, 0.45); if (!desv) desv = -1.3; } } } // sirene chegando: encosta e deixa passar
      if (ia.chamada) { // táxi chamado: vem vindo, encosta na beira e para do seu lado (se já passou, para logo ali)
        const C = ia.chamada, dx = C.x - v.pos.x, dz = C.z - v.pos.z, f = dx * s + dz * c; if (f < 1.5 || C.parou) { livre = 0; C.parou = true; } else livre = Math.min(livre, Math.max(0.12, Math.min(1, (f - 1) / 15)));
        if (f < 22 && !desv) { const meia = ia.e.canteiro || ia.e.mao ? 0 : Math.max(0, ia.e.w / 4 - 0.95), px = v.pos.x - c * 1.6 + s * 4, pz = v.pos.z + s * 1.6 + c * 4; if (meia && !obstaculos.some((o) => o.dono && o !== v.pos && Math.hypot(o.x - px, o.z - pz) < 4.2)) desv = -Math.min(1.5, meia); }
      }
      { const B = atualizar.buzina; if (B && B.v !== v && !(ia.fuga > 0)) { const s2 = Math.sin(B.v.ang), c2 = Math.cos(B.v.ang), rx = v.pos.x - B.v.pos.x, rz = v.pos.z - B.v.pos.z, f = rx * s2 + rz * c2; if (f > 1 && f < 16 && Math.abs(rx * c2 - rz * s2) < 2.6 && Math.cos(v.ang - B.v.ang) > 0.6) ia.apito = Math.max(ia.apito || 0, 1 + B.dur); if (B.dur > 0.8 && !(ia.resp > 0) && Math.hypot(rx, rz) < 14 && Math.random() < 0.12 * dt * 6) { ia.resp = 14; aoBuzinar?.(v); } } if (ia.resp > 0) ia.resp -= dt; }
      if (ia.rodeia > 0) ia.rodeia -= dt;
      if (ia.apito > 0) { ia.apito -= dt; if (!desv && livre > 0.05 && !(ia.e.canteiro || ia.e.mao)) desv = -Math.min(1.1, Math.max(0, ia.e.w / 4 - 0.9)); if (!sinal) ia.pausa = Math.min(ia.pausa || 0, 0.4); } // buzinaram atrás: chega para a direita e para de enrolar
      const perto = Math.min(ia.s, ia.total - ia.s);
      // parado porque tem alguém na frente: depois de um tempo, buzina
      if (livre < 0.05 && !(ia.pausa > 0) && !ia.chamada) { ia.parado = (ia.parado || 0) + dt; if (ia.parado > 1.8) { ia.parado = -2.5; aoBuzinar?.(v); } } else ia.parado = 0;
      if (ia.pausa > 0) { ia.pausa -= dt; livre = 0; }
      if (ia.fuga > 0) { ia.fuga -= dt; livre = Math.max(livre, 0.6); }
      if (ia.curva > 0) ia.curva -= dt;
      if (semaforos && visto && !(ia.fuga > 0)) { const f = semaforos.parar(v.pos.x + s * (v.spec.meioComp || 2), v.pos.z + c * (v.spec.meioComp || 2), s, c); if (f < 99) { livre = Math.min(livre, f < 0.8 ? 0 : f / 22); sinal = true; } }
      if (v.vel < 0.5) { ia.parado0 = (ia.parado0 || 0) + dt; } else ia.parado0 = 0; if (sinal && livre < 0.1) { ia.parado0 = 0; ia.parado = 0; }
      ia.sinal = sinal || (livre < 0.1 && obstaculos.length && ia.parado0 < 13) ? 1 : 0;
      ia.desv = (ia.desv || 0) + ((desv && !sinal ? desv : 0) - (ia.desv || 0)) * Math.min(1, dt * (desv ? 2.5 : 0.9));
      const alvo = (ia.fuga > 0 ? 20 : ia.alvo) * livre * Math.min(1, 0.45 + perto / 25) * (ia.curva > 0 ? 0.5 : 1);
      v.vel += Math.max(-12 * dt, Math.min(5 * dt, alvo - v.vel));
      ia.s += v.vel * dt * ia.dir;
      if ((ia.dir > 0 && ia.s > ia.total - 7) || (ia.dir < 0 && ia.s < 7)) {
        if (!virar(v)) {
          if (ia.e.mao || ia.novo) { if (visto) { ia.s = Math.min(ia.s, ia.total - 0.5); if (!ia.e.mao && ia.s >= ia.total - 1.5) { ia.novo = false; const S = segDe(ia.e); ia.seg = S.seg; ia.total = S.total; ia.faixa = faixaDe(ia.e, r); const A = S.seg[0].a; if (Math.hypot(A[0] - v.pos.x, A[1] - v.pos.z) < 15) { ia.dir = 1; ia.s = 7.5; } else { ia.dir = -1; ia.s = S.total - 7.5; } } } else { const S = segDe(ia.e); ia.seg = S.seg; ia.total = S.total; ia.novo = false; ia.faixa = faixaDe(ia.e, r); ia.dir = 1; ia.s = 8; v.pos.x = S.seg[0].a[0]; v.pos.z = S.seg[0].a[1]; } }
          else if (ia.s > ia.total - 2 || ia.s < 2) { ia.dir *= -1; ia.s = Math.max(2.1, Math.min(ia.total - 2.1, ia.s)); }
        }
      }
      const sg = ia.seg.find((q) => ia.s >= q.ini && ia.s <= q.ini + q.L) || ia.seg[0];
      const u = (ia.s - sg.ini) / sg.L;
      const dx = (sg.b[0] - sg.a[0]) / sg.L * ia.dir, dz = (sg.b[1] - sg.a[1]) / sg.L * ia.dir;
      const nx = sg.a[0] + (sg.b[0] - sg.a[0]) * u - dz * (ia.faixa - ia.desv);
      const nz = sg.a[1] + (sg.b[1] - sg.a[1]) * u + dx * (ia.faixa - ia.desv);
      // a frente segue o caminho e a traseira vem atrás dela, puxada (antes o carro escorregava de lado e dava um pulo para voltar)
      const angAlvo = Math.atan2(dx, dz), b = (v.spec.meioComp || 2) * 0.6, a0 = v.ang, ex = v.pos.x + Math.sin(a0) * b, ez = v.pos.z + Math.cos(a0) * b;
      if (!ia.F || Math.hypot(ia.F[0] - ex, ia.F[1] - ez) > 0.7) { ia.F = [ex, ez]; ia.s = Math.max(0.1, Math.min(ia.total - 0.1, ia.s + b * ia.dir)); }
      const F = ia.F, tx = nx - F[0], tz = nz - F[1], td = Math.hypot(tx, tz);
      if (td > 9 || (td > 4 && !visto)) { v.ang = angAlvo; v.pos.x = nx - Math.sin(angAlvo) * b; v.pos.z = nz - Math.cos(angAlvo) * b; F[0] = nx; F[1] = nz; } // muito fora do caminho: recoloca
      else if (td > 1e-4 && v.vel > 0.02) {
        const at = tx * Math.sin(a0) + tz * Math.cos(a0) < -0.2 && !(ia.curva > 0) ? 0 : Math.min(td, v.vel * dt * 1.4), rx = v.pos.x - Math.sin(a0) * b, rz = v.pos.z - Math.cos(a0) * b;
        F[0] += tx / td * at; F[1] += tz / td * at; const gx = F[0] - rx, gz = F[1] - rz, g = Math.hypot(gx, gz) || 1; v.ang = Math.atan2(gx, gz); v.pos.x = F[0] - gx / g * b; v.pos.z = F[1] - gz / g * b;
      }
      let d = angAlvo - v.ang; d = curto(d);
      let da = v.ang - a0; da = curto(da); v.w = Math.max(-1.5, Math.min(1.5, da / Math.max(dt, 1e-3)));
      v.esterco += (Math.max(-0.5, Math.min(0.5, d * 0.9)) - v.esterco) * Math.min(1, dt * 8);
      v.vx = Math.sin(v.ang) * v.vel; v.vz = Math.cos(v.ang) * v.vel;
      v.animarRodas(dt);
      v.ajustarAoChao(dt);
    }
  };
  atualizar.colocar = colocar; return atualizar;
}
