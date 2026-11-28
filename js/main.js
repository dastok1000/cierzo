// Bucle principal, entrada (teclado/ratón/táctil) y escalado del canvas.
(function () {
  const G = CZ.Game, U = CZ.UI, W = CZ.W, H = CZ.H;
  const cv = document.getElementById('game'), ctx = cv.getContext('2d');
  const keys = {};
  let aiming = false;

  function fit() {
    const ins = (window.TouchUI && TouchUI.enabled) ? TouchUI.insets() : { l: 0, r: 0, t: 0, b: 0 };
    const wrap = document.getElementById('wrap');
    if (wrap) wrap.style.padding = (window.TouchUI && TouchUI.enabled) ? (ins.t + 'px ' + ins.r + 'px ' + ins.b + 'px ' + ins.l + 'px') : '';
    const aw = Math.max(1, window.innerWidth - ins.l - ins.r);
    const ah = Math.max(1, window.innerHeight - ins.t - ins.b);
    const s = Math.min(aw / W, ah / H);
    cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
  }
  window.fitGame = fit;
  window.addEventListener('resize', () => { if (!(window.TouchUI && TouchUI.enabled)) fit(); });
  fit();

  function toWorld(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  function humanAiming() { return G.screen === 'play' && G.phase === 'aim' && !G.overlay && !G.isAI(G.turn); }
  // Honda drag-and-release (lock §5) — parchazo aim:
  //  · Selección: el arrastre solo empieza al pulsar DENTRO de la zona de agarre (GRAB_R px) alrededor del bolsillo
  //    de la honda activa (SLING[turn]); los botones HUD se resuelven antes y nunca inician un arrastre.
  //  · Sin saltos: el vector de tiro = pointer − punto de pulsación (no pointer − honda), así en pointerdown el
  //    bolsillo/soldado no se mueve; el bolsillo sigue al dedo (clamp MAX_DRAG) y game.js suaviza ángulo/potencia.
  //  · Ángulo: arrastra hacia ATRÁS y ABAJO → sale hacia delante y ARRIBA (antes el signo de dy estaba invertido y el
  //    arrastre natural daba ángulo negativo → clamp a 5° y solo cambiaba la potencia).
  //  · Soltar con potencia < 12 o clic derecho cancela y restaura el ángulo/potencia previos.
  const MAX_DRAG = 170, GRAB_R = 90, DEAD = 3;
  let start = null, saved = null;
  function nearSling(m) { const s = CZ.ARENA.SLING[G.turn]; return Math.hypot(m.x - s.x, m.y - (s.y + 6)) <= GRAB_R; }
  CZ.aimMap = function (side, start, m) { // mapeo puro drag→{angle,power} (también lo usa el smoke)
    const f = side === 0 ? 1 : -1, T = CZ.TUNE;
    const bx = (start.x - m.x) * f, by = m.y - start.y, d = Math.hypot(bx, by); // bx>0 = hacia atrás · by>0 = hacia abajo
    const power = Math.max(0, Math.min(100, d / MAX_DRAG * 100));
    const angle = d > DEAD ? Math.max(T.ANG_MIN, Math.min(T.ANG_MAX, Math.atan2(by, Math.max(0.001, bx)) * 180 / Math.PI)) : null;
    return { angle, power };
  };
  function aimAt(m) {
    const pl = G.players[G.turn], r = CZ.aimMap(G.turn, start, m);
    pl.aimPower = r.power; if (r.angle !== null) pl.aimAngle = r.angle;
  }
  function buttonAt(m) { return U.buttons.find(b => m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h); }
  function cancel() {
    if (G.players && G.players[G.turn]) {
      const pl = G.players[G.turn]; pl.dragging = false; pl.pull = 0;
      if (saved) { pl.angle = saved.angle; pl.power = saved.power; }
      pl.aimAngle = pl.aimPower = undefined;
    }
    aiming = false; saved = null;
  }

  cv.addEventListener('pointermove', e => {
    const m = toWorld(e); U.mouse = m;
    if (aiming && humanAiming()) aimAt(m);
    U.slingHover = !aiming && humanAiming() && !buttonAt(m) && nearSling(m);
    cv.style.cursor = aiming ? 'grabbing' : (U.slingHover ? 'grab' : 'crosshair');
  });
  cv.addEventListener('pointerdown', e => {
    CZ.Sfx.ensure(); CZ.Music.unlock();
    const m = toWorld(e); U.mouse = m; U.pressed = true;
    if (e.button === 2) { cancel(); return; }
    const b = buttonAt(m);
    if (b) { b.action(); CZ.Sfx.click(); return; }
    if (humanAiming()) {
      if (!nearSling(m)) { U.slingNudge = 1; return; } // pulsa fuera de la honda: aviso visual, no dispara arrastre
      const pl = G.players[G.turn];
      aiming = true; start = m; U.kbAim = false; saved = { angle: pl.angle, power: pl.power };
      pl.dragging = true; pl.aimAngle = pl.angle; pl.aimPower = 0; pl.grabFx = 1; // power baja suave (sin snap)
      CZ.Sfx.click(); cv.style.cursor = 'grabbing'; cv.setPointerCapture(e.pointerId);
    }
  });
  cv.addEventListener('pointerup', e => {
    U.pressed = false;
    if (aiming && humanAiming() && e.button !== 2) {
      const pl = G.players[G.turn]; pl.dragging = false;
      if ((pl.aimPower || 0) >= 12) { pl.angle = pl.aimAngle; pl.power = pl.aimPower; pl.aimAngle = pl.aimPower = undefined; saved = null; G.fire(); }
      else cancel();
    }
    aiming = false; cv.style.cursor = 'crosshair';
  });
  cv.addEventListener('pointercancel', () => { if (aiming) cancel(); U.pressed = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  function onKey(k, repeat, ev) {
    CZ.Sfx.ensure(); CZ.Music.unlock();
    keys[k] = true;
    if (ev && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) ev.preventDefault();
    const inMenu = G.screen !== 'play' || G.overlay || G.phase === 'over';
    if (G.screen === 'play' && (k === 'Escape' || k === 'KeyP') && G.phase !== 'over') {
      G.overlay = G.overlay ? null : 'pause'; U.focus = 0; aiming = false; return;
    }
    if (inMenu) {
      const n = U.buttons.length; if (!n) return;
      if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'KeyS' || k === 'Tab') { U.focus = (U.focus + 1) % n; U.mouse = { x: -1, y: -1 }; CZ.Sfx.click(); if (ev) ev.preventDefault(); }
      if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'KeyW') { U.focus = (U.focus - 1 + n) % n; U.mouse = { x: -1, y: -1 }; CZ.Sfx.click(); }
      if (k === 'Enter' || k === 'Space') { const b = U.buttons[Math.min(U.focus, n - 1)]; if (b) { CZ.Sfx.click(); b.action(); } }
      if (k === 'Escape' && G.screen !== 'menu' && G.screen !== 'play') U.go('menu');
      return;
    }
    if ((k === 'Space' || k === 'Enter') && humanAiming() && !repeat) G.fire();
    if (humanAiming() && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(k)) U.kbAim = true;
  }
  window.addEventListener('keydown', e => { onKey(e.code, e.repeat, e); });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  // Misma lógica que el teclado: un toque = un flanco; mantener no genera repeats.
  CZ.TouchKeys = {
    press(code) { if (keys[code]) return; onKey(code, false, null); },
    release(code) { keys[code] = false; },
  };

  function input() {
    if (!humanAiming()) return null;
    return {
      da: (keys.ArrowLeft || keys.KeyA ? 1 : 0) - (keys.ArrowRight || keys.KeyD ? 1 : 0),
      dp: (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0),
      fine: keys.ShiftLeft || keys.ShiftRight
    };
  }
  // ←/→ en el lado Este se invierten para que "←" siempre suba el arco hacia el rival de forma intuitiva:
  // Oeste: ← sube ángulo; Este: → sube ángulo (el brazo mira a la izquierda).
  function inputSided() {
    const i = input(); if (!i) return null;
    if (G.turn === 1) i.da = -i.da;
    return i;
  }

  // Ganchos de QA (solo hash URL):
  //  #shot=menu|how|options|aiSelect|credits|play   · &mode=ai|2p (play) · &cd=0 salta countdown
  //  &tilt=N (°, + Este) · &anchored=W,E (cuerdas iniciales) · &wind=N · &aim=ang,pow (flecha visible)
  //  &fire=N (dispara y avanza N frames) · &sim=N (avanza N frames) · &hold · &stop=falling|over · &demo (IA vs IA) · &fast
  const hash = location.hash.slice(1), qa = Object.fromEntries(hash.split('&').filter(Boolean).map(s => { const [k, v] = s.split('='); return [k, v === undefined ? '' : decodeURIComponent(v)]; }));
  U.load();
  if ('demo' in qa) { const isAI = G.isAI.bind(G); G.isAI = side => (G.mode === 'ai' && G.demo) ? true : isAI(side); G.demo = true; G.newMatch('ai', { skipCountdown: qa.cd === '0' }); }
  if (qa.shot && qa.shot !== 'play') G.screen = qa.shot;
  if (qa.shot === 'play') {
    G.starter = 0; G.newMatch(qa.mode === 'ai' ? 'ai' : '2p', { skipCountdown: qa.cd === '0' });
    if (qa.anchored) qa.anchored.split(',').forEach((v, side) => { for (let i = 0; i < +v; i++) G.addRope(side, (side === 0 ? -1 : 1) * CZ.Physics.towerHW(-230 + i * 42) , -230 + i * 42); });
    if (qa.anchored) for (const L of G.ropes) for (const r of L) r.t = 1;
    if (qa.tilt) G.tilt = +qa.tilt;
    if (qa.wind) G.wind = +qa.wind;
    if (qa.aim) { const [a, p] = qa.aim.split(',').map(Number); const pl = G.players[G.turn]; pl.angle = a; pl.power = p; pl.pull = p / 100; pl.pullVis = pl.pull; pl.dragging = true; }
    if (qa.fire) { G.phase = 'aim'; G.fire(); for (let i = 0; i < +qa.fire && G.proj; i++) G.update(1 / 60, null); }
  }
  const speed = 'fast' in qa ? 6 : 1;
  if (qa.sim) for (let i = 0; i < +qa.sim && !(('hold' in qa) && G.phase === 'over' && G.result && G.result.t > 1.2) && !(qa.stop && G.phase === qa.stop); i++) G.update(1 / 60, null); // &stop=over|falling

  let last = performance.now();
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (let i = 0; i < speed; i++) G.update(dt, inputSided());
    if (G.demo && G.phase === 'over' && G.result && G.result.t > 2 && !('hold' in qa)) G.newMatch('ai');
    CZ.Music.target(G.screen === 'play' ? 'battle' : 'menu');
    CZ.Music.tick(dt);
    U.draw(ctx);
    if (window.TouchUI && TouchUI.enabled) TouchUI.sync();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.CZ_QA = { G, U };
})();
