// Táxi (Parte 52): passa no trânsito com o letreiro no teto. Viu um, assobiou, ele encosta, você entra atrás e escolhe para onde vai.
import * as THREE from 'three';
import { chao } from './terreno.js';
import { bate } from './colisao.js';
import { sortearPontoDeRua } from './estradas.js';

let MT = null, G = null;
function letreiro() {
  if (!MT) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#16181c'; x.font = '900 74px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TÁXI', 128, 54);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const f = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.5 }), l = new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ffd21f', emissiveIntensity: 0.25, roughness: 0.5 });
    MT = [l, l, l, l, f, f]; G = new THREE.BoxGeometry(0.62, 0.22, 0.16);
  }
  const m = new THREE.Mesh(G, MT); m.castShadow = true; return m;
}
const _r = new THREE.Raycaster();
// põe o letreiro em cima do teto (a altura sai do próprio carro)
export function vestirTaxi(v) {
  v.taxi = true; const m = letreiro(); v.modelo.updateMatrixWorld(true); let y = 1.45;
  _r.set(new THREE.Vector3(0, 5, -0.25).applyMatrix4(v.modelo.matrixWorld), new THREE.Vector3(0, -1, 0)); const h = _r.intersectObject(v.perto, true)[0]; if (h) y = v.modelo.worldToLocal(h.point.clone()).y;
  m.position.set(0, y + 0.1, -0.25); v.modelo.add(m);
}

export function criarTaxi(X) {
  let ch = null, gesto = 0, viagem = null, tBusca = 0, visto = null, dito = false;
  const livre = (v) => v.taxi && v.ia && v.npc && !v.motorista && !v.explodiu && !v.acidente;
  const dist = (v) => Math.hypot(v.pos.x - X.jogador.pos.x, v.pos.z - X.jogador.pos.z);
  const achar = (lim) => { let m = null, dm = lim; for (const v of X.veiculos) if (livre(v)) { const d = dist(v); if (d < dm) { dm = d; m = v; } } return m; };
  const soltar = () => { if (ch?.v.ia) ch.v.ia.chamada = null; ch = null; };
  const preco = (p) => Math.round(5 + Math.hypot(p[0] - X.jogador.pos.x, p[1] - X.jogador.pos.z) * 0.0045);
  const partir = (nome, p) => {
    const v = ch?.v; if (!v || !livre(v)) return; const val = preco(p); if (!X.pagar(val)) { ch.t = 14; return; }
    v.ia.chamada = null; ch = null; viagem = { v, t: 0, nome, p }; X.embarcar(v); X.mensagem(`"Bora para ${nome}!" · corrida R$ ${val}`);
  };
  let noMapa = false;
  const abrirNoMapa = () => { noMapa = true; if (ch) ch.t = 60; X.mapa(true); X.mensagem('Toque no mapa onde você quer descer'); };
  // destino: o que você já marcou, três lugares da cidade ou qualquer ponto do mapa
  const escolher = () => {
    noMapa = false; const L = X.lugares().filter((l) => Math.hypot(l[1] - X.jogador.pos.x, l[2] - X.jogador.pos.z) > 250), d = X.destino(), T = [...(d ? [['o lugar que marquei', d[0], d[1]]] : []), ...L].slice(0, 3);
    if (ch) ch.t = 60; X.painel('Táxi', 'Para onde, chefe?', [...T.map(([nome, x, z]) => [`${nome[0].toUpperCase() + nome.slice(1)} (R$ ${preco([x, z])})`, () => partir(nome, [x, z])]), ['Marcar no mapa', abrirNoMapa]]);
  };
  const escolheu = (p0) => {
    noMapa = false; X.mapa(false); let p = p0; for (const R of [12, 25, 50, 100, 200, 400, 900]) { const q = sortearPontoDeRua(p0[0], p0[1], 0, R); if (q) { p = [q.x, q.z]; break; } } // desce na rua mais perto do ponto
    X.painel('Táxi', `Até o lugar que você marcou: R$ ${preco(p)}`, [['Bora!', () => partir('o lugar marcado', p)], ['Marcar outro', abrirNoMapa], ['Voltar', escolher]]);
  };
  // lugar seguro para descer perto do destino: beira de rua, sem parede
  const descida = (p) => { for (let k = 0; k < 60; k++) { const a = k * 2.4, r = 0.9 * Math.sqrt(k), x = p[0] + Math.sin(a) * r, z = p[1] + Math.cos(a) * r; if (chao(x, z).ok && !bate(x, z, 0.5)) return [x, z]; } return p; };
  return {
    get noMapa() { return noMapa; }, escolheu, fechouMapa() { if (noMapa) escolher(); },
    get viagem() { return viagem; }, get chamado() { return ch?.v || null; }, get gesto() { return gesto; }, escolher,
    // tem táxi à vista? (o botão de assobiar aparece)
    get aVista() { return visto && !ch && !viagem ? visto : null; },
    pronto() { return ch && ch.parou && dist(ch.v) < 5.2 ? ch.v : null; },
    assobiar() {
      if (gesto > 0 || viagem) return; gesto = 1.25; X.som.assobio(); if (X.missao()) { X.mensagem('Termine o serviço antes de pegar um táxi'); return; }
      const v = achar(62); if (!v) { X.mensagem('Nenhum táxi por perto agora'); return; }
      if (X.procurado()) { X.mensagem('O taxista viu a polícia atrás de você e não parou'); return; }
      soltar(); ch = { v, t: 24, parou: false, demora: 0.45 };
    },
    atualizar(dt) {
      if (gesto > 0) gesto -= dt;
      if ((tBusca -= dt) < 0) { tBusca = 0.3; visto = X.aPe() && !X.missao() ? achar(48) : null; if (visto && !dito) { dito = true; X.mensagem(X.toque ? 'Olha um táxi! Toque em ASSOBIAR' : 'Olha um táxi! Aperte H para assobiar'); } }
      if (viagem) {
        const V = viagem; V.t += dt; if (V.v.explodiu || !V.v.ia) { viagem = null; X.desembarcar(V.v, V.v.ponto(1.8, -0.5)); return; }
        if (V.t > 4.2 && !V.foi) { V.foi = true; X.passar(() => { const [x, z] = descida(V.p); viagem = null; X.desembarcar(V.v, [x, z], V.p); for (let k = 0; k < 14; k++) { const q = sortearPontoDeRua(x, z, 4, 24 + k * 3, (e) => e.tipo !== 'calcamento'); if (q && X.colocar(V.v, q)) break; } if (V.v.ia) V.v.ia.pausa = 2.2; X.mensagem(`Chegou: ${V.nome}`); }); }
        return;
      }
      if (!ch) return; const v = ch.v; ch.t -= dt; if ((ch.demora -= dt) > 0) return;
      if (!livre(v) || ch.t <= 0 || dist(v) > 75 || X.procurado()) { const p = ch.parou; soltar(); if (p) { X.fecharPainel(); X.mensagem('O táxi foi embora'); } return; }
      if (!v.ia.chamada) { v.ia.chamada = { x: 0, z: 0 }; X.som.buzina(v.tipo); }
      v.ia.chamada.x = X.jogador.pos.x; v.ia.chamada.z = X.jogador.pos.z;
      if (!ch.parou && v.ia.chamada.parou && v.vel < 0.35) { ch.parou = true; ch.t = 22; X.mensagem(X.toque ? 'O táxi parou! Chegue perto e toque em △' : 'O táxi parou! Chegue perto e aperte E'); }
    },
  };
}
