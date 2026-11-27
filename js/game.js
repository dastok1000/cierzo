// Bucle de partida del pivote (mechanics-lock v1.2): countdown → turnos alternos → honda → grab/cuerda o snipe →
// torque continuo sobre `tilt` → vuelco (|tilt| ≥ TILT_FALL) hacia el lado con más cuerdas = gana ese lado.
// Legacy artillería (roca / HP ídolo / brazo catapulta / trazador) congelado en js/legacy/ (no se carga).
(function () {
  const W = CZ.W, T = CZ.T, A_ = CZ.ARENA;
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const G = CZ.Game = {
    screen: 'menu', mode: 'ai', diff: 'normal',
    opts: { sound: true, music: true },
    starter: 0, time: 0,
    COUNTDOWN: 3.8, SETTLE: 1.0, FALL_REST: 62,
    isAI(side) { return this.mode === 'ai' && side === 1; },
    sideName(side) { return side === 0 ? T.faction_west : T.faction_east; },
    playerName(side) {
      if (this.mode === 'ai') return side === 0 ? T.hud_turn_you : T.hud_turn_ai;
      return (side === 0 ? T.hud_player1 : T.hud_player2) + ' · ' + this.sideName(side);
    },
    state() { return { tilt: this.tilt, ropes: this.ropes, terrain: this.terrain }; },

    newMatch(mode, opt) {
      if (mode) this.mode = mode;
      if (CZ.Music) CZ.Music.nextBattle();
      this.terrain = CZ.Terrain.generate();
      this.tilt = 0; this.tiltVel = 0;
      this.ropes = [[], []];           // rope = { side, slot, px, py, lx, ly, t }
      this.players = [0, 1].map(() => ({ angle: 45, power: 60, pull: 0, pullVis: 0 }));
      this.turn = this.starter; this.starter ^= 1;
      this.wind = randInt(-5, 5); this.windGust = false; this.windPulse = 1;
      this.proj = null; this.fallers = []; this.particles = []; this.shake = 0; this.toast = null;
      this.turnNo = 1; this.result = null; this.overlay = null; this.banner = null; this.winner = -1; this.crushed = [false, false];
      this.screen = 'play';
      this.phase = 'countdown'; this.cd = (opt && opt.skipCountdown) ? 0 : this.COUNTDOWN;
      if (this.cd <= 0) this.beginTurn(true);
    },

    nextWind() { // viento fuerte (lock §6): cada turno deriva ±4 (−10..10), 25 % racha nueva
      this.windGust = Math.random() < 0.25;
      this.wind = this.windGust ? randInt(-10, 10) : clamp(this.wind + randInt(-4, 4), -10, 10);
      this.windPulse = 1;
    },
    beginTurn(first) {
      if (!first) this.nextWind();
      this.banner = { text: this.playerName(this.turn), sub: this.windGust ? T.x_gust : '', t: 1.3 };
      this.players[this.turn].pull = 0; this.players[this.turn].pullVis = 0;
      if (this.isAI(this.turn)) { this.phase = 'ai'; this.aiTimer = 1.0; this.aiPlan = CZ.AI.plan(this, this.turn); }
      else this.phase = 'aim';
    },

    fire() {
      if (this.phase !== 'aim' && this.phase !== 'ai') return;
      const pl = this.players[this.turn], f = this.turn === 0 ? 1 : -1, o = A_.SLING[this.turn];
      const v = CZ.Physics.vel(pl.angle, pl.power, f);
      this.proj = { x: o.x, y: o.y, vx: v.vx, vy: v.vy, side: this.turn, acc: 0, rot: 0, n: 0 };
      pl.pull = 0; pl.pullVis = 0; pl.snap = 1; pl.dragging = false;
      this.phase = 'fly';
      CZ.Sfx.launch();
    },

    addRope(side, lx, ly) {
      const used = this.ropes[side].map(r => r.slot);
      let slot = 0; while (used.includes(slot)) slot++;
      const s = A_.slot(side, slot);
      this.ropes[side].push({ side, slot, px: s.x, py: s.y, lx, ly, t: 0 });
    },
    breakRope(rope, how) {
      const L = this.ropes[rope.side], i = L.indexOf(rope); if (i < 0) return;
      L.splice(i, 1);
      const g = CZ.Physics.grabBody(this.tilt, rope), dir = rope.side === 0 ? -1 : 1;
      this.faller(g.x, g.y, rope.side, (Math.random() - .5) * 80, -40);              // el agarrado cae
      const pc = CZ.Physics.pullerCenter(rope);
      this.faller(pc.x, pc.y, rope.side, dir * 90 + (Math.random() - .5) * 40, -160); // el tirador sale volando
      this.burst(how === 'grabbed' ? g.x : pc.x, how === 'grabbed' ? g.y : pc.y, 0.7);
      CZ.Sfx.snap();
    },
    faller(x, y, side, vx, vy) { this.fallers.push({ x, y, vx, vy, side, rot: 0, vr: (Math.random() - .5) * 14, life: 3 }); },

    impact(hit) {
      const pr = this.proj, me = pr.side, Tn = CZ.TUNE;
      let msg = T.x_miss;
      if (hit.type === 'tower') {
        if (this.ropes[me].length < Tn.MAX_ROPES) {
          const sgn = hit.lx === 0 ? (me === 0 ? -1 : 1) : Math.sign(hit.lx);
          const ly = clamp(hit.ly, Tn.TOWER_HIT.top + 4, Tn.TOWER_HIT.bottom - 30);
          this.addRope(me, sgn * (CZ.Physics.towerHW(ly) + 1), ly);
          msg = T.x_grab; CZ.Sfx.grab();
        } else { msg = T.x_rope_max; this.faller(pr.x, pr.y, me, -pr.vx * 0.2, -60); CZ.Sfx.thud(); }
        this.burst(pr.x, pr.y, 0.5);
      } else if (hit.type === 'puller' || hit.type === 'grabbed') {
        this.breakRope(hit.rope, hit.type);
        this.faller(pr.x, pr.y, me, pr.vx * 0.3, -80);
        msg = hit.type === 'puller' ? T.x_snipe : T.x_snipe_grab; this.shake = 6;
      } else {
        if (hit.type === 'out') msg = CZ.Terrain.inGorge(pr.x) ? T.x_gorge : T.x_out;
        else if (hit.type === 'rock' || CZ.Terrain.inGorge(pr.x)) msg = T.x_gorge;
        if (hit.type !== 'out') { this.faller(pr.x, pr.y, me, pr.vx * 0.15, -70); this.burst(pr.x, pr.y, 0.6); CZ.Sfx.thud(); }
      }
      this.toast = { text: msg, t: 1.5, x: pr.x, y: clamp(pr.y - 40, 170, 560) };
      this.lastHit = hit.type;
      this.proj = null;
      this.phase = 'settle'; this.settleT = this.SETTLE;
    },

    burst(x, y, m) {
      const n = Math.round(14 * (m || 1));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 160;
        this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.5 + Math.random() * 0.6, max: 1.1, r: 2 + Math.random() * 3,
          c: Math.random() < .5 ? '#cbb89a' : '#8f7a5c', g: 1 });
      }
      if (CZ.has && CZ.has('dust')) for (let i = 0; i < 3; i++) {
        const life = 0.5 + Math.random() * 0.4;
        this.particles.push({ spr: 'dust', kind: 'dust', x: x + (Math.random() - .5) * 20, y, vx: this.wind * 20, vy: -20, rot: Math.random() * 6, vr: 0.5, life, max: life, g: 0, s: 0.9 });
      }
    },

    // Fin: vuelco hacia el lado con más cuerdas → gana ese lado (lock v1.2 §7). Copy: la estatua rival cae.
    checkFall() {
      const F = CZ.TUNE.TILT_FALL;
      if (this.tilt <= -F) this.startFall(0); else if (this.tilt >= F) this.startFall(1);
    },
    startFall(winner) {
      this.winner = winner; this.phase = 'falling'; this.proj = null; this.overlay = null; this.fallT = 0;
      this.tiltVel = (winner === 0 ? -1 : 1) * Math.max(4, Math.abs(this.tiltVel));
      CZ.Sfx.crumble();
    },
    land() {
      const loser = this.winner ^ 1, bx = A_.BASE[loser].x;
      this.crushed[loser] = true; this.shake = 20;
      const tip = CZ.Physics.toWorld(this.tilt, 0, -290);
      this.burst(tip.x, tip.y, 2); this.burst(bx, A_.BASE[loser].y - 50, 2.5);
      for (const r of this.ropes[loser].slice()) this.breakRope(r, 'puller');
      CZ.Sfx.boom(true);
      let title, body, win;
      if (this.mode === 'ai') { win = this.winner === 0; title = win ? T.win_title : T.lose_title; body = win ? T.win_body : T.lose_body; }
      else { win = true; title = T.win_title; body = T.win_body_2p.replace('{n}', this.winner + 1) + ' ' + this.sideName(this.winner); }
      this.finish(title, body, win);
    },
    finish(title, body, win) { this.result = { title, body, t: 0 }; this.phase = 'over'; this.overlay = null; CZ.Sfx.fanfare(win); },
    resign() {
      const loser = this.mode === 'ai' ? 0 : this.turn;
      if (this.mode === 'ai') this.finish(T.lose_title, T.lose_resign, false);
      else this.finish(T.win_title, T.win_body_2p.replace('{n}', (loser ^ 1) + 1) + ' ' + this.sideName(loser ^ 1), true);
    },

    update(dt, input) {
      this.time += dt;
      if (this.screen !== 'play' || this.overlay) return;
      this.windPulse = Math.max(0, this.windPulse - dt * 1.5);
      if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
      if (this.toast) { this.toast.t -= dt; if (this.toast.t <= 0) this.toast = null; }
      this.shake = Math.max(0, this.shake - dt * 40);
      for (const p of this.players) p.snap = Math.max(0, (p.snap || 0) - dt * 4);
      for (const L of this.ropes) for (const r of L) r.t = Math.min(1, r.t + dt * 3);
      if (this.result) this.result.t += dt;

      if (this.phase === 'countdown') {
        const before = Math.ceil(this.cd - 0.8); this.cd -= dt; const after = Math.ceil(this.cd - 0.8);
        if (after !== before && after >= 0) CZ.Sfx.beep(after === 0);
        if (this.cd <= 0) this.beginTurn(true);
      } else if (this.phase === 'falling') {
        const dir = this.winner === 0 ? -1 : 1;
        this.tiltVel += dir * 160 * dt; this.tilt += this.tiltVel * dt; this.fallT += dt;
        if (Math.abs(this.tilt) >= this.FALL_REST) { this.tilt = dir * this.FALL_REST; this.land(); }
      } else if (this.phase !== 'over') {
        // Anti-stall: tilt integra solo en vuelo/resolución (fly/settle); PAUSADO al apuntar (aim/ai) y en countdown → sin ventaja por tardar.
        if (this.phase === 'fly' || this.phase === 'settle') CZ.Physics.torque(this, dt);
        this.checkFall();
      }

      const pl = this.players[this.turn];
      const Tn = CZ.TUNE;
      pl.grabFx = Math.max(0, (pl.grabFx || 0) - dt * 3);
      if (this.phase === 'aim' && pl.dragging && pl.aimPower !== undefined) {
        // drag honda: seguimiento suave (crítico, ~40 ms) hacia el objetivo del puntero → sin saltos; pull = power/100
        const k = Math.min(1, dt * 25);
        pl.angle += (pl.aimAngle - pl.angle) * k; pl.power += (pl.aimPower - pl.power) * k;
        pl.pull = pl.power / 100;
      } else if (this.phase === 'aim' && input) {
        const sp = input.fine ? 10 : 38;
        pl.angle = clamp(pl.angle + input.da * sp * dt, Tn.ANG_MIN, Tn.ANG_MAX);
        pl.power = clamp(pl.power + input.dp * sp * dt, 10, 100);
      }
      if (this.phase === 'aim' || this.phase === 'ai' || this.phase === 'countdown') // bolsillo visual suavizado (también al cancelar)
        pl.pullVis = (pl.pullVis || 0) + (pl.pull - (pl.pullVis || 0)) * Math.min(1, dt * 18);
      if (this.phase === 'aim') { /* drag/teclado resueltos arriba */ } else if (this.phase === 'ai') {
        const k = Math.min(1, dt * 3);
        pl.angle += (this.aiPlan.angle - pl.angle) * k; pl.power += (this.aiPlan.power - pl.power) * k;
        pl.pull = Math.min(1, pl.pull + dt * 1.4);
        this.aiTimer -= dt;
        if (this.aiTimer <= 0) { pl.angle = this.aiPlan.angle; pl.power = this.aiPlan.power; this.fire(); }
      } else if (this.phase === 'fly' && this.proj) {
        const pr = this.proj; pr.acc += dt;
        while (pr.acc >= CZ.Physics.DT && this.proj) {
          pr.acc -= CZ.Physics.DT; pr.n++;
          CZ.Physics.step(pr, this.wind, CZ.Physics.DT);
          pr.rot += 9 * CZ.Physics.DT * Math.sign(pr.vx || 1);
          const hit = CZ.Physics.hitTest(this.state(), pr.x, pr.y, pr.side);
          if (hit) this.impact(hit);
        }
      } else if (this.phase === 'settle') {
        this.settleT -= dt;
        if (this.settleT <= 0) { this.turn ^= 1; this.turnNo++; this.beginTurn(); }
      }

      for (const f of this.fallers) { f.vy += 520 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; f.life -= dt; }
      this.fallers = this.fallers.filter(f => f.life > 0 && f.y < CZ.H + 60);
      for (const p of this.particles) {
        p.life -= dt; p.vy += 520 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt;
      }
      this.particles = this.particles.filter(p => p.life > 0);
    }
  };
})();
