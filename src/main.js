// Limoeiro do Norte — Parte 1 (mapa) + Parte 2 (veículos e gráficos novos)
import './virar.js'; // tem que ser o primeiro
import { curto } from './util.js';
import { cenaDe, N, velho } from './esticar.js';
import { mudarLugares } from './lugaresnovos.js';
import * as THREE from 'three';
import { alturaTerreno, criarTerreno, chao, definirPiso, foraDoMundo, MUNDO } from './terreno.js';
import { criarEstradas, alturaPiso } from './estradas.js';
import { Construtor } from './construtor.js';
import { bateParede, bate, CAIXAS } from './colisao.js';
import { criarRio } from './rio.js';
import { criarCentro } from './centro.js';
import { CASAS, ASSENTOS, criarBairros, bairroEm } from './bairros.js';
import { criarMarcos } from './marcos.js';
import { montarLetreiros } from './placas.js';
import { criarLugares } from './lugares.js';
import { criarSaida } from './saida.js';
import { criarSaidaNova } from './saidanova.js';
import { criarPista, prepararPista, MOTOS_DA_PISTA } from './pista.js';
import { usarMundo } from './acrobacia.js';
import { criarLugares2 } from './lugares2.js';
import { criarLugares3 } from './lugares3.js';
import { criarLugares4, enfeitarCidadeAlta } from './lugares4.js';
import { criarEvaristo } from './evaristo.js';
import { vaga, criarVagas } from './vagas.js';
import { criarPrimeira } from './primeira.js';
import { criarSocorro, pegarVolta } from './socorro.js';
import { PORTA_BUS, noCaminho, andarNoCorredor, lugarNoBus } from './onibus.js';
import { criarSamu, vestirAmbulancia } from './samu.js';
import { criarMarcasDePneu } from './marcaspneu.js';
import { criarLugares5 } from './lugares5.js';
import { criarSertao } from './sertao.js';
import { criarRelevo } from './relevo.js';
import { criarRuasReais, SOBROU } from './ruasreais.js';
import { criarComercio, LOJAS_REAIS, FORA } from './comercio.js';
import { criarCidadeAlta } from './cidadealta.js';
import { criarQuadras, NAO_COUBE_Q } from './quadras.js';
import { criarRuasPrincipais, NAO_COUBE_P } from './ruasprincipais.js';
import { criarPizzarias } from './pizzarias.js';
import { criarBarbearias } from './barbearia.js';
import { criarVisual } from './cabelo.js';
import { acertosAntes, acertosDepois, HOSPITAL } from './acertos.js';
import { criarAcademias } from './academia.js';
import { criarBoateFora, criarBoateDentro } from './boate.js';
import { aguenta, corpo, criarMusculo, guardarCorpo } from './corpo.js';
import { criarMissoes } from './missoes.js';
import { criarTaxi } from './taxi.js';
import { criarGangues } from './gangues.js';
import { criarRuasDoCentro, criarPrediosDoCentro } from './ruascentro.js';
import { criarCiclistas } from './npc.js';
import { Jogador } from './jogador.js';
import { criarAmigos } from './amigos.js';
import { Controles } from './controles.js';
import { criarMinimapa } from './minimapa.js';
import { criarTexturas, criarGraficos } from './graficos.js';
import { criarVeiculos, massa } from './veiculos.js';
import { criarTransito, porMotorista } from './transito.js';
import { Som } from './som.js';
import { ehCelular, criarControleToque } from './toque.js';
import { criarParticulas } from './particulas.js';
import { criarSangue } from './sangue.js';
import { criarObjetos } from './objetos.js';
import { criarPedestres } from './pessoas.js';
import { criarSombras } from './sombras.js';
import { rota } from './gps.js';
import { distRua, sortearPontoDeRua } from './estradas.js';
import { criarArma, ARMAS } from './arma.js';
import { LAMPADAS, luzEvento, luzUnica, atualizarLuzUnica, criarPocasDeLuz } from './luzes.js';
import { Veiculo } from './veiculos.js';
import { uFarol } from './carroleve.js';
import { luzDoCeu } from './ambiente.js';
import { comRelevo } from './desgaste.js';
import { ceuNaNevoa, janelas, pecaMiuda } from './capricho.js';
import { fatiar, fatiasPerto } from './fatias.js';
import { fotoDasArvores, materialCopa, vento } from './plantas.js';
import { criarPessoa, DETALHE, USAR3D } from './pessoas.js';
import { criarPolicia } from './policia.js';
import { carregarModelos3D } from './pessoas3d.js';
import { carregarRB, RB, criarPessoaRB, ASSENTO_CARRO } from './rocketbox.js';
import { criarPostesEFios, criarPlacasDeRua, criarMato, criarMeioFioEFaixas, criarHorizonte } from './detalhes.js';

const $ = (id) => document.getElementById(id);
const carga = window.carga, status = (t, p) => { $('carregando-txt').textContent = t; if (p) carga?.vai(p); };
const pausa = () => new Promise((r) => setTimeout(r, 25)), vai = (p) => { carga?.vai(p); return pausa(); }; // vai: anda a barrinha (os números saíram do tempo medido de cada passo)

