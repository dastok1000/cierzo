// Arte 100 % procedural en canvas: cielo, montañas, nubes, terreno, fortalezas, ídolos, catapultas, proyectil.
(function () {
  const W = CZ.W, H = CZ.H;
  // Paleta HUD de DEIDARA-art.md: Ocaso #7A4FC4/#3D3A63 · Alba #E8A93A/#C9775B
  const COLORS = [
    { main: '#7A4FC4', dark: '#3D3A63', light: '#b9a0f0', glow: '#d8c8ff' }, // Oeste · Torre del Ocaso
    { main: '#E8A93A', dark: '#C9775B', light: '#f4d27e', glow: '#fff0a8' }  // Este · Torre del Alba
  ];
  // Sprites de Deidara (assets/). Si alguno falla al cargar, se usa el dibujo procedural como fallback.
  const IMG = CZ.IMG = {};
  const LIST = {
    bg: 'assets/bg/valley.png', cat: 'assets/engine/catapult.png', catL: 'assets/engine/catapult_loaded.png',
    stone: 'assets/proj/stone.png', idol0: 'assets/idol/idol_west.png', idol1: 'assets/idol/idol_east.png',
    tower0: 'assets/idol/tower_west.png', tower1: 'assets/idol/tower_east.png',
    menuBg: 'assets/ui/menu_bg.png', panel: 'assets/ui/menu_panel.png',
    btn: 'assets/ui/btn.png', btnH: 'assets/ui/btn_hover.png', btnP: 'assets/ui/btn_pressed.png',
    // v0.2 (Deidara): ídolo dañado/caído, debris FX, flechas de viento HUD
    idolD0: 'assets/idol/idol_west_damaged.png', idolD1: 'assets/idol/idol_east_damaged.png',
    idolF0: 'assets/idol/idol_west_fallen.png', idolF1: 'assets/idol/idol_east_fallen.png',
    deb1: 'assets/fx/debris_stone_01.png', deb2: 'assets/fx/debris_stone_02.png', deb3: 'assets/fx/debris_stone_03.png',
    dust: 'assets/fx/debris_dust.png', spark: 'assets/fx/debris_spark.png',
    windR: 'assets/ui/wind_arrow_right.png', windL: 'assets/ui/wind_arrow_left.png', windC: 'assets/ui/wind_calm.png'
  };
  CZ.has = k => !!(IMG[k] && IMG[k].complete && IMG[k].naturalWidth > 0);
  for (const k in LIST) { const im = new Image(); im.onerror = () => { im.failed = true; console.warn('Cierzo: falta', LIST[k]); }; im.src = LIST[k]; IMG[k] = im; }
  // 9-slice: insets i = [top, right, bottom, left] en px de la imagen
  function slice9(ctx, im, x, y, w, h, i, scale) {
    const [t, r, b, l] = i, sw = im.naturalWidth, sh = im.naturalHeight, k = scale || 1;
    const T = Math.min(t * k, h / 2), R = Math.min(r * k, w / 2), B = Math.min(b * k, h / 2), L = Math.min(l * k, w / 2);
    const sx = [0, l, sw - r, sw], sy = [0, t, sh - b, sh], dx = [x, x + L, x + w - R, x + w], dy = [y, y + T, y + h - B, y + h];
    for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) {
      const w0 = sx[c + 1] - sx[c], h0 = sy[a + 1] - sy[a], w1 = dx[c + 1] - dx[c], h1 = dy[a + 1] - dy[a];
      if (w0 > 0 && h0 > 0 && w1 > 0 && h1 > 0) ctx.drawImage(im, sx[c], sy[a], w0, h0, dx[c], dy[a], w1, h1);
    }
  }
  CZ.slice9 = slice9;
  // Copia teñida (multiplica hacia color con mezcla amt) cacheada; para cascotes del ídolo Oeste (#6B6F8A).
  CZ.tinted = function (k, color, amt) {
    const im = IMG[k], key = '_t' + color + amt; if (!CZ.has(k)) return null; if (im[key]) return im[key];
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = amt; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(im, 0, 0); // recupera el alfa original
    return (im[key] = c);
  };
  const streaks = [];
  for (let i = 0; i < 26; i++) streaks.push({ x: Math.random() * W, y: 40 + Math.random() * 300, l: 30 + Math.random() * 60, k: 0.6 + Math.random() * 0.8 });
  const clouds = [];
  for (let i = 0; i < 9; i++) clouds.push({ x: Math.random() * W, y: 60 + Math.random() * 200, s: 0.6 + Math.random() * 0.9, k: 0.5 + Math.random() * 0.8 });
  const r0 = CZ.rng(7), ridgeA = [], ridgeB = [];
  for (let x = 0; x <= W + 40; x += 40) { ridgeA.push(330 + r0() * 90); ridgeB.push(400 + r0() * 70); }

  const A = CZ.Art = {
    COLORS,
    sky(ctx, t, wind) {
      if (CZ.has('bg')) {
        ctx.drawImage(IMG.bg, 0, 0, W, H);
        // rachas de viento visibles: estelas que se mueven según el viento actual
        if (wind !== 0) {
          ctx.strokeStyle = 'rgba(230,240,255,' + (0.12 + Math.abs(wind) * 0.025) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round';
          for (const st of streaks) {
            st.x += wind * 18 * st.k / 60;
            if (st.x > W + 80) st.x = -80; if (st.x < -80) st.x = W + 80;
            const L = st.l * (0.4 + Math.abs(wind) / 10);
            ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.quadraticCurveTo(st.x - Math.sign(wind) * L / 2, st.y - 3, st.x - Math.sign(wind) * L, st.y + 1); ctx.stroke();
          }
        }
        return;
      }
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#24304f'); g.addColorStop(0.45, '#6b6f9a'); g.addColorStop(0.75, '#e3a27c'); g.addColorStop(1, '#f2c48f');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,236,200,0.55)'; ctx.beginPath(); ctx.arc(W * 0.5, 430, 70, 0, Math.PI * 2); ctx.fill();
      A.ridge(ctx, ridgeA, '#59597e', 0); A.ridge(ctx, ridgeB, '#7a6a86', 0);
      for (const c of clouds) {
        c.x += (wind * 7 + (wind === 0 ? 0 : Math.sign(wind) * 4)) * c.k * (1 / 60);
        if (c.x > W + 120) c.x = -120; if (c.x < -120) c.x = W + 120;
        A.cloud(ctx, c.x, c.y, c.s);
      }
    },
    ridge(ctx, pts, col) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
      pts.forEach((y, i) => ctx.lineTo(i * 40, y)); ctx.lineTo(W, H); ctx.fill();
    },
    cloud(ctx, x, y, s) {
      ctx.fillStyle = 'rgba(255,245,235,0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y, 52 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 24 * s, y - 8 * s, 26 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 18 * s, y - 12 * s, 30 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    terrain(ctx, h) {
      if (CZ.has('bg')) return; // el suelo está pintado en valley.png
      const step = CZ.Terrain.COL;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let i = 0; i < h.length; i++) ctx.lineTo(i * step, h[i]);
      ctx.lineTo(W, H); ctx.closePath();
      const g = ctx.createLinearGradient(0, 380, 0, H);
      g.addColorStop(0, '#7b6447'); g.addColorStop(0.5, '#5b4632'); g.addColorStop(1, '#33261b');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#6e8a3c'; ctx.lineWidth = 6; ctx.beginPath();
      for (let i = 0; i < h.length; i++) i ? ctx.lineTo(i * step, h[i] + 2) : ctx.moveTo(0, h[0] + 2);
      ctx.stroke();
      ctx.strokeStyle = '#94b35a'; ctx.lineWidth = 2; ctx.stroke();
    },
    flag(ctx, x, y, col, wind, t) {
      ctx.strokeStyle = '#3a2e25'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.stroke();
      const len = 14 + Math.abs(wind) * 3, dir = wind === 0 ? 0 : Math.sign(wind);
      ctx.fillStyle = col.main; ctx.beginPath(); ctx.moveTo(x, y - 46);
      if (dir === 0) { ctx.lineTo(x + 6, y - 42); ctx.lineTo(x + 4, y - 22); ctx.lineTo(x, y - 26); }
      else {
        const wv = Math.sin(t * (4 + Math.abs(wind))) * 3;
        ctx.quadraticCurveTo(x + dir * len * 0.5, y - 46 + wv, x + dir * len, y - 42 + wv);
        ctx.lineTo(x + dir * len * 0.9, y - 36 + wv);
        ctx.quadraticCurveTo(x + dir * len * 0.5, y - 32 - wv, x, y - 32);
      }
      ctx.closePath(); ctx.fill();
    },
    stone(ctx, r, base, flash) {
      ctx.fillStyle = flash > 0 ? `rgba(255,${200 - flash * 80},${150 - flash * 80},1)` : base;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = 'rgba(40,30,25,0.35)'; ctx.lineWidth = 1;
      for (let y = r.y + r.h, row = 0; y > r.y; y -= 14, row++) {
        ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
        for (let x = r.x + (row % 2 ? 9 : 0); x < r.x + r.w; x += 18) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, Math.max(r.y, y - 14)); ctx.stroke(); }
      }
      ctx.strokeStyle = 'rgba(20,15,10,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h);
    },
    cracks(ctx, r, frac, seed) {
      if (frac > 0.7) return;
      const rr = CZ.rng(seed), n = frac > 0.35 ? 2 : 4;
      ctx.strokeStyle = 'rgba(25,15,10,0.85)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < n; i++) {
        let x = r.x + rr() * r.w, y = r.y + rr() * 10; ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (rr() - .5) * 14; y += 8 + rr() * 12; ctx.lineTo(Math.max(r.x, Math.min(r.x + r.w, x)), Math.min(r.y + r.h, y)); }
        ctx.stroke();
      }
    },
    rubble(ctx, b, seed) {
      const rr = CZ.rng(seed), cx = b.x + b.w / 2;
      for (let i = 0; i < 16; i++) {
        const x = cx + (rr() - .5) * (b.w + 30), s = 4 + rr() * 9;
        ctx.fillStyle = rr() < .5 ? '#8d8a86' : '#6f6a64';
        ctx.beginPath(); ctx.ellipse(x, b.ground - s * 0.5, s, s * 0.7, rr(), 0, Math.PI * 2); ctx.fill();
      }
    },
    block(ctx, b, wind, t, i) {
      const r = CZ.Physics.effRect(b), col = COLORS[b.side], frac = b.hp / b.maxHp;
      if (b.kind === 'tower' && CZ.has('tower' + b.side)) return A.towerSprite(ctx, b, r, frac, i);
      if (b.kind === 'idol' && CZ.has('idol' + b.side)) return A.idolSprite(ctx, b, r, frac, t);
      if (b.kind === 'idol') return A.idol(ctx, b, r, col, frac, t, i);
      if (frac <= 0) { A.rubble(ctx, b, i * 13 + 5); return; }
      A.stone(ctx, r, b.kind === 'tower' ? '#a59c8e' : '#b3a998', b.hitFlash);
      // almenas
      ctx.fillStyle = '#958b7d';
      for (let x = r.x; x < r.x + r.w - 4; x += 12) ctx.fillRect(x, r.y - 8, 7, 8);
      A.cracks(ctx, r, frac, i * 31 + 3);
      if (b.kind === 'tower') {
        ctx.fillStyle = '#2b2230'; ctx.fillRect(r.x + r.w / 2 - 5, r.y + 22, 10, 18); // ventana
        ctx.fillStyle = col.main; ctx.fillRect(r.x + 4, r.y + 48, r.w - 8, 26); // estandarte
        ctx.fillStyle = col.light; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 61, 6, 0, Math.PI * 2); ctx.fill();
        A.flag(ctx, r.x + r.w / 2, r.y - 8, col, wind, t);
      }
      if (frac < 0.6) A.rubble(ctx, { x: b.x, w: b.w * 0.6, ground: b.ground }, i * 7 + 1);
    },
    idol(ctx, b, r, col, frac, t) {
      const cx = r.x + r.w / 2, g = b.ground;
      // pedestal
      const ph = Math.min(26, r.h * 0.35);
      A.stone(ctx, { x: r.x - 4, y: g - ph, w: r.w + 8, h: ph }, '#8f8678', b.hitFlash);
      if (frac <= 0) {
        A.rubble(ctx, b, 99 + b.side);
        ctx.save(); ctx.translate(cx + (b.side ? -26 : 26), g - 8); ctx.rotate(1.3);
        ctx.fillStyle = col.dark; ctx.fillRect(-8, -18, 16, 30); ctx.restore();
        return;
      }
      const top = r.y, bodyH = (g - ph) - top;
      ctx.fillStyle = b.hitFlash > 0 ? '#ffd2b0' : '#c9bfae';
      ctx.beginPath(); ctx.moveTo(cx - r.w / 2 + 4, g - ph); ctx.lineTo(cx + r.w / 2 - 4, g - ph);
      ctx.lineTo(cx + 10, top + bodyH * 0.35); ctx.lineTo(cx - 10, top + bodyH * 0.35); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4b3f35'; ctx.lineWidth = 2; ctx.stroke();
      // manto de facción
      ctx.fillStyle = col.main; ctx.fillRect(cx - 9, top + bodyH * 0.45, 18, bodyH * 0.35);
      if (frac > 0.34) {
        // cabeza
        ctx.fillStyle = '#d4cab9'; ctx.beginPath(); ctx.arc(cx, top + bodyH * 0.22, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // corona/orbe
        const pulse = 0.6 + Math.sin(t * 3) * 0.25;
        ctx.fillStyle = col.glow; ctx.globalAlpha = pulse;
        ctx.beginPath(); ctx.arc(cx, top + 2, 6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#a59a88'; ctx.beginPath(); ctx.moveTo(cx - 9, top + bodyH * 0.35); ctx.lineTo(cx - 2, top + bodyH * 0.1); ctx.lineTo(cx + 6, top + bodyH * 0.3); ctx.fill();
      }
      A.cracks(ctx, { x: cx - 14, y: top + 6, w: 28, h: bodyH }, frac, 77 + b.side);
    },
    towerSprite(ctx, b, r, frac, i) {
      const im = IMG['tower' + b.side], cx = b.x + b.w / 2, sink = b.h - r.h; // la torre "se hunde" en sus escombros
      ctx.save();
      ctx.beginPath(); ctx.rect(cx - 80, 0, 160, b.ground + 2); ctx.clip();
      if (b.hitFlash > 0) ctx.filter = 'brightness(' + (1 + b.hitFlash) + ')';
      else if (frac < 1) ctx.filter = 'brightness(' + (0.65 + 0.35 * frac) + ')';
      ctx.drawImage(im, cx - im.naturalWidth / 2, b.ground - im.naturalHeight + sink);
      ctx.restore();
      if (frac > 0) A.cracks(ctx, { x: r.x + 6, y: r.y + 6, w: r.w - 12, h: r.h - 10 }, frac, i * 31 + 3);
      if (frac < 0.75) A.rubble(ctx, { x: b.x, w: b.w * (1.1 - frac), ground: b.ground }, i * 7 + 1);
    },
    // Estados del ídolo (v0.2): intacto → dañado (hp ≤ 50 %, se inclina 0–9° hacia fuera) → al morir tiembla 0.35 s → caído.
    idolSprite(ctx, b, r, frac, t) {
      const s = CZ.IDOL_SCALE || 1, cx = b.x + b.w / 2, out = b.side ? 1 : -1;
      if (frac <= 0 && !(b.dying > 0)) {
        if (CZ.has('idolF' + b.side)) { // caído: bottom-center en el x del ídolo, sobre la almena
          const im = IMG['idolF' + b.side], w = im.naturalWidth * s, h = im.naturalHeight * s;
          ctx.save(); ctx.filter = 'brightness(0.85)'; ctx.drawImage(im, cx - w / 2, b.ground - h, w, h); ctx.restore();
          return;
        }
        const im = IMG['idol' + b.side], w = im.naturalWidth * s, h = im.naturalHeight * s;
        ctx.save(); ctx.translate(cx + out * 30, b.ground - 12); ctx.rotate(out * 1.45);
        ctx.filter = 'grayscale(0.6) brightness(0.7)'; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
        A.rubble(ctx, { x: b.x, w: b.w, ground: b.ground }, 99 + b.side); return;
      }
      const dmg = frac <= 0.5 && CZ.has('idolD' + b.side), im = IMG[(dmg ? 'idolD' : 'idol') + b.side];
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      let rot = dmg ? out * (6 + 3 * (1 - Math.max(0, frac) / 0.5)) * Math.PI / 180 : 0;
      if (frac < 0.35) rot += Math.sin(t * 9) * 0.03;
      let sx = 0;
      if (b.dying > 0) { sx = (Math.random() - .5) * 6; rot += (Math.random() - .5) * 0.08; }
      ctx.save(); ctx.translate(cx + sx, b.ground); ctx.rotate(rot);
      if (b.hitFlash > 0) ctx.filter = 'brightness(' + (1 + b.hitFlash * 1.2) + ')';
      else if (frac < 1 && !dmg) ctx.filter = 'brightness(' + (0.7 + 0.3 * frac) + ') saturate(' + (0.5 + 0.5 * frac) + ')';
      ctx.drawImage(im, -w / 2, -h, w, h);
      ctx.restore();
      if (!dmg) A.cracks(ctx, { x: cx - w * 0.3, y: b.ground - h + 10, w: w * 0.6, h: h - 14 }, frac, 77 + b.side);
    },
    catLayers(im) {
      if (im._layers) return im._layers;
      const w = im.naturalWidth, h = im.naturalHeight, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const poly = c => { c.beginPath(); for (const [px, py] of CZ.Cat.ARM_POLY) c.lineTo(px, py); c.closePath(); };
      const arm = mk(), a = arm.getContext('2d'); poly(a); a.clip(); a.drawImage(im, 0, 0);
      const body = mk(), b = body.getContext('2d'); b.drawImage(im, 0, 0); b.globalCompositeOperation = 'destination-out'; poly(b); b.fill();
      return (im._layers = { arm, body });
    },
    // Catapulta con brazo animado: el sprite único de Deidara se parte en runtime en dos capas (brazo+cubo / chasis)
    // con un polígono fijo; el brazo rota sobre el pivote (99,41) nativo. armRot = rotación canvas (rad, nativo = dispara a la dcha).
    catapult(ctx, x, y, side, angle, arm, active, t, loaded, armRot) {
      if (CZ.has('cat') && CZ.has('catL')) {
        const im = loaded === false ? IMG.cat : IMG.catL, f = side === 0 ? 1 : -1, L = A.catLayers(im);
        const K = CZ.Cat, rot = armRot == null ? K.cocked(angle) : armRot;
        ctx.save(); ctx.translate(x, y);
        if (active) { ctx.fillStyle = 'rgba(255,240,180,0.22)'; ctx.beginPath(); ctx.ellipse(0, -3, 92, 12, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.scale(f, 1);
        ctx.rotate(-Math.sin(arm * Math.PI) * 0.05); // retroceso leve del chasis al disparar
        ctx.save(); ctx.translate(K.PX - 93, K.PY - 96); ctx.rotate(rot); ctx.drawImage(L.arm, -K.PX, -K.PY); ctx.restore();
        ctx.drawImage(L.body, -93, -96); // el chasis tapa la junta del brazo bajo el bloque de hierro del pivote
        ctx.restore();
        return;
      }
      const f = side === 0 ? 1 : -1, col = COLORS[side];
      ctx.save(); ctx.translate(x, y);
      if (active) { ctx.fillStyle = 'rgba(255,240,180,0.18)'; ctx.beginPath(); ctx.ellipse(0, -2, 58, 12, 0, 0, Math.PI * 2); ctx.fill(); }
      // ruedas
      ctx.fillStyle = '#3b2a1c';
      for (const wx of [-24, 24]) { ctx.beginPath(); ctx.arc(wx, -10, 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 2; ctx.stroke(); }
      // base y marco en A
      ctx.fillStyle = '#7a5532'; ctx.fillRect(-36, -24, 72, 10);
      ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16 + 6 * f, -22); ctx.lineTo(6 * f, -44); ctx.lineTo(16 + 6 * f, -22); ctx.stroke();
      ctx.fillStyle = col.main; ctx.fillRect(-36, -24, 72, 4);
      // brazo: reposo inclinado atrás; apuntando muestra el ángulo; al disparar barre hacia delante
      const aim = angle * Math.PI / 180;
      const a = aim - Math.sin(arm * Math.PI) * 0.9; // pequeño latigazo al disparar
      ctx.save(); ctx.translate(6 * f, -44); ctx.scale(f, 1); ctx.rotate(-a);
      ctx.strokeStyle = '#8a6239'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(40, 0); ctx.stroke();
      ctx.fillStyle = '#4a3322'; ctx.beginPath(); ctx.arc(40, 0, 7, 0, Math.PI * 2); ctx.fill(); // cuchara
      if (arm <= 0) { ctx.fillStyle = '#6b6560'; ctx.beginPath(); ctx.arc(40, -4, 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(-26, -7, 12, 14); // contrapeso
      ctx.restore();
      ctx.fillStyle = '#2d2016'; ctx.beginPath(); ctx.arc(6 * f, -44, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    },
    projectile(ctx, p) {
      ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 3; ctx.beginPath();
      const tr = p.trail; for (let i = Math.max(0, tr.length - 40); i < tr.length; i += 2) i === Math.max(0, tr.length - 40) ? ctx.moveTo(tr[i], tr[i + 1]) : ctx.lineTo(tr[i], tr[i + 1]);
      ctx.lineTo(p.x, p.y); ctx.stroke();
      if (CZ.has('stone')) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.n || 0) * 0.05 * Math.sign(p.vx || 1)); ctx.drawImage(IMG.stone, -12, -12); ctx.restore();
      } else {
        ctx.fillStyle = '#5d5853'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8f8a84'; ctx.beginPath(); ctx.arc(p.x - 2, p.y - 2, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (p.y < 0) { // marcador fuera de pantalla
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.moveTo(p.x, 6); ctx.lineTo(p.x - 8, 20); ctx.lineTo(p.x + 8, 20); ctx.fill();
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(-p.y) + ' m', p.x, 34);
      }
    },
    // Partículas sprite (debris v0.2): piedra (gira, fade último 30 %), polvo (0.6→1.6, alpha .85→0), chispa (aditiva, 1→0.3).
    sprParticle(ctx, p) {
      const im = p.tint ? CZ.tinted(p.spr, p.tint, 0.6) : IMG[p.spr]; if (!im) return;
      const k = 1 - p.life / p.max; // 0→1
      let a = 1, sc = p.s || 1;
      if (p.kind === 'stone') a = k > 0.7 ? (1 - k) / 0.3 : 1;
      else if (p.kind === 'dust') { a = 0.85 * (1 - k); sc *= 0.6 + k; }
      else if (p.kind === 'spark') { a = 1 - k * 0.5; sc *= 1 - 0.7 * k; }
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      if (p.kind === 'spark') ctx.globalCompositeOperation = 'lighter';
      ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); ctx.scale(sc, sc);
      const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
      ctx.drawImage(im, -w / 2, -h / 2); ctx.restore();
    },
    dotted(ctx, pts, color, alpha) {
      ctx.fillStyle = color; ctx.globalAlpha = alpha;
      for (let i = 0; i < pts.length; i += 4) { ctx.beginPath(); ctx.arc(pts[i], pts[i + 1], 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    },
    particles(ctx, ps) {
      for (const p of ps) {
        if (p.spr) { A.sprParticle(ctx, p); continue; }
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * (p.flash ? 1 : 1.5)));
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.flash ? (1 - p.life / p.max) + 0.4 : 1), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };
})();

