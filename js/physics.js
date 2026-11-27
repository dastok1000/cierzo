// Física del pivote (mechanics-lock v1.2): soldado-proyectil con gravedad + viento, torre central con tilt,
// colisiones contra tiradores (puente), agarrados (fuste), fuste, peñón y suelo. Mismo código para tiro real e IA.
(function () {
  const W = CZ.W, H = CZ.H;
  const COL = 2;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  CZ.rng = rng;

  // ── Tunables (lock §7 + build). Kisame: ajustar aquí o con TUNE en tools/sim.js ──
  CZ.TUNE = {
    PULL: 1.0,          // lock: tilt °/s² por cuerda activa (neto = ropes_east − ropes_west; + = Este)
    DAMP: 1.8,          // build: amortiguación 1/s → vel. terminal = PULL/DAMP ≈ 0.56 °/s por cuerda neta
    UNTILT_DECAY: 0,    // lock v1: sin recentrado
    TILT_FALL: 22,      // lock: |tilt| ≥ 22° → vuelco
    MAX_ROPES: 5,       // lock: 5 por lado (no hay 6ª)
    SOLDIER_HIT_R: 14,  // lock: radio hitbox de soldado (tirador en puente / agarrado en fuste)
    // lock: collider fuste (trapecio DEIDARA v0.3: y60 x15–49 … y300 x3–62 en sprite 66×320; campanario/tejado no agarrables)
    TOWER_HIT: { top: -260, bottom: -20, hwTop: 17, hwBot: 29.5 }, // coords locales: pivote = bottom-center, ly<0 arriba
    PROJ_R: 5,          // radio del soldado volador contra el fuste/suelo
    ANG_MIN: 5, ANG_MAX: 85 // build: rango de ángulo compartido (drag, teclado, IA)
  };

  // ── Arena fija (encaja con assets/bg/valley.png: mesetas y≈345, garganta x≈476–800) ──
  CZ.ARENA = {
    GROUND: 345,
    PIVOT: { x: 640, y: 440 },        // base del fuste sobre el peñón central
    PILLAR: { hw: 54 },               // peñón bajo la torre (colisión = miss)
    SLING: [{ x: 250, y: 300 }, { x: W - 250, y: 300 }],   // bolsillo de la honda (salida del soldado)
    BASE: [{ x: 95, y: 352 }, { x: W - 95, y: 357 }],         // base + estatua, bottom-center (mock DEIDARA v0.3)
    DECK: 322,                                               // pasarela del puente donde tiran los soldados
    BRIDGE: [{ x0: 340, x1: 474 }, { x0: W - 474, x1: W - 340 }],
    slot(side, i) { return { x: side === 0 ? 456 - i * 24 : W - 456 + i * 24, y: this.DECK }; } // pies del tirador i
  };

  CZ.Terrain = {
    GROUND: 345,
    generate() {
      const g = this.GROUND;
      const pts = [[0, g], [476, g], [622, H + 140], [660, H + 140], [792, g + 4], [800, g], [W, g]];
      const n = Math.floor(W / COL) + 1, h = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = i * COL; let k = 0; while (k < pts.length - 2 && x > pts[k + 1][0]) k++;
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
        h[i] = y0 + (y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
      }
      return h;
    },
    inGorge(x) { return x > 470 && x < 805; },
    heightAt(h, x) {
      const f = Math.min(h.length - 1.001, Math.max(0, x / COL)), i = f | 0, t = f - i;
      return h[i] * (1 - t) + h[i + 1] * t;
    },
    COL
  };

  const rad = d => d * Math.PI / 180;
  const P = CZ.Physics = {
    G: 420, WIND_ACC: 15, SPEED: 7.4, DT: 1 / 120,
    vel(angleDeg, power, facing) { const a = rad(angleDeg), v = power * P.SPEED; return { vx: Math.cos(a) * v * facing, vy: -Math.sin(a) * v }; },
    // torre: local (lx, ly; ly<0 hacia arriba) ↔ mundo, tilt en grados (+ = cima hacia el Este = horario en canvas)
    toWorld(tilt, lx, ly) { const a = rad(tilt), c = Math.cos(a), s = Math.sin(a), p = CZ.ARENA.PIVOT; return { x: p.x + lx * c - ly * s, y: p.y + lx * s + ly * c }; },
    toLocal(tilt, x, y) { const a = rad(tilt), c = Math.cos(a), s = Math.sin(a), p = CZ.ARENA.PIVOT, dx = x - p.x, dy = y - p.y; return { x: dx * c + dy * s, y: -dx * s + dy * c }; },
    // centro del cuerpo de un tirador / agarrado (para hitbox y dibujo)
    PULL_LEAN: 35, // ° que se inclina el tirador hacia su base (hang rotado, DEIDARA v0.3)
    pullerHands(r) { const a = rad(P.PULL_LEAN) * (r.side === 0 ? -1 : 1); return { x: r.px + Math.sin(a) * 46, y: r.py - Math.cos(a) * 46 }; },
    pullerCenter(r) { const a = rad(P.PULL_LEAN) * (r.side === 0 ? -1 : 1); return { x: r.px + Math.sin(a) * 22, y: r.py - Math.cos(a) * 22 }; },
    grabWorld(tilt, r) { return P.toWorld(tilt, r.lx, r.ly); },            // manos del agarrado (grip) en el fuste
    grabBody(tilt, r) { const g = P.toWorld(tilt, r.lx, r.ly); return { x: g.x, y: g.y + 22 }; }, // cuerpo colgando
    // st = { tilt, ropes:[[],[]], terrain }; side = bando que dispara
    hitTest(st, x, y, side) {
      if (x < -120 || x > W + 120 || y > H + 40) return { type: 'out' };
      const T = CZ.TUNE, R2 = T.SOLDIER_HIT_R * T.SOLDIER_HIT_R, foe = st.ropes[side ^ 1];
      for (const r of foe) { const c = P.pullerCenter(r); if ((x - c.x) ** 2 + (y - c.y) ** 2 < R2) return { type: 'puller', rope: r }; }
      for (const r of foe) { const c = P.grabBody(st.tilt, r); if ((x - c.x) ** 2 + (y - c.y) ** 2 < R2) return { type: 'grabbed', rope: r }; }
      const l = P.toLocal(st.tilt, x, y), th = T.TOWER_HIT, pr = T.PROJ_R;
      if (l.y >= th.top - pr && l.y <= th.bottom && Math.abs(l.x) <= P.towerHW(l.y) + pr) return { type: 'tower', lx: l.x, ly: l.y };
      const pv = CZ.ARENA.PIVOT;
      if (y >= pv.y && Math.abs(x - pv.x) <= CZ.ARENA.PILLAR.hw + (y - pv.y) * 0.25) return { type: 'rock' };
      if (y >= CZ.Terrain.heightAt(st.terrain, x)) return { type: 'ground' };
      return null;
    },
    towerHW(ly) { const th = CZ.TUNE.TOWER_HIT, k = Math.max(0, Math.min(1, (ly - th.top) / (th.bottom - th.top))); return th.hwTop + (th.hwBot - th.hwTop) * k; },
    step(p, wind, dt) { p.vx += wind * P.WIND_ACC * dt; p.vy += P.G * dt; p.x += p.vx * dt; p.y += p.vy * dt; },
    simulate(st, side, x, y, vx, vy, wind) {
      const p = { x, y, vx, vy };
      for (let i = 0; i < 1800; i++) { P.step(p, wind, P.DT); const hit = P.hitTest(st, p.x, p.y, side); if (hit) return { x: p.x, y: p.y, hit }; }
      return { x: p.x, y: p.y, hit: { type: 'out' } };
    },
    // Torque continuo (lock §7): acc = (ropes_east − ropes_west)·PULL − DAMP·vel − UNTILT_DECAY·tilt
    torque(st, dt) {
      const T = CZ.TUNE, net = st.ropes[1].length - st.ropes[0].length;
      const acc = net * T.PULL - T.DAMP * st.tiltVel - T.UNTILT_DECAY * st.tilt;
      st.tiltVel += acc * dt; st.tilt += st.tiltVel * dt;
    }
  };
})();


