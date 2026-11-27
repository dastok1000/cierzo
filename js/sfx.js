// SFX procedurales con WebAudio (sin archivos de audio).
CZ.Sfx = {
  ctx: null, on: true,
  ensure() {
    if (!this.on) return null;
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  noise(dur, type, freq, gain) {
    const c = this.ensure(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  },
  tone(freq, dur, type, gain, slide) {
    const c = this.ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur);
  },
  click() { this.tone(660, 0.06, 'square', 0.05); },
  launch() { this.noise(0.22, 'bandpass', 1100, 0.4); this.tone(180, 0.18, 'triangle', 0.22, 420); }, // honda: chasquido + silbido,
  boom(big) { this.noise(big ? 0.9 : 0.6, 'lowpass', big ? 420 : 300, big ? 1.1 : 0.8); this.tone(90, 0.5, 'sine', 0.4, 35); },
  crumble() { this.noise(1.1, 'lowpass', 900, 0.5); },
  grab() { this.tone(330, 0.12, 'triangle', 0.18, 520); this.noise(0.15, 'highpass', 1800, 0.15); },
  snap() { this.noise(0.25, 'highpass', 2400, 0.45); this.tone(220, 0.2, 'sawtooth', 0.08, 70); },
  thud() { this.noise(0.3, 'lowpass', 380, 0.5); },
  beep(go) { this.tone(go ? 880 : 520, go ? 0.35 : 0.14, 'square', 0.07); },
  fanfare(win) {
    const seq = win ? [523, 659, 784, 1046] : [392, 330, 262, 196];
    seq.forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.18), i * 170));
  }
};

// BGM (Deidara, assets/sfx/*.ogg, loops sin costura). HTMLAudio para que funcione también desde file:// (Abrir.bat).
// Gate: CZ.Sfx.on (Sonido = master) y CZ.Music.on (Música). Crossfade ~0.4 s menú↔batalla; batalla rota por partida.
CZ.Music = {
  on: true, FADE: 0.4,
  VOL: { menu: 0.7, battle: 0.9 },
  SRC: { menu: ['assets/sfx/music_menu.ogg'], battle: ['assets/sfx/music_battle.ogg', 'assets/sfx/music_battle_02.ogg'] },
  els: {}, want: null, battleIdx: -1, unlocked: false,
  el(src) {
    if (!this.els[src]) {
      const a = new Audio(src); a.loop = true; a.preload = 'auto'; a.volume = 0; a._g = 0; a._kind = null;
      a.addEventListener('error', () => { a._bad = true; });
      this.els[src] = a;
    }
    return this.els[src];
  },
  nextBattle() { // rotación: cada partida alterna pista (salta las que fallen al cargar)
    const L = this.SRC.battle;
    for (let i = 0; i < L.length; i++) { this.battleIdx = (this.battleIdx + 1) % L.length; if (!this.el(L[this.battleIdx])._bad) break; }
  },
  target(kind) {
    if (kind === 'battle' && this.battleIdx < 0) this.nextBattle();
    const src = kind ? (kind === 'menu' ? this.SRC.menu[0] : this.SRC.battle[this.battleIdx]) : null;
    if (src !== this.want) { this.want = src; if (src) { const a = this.el(src); a._kind = kind; } }
  },
  unlock() { this.unlocked = true; }, // los navegadores exigen un gesto antes de reproducir
  tick(dt) {
    const audible = this.on && CZ.Sfx.on && this.unlocked;
    for (const src in this.els) {
      const a = this.els[src], goal = (audible && src === this.want && !a._bad) ? 1 : 0;
      const step = dt / this.FADE;
      a._g = goal > a._g ? Math.min(goal, a._g + step) : Math.max(goal, a._g - step);
      if (a._g > 0 && a.paused && !a._bad) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
      a.volume = Math.max(0, Math.min(1, a._g * (this.VOL[a._kind] || 0.8)));
      if (a._g === 0 && !a.paused) { a.pause(); if (src !== this.want) a.currentTime = 0; } // al volver arranca en el downbeat
    }
  }
};
