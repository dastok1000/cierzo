// Menús, HUD y overlays dibujados en canvas + botones con hit-test (ratón y teclado).
(function () {
  const W = CZ.W, H = CZ.H, T = CZ.T, G = CZ.Game, A = CZ.Art;
  const U = CZ.UI = { buttons: [], focus: 0, mouse: { x: -1, y: -1 } };

  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  U.rrect = rrect;
  function panel(ctx, x, y, w, h, a, wood) {
    if (wood && CZ.has('panel')) { CZ.slice9(ctx, CZ.IMG.panel, x, y, w, h, [110, 110, 110, 110], 0.5); ctx.fillStyle = 'rgba(20,12,6,0.35)'; ctx.fillRect(x + 40, y + 40, w - 80, h - 80); return; }
    ctx.fillStyle = `rgba(18,16,28,${a == null ? 0.72 : a})`; rrect(ctx, x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = 'rgba(255,230,190,0.25)'; ctx.lineWidth = 2; ctx.stroke(); }
  function text(ctx, s, x, y, size, color, align, weight) {
    ctx.font = `${weight || 'bold'} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color || '#fff'; ctx.fillText(s, x, y);
  }
  U.text = text;
  function stext(ctx, s, x, y, size, color) { // texto con sombra para leerse sobre el fondo pintado
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillStyle = 'rgba(15,10,25,0.55)'; ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    const w = ctx.measureText(s).width; rrect(ctx, x - w / 2 - 12, y - size * 0.75, w + 24, size * 1.5, 8); ctx.fill();
    text(ctx, s, x, y, size, color); ctx.restore();
  }

  function button(ctx, label, x, y, w, h, action, opt) {
    const idx = U.buttons.length;
    U.buttons.push({ x, y, w, h, action });
    const m = U.mouse, hover = m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
    if (hover) U.focus = idx;
    const on = U.focus === idx;
    if (CZ.has('btn')) {
      const im = (on && U.pressed) ? CZ.IMG.btnP : on ? CZ.IMG.btnH : CZ.IMG.btn;
      CZ.slice9(ctx, im, x, y, w, h, [22, 36, 22, 36], Math.min(1, h / 99 * 1.4));
      if (opt && opt.primary) { ctx.fillStyle = 'rgba(255,200,90,' + (on ? 0.16 : 0.08) + ')'; rrect(ctx, x + 8, y + 6, w - 16, h - 12, 6); ctx.fill(); }
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
      text(ctx, label, x + w / 2, y + h / 2 + 1, (opt && opt.size) || 24, on ? '#fff6dc' : '#F4E6C8');
      ctx.restore();
      return;
    }
    ctx.fillStyle = (opt && opt.primary) ? (on ? '#f0b54e' : '#c98d2e') : (on ? 'rgba(255,220,160,0.92)' : 'rgba(255,240,220,0.14)');
    rrect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = on ? '#fff3d6' : 'rgba(255,230,190,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, (opt && opt.size) || 24, on || (opt && opt.primary) ? '#2a1a10' : '#f7ead8');
  }

  function backdrop(ctx) {
    if (CZ.has('menuBg')) { ctx.drawImage(CZ.IMG.menuBg, 0, 0, W, H); ctx.fillStyle = 'rgba(10,8,20,0.22)'; ctx.fillRect(0, 0, W, H); return; }
    if (!U.bgWorld) { const s = 12345; U.bgWorld = { terrain: CZ.Terrain.generate(s) }; }
    A.sky(ctx, G.time, 3);
    A.terrain(ctx, U.bgWorld.terrain);
    // No llamar a A.catapult si falta CZ.Cat o si menuBg ya está (el return de arriba lo cubre).
    if (CZ.Cat && !CZ.has('menuBg')) {
      A.catapult(ctx, 268, CZ.Terrain.GROUND, 0, 40, 0, false, G.time);
      A.catapult(ctx, W - 268, CZ.Terrain.GROUND, 1, 40, 0, false, G.time);
    }
    A.flag(ctx, 64, CZ.Terrain.GROUND, A.COLORS[0], 3, G.time); A.flag(ctx, W - 64, CZ.Terrain.GROUND, A.COLORS[1], 3, G.time);
    ctx.fillStyle = 'rgba(10,8,20,0.35)'; ctx.fillRect(0, 0, W, H);
  }
  function titleBlock(ctx, y) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    text(ctx, T.title, W / 2, y, 92, '#F4E6C8');
    text(ctx, T.title_en, W / 2, y + 58, 22, 'rgba(255,230,200,0.7)', 'center', 'normal');
    text(ctx, T.tagline, W / 2, y + 92, 26, '#ffd79a');
    ctx.restore();
  }

  U.draw = function (ctx) {
    U.buttons = [];
    const s = G.screen;
    if (s === 'play') return U.drawPlay(ctx);
    backdrop(ctx);
    const bw = 340, bx = W / 2 - bw / 2;
    if (s === 'menu') {
      titleBlock(ctx, 120);
      text(ctx, T.menu_sub, W / 2, 255, 20, 'rgba(255,240,220,0.9)', 'center', 'normal');
      panel(ctx, bx - 60, 272, bw + 120, 340, 0.8, true);
      const items = [[T.menu_play_ai, () => U.go('aiSelect')], [T.menu_play_2p, () => G.newMatch('2p')], [T.menu_how, () => U.go('how')],
        [T.menu_options, () => U.go('options')], [T.menu_credits, () => U.go('credits')]];
      items.forEach(([l, a], i) => button(ctx, l, bx, 300 + i * 58, bw, 50, a, { primary: i < 2 }));
      text(ctx, T.x_version + ' · ' + T.faction_west + ' vs ' + T.faction_east, W / 2, H - 22, 15, 'rgba(255,240,220,0.55)', 'center', 'normal');
    } else if (s === 'aiSelect') {
      titleBlock(ctx, 120);
      panel(ctx, bx - 60, 262, bw + 120, 330, 0.8, true);
      text(ctx, T.opt_difficulty, W / 2, 292, 28, '#F4E6C8');
      [['opt_diff_easy', 'easy'], ['opt_diff_normal', 'normal'], ['opt_diff_hard', 'hard']].forEach(([k, d], i) =>
        button(ctx, T[k] + (G.diff === d ? '  ✓' : ''), bx, 322 + i * 58, bw, 50, () => { G.diff = d; G.newMatch('ai'); }, { primary: true }));
      button(ctx, T.menu_back, bx, 504, bw, 46, () => U.go('menu'));
    } else if (s === 'how') {
      panel(ctx, 200, 60, 880, 590, 0.85, true);
      text(ctx, T.menu_how, W / 2, 115, 40, '#ffd79a');
      const lines = [T.how_1, T.how_2, T.how_3, T.how_4, T.x_wind_rule, '', T.x_how_ctrl_1, CZ.TH(T.x_how_ctrl_2, T.x_how_ctrl_2_touch), T.x_how_ctrl_3];
      lines.forEach((l, i) => text(ctx, l, W / 2, 175 + i * 40, i < 5 ? (i === 3 ? 16 : 21) : 16, i < 5 ? '#fff' : 'rgba(255,240,220,0.85)', 'center', i < 5 ? 'bold' : 'normal'));
      button(ctx, T.menu_back, bx, 560, bw, 50, () => U.go('menu'));
    } else if (s === 'options') {
      panel(ctx, 290, 110, 700, 480, 0.85, true);
      text(ctx, T.menu_options, W / 2, 170, 40, '#ffd79a');
      const yes = v => v ? 'Sí' : 'No';
      button(ctx, T.opt_sound + ': ' + yes(G.opts.sound), bx - 60, 226, bw + 120, 50, () => { G.opts.sound = !G.opts.sound; CZ.Sfx.on = G.opts.sound; U.save(); });
      button(ctx, T.opt_music + ': ' + yes(G.opts.music), bx - 60, 286, bw + 120, 50, () => { G.opts.music = !G.opts.music; CZ.Music.on = G.opts.music; U.save(); });
      const dl = { easy: T.opt_diff_easy, normal: T.opt_diff_normal, hard: T.opt_diff_hard }, order = ['easy', 'normal', 'hard'];
      button(ctx, T.opt_difficulty + ': ' + dl[G.diff], bx - 60, 346, bw + 120, 50, () => { G.diff = order[(order.indexOf(G.diff) + 1) % 3]; U.save(); });
      button(ctx, T.menu_back, bx, 490, bw, 50, () => U.go('menu'));
    } else if (s === 'credits') {
      panel(ctx, 290, 100, 700, 500, 0.85, true);
      text(ctx, T.credits_title, W / 2, 160, 40, '#ffd79a');
      [[T.credits_design, 'Equipo Cierzo'], [T.credits_code, 'Sasori (build) · física y IA propias'], [T.credits_art, 'Deidara (sprites, fondos y FX)'],
        [T.credits_audio, 'Deidara (música) · SFX WebAudio']].forEach(([k, v], i) => {
        text(ctx, k, W / 2, 225 + i * 58, 22, '#ffd79a'); text(ctx, v, W / 2, 250 + i * 58, 19, '#fff', 'center', 'normal');
      });
      text(ctx, T.credits_thanks, W / 2, 470, 22, '#fff');
      button(ctx, T.menu_back, bx, 515, bw, 50, () => U.go('menu'));
    }
  };

  U.go = function (s) { G.screen = s; U.focus = 0; CZ.Sfx.click(); };
  U.save = function () { try { localStorage.setItem('cierzo_opts', JSON.stringify({ o: G.opts, d: G.diff })); } catch (e) {} };
  U.load = function () { try { const v = JSON.parse(localStorage.getItem('cierzo_opts')); if (v) { Object.assign(G.opts, v.o); G.diff = v.d || G.diff; } } catch (e) {} CZ.Sfx.on = G.opts.sound; CZ.Music.on = G.opts.music !== false; };

  function windPanel(ctx) {
    const w = G.wind, cx = W / 2, y = 44, sc = 1 + G.windPulse * 0.15;
    ctx.save(); ctx.translate(cx, y); ctx.scale(sc, sc);
    panel(ctx, -150, -38, 300, 76, 0.78);
    text(ctx, T.hud_wind, 0, -25, 14, 'rgba(255,240,220,0.75)');
    const label = w === 0 ? T.hud_wind_calm : (w < 0 ? T.hud_wind_left + ' ' + (-w) : T.hud_wind_right + ' ' + w);
    // barras de fuerza
    for (let i = 0; i < 10; i++) for (const d of [-1, 1]) {
      const on = Math.sign(w) === d && i < Math.abs(w);
      ctx.fillStyle = on ? (Math.abs(w) >= 7 ? '#ff8a5c' : '#9fd8ff') : 'rgba(255,255,255,0.15)';
      ctx.fillRect(d < 0 ? -12 - i * 13 : 2 + i * 13, 16, 10, 12);
    }
    // flecha (sprite Deidara v0.2: largo y alpha según fuerza; badge 'calma' si 0) o vectorial de fallback
    const k = Math.abs(w) / 10;
    if (w === 0 && CZ.has('windC')) ctx.drawImage(CZ.IMG.windC, -13, -15, 26, 26);
    else if (w !== 0 && CZ.has('windR') && CZ.has('windL')) {
      const im = w > 0 ? CZ.IMG.windR : CZ.IMG.windL, aw = 142 * 0.55 * (0.5 + 0.5 * k), ah = 48 * 0.55;
      ctx.globalAlpha = 0.65 + 0.35 * k; ctx.drawImage(im, -aw / 2, -2 - ah / 2, aw, ah); ctx.globalAlpha = 1;
    } else if (w !== 0) {
      const d = Math.sign(w), L = 18 + Math.abs(w) * 9;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-d * L / 2, -2); ctx.lineTo(d * L / 2, -2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(d * (L / 2 + 10), -2); ctx.lineTo(d * L / 2, -9); ctx.lineTo(d * L / 2, 5); ctx.fill();
    }
    ctx.restore();
    stext(ctx, label + (G.windGust ? '  · ' + T.x_gust : ''), cx, y + 56, 18, G.windGust ? '#ffb27a' : '#CFE3F0');
  }

  // Panel de bando: nombre + cuerdas activas (pips 0..MAX_ROPES). Sin HP/score (lock).
  function sidePanel(ctx, side) {
    const x = side === 0 ? 20 : W - 300, y = 16, col = A.COLORS[side], M = CZ.TUNE.MAX_ROPES, n = G.ropes[side].length;
    const active = G.turn === side && G.phase !== 'over' && G.phase !== 'countdown';
    panel(ctx, x, y, 280, 74, active ? 0.85 : 0.6);
    if (active) { ctx.strokeStyle = col.light; ctx.lineWidth = 3; rrect(ctx, x + 1, y + 1, 278, 72, 12); ctx.stroke(); }
    const who = G.mode === 'ai' ? '' : (side === 0 ? T.hud_player1 : T.hud_player2) + ' · ';
    text(ctx, who + G.sideName(side), x + 14, y + 18, 16, col.light, 'left');
    const lbl = G.mode === 'ai' ? (side === 0 ? T.hud_rope_you : T.hud_rope_enemy) : T.rope;
    text(ctx, lbl + ' ' + n + '/' + M, x + 14, y + 48, 15, '#fff', 'left', 'normal');
    for (let i = 0; i < M; i++) {
      const px = x + 150 + i * 24, on = i < n;
      ctx.fillStyle = on ? col.main : 'rgba(255,255,255,0.12)'; rrect(ctx, px, y + 38, 18, 20, 5); ctx.fill();
      if (on) { ctx.strokeStyle = col.glow; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
  }
  // Medidor de inclinación: aguja = tilt; marcas rojas en ±TILT_FALL. + = Este.
  function tiltGauge(ctx) {
    const F = CZ.TUNE.TILT_FALL, cx = W / 2, y = H - 118, half = 200, span = F * 1.25;
    panel(ctx, cx - half - 24, y - 26, half * 2 + 48, 52, 0.72);
    const gx = v => cx + Math.max(-1, Math.min(1, v / span)) * half;
    const gr = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
    gr.addColorStop(0, A.COLORS[0].main); gr.addColorStop(0.5, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, A.COLORS[1].main);
    ctx.fillStyle = gr; ctx.fillRect(cx - half, y + 2, half * 2, 10);
    ctx.fillStyle = '#ff5a4a'; for (const s of [-1, 1]) ctx.fillRect(gx(s * F) - 2, y - 2, 4, 18);
    const nx = gx(G.tilt);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(nx, y + 1); ctx.lineTo(nx - 7, y - 11); ctx.lineTo(nx + 7, y - 11); ctx.fill();
    const t = G.tilt, dirTxt = Math.abs(t) < 0.5 ? '' : (t < 0 ? T.x_tilt_west : T.x_tilt_east);
    text(ctx, T.hud_tilt + ' ' + Math.abs(t).toFixed(1) + '° / ' + F + '°  ' + dirTxt, cx, y - 15, 13, 'rgba(255,240,220,0.9)', 'center', 'normal');
  }

  U.drawPlay = function (ctx) {
    const dt = Math.min(0.05, G.time - (U._lt || G.time)); U._lt = G.time;
    U.slingNudge = Math.max(0, (U.slingNudge || 0) - dt * 1.5);
    ctx.save();
    if (G.shake > 0) ctx.translate((Math.random() - .5) * G.shake, (Math.random() - .5) * G.shake);
    A.arena(ctx, G, dt); // cámara estática (lock §2)
    const pl = G.players[G.turn];
    if ((G.phase === 'aim' && (pl.dragging || U.kbAim)) || G.phase === 'ai') A.tensionArrow(ctx, G.turn, pl.angle, pl.power, G.phase === 'ai' ? 0.6 : 1);
    ctx.restore();

    sidePanel(ctx, 0); sidePanel(ctx, 1);
    windPanel(ctx);
    if (G.phase !== 'countdown') tiltGauge(ctx);

    const col = A.COLORS[G.turn];
    if (!G.overlay && G.phase !== 'over') U.focus = -1;
    if (G.phase !== 'over' && G.phase !== 'countdown' && G.phase !== 'falling') {
      const human = !G.isAI(G.turn);
      panel(ctx, W / 2 - 320, H - 78, 640, 62, 0.75);
      text(ctx, G.playerName(G.turn), W / 2 - 225, H - 47, 19, col.light);
      text(ctx, T.hud_angle + ' ' + Math.round(pl.angle) + '°', W / 2 - 70, H - 47, 20, '#fff');
      text(ctx, T.hud_power + ' ' + Math.round(pl.power), W / 2 + 65, H - 47, 20, '#fff');
      if (human && G.phase === 'aim' && !G.overlay) button(ctx, T.hud_fire, W / 2 + 160, H - 70, 148, 46, () => { U.kbAim = true; G.fire(); }, { primary: true, size: 22 });
      else text(ctx, G.phase === 'ai' ? '…' : '', W / 2 + 235, H - 47, 22, '#fff');
      if (!G.overlay) button(ctx, T.pause, W - 120, 100, 100, 34, () => { G.overlay = 'pause'; U.focus = 0; }, { size: 16 });
    }
    if (G.phase === 'countdown') {
      const c = G.cd, n = Math.ceil(c - 0.8);
      ctx.fillStyle = 'rgba(10,8,20,0.25)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, W / 2 - 330, 170, 660, 80, 0.8);
      text(ctx, T.faction_west, W / 2 - 170, 210, 30, A.COLORS[0].light);
      text(ctx, T.x_vs, W / 2, 210, 20, '#fff', 'center', 'normal');
      text(ctx, T.faction_east, W / 2 + 170, 210, 30, A.COLORS[1].light);
      const label = n > 0 ? String(n) : T.countdown_ready, ph = (c - 0.8) - Math.floor(c - 0.8), sc = n > 0 ? 1 + ph * 0.4 : 1.1;
      ctx.save(); ctx.translate(W / 2, 330); ctx.scale(sc, sc); ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 10;
      text(ctx, label, 0, 0, n > 0 ? 110 : 76, n > 0 ? '#fff4cf' : '#ffd79a'); ctx.restore();
    } else if (G.banner && G.phase !== 'over' && G.phase !== 'falling') {
      ctx.globalAlpha = Math.min(1, G.banner.t * 2); panel(ctx, W / 2 - 230, 470, 460, 74, 0.8); // sobre el peñón: no tapa la torre
      text(ctx, G.banner.text, W / 2, 497, 28, col.light);
      text(ctx, T.x_turn + ' ' + G.turnNo + (G.banner.sub ? ' · ' + G.banner.sub : ''), W / 2, 527, 16, '#fff', 'center', 'normal');
      ctx.globalAlpha = 1;
    }
    if (G.toast) { ctx.globalAlpha = Math.min(1, G.toast.t * 2); stext(ctx, G.toast.text, Math.max(170, Math.min(W - 170, G.toast.x)), G.toast.y, 22, '#fff4cf'); ctx.globalAlpha = 1; }

    if (G.overlay === 'pause') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, W / 2 - 220, 175, 440, 360, 0.85, true);
      text(ctx, T.pause, W / 2, 235, 38, '#ffd79a');
      button(ctx, T.resume, W / 2 - 150, 280, 300, 50, () => { G.overlay = null; }, { primary: true });
      button(ctx, T.resign, W / 2 - 150, 345, 300, 50, () => { G.overlay = 'confirm'; U.focus = 1; });
      button(ctx, T.result_menu, W / 2 - 150, 410, 300, 50, () => { G.overlay = null; U.go('menu'); });
    } else if (G.overlay === 'confirm') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, W / 2 - 290, 225, 580, 230, 0.85, true);
      text(ctx, T.confirm_resign, W / 2, 295, 26, '#fff');
      button(ctx, T.yes, W / 2 - 200, 350, 180, 50, () => G.resign(), { primary: true });
      button(ctx, T.no, W / 2 + 20, 350, 180, 50, () => { G.overlay = 'pause'; U.focus = 0; });
    }
    if (G.phase === 'over' && G.result && G.result.t > 0.9) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, W / 2 - 330, 170, 660, 330, 0.85, true);
      text(ctx, G.result.title, W / 2, 250, 56, '#ffd79a');
      text(ctx, G.result.body, W / 2, 315, 23, '#fff');
      text(ctx, T.x_turn + ' ' + G.turnNo, W / 2, 352, 17, 'rgba(255,240,220,0.7)', 'center', 'normal');
      button(ctx, T.result_again, W / 2 - 230, 395, 220, 54, () => G.newMatch(), { primary: true });
      button(ctx, T.result_menu, W / 2 + 10, 395, 220, 54, () => U.go('menu'));
    }
  };
})();
