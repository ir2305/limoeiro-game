// Botão de virar a tela (Parte 72): para celular que não deita sozinho (sensor quebrado ou giro travado).
// O celular continua achando que está em pé; quem deita é o jogo. O resto do código não precisa saber: aqui se corrige
// o tamanho da tela, o lugar do dedo e a medida dos botões.
const CH = 'limoeiro-virar', real = (n) => { const d = Object.getOwnPropertyDescriptor(window, n); return () => d.get.call(window); };
let W = null, H = null, quer = false; export const VIRADA = { on: false };
try { W = real('innerWidth'); H = real('innerHeight'); } catch (e) { /* navegador diferente: fica sem o botão */ }
try { quer = localStorage.getItem(CH) === '1'; } catch (e) { /* sem armazenamento */ }

if (W) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => (VIRADA.on ? H() : W()) });
  Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => (VIRADA.on ? W() : H()) });
  // dedo em (sx, sy) no vidro = (sy, largura - sx) no jogo deitado
  for (const T of [window.MouseEvent, window.PointerEvent, window.Touch]) {
    const P = T?.prototype, dx = P && Object.getOwnPropertyDescriptor(P, 'clientX'), dy = P && Object.getOwnPropertyDescriptor(P, 'clientY'); if (!dx?.get || !dy?.get) continue;
    Object.defineProperty(P, 'clientX', { configurable: true, enumerable: true, get() { return VIRADA.on ? dy.get.call(this) : dx.get.call(this); } });
    Object.defineProperty(P, 'clientY', { configurable: true, enumerable: true, get() { return VIRADA.on ? W() - dx.get.call(this) : dy.get.call(this); } });
  }
  const medir = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () { const r = medir.call(this); return VIRADA.on ? new DOMRect(r.top, W() - r.right, r.height, r.width) : r; };
}

function aplicar() {
  if (!W || (VIRADA.on && document.activeElement?.tagName === 'INPUT')) return; const w = W(), h = H(), on = quer && h > w * 1.05, b = document.body, d = document.documentElement; VIRADA.on = on;
  d.classList.toggle('virado', on); b.classList.toggle('retrato', !on && h > w); // "retrato" = o jogo está em pé de verdade
  if (on) { b.style.width = h + 'px'; b.style.height = w + 'px'; b.style.transform = `translateX(${w}px) rotate(90deg)`; } else b.style.width = b.style.height = b.style.transform = '';
  const t = document.getElementById('bt-virar'); if (t) { t.textContent = on ? 'DESVIRAR' : 'VIRAR TELA'; t.classList.toggle('some', !on && h <= w * 1.05); }
}
const pedir = (v) => { quer = v; try { localStorage.setItem(CH, v ? '1' : '0'); } catch (e) { /* ok */ } aplicar(); dispatchEvent(new Event('resize')); };
addEventListener('resize', aplicar); // é o primeiro a ouvir: quando os outros perguntam o tamanho, já está certo
document.getElementById('bt-virar')?.addEventListener('click', () => pedir(!VIRADA.on));
document.getElementById('bt-deitar')?.addEventListener('click', () => pedir(true));
aplicar();
