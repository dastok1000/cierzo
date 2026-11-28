// Controles táctiles de Cierzo. Solo se activan en dispositivos táctiles.
// Los botones llaman a CZ.TouchKeys (la misma lógica que el teclado).
(function () {
  function mq(q) {
    try { return window.matchMedia(q).matches; } catch (e) { return false; }
  }
  function isTouchDevice() {
    const coarse = mq('(pointer: coarse)');
    const fine = mq('(pointer: fine)');
    const hover = mq('(hover: hover)');
    const points = navigator.maxTouchPoints || 0;
    const ontouch = 'ontouchstart' in window;
    const mobileUA = /Android|webOS|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    if (coarse) return true;
    if (mobileUA && (points > 0 || ontouch)) return true;
    if (fine && hover) return false;
    return (points > 0 || ontouch) && !fine;
  }

  const TouchUI = {
    enabled: false,
    portrait: false,
    insets() {
      if (!this.enabled || this.portrait) return { l: 0, r: 0, t: 0, b: 0 };
      const GAP = 8, TOP = 48;
      const measure = (id) => {
        const el = document.getElementById(id);
        if (!el || !el.classList.contains('on')) return 0;
        const r = el.getBoundingClientRect();
        return Math.ceil(r.width || 0);
      };
      const left = measure('tc-left');
      const right = Math.max(measure('tc-right'), measure('tc-pause'));
      const fs = document.getElementById('touch-fs');
      let t = TOP;
      if (fs) t = Math.max(t, Math.ceil(fs.getBoundingClientRect().height) + GAP);
      let l = (left || 0) + GAP, r = (right || 0) + GAP, b = GAP;
      // Si igualar márgenes no reduce el lienzo (el alto ya limita), céntralo.
      const W = 1280, H = 720;
      const s1 = Math.min((window.innerWidth - l - r) / W, (window.innerHeight - t - b) / H);
      const side = Math.max(l, r);
      const s2 = Math.min((window.innerWidth - 2 * side) / W, (window.innerHeight - t - b) / H);
      if (s2 >= s1 - 1e-6) { l = r = side; }
      return { l: l, r: r, t: t, b: b };
    },
    relayout() {
      this.updatePortrait();
      this.sync();
    },
  };
  window.TouchUI = TouchUI;
  window.__touchUI = TouchUI;

  if (!isTouchDevice()) return;

  const held = new Map();

  function bindHold(el, code) {
    const down = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      el.dataset.ptr = String(e.pointerId);
      el.classList.add('on');
      held.set(el, code);
      if (window.CZ && CZ.TouchKeys) CZ.TouchKeys.press(code);
      tryEnterFS();
    };
    const up = (e) => {
      if (el.dataset.ptr && String(e.pointerId) !== el.dataset.ptr) return;
      e.preventDefault();
      const c = held.get(el);
      held.delete(el);
      delete el.dataset.ptr;
      el.classList.remove('on');
      if (c && window.CZ && CZ.TouchKeys) CZ.TouchKeys.release(c);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }

  let triedFS = false;
  function tryEnterFS() {
    if (triedFS) return;
    triedFS = true;
    goFullscreen();
  }
  async function goFullscreen() {
    const el = document.documentElement;
    try {
      if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen();
    } catch (err) { /* algunos navegadores lo bloquean o no lo soportan */ }
    try {
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
    } catch (err) { /* suele exigir pantalla completa; iOS y algunos Android no lo permiten */ }
    updateFSLabel();
    relayoutSoon();
  }
  function updateFSLabel() {
    const b = document.getElementById('touch-fs');
    if (!b) return;
    b.textContent = document.fullscreenElement ? 'Ventana' : 'Pantalla completa';
  }

  function btn(id, label, cls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'tc-btn' + (cls ? ' ' + cls : '');
    b.textContent = label;
    return b;
  }

  function build() {
    const root = document.createElement('div');
    root.id = 'touch-root';

    const rot = document.createElement('div');
    rot.id = 'touch-rotate';
    rot.innerHTML = '<p class="tc-giro">Gira el móvil</p><p>Este juego se juega en horizontal</p>';
    root.appendChild(rot);

    const fs = document.createElement('button');
    fs.type = 'button';
    fs.id = 'touch-fs';
    fs.textContent = 'Pantalla completa';
    fs.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
    fs.addEventListener('click', (e) => {
      e.preventDefault();
      if (document.fullscreenElement) {
        document.exitFullscreen && document.exitFullscreen();
      } else {
        triedFS = true;
        goFullscreen();
      }
    });
    root.appendChild(fs);

    const pad = document.createElement('div');
    pad.id = 'touch-pad';

    const left = document.createElement('div');
    left.id = 'tc-left';
    left.className = 'tc-cluster';
    const cap = document.createElement('div'); cap.className = 'tc-cap'; cap.id = 'tc-cap-aim'; cap.textContent = 'Apuntar';
    const dpad = document.createElement('div');
    dpad.className = 'tc-dpad';
    const up = btn('touch-up', '▲', 'tc-up');
    const leftB = btn('touch-left', '◀', 'tc-left');
    const rightB = btn('touch-right', '▶', 'tc-right');
    const down = btn('touch-down', '▼', 'tc-down');
    dpad.append(up, leftB, rightB, down);
    const rowL = document.createElement('div'); rowL.className = 'tc-col';
    const ok = btn('touch-ok', 'OK', 'ok wide');
    const back = btn('touch-back', 'Atrás', 'wide');
    const fine = btn('touch-fine', 'Fino', 'wide');
    rowL.append(back, ok, fine);
    left.append(cap, dpad, rowL);
    pad.appendChild(left);

    const right = document.createElement('div');
    right.id = 'tc-right';
    right.className = 'tc-cluster';
    const fire = btn('touch-fire', 'Fuego', 'ok wide');
    const pause = btn('touch-pause', 'Pausa', 'wide');
    right.append(fire, pause);
    pad.appendChild(right);

    root.appendChild(pad);
    document.body.appendChild(root);

    bindHold(up, 'ArrowUp');
    bindHold(down, 'ArrowDown');
    bindHold(leftB, 'ArrowLeft');
    bindHold(rightB, 'ArrowRight');
    bindHold(ok, 'Space');
    bindHold(back, 'Escape');
    bindHold(fine, 'ShiftLeft');
    bindHold(fire, 'Space');
    bindHold(pause, 'Escape');
  }

  function show(el, on) {
    if (!el) return;
    el.classList.toggle('on', !!on);
  }

  function snap() {
    const z = window.CZ_QA || {};
    const G = z.G || (window.CZ && CZ.Game);
    if (!G) return { screen: 'menu', overlay: null, phase: '', play: false };
    return {
      screen: G.screen,
      overlay: G.overlay || null,
      phase: G.phase || '',
      play: G.screen === 'play',
    };
  }

  TouchUI.sync = function () {
    if (!this.enabled) return;
    updatePortrait();
    const s = snap();
    const left = document.getElementById('tc-left');
    const right = document.getElementById('tc-right');
    const cap = document.getElementById('tc-cap-aim');
    const ok = document.getElementById('touch-ok');
    const back = document.getElementById('touch-back');
    const fine = document.getElementById('touch-fine');
    const fire = document.getElementById('touch-fire');
    const pause = document.getElementById('touch-pause');

    const inMenu = !s.play || !!s.overlay || s.phase === 'over';
    const aiming = s.play && !s.overlay && s.phase !== 'over';

    show(left, true);
    show(right, s.play && s.phase !== 'over');
    if (cap) cap.textContent = aiming ? 'Apuntar' : '';
    if (ok) ok.style.display = inMenu ? '' : 'none';
    if (back) {
      const needBack = (s.play && !!s.overlay) || (!s.play && s.screen !== 'menu');
      back.style.display = needBack ? '' : 'none';
    }
    if (fine) fine.style.display = aiming ? '' : 'none';
    if (fire) fire.style.display = aiming ? '' : 'none';
    if (pause) pause.style.display = (s.play && s.phase !== 'over') ? '' : 'none';
    applyFit();
  };

  let lastFitKey = '';
  function applyFit() {
    if (!TouchUI.enabled) return;
    const ins = TouchUI.insets();
    const key = [ins.l, ins.r, ins.t, ins.b, window.innerWidth, window.innerHeight, TouchUI.portrait ? 1 : 0].join(',');
    if (key === lastFitKey) return;
    lastFitKey = key;
    if (typeof window.fitGame === 'function') window.fitGame();
  }
  TouchUI.updatePortrait = function () {
    const port = window.innerHeight > window.innerWidth;
    TouchUI.portrait = port;
    document.documentElement.classList.toggle('touch-portrait', port);
  };
  function updatePortrait() { TouchUI.updatePortrait(); }
  function relayoutSoon() {
    TouchUI.relayout();
    requestAnimationFrame(() => TouchUI.relayout());
    setTimeout(() => TouchUI.relayout(), 50);
    setTimeout(() => TouchUI.relayout(), 200);
  }

  function guardGestures() {
    const stop = (e) => { e.preventDefault(); };
    document.addEventListener('contextmenu', stop);
    document.addEventListener('gesturestart', stop);
    document.addEventListener('gesturechange', stop);
    document.addEventListener('dblclick', stop);
    document.addEventListener('touchmove', (e) => { e.preventDefault(); }, { passive: false });
    document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  }

  TouchUI.init = function () {
    this.enabled = true;
    document.documentElement.classList.add('touch-on');
    document.body.classList.add('touch-on');
    build();
    guardGestures();
    updatePortrait();
    updateFSLabel();
    document.addEventListener('fullscreenchange', () => { updateFSLabel(); relayoutSoon(); });
    window.addEventListener('orientationchange', relayoutSoon);
    window.addEventListener('resize', () => TouchUI.relayout());
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', () => TouchUI.relayout());
      visualViewport.addEventListener('scroll', () => TouchUI.relayout());
    }
    if (screen.orientation && screen.orientation.addEventListener) {
      screen.orientation.addEventListener('change', relayoutSoon);
    }
    this.sync();
  };

  TouchUI.init();
})();
