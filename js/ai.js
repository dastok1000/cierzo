// IA del pivote: mismo espacio ángulo×potencia y misma física/viento que el jugador (lock §8).
// Objetivo: agarrar el fuste si ropes_self < MAX; si el rival lleva ventaja (o ya tengo 5) intenta snipar
// a sus tiradores del puente (defensa primaria v1.2). Error uniforme según dificultad + lectura parcial del viento.
CZ.AI = {
  ERR: { easy: { a: 7, p: 9, w: 0.35, snipe: 0.25 }, normal: { a: 4, p: 5, w: 0.7, snipe: 0.55 }, hard: { a: 2, p: 2.5, w: 0.95, snipe: 0.8 } },
  goal(game, side) {
    const e = this.ERR[game.diff] || this.ERR.normal, mine = game.ropes[side].length, foe = game.ropes[side ^ 1].length;
    if (foe === 0) return 'grab';
    if (mine >= CZ.TUNE.MAX_ROPES) return 'snipe';
    const losing = side === 1 ? game.tilt < -4 : game.tilt > 4; // la torre va hacia el rival
    return (foe > mine || losing) && Math.random() < e.snipe ? 'snipe' : 'grab';
  },
  plan(game, side) {
    const e = this.ERR[game.diff] || this.ERR.normal, P = CZ.Physics, f = side === 0 ? 1 : -1;
    const goal = this.goal(game, side), wind = game.wind * e.w, o = CZ.ARENA.SLING[side];
    const st = { tilt: game.tilt, ropes: game.ropes, terrain: game.terrain };
    const foe = game.ropes[side ^ 1];
    const tgt = P.toWorld(game.tilt, 0, -190);
    let best = null;
    for (let a = 10; a <= 80; a += 2) for (let p = 30; p <= 100; p += 2) {
      const v = P.vel(a, p, f), s = P.simulate(st, side, o.x, o.y, v.vx, v.vy, wind);
      let score;
      if (goal === 'snipe') {
        if (s.hit.type === 'puller' || s.hit.type === 'grabbed') score = s.hit.type === 'puller' ? -1000 : -800;
        else score = Math.min(...foe.map(r => { const c = P.pullerCenter(r); return Math.hypot(s.x - c.x, s.y - c.y); }));
      } else {
        score = s.hit.type === 'tower' ? -1000 + Math.abs(s.hit.ly + 190) * 0.5 : Math.hypot(s.x - tgt.x, s.y - tgt.y);
        if (s.hit.type === 'puller' || s.hit.type === 'grabbed') score = -900;
      }
      if (!best || score < best.score) best = { a, p, score };
    }
    const g = () => Math.random() * 2 - 1;
    return { goal, angle: Math.max(CZ.TUNE.ANG_MIN, Math.min(CZ.TUNE.ANG_MAX, best.a + g() * e.a)), power: Math.max(10, Math.min(100, best.p + g() * e.p)) };
  }
};
