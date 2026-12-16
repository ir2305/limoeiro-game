// Limoeiro do Norte — Parte 1 (mapa) + Parte 2 (veículos e gráficos novos)
import * as THREE from 'three';
import { criarTerreno, chao } from './terreno.js';
import { criarEstradas } from './estradas.js';
import { Construtor } from './construtor.js';
import { bateParede } from './colisao.js';
import { criarRio } from './rio.js';
import { criarCentro } from './centro.js';
import { criarBairros, bairroEm } from './bairros.js';
import { criarCiclistas, criarBicicleta } from './npc.js';
import { Jogador } from './jogador.js';
import { Controles } from './controles.js';
import { criarMinimapa } from './minimapa.js';
import { criarTexturas, criarGraficos } from './graficos.js';
import { criarVeiculos } from './veiculos.js';
import { criarTransito } from './transito.js';
import { Som } from './som.js';

const $ = (id) => document.getElementById(id);
const status = (t) => { $('carregando-txt').textContent = t; };
const pausa = () => new Promise((r) => setTimeout(r, 30));

async function iniciar(salvo) {
  const tela = $('jogo');
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.62;

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 1500);
  const gfx = criarGraficos(renderer, cena, camera);
  const { sol, dirSol, ceu } = gfx;

  status('Pintando as texturas...'); await pausa();
  const tex = criarTexturas();

  status('Moldando o terreno e o Rio Jaguaribe...'); await pausa();
  criarTerreno(cena, tex);
  criarEstradas(cena, tex);
  const cons = new Construtor();
  const materiais = {
    padrao: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, envMapIntensity: 0.55 }),
    vidro: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.5 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.7 }),
  };

  status('Erguendo a Catedral e a Praça da Matriz...'); await pausa();
  const atualizarRelogio = criarCentro(cena, cons);
  const atualizarRio = criarRio(cena, cons, tex);

  status('Construindo as casas dos bairros...'); await pausa();
  criarBairros(cena, cons);
  cons.montar(cena, materiais);

  status('Estacionando carros, motos e bicicletas...'); await pausa();
  const veiculos = criarVeiculos(cena);
  const atualizarTransito = criarTransito(cena, veiculos);
  const atualizarCiclistas = criarCiclistas(cena);
  [[-34, -20], [-34, -18.8], [-34, -17.6], [34, -40], [34, -41.2]].forEach(([x, z], i) => {
    const b = criarBicicleta(['#d62828', '#1d3557', '#2a9d8f', '#f4a261', '#6a4c93'][i]);
    b.position.set(x, chao(x, z).h, z); b.rotation.y = Math.PI / 2 + (i % 2) * 0.15; cena.add(b);
  });

  let emVeiculo = null;
  const jogador = new Jogador(cena);
  jogador.extraBate = (x, z) => veiculos.some((v) => v !== emVeiculo && Math.abs(v.pos.x - x) < 4 && Math.abs(v.pos.z - z) < 4 &&
    v.circulos().some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r + 0.3));
  const ctl = new Controles(tela);
  const som = new Som();
  ctl.aoInteragir = () => som.iniciar();
  if (salvo && typeof salvo.x === 'number') {
    jogador.pos.set(salvo.x, chao(salvo.x, salvo.z).h, salvo.z);
    ctl.yaw = salvo.yaw ?? ctl.yaw;
  }
  const minimapa = criarMinimapa($('minimapa'));

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    gfx.redimensionar();
  });

  // ---------- HUD ----------
  let bairroAtual = '', tempoAviso = 0, tempoMsg = 0;
  const mostrarBairro = (nome) => {
    $('bairro').textContent = nome;
    $('aviso').textContent = nome;
    $('aviso').classList.remove('some'); void $('aviso').offsetWidth; $('aviso').classList.add('mostra');
    tempoAviso = 3;
  };
  const mensagem = (t) => { $('msg').textContent = t; $('msg').classList.add('ve'); tempoMsg = 2.2; };
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('toque');
  const botao = (id, f, fim) => {
    $(id).addEventListener('touchstart', (e) => { e.preventDefault(); som.iniciar(); f(); }, { passive: false });
    if (fim) $(id).addEventListener('touchend', fim);
  };
  botao('bt-e', () => ctl.acoes.add('KeyE'));
  botao('bt-buzina', () => ctl.acoes.add('KeyH'));
  botao('bt-freio', () => { ctl.freioToque = true; }, () => { ctl.freioToque = false; });
  $('qualidade').textContent = gfx.qualidade === 'alta' ? 'Gráfico: alto' : 'Gráfico: leve';

  // ---------- Entrar e sair dos veículos ----------
  const maisPerto = () => {
    let melhor = null, dm = 1e9;
    for (const v of veiculos) {
      const d = Math.hypot(v.pos.x - jogador.pos.x, v.pos.z - jogador.pos.z);
      const lim = v.spec.montado ? 2.6 : 3.6;
      if (d < lim && d < dm && Math.abs(v.vel) < 6) { dm = d; melhor = v; }
    }
    return melhor;
  };
  const entrar = (v) => {
    emVeiculo = v; v.motorista = jogador;
    if (v.ia) { v.ia = null; v.vel = 0; } // pegou um carro do trânsito: agora é seu
    jogador.modelo.visible = !!v.spec.montado;
    ctl.yaw = v.ang + Math.PI;
    mensagem(v.spec.nome + ' · E para sair');
  };
  const sair = () => {
    const v = emVeiculo;
    const lados = v.spec.montado ? [[-1.0, 0], [1.0, 0], [0, -2]] : [[-1.7, 0.3], [1.7, 0.3], [0, -3.3], [0, 3.3]];
    let ok = false;
    for (const [lx, lz] of lados) {
      const [x, z] = v.ponto(lx, lz);
      const c = chao(x, z);
      emVeiculo = null; // para o teste de espaço não ignorar o próprio veículo
      const livre = c.ok && Math.abs(c.h - v.pos.y) < 1.2 && !jogador.extraBate(x, z);
      emVeiculo = v;
      if (livre) { jogador.pos.set(x, c.h, z); ok = true; break; }
    }
    if (!ok) { mensagem('Sem espaço para descer aqui'); return; }
    v.motorista = null;
    v.vel = 0;
    emVeiculo = null;
    jogador.modelo.visible = true;
    jogador.modelo.rotation.set(0, jogador.giro, 0);
    som.motor(false, 0, false);
  };

  // ---------- Câmera ----------
  const alvoCam = new THREE.Vector3();
  let distCam = 9;
  const posicionarCamera = (dt) => {
    let alvoDist = ctl.dist;
    if (emVeiculo) {
      alvoDist = emVeiculo.spec.camDist * (ctl.dist / 9);
      alvoCam.set(emVeiculo.pos.x, emVeiculo.pos.y + emVeiculo.spec.camAlt, emVeiculo.pos.z);
      // câmera volta sozinha para trás do veículo quando você não mexe o mouse
      if (Math.abs(emVeiculo.vel) > 2 && performance.now() - ctl.ultimoMouse > 1200) {
        const atras = emVeiculo.ang + (emVeiculo.vel < 0 ? 0 : Math.PI);
        let d = atras - ctl.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        ctl.yaw += d * Math.min(1, dt * 2.5);
        ctl.pitch += (0.22 - ctl.pitch) * Math.min(1, dt * 1.5);
      }
    } else alvoCam.set(jogador.pos.x, jogador.pos.y + 1.6, jogador.pos.z);
    const { yaw, pitch } = ctl;
    let dist = alvoDist;
    const ux = Math.sin(yaw) * Math.cos(pitch), uy = Math.sin(pitch), uz = Math.cos(yaw) * Math.cos(pitch);
    for (let d = 1; d <= alvoDist; d += 0.4) {
      if (uy * d < 9 && bateParede(alvoCam.x + ux * d, alvoCam.z + uz * d)) { dist = Math.max(1.5, d - 0.6); break; }
    }
    distCam += (dist - distCam) * (dist < distCam ? 1 : Math.min(1, dt * 3));
    camera.position.set(alvoCam.x + ux * distCam, alvoCam.y + uy * distCam, alvoCam.z + uz * distCam);
    const solo = chao(camera.position.x, camera.position.z).h + 0.6;
    if (camera.position.y < solo) camera.position.y = solo;
    camera.lookAt(alvoCam);
    // sensação de velocidade
    const fovAlvo = emVeiculo ? 60 + Math.min(14, Math.abs(emVeiculo.vel) * 0.4) : 60;
    if (Math.abs(camera.fov - fovAlvo) > 0.05) { camera.fov += (fovAlvo - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  };

  const relogio = new THREE.Clock();
  window.claude?.hot?.snapshot?.(() => ({ x: jogador.pos.x, z: jogador.pos.z, yaw: ctl.yaw }));

  const quadro = (dt) => {
    const ent = ctl.entrada(dt);
    if (ctl.acao('KeyE')) {
      if (emVeiculo) sair();
      else { const v = maisPerto(); if (v) entrar(v); }
    }
    if (ctl.acao('KeyH') && emVeiculo) som.buzina(emVeiculo.tipo);
    if (ctl.acao('KeyM')) mensagem(som.alternarMudo() ? 'Som desligado' : 'Som ligado');
    if (ctl.acao('KeyG')) {
      const q = gfx.trocarQualidade();
      $('qualidade').textContent = q === 'alta' ? 'Gráfico: alto' : 'Gráfico: leve';
      mensagem(q === 'alta' ? 'Gráfico alto' : 'Gráfico leve (mais rápido)');
    }

    if (emVeiculo) {
      emVeiculo.dirigir(dt, ent, veiculos);
      if (emVeiculo.spec.montado) jogador.montar(emVeiculo); else jogador.pos.copy(emVeiculo.pos);
      som.motor(true, emVeiculo.vel, ent.frente > 0.1, emVeiculo.tipo);
    } else {
      jogador.atualizar(dt, ent, ctl.yaw);
    }
    const obst = veiculos.map((v) => v.pos);
    obst.push(jogador.pos);
    atualizarTransito(dt, obst);
    posicionarCamera(dt);

    sol.position.copy(alvoCam).addScaledVector(dirSol, 220);
    sol.target.position.copy(alvoCam);
    ceu.position.copy(camera.position);
    atualizarRio(dt);
    atualizarCiclistas(dt);
    atualizarRelogio(dt);

    // HUD
    const b = bairroEm(jogador.pos.x, jogador.pos.z);
    if (b !== bairroAtual) { bairroAtual = b; mostrarBairro(b); }
    if (tempoAviso > 0) { tempoAviso -= dt; if (tempoAviso <= 0) { $('aviso').classList.remove('mostra'); $('aviso').classList.add('some'); } }
    if (tempoMsg > 0) { tempoMsg -= dt; if (tempoMsg <= 0) $('msg').classList.remove('ve'); }
    if (emVeiculo) {
      $('velocimetro').classList.add('ve');
      $('kmh').textContent = Math.round(Math.abs(emVeiculo.vel) * 3.6);
      $('tipo-veiculo').textContent = emVeiculo.spec.nome;
      $('dica').classList.remove('ve');
      $('bt-e').textContent = 'SAIR';
      $('bt-e').classList.remove('apagado');
      document.body.classList.add('dirigindo');
    } else {
      $('velocimetro').classList.remove('ve');
      document.body.classList.remove('dirigindo');
      const v = maisPerto();
      if (v) {
        $('dica-txt').textContent = (v.spec.montado ? 'subir na ' : 'entrar no ') + v.spec.nome.toLowerCase();
        $('dica').classList.add('ve');
      } else $('dica').classList.remove('ve');
      $('bt-e').textContent = 'ENTRAR';
      $('bt-e').classList.toggle('apagado', !v);
    }
    minimapa(jogador.pos.x, jogador.pos.z, ctl.yaw, emVeiculo ? emVeiculo.ang : jogador.giro);
    gfx.desenhar();
  };

  // ferramenta de teste: teleporta e desenha um quadro
  window.jogo = {
    ir(x, z, yaw, pitch, dist) {
      if (emVeiculo) sair();
      jogador.pos.set(x, chao(x, z).h, z); if (yaw !== undefined) ctl.yaw = yaw;
      if (pitch !== undefined) ctl.pitch = pitch; if (dist !== undefined) ctl.dist = dist;
      distCam = ctl.dist; quadro(0.016);
    },
    entrar() { const v = maisPerto(); if (v) entrar(v); return !!v; },
    tecla(code, on) { if (on) ctl.teclas.add(code); else ctl.teclas.delete(code); },
    estado() { return { emVeiculo: emVeiculo && emVeiculo.tipo, vel: emVeiculo && emVeiculo.vel, x: jogador.pos.x, z: jogador.pos.z }; },
    parar() { renderer.setAnimationLoop(null); },
    quadro,
  };

  $('carregando').classList.add('pronto');
  renderer.setAnimationLoop(() => quadro(Math.min(0.05, relogio.getDelta())));
}

const comecar = (dados) => iniciar(dados || {}).catch((e) => {
  $('carregando-txt').textContent = 'Erro ao carregar: ' + e.message;
  console.error(e);
});
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(comecar); else comecar(hot?.data ?? {});
