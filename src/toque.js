// Controle de celular estilo videogame:
// esquerda = joystick (bolinha que arrasta) · direita = △ ✕ □ ○
//
// A pé:      ✕ correr (tocar várias vezes, como no San Andreas) · □ pular · △ entrar no veículo · ○ câmera para trás
// Dirigindo: ✕ acelerar · □ frear/ré · ○ freio de mão · △ sair · botão pequeno = buzina
// ARMA saca/guarda a pistola · TIRO atira no centro da mira

export function ehCelular() {
  return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
}

export function criarControleToque(ctl, som) {
  const $ = (id) => document.getElementById(id);
  document.body.classList.add('toque');
  ctl.botoes = { x: false, q: false, t: false, o: false, arma: false, tiro: false, mira: false };

  // ---------- Joystick ----------
  const zona = $('joy-zona'), base = $('joy-base'), bola = $('joy-bola');
  let dedo = null, cx = 0, cy = 0;
  const RAIO = 55;
  const posicionarBase = (x, y) => {
    cx = x; cy = y;
    base.style.left = x + 'px'; base.style.top = y + 'px';
  };
  const voltarBase = () => {
    const r = zona.getBoundingClientRect();
    posicionarBase(r.left + Math.min(130, r.width * 0.42), r.bottom - Math.min(120, r.height * 0.36));
    bola.style.transform = 'translate(-50%,-50%)';
    base.classList.remove('ativo');
  };
  voltarBase();
  addEventListener('resize', () => { if (dedo === null) voltarBase(); });

  zona.addEventListener('pointerdown', (e) => {
    if (dedo !== null) return;
    e.preventDefault();
    som.iniciar();
    dedo = e.pointerId;
    try { zona.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    posicionarBase(e.clientX, e.clientY); // a bolinha aparece onde o dedo encostar
    base.classList.add('ativo');
  });
  zona.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dedo) return;
    e.preventDefault();
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > RAIO) { dx *= RAIO / d; dy *= RAIO / d; }
    bola.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    ctl.joy.x = dx / RAIO;
    ctl.joy.y = dy / RAIO;
  });
  const soltar = (e) => {
    if (e.pointerId !== dedo) return;
    dedo = null;
    ctl.joy.x = ctl.joy.y = 0;
    voltarBase();
  };
  zona.addEventListener('pointerup', soltar);
  zona.addEventListener('pointercancel', soltar);

  // ---------- Botões △ ✕ □ ○ ----------
  const botao = (id, chave, aoApertar) => {
    const el = $(id);
    const solta = () => { ctl.botoes[chave] = false; el.classList.remove('apertado'); };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      som.iniciar();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
      ctl.botoes[chave] = true;
      el.classList.add('apertado');
      aoApertar?.();
      navigator.vibrate?.(12);
    });
    el.addEventListener('pointerup', solta);
    el.addEventListener('pointercancel', solta);
    el.addEventListener('lostpointercapture', solta);
  };
  botao('bt-triangulo', 't', () => ctl.acoes.add('KeyE'));
  botao('bt-x', 'x', () => { if (!ctl.dirigindo) ctl.sprint = Math.min(1, (ctl.sprint || 0) + 0.3); });
  botao('bt-quadrado', 'q');
  botao('bt-bola', 'o', () => { if (!ctl.dirigindo) ctl.acoes.add('CameraAtras'); });
  botao('bt-arma', 'arma', () => ctl.acoes.add('RodaToque'));
  botao('bt-tiro', 'tiro');
  $('municao').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ctl.acoes.add('KeyR'); }); botao('bt-abaixa', 'abaixa', () => ctl.acoes.add('KeyX'));
  botao('bt-mira', 'mira', () => ctl.acoes.add('Trava')); // toque: trava no alvo (sem ninguém perto, mira de perto)
  $('bt-buzina').addEventListener('pointerdown', (e) => { e.preventDefault(); som.iniciar(); ctl.botoes.h = true; ctl.acoes.add('KeyH'); }); for (const q of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) $('bt-buzina').addEventListener(q, () => { ctl.botoes.h = false; });
  $('bt-assobio').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); som.iniciar(); ctl.acoes.add('KeyH'); });
  $('bt-corredor').addEventListener('pointerdown', (e) => { e.preventDefault(); ctl.acoes.add('KeyC'); });

  // ---------- Tela cheia + celular deitado ----------
  $('bt-tela').addEventListener('click', async () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement) await (el.requestFullscreen?.() || el.webkitRequestFullscreen?.());
      await screen.orientation?.lock?.('landscape');
    } catch (err) { /* o navegador não deixou: tudo bem, é só deitar o celular */ }
  });
  const conferirPosicao = () => {
    if (document.activeElement?.tagName === 'INPUT') return; // o teclado aberto encolhe a tela: não é o celular que virou
    const empe = innerHeight > innerWidth * 1.05;
    document.body.classList.toggle('em-pe', empe && !ctl.ignorarEmPe);
  };
  $('bt-assim').addEventListener('click', () => { ctl.ignorarEmPe = true; conferirPosicao(); });
  addEventListener('resize', conferirPosicao);
  screen.orientation?.addEventListener?.('change', () => setTimeout(conferirPosicao, 150));
  conferirPosicao();
}
