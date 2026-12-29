/**
 * Анимация монет для карточки «Бонусы». Без библиотек.
 *
 *   import { mountBonusCoins } from './bonus-coins.js';
 *   const coins = await mountBonusCoins(card, { sum: sumEl, from: 1000, to: 1200, intro: true });
 *
 * Описание — README.md рядом.
 */
import { createCoins } from './coins3d.js';
import { LAYERS, POSES } from './coins-data.js';

/** Тайминги, мс */
export const TIMING = { fly: 420, squeeze: 130, burst: 550, settle: 850, count: 900, loop: 12000, tap: 750 };
const T = TIMING;
const INTRO_END = T.burst + T.settle + 150; // последний кадр входа совпадает с макетом
const TAU = Math.PI * 2;
const SIZE = 170; // сторона иллюстрации на экране, px
const S = SIZE / 512;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const outCubic = (k) => 1 - (1 - k) ** 3;
const outBack = (k, s = 1.5) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;

export const formatSum = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const bonusWord = (n) => {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return 'бонус';
  return a > 1 && a < 5 && (b < 12 || b > 14) ? 'бонуса' : 'бонусов';
};

/** Монеты, конфетти и осколки взрыва. Случайность с постоянным зерном: взрыв всегда одинаковый. */
function buildScene() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const items = LAYERS.map((l, n) => ({
    ...l,
    pose: POSES[n],
    cx: (l.x + l.w / 2) * S - SIZE / 2,
    cy: (l.y + l.h / 2) * S - SIZE / 2,
    axis: [rnd() - 0.5, rnd() - 0.5, (rnd() - 0.5) * 0.5],
    depth: l.kind === 'main' ? 3 : l.kind === 'coin' ? 8 + 500 / Math.max(l.w, l.h) : 14,
    delay: rnd() * 90,
    spin: (rnd() < 0.5 ? -1 : 1) * (l.kind === 'coin' ? 200 + rnd() * 160 : 300 + rnd() * 300),
    k1: [2, 3, 4][Math.floor(rnd() * 3)],
    k2: [2, 3][Math.floor(rnd() * 2)],
    s1: rnd() < 0.5 ? -1 : 1,
    s2: rnd() < 0.5 ? -1 : 1,
  })).filter((i) => i.kind !== 'spark');
  const shards = Array.from({ length: 22 }, (_, i) => {
    const l = items.filter((q) => q.kind !== 'main')[(i * 5) % (items.length - 1)];
    const a = (i / 22) * TAU + rnd() * 0.25;
    return {
      kind: l.kind, from: l, axis: [rnd() - 0.5, rnd() - 0.5, 0.2], cx: l.cx, cy: l.cy, a,
      d: (130 + rnd() * 70) * (Math.sin(a) > 0.2 ? 0.62 : 1),
      sc: 0.45 + rnd() * 0.4, spin: (rnd() - 0.5) * 900,
    };
  });
  return { items, shards };
}

/**
 * @param {HTMLElement} host карточка; нужна position: relative (или absolute) и overflow: hidden
 * @param {object} [options]
 * @param {HTMLElement} [options.sum] куда писать «1 200 бонусов»; без него счётчик не нужен
 * @param {number} [options.from=0] сумма, которую человек видел раньше
 * @param {number} [options.to=0] сумма сейчас
 * @param {boolean} [options.intro=false] true — взрыв и счётчик, false — сразу спокойный цикл
 * @param {'light'|'dark'} [options.theme='light']
 * @param {number} [options.centerY=121] центр монет от верха карточки, px
 * @param {number} [options.spread=1.5] насколько осколки летят в стороны: 1.5 — широкая карточка, 1 — узкая
 * @param {string} [options.assets] адрес папки assets
 * @param {() => void} [options.onIntroEnd] вход закончился: можно запомнить, что взрыв показан
 */