// Geometría del brazo de la catapulta (sprite nativo 186x96, dispara a la DERECHA; east = espejo x).
// Rotaciones en radianes con el sentido del canvas (positivo = horario en pantalla). Brazo en reposo = horizontal hacia atrás.
// Se carga aquí (antes estaba solo en js/legacy, que no se incluye) para el fondo de reserva del menú en la versión web.
(function () {
  const rad = d => d * Math.PI / 180;
  const C = CZ.Cat = {
    PX: 99, PY: 41,            // pivote (DEIDARA-art.md)
    STONE: [24, 31],           // centro de la piedra en catapult_loaded (sale de aquí)
    // Polígono brazo+cubo(+piedra) recortado del sprite en runtime; el resto es chasis.
    ARM_POLY: [[0, 0], [52, 0], [52, 37], [91, 37], [91, 52], [44, 52], [44, 76], [0, 76]],
    // Armado (v0.2b): el brazo gira COCK° por grado de ángulo alrededor de COCK_ZERO (ahí queda horizontal).
    // Más ángulo → cubo más bajo / viga más empinada. 15° ≈ +37° (cubo arriba), 85° ≈ −23° (cubo abajo, apenas roza la hierba).
    // v0.2: COCK 0.33 sin offset (15→85 = 5°→28°, apenas visible). Siempre queda por debajo de release() → el barrido va hacia delante.
    COCK: 0.85,
    COCK_ZERO: 58,
    FOLLOW: 0.35,              // rad que el brazo sigue tras soltar
    cocked(angle) { return rad((C.COCK_ZERO - angle) * C.COCK); },
    // La piedra sale cuando su velocidad tangencial (giro horario) apunta al ángulo de tiro:
    // dirección pivote→piedra (y arriba) = ángulo + 90°.
    release(angle) {
      const sx = C.STONE[0] - C.PX, sy = C.STONE[1] - C.PY, d = Math.atan2(-sy, sx) * 180 / Math.PI;
      return rad(d - 90 - angle);
    },
    // Punto de salida de la piedra relativo al ancla bottom-center del sprite (x espejado por facing f).
    stoneLocal(rot, f) {
      const sx = C.STONE[0] - C.PX, sy = C.STONE[1] - C.PY, c = Math.cos(rot), s = Math.sin(rot);
      return { x: f * ((C.PX - 93) + sx * c - sy * s), y: (C.PY - 96) + sx * s + sy * c };
    }
  };
})();
