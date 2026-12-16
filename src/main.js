// Limoeiro do Norte — Parte 1: o mapa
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

const $ = (id) => document.getElementById(id);
const status = (t) => { $('carregando-txt').textContent = t; };
const pausa = () => new Promise((r) => setTimeout(r, 30));

async function iniciar(salvo) {
  const tela = $('jogo');
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog('#d7ecf7', 160, 540);
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 1400);

  // céu do sertão: azul forte em cima, clarinho no horizonte
  const ceuGeo = new THREE.SphereGeometry(1000, 24, 12);
  const cc = [], cima = new THREE.Color('#2f86d6'), baixo = new THREE.Color('#d7ecf7');
  for (let i = 0; i < ceuGeo.attributes.position.count; i++) {
    const y = ceuGeo.attributes.position.getY(i) / 1000;
    const c = baixo.clone().lerp(cima, Math.pow(Math.max(0, y), 0.55));
    cc.push(c.r, c.g, c.b);
  }
  ceuGeo.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  const ceu = new THREE.Mesh(ceuGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  cena.add(ceu);
  const nuvens = new THREE.Group();
  const matNuvem = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#cfdde8', fog: false });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + Math.random() * 0.3, d = 500 + Math.random() * 250;
    const n = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), matNuvem);
      b.scale.set(25 + Math.random() * 20, 9 + Math.random() * 6, 18 + Math.random() * 10);
      b.position.set(k * 22 - 44, Math.random() * 6, Math.random() * 12);
      n.add(b);
    }
    n.position.set(Math.cos(a) * d, 150 + Math.random() * 90, Math.sin(a) * d);
    n.lookAt(0, n.position.y, 0);
    nuvens.add(n);
  }
  cena.add(nuvens);

  cena.add(new THREE.HemisphereLight('#cfe8ff', '#b59a63', 1.15));
  const sol = new THREE.DirectionalLight('#fff0d0', 2.3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 1, far: 400 });
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.4;
  cena.add(sol, sol.target);
  const dirSol = new THREE.Vector3(-0.55, 1, 0.35).normalize();

  status('Moldando o terreno e o Rio Jaguaribe...'); await pausa();
  criarTerreno(cena);
  criarEstradas(cena);
  const cons = new Construtor();
  const matMundo = new THREE.MeshLambertMaterial({ vertexColors: true });

  status('Erguendo a Catedral e a Praça da Matriz...'); await pausa();
  const atualizarRelogio = criarCentro(cena, cons);
  const atualizarRio = criarRio(cena, cons);

  status('Construindo as casas dos bairros...'); await pausa();
  criarBairros(cena, cons);
  cons.montar(cena, matMundo);

  status('Soltando as bicicletas na rua...'); await pausa();
  const atualizarCiclistas = criarCiclistas(cena);
  // bicicletas estacionadas na praça
  [[-34, -20], [-34, -18.8], [-34, -17.6], [34, -40], [34, -41.2]].forEach(([x, z], i) => {
    const b = criarBicicleta(['#d62828', '#1d3557', '#2a9d8f', '#f4a261', '#6a4c93'][i]);
    b.position.set(x, chao(x, z).h, z); b.rotation.y = Math.PI / 2 + (i % 2) * 0.15; cena.add(b);
  });

  const jogador = new Jogador(cena);
  const ctl = new Controles(tela);
  if (salvo && typeof salvo.x === 'number') {
    jogador.pos.set(salvo.x, chao(salvo.x, salvo.z).h, salvo.z);
    ctl.yaw = salvo.yaw ?? ctl.yaw;
  }
  const minimapa = criarMinimapa($('minimapa'));

  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });

  // aviso de bairro (estilo GTA)
  let bairroAtual = '', tempoAviso = 0;
  const mostrarBairro = (nome) => {
    $('bairro').textContent = nome;
    $('aviso').textContent = nome;
    $('aviso').classList.remove('some'); void $('aviso').offsetWidth; $('aviso').classList.add('mostra');
    tempoAviso = 3;
  };

  const alvoCam = new THREE.Vector3();
  let distCam = 9;
  const relogio = new THREE.Clock();
  window.claude?.hot?.snapshot?.(() => ({ x: jogador.pos.x, z: jogador.pos.z, yaw: ctl.yaw }));

  const posicionarCamera = () => {
    alvoCam.set(jogador.pos.x, jogador.pos.y + 1.6, jogador.pos.z);
    const { yaw, pitch } = ctl;
    // se tiver parede entre o jogador e a câmera, a câmera chega mais perto
    let dist = ctl.dist;
    const ux = Math.sin(yaw) * Math.cos(pitch), uy = Math.sin(pitch), uz = Math.cos(yaw) * Math.cos(pitch);
    for (let d = 1; d <= ctl.dist; d += 0.4) {
      if (uy * d < 9 && bateParede(alvoCam.x + ux * d, alvoCam.z + uz * d)) { dist = Math.max(1.2, d - 0.6); break; }
    }
    distCam += (dist - distCam) * (dist < distCam ? 1 : 0.08);
    dist = distCam;
    camera.position.set(
      alvoCam.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      alvoCam.y + Math.sin(pitch) * dist,
      alvoCam.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    const solo = chao(camera.position.x, camera.position.z).h + 0.6;
    if (camera.position.y < solo) camera.position.y = solo;
    camera.lookAt(alvoCam);
  };

  const quadro = (dt) => {
    jogador.atualizar(dt, ctl.entrada(dt), ctl.yaw);
    posicionarCamera();
    sol.position.copy(jogador.pos).addScaledVector(dirSol, 200);
    sol.target.position.copy(jogador.pos);
    ceu.position.copy(camera.position);
    nuvens.position.set(camera.position.x, 0, camera.position.z);
    atualizarRio(dt);
    atualizarCiclistas(dt);
    atualizarRelogio(dt);
    const b = bairroEm(jogador.pos.x, jogador.pos.z);
    if (b !== bairroAtual) { bairroAtual = b; mostrarBairro(b); }
    if (tempoAviso > 0) { tempoAviso -= dt; if (tempoAviso <= 0) { $('aviso').classList.remove('mostra'); $('aviso').classList.add('some'); } }
    minimapa(jogador.pos.x, jogador.pos.z, ctl.yaw, jogador.giro);
    renderer.render(cena, camera);
  };

  // ferramenta de teste: teleporta e desenha um quadro
  window.jogo = {
    ir(x, z, yaw, pitch, dist) {
      jogador.pos.set(x, chao(x, z).h, z); if (yaw !== undefined) ctl.yaw = yaw;
      if (pitch !== undefined) ctl.pitch = pitch; if (dist !== undefined) ctl.dist = dist;
      quadro(0.016);
    },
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