export async function mountBonusCoins(host, options = {}) {
  const o = { from: 0, to: 0, intro: false, theme: 'light', centerY: 121, spread: 1.5, assets: new URL('./assets/', import.meta.url).href, ...options };
  const asset = (name) => o.assets.replace(/\/?$/, '/') + name;
  const abort = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: abort.signal });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const { items, shards } = buildScene();

  // --- разметка
  const make = (tag, css, parent) => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    parent.append(e);
    return e;
  };
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;border-radius:inherit;z-index:-1;pointer-events:none';
  const isolation = host.style.isolation;
  host.style.isolation = 'isolate'; // слой монет — над фоном карточки, но под текстом
  host.prepend(layer);
  const at = `left:50%;top:${o.centerY}px;`;
  const glowBox = make('div', '', layer);
  const glow = make('div', `position:absolute;left:calc(50% + 2px);top:${o.centerY + 30}px;width:418px;height:418px;margin:-209px 0 0 -209px;border-radius:50%;background:radial-gradient(circle closest-side,rgb(243 207 116/.25) 0,rgb(243 207 116/.235) 28%,rgb(243 207 116/.18) 42%,rgb(243 207 116/.115) 55%,rgb(243 207 116/.05) 72%,rgb(243 207 116/.012) 88%,transparent 100%)`, glowBox);
  const flashBox = make('div', '', layer);
  const flash = make('div', `position:absolute;${at}width:240px;height:240px;margin:-120px 0 0 -120px;border-radius:50%;opacity:0;background:radial-gradient(circle closest-side,#fffbe9 0,rgb(255 224 130/.85) 35%,rgb(255 214 100/0) 70%)`, flashBox);
  const paper = make('div', `position:absolute;${at}width:0;height:0;z-index:0`, layer);
  const canvas = make('canvas', 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:1', layer);
  const still = make('img', `position:absolute;${at}width:240px;height:240px;margin:-120px 0 0 -120px;display:none`, layer);
  still.alt = '';
  // зона наведения и нажатия: вверх-вниз листает страницу, вбок крутит монету
  const stage = make('div', `position:absolute;${at}width:${SIZE}px;height:${SIZE}px;margin:${-SIZE / 2}px 0 0 ${-SIZE / 2}px;z-index:1;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent`, host);
  stage.setAttribute('aria-hidden', 'true');

  const sum = o.sum && {
    box: o.sum,
    line: make('span', 'display:inline-block;white-space:nowrap', (o.sum.replaceChildren(), o.sum)),
  };
  if (sum) {
    sum.line.setAttribute('aria-hidden', 'true');
    sum.num = make('span', 'display:inline-block;text-align:right;font-variant-numeric:tabular-nums', sum.line);
    sum.word = document.createTextNode('');
    sum.line.append(sum.word);
    sum.read = make('span', 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap', sum.box);
  }

  // --- картинки и WebGL
  const load = async (name) => { const i = new Image(); i.src = asset(name); await i.decode(); return i; };
  let gl = null, broken = false;
  async function initGl() {
    if (gl || broken) return;
    try {
      const [texture] = await Promise.all([load('coin-texture.webp'), ...items.filter((i) => i.file).map((i) => load(i.file))]);
      if (abort.signal.aborted) return;
      const dpr = devicePixelRatio || 1; // вдвое плотнее экрана: мелкие монеты не рябят
      gl = createCoins(canvas, ...box(), dpr > 2.5 ? 3 : dpr * 2, texture);
      const coin = (i, z, small = true) => gl.add({ small, ...i.pose, R: i.pose.R * S, z });
      const sheet = (i, z) => {
        const e = make('img', `position:absolute;left:${-i.w * S / 2}px;top:${-i.h * S / 2}px;width:${i.w * S}px;height:${i.h * S}px;z-index:${z}`, paper);
        e.alt = ''; e.src = asset(i.file);
        return e;
      };
      items.forEach((i, n) => { if (i.pose) i.g = coin(i, i.kind === 'main' ? 0 : -100 - n * 50, i.kind !== 'main'); else i.el = sheet(i, 2); });
      shards.forEach((p, n) => { if (p.kind === 'coin') p.g = coin(p.from, -700 - n * 50); else p.el = sheet(p.from, 1); });
      on(canvas, 'webglcontextlost', () => { broken = true; gl = null; apply(); });
    } catch (e) { broken = true; }
  }
  const box = () => [host.clientWidth, host.clientHeight, host.clientWidth / 2, o.centerY];

  // --- состояние
  let from = o.from, to = o.to, intro = o.intro, t = 0, last = 0, frame = 0, seen = true, ended = false, shift = 0;
  let tx = 0, ty = 0, mx = 0, my = 0, tap = 1e9;              // курсор −1…1 и время с нажатия
  let ang = 0, av = 0, goal = 0, fly = null, drag = null, moved = false; // вращение
  const isStill = () => motion.matches || broken || !gl;
  const ready = () => !isStill() && t >= (intro ? INTRO_END : 0);

  function layoutSum() { // ширина числа — по итоговой сумме, слово не дёргается
    if (!sum) return;
    const { num, word, line, read } = sum;
    word.data = '\u00a0' + bonusWord(to);
    read.textContent = `${formatSum(to)} ${bonusWord(to)}`;
    line.style.transform = 'none'; num.style.minWidth = '';
    num.textContent = formatSum(to);
    const w = num.offsetWidth;
    num.textContent = formatSum(from);
    shift = (w - num.offsetWidth) / 2;
    num.style.minWidth = `${w}px`;
    if (isStill() || !intro) num.textContent = formatSum(to);
  }

  const put = (e, x, y, r, s, a) => { e.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`; e.style.opacity = a; };

  function draw() {
    const inIntro = intro && t < INTRO_END, b = t - T.burst;
    const it = Math.max(0, intro ? t - INTRO_END : t), amp = clamp(it / 800);
    const tk = clamp(tap / T.tap), tapped = amp > 0 && tk < 1;
    const wave = (k) => Math.sin(TAU * k * it / T.loop);

    for (const i of items) {
      const main = i.kind === 'main';
      let x = 0, y = 0, r = 0, s = 1, a = 1;
      const rot = [];
      if (inIntro) {
        if (main) {
          if (t < T.fly) { const k = t / T.fly, e = outCubic(k); s = mix(0.15, 1, e); y = mix(120, 0, e); a = clamp(k * 5); rot.push([[0.15, 1, 0], -(1 - e) * TAU]); }
          else if (b < 0) { const k = (t - T.fly) / T.squeeze; s = mix(1, 0.88, outCubic(k)); x = Math.sin(k * TAU * 2) * 2; }
          else s = mix(0.88, 1, outBack(clamp(b / 520), 3.2));
        } else {
          const k = clamp((b - i.delay * 0.6) / (T.settle - 60)), e = outBack(outCubic(k) * 0.6 + k * 0.4, i.kind === 'confetti' ? 2.2 : 1.5);
          a = b <= 0 ? 0 : clamp(k * 8); x = -i.cx * (1 - e); y = -i.cy * (1 - e); s = mix(0.3, 1, clamp(e, 0, 1.08)); r = i.spin * (1 - outCubic(k));
          if (i.g) { rot.push([i.axis, r / 57.3 * 1.6]); r = 0; }
        }
      } else if (main) { y = amp * -2.5 * wave(3); rot.push([[0, 1, 0], amp * 0.13 * wave(3)], [[1, 0, 0], amp * 0.09 * wave(2)]); }
      else if (i.kind === 'coin') { y = amp * 3 * i.s1 * wave(i.k1); x = amp * 1.3 * i.s2 * wave(i.k2); rot.push([i.axis, amp * 0.16 * i.s2 * wave(i.k1)]); }
      else { y = amp * 2.2 * i.s1 * wave(i.k2); r = amp * 9 * i.s2 * wave(i.k1); }

      if (amp > 0) {
        x += mx * i.depth * amp; y += my * i.depth * amp;
        const g = (main ? 0.36 : 0.2) * amp; // монета поворачивается целиком, лицом к курсору
        rot.unshift([[0, 1, 0], mx * g], [[1, 0, 0], my * g]);
        if (main && ang) rot.unshift([[0, 1, 0], ang]);
        if (tapped && main) {
          if (tk < 0.14) s *= mix(1, 0.94, outCubic(tk / 0.14));
          else { const k = (tk - 0.14) / 0.86; rot.unshift([[0.2, 1, 0], (1 - (1 - k) ** 2.4) * TAU]); y -= 16 * Math.sin(Math.PI * clamp(k * 1.25)); s *= mix(0.94, 1, outBack(clamp(k * 1.6), 2)); }
        } else if (tapped) { const k = clamp((tk - 0.12) / 0.88), d = Math.hypot(i.cx, i.cy) || 1, q = 8 * Math.sin(Math.PI * k) * (1 - k * 0.5); x += i.cx / d * q; y += i.cy / d * q; }
      }
      if (i.g) gl.pose(i.g, i.cx + x, i.cy + y, a <= 0 ? 0 : s * Math.min(1, 0.4 + a), rot);
      else put(i.el, i.cx + x, i.cy + y, r, s, a);
    }

    for (const p of shards) {
      const k = clamp(b / 750), e = outCubic(k), c = Math.cos(p.a), n = Math.sin(p.a);
      if (tapped && p.el) { const j = clamp((tk - 0.14) / 0.7), u = outCubic(j), q = 38 + 52 * u; put(p.el, c * q, n * q + 14 * j * j, p.spin * 0.4 * u, p.sc * 0.8, tk < 0.14 ? 0 : 1 - j * j); }
      else if (!intro || b <= 0 || k >= 1) { if (p.g) gl.pose(p.g, 0, 0, 0, []); else p.el.style.opacity = 0; }
      else if (p.g) gl.pose(p.g, c * p.d * e * o.spread, n * p.d * e + 40 * k * k, p.sc * (1 - k ** 3), [[p.axis, p.spin / 57.3 * e]]);
      else put(p.el, c * p.d * e * o.spread, n * p.d * e + 40 * k * k, p.spin * e, p.sc, 1 - k * k);
    }

    const f = intro && b > -40 ? clamp(1 - (b + 40) / 380) : 0;
    flash.style.opacity = f * f; flash.style.transform = `scale(${mix(1.5, 0.4, f)})`;
    let gs, go; // свечение: в макете ровно 1, в цикле дышит до 1,3 раз в 4 с
    if (inIntro) { const k = clamp(b / INTRO_END * 1.6); go = b < 0 ? 0.35 * clamp(t / T.fly) : mix(1.8, 1, k); gs = b < 0 ? 0.7 : mix(1.15, 1, k); }
    else { const p = (1 - Math.cos(TAU * 3 * it / T.loop)) / 2; go = 1 + 0.3 * p; gs = 1 + 0.05 * p; }
    setGlow(gs, go);
    gl.render();

    if (sum) {
      const q = clamp(b / T.count), n = !intro || q >= 1 ? to : Math.round(mix(from, to, 1 - (1 - q) ** 4));
      const text = formatSum(n);
      if (sum.num.textContent !== text) sum.num.textContent = text;
      sum.line.style.transform = !intro ? 'none' : q >= 1 ? `scale(${1 + 0.04 * Math.sin(Math.PI * clamp((b - T.count) / 220))})` : `translateX(${-shift * (1 - q) ** 4}px)`;
    }
  }
  const setGlow = (s, a) => { glow.style.transform = `scale(${s})`; glow.style.opacity = Math.min(1, a); glow.style.filter = a > 1 ? `saturate(${a}) brightness(${1 - (a - 1) * 0.05})` : 'none'; };

  // --- вращение: пружина или инерция до целого оборота
  function spin(d) {
    if (drag) return;
    if (fly) { fly.t += d; const k = fly.t / fly.D; if (k >= 1) { ang = av = goal = 0; fly = null; } else ang = fly.from + fly.rem * (1 - (1 - k) ** 2.6); }
    else if (ang !== 0) {
      for (let i = 0; i < 4; i++) { const h = d / 4, w = 0.0075; av += (-w * w * (ang - goal) - 2 * w * 0.92 * av) * h; ang += av * h; }
      if (Math.abs(ang - goal) < 0.004 && Math.abs(av) < 0.0001) ang = av = goal = 0;
    }
  }
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.time > 90) av = 0;
    av = clamp(av, -0.045, 0.045); drag = null; tx = 0; fly = null;
    const v = Math.abs(av), D = 1900 + 2500 * Math.min(1, v / 0.022); // чем резче взмах, тем дольше, до ~5 с
    goal = Math.round((ang + av * D / 2.6) / TAU) * TAU;
    let rem = goal - ang;
    if (v > 0.003 && 2.6 * rem / av < 1700) { goal += TAU * Math.sign(av); rem = goal - ang; }
    if (v > 0.003 && rem * av > 0) fly = { from: ang, rem, t: 0, D: clamp(2.6 * rem / av, 700, 5200) };
  }
  on(stage, 'pointerdown', (e) => {
    moved = false;
    if (!e.isPrimary || e.button || !ready()) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, time: e.timeStamp, on: ang !== 0, k: 52 };
    if (drag.on) av = 0;
    fly = null;
  });
  on(window, 'pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!e.buttons) { drop(e); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.k = 52 * stage.getBoundingClientRect().width / SIZE;
    if (!drag.on) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      drag.on = moved = true; tap = 1e9; drag.x = e.clientX; drag.time = e.timeStamp;
      try { stage.setPointerCapture(e.pointerId); } catch (_) { /* указатель уже отпущен */ }
      return;
    }
    moved = true;
    const a = dx / drag.k;
    ang += a; av = mix(av, a / Math.max(1, e.timeStamp - drag.time), 0.5);
    drag.x = e.clientX; drag.y = e.clientY; drag.time = e.timeStamp;
    tx = clamp((e.clientX - drag.x0) / 160, -1, 1);
  });
  on(window, 'pointerup', drop);
  on(window, 'pointercancel', drop);
  on(host, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' || (drag && drag.on)) return;
    const h = host.getBoundingClientRect(), c = stage.getBoundingClientRect();
    tx = clamp((e.clientX - c.left - c.width / 2) / (h.width / 2), -1, 1);
    ty = clamp((e.clientY - c.top - c.height / 2) / (h.height / 2), -1, 1);
  });
  on(host, 'pointerleave', () => { tx = ty = 0; });
  on(stage, 'click', () => { if (!moved && ang === 0 && ready() && tap >= T.tap * 0.7) tap = 0; });

  // --- кадры: стоят, пока карточки не видно
  function tick(now) {
    frame = 0;
    const d = last ? Math.min(50, now - last) : 0;
    last = now;
    if (drag && drag.on && now - drag.time > 90) av = 0;
    const f = 1 - Math.exp(-d / 110);
    mx += (tx - mx) * f; my += (ty - my) * f; tap += d; spin(d); t += d;
    draw();
    if (intro && !ended && t >= INTRO_END) { ended = true; o.onIntroEnd?.(); }
    run();
  }
  function run() { if (!frame && seen && !document.hidden && !isStill() && !abort.signal.aborted && !paused) frame = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(frame); frame = 0; last = 0; }
  let paused = false;

  function apply() { // выбрать: живая сцена или картинка
    stop();
    const s = isStill();
    canvas.style.display = paper.style.display = s ? 'none' : '';
    still.style.display = s ? '' : 'none';
    if (s && !still.src) still.src = asset('static.webp');
    layoutSum();
    if (s) {
      setGlow(1, 1); flash.style.opacity = 0;
      if (intro && !ended) { ended = true; o.onIntroEnd?.(); }
    } else { draw(); run(); }
  }
  const api = {
    /** Показать новую сумму. intro: true — со взрывом и счётчиком */
    play({ from: f = to, to: n = to, intro: i = true } = {}) {
      from = f; to = n; intro = i; t = 0; tap = 1e9; ang = av = goal = 0; drag = fly = null; ended = false; paused = false;
      apply();
    },
    setTheme(theme) { const d = theme === 'dark'; glowBox.style.opacity = d ? 0.6 : 1; flashBox.style.opacity = d ? 0.55 : 1; },
    /** Замереть на кадре, мс от начала: для проверки и скриншотов */
    seek(ms) { paused = true; stop(); t = ms; mx = my = tx = ty = 0; if (!isStill()) draw(); },
    get mode() { return isStill() ? 'static' : '3d'; },
    destroy() {
      stop(); abort.abort(); seenBy.disconnect(); sized.disconnect();
      canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
      layer.remove(); stage.remove(); host.style.isolation = isolation;
      if (sum) sum.box.textContent = `${formatSum(to)}\u00a0${bonusWord(to)}`;
    },
  };
  const seenBy = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); else stop(); });
  const sized = new ResizeObserver(() => { if (gl && !isStill()) { gl.resize(...box()); draw(); } });
  on(document, 'visibilitychange', () => { if (document.hidden) stop(); else run(); });
  on(motion, 'change', async () => { if (!motion.matches) await initGl(); apply(); });

  api.setTheme(o.theme);
  if (sum) layoutSum();
  if (!motion.matches) await initGl();
  if (abort.signal.aborted) return api;
  seenBy.observe(host); sized.observe(host);
  apply();
  return api;
}