// ── Pivote v0.3: torre central, soldados, cuerdas, bases, honda (arte DEIDARA v0.3 + fallback procedural) ──
(function () {
  const W = CZ.W, H = CZ.H, IMG = CZ.IMG, A = CZ.Art, AR = CZ.ARENA, P = CZ.Physics;
  const L = {
    tower: 'assets/tower/tower_central.png', towerC: 'assets/tower/tower_central_cracked.png', towerF: 'assets/tower/tower_central_fallen.png',
    flyE: 'assets/unit/soldier_east_fly.png', hangE: 'assets/unit/soldier_east_hang.png', downE: 'assets/unit/soldier_east_down.png',
    flyW: 'assets/unit/soldier_west_fly.png', hangW: 'assets/unit/soldier_west_hang.png', downW: 'assets/unit/soldier_west_down.png',
    ropeSeg: 'assets/fx/rope_segment.png', ropeEnd: 'assets/fx/rope_end.png',
    base0: 'assets/base/base_west.png', base1: 'assets/base/base_east.png',
    baseX0: 'assets/base/base_west_crushed.png', baseX1: 'assets/base/base_east_crushed.png'
  };
  for (const k in L) { const im = new Image(); im.onerror = () => { im.failed = true; console.warn('Cierzo: falta', L[k]); }; im.src = L[k]; IMG[k] = im; }
  const has = CZ.has, SFX = ['W', 'E'], GRIP = [11.5, 13.5];
  const clouds = [];
  for (let i = 0; i < 6; i++) clouds.push({ x: Math.random() * W, y: 40 + Math.random() * 150, s: 0.7 + Math.random() * 0.8, k: 0.6 + Math.random() * 0.7 });

  // nubes que se arrastran con el viento (lectura visual del viento, lock §6)
  A.windClouds = function (ctx, wind, dt) {
    for (const c of clouds) {
      c.x += (wind * 9 + Math.sign(wind) * 3) * c.k * dt;
      if (c.x > W + 140) c.x = -140; if (c.x < -140) c.x = W + 140;
      ctx.globalAlpha = 0.55; A.cloud(ctx, c.x, c.y, c.s); ctx.globalAlpha = 1;
    }
  };
  // peñón bajo la torre (placeholder procedural: DEIDARA v0.3 aún no trae plinth)
  A.pillar = function (ctx) {
    const p = AR.PIVOT, hw = AR.PILLAR.hw, r = CZ.rng(11), L = [], R = [];
    for (let y = p.y; y <= H + 10; y += 22) { const k = (y - p.y) * 0.25; L.push([p.x - hw - k - r() * 10, y]); R.push([p.x + hw + k + r() * 10, y]); }
    const g = ctx.createLinearGradient(p.x - hw - 60, 0, p.x + hw + 60, 0);
    g.addColorStop(0, '#3a302d'); g.addColorStop(0.35, '#7a6d60'); g.addColorStop(0.6, '#5e5249'); g.addColorStop(1, '#2e2624');
    ctx.fillStyle = g; ctx.beginPath(); L.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(25,18,16,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    const v = ctx.createLinearGradient(0, p.y, 0, H); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,16,24,0.55)');
    ctx.fillStyle = v; ctx.fill();
    ctx.strokeStyle = 'rgba(200,180,150,0.18)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { const x = p.x - hw + 8 + r() * (hw * 2 - 16), y = p.y + 14 + r() * 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 20, y + 24 + r() * 30); ctx.stroke(); }
    ctx.fillStyle = '#7d7f45'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, hw + 4, 7, 0, 0, Math.PI * 2); ctx.fill(); // hierba en la cima
    ctx.fillStyle = '#9a9a55'; ctx.beginPath(); ctx.ellipse(p.x, p.y, hw - 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  };
  // puente/muro de tiradores (placeholder procedural; DEIDARA difiere sprite dedicado)
  A.bridge = function (ctx, side) {
    const b = AR.BRIDGE[side], y = AR.DECK, col = A.COLORS[side];
    ctx.fillStyle = '#5a3f28';
    for (let x = b.x0 + 6; x < b.x1; x += 32) ctx.fillRect(x, y, 6, CZ.Terrain.GROUND - y + 6);
    ctx.fillStyle = '#8a6239'; ctx.fillRect(b.x0, y, b.x1 - b.x0, 7);
    ctx.fillStyle = '#6b4a2c'; for (let x = b.x0; x < b.x1; x += 12) ctx.fillRect(x, y, 1, 7);
    ctx.fillStyle = col.main; ctx.fillRect(b.x0, y + 7, b.x1 - b.x0, 3);
  };
  A.base = function (ctx, side, crushed) {
    const b = AR.BASE[side], k = (crushed ? 'baseX' : 'base') + side;
    if (has(k)) { const im = IMG[k]; ctx.drawImage(im, b.x - im.naturalWidth / 2, b.y - im.naturalHeight); return; }
    // fallback: ídolo legacy como estatua
    const ik = (crushed ? 'idolF' : 'idol') + side;
    if (has(ik)) { const im = IMG[ik]; ctx.drawImage(im, b.x - im.naturalWidth / 2, b.y - im.naturalHeight); return; }
    ctx.fillStyle = A.COLORS[side].main; ctx.fillRect(b.x - 20, b.y - (crushed ? 20 : 100), 40, crushed ? 20 : 100);
  };
  // honda en Y; pull 0..1 desplaza el bolsillo hacia atrás (tensión) según ángulo
  // fx = { hover, grab (0..1 destello al agarrar), dragging, nudge } → zona de agarre visible (parchazo aim)
  A.sling = function (ctx, side, angle, power, pull, loaded, active, snap, fx) {
    const s = AR.SLING[side], f = side === 0 ? 1 : -1, g = CZ.Terrain.GROUND, col = A.COLORS[side];
    const a = angle * Math.PI / 180, back = pull * 54; // bolsillo ∝ tensión (pull = power/100, suavizado en game.js)
    const pk = { x: s.x - Math.cos(a) * back * f, y: s.y + Math.sin(a) * back };
    const lt = { x: s.x - 17, y: s.y - 8 }, rt = { x: s.x + 17, y: s.y - 8 };
    if (active) { ctx.fillStyle = 'rgba(255,240,180,0.25)'; ctx.beginPath(); ctx.ellipse(s.x, g - 2, 40, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    const fork = () => { ctx.beginPath(); ctx.moveTo(s.x, g + 2); ctx.lineTo(s.x, s.y + 22); ctx.lineTo(lt.x, lt.y); ctx.moveTo(s.x, s.y + 22); ctx.lineTo(rt.x, rt.y); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e140c'; ctx.lineWidth = 12; fork(); ctx.stroke();
    ctx.strokeStyle = '#9a6a3c'; ctx.lineWidth = 8; fork(); ctx.stroke();
    ctx.strokeStyle = '#c99a62'; ctx.lineWidth = 2; fork(); ctx.stroke();
    ctx.strokeStyle = col.main; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x - 4, s.y + 30); ctx.lineTo(s.x + 4, s.y + 30); ctx.stroke();
    const jig = snap > 0 ? Math.sin(snap * 30) * snap * 6 : 0;
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lt.x, lt.y); ctx.lineTo(pk.x, pk.y + jig); ctx.lineTo(rt.x, rt.y); ctx.stroke();
    if (loaded) A.soldier(ctx, pk.x, pk.y - 4, side, 'fly', 0, 1 + (fx && fx.grab ? fx.grab * 0.15 : 0));
    if (loaded && active && fx) { // anillo de agarre
      const r = 26 + (fx.grab || 0) * 14, al = fx.dragging ? 0.35 : (fx.hover ? 0.85 : 0.3 + 0.6 * (fx.nudge || 0) * (0.5 + 0.5 * Math.sin((CZ.Game.time || 0) * 30)));
      ctx.save(); ctx.globalAlpha = Math.min(1, al + (fx.grab || 0) * 0.6);
      ctx.strokeStyle = fx.dragging ? col.light : '#fff3c4'; ctx.lineWidth = 3; ctx.setLineDash(fx.dragging ? [] : [6, 5]);
      ctx.lineDashOffset = -(CZ.Game.time || 0) * 30;
      ctx.beginPath(); ctx.arc(pk.x, pk.y - 4, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = col.main; ctx.fillRect(lt.x - 3, lt.y - 3, 6, 6); ctx.fillRect(rt.x - 3, rt.y - 3, 6, 6);
  };
  A.soldier = function (ctx, x, y, side, pose, rot, scale) {
    const k = { fly: 'fly', hang: 'hang', down: 'down' }[pose] + SFX[side], sc = scale || 1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(sc, sc);
    if (has(k)) {
      const im = IMG[k], w = im.naturalWidth, h = im.naturalHeight;
      if (pose === 'hang') ctx.drawImage(im, -GRIP[side], -2);       // ancla = grip (manos)
      else if (pose === 'down') ctx.drawImage(im, -w / 2, -h);       // ancla = bottom-center
      else ctx.drawImage(im, -w / 2, -h / 2);                        // ancla = centro
    } else { // fallback procedural
      const c = A.COLORS[side], oy = pose === 'hang' ? 24 : 0;
      ctx.fillStyle = c.dark; ctx.fillRect(-6, oy - 8, 12, 16);
      ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(0, oy - 13, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.main; ctx.beginPath(); ctx.arc(0, oy - 15, 6, Math.PI, 0); ctx.fill();
      if (pose === 'hang') { ctx.strokeStyle = c.dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, oy - 8); ctx.lineTo(0, 0); ctx.stroke(); }
    }
    ctx.restore();
  };
  // cuerda: tiles rope_segment a lo largo de una curva con leve comba (tensa = poca comba)
  A.rope = function (ctx, x0, y0, x1, y1, t) {
    const n = 10, sag = 10 * (1 - (t == null ? 1 : t)) + 4, pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n; pts.push({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag }); }
    if (has('ropeSeg')) {
      const im = IMG.ropeSeg;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
        for (let d = 0; d < len; d += 12) ctx.drawImage(im, 0, 0, Math.min(12, len - d) * 2, 10, d, -2.5, Math.min(12, len - d), 5);
        ctx.restore();
      }
      return;
    }
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,210,150,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  };
  A.ropeEnd = function (ctx, x, y) {
    if (has('ropeEnd')) { const im = IMG.ropeEnd; ctx.drawImage(im, x - 9, y - 7, 18, 15); }
    else { ctx.fillStyle = '#7a5a34'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
  };
  // torre central rotada sobre el pivote bottom-center (33,320). cracked a ≥60 % de TILT_FALL. fallen = tumbada sobre el borde.
  A.tower = function (ctx, tilt, fallen) {
    const p = AR.PIVOT, F = CZ.TUNE.TILT_FALL;
    if (fallen && has('towerF')) {
      const im = IMG.towerF, dir = tilt < 0 ? -1 : 1;
      ctx.save(); ctx.translate(p.x, p.y + 4); ctx.scale(dir, 1); ctx.rotate(-(90 - Math.abs(tilt)) * Math.PI / 180);
      ctx.drawImage(im, 0, -im.naturalHeight); ctx.restore(); return;
    }
    const k = Math.abs(tilt) >= 0.6 * F && has('towerC') ? 'towerC' : 'tower';
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(tilt * Math.PI / 180);
    if (has(k)) { const im = IMG[k]; ctx.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight); }
    else { // fallback Pisa procedural
      for (let i = 0; i < 8; i++) {
        const y = -40 - i * 34, hw = 30 - i * 1.6;
        ctx.fillStyle = i % 2 ? '#e8dcc4' : '#d9cbb0'; ctx.fillRect(-hw, y - 34, hw * 2, 34);
        ctx.fillStyle = '#6b6272'; for (let x = -hw + 5; x < hw - 6; x += 10) ctx.fillRect(x, y - 26, 5, 16);
      }
      ctx.fillStyle = '#d9cbb0'; ctx.fillRect(-32, -40, 64, 40); ctx.fillStyle = '#5a6a7a'; ctx.beginPath(); ctx.moveTo(-16, -312); ctx.lineTo(0, -330); ctx.lineTo(16, -312); ctx.fill();
    }
    ctx.restore();
  };
  // flecha de tensión (lock §5): dirección = ángulo, longitud = potencia. SIN trayectoria.
  A.tensionArrow = function (ctx, side, angle, power, alpha) {
    const s = AR.SLING[side], f = side === 0 ? 1 : -1, a = angle * Math.PI / 180;
    const L = 28 + power * 1.5, ex = s.x + Math.cos(a) * L * f, ey = s.y - Math.sin(a) * L;
    const k = power / 100, col = `rgb(${Math.round(120 + 135 * k)},${Math.round(230 - 150 * k)},${Math.round(110 - 70 * k)})`;
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke();
    ctx.translate(ex, ey); ctx.rotate(Math.atan2(ey - s.y, ex - s.x));
    ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -10); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  // escena completa del pivote (sin cámara: arena estática, lock §2)
  A.arena = function (ctx, G, dt) {
    A.sky(ctx, G.time, G.wind);
    A.windClouds(ctx, G.wind, dt || 1 / 60);
    if (!has('bg')) A.terrain(ctx, G.terrain);
    A.pillar(ctx);
    for (const s of [0, 1]) { A.base(ctx, s, G.crushed[s]); A.bridge(ctx, s); }
    const fallen = G.phase === 'over' && G.winner >= 0;
    // cuerdas detrás de la torre en el lado opuesto; primero nudo, luego soldado (DEIDARA)
    for (const L of G.ropes) for (const r of L) {
      const g = P.grabWorld(G.tilt, r), h = P.pullerHands(r);
      if (!fallen) A.rope(ctx, h.x, h.y, g.x, g.y + 3, r.t);
    }
    A.tower(ctx, G.tilt, fallen);
    for (const L of G.ropes) for (const r of L) {
      const g = P.grabWorld(G.tilt, r), lean = P.PULL_LEAN * Math.PI / 180 * (r.side === 0 ? -1 : 1);
      if (!fallen) { A.ropeEnd(ctx, g.x, g.y + 4); A.soldier(ctx, g.x, g.y, r.side, 'hang', 0); }
      // tirador: hang rotado tirando hacia su base; ancla en los pies → grip arriba
      ctx.save(); ctx.translate(r.px, r.py); ctx.rotate(lean); A.soldier(ctx, 0, -46, r.side, 'hang', 0); ctx.restore();
    }
    for (const s of [0, 1]) {
      const pl = G.players[s], loaded = G.turn === s && (G.phase === 'aim' || G.phase === 'ai' || G.phase === 'countdown');
      const U = CZ.UI || {}, mine = G.turn === s && G.phase === 'aim' && !G.isAI(s);
      const fx = mine ? { hover: U.slingHover, grab: pl.grabFx || 0, dragging: pl.dragging, nudge: U.slingNudge || 0 } : null;
      A.sling(ctx, s, pl.angle, pl.power, loaded ? (pl.pullVis != null ? pl.pullVis : pl.pull) : 0, loaded, G.turn === s && G.phase !== 'over', pl.snap || 0, fx);
    }
    for (const f of G.fallers) A.soldier(ctx, f.x, f.y, f.side, f.y > 330 && f.vy < 50 ? 'down' : 'fly', f.rot);
    if (G.proj) {
      const pr = G.proj; A.soldier(ctx, pr.x, pr.y, pr.side, 'fly', pr.rot);
      if (pr.y < 0) { ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.moveTo(pr.x, 6); ctx.lineTo(pr.x - 8, 20); ctx.lineTo(pr.x + 8, 20); ctx.fill(); }
    }
    A.particles(ctx, G.particles);
  };
})();