async function iniciar(salvo) {
  carga?.jogo();
  const tela = $('jogo');
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.62;

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 1700);
  ceuNaNevoa(); const gfx = criarGraficos(renderer, cena, camera);
  const { sol, dirSol, ceu } = gfx;

  status('Pintando as texturas...', 20.5); await pausa();
  const tex = criarTexturas();

  status('Moldando o terreno e o Rio Jaguaribe...', 22); await pausa();
  const detalheDoChao = criarTerreno(cena, tex);
  await vai(30); criarEstradas(cena, tex); await vai(32);
  const cons = new Construtor();
  const materiais = {
    padrao: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, envMapIntensity: 0.55 }),
    vidro: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.5 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.7 }),
    lampada: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#ffe2a8', emissiveIntensity: 0 }),
  };
  materiais.vidro.emissive = new THREE.Color('#ffc978'); materiais.vidro.emissiveIntensity = 0;
  // telha canal: as ondas (capa e canal) desenhadas descendo o caimento do telhado
  materiais.telha = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: 0.5 });
  materiais.telha.onBeforeCompile = (sh) => {
    sh.uniforms.tDet = { value: tex.reboco };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDet; varying vec3 vWP; varying vec3 vWN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 desce = normalize(vWN.xz + 1e-4); vec2 ao = vec2(-desce.y, desce.x);
        float u = dot(vWP.xz, ao) / 0.19, v = dot(vWP.xz, desce) / 0.42;
        float onda = abs(fract(u) - 0.5) * 2.0;
        float capa = step(0.5, fract(u * 0.5));
        float lado = 1.0 - smoothstep(0.0, 1.0, abs(vWN.y)) * 0.0;
        float sombraOnda = mix(0.62, 1.12, smoothstep(0.0, 1.0, 1.0 - onda));
        float emenda = smoothstep(0.88, 1.0, fract(v)) * 0.25;
        float suj = texture2D(tDet, vWP.xz * 0.11).r;
        float k = (abs(vWN.y) > 0.35 && abs(vWN.y) < 0.995) ? 1.0 : 0.0;
        float liso = clamp(fwidth(u) * 1.3, 0.0, 1.0); // de longe as ondas viram uma cor só (não chia)
        diffuseColor.rgb *= mix(1.0, mix(sombraOnda * (1.0 - emenda), 0.86, liso) * mix(0.82, 1.06, suj) * mix(0.93, 1.03, capa), k);
        float peca = fract(sin(dot(floor(vec2(u * 0.5, v)), vec2(12.9898, 78.233))) * 43758.5453), lodo = smoothstep(0.5, 0.8, texture2D(tDet, vWP.xz * 0.037 + 0.21).r);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.42, 0.4, 0.18))) * vec3(1.16, 1.0, 0.86), (0.3 + 0.3 * lodo) * k); // telha queimada de sol: menos laranja
        diffuseColor.rgb *= 1.0 - k * (lodo * 0.26 + (peca - 0.5) * 0.24 * (1.0 - liso)); // lodo em manchas e cada telha de um tom
        alt = k * (0.03 * (1.0 - onda * onda) + 0.012 * fract(v) + 0.004 * peca) * (1.0 - liso); gasto = k * (lodo * 0.14 - 0.1 * peca);`);
    comRelevo(sh);
  };
  materiais.copa = materialCopa(gfx.qualidade === 'leve'); // copas das árvores (plantas.js)
  materiais.foto = fotoDasArvores(renderer, materiais.copa.map, gfx.qualidade === 'leve'); // e a foto delas, para longe
  materiais.azulejo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0, envMapIntensity: 1.1 });
  const uTempo = { value: 0 }, MICRO = gfx.qualidade === 'leve' ? '' : '+ texture2D(tDet, uvP * 1.9).r * 0.006'; // grão fino do reboco: só no gráfico alto
  // paredes: textura de reboco pela posição no mundo (sem precisar de UV), cor desbotada pelo sol
  // em manchas grandes e reboco descascado aparecendo o cimento em alguns pontos
  materiais.padrao.onBeforeCompile = (sh) => {
    sh.uniforms.tDet = { value: tex.reboco };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDet; varying vec3 vWP; varying vec3 vWN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bw = abs(vWN); bw = step(bw.yzx, bw) * step(bw.zxy, bw); // só o lado que manda (1 leitura em vez de 3)
        vec2 uvP = bw.x > 0.5 ? vWP.zy : bw.y > 0.5 ? vWP.xz : vWP.xy;
        float det = texture2D(tDet, uvP * 0.28).r;
        diffuseColor.rgb *= mix(0.8, 1.12, det);
        float parede = 1.0 - bw.y;
        float grande = texture2D(tDet, vWP.xz * 0.013 + vWP.y * 0.004).r;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 1.05 + 0.04, smoothstep(0.55, 0.85, grande) * 0.35 * parede);
        float casca = texture2D(tDet, uvP * 0.21 + 0.37).r;
        // escorrido de chuva: risco comprido na vertical, mais forte em umas paredes que em outras
        float esc = texture2D(tDet, vec2((bw.x > 0.5 ? vWP.z : vWP.x) * 0.31, vWP.y * 0.022 + 0.13)).r;
        diffuseColor.rgb *= 1.0 - parede * smoothstep(0.52, 0.86, esc) * smoothstep(0.35, 0.7, grande) * 0.3;
        // pé da parede sujo de terra, desigual
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.74, 0.62, 0.5), parede * smoothstep(1.0, 0.1, vWP.y - det * 0.5) * 0.6);
        float desc = smoothstep(0.945, 0.965, casca) * parede * smoothstep(0.5, 0.68, dot(vColor.rgb, vec3(0.33)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.64, 0.61, 0.56) * (0.85 + det * 0.25), desc * 0.75);
        alt = det * 0.02 - desc * 0.007 ${MICRO}; gasto = (0.5 - det) * 0.3 + desc * 0.1;`);
    comRelevo(sh);
  };
  // azulejo de fachada: rejunte desenhado pela posição (quadradinhos de 15 cm)
  materiais.azulejo.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an = abs(normalize(vWN)); vec2 q = (an.x > an.z ? vWP.zy : vWP.xy) / 0.15;
        vec2 f = abs(fract(q) - 0.5);
        float rej = smoothstep(0.455, 0.48, max(f.x, f.y));
        float var = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.93 + var * 0.12), vec3(0.86, 0.85, 0.82), rej); alt = -0.003 * rej; gasto = rej * 0.5 + var * 0.12;`);
    comRelevo(sh);
  };
  // tijolo de oito furos sem reboco, com a massa entre um e outro
  materiais.tijolo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.5 });
  materiais.tijolo.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; // tijolo')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = vec2(dot(vWP.xz, vec2(-vWN.z, vWN.x)), vWP.y) / vec2(0.29, 0.19); q.x += 0.5 * mod(floor(q.y), 2.0);
        vec2 f = abs(fract(q) - 0.5); float jun = max(smoothstep(0.44, 0.48, f.x), smoothstep(0.42, 0.47, f.y));
        float v = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453), longe = clamp(fwidth(q.y) * 1.6, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.78 + v * 0.4), vec3(0.45, 0.42, 0.38), mix(jun, 0.22, longe)); alt = (v * 0.004 - jun * 0.012) * (1.0 - longe);`);
    comRelevo(sh);
  };
  // janelas à noite: cada uma de um jeito (apagada, luz amarela, luz branca, TV piscando)
  janelas(materiais.vidro, uTempo);

  for (const k of ['padrao', 'telha', 'tijolo']) luzDoCeu(materiais[k]);
  materiais.miudo = pecaMiuda(materiais);

  status('Erguendo a Catedral e a Praça da Matriz...', 32.5); await pausa();
  const atualizarRelogio = velho(() => criarCentro(cenaDe(cena), cons));
  await vai(33); criarMarcos(cena, cons); acertosAntes(cena, cons);
  criarLugares2(cena, cons); criarLugares3(cena, cons); criarLugares4(cena, cons); criarLugares5(cena, cons); criarEvaristo(cena, cons);
  criarLugares(cena, cons);
  prepararPista(); criarSaida(cena, cons); criarSaidaNova(cena, cons); criarPista(cena, cons);
  await vai(34); criarPizzarias(cena, cons);
  criarBoateFora(cena, cons); criarRuasReais(cena, cons);
  criarCidadeAlta(cena, cons);
  criarPrediosDoCentro(cena, cons);
  await vai(35); mudarLugares();
  criarRuasPrincipais(cena, cons, LOJAS_REAIS);
  await vai(38); criarComercio(cena, cons); criarBarbearias(cena, cons); criarAcademias(cena, cons); criarBoateDentro(cena, cons);
  await vai(38.6); acertosDepois(cons); criarQuadras(cena, cons);
  criarRelevo(cons);
  const atualizarRio = criarRio(cena, cons, tex);

  status('Construindo as casas dos bairros...', 40); await pausa();
  await criarBairros(cena, cons, gfx.celular && gfx.qualidade === 'leve', (k) => vai(40 + 20 * k));
  await vai(60); enfeitarCidadeAlta(cons); criarSertao(cons);
  criarPostesEFios(cena, cons);
  criarPlacasDeRua(cena, cons);
  criarMeioFioEFaixas(cena, cons);
  const semaforos = criarRuasDoCentro(cena, cons);
  await vai(63); montarLetreiros(cena); await vai(65);
  const mundo = cons.montar(cena, materiais, alturaTerreno); // a cidade abre por partes em volta da câmera (mundo.js)
  usarMundo(mundo); definirPiso(alturaPiso); // daqui em diante, pé e pneu encostam no asfalto
  await vai(67); criarSombras(cena);
  status('Plantando o mato e levantando a Chapada do Apodi...', 67.6); await pausa();
  const celLeve = gfx.celular && gfx.qualidade === 'leve'; // celular no leve: corta o que mais pesa
  const detalheDoMato = criarMato(cena, celLeve ? 6000 : 14000);
  await vai(68.3); const seguirHorizonte = criarHorizonte(cena);

  status('Estacionando carros, motos e bicicletas...', 68.5); await pausa();
  DETALHE.ligado = gfx.qualidade !== 'leve';
  const veiculos = await criarVeiculos(cena, (k) => vai(68.5 + 11 * k)); for (const v of veiculos) v.casa = [v.pos.x, v.pos.z, v.ang];
  await vai(79.7); const atualizarTransito = criarTransito(cena, veiculos, celLeve ? 20 : gfx.qualidade === 'leve' ? 28 : 36, celLeve ? 0.15 : 0.3, semaforos, celLeve ? 2 : 3);
  await vai(80); const ciclistas = criarCiclistas(cena, 24);
  status('Chamando o povo para a rua...', 80); await pausa();
  let erro3d = null; const tP = setInterval(() => carga?.vai(80 + 12 * Math.min(1, Object.keys(RB.bases).length / 14)), 100); // cada boneco que chega
  try {
    // pessoas realistas (Rocketbox) e os bonecos antigos (Quaternius) carregam juntos
    const rb = carregarRB(12).catch((e) => { console.warn('pessoas realistas não carregaram', e); });
    await Promise.race([Promise.all([carregarModelos3D(), rb]), new Promise((_, rej) => setTimeout(() => rej(new Error('demorou demais')), 45000))]);
  } catch (e) { erro3d = e; console.warn('bonecos 3D não carregaram, usando os simples', e); }
  clearInterval(tP); if (erro3d && RB.pronto) erro3d = null;
  const pedestres = criarPedestres(cena, celLeve ? 30 : gfx.qualidade === 'leve' ? 45 : 75);
  await vai(93); const objetos = criarObjetos(cena);
  const particulas = criarParticulas(cena);
  // bicicletas e motos encostadas nas casas e lojas (de verdade: dá para pegar)
  vaga('bicicleta', '#d62828', -79.6, 1.5, Math.PI / 2); vaga('bicicleta', '#2a9d8f', -80, -1.2, Math.PI / 2 + 0.1); vaga('bicicleta', '#f4a261', ...N(-76, -91), Math.PI / 2);
  for (const q of MOTOS_DA_PISTA) vaga('moto', q.cor, q.x, q.z, q.ang, 'trilha');
  vaga('ambulancia', '#f4f4f2', ...HOSPITAL.ambulancia, Math.PI); // a do hospital
  const cuidarVagas = criarVagas(veiculos, (t, c, x, z, a, e) => { const v = new Veiculo(t, c, x, z, a, e); if (t === 'ambulancia') vestirAmbulancia(v); return v; }, cena), marcas = criarMarcasDePneu(cena);

  let emVeiculo = null;
  const jogador = new Jogador(cena);
  jogador.extraBate = (x, z) => veiculos.some((v) => v !== emVeiculo && Math.abs(v.pos.x - x) < 7.5 && Math.abs(v.pos.z - z) < 7.5 && v.encostaEm(x, z, 0.28));
  jogador.veiculos = veiculos;
  const ctl = new Controles(tela);
  const arma = criarArma(cena, jogador);
  const som = new Som();
  ctl.aoInteragir = () => som.iniciar();
  if (salvo && typeof salvo.x === 'number' && chao(salvo.x, salvo.z).ok && !foraDoMundo(salvo.x, salvo.z)) {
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
  let bairroAtual = '', tempoAviso = 0, tempoMsg = 0, avisoFora = false;
  const mostrarBairro = (nome) => {
    $('bairro').textContent = nome;
    $('aviso').textContent = nome;
    $('aviso').classList.remove('some'); void $('aviso').offsetWidth; $('aviso').classList.add('mostra');
    tempoAviso = 1.3;
  };
  const mensagem = (t) => { $('msg').textContent = t; $('msg').classList.add('ve'); tempoMsg = 2.2; };
  if (ehCelular()) { criarControleToque(ctl, som); ctl.dist = 2.75; } // no celular a tela é pequena: câmera mais perto do boneco (no carro ela aproxima junto)
  const NOMES_Q = { leve: 'leve', alta: 'alto', ultra: 'ULTRA' };
  $('qualidade').textContent = 'Gráfico: ' + NOMES_Q[gfx.qualidade];
  $('bt-grafico').textContent = 'GRÁFICO: ' + NOMES_Q[gfx.qualidade].toUpperCase();
  $('bt-grafico').addEventListener('click', () => ctl.acoes.add('KeyG'));

  // ---------- Destino marcado no mapa (GPS) ----------
  const COM_SIRENE = new Set(['ambulancia', 'viatura']); let tH = 0, tBz = 0, apertouH = false;
  let destino = null, rotaAtual = null, tempoRota = 0, mapaAberto = false;
  const farol = new THREE.Group();
  const matFarol = new THREE.MeshBasicMaterial({ color: '#d68cff', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  farol.add(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 120, 16, 1, true).translate(0, 60, 0), matFarol));
  const anel = new THREE.Mesh(new THREE.RingGeometry(2.2, 3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d68cff', transparent: true, opacity: 0.8, depthWrite: false }));
  anel.position.y = 0.15; farol.add(anel);
  farol.visible = false; cena.add(farol);
  let destinoMissao = false;
  const marcarDestino = (p, missao = false) => {
    destinoMissao = !!p && missao; destino = p; rotaAtual = null; tempoRota = 0;
    farol.visible = !!p;
    if (p) farol.position.set(p[0], chao(p[0], p[1]).h, p[1]);
    $('destino').classList.toggle('ve', !!p);
  };
  const abrirMapa = (abrir) => {
    mapaAberto = abrir;
    document.body.classList.toggle('mapa-aberto', abrir);
    if (abrir && document.pointerLockElement) document.exitPointerLock?.();
    if (abrir) desenharMapaGrande(); else taxi.fechouMapa();
  };
  let amigos = null; // jogar junto (amigos.js)
  const desenharMapaGrande = () => minimapa.desenharGrande($('mapa-cv'), jogador.pos.x, jogador.pos.z, emVeiculo ? emVeiculo.ang : jogador.giro, rotaAtual, destino, amigos?.pontos());
  $('minimapa').addEventListener('click', () => abrirMapa(true));
  $('bt-mapa-fechar').addEventListener('click', () => abrirMapa(false));
  $('bt-mapa-limpar').addEventListener('click', () => { if (!destinoMissao) marcarDestino(null); desenharMapaGrande(); });
  // mapa grande: rodinha do mouse ou pinça com dois dedos dá zoom; arrastar move; toque rápido marca o destino
  const cvM = $('mapa-cv'), dedos = new Map();
  let arrastou = 0, pinca = 0;
  const rel = (e) => { const r = cvM.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cvM.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = rel(e); minimapa.zoomEm(x, y, Math.exp(-e.deltaY * 0.0015)); desenharMapaGrande(); }, { passive: false });
  cvM.addEventListener('pointerdown', (e) => { cvM.setPointerCapture(e.pointerId); dedos.set(e.pointerId, rel(e)); if (dedos.size === 1) arrastou = 0; });
  cvM.addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return;
    const ant = dedos.get(e.pointerId), atual = rel(e);
    if (dedos.size >= 2) {
      const [a, b] = [...dedos.values()];
      const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
      dedos.set(e.pointerId, atual);
      const [c, d] = [...dedos.values()];
      const d1 = Math.hypot(c[0] - d[0], c[1] - d[1]);
      if (d0 > 5) minimapa.zoomEm((c[0] + d[0]) / 2, (c[1] + d[1]) / 2, d1 / d0);
      minimapa.arrastar((atual[0] - ant[0]) / 2, (atual[1] - ant[1]) / 2);
      arrastou = 99; pinca = performance.now();
    } else {
      dedos.set(e.pointerId, atual);
      arrastou += Math.hypot(atual[0] - ant[0], atual[1] - ant[1]);
      if (arrastou > 6) minimapa.arrastar(atual[0] - ant[0], atual[1] - ant[1]);
    }
    desenharMapaGrande();
  });
  const soltar = (e) => {
    if (!dedos.has(e.pointerId)) return;
    const unico = dedos.size === 1;
    dedos.delete(e.pointerId);
    if (unico && arrastou <= 6 && performance.now() - pinca > 300) {
      const [x, y] = rel(e);
      const p = minimapa.noMarco(x, y) || minimapa.telaParaMundo(x, y);
      if (!p) return;
      if (taxi.noMapa) { taxi.escolheu(p); return; }
      if (destinoMissao) { mensagem('Termine a missão para marcar outro destino'); return; }
      marcarDestino(p);
      rotaAtual = rota(jogador.pos.x, jogador.pos.z, p[0], p[1]);
      desenharMapaGrande();
    }
  };
  cvM.addEventListener('pointerup', soltar);
  cvM.addEventListener('pointercancel', (e) => dedos.delete(e.pointerId));
  $('bt-mapa-mais').addEventListener('click', () => { minimapa.zoomEm(cvM.clientWidth / 2, cvM.clientHeight / 2, 1.6); desenharMapaGrande(); });
  $('bt-mapa-menos').addEventListener('click', () => { minimapa.zoomEm(cvM.clientWidth / 2, cvM.clientHeight / 2, 1 / 1.6); desenharMapaGrande(); });
  $('bt-mapa-eu').addEventListener('click', () => { minimapa.centrar(jogador.pos.x, jogador.pos.z, Math.max(3, minimapa.zm.zoom)); desenharMapaGrande(); });

  // ---------- Entrar e sair dos veículos ----------
  const maisPerto = () => {
    let melhor = null, dm = 1e9;
    for (const v of veiculos) {
      const d = Math.hypot(v.pos.x - jogador.pos.x, v.pos.z - jogador.pos.z);
      const lim = v.spec.montado ? 3.2 : v.spec.onibus ? 8 : v.spec.caminhao ? 7 : 4.8;
      if (d < lim && d < dm && Math.abs(v.vel) < 6) { dm = d; melhor = v; }
    }
    return melhor;
  };
  // ciclista perto (para roubar a bicicleta)
  const ciclistaPerto = () => {
    for (const c of ciclistas.lista) if (!c.caiu && c.m.visible && Math.hypot(c.m.position.x - jogador.pos.x, c.m.position.z - jogador.pos.z) < 2.6) return c;
    return null;
  };
  // quando alguém cai da bicicleta: a bike fica no chão (dá para pegar) e a pessoa cai e foge
  ciclistas.definirAoDerrubar((c, x, y, z, ang, vx, vz, vel = 0) => {
    const bike = new Veiculo('bicicleta', c.m.userData.corBike || '#d62828', x, z, ang);
    bike.vx = vx * 0.25; bike.vz = vz * 0.25; bike.solto = true; bike.tombada = true; bike.ajustarAoChao(0);
    cena.add(bike.modelo); veiculos.push(bike);
    const p = criarPessoa();
    const qc = pedestres.adicionarSolto(p, x, y + 0.9, z, vx * 0.8 + (Math.random() - 0.5) * 2, vz * 0.8 + (Math.random() - 0.5) * 2, 3 + Math.min(3, vel * 0.12));
    if (vel > 7) { qc.vida -= (vel - 5) * 7; if (qc.vida <= 0) qc.morto = true; qc.arrasta = 0.5; pedestres.ganchos.aoFerir?.(qc, vx, vz, Math.min(1.7, vel / 12)); if (emVeiculo && Math.hypot(emVeiculo.pos.x - x, emVeiculo.pos.z - z) < 6) policia.crime(qc.morto ? 1.5 : vel > 11 ? 0.5 : 0.2, qc.morto ? 'morte' : 'agressao', qc); }
    c.bike = bike; caidas.push(bike); if (caidas.length > 8) { const v = caidas.shift(); v.tSobra = 60; }
  });
  // ---------- faxina (como nos jogos grandes) ----------
  // o que sobra de acidente (carro batido, queimado, largado, moto e bicicleta no chão, cone derrubado) só some quando você não está vendo:
  // saiu de perto e ficou uns segundos sem olhar, já não está mais lá quando volta. O último veículo que você usou fica guardado mais tempo.
  const caidas = []; let tFaxina = 0, meuUltimo = null; const _fr = new THREE.Frustum(), _fm = new THREE.Matrix4(), _fe = new THREE.Sphere();
  const vendo = (x, y, z, r = 3) => { const d = Math.hypot(x - camera.position.x, z - camera.position.z); return d < 26 || (d < 170 && _fr.intersectsSphere(_fe.set(_fe.center.set(x, y + 1, z), r))); };
  const consertar = (v) => { if (v.explodiu) { v.modelo.traverse((o) => { if (o.userData.matBom) { o.material = o.userData.matBom; o.userData.matBom = null; } }); v.explodiu = false; } v.acidente = null; v.tombada = false; v.solto = false; v.vida = undefined; v.fogo = 0; v.culpa = undefined; v.explodiuTiro = false; v.capota = null; v.perdeu = 0; v.patina = 0; v.emp = v.vemp = 0; v.vx = v.vz = v.w = v.vel = 0; v.inclina = 0; v.tSobra = 0; v.largado = false; v.sirene = false; v.noAr = false; };
  const recolher = (v) => {
    const ia = v.iaAc || v.iaOrig;
    if (ia && !v.pol) { // era do trânsito: conserta, ganha motorista novo e volta a rodar longe da vista
      let p = null; for (let k = 0; k < 10 && !p; k++) { const q = sortearPontoDeRua(jogador.pos.x, jogador.pos.z, 140, 260, (e) => e.tipo !== 'calcamento' && !e.anel && (!v.spec.caminhao || e.tipo === 'avenida')); if (q && !vendo(q.x, 0, q.z, 6)) p = q; } if (!p) return;
      consertar(v); v.ia = ia; ia.pausa = 0; ia.chamada = null; if (!atualizarTransito.colocar(v, p)) { v.ia = null; v.iaAc = ia; v.largado = true; v.tSobra = 20; return; } v.iaAc = v.iaOrig = null; if (!v.npc) porMotorista(v); return;
    }
    if (v.casa) { if (vendo(v.casa[0], 0, v.casa[1], 5) || veiculos.some((o) => o !== v && Math.hypot(o.pos.x - v.casa[0], o.pos.z - v.casa[1]) < 2.5)) return; consertar(v); v.pos.x = v.casa[0]; v.pos.z = v.casa[1]; v.ang = v.casa[2]; v.ajustarAoChao(0); return; } // estacionado de fábrica: volta para a vaga
    const k = veiculos.indexOf(v); if (k >= 0) veiculos.splice(k, 1); cena.remove(v.modelo); if (v.vaga) { v.vaga.usada = false; v.vaga = null; }
    const c = caidas.findIndex((q) => q === v); if (c >= 0) caidas.splice(c, 1); if (meuUltimo === v) meuUltimo = null;
  };
  const faxina = (dt) => {
    if ((tFaxina += dt) < 1) return; const passou = tFaxina; tFaxina = 0; if (missoes.dentro && missoes.corte) return; camera.updateMatrixWorld(); _fr.setFromProjectionMatrix(_fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (emVeiculo && !taxi.viagem) { meuUltimo = emVeiculo; emVeiculo.largado = true; }
    let feitos = 0; for (let i = veiculos.length - 1; i >= 0 && feitos < 2; i--) {
      const v = veiculos[i]; if (v === emVeiculo || v.motorista || v.pol || entrada?.v === v || roubo?.v === v || saindo?.v === v || missoes.usa?.(v) || queimando.some((q) => q.v === v)) { v.tSobra = 0; continue; }
      const sobra = v.explodiu || v.tombada || v.largado || (v.iaAc && !v.ia) || (!v.ia && !v.npc && (v.vida ?? 100) < 60) || (v.casa && !v.ia && Math.hypot(v.pos.x - v.casa[0], v.pos.z - v.casa[1]) > 2.5); if (!sobra) { v.tSobra = 0; continue; }
      const d = Math.hypot(v.pos.x - jogador.pos.x, v.pos.z - jogador.pos.z), visto = vendo(v.pos.x, v.pos.y, v.pos.z, v.spec.meioComp + 0.5); v.tSobra = visto ? Math.max(0, (v.tSobra || 0) - passou * 0.5) : (v.tSobra || 0) + passou;
      const inteiro = v === meuUltimo && !v.explodiu, lim = inteiro ? 240 : d > 120 ? 4 : v.tipo === 'bicicleta' ? 10 : 18; if (visto || v.tSobra < lim || (inteiro && d < 260)) continue; recolher(v); feitos++;
    }
    for (const o of objetos.lista) { if (!o.caido || o.ativo) continue; o.tCaido = (o.tCaido || 0) + passou; const C = o.casa; if (!C || o.tCaido < 25 || vendo(o.pos.x, o.pos.y, o.pos.z, 1) || vendo(C.p.x, C.p.y, C.p.z, 1)) continue; o.pos.copy(C.p); o.malha.quaternion.copy(C.q); o.caido = false; o.tCaido = 0; o.vel.set(0, 0, 0); o.giro.set(0, 0, 0); }
  };

  // ---------- carros: dano, fumaça e explosão ----------
  const matQueimado = new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: 0.95 });
  const flash = luzEvento('#ff8a30', 60, 2); cena.add(luzUnica);
  const queimando = [];
  // vida do veículo (como no San Andreas): aguenta várias batidas; fumaça branca < 60, preta < 35,
  // pega fogo com 15 ou menos e explode alguns segundos depois (dá tempo de pular fora)
  const vidaMaxV = (v) => (v.spec.caminhao ? 160 : v.tipo === 'moto' ? 60 : 100);
  function danificar(v, dano, P, culpaMinha = false) {
    if (v.explodiu || v.tipo === 'bicicleta') return;
    v.vida = (v.vida ?? vidaMaxV(v)) - dano;
    if (v.pol && v.pol.ativo && P) policia.crime(0.6, 'policial'); if (P || culpaMinha) { v.culpa = relogio.elapsedTime; if (P) v.explodiuTiro = true; }
    if (v.vida <= -45) explodir(v); // pancada enorme (explosão do lado, muito tiro): vai na hora
    else if (v.vida <= 15 && !v.fogo) {
      v.fogo = 4.5 + Math.random() * 2; // segundos até explodir
      if (v === emVeiculo) mensagem(v.spec.montado ? 'A moto está pegando fogo! Pula fora!' : 'O carro está pegando fogo! Sai dele!');
    }
  }
  function explodir(v) {
    v.explodiu = true;
    const dj = Math.hypot(v.pos.x - jogador.pos.x, v.pos.z - jogador.pos.z);
    if (dj < 60 && v.culpa !== undefined && relogio.elapsedTime - v.culpa < 25) policia.crime(v.pol ? 5 : v.explodiuTiro ? 3 : 1, v.pol ? 'policial' : 'explosao'); // só se foi você quem causou
    if (dj < 8) setTimeout(() => ferir(45 * (1 - dj / 8)), 0);
    v.modelo.traverse((o) => { if (o.isMesh && !o.userData.matBom) o.userData.matBom = o.material; if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(() => matQueimado) : matQueimado; });
    if (v.npc) { // motorista sai voando
      const npc = v.npc; v.npc = null;
      const w = new THREE.Vector3(); npc.grupo.getWorldPosition(w); v.modelo.remove(npc.grupo);
      npc.grupo.position.set(0, 0, 0); npc.grupo.rotation.set(0, 0, 0); npc.grupo.visible = true;
      pedestres.adicionarSolto(npc.is3d ? npc : criarPessoa(), w.x, w.y + 1, w.z, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, 7);
    }
    v.ia = null; v.vel = 0; v.vx *= 0.2; v.vz *= 0.2;
    if (v === emVeiculo) sair(true);
    particulas.explosao(v.pos.x, v.pos.y + 0.8, v.pos.z);
    flash.position.set(v.pos.x, v.pos.y + 2, v.pos.z); flash.intensity = 400;
    som.explosao();
    const d = Math.hypot(v.pos.x - camera.position.x, v.pos.z - camera.position.z);
    tremor = Math.min(1, tremor + Math.max(0, 1 - d / 60));
    queimando.push({ v, t: 18 });
    // empurra quem está perto
    for (const q of pedestres.lista) {
      const dx = q.pos.x - v.pos.x, dz = q.pos.z - v.pos.z, L = Math.hypot(dx, dz);
      if (L < 9 && q.estado !== 'caido') pedestres.atingir(q, dx / (L || 1) * 2.5, dz / (L || 1) * 2.5, 160 * (1 - L / 9) + 20, true);
    }
    for (const c of ciclistas.lista) if (!c.caiu && Math.hypot(c.m.position.x - v.pos.x, c.m.position.z - v.pos.z) < 9) ciclistas.derrubar(c, c.m.position.x - v.pos.x, c.m.position.z - v.pos.z);
    objetos.empurrar(v.pos.x, v.pos.z, 0, 0, 8, 3);
    for (const o of objetos.lista) if (o.ativo && Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < 9) { o.vel.x = (o.pos.x - v.pos.x) * 1.5; o.vel.z = (o.pos.z - v.pos.z) * 1.5; o.vel.y = 7; }
    pedestres.assustar(v.pos.x, v.pos.z, 50); pedestres.vida.caso(v.pos.x, v.pos.z, 2);
    // carros vizinhos levam dano (dá para fazer explosão em cadeia!)
    for (const o of veiculos) {
      if (o === v || o.explodiu) continue;
      const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, L = Math.hypot(dx, dz);
      if (L < 8) { o.vx += dx / (L || 1) * 6; o.vz += dz / (L || 1) * 6; if (!o.ia && !o.motorista) o.solto = true; setTimeout(() => danificar(o, 60 * (1 - L / 8), null), 350); }
    }
  }
  const atualizarDanos = (dt) => {
    if (flash.intensity > 0) flash.intensity = Math.max(0, flash.intensity - dt * 900);
    for (const v of veiculos) {
      if (v.explodiu || v.vida === undefined || v.vida >= 60) continue;
      const [x, z] = v.ponto(0, v.spec.meioComp * 0.6);
      if (v.fogo) { // capô pegando fogo: conta os segundos até explodir
        v.fogo -= dt;
        if (Math.random() < 0.6) particulas.fogo(x, v.pos.y + 1, z, 0.55);
        if (Math.random() < 0.4) particulas.fumacaPreta(x, v.pos.y + 1.3, z);
        if (v.fogo <= 0) explodir(v);
      } else if (v.vida < 35) { if (Math.random() < 0.35) particulas.fumacaPreta(x, v.pos.y + 1, z); }
      else if (Math.random() < 0.18) particulas.fumaca(x, v.pos.y + 0.85, z); // motor fumaçando (branco)
    }
    for (let i = queimando.length - 1; i >= 0; i--) {
      const q = queimando[i]; q.t -= dt;
      if (Math.random() < 0.8) particulas.fogo(q.v.pos.x, q.v.pos.y + 0.9, q.v.pos.z, Math.min(1, q.t / 6));
      if (Math.random() < 0.5) particulas.fumacaPreta(q.v.pos.x, q.v.pos.y + 1.6, q.v.pos.z);
      if (q.t <= 0) queimando.splice(i, 1);
    }
  };

  // ---------- luzes da noite: postes perto acendem de verdade, farol no carro ----------
  let hora = 16.5;
  const relogioTxt = () => { const h = Math.floor(hora), m = Math.floor((hora - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
  const NLUZ = celLeve ? 1 : gfx.qualidade === 'leve' ? 2 : 4; // luz de verdade só nos postes mais perto; os outros têm a poça de luz no chão
  const pocasDeLuz = criarPocasDeLuz(cena);
  const luzesPoste = [];
  // de dia este grupo fica desligado: luz apagada também custa, porque a placa de vídeo faz a conta dela em cada ponto da tela
  const gNoite = new THREE.Group(); cena.add(gNoite);
  for (let i = 0; i < NLUZ; i++) { const l = new THREE.PointLight('#ffcf8a', 0, 26, 1.6); gNoite.add(l); luzesPoste.push(l); }
  const farolCarro = new THREE.SpotLight('#fff4dc', 0, 55, 0.55, 0.45, 1.2);
  gNoite.add(farolCarro, farolCarro.target);
  let tempoLuz = 0;
  const atualizarLuzes = (dt) => {
    const noite = missoes.dentro ? (missoes.dentro.q.boate ? 0.16 : missoes.dentro.q.barbearia || missoes.dentro.q.academia ? 0.4 : 0.7) : 1 - gfx.hora.dia;
    particulas.luz(1 - noite * 0.8);
    uFarol.value = 0.25 + noite * 0.75; // faróis e lanternas: fracos de dia, fortes à noite
    pocasDeLuz(noite);
    gNoite.visible = noite > (gNoite.visible ? 0.015 : 0.03);
    if (!gNoite.visible) { farolCarro.intensity = 0; return; }
    tempoLuz -= dt;
    if (tempoLuz <= 0) {
      tempoLuz = 0.5;
      const cx = camera.position.x, cz = camera.position.z;
      const perto = LAMPADAS.map((p) => [p, (p[0] - cx) ** 2 + (p[2] - cz) ** 2]).filter((a) => a[1] < 250 * 250).sort((a, b) => a[1] - b[1]).slice(0, NLUZ);
      luzesPoste.forEach((l, i) => { const p = perto[i]; if (p) l.position.set(p[0][0], p[0][1], p[0][2]); });
    }
    const focos = missoes.dentro?.q.boate ? missoes.noite.focos : null; // na boate as mesmas luzes viram as do bar, dos sofás e da porta, coloridas
    luzesPoste.forEach((l, i) => { const f = focos?.[i]; if (focos) { l.intensity = f ? f[4] : 0; if (f) { l.position.set(f[0], f[1], f[2]); l.color.set(f[3]); } tempoLuz = 0; } else { l.intensity = noite * 140; if (l.pintada) l.color.set('#ffcf8a'); } l.pintada = !!focos; });
    if (emVeiculo && !emVeiculo.spec.montado && noite > 0.05) {
      const [x, z] = emVeiculo.ponto(0, emVeiculo.spec.meioComp + 0.2);
      const [tx, tz] = emVeiculo.ponto(0, emVeiculo.spec.meioComp + 18);
      farolCarro.position.set(x, emVeiculo.pos.y + 0.75, z);
      farolCarro.target.position.set(tx, emVeiculo.pos.y, tz);
      farolCarro.intensity = noite * 220;
    } else farolCarro.intensity = 0;
  };

  // roubar: abre a porta, puxa o motorista para fora (ou derruba quem está na moto)
  let roubo = null;
  const comecarRoubo = (v) => {
    roubo = { v, t: 0, puxou: false };
    if (v.ia) { v.ia.pausa = 5; v.vel = 0; v.vx = v.vz = 0; }
    arma.alternar(false);
    pedestres.assustar(v.pos.x, v.pos.z, 18);
  };
  const atualizarRoubo = (dt) => {
    const v = roubo.v, moto = !!v.spec.montado;
    roubo.t += dt;
    if (!moto) v.alvoPorta = 1;
    // o jogador vai até a porta
    const [px, pz] = v.ponto(moto ? 0.9 : 1.55, moto ? -0.2 : 0.25);
    jogador.pos.x += (px - jogador.pos.x) * Math.min(1, dt * 10);
    jogador.pos.z += (pz - jogador.pos.z) * Math.min(1, dt * 10);
    jogador.pos.y = chao(jogador.pos.x, jogador.pos.z).h;
    const [cx, cz] = v.ponto(0, 0.2);
    jogador.giro = Math.atan2(cx - jogador.pos.x, cz - jogador.pos.z);
    jogador.modelo.position.copy(jogador.pos); jogador.modelo.rotation.set(0, jogador.giro, 0);
    jogador.pose3d('Interact', dt);
    const b = jogador.boneco;
    if (!roubo.puxado && !moto) { const [gx, gz] = v.ponto(0.95, -0.1); jogador.modelo.updateMatrixWorld(true); jogador.maos(gx, v.pos.y + 0.95, gz, Math.min(1, roubo.t * 6)); } // mão na porta
    b.bracos.forEach((k) => { k.rotation.x = roubo.puxou ? -0.6 : -1.4; });
    if (!moto && roubo.t > 0.12 && !roubo.som) { roubo.som = true; som.porta?.(); }
    if (!roubo.puxado && roubo.t > (moto ? 0.2 : pressaAgora ? 0.3 : 0.45) && v.npc) { // agarra: a pessoa sai do banco pela porta, arrastada, antes de ir ao chão
      const npc = v.npc; v.npc = null; const w = new THREE.Vector3(); npc.grupo.getWorldPosition(w); v.modelo.remove(npc.grupo);
      npc.grupo.position.set(0, 0, 0); npc.grupo.rotation.set(0, 0, 0); npc.grupo.scale.setScalar(1); npc.grupo.visible = true;
      const fora = npc.is3d ? npc : criarPessoa(); fora.grupo.position.copy(w); cena.add(fora.grupo);
      roubo.puxado = { fora, w, t: 0 }; v.tSusp = 1.4; v.susp.vr += moto ? 0 : 1.6; som.batida(3);
    }
    if (roubo.puxado && !roubo.puxou) {
      const P = roubo.puxado; P.t += dt; const T = moto ? 0.28 : 0.5, k = Math.min(1, P.t / T), s = k * k * (3 - 2 * k), G = P.fora.grupo, lx = moto ? -1.1 : 1.2;
      const [qx, qz] = v.ponto(lx, moto ? -0.4 : -0.15), hh = chao(qx, qz).h;
      G.position.set(P.w.x + (qx - P.w.x) * s, P.w.y + (hh - P.w.y) * s + Math.sin(k * Math.PI) * 0.12 + 0.25 * s, P.w.z + (qz - P.w.z) * s);
      G.rotation.set(-0.45 * Math.sin(k * Math.PI), v.ang + (moto ? -1 : 1) * s * 1.3, (moto ? 1 : -1) * 0.5 * Math.sin(k * Math.PI), 'YXZ');
      if (P.fora.anim) { P.fora.anim.fixar(k < 0.35 ? 'Sit' : 'Idle'); P.fora.anim.atualizar(dt, 9); }
      const re = Math.sin(k * Math.PI) * 0.35; jogador.modelo.position.x += (moto ? 1 : 1) * Math.cos(v.ang) * re; jogador.modelo.position.z -= Math.sin(v.ang) * re; jogador.modelo.rotation.x = -0.22 * Math.sin(k * Math.PI); // ele joga o corpo para trás na puxada
      jogador.modelo.updateMatrixWorld(true); jogador.maos(G.position.x, G.position.y + 1.15 - 0.25 * (1 - s), G.position.z, Math.min(1, P.t * 9)); // mãos na camisa
      if (k >= 1) P.solta = true;
    }
    if (!roubo.puxou && roubo.puxado?.solta) {
      // puxa o motorista e joga para fora
      const fora = roubo.puxado.fora, w = fora.grupo.position.clone(); fora.grupo.position.set(0, 0, 0); fora.grupo.rotation.set(0, 0, 0);
      const ox = px - cx, oz = pz - cz, L = Math.hypot(ox, oz) || 1;
      const dir = moto ? -1 : 1; // da moto ele cai para o outro lado
      const q = pedestres.adicionarSolto(fora, w.x, chao(w.x, w.z).h + 0.25, w.z, ox / L * 2.6 * dir, oz / L * 2.6 * dir, 1.4); q.giro = v.ang + (moto ? -1.3 : 1.3); fora.grupo.rotation.y = q.giro;
      if (moto) soltarGarupa(v, ox / L * 3 * dir, oz / L * 3 * dir);
      roubo.puxou = true; roubo.fimEm = roubo.t + (moto ? 0.12 : 0.3);
      policia.crime(v.pol ? 4 : 1, v.pol ? 'policial' : 'roubo', q);
      // alguns donos não aceitam e vêm pegar o carro de volta
      if (!v.pol && Math.random() < 0.4) { policia.donoBravo(q, v); setTimeout(() => mensagem('O dono ficou bravo e vem pegar o carro de volta!'), 900); }
      som.batida(6);
    }
    if (roubo.fimEm ? roubo.t > roubo.fimEm : roubo.t > 2.5) {
      v.fecharEm = 0.35;
      const vv = v; roubo = null; entrar(vv, !moto);
    }
  };

  // ---------- voadora: correndo na direção de quem vem de moto/bicicleta (ou a pé), △ dá o chute no peito ----------
  let voadora = null;
  const soltarGarupa = (v, vx, vz) => { // quem vai na garupa cai junto
    const g = v.garupa; if (!g) return; v.garupa = null;
    const w = new THREE.Vector3(); g.grupo.getWorldPosition(w); v.modelo.remove(g.grupo);
    g.grupo.position.set(0, 0, 0); g.grupo.rotation.set(0, 0, 0); g.grupo.scale.setScalar(1); g.grupo.visible = true;
    pedestres.adicionarSolto(criarPessoa(), w.x, chao(w.x, w.z).h + 0.4, w.z, vx * 0.8 + 1, vz * 0.8 - 1, 2.5);
  };
  const tirarDaMoto = (v, vx, vz, fica = false) => { // fica = a moto continua em pé (você vai sentar nela)
    soltarGarupa(v, vx, vz);
    const npc = v.npc; v.npc = null;
    const w = new THREE.Vector3(); npc.grupo.getWorldPosition(w);
    v.modelo.remove(npc.grupo);
    npc.grupo.position.set(0, 0, 0); npc.grupo.rotation.set(0, 0, 0); npc.grupo.scale.setScalar(1); npc.grupo.visible = true;
    const fora = npc.is3d ? npc : criarPessoa();
    const q = pedestres.adicionarSolto(fora, w.x, chao(w.x, w.z).h + 0.4, w.z, vx, vz, 3);
    q.vida -= 20;
    if (v.ia) v.ia = null; // a moto fica sem dono, caída na rua
    v.vx *= 0.4; v.vz *= 0.4; v.vel = 0; v.solto = !fica; v.tombada = !fica;
    policia.crime(v.pol ? 4 : 1, v.pol ? 'policial' : 'roubo', q);
    return q;
  };
  const jogarDaMoto = (v, vx, vz, forca, gira) => {
    soltarGarupa(v, vx, vz); sair(true); if (emVeiculo) return; v.tombada = true; v.solto = true; v.w += (Math.random() - 0.5) * 5;
    if (!jogador.boneco3d?.rb || fim) return; const L = Math.hypot(vx, vz); jogador.pos.set(v.pos.x, v.pos.y, v.pos.z);
    saindo = { tipo: 'voa', v, t: 0, vx, vz, vy: 2.6 + Math.min(3.2, forca * 0.16), y: 0.55, x: 0.35, gira: gira * (0.8 + Math.random() * 0.4), rz: (Math.random() - 0.5) * 0.5, ang: L > 0.5 ? Math.atan2(vx, vz) : v.ang, toques: 0 };
  };
  // pessoa do trânsito sai do veículo: solta o boneco do banco e devolve
  const soltarNpc = (v) => { const npc = v.npc; v.npc = null; const w = new THREE.Vector3(); npc.grupo.getWorldPosition(w); v.modelo.remove(npc.grupo); npc.grupo.position.set(0, 0, 0); npc.grupo.rotation.set(0, 0, 0); npc.grupo.scale.setScalar(1); npc.grupo.visible = true; return [npc.is3d ? npc : criarPessoa(), w]; };
  const derrubarDaMoto = (v, f) => { const vx = v.vx * 0.9, vz = v.vz * 0.9; soltarGarupa(v, vx, vz); const [p, w] = soltarNpc(v), q = pedestres.adicionarSolto(p, w.x, chao(w.x, w.z).h + 0.5, w.z, vx, vz, 3 + Math.min(3, f * 0.12)); q.vida -= f * 4; if (q.vida <= 0) q.morto = true; pedestres.ganchos.aoFerir?.(q, vx, vz, Math.min(1.5, f / 12)); v.tombada = true; v.solto = true; if (v.acidente?.por === emVeiculo && emVeiculo) policia.crime(q.morto ? 3 : 1, 'atropelo', q); };
  const descerBravo = (v, A) => { const [p] = soltarNpc(v), [x, z] = v.ponto(v.spec.meioLarg + 0.7, 0), dentro = bate(x, z, 0.3) || !chao(x, z).ok, [x2, z2] = dentro ? v.ponto(-v.spec.meioLarg - 0.7, 0) : [x, z], q = pedestres.adicionarSolto(p, x2, chao(x2, z2).h + 0.05, z2, 0, 0, 0); q.vida -= Math.min(60, A.f * 2.5); q.t = Math.min(q.t ?? 1, 0.6); if (A.por && (A.por === emVeiculo || Math.hypot(jogador.pos.x - x, jogador.pos.z - z) < 14)) { policia.donoBravo(q, v); q.fala = true; } };
  const alvoVoadora = () => {
    const fx = Math.sin(jogador.giro), fz = Math.cos(jogador.giro), px = jogador.pos.x, pz = jogador.pos.z;
    let melhor = null, dm = 6;
    const ver = (x, z, a) => {
      const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
      if (d < 0.8 || d > dm || (dx * fx + dz * fz) / d < 0.75) return;
      dm = d; melhor = a;
    };
    for (const c of ciclistas.lista) if (!c.caiu && c.m.visible) ver(c.m.position.x, c.m.position.z, { c });
    for (const v of veiculos) if (v.npc && v.spec.montado) ver(v.pos.x, v.pos.z, { v });
    for (const q of pedestres.lista) if (!q.removido && q.estado !== 'caido' && q.p.grupo.visible) ver(q.pos.x, q.pos.z, { q });
    return melhor;
  };
  // correndo, a voadora vale em qualquer um; andando ou parado, só em moto que vem na sua direção
  const querVoar = () => { const a = alvoVoadora(); if (!a) return null; if (jogador.velAtual > 4.2) return a; const v = a.v; return v && Math.abs(v.vel) > 2.5 && Math.cos(v.ang - jogador.giro) < 0.2 ? a : null; };
  const atualizarVoadora = (dt) => {
    const vo = voadora; vo.t += dt;
    const a0 = vo.alvo, ax0 = a0.c ? a0.c.m.position.x : a0.v ? a0.v.pos.x : a0.q.pos.x, az0 = a0.c ? a0.c.m.position.z : a0.v ? a0.v.pos.z : a0.q.pos.z;
    if (vo.t < 0.3 && !vo.acertou) { // corrige um pouco a direção no ar (o alvo está andando)
      let d = Math.atan2(ax0 - jogador.pos.x, az0 - jogador.pos.z) - jogador.giro; d = curto(d);
      jogador.giro += Math.max(-0.6, Math.min(0.6, d)) * Math.min(1, dt * 8);
    }
    const fx = Math.sin(jogador.giro), fz = Math.cos(jogador.giro), T = 0.8;
    if (vo.t < 0.5) { // voando para a frente
      const nx = jogador.pos.x + fx * 7 * dt, nz = jogador.pos.z + fz * 7 * dt;
      if (jogador.podeIr(nx, nz, jogador.pos.y + 2)) { jogador.pos.x = nx; jogador.pos.z = nz; }
    }
    const h = chao(jogador.pos.x, jogador.pos.z).h;
    jogador.pos.y = h + (vo.t < 0.55 ? Math.sin(vo.t / 0.55 * Math.PI) * 0.7 : 0);
    if (!vo.acertou && vo.t > 0.15 && vo.t < 0.55) {
      const a = vo.alvo;
      const ax = a.c ? a.c.m.position.x : a.v ? a.v.pos.x : a.q.pos.x, az = a.c ? a.c.m.position.z : a.v ? a.v.pos.z : a.q.pos.z;
      if (Math.hypot(ax - jogador.pos.x, az - jogador.pos.z) < (a.q ? 1.5 : 2.0)) {
        vo.acertou = true;
        if (a.c) { ciclistas.derrubar(a.c, fx * 6, fz * 6); vo.monta = a.c.bike; if (vo.monta) policia.crime(0.6, 'roubo'); }
        else if (a.v && a.v.npc) { tirarDaMoto(a.v, fx * 6, fz * 6, true); vo.monta = a.v; }
        else if (a.q) pedestres.atingir(a.q, fx * 3, fz * 3, 25, true);
        som.batida(9); tremor = Math.min(1, tremor + 0.25);
        pedestres.assustar(jogador.pos.x, jogador.pos.z, 15);
      }
    }
    jogador.voar(Math.min(1, vo.t / T), dt);
    if (vo.monta && (vo.tm = (vo.tm || 0) + dt) > 0.1) { // chutou o dono: aproveita o embalo e já cai sentado na moto
      const v = vo.monta; voadora = null; if (v.explodiu || !veiculos.includes(v)) return; v.tombada = false; v.solto = false; v.vx = v.vz = v.vel = v.w = 0; v.ajustarAoChao(0); v.inclina = 0; const foto = jogador.fotoJa();
      entrada = { v, moto: true, fase: 'monta', t: 0, total: 0, preso: 0, pressa: true, voo: [jogador.pos.x, jogador.pos.z, jogador.pos.y - v.pos.y], g0: jogador.giro, foto, lado: ladoDe(v, jogador.pos.x, jogador.pos.z)[0] >= 0 ? 1 : -1 }; return;
    }
    if (vo.t > T) { voadora = null; jogador.pos.y = h; jogador.velAtual = 0; }
  };

  // entrar como no San Andreas: dá a volta no carro andando, abre a porta, senta e fecha.
  // Com Shift (ou ✕), corre até lá e faz tudo mais ligeiro. △/E de novo (ou andar para longe) cancela.
  let tAtrop = 0, entrada = null, pressaAgora = false, soltouAndar = false;
  const DURA = { abre: [0.42, 0.22], senta: [0.62, 0.4], fecha: [0.42, 0.2] };
  const ladoDe = (v, x, z) => { const dx = x - v.pos.x, dz = z - v.pos.z, s = Math.sin(v.ang), c = Math.cos(v.ang); return [dx * c - dz * s, dx * s + dz * c]; };
  const entrar = (v, jaNaPorta = false) => {
    if (v.npc && !jogador.boneco3d?.rb) { comecarRoubo(v); return; }
    v.tombada = false; // levanta a bicicleta caída
    arma.alternar(false);
    if (!jogador.boneco3d?.rb) { assumir(v); return; }
    const moto = !!v.spec.montado, [lx] = ladoDe(v, jogador.pos.x, jogador.pos.z);
    entrada = { v, moto, fase: jaNaPorta ? 'senta' : 'anda', t: 0, total: 0, preso: 0, pressa: pressaAgora || jogador.velAtual > 4.5 || jaNaPorta || !!v.spec.onibus, lado: moto ? (lx >= 0 ? 1 : -1) : 1 }; soltouAndar = false;
    if (v.spec.onibus) { const [px, pz] = v.ponto(...PORTA_BUS); if (!bate(px, pz, 0.26) && chao(px, pz).ok) { entrada.lado = -1; entrada.bus = true; v.alvoPorta = 0; } }
    if (!moto && !jaNaPorta && !entrada.bus) { const C = ASSENTO_CARRO[v.tipo] || ASSENTO_CARRO.carro, [px, pz] = v.ponto(v.spec.meioLarg + 0.62, C.banco[2]); if (bate(px, pz, 0.28)) entrada.lado = -1; } // porta do motorista na parede: entra pelo passageiro e pula para o volante
    if (jaNaPorta) { v.alvoPorta = 1; v.aberta = Math.max(v.aberta, 0.9); }
    v.fecharEm = 0; if (v.ia) { v.ia.pausa = 5; v.vel = 0; v.vx = v.vz = 0; }
  };
  // caminho até a porta sem atravessar o carro: passa pelas quinas, pelo lado mais curto
  const rumoPorta = (v, lx, lz, ax, az) => {
    const W = v.spec.meioLarg + 0.5, L = v.spec.meioComp + 0.5, sg = Math.sign(ax);
    if (lx * sg > v.spec.meioLarg + 0.12 || v.spec.montado && Math.abs(lz) > L) return [ax, az];
    if (Math.abs(lz) >= L - 0.25) return [sg * (W + 0.1), Math.sign(lz) * L]; // na frente ou atrás: vai para a quina
    const f = L - lz + (L - az), t = L + lz + (L + az); return [-sg * W, (f < t ? 1 : -1) * L]; // do outro lado: primeiro sai pela frente ou por trás
  };
  const _ePorta = new THREE.Vector3(), _mac = new THREE.Vector3();
  // ponto da maçaneta (acompanha a porta abrindo); k: 0 = maçaneta, 1 = puxador por dentro
  const macaneta = (v, dentro) => { if (!v.porta) { const [x, z] = v.ponto(v.spec.meioLarg, 0); return _mac.set(x, v.pos.y + (v.spec.caminhao ? 1.5 : 0.85), z); } if (!v.puxador) { const g = v.porta.children[0].geometry; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox; v.puxador = [b.max.x, b.max.y - 0.12, b.min.z + 0.14]; } const [a, b, c] = v.puxador; v.modelo.updateMatrixWorld(true); return v.porta.localToWorld(_mac.set(dentro ? a - 0.1 : a, b, dentro ? c * 0.6 : c)); };
  const cancelarEntrada = () => { const v = entrada.v; entrada = null; v.fecharEm = 0.15; jogador.modelo.position.copy(jogador.pos); jogador.modelo.rotation.set(0, jogador.giro, 0); jogador.velAtual = 0; };
  const virarPara = (ang, k) => { let d = ang - jogador.giro; d = curto(d); jogador.giro += d * k; };
  const atualizarEntrada = (dt) => {
    const e = entrada, v = e.v; e.t += dt; e.total += dt; if (pressaAgora) e.pressa = true; const P = e.pressa ? 1 : 0, C = ASSENTO_CARRO[v.tipo] || ASSENTO_CARRO.carro;
    if (v.explodiu || v.fogo > 0 && e.fase === 'anda' && v.fogo < 1) { cancelarEntrada(); return; }
    if (v.ia) v.ia.pausa = 3; else if (!e.moto || e.fase !== 'anda') { v.vx *= 0.8; v.vz *= 0.8; }
    const ax = e.moto ? e.lado * 0.78 : e.lado * (v.spec.meioLarg + 0.62), az = e.moto ? -0.3 : e.bus ? PORTA_BUS[1] : C.banco[2] + (v.npc ? 0.25 : 0.02), incl = 0.17 * e.lado;
    if (e.fase === 'anda') {
      const [lx, lz] = ladoDe(v, jogador.pos.x, jogador.pos.z), [bx, bz] = rumoPorta(v, lx, lz, ax, az), [px, pz] = v.ponto(bx, bz), dx = px - jogador.pos.x, dz = pz - jogador.pos.z, d = Math.hypot(dx, dz), fim0 = bx === ax && bz === az;
      const vel = P ? 5.0 : 1.75, a = Math.min(d, vel * dt); jogador.vEnt = (jogador.vEnt || 0) + (vel - (jogador.vEnt || 0)) * Math.min(1, dt * 7);
      if (d > 0.02) { const nx = jogador.pos.x + dx / d * a, nz = jogador.pos.z + dz / d * a; if (!bate(nx, nz, 0.26) || e.preso > 0.5) { jogador.pos.x = nx; jogador.pos.z = nz; } else { e.preso += dt; } }
      jogador.pos.y = chao(jogador.pos.x, jogador.pos.z).h;
      const chegou = fim0 && d < 0.09, olhar = e.moto ? v.ang - e.lado * 0.5 : v.ang - e.lado * Math.PI / 2; virarPara(fim0 && d < (P ? 0.7 : 0.35) ? olhar : Math.atan2(dx, dz), Math.min(1, dt * (P ? 14 : 9)));
      jogador.modelo.position.copy(jogador.pos); jogador.modelo.rotation.set(0, jogador.giro, 0); jogador.pose3d(chegou ? 'Idle' : P ? 'Run' : 'Walk', dt);
      if (soltouAndar && !e.moto && e.total > 0.3) { cancelarEntrada(); return; }
      if (Math.hypot(v.pos.x - jogador.pos.x, v.pos.z - jogador.pos.z) > 9 || (v.ia == null && Math.hypot(v.vx, v.vz) > 5)) { cancelarEntrada(); return; } // o carro foi embora
      if (chegou || e.total > 7) { e.t = 0; if (e.bus) { e.fase = 'sobe'; v.alvoPorta = 1; som.arFreio?.(); return; } if (v.npc) { entrada = null; comecarRoubo(v); return; } e.fase = e.moto ? 'monta' : 'abre'; if (!e.moto) som.porta?.(); }
      return;
    }
    if (e.moto) { // passa a perna por cima e senta; a moto inclina com o peso
      const B = v.tipo === 'moto' ? (P ? 0.42 : 0.6) : (P ? 0.34 : 0.48), [mx, mz] = e.voo || v.ponto(ax, az), k = Math.min(1, e.t / B), s = k * k * (3 - 2 * k), bal = Math.sin(Math.max(0, k - 0.6) / 0.4 * Math.PI) * -0.07 * e.lado;
      v.vx = v.vz = v.vel = 0; v.inclina = incl * Math.min(1, k * 6) * (1 - s) + bal; v.modelo.rotation.z = v.inclina;
      if (!e.foto) e.foto = jogador.fotoEmPe();
      jogador.montar(v, dt); jogador.misturar(e.foto, Math.min(1, s * 1.15)); jogador.perna(e.lado, Math.sin(Math.min(1, k * 1.05) * Math.PI));
      jogador.modelo.position.x += (mx - v.pos.x) * (1 - s); jogador.modelo.position.z += (mz - v.pos.z) * (1 - s); jogador.modelo.position.y += (e.voo ? e.voo[2] * (1 - s) + Math.sin(k * Math.PI) * 0.22 : 0) + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.1 - (k > 0.8 ? Math.sin((k - 0.8) / 0.2 * Math.PI) * 0.05 : 0);
      jogador.modelo.rotateZ(e.lado * 0.2 * Math.sin(Math.min(1, k * 1.1) * Math.PI)); let gy = -e.lado * 0.5; if (e.voo) { gy = e.g0 - v.ang; gy = curto(gy); } jogador.modelo.rotateY(gy * (1 - s));
      if (k >= 1) { entrada = null; jogador.giro = v.ang; assumir(v); }
      return;
    }
    if (e.fase === 'sobe') { // ônibus: espera a porta, sobe os degraus e atravessa até o lado do volante
      const T = P ? 1.25 : 1.7, u = Math.max(0, e.t - 0.4), k = Math.min(1, u / T); v.alvoPorta = 1; v.fecharEm = 0;
      if (v.npc && k > 0.3) { const npc = v.npc, [qx, qz] = v.ponto(-1.9, 4.2), s = Math.sin(v.ang), c = Math.cos(v.ang); v.npc = null; v.modelo.remove(npc.grupo); npc.grupo.position.set(0, 0, 0); npc.grupo.rotation.set(0, 0, 0); npc.grupo.scale.setScalar(1); npc.grupo.visible = true; const q = pedestres.adicionarSolto(npc.is3d ? npc : criarPessoa(), qx, chao(qx, qz).h + 0.5, qz, -c * 2.4, s * 2.4, 1.6); policia.crime(1, 'roubo', q); som.batida(5); } // o motorista sai pela porta aos empurrões
      const [lx, ly, lz] = noCaminho(k, chao(...v.ponto(...PORTA_BUS)).h - v.pos.y), [wx, wz] = v.ponto(lx, lz); jogador.pos.set(wx, v.pos.y + ly, wz); virarPara(v.ang + Math.PI / 2, Math.min(1, dt * 10));
      jogador.modelo.position.copy(jogador.pos); jogador.modelo.rotation.set(0, jogador.giro, 0); jogador.pose3d(u > 0 ? 'Walk' : 'Idle', dt);
      if (k >= 1) { e.fase = 'senta'; e.t = 0; v.fecharEm = 0.25; } return;
    }
    const D = DURA[e.fase][P], k = Math.min(1, e.t / D), s = k * k * (3 - 2 * k);
    if (e.fase === 'abre') { // mão na maçaneta; puxa e dá um passinho para trás enquanto a porta abre
      if (k > 0.3 && e.lado > 0) v.alvoPorta = 1;
      const rec = e.lado > 0 ? Math.sin(Math.max(0, k - 0.25) / 0.75 * Math.PI) * 0.16 : 0, [px, pz] = v.ponto(ax + rec, az - rec * 0.7); jogador.pos.set(px, chao(px, pz).h, pz); virarPara(v.ang - e.lado * Math.PI / 2, Math.min(1, dt * 12));
      jogador.modelo.position.copy(jogador.pos); jogador.modelo.rotation.set(0, jogador.giro, 0); jogador.pose3d('Idle', dt); jogador.modelo.updateMatrixWorld(true);
      if (e.lado > 0) { const m = macaneta(v, false); jogador.maos(m.x, m.y, m.z, Math.min(1, k * 5, (1 - k) * 5 + 0.1), 1); }
      if (k >= 1) { e.fase = 'senta'; e.t = 0; } return;
    }
    if (e.fase === 'senta') { // abaixa a cabeça, entra de lado e escorrega para o banco
      if (!e.foto) { e.foto = jogador.fotoEmPe(); e.de = jogador.pos.clone(); e.gi = jogador.giro; }
      jogador.sentarCarro(v, e.t > dt * 1.5 ? dt : 1); jogador.misturar(e.foto, s);
      let dg = e.gi - v.ang; dg = curto(dg);
      _ePorta.set((e.de.x - v.pos.x) * (1 - s), (e.de.y - v.pos.y) * (1 - s) - Math.sin(k * Math.PI) * 0.14, (e.de.z - v.pos.z) * (1 - s));
      jogador.modelo.position.add(_ePorta); jogador.modelo.rotateY(dg * (1 - s)); jogador.pos.copy(v.pos);
      if (!e.pesou && k > 0.7) { e.pesou = true; v.susp.vr -= 1.3 * e.lado; v.susp.vp += 0.5; v.tSusp = 1.4; } // o carro afunda com o peso
      if (k >= 1) { e.fase = 'fecha'; e.t = 0; if (P || e.lado < 0) { entrada = null; v.fecharEm = 0.12; v.somPorta = true; assumir(v); } } return;
    }
    // já sentado: a mão esquerda puxa a porta
    jogador.sentarCarro(v, dt); jogador.modelo.updateMatrixWorld(true); const m = macaneta(v, true); jogador.maos(m.x, m.y, m.z, Math.min(1, k * 4, (1 - k) * 4), -1);
    if (k > 0.3) v.alvoPorta = 0; if (k > 0.72 && !e.bateu) { e.bateu = true; som.porta?.(); v.susp.vr -= 0.35; v.tSusp = 1; }
    if (k >= 1) { entrada = null; assumir(v); }
  };
  const assumir = (v) => {
    emVeiculo = v; v.motorista = jogador;
    if (v.ia) { v.iaOrig = v.ia; v.ia = null; v.vel = 0; v.vx = v.vz = 0; } // pegou um carro do trânsito: agora é seu
    v.solto = false; if (v.spec.onibus) setTimeout(() => { if (emVeiculo === v) mensagem(ctl.botoes ? 'Parado, toque em CORREDOR para andar dentro do ônibus' : 'Parado, aperte C para andar dentro do ônibus'); }, 2600);
    jogador.modelo.visible = !!v.spec.montado || !!jogador.boneco3d?.rb; // ao volante ele aparece pelo vidro
    ctl.yaw = v.ang + Math.PI;
    mensagem(v.spec.nome + (ctl.botoes ? ' · △ para sair' : ' · E para sair'));
  };
  // descer: o corpo sai do banco, o carro sobe na mola. Em movimento ele se joga e sai rolando no chão
  let saindo = null;
  const atualizarSaindo = (dt) => {
    const S = saindo, v = S.v, M = jogador.modelo; S.t += dt;
    if (S.tipo === 'voa') { // jogado da moto: voa por cima do guidão, cai, rola, fica um instante no chão e levanta
      const nx = jogador.pos.x + S.vx * dt, nz = jogador.pos.z + S.vz * dt, solo = chao(jogador.pos.x, jogador.pos.z).h; S.vy -= 14 * dt; S.y += S.vy * dt; S.x += S.gira * dt;
      if (chao(nx, nz).ok && !bate(nx, nz, 0.3)) { jogador.pos.x = nx; jogador.pos.z = nz; } else { if (S.quica !== 1) { S.quica = 1; som.batida(7); ferir(Math.min(14, Math.hypot(S.vx, S.vz) * 1.1)); } S.vx *= -0.2; S.vz *= -0.2; }
      if (S.y <= 0) { if (S.vy < -2 && S.toques < 2) { S.toques++; S.vy *= -0.3; S.vx *= 0.62; S.vz *= 0.62; S.gira *= 0.6; som.batida(5); particulas.poeira(jogador.pos.x, solo, jogador.pos.z, 1); } else { S.vy = 0; const f = Math.exp(-dt * 3.4); S.vx *= f; S.vz *= f; } S.y = 0; S.chao = true; }
      if (S.y < 0.7) for (const o of veiculos) { // não fica caído dentro da lataria: o carro empurra
        if (o.spec.montado || Math.abs(o.pos.x - jogador.pos.x) > 5 || Math.abs(o.pos.z - jogador.pos.z) > 5) continue;
        for (const [a, b, r] of o.circulos()) { const ex = jogador.pos.x - a, ez = jogador.pos.z - b, L = Math.hypot(ex, ez) || 0.01, f = r + 0.45 - L; if (f <= 0) continue; const p = Math.min(f, 7 * dt), px = jogador.pos.x + ex / L * p, pz = jogador.pos.z + ez / L * p; if (chao(px, pz).ok && !bate(px, pz, 0.25)) { jogador.pos.x = px; jogador.pos.z = pz; } }
      }
      const vh = Math.hypot(S.vx, S.vz); if (S.chao && vh > 1.5 && Math.random() < 0.5) particulas.poeira(jogador.pos.x, solo, jogador.pos.z, 0.6);
      if (S.chao && vh < 1.4 && S.fimT == null) { S.fimT = 0; S.x0 = S.x; S.x1 = Math.round((S.x - Math.PI / 2) / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 2; } // assenta de bruços
      let deita = 1, sobe = 0; if (S.fimT != null) { S.fimT += dt; const q = Math.min(1, S.fimT / 0.3); S.x = S.x0 + (S.x1 - S.x0) * q; const u = Math.max(0, Math.min(1, (S.fimT - 0.75) / 0.6)); sobe = u * u * (3 - 2 * u); deita = 1 - sobe; }
      jogador.pos.y = chao(jogador.pos.x, jogador.pos.z).h; jogador.giro = S.ang; jogador.pose3d(sobe > 0.05 && sobe < 0.75 ? 'Sit' : 'Idle', dt);
      const rx = sobe > 0 ? S.x1 - Math.PI / 2 * sobe : S.x, c = 0.9 * deita + 0.0; M.rotation.set(rx, S.ang, S.rz * deita, 'YXZ'); M.position.set(0, c, 0).applyEuler(M.rotation).multiplyScalar(-1);
      M.position.x += jogador.pos.x; M.position.z += jogador.pos.z; M.position.y += jogador.pos.y + S.y + deita * (0.22 + (S.chao ? 0.18 * Math.abs(Math.cos(S.x)) : 0.55 * Math.abs(Math.cos(S.x))));
      M.updateMatrixWorld(true); jogador.mole(S.t, S.fimT == null ? Math.min(1, S.t * 5) * (S.chao ? 0.7 : 1) : 0.55 * Math.max(0, 1 - Math.max(0, S.fimT - 0.6) * 3));
      if (S.fimT > 1.4 || fim) { saindo = null; M.rotation.set(0, jogador.giro, 0); jogador.velAtual = 0; }
      return;
    }
    if (S.tipo === 'bus') { // desce do ônibus pela porta, de frente para a calçada
      const k = Math.min(1, Math.max(0, S.t - 0.25) / 1.15), [lx, ly, lz] = noCaminho(1 - k, S.dest[1] - v.pos.y), [wx, wz] = v.ponto(lx, lz); jogador.giro = v.ang - Math.PI / 2; jogador.pos.set(wx, v.pos.y + ly, wz);
      M.position.copy(jogador.pos); M.rotation.set(0, jogador.giro, 0); jogador.pose3d(S.t > 0.25 ? 'Walk' : 'Idle', dt);
      if (k >= 1) { saindo = null; jogador.pos.set(...S.dest); jogador.velAtual = 0; }
      return;
    }
    if (S.tipo === 'rola') {
      const T = 0.95, k = Math.min(1, S.t / T), f = Math.exp(-dt * 2.6); S.vx *= f; S.vz *= f;
      const nx = jogador.pos.x + S.vx * dt, nz = jogador.pos.z + S.vz * dt; if (jogador.podeIr(nx, nz, jogador.pos.y + 0.5)) { jogador.pos.x = nx; jogador.pos.z = nz; } else { S.vx *= -0.25; S.vz *= -0.25; }
      jogador.pos.y = chao(jogador.pos.x, jogador.pos.z).h; jogador.giro = S.ang;
      jogador.pose3d(k < 0.72 ? 'Sit' : 'Idle', dt);
      const g = k < 0.8 ? k / 0.8 * Math.PI * 2 * S.voltas : 0, c = 0.55, alt = Math.sin(Math.min(1, k * 4) * Math.PI) * 0.25;
      M.rotation.set(g, S.ang, 0, 'YXZ'); M.position.set(0, c, 0).applyEuler(M.rotation).multiplyScalar(-1); M.position.x += jogador.pos.x; M.position.z += jogador.pos.z; M.position.y += jogador.pos.y + c * (k < 0.8 ? 0.85 : 1) + alt;
      if (Math.random() < 0.4 && k < 0.7) particulas.poeira(jogador.pos.x, jogador.pos.y, jogador.pos.z, 0.6);
      if (k >= 1) { saindo = null; M.rotation.set(0, jogador.giro, 0); jogador.velAtual = 0; }
      return;
    }
    const T = S.tipo === 'moto' ? 0.42 : 0.5, k = Math.min(1, S.t / T), s = k * k * (3 - 2 * k), [dx, dy, dz] = S.dest, bx = v.pos.x, bz = v.pos.z;
    if (!S.foto) S.foto = jogador.fotoEmPe();
    if (S.tipo === 'moto') { jogador.montar(v, S.t > dt * 1.5 ? dt : 1); jogador.misturar(S.foto, 1 - s); jogador.perna(S.lado, Math.sin(k * Math.PI)); M.position.y += Math.sin(k * Math.PI) * 0.1 + (dy - v.pos.y) * s; M.rotateZ(S.lado * 0.2 * Math.sin(k * Math.PI)); v.inclina = S.lado * 0.13 * Math.sin(k * Math.PI); v.modelo.rotation.z = v.inclina; M.position.x += (dx - bx) * s; M.position.z += (dz - bz) * s; }
    else { jogador.sentarCarro(v, S.t > dt * 1.5 ? dt : 1); jogador.misturar(S.foto, 1 - s); M.rotateY(S.lado * 0.9 * s); const C = ASSENTO_CARRO[v.tipo] || ASSENTO_CARRO.carro, sm = Math.sin(k * Math.PI); void C; M.position.x += (dx - bx) * s; M.position.z += (dz - bz) * s; M.position.y += -sm * 0.12 + (dy - v.pos.y) * s; }
    jogador.pos.set(dx, dy, dz);
    if (k >= 1 && S.tipo === 'carro' && S.lado > 0 && v.porta && !pressaAgora && !S.solta) { // fora do carro: vira e empurra a porta
      S.f = (S.f || 0) + dt; const q = Math.min(1, S.f / 0.42); jogador.giro = S.giro; M.position.copy(jogador.pos); M.rotation.set(0, jogador.giro, 0); jogador.pose3d('Idle', dt); M.updateMatrixWorld(true); const m = macaneta(v, false); jogador.maos(m.x, m.y, m.z, Math.min(1, q * 4, (1 - q) * 4), 1); if (q > 0.25) v.alvoPorta = 0; if (q > 0.7 && !S.bateu) { S.bateu = true; som.porta?.(); v.fecharEm = 0; } if (q < 1) return;
    }
    if (k >= 1) { saindo = null; jogador.giro = S.giro; M.position.copy(jogador.pos); M.rotation.set(0, jogador.giro, 0); jogador.velAtual = 0; jogador.pose3d('Idle', dt); }
  };
  const sair = (forcar = false) => {
    if (!emVeiculo) return;
    const v = emVeiculo, rapido = Math.hypot(v.vx, v.vz), vx0 = v.vx, vz0 = v.vz; let ladoS = 1;
    const lados = v.spec.montado ? [[1.0, 0], [-1.0, 0], [0, -2]] : v.spec.onibus ? [PORTA_BUS, [2, 4.7], [-2, 4.7], [2, 0], [-2, 0], [0, 7.2], [0, -7.2]] : [[1.55, -0.55], [-1.55, -0.55], [1.7, 0.3], [-1.7, 0.3], [0, -3.3], [0, 3.3]];
    let ok = false, pelaPorta = false;
    for (const [lx, lz] of lados) {
      const [x, z] = v.ponto(lx, lz);
      const c = chao(x, z);
      emVeiculo = null; // para o teste de espaço não ignorar o próprio veículo
      const livre = c.ok && Math.abs(c.h - v.pos.y) < 1.2 && !jogador.extraBate(x, z);
      emVeiculo = v;
      if (livre) { jogador.pos.set(x, c.h, z); pelaPorta = lx === PORTA_BUS[0]; ladoS = lx < 0 ? -1 : 1; ok = true; break; }
    }
    if (!ok && forcar) { const [x, z] = v.ponto(1.7, 0.3); jogador.pos.set(x, chao(x, z).h, z); ok = true; }
    if (!ok) { mensagem('Sem espaço para descer aqui'); return; }
    v.motorista = null;
    v.solto = Math.hypot(v.vx, v.vz) > 0.2; // se ainda estava andando, continua escorregando
    if (!v.spec.montado) { v.alvoPorta = 1; v.fecharEm = 0.7; }
    emVeiculo = null;
    jogador.modelo.visible = true;
    jogador.modelo.rotation.set(0, jogador.giro, 0);
    som.motor(false, 0, false);
    v.tSusp = 1.4; v.susp.vr -= 1.3 * ladoS; v.susp.vp -= 0.4;
    if (forcar || !jogador.boneco3d?.rb) return;
    if (rapido > 7) { saindo = { tipo: 'rola', v, t: 0, vx: vx0 * 0.75, vz: vz0 * 0.75, ang: Math.atan2(vx0, vz0), voltas: rapido > 14 ? 3 : 2 }; som.batida(5); ferir(Math.min(45, (rapido - 7) * 1.8)); }
    else if (pelaPorta) { v.fecharEm = 1.7; som.arFreio?.(); saindo = { tipo: 'bus', v, t: 0, dest: [jogador.pos.x, jogador.pos.y, jogador.pos.z] }; }
    else saindo = { tipo: v.spec.montado ? 'moto' : 'carro', v, t: 0, dest: [jogador.pos.x, jogador.pos.y, jogador.pos.z], lado: ladoS, giro: v.ang + (v.spec.montado ? 0 : ladoS * 0.9) };
  };

  // ---------- andar no corredor do ônibus parado (C no PC, botão CORREDOR no celular) ----------
  let noBus = null, ondeBus = '';
  const levantar = () => { const v = emVeiculo; if (!v?.spec.onibus || Math.hypot(v.vx, v.vz) > 0.8) return; v.vx = v.vz = v.vel = v.w = 0; emVeiculo = null; noBus = { v, x: 0, z: 4.5 }; ondeBus = ''; ctl.yaw = v.ang; ctl.pitch = 0.1; som.motor(false, 0, false); document.body.classList.remove('dirigindo'); };
  const sairDoCorredor = (oque) => { const { v } = noBus; noBus = null; primeira.sair(); if (oque === 'volante') assumir(v); else { emVeiculo = v; sair(); if (saindo?.tipo === 'bus') saindo.t = 0.6; if (emVeiculo) noBus = { v, x: -0.6, z: 5 }, emVeiculo = null; } };
  const atualizarNoBus = (dt, ent) => {
    const B = noBus, v = B.v; if (v.explodiu || fim) { noBus = null; v.motorista = null; primeira.sair(); if (!fim) { const [x, z] = v.ponto(...PORTA_BUS); jogador.pos.set(x, chao(x, z).h, z); } return; }
    const fx = -Math.sin(ctl.yaw), fz = -Math.cos(ctl.yaw), L = Math.hypot(ent.frente, ent.lado), vel = (ent.correr ? 2.7 : 1.7) * Math.min(1, L) / (L || 1) * dt; v.vx = v.vz = v.vel = 0;
    andarNoCorredor(B, (fx * ent.frente - fz * ent.lado) * vel, (fz * ent.frente + fx * ent.lado) * vel); B.passo = (B.passo || 0) + (L > 0.1 ? dt * (ent.correr ? 11 : 7.5) : 0);
    const [x, z] = v.ponto(B.x, B.z); jogador.pos.set(x, v.pos.y, z); jogador.giro = Math.atan2(fx, fz); jogador.velAtual = 0; jogador.modelo.position.copy(jogador.pos);
    const o = lugarNoBus(B); if (o !== ondeBus) { ondeBus = o; if (o) mensagem((ctl.botoes ? '△' : 'E') + (o === 'porta' ? ' para descer' : ' para sentar no volante')); }
  };
  // ---------- moto cortando giro: o escapamento dá tiro ----------
  // TIRO (F / clique / botão TIRO) na moto = estouro na hora; cortando giro ele pipoca sozinho e, ao soltar, dá o estouro final
  let tCorte = 0, tEsc = 0, tPipoco = 0.6, tSusto = 0;
  const tiroEscape = (v, k) => {
    const alto = v.estilo === 'trilha' || v.estilo === 'esportiva', [x, z] = v.ponto(-0.17, alto ? -0.95 : -1.05), y = v.modelo.position.y + (alto ? 0.8 : 0.43), s = Math.sin(v.ang), c = Math.cos(v.ang);
    som.tiroEscape(k); particulas.chama(x, y, z, -s, -c, k); flash.position.set(x - s * 0.4, y + 0.1, z - c * 0.4); flash.intensity = Math.max(flash.intensity, 70 * k); tremor = Math.min(1, tremor + 0.05 * k);
    if (k > 0.7 && tSusto <= 0) { tSusto = 2.5; pedestres.assustar(x, z, 8); }
  };
  const escapar = (v, dt) => {
    tEsc -= dt; tSusto -= dt; const quer = !jogador.miraV && (ctl.mouseTiro || ctl.teclas.has('KeyF') || ctl.botoes?.tiro);
    if (quer && tEsc <= 0) { tiroEscape(v, v.corte ? 1.1 : 0.9); tEsc = 0.24 + Math.random() * 0.16; tPipoco = 0.5; }
    if (v.corte) { tCorte += dt; tPipoco -= dt; if (tCorte > 0.5 && tPipoco <= 0) { tiroEscape(v, 0.45 + Math.random() * 0.2); tPipoco = 0.35 + Math.random() * 0.7; } }
    else { if (tCorte > 0.9 && tEsc <= 0) { tiroEscape(v, 1.1); tEsc = 0.3; } tCorte = 0; }
  };

  // ---------- Vida, polícia, morrer e ser preso ----------
  let vida = 100, tempoDano = 99, fim = null;
  const DELEGACIA = N(104.6, 300);
  const mostrarFim = (titulo, sub, preso) => { $('fim').className = 've' + (preso ? ' preso' : ''); $('fim').querySelector('b').textContent = titulo; $('fim').querySelector('small').textContent = sub; };
  const ferir = (d) => {
    if (fim) return;
    d *= aguenta(); vida -= d; tempoDano = 0; // quem treina aguenta mais
    tremor = Math.min(1, tremor + 0.12 + d / 60);
    $('dano').style.opacity = Math.min(1, 0.35 + d / 15);
    if (vida <= 0) {
      vida = 0;
      if (emVeiculo) sair(true);
      fim = { t: 4, tipo: 'morreu' };
      arma.alternar(false);
      mostrarFim('VOCÊ MORREU', 'Acordando no Hospital Regional...', false);
    }
  };
  const prender = () => {
    if (fim) return;
    if (emVeiculo) sair(true);
    fim = { t: 3.5, tipo: 'preso' };
    arma.alternar(false);
    mostrarFim('PRESO!', 'Indo para a Delegacia...', true);
  };
  const renascer = () => {
    const [x, z] = fim.tipo === 'preso' ? DELEGACIA : HOSPITAL.porta;
    jogador.pos.set(x, chao(x, z).h, z); jogador.modelo.rotation.set(0, jogador.giro, 0);
    jogador.modelo.position.copy(jogador.pos);
    vida = 100; policia.zerar(); const multa = missoes.multa(fim.tipo);
    $('fim').className = '';
    mensagem((fim.tipo === 'preso' ? 'Você foi solto. Comporte-se!' : 'Você saiu do hospital.') + (multa ? ` Pagou R$ ${multa}.` : ''));
    fim = null;
  };
  const policia = criarPolicia(cena, {
    veiculos, pedestres, particulas, som, jogador,
    jogadorPos: () => jogador.pos, emVeiculo: () => emVeiculo,
    mensagem: (t) => mensagem(t), ferir, prender, danificar: (v, d) => danificar(v, d, null),
    expulsar: (v) => { if (emVeiculo === v) { sair(true); tremor = Math.min(1, tremor + 0.3); } },
    tremer: (k) => { tremor = Math.min(1, tremor + k); }, dia: () => gfx.hora.dia,
    roubando: () => roubo && roubo.v,
  });
  const samu = criarSamu(cena, { veiculos, pedestres, policia, som, jogador, emVeiculo: () => emVeiculo, roubando: () => roubo && roubo.v, mensagem: (t) => mensagem(t) });
  pedestres.ganchos.aoAtingir = (q) => { gangues.apanhou(q); if (gangues.npcAtira) return; if (q.dono) q.apanhou = (q.apanhou || 0) + 1; if (!fim) { const j1 = !q.jaBatido; q.jaBatido = true; policia.crime((q.policial ? (q.morto ? 9 : 4) : q.morto ? 3 : j1 ? 0.6 : 0.2) * (q.gangue ? gangues.policiaMenos() : 1), q.policial ? 'policial' : q.morto ? 'morte' : 'agressao', q); } };
  // mochila térmica de entregador: aparece nas costas durante a entrega
  const mochila = new THREE.Group(); { const m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }); const a = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.34), m('#c1272d')); const b = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.05, 0.35), m('#f1ede2')); a.castShadow = true; mochila.add(a, b); mochila.visible = false; cena.add(mochila); }
  const _mo = new THREE.Vector3(), _mq = new THREE.Quaternion();
  const seguirMochila = () => { if (!mochila.lig) return; const c = jogador.boneco3d?.ossos?.col2; if (!c || !jogador.modelo.visible || (emVeiculo && !emVeiculo.spec.montado)) { mochila.visible = false; return; } mochila.visible = true; c.getWorldPosition(_mo); const g = emVeiculo ? emVeiculo.ang : jogador.giro; mochila.position.set(_mo.x - Math.sin(g) * 0.27, _mo.y + 0.06, _mo.z - Math.cos(g) * 0.27); mochila.rotation.set(emVeiculo ? 0.25 : 0, g, 0, 'YXZ'); };
  // cabelo e barba: só monta quando precisa (primeiro corte ou visual guardado)
  let visual = null; const pegarVisual = () => (visual || (jogador.boneco3d?.rb ? (visual = criarVisual(jogador.boneco3d, celLeve)) : null));
  try { const s = JSON.parse(localStorage.getItem('limoeiro-visual') || 'null'); if (s && (s.cabelo !== 'natural' || s.barba !== 'nenhuma' || s.cor !== 'natural')) pegarVisual()?.aplicar({ cabelo: s.cabelo, barba: s.barba, cor: s.cor }); } catch (e) { /* sem memória: visual de fábrica */ }
  let musculo = null; const inchar = () => { if (!jogador.boneco3d?.rb) return; if (!musculo) musculo = criarMusculo(jogador.boneco3d); musculo(corpo.forca / 100); }; if (corpo.forca > 0) inchar();
  const missoes = criarMissoes(cena, {
    musculo: inchar, hora: () => hora, porHora: (h) => { hora = h; }, procurado: () => policia.nivel > 0,
    apagar: () => { missoes.sairDireto(); const [a, b] = [376 - 6, 885.6]; hora = 6.2; corpo.bebado = 0.15; missoes.ganhar(-Math.min(missoes.dinheiro, 30)); jogador.pos.set(a, chao(a, b).h, b); jogador.giro = Math.PI; jogador.modelo.position.copy(jogador.pos); ctl.yaw = 0; focoIni = false; vida = Math.max(40, vida); mensagem('Você apagou e acordou na calçada, com R$ 30 a menos'); },
    visual: pegarVisual, guardar: (v) => { try { localStorage.setItem('limoeiro-visual', JSON.stringify(v)); } catch (e) { /* ok */ } }, olhar: (y, p) => { ctl.yaw = y; ctl.pitch = p; },
    jogador, veiculos, pedestres, som, toque: ehCelular(), leve: celLeve, veiculo: () => emVeiculo, mensagem: (t) => mensagem(t), marcar: marcarDestino, fim: () => fim, ocupado: () => !!(roubo || entrada || voadora || saindo),
    curar: (q = 100) => { vida = Math.min(100, vida + q); }, mochila: (l) => { mochila.lig = l; if (!l) mochila.visible = false; }, brigar: (q, v) => policia.donoBravo(q, v),
    por: (x, z, giro, yaw) => { jogador.pos.set(x, chao(x, z).h, z); jogador.giro = giro; jogador.velAtual = 0; jogador.modelo.position.copy(jogador.pos); jogador.modelo.rotation.set(0, giro, 0); ctl.yaw = yaw; ctl.pitch = 0.16; focoIni = false; distCam = 2.6; arma.alternar(false); lodT = 0; },
  });
  const gangues = criarGangues(cena, {
    jogador, pedestres, som, particulas, leve: celLeve, veiculo: () => emVeiculo, fim: () => fim, dentro: () => missoes.dentro, missao: () => missoes.ativa, ocupado: () => !!(roubo || entrada || voadora || saindo),
    armado: () => arma.estado.armado && arma.arma.id !== 'soco', ferir, danificar: (v, d) => danificar(v, d, null), tremer: (k) => { tremor = Math.min(1, tremor + k); }, enxerga: policia.enxerga,
    mensagem: (t) => mensagem(t), marcar: marcarDestino, ganhar: (v) => missoes.ganhar(v), festa: (...a) => missoes.festa(...a), painel: (...a) => missoes.painel(...a), fecharPainel: () => missoes.fecharPainel(),
  });
  const taxi = criarTaxi({
    jogador, veiculos, som, toque: ehCelular(), mensagem: (t) => mensagem(t), missao: () => missoes.ativa, procurado: () => policia.nivel > 0, destino: () => (destinoMissao ? null : destino), lugares: () => missoes.lugares(), mapa: (a) => abrirMapa(a), pagar: (v) => missoes.pagar(v),
    painel: (...a) => missoes.painel(...a), fecharPainel: () => missoes.fecharPainel(), passar: (f) => missoes.passar(f), colocar: (v, p) => atualizarTransito.colocar(v, p),
    aPe: () => !emVeiculo && !noBus && !roubo && !entrada && !saindo && !voadora && !fim && !missoes.dentro && !jogador.nadando,
    embarcar: (v) => { arma.alternar(false); emVeiculo = v; jogador.modelo.visible = false; som.porta?.(); v.susp.vr -= 1.1; ctl.yaw = v.ang + Math.PI; ctl.pitch = 0.2; document.body.classList.add('de-carona'); },
    desembarcar: (v, [x, z], alvo) => { emVeiculo = null; document.body.classList.remove('de-carona'); jogador.modelo.visible = true; jogador.pos.set(x, chao(x, z).h, z); jogador.velAtual = 0; jogador.vy = 0; jogador.modelo.position.copy(jogador.pos); som.motor(false, 0, false); som.porta?.(); focoIni = false; distCam = 2.6; ctl.yaw = jogador.giro + Math.PI; if (alvo && destino && Math.hypot(destino[0] - alvo[0], destino[1] - alvo[1]) < 12) marcarDestino(null); lodT = 0; },
  });
  minimapa.definirZonas(gangues.zonas()); let tZonas = 1;
  const sangue = criarSangue(cena);
  pedestres.ganchos.aoFerir = (q, vx, vz, f) => { const L = Math.hypot(vx, vz) || 1; particulas.ferida(q.pos.x, q.pos.y + 1, q.pos.z, vx / L, vz / L, f); sangue.respingo(q.pos.x, q.pos.z, vx, vz, f); };
  pedestres.ganchos.aoArrastar = (q) => sangue.rastro(q.pos.x, q.pos.z, q.vx, q.vz);
  pedestres.ganchos.aoSangrar = (q) => { const c = q.p.ossos?.col2, w = new THREE.Vector3(q.pos.x, 0, q.pos.z); c?.getWorldPosition(w); sangue.poca(w.x, w.z, 0.9 + Math.random() * 0.5); };
  pedestres.ganchos.aoAtropelar = (q, v) => { if (Math.hypot(v.vx, v.vz) > 5) pedestres.vida.caso(q.pos.x + v.vx * 0.5, q.pos.z + v.vz * 0.5, q.morto ? 1.3 : 0.8); if (v !== emVeiculo) return; const f = Math.hypot(v.vx, v.vz); policia.crime(q.policial ? (q.morto ? 5 : f > 6 ? 2 : 1) : q.morto ? 1.5 : f > 9 ? 0.6 : f > 6 ? 0.3 : 0, q.policial ? 'policial' : q.morto ? 'morte' : 'agressao', q); };

  // ---------- Câmera ----------
  const alvoCam = new THREE.Vector3(), foco = new THREE.Vector3(), focoV = new THREE.Vector3();
  let distCam = 9, distV = 0, tremor = 0, ombroK = 0, focoIni = false;
  let tInterior = 1, tViz = 0;
  let verCaixas = false, linhasCol = null, tCol = 0;
  const MAT_COL = new THREE.LineBasicMaterial({ color: '#ff2020', depthTest: false });
  // mola criticamente amortecida (a câmera chega no lugar sem tranco e sem passar do ponto)
  const mola = (atual, alvo, vel, w, dt) => {
    const x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const ch = atual - alvo, tmp = (vel + w * ch) * dt;
    return [alvo + (ch + tmp) * e, (vel - w * tmp) * e];
  };
  const primeira = criarPrimeira({ ctl, camera, jogador, X: { som, cena, renderer, gfx, jogador, hora: () => hora } });
  const chute = { x: 0, y: 0, t: 0 }; let folego = 4, balK = 1;
  let tBafo = 0, rolCam = 0, gMira = 0, miraK = 0;
  const posicionarCamera = (dt) => {
    const armaFogo = !emVeiculo && arma.estado.armado && arma.arma.tipo !== 'corpo';
    if (!armaFogo) ctl.adsToque = false;
    const ads = armaFogo && !fim && !roda.aberta && (ctl.ads || ctl.adsToque);
    // igual ao San Andreas: a câmera só vai para o ombro quando está mirando (botão de mira, alvo travado ou atirando)
    const comArma = armaFogo && (ads || !!trava.alvo || tiroT > 0);
    jogador.mirando = comArma;
    document.body.classList.toggle('mirando', comArma || !!jogador.miraV); if (comArma || jogador.miraV) { const g = Math.round(Math.max(2, Math.tan(arma.espalha()) / Math.tan(camera.fov * 0.00872665) * innerHeight / 2)); $('mira').dataset.t = arma.arma.balas ? 'chumbo' : arma.arma.tipo; $('mira').classList.toggle('tapada', !!arma.estado.tapada); if (g !== gMira) { gMira = g; $('mira').style.setProperty('--g', g + 'px'); } }
    arma.estado.ads = ads; arma.estado.zoom = ads && !!arma.arma.zoom && !(arma.estado.recarga > 0); jogador.ads = ads; // recarregando, tira o olho da luneta
    ctl.sensAds = arma.estado.zoom ? 0.3 : 0.6;
    document.body.classList.toggle('ads', ads);
    // duas miras: normal (ombro) e, no fuzil e no rifle, a de luneta (fecha a visão, cruz e pontinho vermelho)
    const tipoZoom = arma.estado.zoom ? arma.arma.zoom : null;
    document.body.classList.toggle('luneta', tipoZoom === 'luneta' && camera.fov < 32);
    document.body.classList.toggle('holo', tipoZoom === 'ponto' && camera.fov < 44);
    let alvoDist = ctl.dist, w = 12, wy = 8;
    if (emVeiculo) {
      alvoDist = emVeiculo.spec.camDist * (ctl.botoes ? 0.9 : 1) * Math.max(0.6, (ctl.dist + 1.4) / 6.6) * (1 + Math.min(0.22, Math.abs(emVeiculo.vel) / 150)); // correndo, a câmera se afasta um pouco
      alvoCam.set(emVeiculo.pos.x, emVeiculo.pos.y + emVeiculo.spec.camAlt, emVeiculo.pos.z);
      w = 9; wy = 6; miraK += ((jogador.miraV ? 1 : 0) - miraK) * Math.min(1, dt * 6); if (miraK > 0.01) { const b = (emVeiculo.spec.montado ? 0.75 : 1.35) * miraK; alvoCam.x += Math.cos(ctl.yaw) * b; alvoCam.z -= Math.sin(ctl.yaw) * b; alvoCam.y += 0.3 * miraK; } // armado, a câmera sai de trás dele para a mira ficar livre
      // câmera volta sozinha para trás do veículo quando você não mexe o mouse
      if (Math.abs(emVeiculo.vel) > 2 && performance.now() - ctl.ultimoMouse > (jogador.miraV && !ctl.botoes ? 3500 : emVeiculo.spec.montado ? 500 : 1200)) {
        const mt = emVeiculo.spec.montado, atras = emVeiculo.ang + (emVeiculo.vel < 0 ? 0 : Math.PI) + (mt && emVeiculo.vel > 0 ? emVeiculo.w * 0.12 : 0); // na moto a câmera já olha para dentro da curva
        let d = atras - ctl.yaw; d = curto(d);
        ctl.yaw += d * Math.min(1, dt * (mt ? 5.5 : 2.5));
        ctl.pitch += (0.22 - ctl.pitch) * Math.min(1, dt * 1.5);
      }
      ombroK += (0 - ombroK) * Math.min(1, dt * 6);
    } else {
      // a pé: armado a câmera vai para o ombro direito; mirando (botão direito) chega bem perto
      alvoDist = ads ? (arma.estado.zoom ? 1.25 : 1.5) : comArma ? Math.min(2.8, ctl.dist) : ctl.dist;
      ombroK += ((ads ? 1 : comArma ? 0.9 : 0) - ombroK) * Math.min(1, dt * (comArma ? 15 : 7));
      const lado = 0.62 * ombroK;
      const rx = Math.cos(ctl.yaw) * lado, rz = -Math.sin(ctl.yaw) * lado;
      // olha um pouco à frente de para onde ele está indo (antecipa a curva)
      const v = jogador.velAtual || 0, ant = comArma ? 0 : Math.min(0.9, v * 0.12);
      alvoCam.set(jogador.pos.x + rx + (jogador.dmx || 0) * ant, jogador.pos.y + 1.5 + ombroK * 0.15 - (jogador.abaixoK || 0) * 0.42, jogador.pos.z + rz + (jogador.dmz || 0) * ant);
      w = ads ? 28 : comArma ? 24 : 11; wy = ads ? 20 : 7;
      // andando sem mexer o mouse, a câmera volta devagar para trás dele
      if (!comArma && !trava.alvo && !missoes.dentro && v > 2.5 && performance.now() - ctl.ultimoMouse > 2500) {
        let d = jogador.giro + Math.PI - ctl.yaw; d = curto(d);
        ctl.yaw += d * Math.min(1, dt * 0.7);
      }
    }
    if (missoes.dentro) alvoDist = Math.min(alvoDist, 2.9);
    if (!focoIni || dt <= 0) { foco.copy(alvoCam); focoV.set(0, 0, 0); focoIni = true; }
    else {
      [foco.x, focoV.x] = mola(foco.x, alvoCam.x, focoV.x, w, dt);
      [foco.z, focoV.z] = mola(foco.z, alvoCam.z, focoV.z, w, dt);
      [foco.y, focoV.y] = mola(foco.y, alvoCam.y, focoV.y, wy, dt);
      // nunca deixa o foco ficar longe demais (carro rápido, teletransporte)
      if (foco.distanceTo(alvoCam) > 4) { foco.lerp(alvoCam, 1 - 4 / foco.distanceTo(alvoCam)); }
    }
    // respiração: a luneta balança de leve (agachado balança menos; segurar Shift prende o ar por uns segundos)
    let yaw = ctl.yaw, pitch = ctl.pitch; if (ads) { const prende = arma.arma.zoom === 'luneta' && ctl.teclas.has('ShiftLeft') && folego > 0; folego = Math.max(0, Math.min(4, folego + (prende ? -dt : dt * 0.7))); balK += ((prende ? 0.12 : 1) - balK) * Math.min(1, dt * 5); const T = performance.now() / 1000, B = (arma.arma.zoom === 'luneta' ? 0.0026 : 0.0011) * balK * (1 - 0.5 * (jogador.abaixoK || 0)); yaw += Math.sin(T * 0.9) * B + Math.sin(T * 2.3) * B * 0.3; pitch += Math.sin(T * 1.55 + 1) * B * 0.9; }
    // coice: entra em poucos quadros (não pula de uma vez) e volta quase todo sozinho
    if (chute.t > 0 && dt > 0) { const k = Math.min(1, dt / chute.t); ctl.pitch = Math.max(ctl.pitchMin ?? -0.1, ctl.pitch - chute.y * k); ctl.yaw += chute.x * k; chute.y -= chute.y * k; chute.x -= chute.x * k; chute.t = Math.max(0, chute.t - dt); }
    let dist = alvoDist;
    const ux = Math.sin(yaw) * Math.cos(pitch), uy = Math.sin(pitch), uz = Math.cos(yaw) * Math.cos(pitch);
    for (let d = 1; d <= alvoDist; d += 0.4) {
      if (uy * d < 9 && bateParede(foco.x + ux * d, foco.z + uz * d)) { dist = Math.max(1.2, d - 0.6); break; }
    }
    if (dist < distCam) { distCam = dist; distV = 0; } // parede: encurta na hora
    else [distCam, distV] = mola(distCam, dist, distV, ads ? 14 : 5, dt);
    camera.position.set(foco.x + ux * distCam, foco.y + uy * distCam, foco.z + uz * distCam);
    const solo = chao(camera.position.x, camera.position.z).h + 0.6;
    if (camera.position.y < solo) camera.position.y = solo;
    if (missoes.dentro) { const [sx, sz] = missoes.dentro.q.sala; const [ma, mb] = missoes.dentro.q.meia || [6.2, 5.2]; camera.position.x = Math.max(sx - ma, Math.min(sx + ma, camera.position.x)); camera.position.z = Math.max(sz - mb, Math.min(sz + mb, camera.position.z)); camera.position.y = Math.min(camera.position.y, solo + 2.5); }
    if (missoes.corte) missoes.corte.camera(camera, ctl.yaw, ctl.pitch);
    else if (!primeira.camera(dt, emVeiculo, !fim && !roubo && !entrada && !saindo && !voadora && !(emVeiculo && (emVeiculo.explodiu || emVeiculo.capota)), noBus)) { camera.lookAt(foco); const r = (emVeiculo?.tipo === 'moto' ? emVeiculo.inclina * 0.13 : 0) + (corpo.bebado > 0.2 ? Math.sin(performance.now() / 900) * 0.12 * (corpo.bebado - 0.2) : 0); rolCam += (r - rolCam) * Math.min(1, dt * 7); if (Math.abs(rolCam) > 0.001) camera.rotateZ(-rolCam); } // na moto o horizonte deita um pouquinho junto
    if (tremor > 0.01) {
      camera.position.x += (Math.random() - 0.5) * tremor * 0.5;
      camera.position.y += (Math.random() - 0.5) * tremor * 0.5;
      tremor *= Math.exp(-dt * 6);
    }
    // sensação de velocidade; mirando de perto o campo de visão fecha (luneta fecha muito)
    const corre = !emVeiculo && (jogador.velAtual || 0) > 5 ? 5 : 0;
    const fovAlvo = missoes.corte ? missoes.corte.fov || 34 : primeira.ativa && !ads ? 70 + (emVeiculo ? Math.min(8, Math.abs(emVeiculo.vel) * 0.25) : 0) : emVeiculo ? 60 + Math.min(14, Math.abs(emVeiculo.vel) * 0.4) : arma.estado.zoom ? (arma.arma.zoom === 'luneta' ? 18 : 34) : ads ? 46 : 60 + corre;
    if (Math.abs(camera.fov - fovAlvo) > 0.05) { camera.fov += (fovAlvo - camera.fov) * Math.min(1, dt * (ads ? 9 : 4)); camera.updateProjectionMatrix(); }
  };

  // ---------- atirar de dentro do carro ou em cima da moto ----------
  // a mira é para onde a câmera olha e gruda em quem estiver perto do centro (no celular, com mais folga)
  const _mv1 = new THREE.Vector3(), _mv2 = new THREE.Vector3(), miraTiro = new THREE.Vector3(), miraBraco = new THREE.Vector3();
  const mirarNoVeiculo = () => {
    const ok = emVeiculo && !taxi.viagem && !fim && !roubo && !entrada && !saindo && arma.estado.armado && arma.arma.tipo !== 'corpo' && emVeiculo.tipo !== 'bicicleta' && !emVeiculo.spec.caminhao; if (!ok) { jogador.miraV = null; return false; }
    camera.updateMatrixWorld(); camera.getWorldDirection(_mv1); let m = null, me = ctl.botoes ? 0.4 : 0.16; const c = camera.position;
    for (const q of pedestres.lista) { if (q.removido || q.morto || q.estado === 'caido' || !q.p.grupo.visible) continue; _mv2.set(q.pos.x - c.x, q.pos.y + 1.25 - c.y, q.pos.z - c.z); const L = _mv2.length(); if (L > 55 || L < distCam) continue; const e = _mv2.angleTo(_mv1) * (q.hostil ? 0.6 : 1.1); if (e < me) { me = e; m = q; } }
    if (m) miraTiro.set(m.pos.x - c.x, m.pos.y + 1.25 - c.y, m.pos.z - c.z).normalize(); else miraTiro.copy(_mv1);
    $('mira').classList.toggle('alvo', !!m); const L = m ? Math.hypot(m.pos.x - c.x, m.pos.z - c.z) : 45; _mv2.copy(c).addScaledVector(miraTiro, L); miraBraco.set(_mv2.x - emVeiculo.pos.x, _mv2.y - emVeiculo.pos.y - 1.25, _mv2.z - emVeiculo.pos.z).normalize(); jogador.miraV = miraBraco; return true;
  };

  // ---------- trava de mira (igual ao San Andreas) ----------
  // celular: botão MIRA trava no mais perto à frente (de novo solta). A trava é macia: só dá uma puxadinha,
  // quem mira é a pessoa; se ela levar a mira para outra pessoa, a trava passa para essa.
  // PC: segurar o botão direito com soco/taco/facão trava (com arma de fogo continua sendo a mira livre).
  const trava = { alvo: null, pc: false, el: $('trava') };
  let tiroT = 0, voltaMira = 0, miraL = 30;
  const _pa = new THREE.Vector3(), _pv = new THREE.Vector3();
  const alvoValido = (t) => t && (t.tipo === 'p' ? !t.o.removido && !t.o.morto && t.o.estado !== 'caido' && t.o.p.grupo.visible : !t.o.caiu && t.o.m.visible);
  const posAlvo = (t, out) => t.tipo === 'p' ? out.set(t.o.pos.x, t.o.pos.y + 1.25, t.o.pos.z) : out.set(t.o.m.position.x, t.o.m.position.y + 1.4, t.o.m.position.z);
  const alcanceTrava = () => arma.arma.tipo === 'corpo' ? 9 : Math.min(arma.arma.alcance, 45);
  function buscarAlvo(lado = 0) {
    const alc = alcanceTrava(), px = jogador.pos.x, pz = jogador.pos.z;
    const fx = -Math.sin(ctl.yaw), fz = -Math.cos(ctl.yaw), rx = -fz, rz = fx; // frente e direita da câmera
    let angRef = 0;
    if (lado && trava.alvo) { posAlvo(trava.alvo, _pa); const dx = _pa.x - px, dz = _pa.z - pz; angRef = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz); }
    let melhor = null, nota = 1e9;
    const testar = (t) => {
      if (!alvoValido(t) || (lado && trava.alvo && t.o === trava.alvo.o)) return;
      posAlvo(t, _pa); const dx = _pa.x - px, dz = _pa.z - pz, d = Math.hypot(dx, dz);
      if (d < 0.8 || d > alc) return;
      const ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
      let n;
      if (lado) { const da = (ang - angRef) * lado; if (da < 0.03 || Math.abs(ang) > 2) return; n = da + d * 0.01; }
      else { if (Math.abs(ang) > 1.2) return; n = d * (1 + 2.5 * Math.abs(ang) / 1.2); }
      if (n >= nota) return;
      for (let k = 2; k < d - 0.8; k += 2) { const f = k / d; if (bateParede(px + dx * f, pz + dz * f)) return; } // parede no meio
      nota = n; melhor = t;
    };
    for (const q of pedestres.lista) if (!q.aliado || q.bravoJog) testar({ tipo: 'p', o: q });
    for (const c of ciclistas.lista) testar({ tipo: 'c', o: c });
    return melhor;
  }
  function soltarTrava() { trava.alvo = null; trava.pc = false; ctl.travaAtiva = false; jogador.alvoTrava = null; trava.el.classList.remove('ve'); }
  function atualizarTrava(dt) {
    tiroT = Math.max(0, tiroT - dt); if (arma.estado.recarga > 0 && tiroT > 0) tiroT = Math.max(tiroT, 0.4); // recarrega com a arma na mão
    if (voltaMira > 1e-4) { const k = voltaMira * (1 - Math.exp(-dt * 7)); voltaMira -= k; ctl.pitch = Math.min(1.25, ctl.pitch + k); }
    const pode = !emVeiculo && !saindo && !missoes.dentro && !fim && !roubo && !entrada && !voadora && !roda.aberta && arma.estado.armado;
    if (!pode) { if (trava.alvo) soltarTrava(); ctl.acoes.delete('Trava'); ctl.acoes.delete('TrocaDir'); ctl.acoes.delete('TrocaEsq'); return; }
    const corpo = arma.arma.tipo === 'corpo';
    if (ctl.acao('Trava')) {
      if (trava.alvo || ctl.adsToque) { soltarTrava(); ctl.adsToque = false; }
      else { const t = buscarAlvo(); if (t) trava.alvo = t; else if (!corpo) ctl.adsToque = true; else mensagem('Ninguém perto para travar'); }
    }
    // PC: botão direito segurado com arma de corpo a corpo
    if (corpo && ctl.ads && !trava.alvo && !trava.pc) { trava.pc = true; trava.alvo = buscarAlvo(); }
    if (trava.pc && (!ctl.ads || !corpo)) soltarTrava();
    if (!trava.alvo) { ctl.travaAtiva = false; jogador.alvoTrava = null; trava.el.classList.remove('ve'); return; }
    // a pessoa mexeu a mira: se ela ficou mais perto de outro alvo, a trava passa para ele;
    // se levou a mira para longe de todo mundo, solta
    const mexendo = performance.now() - (ctl.mexeuCam || 0) < 250;
    const angMira = (t) => { posAlvo(t, _pv); let d = Math.atan2(-(_pv.x - jogador.pos.x), -(_pv.z - jogador.pos.z)) - ctl.yaw; d = curto(d); return Math.abs(d); };
    if (mexendo && alvoValido(trava.alvo)) {
      const aAtual = angMira(trava.alvo), novo = buscarAlvo();
      if (novo && novo.o !== trava.alvo.o && angMira(novo) < aAtual * 0.6) trava.alvo = novo;
      else if (aAtual > 0.75) { soltarTrava(); return; }
    }
    // alvo caiu, morreu ou ficou longe: passa para o próximo (ou solta)
    if (!alvoValido(trava.alvo) || posAlvo(trava.alvo, _pa).distanceTo(jogador.pos) > alcanceTrava() + 8) {
      const t = buscarAlvo(); if (t) trava.alvo = t; else { soltarTrava(); return; }
    }
    ctl.travaAtiva = true;
    posAlvo(trava.alvo, _pa);
    jogador.alvoTrava = jogador.alvoTrava || new THREE.Vector3(); jogador.alvoTrava.copy(_pa);
    // puxadinha: a câmera chega devagar perto do alvo, e para de puxar enquanto a pessoa mexe a mira
    const c = camera.position, dx = _pa.x - c.x, dy = _pa.y - c.y, dz = _pa.z - c.z, H = Math.hypot(dx, dz);
    let dYaw = Math.atan2(-dx, -dz) - ctl.yaw; dYaw = curto(dYaw);
    const k = mexendo ? 0 : Math.min(1, dt * (corpo ? 2.5 : 3)) * (Math.abs(dYaw) < 0.6 ? 1 : 0.4);
    ctl.yaw += dYaw * k;
    const pAlvo = corpo ? 0.3 : -Math.atan2(dy, H);
    ctl.pitch = Math.max(-0.1, Math.min(1.25, ctl.pitch + (pAlvo - ctl.pitch) * k));
    // círculo em cima do alvo: verde, amarelo ou vermelho conforme a vida
    const q = trava.alvo.o;
    const vida = trava.alvo.tipo !== 'p' ? 1 : Math.max(0, q.vida ?? 100) / (q.vidaMax || 100);
    _pv.copy(_pa).project(camera);
    const vis = _pv.z < 1 && Math.abs(_pv.x) < 1.1 && Math.abs(_pv.y) < 1.1;
    trava.el.classList.toggle('ve', vis);
    if (vis) {
      trava.el.style.transform = `translate(${(_pv.x * 0.5 + 0.5) * innerWidth}px, ${(-_pv.y * 0.5 + 0.5) * innerHeight}px)`;
      trava.el.style.borderColor = trava.el.style.color = vida > 0.6 ? '#4ade80' : vida > 0.3 ? '#facc15' : '#ef4444';
    }
  }

  // ---------- ajuda na mira: puxadinha leve para o alvo perto da mira ----------
  const ajudaMira = (dt) => {
    ctl.atrito = 1;
    const a = arma.arma;
    const mirando = !emVeiculo && !fim && !roda.aberta && arma.estado.armado && a.tipo !== 'corpo' && !trava.alvo && jogador.mirando;
    $('mira').classList.toggle('alvo', false);
    if (!mirando) return;
    const c = camera.position, cp = Math.cos(ctl.pitch);
    const vx = -Math.sin(ctl.yaw) * cp, vy = -Math.sin(ctl.pitch), vz = -Math.cos(ctl.yaw) * cp;
    const toque = !!ctl.botoes, janela = arma.estado.zoom ? 0.035 : toque ? 0.13 : 0.085;
    const alcance = Math.min(a.alcance, 75);
    let melhor = null, melhorErro = 1e9;
    const testar = (x, y, z, peso) => {
      const dx = x - c.x, dy = y - c.y, dz = z - c.z, L = Math.hypot(dx, dy, dz);
      if (L < 2 || L > alcance) return;
      const cos = (dx * vx + dy * vy + dz * vz) / L;
      if (cos < 0.9) return;
      const erro = Math.acos(Math.min(1, cos));
      if (erro > janela) return;
      const e = erro * peso;
      if (e < melhorErro) { melhorErro = e; melhor = { x, y, z, erro, L }; }
    };
    for (const q of pedestres.lista) {
      if (q.removido || q.estado === 'caido' || q.morto || !q.p.grupo.visible) continue;
      testar(q.pos.x, q.pos.y + 1.3, q.pos.z, q.hostil ? 0.6 : 1);
    }
    for (const k of ciclistas.lista) if (!k.caiu && k.m.visible) testar(k.m.position.x, k.m.position.y + 1.6, k.m.position.z, 1);
    if (!melhor) return;
    // não puxa se tem parede no meio
    for (let t = 2; t < melhor.L - 1; t += 2) { const f = t / melhor.L; if (bateParede(c.x + (melhor.x - c.x) * f, c.z + (melhor.z - c.z) * f)) return; }
    const dx = melhor.x - c.x, dy = melhor.y - c.y, dz = melhor.z - c.z, H = Math.hypot(dx, dz);
    let dYaw = Math.atan2(-dx, -dz) - ctl.yaw; dYaw = curto(dYaw);
    const dPitch = -Math.atan2(dy, H) - ctl.pitch;
    // força pequena, mais forte perto do centro da mira e um pouco mais no celular
    const forca = (toque ? 3.2 : 1.6) * (1 - melhor.erro / janela * 0.6);
    const k = Math.min(1, dt * forca);
    ctl.yaw += dYaw * k;
    ctl.pitch = Math.max(-0.1, Math.min(1.25, ctl.pitch + dPitch * k * 0.6));
    if (melhor.erro < janela * 0.5) ctl.atrito = 0.6; // mouse fica mais "pesado" em cima do alvo
    $('mira').classList.toggle('alvo', melhor.erro < 0.03);
  };

  const relogio = new THREE.Clock();
  const raios = () => {
    const q = gfx.qualidade, leve = q === 'leve', R = leve ? (gfx.celular ? { perto: 85, miudo: 48, foto: 46, sombra: 70, longe: 600, fios: 170, sombraMiuda: 1 } : { perto: 130, miudo: 70, foto: 80, longe: 750, fios: 260, sombraMiuda: 1 }) : q === 'ultra' ? { perto: 260, miudo: 200, foto: 150, longe: 1200, fios: 480, sombraMiuda: 15 } : { perto: 190, miudo: 140, foto: 110, longe: 1000, fios: 360, sombraMiuda: 15 };
    if (window.__semCorte) { R.longe = 1e5; } return R;
  };
  let lodT = 0, sentT = 0; const sentados = [];
  let hudNivel = -1, hudVida = -1, tempoMedo = 0;
  const roda = { aberta: false, sel: -1, tempoQ: 0 };
  function desenharRoda() {
    fatias.forEach((el, i) => { el.classList.toggle('sel', i === roda.sel); el.classList.toggle('atual', arma.estado.armado && i === arma.estado.atual); });
    const a = roda.sel >= 0 ? ARMAS[roda.sel] : null;
    $('roda-centro').querySelector('b').textContent = a ? a.nome : 'Mãos livres';
    $('roda-centro').querySelector('small').textContent = a ? (a.pente ? (roda.sel === arma.estado.atual ? arma.estado.balas : a.pente) + ' / ' + a.pente : 'corpo a corpo') : 'guardar arma';
  }
  function abrirRoda() {
    if (emVeiculo || fim || roubo) return;
    roda.aberta = true; ctl.rodaAberta = true; ctl.rodaDx = ctl.rodaDy = 0;
    roda.sel = arma.estado.armado ? arma.estado.atual : -1;
    $('roda').classList.add('ve'); desenharRoda();
  }
  function fecharRoda(escolher) {
    if (!roda.aberta) return;
    roda.aberta = false; ctl.rodaAberta = false;
    $('roda').classList.remove('ve');
    if (!escolher) return;
    if (roda.sel >= 0) mensagem(arma.escolher(roda.sel));
    else if (roda.sel === -2) { arma.alternar(false); mensagem('Mãos livres'); }
  }
  const estrelasEl = [...$('estrelas').children];
  window.claude?.hot?.snapshot?.(() => ({ x: jogador.pos.x, z: jogador.pos.z, yaw: ctl.yaw }));

  const preso = { t: 0, x: 0, z: 0 }, soltarPreso = (v) => {
    const outros = veiculos.filter((o) => o !== v && Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < 45); let m = null;
    for (let k = 0; k < 40; k++) { const p = sortearPontoDeRua(v.pos.x, v.pos.z, 1, k < 20 ? 14 : 38); if (!p || p.e.tipo === 'calcamento') continue; const [a, b] = [p.e.pts[p.i], p.e.pts[p.i + 1]]; let ang = Math.atan2(b[0] - a[0], b[1] - a[1]); if (Math.cos(ang - v.ang) < 0) ang += Math.PI; const d = Math.hypot(p.x - v.pos.x, p.z - v.pos.z); if ((!m || d < m.d) && v.livreEm(p.x, p.z, ang, outros)) m = { d, x: p.x, z: p.z, ang }; }
    if (!m) return; missoes.passar(() => { v.pos.x = m.x; v.pos.z = m.z; v.ang = m.ang; v.vx = v.vz = v.vel = 0; v.ajustarAoChao(0.02); }); mensagem('Atolou! Soltei você na rua');
  };
  const quadro = (dt) => {
    const dtReal = dt;
    if (noBus) { ctl.acoes.delete('RodaToque'); ctl.teclas.delete('KeyQ'); }
    if (roda.aberta) dt *= 0.25; // câmera lenta enquanto escolhe a arma
    ctl.dirigindo = !!emVeiculo;
    const ent = ctl.entrada(dt);
    if (corpo.bebado > 0.2 && !missoes.corte) { // bêbado: não anda nem dirige reto
      const k = (corpo.bebado - 0.2) * 1.2, t = relogio.elapsedTime, d = Math.sin(t * 1.1) * 0.7 + Math.sin(t * 0.47 + 2) * 0.6; if (emVeiculo) { if (Math.abs(emVeiculo.vel) > 2) ent.lado = Math.max(-1, Math.min(1, ent.lado + d * 0.5 * k)); } else if (Math.abs(ent.frente) + Math.abs(ent.lado) > 0.1) ent.lado += d * 0.75 * k; ctl.yaw += Math.sin(t * 0.8) * 0.1 * k * dt;
      if (emVeiculo && corpo.bebado > 0.35 && Math.abs(emVeiculo.vel) > 4 && (tBafo -= dt) < 0) { tBafo = 1.5; const J = jogador.pos; if (policia.nivel === 0 && (veiculos.some((v) => v.pol && v !== emVeiculo && Math.hypot(v.pos.x - J.x, v.pos.z - J.z) < 38) || pedestres.lista.some((q) => q.policial && !q.morto && !q.removido && Math.hypot(q.pos.x - J.x, q.pos.z - J.z) < 26))) { tBafo = 40; policia.crime(2.2, 'bebado'); mensagem('A polícia viu você dirigindo bêbado!'); } }
    }
    if (fim) { ctl.acoes.clear(); ent.frente = 0; ent.lado = 0; ent.pular = false; }
    pressaAgora = !!ent.pressa; { const mexe = Math.hypot(ent.frente, ent.lado) > 0.4; if (!mexe) ctl.parouAndar = true; soltouAndar = !!entrada && ctl.parouAndar && mexe; if (!entrada && mexe) ctl.parouAndar = false; }
    if (entrada && entrada.fase === 'anda' && entrada.total > 0.25 && ctl.acao('KeyE')) cancelarEntrada();
    { const c = ctl.acao('KeyC'); if (c && !entrada && !saindo && !fim && emVeiculo) levantar(); }
    if (noBus && ctl.acao('KeyE')) { const o = lugarNoBus(noBus); if (o) sairDoCorredor(o); else mensagem('Vá até a frente do ônibus'); }
    if (taxi.viagem) { ctl.acoes.delete('KeyE'); ctl.acoes.delete('KeyC'); }
    if (ctl.acao('KeyE') && !jogador.manobra && !jogador.nadando && !roubo && !entrada && !voadora && !saindo && !missoes.dentro) {
      if (emVeiculo) sair();
      else if (querVoar() && !fim) voadora = { t: 0, alvo: alvoVoadora(), acertou: false };
      else if (taxi.pronto()) taxi.escolher();
      else {
        const v = maisPerto(), c = !v && ciclistaPerto();
        if (v) entrar(v);
        else if (c) { // empurra o ciclista e pega a bicicleta
          ciclistas.derrubar(c, Math.sin(jogador.giro) * 3, Math.cos(jogador.giro) * 3);
          if (c.bike) { c.bike.solto = false; c.bike.vx = c.bike.vz = 0; entrar(c.bike); policia.crime(0.6, 'roubo'); }
          som.batida(6);
        } else gangues.conversar();
      }
    }
    // roda de armas: segure Q (ou toque em ARMA no celular); o tempo fica lento enquanto escolhe
    if (emVeiculo && !taxi.viagem && !fim && (ctl.acao('KeyQ') | ctl.acao('RodaToque'))) { // no volante: armas de uma mão (pistola, submetralhadora, revólver, nada)
      if (emVeiculo.tipo === 'bicicleta' || emVeiculo.spec.caminhao) mensagem('Aqui não dá para atirar'); else { const L = [3, 6, 4], k = arma.estado.armado ? L.indexOf(arma.estado.atual) + 1 : 0; if (k < L.length) mensagem(arma.escolher(L[k]) + (ctl.botoes ? ' · TIRO atira' : ' · clique ou F atira')); else { arma.alternar(false); mensagem('Arma guardada'); } }
    }
    ctl.acoes.delete('KeyQ');
    if (ctl.teclas.has('KeyQ') && !emVeiculo && !roubo && !entrada && !voadora && !fim) {
      roda.tempoQ += dtReal;
      if (roda.tempoQ > 0.18 && !roda.aberta) abrirRoda();
    } else if (roda.tempoQ > 0) {
      if (roda.aberta) fecharRoda(true);
      else if (!emVeiculo && !roubo && !fim) mensagem(arma.proxima());
      roda.tempoQ = 0;
    }
    if (ctl.acao('RodaToque')) { if (roda.aberta) fecharRoda(false); else abrirRoda(); }
    if (roda.aberta) {
      if (emVeiculo || fim) fecharRoda(false);
      else {
        const L = Math.hypot(ctl.rodaDx, ctl.rodaDy);
        if (L > 120) { ctl.rodaDx *= 120 / L; ctl.rodaDy *= 120 / L; }
        if (L > 28) {
          const a = Math.atan2(ctl.rodaDy, ctl.rodaDx);
          const N = ARMAS.length, i = ((Math.round((a + Math.PI / 2) / (Math.PI * 2 / N)) % N) + N) % N;
          if (i !== roda.sel) { roda.sel = i; desenharRoda(); }
        }
        if (ctl.mouseTiro && ctl.travado) { ctl.mouseTiro = false; fecharRoda(true); }
      }
    }
    if (missoes.painelAberto) for (let i = 1; i < 7; i++) if (ctl.acao('Digit' + i)) missoes.tecla(i);
    if (!emVeiculo && !noBus && !roubo && !entrada && !voadora) {
      for (let i = 0; i < ARMAS.length; i++) if (ctl.acao('Digit' + (i + 1))) mensagem(arma.escolher(i));
      if (ctl.acao('Digit0') || ctl.acao('Backquote')) { arma.alternar(false); mensagem('Mãos livres'); }
    }
    if (ctl.acao('KeyT') || ctl.acao('BotaoHora')) { hora = (hora + 1) % 24; mensagem('Agora são ' + relogioTxt()); amigos?.mexeuHora(); }
    if (missoes.corte) for (const k of ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyW', 'KeyS']) ctl.teclas.delete(k);
    if (taxi.viagem || missoes.corte) { ctl.acoes.clear(); }
    if (ctl.acao('KeyR') && !fim && !missoes.dentro) { if (arma.recarregar()) som.iniciar?.(); }
    if (ctl.acao('KeyX') && !emVeiculo && !fim && !missoes.dentro && !roubo && !entrada && !saindo && !jogador.nadando) jogador.abaixado = !jogador.abaixado; if (emVeiculo || fim) { jogador.abaixado = false; jogador.abaixoK = 0; } document.body.classList.toggle('abaixado', !!jogador.abaixado);
    if (ctl.acao('KeyH')) { if (emVeiculo) { apertouH = true; tH = 0; tBz = 0; } else if (!noBus && !fim && !roubo && !entrada && !saindo && !voadora && !missoes.dentro && !jogador.nadando) { if (arma.estado.armado) arma.alternar(false); taxi.assobiar(); } }
    if (apertouH) { // a buzina dura o tempo que você segurar. Na ambulância e na viatura o toque rápido é a sirene
      const segura = ctl.teclas.has('KeyH') || ctl.botoes?.h, tem = emVeiculo && COM_SIRENE.has(emVeiculo.tipo), v = emVeiculo;
      if (!v || v.explodiu || fim) { apertouH = false; som.buzinar('', false); }
      else if (segura || (!tem && tH === 0)) { if (!tem || tH >= 0.24) { som.buzinar(v.tipo, true); if ((tBz -= dtReal) <= 0) { tBz = 0.7; pedestres.vida.buzina(v, tH); ciclistas.buzina(v); } atualizarTransito.buzina = { v, dur: tH }; } tH += dtReal; }
      else { apertouH = false; som.buzinar(v.tipo, false); if (tem && tH < 0.24) { v.sirene = !v.sirene; mensagem(v.sirene ? 'Sirene ligada' : 'Sirene desligada'); } }
    }
    if (!apertouH) atualizarTransito.buzina = null;
    atualizarTransito.sirene = emVeiculo?.sirene ? emVeiculo : null;
    if (ctl.acao('CameraAtras') && !emVeiculo) { ctl.yaw = jogador.giro + Math.PI; ctl.pitch = 0.35; }
    if (ctl.acao('KeyV')) { const l = primeira.alternar(); $('bt-visao').textContent = l ? 'VER DE FORA' : '1ª PESSOA'; mensagem(l ? 'Visão de primeira pessoa' : 'Visão de fora'); }
    if (ctl.acao('KeyP')) { document.body.classList.toggle('foto'); }
    if (ctl.acao('KeyN')) mensagem(som.alternarMudo() ? 'Som desligado' : 'Som ligado');
    if (ctl.acao('KeyM') || ctl.acao('Tab')) abrirMapa(!mapaAberto);
    if (mapaAberto) { ctl.acoes.clear(); desenharMapaGrande(); return; }
    // tecla B: mostra as caixas de colisão perto de você em vermelho (para achar onde "bate no nada")
    if (ctl.acao('KeyB')) { verCaixas = !verCaixas; mensagem(verCaixas ? 'Colisões visíveis (B para esconder)' : 'Colisões escondidas'); if (!verCaixas && linhasCol) { cena.remove(linhasCol); linhasCol.geometry.dispose(); linhasCol = null; } }
    if (verCaixas && (tCol -= dt) <= 0) {
      tCol = 0.5; if (linhasCol) { cena.remove(linhasCol); linhasCol.geometry.dispose(); }
      const P = [], px = jogador.pos.x, pz = jogador.pos.z;
      for (const c of CAIXAS) {
        if (c.x1 < px - 50 || c.x0 > px + 50 || c.z1 < pz - 50 || c.z0 > pz + 50) continue;
        const o = c.obb, k = o ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b2]) => [o.x + a * o.hw * o.c + b2 * o.hd * o.s, o.z - a * o.hw * o.s + b2 * o.hd * o.c])
          : [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]];
        for (let i = 0; i < 4; i++) { const [ax, az] = k[i], [bx, bz] = k[(i + 1) % 4]; for (const y of [0.1, 1.5]) P.push(ax, chao(ax, az).h + y, az, bx, chao(bx, bz).h + y, bz); }
      }
      linhasCol = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)), MAT_COL);
      linhasCol.renderOrder = 999; linhasCol.frustumCulled = false; cena.add(linhasCol);
    }
    if (ctl.acao('KeyG')) {
      const q = gfx.trocarQualidade();
      $('qualidade').textContent = 'Gráfico: ' + NOMES_Q[q];
      mensagem({ leve: 'Gráfico leve (mais rápido)', alta: 'Gráfico alto', ultra: 'Gráfico ULTRA (precisa de PC bom)' }[q]);
      $('bt-grafico').textContent = 'GRÁFICO: ' + NOMES_Q[q].toUpperCase();
    }

    if (fim && noBus) atualizarNoBus(dt, ent);
    if (fim) {
      fim.t -= dt;
      if (jogador.pose3d(fim.tipo === 'morreu' ? 'Death' : 'Idle_Neutral', dt)) jogador.modelo.position.copy(jogador.pos);
      else {
        if (fim.tipo === 'morreu') jogador.modelo.rotation.x += (-Math.PI / 2 - jogador.modelo.rotation.x) * Math.min(1, dt * 5);
        else jogador.boneco.bracos.forEach((b) => { b.rotation.x = -2.8; });
        jogador.modelo.position.set(jogador.pos.x, jogador.pos.y + (fim.tipo === 'morreu' ? 0.2 : 0), jogador.pos.z);
      }
      if (fim.t <= 0) renascer();
    } else if (noBus) atualizarNoBus(dt, ent);
    else if (roubo) atualizarRoubo(dt);
    else if (entrada) atualizarEntrada(dt);
    else if (saindo) atualizarSaindo(dt);
    else if (voadora) atualizarVoadora(dt);
    else if (missoes.corte) missoes.corte.passo(dt);
    else if (taxi.viagem) { jogador.pos.copy(emVeiculo.pos); som.motor(true, emVeiculo.vel, true, emVeiculo.tipo, emVeiculo.estilo, false); }
    else if (emVeiculo) {
      emVeiculo.dirigir(dt, ent, veiculos);
      if (emVeiculo.spec.montado) jogador.montar(emVeiculo, dt); else jogador.sentarCarro(emVeiculo, dt);
      if (emVeiculo.tipo === 'moto') escapar(emVeiculo, dt);
      som.motor(true, emVeiculo.vel, ent.frente > 0.1, emVeiculo.tipo, emVeiculo.estilo, emVeiculo.corte);
    } else {
      jogador.armado = arma.estado.armado && arma.arma.tipo !== 'corpo';
      // a arma aponta para o ponto que está no meio da mira (a câmera fica ao lado: sem isso o cano apontava torto de perto)
      jogador.pitchMira = ctl.pitch * 0.9 - 0.08; jogador.yawMira = null; jogador.pesoArma = arma.arma.passo || 1; arma.estado.tapada = false;
      if (jogador.armado && jogador.mirando) { const c = camera.position; camera.getWorldDirection(_mv1); let L = 60; const q = pedestres.acertar(c.x, c.y, c.z, _mv1.x, _mv1.y, _mv1.z, 60); if (q && q.t > distCam + 0.4) L = q.t; for (let t = distCam + 0.6; t < L; t += t < 12 ? 0.35 : 1) { const x = c.x + _mv1.x * t, y = c.y + _mv1.y * t, z = c.z + _mv1.z * t, h = chao(x, z).h; if (y < h || (y - h < 6.5 && bateParede(x, z))) { L = t; break; } }
        L = Math.max(distCam + 1.6, L); miraL += (L - miraL) * Math.min(1, dt * 14); const s = Math.cos(ctl.yaw), k = -Math.sin(ctl.yaw), ox = jogador.pos.x + s * 0.1, oz = jogador.pos.z + k * 0.1, oy = jogador.pos.y + 1.47 - 0.38 * (jogador.abaixoK || 0), tx = c.x + _mv1.x * miraL - ox, ty = c.y + _mv1.y * miraL - oy, tz = c.z + _mv1.z * miraL - oz; jogador.yawMira = Math.atan2(tx, tz); jogador.pitchMira = Math.max(-1.1, Math.min(1.2, -Math.atan2(ty, Math.hypot(tx, tz))));
        const H = Math.hypot(tx, tz); for (let t = 0.5; t < Math.min(H - 0.7, 9); t += 0.3) if (bateParede(ox + tx / H * t, oz + tz / H * t)) { arma.estado.tapada = true; break; } }
      jogador.semAgua = !!missoes.dentro; jogador.atualizar(dt, ent, ctl.yaw);
      if (jogador.nadando && arma.estado.armado) arma.alternar(false);
      if (taxi.gesto > 0 && !jogador.manobra) jogador.assobiar(1.25 - taxi.gesto);
      if (jogador.entrouAgua) { const f = jogador.entrouAgua, y = jogador.tona ?? jogador.pos.y + 1.3; jogador.entrouAgua = 0; som.agua(f); particulas.agua(jogador.pos.x, y, jogador.pos.z, f * 1.6); }
      if (jogador.bracada) { jogador.bracada = false; som.agua(0.12); const s = jogador.giro; particulas.agua(jogador.pos.x + Math.sin(s) * 0.9, jogador.tona, jogador.pos.z + Math.cos(s) * 0.9, 0.12); }
      if (!jogador.nadando && jogador.fundo > 0.1 && jogador.velAtual > 1 && Math.random() < dt * jogador.velAtual * 1.6) { particulas.agua(jogador.pos.x, jogador.pos.y + jogador.fundo, jogador.pos.z, 0.15); if (Math.random() < 0.5) som.agua(0.08); }
      if (jogador.agarrou) { jogador.agarrou = false; som.batida(1.4); }
      if (jogador.raspou) { jogador.raspou = null; som.batida(0.6); } // o pé raspando na parede
      if (jogador.caiuDe) { const f = jogador.caiuDe; jogador.caiuDe = 0; som.batida(6); particulas.poeira(jogador.pos.x, jogador.pos.y, jogador.pos.z, 1); ferir(Math.min(100, (f - 12) * 7)); }
      if (jogador.trombou) { som.batida(jogador.trombou); tremor = Math.min(1, tremor + 0.12); jogador.trombou = 0; } // deu de cara na parede
      // esbarrão: andando a pessoa dá licença, correndo ela cai
      if (jogador.velAtual > 1.5) for (const q of pedestres.lista) {
        if (Math.abs(q.pos.x - jogador.pos.x) > 0.8 || Math.abs(q.pos.z - jogador.pos.z) > 0.8) continue;
        if (Math.hypot(q.pos.x - jogador.pos.x, q.pos.z - jogador.pos.z) < 0.75) {
          const forte = jogador.velAtual > 6.8;
          if (!q.encT || performance.now() - q.encT > 700) { if (jogador.velAtual > 3.2) { som.batida(2.5); if (jogador.boneco3d?.anim) { jogador.boneco3d.anim.tranco = 0.22; jogador.boneco3d.anim.trancoF = -1; jogador.boneco3d.anim.trancoL = Math.random() < 0.5 ? 1 : -1; } jogador.velAtual *= forte ? 0.8 : 0.62; } q.encT = performance.now(); }
          pedestres.esbarrar(q, Math.sin(jogador.giro) * jogador.velAtual, Math.cos(jogador.giro) * jogador.velAtual, forte);
          if (forte) som.batida(4);
        }
      }
      // quem vê você com arma na mão sai correndo
      tempoMedo -= dt;
      if (jogador.armado && tempoMedo <= 0) { tempoMedo = 0.6; pedestres.assustar(jogador.pos.x, jogador.pos.z, 9); }
    }
    // fim do mapa sem parede: passando do limite aparece o aviso (o nome do lugar vira "Saindo de Limoeiro")
    // e o carro vai freando sozinho enquanto estiver indo para fora; voltando, anda normal
    {
      const p = emVeiculo ? emVeiculo.pos : jogador.pos, f = missoes.dentro ? 0 : foraDoMundo(p.x, p.z);
      if (f > 0) {
        if (!avisoFora) { avisoFora = true; mensagem('Saindo de Limoeiro do Norte... dê a volta!'); }
        if (emVeiculo) {
          const qx = Math.min(MUNDO.x1, Math.max(MUNDO.x0, p.x)), qz = Math.min(MUNDO.z1, Math.max(MUNDO.z0, p.z));
          const ox = (p.x - qx) / f, oz = (p.z - qz) / f;
          const saindo = Math.sin(emVeiculo.ang) * Math.sign(emVeiculo.vel) * ox + Math.cos(emVeiculo.ang) * Math.sign(emVeiculo.vel) * oz;
          if (saindo > 0) { // velocidade máxima para fora cai até zero uns 60 m depois do limite
            const vmax = Math.max(0, 24 * (1 - f / 60)), v0 = Math.hypot(emVeiculo.vx, emVeiculo.vz);
            if (v0 > vmax) {
              const k = Math.max(vmax, v0 * (1 - Math.min(1, dt * 3))) / v0;
              emVeiculo.vx *= k; emVeiculo.vz *= k; emVeiculo.vel *= k;
            }
            if (f > 60) { emVeiculo.pos.x -= ox * dt * 3; emVeiculo.pos.z -= oz * dt * 3; } // não deixa passar daí
          }
        }
      } else if (f === 0 && avisoFora) avisoFora = false;
    }
    for (const v of veiculos) {
      if (v.tSusp > 0) { v.tSusp -= dt; if (v !== emVeiculo) v.suspensao(dt); }
      if (v.fecharEm > 0) { v.fecharEm -= dt; if (v.fecharEm <= 0) v.alvoPorta = 0; }
      if ((v.porta || v.portaBus) && (v.aberta > 0.001 || v.alvoPorta > 0)) v.animarPorta(dt);
    }
    // ---------- batidas ----------
    // cada pancada conta uma vez: faísca e caco no ponto certo, lata amassada, dano, câmera e gente jogada
    if (emVeiculo?.pouso) { // caiu do salto: poeira, pancada na mola e a medida do pulo
      const v = emVeiculo, q = v.pouso; v.pouso = null; if (q.pancada > 2) { som.batida(Math.min(7, q.pancada * 0.5)); for (const l of [-0.6, 0.6]) { const [x, z] = v.ponto(0, l); particulas.poeira(x, v.hSolo, z, Math.min(1.8, 0.5 + q.pancada * 0.1)); } tremor = Math.min(1, tremor + Math.max(0, q.pancada - 5) * 0.03); }
      if (q.caiu) { const f = Math.hypot(v.vx, v.vz); jogarDaMoto(v, v.vx * 0.8, v.vz * 0.8, 5 + q.pancada * 0.4, q.torto > 1 ? 5 : 3); ferir(Math.min(30, 4 + q.pancada * 0.9 + f * 0.3)); mensagem('Caiu torto!'); }
      else if (q.L > 9 || q.giros) mensagem((q.giros ? (q.giros > 1 ? q.giros + ' mortais! ' : 'Mortal! ') : q.whip > 0.35 ? 'Whip! ' : '') + 'Salto de ' + q.L.toFixed(0) + ' m');
      if (!v.spec.montado && q.pancada > 11) danificar(v, (q.pancada - 10) * 2, null);
    }
    for (const v of veiculos) {
      const b = v.batida; v.batida = 0; const meu = v === emVeiculo; if (meu && b > 5) missoes.bateu(b);
      if (v.capotou) { v.capotou = false; danificar(v, 38, null); som.batida(14); particulas.cacos(v.pos.x, v.pos.y + 0.8, v.pos.z, 26); if (meu) { ferir(16); tremor = 1; } }
      if (v.capota && Math.random() < 0.5) particulas.faiscas(v.pos.x + (Math.random() - 0.5) * 2, v.pos.y + 0.2, v.pos.z + (Math.random() - 0.5) * 2, 2);
      if (v.tombada && Math.hypot(v.vx, v.vz) > 3 && Math.random() < 0.5) particulas.faiscas(v.pos.x, v.pos.y + 0.1, v.pos.z, 0.5); // moto arrastando no asfalto
      if (meu && v.caiuEmpinando) { // empinou demais: a moto cai para trás
        v.caiuEmpinando = false; v.emp = 0; v.vemp = 0; v.vx *= 0.5; v.vz *= 0.5;
        jogarDaMoto(v, v.vx, v.vz, 6, -4.5); ferir(8); som.batida?.(7);
        mensagem('Empinou demais e caiu!');
        continue;
      }
      if (b > 1.6 && b <= 4 && meu) som.batida(Math.min(2.2, b * 0.55)); // encostãozinho: só um toque baixo
      if (!(b > 4)) continue;
      const [bx, bz] = v.pancada || v.contato || v.ponto(0, v.spec.meioComp * (v.ladoBatida || 1)), dj = Math.hypot(bx - camera.position.x, bz - camera.position.z);
      if (dj < 90) { particulas.faiscas(bx, v.pos.y + 0.6, bz, Math.min(12, b * 0.8)); if (b > 8 && !v.spec.montado) particulas.cacos(bx, v.pos.y + 0.75, bz, Math.min(30, b * 1.6)); if (b > 5) som.batida?.(b * Math.max(0.2, 1 - dj / 90)); }
      if (meu) tremor = Math.min(1, tremor + Math.max(0, b - 4) / 18);
      if (v.explodiu) continue;
      // bater em viatura com gente dentro: encostão não é nada, pancada forte é 1 estrela
      if (v.pol?.ativo && v.pol.dentro.length && emVeiculo && !meu && Math.hypot(emVeiculo.pos.x - bx, emVeiculo.pos.z - bz) < 6 && Math.hypot(...(emVeiculo.antes || [0, 0])) > 7 && b > 6) policia.crime(1, 'policial');
      if (b > 5 && v.tipo !== 'bicicleta') {
        if (v.tipo !== 'moto') v.amassar(bx, bz, Math.min(0.34, (b - 4) * 0.022));
        const x = b - 5; danificar(v, (0.025 * x * x + 0.25 * x) * (v.spec.caminhao ? 0.6 : 1), null, !meu && !!emVeiculo && Math.hypot(emVeiculo.pos.x - bx, emVeiculo.pos.z - bz) < 6);
      }
      if (meu && v.spec.montado && b > (v.tipo === 'moto' ? 9 : 6.5)) { // da moto você é jogado para a frente
        v.emp = 0; v.vemp = 0; const [ax, az] = v.antes || [v.vx, v.vz]; jogarDaMoto(v, ax * 0.62, az * 0.62, b, 5); ferir(Math.min(45, 4 + Math.max(0, b - 8) * 2.4));
      } else if (meu && !v.spec.montado && b > 17) ferir(Math.min(35, (b - 15) * 1.6)); // sem cinto...
    }
    // motorista do trânsito que levou pancada feia: o carro para e ele desce (bravo, se foi você)
    for (const v of veiculos) {
      const A = v.acidente; if (!A) continue; A.t += dt;
      if (v.explodiu || v.motorista) { v.acidente = null; continue; }
      if (!A.saiu) {
        if (v.npc && v.spec.montado) { A.saiu = true; derrubarDaMoto(v, A.f); }
        else if (!v.npc) A.saiu = true;
        else if (A.t > 1.8 && Math.hypot(v.vx, v.vz) < 0.6 && !v.capota) { A.saiu = true; v.alvoPorta = 1; v.fecharEm = 1.6; descerBravo(v, A); }
}
    }
    cuidarVagas(dt, jogador.pos.x, jogador.pos.z, emVeiculo);
    // cantar de pneu: freada, freio de mão, cavalo de pau, curva escorregando e arrancada
    { let f = 0; const v = emVeiculo; if (v && v.tipo !== 'bicicleta' && !v.explodiu && !taxi.viagem) {
      const a = Math.abs(v.vel), rua = distRua(v.pos.x, v.pos.z) < 0.4; if (a < 0.6) v.arr = 0; else if (ent.frente > 0.7 && v.vel > 0 && v.vel < 8) v.arr = (v.arr || 0) + dt;
      const mt = v.tipo === 'moto'; if (ent.frente < -0.1 && v.vel > (mt ? 11 : 6)) f = (mt ? 0.22 : 0.32) + (v.vel - 6) / 26; if (ent.pular && a > 3.5 && !mt) f = Math.max(f, 0.45 + a / 40);
      f = Math.max(f, (Math.abs(v.deriva) - 1.6) / 5, v.patina > 0.2 ? v.patina : 0); if (!v.spec.caminhao && !mt && ent.frente > 0.7 && v.vel > 0.6 && v.vel < 7 && v.arr < 0.75) f = Math.max(f, 0.34 * (1 - v.arr / 0.75));
      if (a > 9 && !v.spec.montado) f = Math.max(f, (v.lateral - 0.8) * 1.9); // curva no limite do pneu
      if (v.alt > 0.3 || v.noAr) f = 0; som.pneu(f, v.spec.caminhao ? 0.68 : v.tipo === 'moto' ? 1.16 : 1, rua ? 1 : 0.18);
      if (v.spec.caminhao && (v.velFr || 0) > 1.2 && a <= 1.2 && ent.frente <= 0) som.arFreio(); v.velFr = a;
      if (f > 0.4 && rua) { marcas(v, f); if (ent.frente < -0.1 && f > 0.6 && !v.spec.montado && Math.random() < 0.3) { const [x, z] = v.ponto(Math.random() < 0.5 ? -0.8 : 0.8, -v.spec.meioComp * 0.6); particulas.fumaca(x, v.pos.y, z); } } else marcas(null);
    } else { som.pneu(0); marcas(null); } }
    // fumaça de pneu na derrapagem e poeira fora do asfalto
    if (emVeiculo && emVeiculo.tipo === 'moto' && emVeiculo.patina > 0.25 && Math.random() < 0.8) { const [x, z] = emVeiculo.ponto(0, -0.75); particulas.fumaca(x, emVeiculo.pos.y, z); }
    if (emVeiculo && !emVeiculo.spec.montado && ((Math.abs(emVeiculo.deriva) > 2.5 && Math.abs(emVeiculo.vel) > 3) || (emVeiculo.patina > 0.25 && Math.random() < 0.25 + emVeiculo.patina * 0.6))) {
      for (const lx of [-0.8, 0.8]) { const [x, z] = emVeiculo.ponto(lx, -emVeiculo.spec.meioComp * 0.6); particulas.fumaca(x, emVeiculo.pos.y, z); }
    }
    if (emVeiculo && !emVeiculo.noAr && Math.abs(emVeiculo.vel) > 5 && distRua(emVeiculo.pos.x, emVeiculo.pos.z) > 0.5 && Math.random() < 0.7) {
      const [x, z] = emVeiculo.ponto(0, -emVeiculo.spec.meioComp);
      particulas.poeira(x, emVeiculo.pos.y, z, emVeiculo.spec.montado ? 0.7 : 1.2);
    }
    // veículos empurrados escorregam
    const andando = [];
    for (const v of veiculos) {
      if (v.solto && !v.motorista) v.deslizar(dt, veiculos);
      if (Math.hypot(v.vx, v.vz) > 1) andando.push(v);
    }
    // objetos e pessoas no caminho
    for (const v of andando) {
      for (const [cx, cz, cr] of v.circulos()) objetos.empurrar(cx, cz, v.vx, v.vz, cr);
    }
    if (!emVeiculo && jogador.velAtual > 1) {
      objetos.empurrar(jogador.pos.x, jogador.pos.z, Math.sin(jogador.giro) * jogador.velAtual * 0.6, Math.cos(jogador.giro) * jogador.velAtual * 0.6, 0.35, 0.5);
    }
    objetos.atualizar(dt, (x, y, z) => particulas.poeira(x, y, z, 0.6));
    pedestres.atropelar(andando);
    // carro do trânsito (ou jogado numa batida) acerta VOCÊ: a pé você voa; de moto ou de carro leva a pancada
    if (!fim && !missoes.dentro && !(tAtrop > 0) && saindo?.tipo !== 'voa') {
      const alvo = emVeiculo, jx = jogador.pos.x, jz = jogador.pos.z;
      for (const v of veiculos) {
        if (v === alvo || v.tipo === 'bicicleta' || Math.abs(v.pos.x - jx) > 9 || Math.abs(v.pos.z - jz) > 9) continue; const vx = v.ia ? Math.sin(v.ang) * v.vel : v.vx, vz = v.ia ? Math.cos(v.ang) * v.vel : v.vz, vel = Math.hypot(vx, vz); if (vel < 3.2) continue;
        if (!alvo) {
          if (entrada?.v === v || roubo || v.alt > 1.2) continue; const c = v.circulos().find(([a, b, r]) => Math.hypot(a - jx, b - jz) < r + 0.22); if (!c || (c[0] - jx) * vx + (c[1] - jz) * vz > 0) continue;
          tAtrop = 1.2; const lx = jx - c[0], lz = jz - c[1], L = Math.hypot(lx, lz) || 1; entrada = null; ferir(Math.min(70, 4 + vel * 3)); som.batida(4 + vel * 0.5); if (v.ia) v.ia.pausa = 3; particulas.ferida(jx, jogador.pos.y + 1, jz, vx / vel, vz / vel, Math.min(1, vel / 12));
          if (jogador.boneco3d?.rb && !fim) saindo = { tipo: 'voa', v, t: 0, vx: vx * 0.95 + lx / L * 1.5, vz: vz * 0.95 + lz / L * 1.5, vy: 2 + Math.min(3.5, vel * 0.22), y: 0.1, x: 0, gira: -(2.5 + vel * 0.18), rz: (Math.random() - 0.5) * 0.6, ang: Math.atan2(vx, vz) + Math.PI, toques: 0 };
          break;
        }
        const A = v.circulos(), B = alvo.circulos(); let q = null; for (const a of A) for (const b of B) if (!q && Math.hypot(a[0] - b[0], a[1] - b[1]) < a[2] + b[2] + 0.05) q = [a, b]; if (!q) continue;
        let nx = q[1][0] - q[0][0], nz = q[1][1] - q[0][1]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const vn = (vx - alvo.vx) * nx + (vz - alvo.vz) * nz; if (vn < 2.8) continue;
        const m1 = massa(alvo), m2 = massa(v), d = 1.2 * vn / (1 / m1 + 1 / m2) / m1; tAtrop = 0.7; alvo.apanhou(d, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, vx, vz); alvo.levar(nx * d, nz * d, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2); if (v.ia) v.ia.pausa = 3; break;
      }
    } if (tAtrop > 0) tAtrop -= dt;
    // carro em alta velocidade derruba ciclista
    for (const v of andando) {
      if (v.tipo === 'bicicleta' || (v !== emVeiculo && v.ia && v.npc && !v.pol && !(v.ia.fuga > 0))) continue; // o trânsito calmo ultrapassa, não atropela
      const vel = Math.hypot(v.vx, v.vz);
      if (vel < 3) continue;
      for (const c of ciclistas.lista) {
        if (c.caiu || Math.abs(c.m.position.x - v.pos.x) > 4 || Math.abs(c.m.position.z - v.pos.z) > 4) continue;
        if (v.circulos().some(([x, z, r]) => Math.hypot(c.m.position.x - x, c.m.position.z - z) < r + 0.5)) { ciclistas.derrubar(c, v.vx * 0.8, v.vz * 0.8, vel); }
      }
    }
    // acelerando há tempo e sem sair do lugar (enfiado num canto): o jogo solta o veículo na rua mais perto
    if (emVeiculo && !fim && !entrada && !saindo && Math.abs(ent.frente) > 0.4 && !ent.pular && Math.abs(emVeiculo.vel) < 1.5 && !emVeiculo.explodiu && !(emVeiculo.vida <= 0)) { const v = emVeiculo, P = preso; if (!P.t || Math.hypot(v.pos.x - P.x, v.pos.z - P.z) > 1.2) { P.t = 0.001; P.x = v.pos.x; P.z = v.pos.z; } else if ((P.t += dt) > 6 && (P.t > 14 || !v.livreEm(v.pos.x + Math.sin(v.ang) * 0.4 * Math.sign(ent.frente), v.pos.z + Math.cos(v.ang) * 0.4 * Math.sign(ent.frente), v.ang, []))) { P.t = 0; soltarPreso(v); } } else if (!emVeiculo || Math.abs(emVeiculo.vel) > 2) preso.t = 0;
    atualizarDanos(dt);
    { const c = emVeiculo ? emVeiculo.pos : jogador.pos; pedestres.atualizar(dt, relogio.elapsedTime, c.x, c.z, veiculos, emVeiculo || noBus ? null : jogador.pos); }
    policia.atualizar(dt); samu.atualizar(dt); missoes.atualizar(dt); missoes.noite.quadro(dt, jogador.pos.x, jogador.pos.z); taxi.atualizar(dt); document.body.classList.toggle('taxi-perto', !!taxi.aVista && !emVeiculo); gangues.atualizar(dt); if ((tZonas -= dt) < 0) { tZonas = 1; minimapa.definirZonas(gangues.zonas()); } seguirMochila();
    tempoDano += dt;
    if (tempoDano > 6 && vida < 100 && !fim) vida = Math.min(100, vida + dt * 5);
    particulas.atualizar(dt); sangue.atualizar(dt);
    gfx.atualizar(dt);

    for (const v of veiculos) { if (v.tPas > 0) v.tPas -= dt; if (v.partes?.descanso && Math.abs(v.pos.x - camera.position.x) < 60 && Math.abs(v.pos.z - camera.position.z) < 60) v.cuidarDescanso(dt, v === emVeiculo || !!v.npc || !!v.ia || !!v.pol || (entrada?.v === v && entrada.fase === 'monta')); }
    const obst = veiculos.filter((v) => !(v.tombada && v.spec.montado && v.tipo === 'bicicleta')).map((v) => v.pos); // bicicleta caída não para o trânsito
    obst.push(jogador.pos);
    for (const q of pedestres.lista) if (!q.removido && (!q.morto || q.estado !== 'caido')) obst.push(q.pos); // quem atravessa a rua andando também: o carro espera passar
    for (const c of ciclistas.lista) if (!c.caiu) { c.m.position.bici = true; obst.push(c.m.position); }
    // interior dos carros (volante, painel, bancos) só de perto
    // (e o carro inteiro vira uma malha simples quando está longe)
    if ((tViz += dt) > 0.12) { // motor dos dois veículos do trânsito mais perto
      tViz = 0; const viz = []; for (const v of veiculos) if (v !== emVeiculo && v.ia && !v.explodiu && v.tipo !== 'bicicleta') { const d = Math.hypot(v.pos.x - camera.position.x, v.pos.z - camera.position.z); if (d < 45) viz.push({ tipo: v.tipo, estilo: v.estilo, d, vel: Math.abs(v.vel) }); }
      viz.sort((a, b) => a.d - b.d); som.vizinhos(viz);
    }
    if ((tInterior += dt) > 0.2) {
      tInterior = 0; const cx = camera.position.x, cz = camera.position.z, q = gfx.qualidade;
      const [rp, rf, rs] = q === 'leve' ? [26, 220, 50] : q === 'ultra' ? [80, 480, 110] : [45, 350, 80];
      for (const v of veiculos) v.detalhe(cx, cz, v === emVeiculo ? 1e4 : rp, rf, rs);
      detalheDoChao(cx, cz, q === 'leve' ? 0.7 : 1); detalheDoMato(cx, cz, q === 'leve' ? 60 : 130);
    }
    atualizarTransito(dt, obst, camera.position.x, camera.position.z, (v) => {
      const d = Math.hypot(v.pos.x - jogador.pos.x, v.pos.z - jogador.pos.z);
      if (d < 25) som.buzina(v.tipo);
    });
    atualizarTrava(dt);
    ajudaMira(dt);
    // tiro (depois da câmera estar no lugar)
    posicionarCamera(dt); const armaV = mirarNoVeiculo();
    const querAtirar = !fim && !jogador.manobra && !jogador.nadando && !noBus && !roda.aberta && (!emVeiculo || armaV) && !roubo && !entrada && !voadora && !saindo && !missoes.dentro && !missoes.painelAberto && (ctl.mouseTiro || ctl.teclas.has('KeyF') || ctl.botoes?.tiro);
    if (querAtirar && arma.estado.armado && arma.arma.tipo !== 'corpo') tiroT = 1.6; // atirou: levanta a arma e fica mirando um pouco
    arma.atualizar(dt, querAtirar, {
      camera, pedestres, ciclistas, veiculos, objetos, particulas, sangue, som, distJogador: distCam, danificar, mira: armaV ? miraTiro : null,
      alvoTrava: trava.alvo?.tipo === 'p' ? trava.alvo.o : null,
      aoAcertar(morto, cabeca) { som.acerto?.(!!cabeca); // marquinha na mira: branca no acerto, vermelha quando derruba de vez
        const m = $('marca'); m.classList.remove('acerto', 'abate'); void m.offsetWidth; m.classList.add(morto ? 'abate' : 'acerto');
      },
      aoAtirar: (a) => {
        tremor = Math.min(1, tremor + (a.tipo === 'longa' ? 0.2 : 0.12)); policia.crime(0.34, 'tiro');
        // coice na câmera: a mira sobe um pouquinho
        const kick = (a.sobe || 0.012) * (arma.estado.ads ? 0.8 : 1) * (1 - 0.3 * (jogador.abaixoK || 0)) * (1 + 0.25 * Math.min(1, arma.estado.calor || 0)); voltaMira += kick * (a.cad < 0.15 ? 0.45 : 0.8); chute.y += kick; chute.x += (Math.random() - 0.5) * kick * 2 * (a.lado || 0.5); chute.t = 0.055; if (arma.estado.ads && camera.fov > 20) { camera.fov += a.coice * 0.9; camera.updateProjectionMatrix(); }
      },
    });
    const a = arma.arma;
    $('municao').textContent = a.tipo === 'corpo' ? a.nome.toUpperCase() : arma.estado.recarga > 0 && !arma.arma.umPorUm ? 'RECARREGANDO...' : a.nome.toUpperCase() + ' · ' + arma.estado.balas + '/' + a.pente;

    uTempo.value = relogio.elapsedTime; vento(relogio.elapsedTime);
    // moradores sentados nas cadeiras da calçada (só perto do jogador, para não pesar)
    if (RB.pronto && USAR3D.ligado && !window.__semSent && !(gfx.celular && gfx.qualidade === 'leve')) {
      if ((sentT -= dt) <= 0) {
        sentT = 0.5;
        const px = jogador.pos.x, pz = jogador.pos.z;
        const perto = ASSENTOS.map((a, i) => [i, (a.x - px) ** 2 + (a.z - pz) ** 2]).filter(([, d]) => d < 55 * 55).sort((a, b) => a[1] - b[1]).slice(0, 4).map(([i]) => i);
        for (const s of sentados) if (!perto.includes(s.i)) { cena.remove(s.p.grupo); s.fora = true; }
        for (let k = sentados.length - 1; k >= 0; k--) if (sentados[k].fora) sentados.splice(k, 1);
        // cria no máximo um por vez (espalha o custo, sem engasgo)
        const novo = perto.find((i) => !sentados.some((s) => s.i === i) && (i * 7919) % 3 !== 0);
        if (novo !== undefined) {
          const a = ASSENTOS[novo], p = criarPessoaRB({ r: Math.random });
          p.grupo.position.set(a.x, a.y, a.z); p.grupo.rotation.y = a.ry; p.grupo.traverse((m) => { if (m.isMesh) m.castShadow = false; }); cena.add(p.grupo); sentados.push({ i: novo, p, acc: 1 });
        }
      }
      // sentado quase não se mexe: a pose é atualizada só 4 vezes por segundo
      for (const s of sentados) { s.acc += dt; if (s.acc > 0.25) { s.p.anim.fixar('Sit'); s.p.anim.atualizar(Math.min(s.acc, 0.5), 6); s.acc = 0; } }
    }
    // o mapa abre por partes: completo perto, simples longe
    if ((lodT -= dt) <= 0) {
      lodT = 0.2;
      mundo.decidir(camera.position.x, camera.position.z, raios()); fatiasPerto(camera.position.x, camera.position.z, window.__semCorte ? 1e9 : gfx.celular ? 850 : 1150);
    }
    camera.updateMatrixWorld(); mundo.olhar(camera, dt);
    mundo.trabalhar(window.__obraMs || (gfx.celular ? 2.5 : 4));
    // ---------- dia e noite ----------
    hora = (hora + dt / 120) % 24; // relógio de jogo, igual ao GTA: 1 minuto do jogo = 2 segundos (um dia inteiro em 48 minutos)
    gfx.definirHora(hora);
    $('hora').textContent = relogioTxt();
    atualizarLuzes(dt);

    sol.position.copy(alvoCam).addScaledVector(dirSol, 220);
    sol.target.position.copy(alvoCam);
    ceu.position.copy(camera.position);
    seguirHorizonte(camera);
    atualizarRio(dt);
    ciclistas.atualizar(dt, camera.position.x, camera.position.z, veiculos); faxina(dt);
    atualizarRelogio(dt, hora); semaforos.atualizar(dt);

    // HUD
    const nv = policia.nivel;
    if (nv !== hudNivel) { hudNivel = nv; estrelasEl.forEach((el, i) => el.classList.toggle('on', i < nv)); }
    $('estrelas').classList.toggle('pisca', policia.fugindo);
    const vi = Math.round(vida);
    if (vi !== hudVida) { hudVida = vi; $('vida').firstChild.style.width = vi + '%'; $('vida').classList.toggle('baixa', vi < 35); }
    const op = parseFloat($('dano').style.opacity || 0);
    if (op > 0) $('dano').style.opacity = Math.max(0, op - dt * 1.5);
    const b = missoes.dentro ? missoes.dentro.q.nome : bairroEm(jogador.pos.x, jogador.pos.z);
    if (b !== bairroAtual) { bairroAtual = b; mostrarBairro(b); }
    if (tempoAviso > 0) { tempoAviso -= dt; if (tempoAviso <= 0) { $('aviso').classList.remove('mostra'); $('aviso').classList.add('some'); } }
    if (tempoMsg > 0) { tempoMsg -= dt; if (tempoMsg <= 0) $('msg').classList.remove('ve'); }
    if (emVeiculo) {
      $('velocimetro').classList.add('ve');
      $('kmh').textContent = Math.round(Math.abs(emVeiculo.vel) * 3.6);
      $('tipo-veiculo').textContent = emVeiculo.spec.nome;
      $('dica').classList.remove('ve');
      document.body.classList.add('dirigindo'); document.body.classList.toggle('de-moto', emVeiculo.tipo === 'moto'); document.body.classList.toggle('bus-parado', !!emVeiculo.spec.onibus && Math.abs(emVeiculo.vel) < 0.8);
    } else {
      document.body.classList.remove('bus-parado'); $('velocimetro').classList.remove('ve');
      document.body.classList.remove('dirigindo');
      const tx = noBus ? null : taxi.pronto(), v = tx ? { spec: { nome: 'táxi (passageiro)' } } : noBus ? null : maisPerto() || (ciclistaPerto() ? { spec: { montado: true, nome: 'Bicicleta (roubar)' } } : null);
      const voa = !v && !voadora && !entrada && querVoar();
      if (voa) {
        $('dica-txt').textContent = 'voadora!'; $('dica-tecla').textContent = ctl.botoes ? '△' : 'E'; $('dica').classList.add('ve');
      } else if (v) {
        $('dica-txt').textContent = (v.spec.montado ? 'subir na ' : 'entrar no ') + v.spec.nome.toLowerCase();
        $('dica-tecla').textContent = ctl.botoes ? '△' : 'E';
        $('dica').classList.add('ve');
      } else { const g = noBus ? null : gangues.alvoConversa(); if (g) { $('dica-txt').textContent = g.modo === 'segue' ? 'liberar parceiros' : 'chamar parceiro'; $('dica-tecla').textContent = ctl.botoes ? '△' : 'E'; } $('dica').classList.toggle('ve', !!g); }
      document.body.classList.toggle('perto-veiculo', !!v);
    }
    if (destino) {
      tempoRota -= dt;
      if (tempoRota <= 0 && !missoes.dentro) { rotaAtual = rota(jogador.pos.x, jogador.pos.z, destino[0], destino[1]); tempoRota = 0.7; }
      else if (rotaAtual) rotaAtual[0] = [jogador.pos.x, jogador.pos.z];
      const d = Math.hypot(destino[0] - jogador.pos.x, destino[1] - jogador.pos.z);
      $('destino-txt').textContent = d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
      anel.rotation.y += dt;
      if (d < 7 && !destinoMissao) { marcarDestino(null); mensagem('Você chegou ao destino!'); }
    }
    atualizarLuzUnica(); amigos?.passo(dtReal);
    const pm = missoes.mapaPos(); minimapa.desenhar(pm ? pm[0] : jogador.pos.x, pm ? pm[1] : jogador.pos.z, ctl.yaw, emVeiculo ? emVeiculo.ang : jogador.giro, rotaAtual, destino, [...policia.pontosMapa(), ...gangues.pontosMapa(), ...(amigos?.pontos() || [])], policia.radar());
    gfx.desenhar();
  };

  // ferramenta de teste: teleporta e desenha um quadro
  window.jogo = {
    _lojas: () => ({ LOJAS_REAIS, FORA, SOBROU, NAO_COUBE_Q, NAO_COUBE_P }),
    ir(x, z, yaw, pitch, dist, giro) {
      if (noBus) { emVeiculo = noBus.v; noBus = null; primeira.sair(); } if (emVeiculo) sair(true); saindo = entrada = null;
      if (giro !== undefined) { jogador.giro = giro; }
      jogador.pos.set(x, chao(x, z).h, z); if (yaw !== undefined) ctl.yaw = yaw;
      if (pitch !== undefined) ctl.pitch = pitch; if (dist !== undefined) ctl.dist = dist;
      distCam = ctl.dist; focoIni = false; lodT = 0; quadro(0.016); lodT = 0;
    },
    entrar() { const v = maisPerto(); if (v) entrar(v); return !!v; },
    tecla(code, on) { if (on) ctl.teclas.add(code); else ctl.teclas.delete(code); },
    ads(on) { ctl.ads = on; },
    _jog() { return jogador; }, _arma: () => arma,
    _cic() { return ciclistas; },
    _info() { const i = renderer.info.render; return { progs: renderer.info.programs?.length, geos: renderer.info.memory.geometries, texs: renderer.info.memory.textures, tri: i.triangles, calls: i.calls, falta: mundo.falta, pecas: mundo.total }; },
    _casas() { return CASAS; },
    _verCasa(i, dist = 7, alt = 1.7, lado = 0.35) { const c = CASAS[i]; const fx = Math.sin(c.ry), fz = Math.cos(c.ry); const px = c.cx + fx * (c.d / 2 + dist) + Math.cos(c.ry) * lado * dist, pz = c.cz + fz * (c.d / 2 + dist) - Math.sin(c.ry) * lado * dist; jogador.pos.set(px, c.y0 + 0.2, pz); for (let k = 0; k < 6; k++) quadro(1 / 30); camera.position.set(px, c.y0 + alt, pz); camera.lookAt(c.cx + fx * c.d / 2, c.y0 + 2.2, c.cz + fz * c.d / 2); gfx.desenhar(); return [c.cx, c.cz, c.comercio]; },
    _vei() { return emVeiculo; },
    _veics() { return veiculos; }, _entrada: () => entrada, _saindo: () => saindo, _roubo: () => roubo, _mis: () => missoes, _mundo: () => mundo, _tudoPronto() { lodT = 0; mundo.decidir(camera.position.x, camera.position.z, raios()); mundo.agora(1e6, true); mundo.decidir(camera.position.x, camera.position.z, raios()); }, _gan: () => gangues, _pol: () => policia, _sair: (f) => sair(f), _voadora: () => voadora, _alvoVoa: () => alvoVoadora(),
    _sync() { const gl = renderer.getContext(), px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px[0]; }, // (teste) espera a placa de vídeo terminar
    _fotoEm(x, y, z, tx, ty, tz) { camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); gfx.desenhar(); },
    // (teste) névoa mais fraca para as fotos aéreas e sem cortar o que está longe
    _aereo(lig = true) { cena.fog.density = lig ? 0.0004 : 0.0017; window.__semCorte = lig; lodT = 0; quadro(0.016); },
    _tris() { let t = 0, n = 0; cena.traverse((o) => { if (o.isMesh && o.visible) { n++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return { tri: Math.round(t), malhas: n }; },
    _foto(dx, dy, dz) { const p = jogador.pos; camera.position.set(p.x + dx, p.y + dy, p.z + dz); camera.lookAt(p.x, p.y + 1.1, p.z); gfx.desenhar(); },
    _dest: () => destino, _chao: chao, _bate: bate, destino(x, z) { marcarDestino([x, z]); },
    hora(h) { hora = h; },
    derrubarCiclista() {
      const c = ciclistas.lista.find((k) => !k.caiu);
      jogador.pos.set(c.m.position.x + 3, chao(c.m.position.x + 3, c.m.position.z).h, c.m.position.z);
      ciclistas.derrubar(c, 3, 0);
      for (let i = 0; i < 20; i++) quadro(0.033);
      return { bike: !!c.bike, pessoas: pedestres.lista.length, perto: !!maisPerto() };
    },
    arma(i) { return arma.escolher(i); },
    explodirPerto() { const v = veiculos.find((k) => !k.explodiu && k.tipo === 'carro' && Math.hypot(k.pos.x - jogador.pos.x, k.pos.z - jogador.pos.z) < 40); if (v) explodir(v); return !!v; },
    // teste: posição ao lado de um carro do trânsito com motorista
    carroIA() {
      const v = veiculos.find((k) => k.npc && k.tipo === 'carro' && k.ia);
      if (!v) return null;
      v.ia.pausa = 20;
      const [x, z] = v.ponto(2.2, 0.2);
      return [x, z, v.ang - Math.PI / 2];
    },
    mapa(a) { abrirMapa(a); },
    estado() {
      return { emVeiculo: emVeiculo && emVeiculo.tipo, vel: emVeiculo && emVeiculo.vel, x: jogador.pos.x, z: jogador.pos.z, vida, nivel: policia.nivel, fim: fim && fim.tipo,
        viaturas: policia.viaturas.map((v) => ({ x: +v.pos.x.toFixed(1), z: +v.pos.z.toFixed(1), vel: +v.vel.toFixed(1), d: +Math.hypot(v.pos.x - jogador.pos.x, v.pos.z - jogador.pos.z).toFixed(1), dentro: v.pol.dentro.length, fora: v.pol.fora.length, ativo: v.pol.ativo })),
        bravos: pedestres.lista.filter((q) => q.hostil && !q.removido).map((q) => ({ estado: q.estado, d: +Math.hypot(q.pos.x - jogador.pos.x, q.pos.z - jogador.pos.z).toFixed(1), policial: !!q.policial, dono: !!q.dono })) };
    },
    procurado(n) { policia.definirNivel(n); },
    _pol: () => policia, _samu: () => samu, _som: () => som, _ped: () => pedestres, _ctl: () => ctl,
    roda(a) { if (a) abrirRoda(); else fecharRoda(true); },
    amassarPerto() { const v = veiculos.filter((k) => k.tipo === 'carro').sort((a, b) => a.pos.distanceTo(jogador.pos) - b.pos.distanceTo(jogador.pos))[0]; for (let i = 0; i < 4; i++) { const [x, z] = v.ponto(0.4 * (i - 1.5), v.spec.meioComp); v.amassar(x, z, 0.22); } return [v.pos.x, v.pos.z, v.ang]; },
    rodaMira(dx, dy) { ctl.rodaDx = dx; ctl.rodaDy = dy; },
    ferir(d) { ferir(d); },
    roubar() { const v = maisPerto(); if (v && v.npc) { comecarRoubo(v); return true; } return false; },
    parar() { renderer.setAnimationLoop(null); },
    quadro,
  };

  gfx.definirHora(hora, { lampada: materiais.lampada, vidro: materiais.vidro });
  $('bt-visao').addEventListener('click', () => ctl.acoes.add('KeyV'));
  $('bt-hora')?.addEventListener('click', () => ctl.acoes.add('BotaoHora'));
  $('armas').innerHTML = ARMAS.map((a, i) => `<span data-i="${i}"><b>${i + 1}</b>${a.nome}</span>`).join('');
  $('armas').querySelectorAll('span').forEach((el) => el.addEventListener('click', () => mensagem(arma.escolher(+el.dataset.i))));
  // ---------- roda de armas ----------
  const ICONES = {
    soco: '<svg viewBox="0 0 100 40"><rect x="32" y="6" width="36" height="28" rx="9"/><rect x="26" y="14" width="10" height="16" rx="4"/></svg>',
    taco: '<svg viewBox="0 0 100 40"><path d="M6 31 L88 5 Q96 4 95 11 L12 37 Q5 38 6 31Z"/></svg>',
    facao: '<svg viewBox="0 0 100 40"><path d="M4 24h22v-5h4v12h-4v-4H4zM30 18 Q62 12 96 8 Q93 24 60 27 L30 28z"/></svg>',
    pistola: '<svg viewBox="0 0 100 40"><path d="M22 8h58v11H48l-6 19H29l5-19H22z"/></svg>',
    revolver: '<svg viewBox="0 0 100 40"><path d="M14 9h66v7H50v6H38l-5 16H21l6-16h-5v-6h-8z"/></svg>',
    escopeta: '<svg viewBox="0 0 100 40"><path d="M3 11h92v7H42l-11 15H8l9-15H3z"/></svg>',
    sub: '<svg viewBox="0 0 100 40"><path d="M14 9h64v10H56v15h-8V19H38l-6 15H22l6-15h-14z"/></svg>',
    fuzil: '<svg viewBox="0 0 100 40"><path d="M2 12h94v6H64l5 15h-8l-6-15H36l-9 13H7l11-13H2z"/></svg>',
    sniper: '<svg viewBox="0 0 100 40"><path d="M1 15h97v5H36l-10 13H6l11-13H1zM38 5h26v7H38z"/></svg>',
  };
  const anelRoda = $('roda-anel');
  const fatias = ARMAS.map((a, i) => {
    const el = document.createElement('div');
    const ang = -Math.PI / 2 + i * Math.PI * 2 / ARMAS.length;
    el.className = 'fatia';
    el.style.left = (50 + Math.cos(ang) * 38) + '%'; el.style.top = (50 + Math.sin(ang) * 38) + '%';
    el.innerHTML = ICONES[a.id] + a.nome + '<small>' + (a.pente ? a.pente + ' tiros' : 'corpo a corpo') + '</small>';
    el.addEventListener('pointerenter', () => { if (!ctl.travado) { roda.sel = i; desenharRoda(); } });
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); roda.sel = i; fecharRoda(true); });
    anelRoda.appendChild(el);
    return el;
  });
  $('roda-centro').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); roda.sel = -2; fecharRoda(true); });
  $('roda').addEventListener('pointerdown', (e) => { if (e.target === $('roda')) fecharRoda(false); });
  $('roda').style.display = '';
  setTimeout(() => $('ajuda')?.classList.add('some'), 25000); // a ajuda some depois de um tempo
  if (erro3d) setTimeout(() => mensagem('Bonecos 3D não carregaram (' + erro3d.message + '). Usando os simples.'), 1500);
  // abre só a parte da cidade em volta do jogador; o resto abre andando
  status('Abrindo o mapa em volta de você...', 95); await pausa();
  { const V = pegarVolta(); if (V) { jogador.pos.set(V.x, chao(V.x, V.z).h, V.z); ctl.yaw = V.yaw; if (Number.isFinite(V.hora)) hora = V.hora; setTimeout(() => mensagem('Você voltou de onde estava'), 1200); } }
  amigos = criarAmigos({ cena, camera, jogador, veiculos, arma, som, chao, leve: gfx.qualidade === 'leve', veiculo: () => emVeiculo || noBus?.v || null, porta: () => missoes.mapaPos(), caido: () => !!fim && fim.tipo === 'morreu', hora: () => hora, porHora: (h) => { hora = h; },
    soltar: () => { ctl.teclas.clear(); if (document.pointerLockElement) document.exitPointerLock?.(); }, marcar: (p) => marcarDestino(p),
    irAte: (x, z) => { // aparece do lado do amigo
      if (missoes.dentro || missoes.corte || fim || roubo || entrada || saindo || noBus || taxi.viagem) return 'Agora não dá. Termine o que está fazendo'; if (policia.nivel) return 'Com a polícia atrás não dá';
      for (let k = 0; k < 48; k++) { const a = k * 2.4, d = 2.2 + k * 0.22, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (!chao(px, pz).ok || bate(px, pz, 0.5) || foraDoMundo(px, pz) || jogador.extraBate(px, pz)) continue; window.jogo.ir(px, pz, Math.atan2(px - x, pz - z), 0.2, 5, Math.atan2(x - px, z - pz)); return null; }
      return 'Não achei lugar livre perto dele'; } });
  window.jogo._ami = () => amigos;
  window.__fatias = fatiar(cena);
  mundo.decidir(jogador.pos.x, jogador.pos.z, raios()); const F0 = mundo.falta || 1; while (mundo.falta) { carga?.vai(95 + 4 * (1 - mundo.falta / F0)); for (let i = 0, t = performance.now(); i < 99 && performance.now() - t < 40; i++) mundo.trabalhar(20); await pausa(); }
  carga?.fim();
  // prepara os materiais da "outra metade do dia" com o jogo já rodando, para não engasgar quando anoitecer
  setTimeout(() => { const v = gNoite.visible; gNoite.visible = !v; try { renderer.compile(cena, camera); } catch (e) { /* ok */ } gNoite.visible = v; }, 5000);
  // escala dinâmica: mede o tempo real do quadro e baixa a resolução se estiver travando
  // números sempre inteiros: se alguma conta estragar a posição, volta para a última boa (antes disso a tela apagava)
  let bom = null; const certo = (...n) => n.every(Number.isFinite), conferirNumeros = () => {
    const J = jogador.pos, v = emVeiculo; if (v && !certo(v.pos.x, v.pos.y, v.pos.z, v.ang, v.vx, v.vz, v.vel)) { socorro.anotar(new Error('posição estragada do veículo ' + v.tipo)); if (bom) { v.pos.set(bom.x, chao(bom.x, bom.z).h, bom.z); v.ang = bom.a; } v.vx = v.vz = v.vel = v.w = 0; v.alt = v.valt = 0; }
    if (!certo(J.x, J.y, J.z, jogador.giro) && !v) { socorro.anotar(new Error('posição estragada do jogador')); if (bom) J.set(bom.x, chao(bom.x, bom.z).h, bom.z); jogador.giro = bom?.a || 0; } if (!certo(ctl.yaw, ctl.pitch)) { ctl.yaw = 0; ctl.pitch = 0.2; }
    if ((v || J) && !missoes.dentro) { const p = v ? v.pos : J; if (certo(p.x, p.z)) bom = { x: p.x, z: p.z, a: v ? v.ang : jogador.giro }; }
  };
  const socorro = criarSocorro({ tela: renderer.domElement, desenhar: () => gfx.desenhar(),
    ondeEstou: () => { const p = emVeiculo?.pos || jogador.pos, d = missoes.dentro?.q.porta; return { x: d ? d[0] : p.x, z: d ? d[1] : p.z, yaw: ctl.yaw, hora, veiculo: emVeiculo?.tipo || null, vel: emVeiculo ? +(emVeiculo.vel || 0).toFixed(1) : 0, missao: document.body.classList.contains('emMissao') ? $('missao').textContent.trim().slice(0, 80) : null, grafico: gfx.qualidade, parte: document.querySelector('#topo small')?.textContent || '' }; },
    passos: [() => missoes.parar(), () => { roubo = entrada = saindo = voadora = null; if (emVeiculo) sair(true); }, () => { const [x, z] = [bom?.x ?? 0, bom?.z ?? 0], p = sortearPontoDeRua(x, z, 6, 60); jogador.pos.set(p ? p.x : x, 0, p ? p.z : z); jogador.pos.y = chao(jogador.pos.x, jogador.pos.z).h; }],
    refazer: () => { gfx.refazer(); mundo.refazer(); gfx.definirHora(hora); mundo.decidir(jogador.pos.x, jogador.pos.z, raios()); } });
  addEventListener('error', (e) => { if (e.error) socorro.anotar(e.error); }); addEventListener('unhandledrejection', (e) => socorro.anotar(e.reason)); window.jogo.socorro = socorro;
  let medT = 0, medN = 0, medAnt = performance.now();
  const laco = () => {
    const agora = performance.now(); medT += agora - medAnt; medAnt = agora; medN++;
    if (medT > 1000) { if (!document.hidden) gfx.ajustarEscala(medT / medN); medT = 0; medN = 0; }
    const dt = Math.min(0.05, relogio.getDelta()); if (socorro.perdida) return;
    try { conferirNumeros(); quadro(dt); socorro.bom(); } catch (e) { socorro.falhou(e); }
  };
  renderer.setAnimationLoop(laco); window.jogo.seguir = () => renderer.setAnimationLoop(laco);
}

const comecar = (dados) => iniciar(dados || {}).catch((e) => {
  $('carregando-txt').textContent = 'Erro ao carregar: ' + e.message;
  console.error(e);
});
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(comecar); else comecar(hot?.data ?? {});
