// Textos UI (ES). SoT: docs/naming-lore-ui.md §3 + docs/prototype-lock.md (Hidan, pivote v1.2). No inventar copy de marca aquí.
window.CZ = window.CZ || {};
CZ.W = 1280; CZ.H = 720;
CZ.T = {
  title: 'Cierzo', title_en: 'Siegewind',
  tagline: 'Apunta. Lee el viento. Derriba.',
  menu_sub: 'Asedio a turnos · 2 jugadores o IA',
  menu_play_ai: 'Contra la IA', menu_play_2p: 'Dos jugadores', menu_how: 'Cómo jugar',
  menu_options: 'Opciones', menu_credits: 'Créditos', menu_back: 'Volver', menu_quit: 'Salir',
  how_1: 'Por turnos: lanza un soldado con la honda (arrastra y suelta).',
  how_2: 'El viento empuja el vuelo. Mira nubes y HUD — no hay preview de curva.',
  how_3: 'Clava cuerda en la torre central; tus soldados anclados tiran e inclinan.',
  how_4: 'Derriba soldados enemigos en la cuerda para bajar su tracción. Gana quien volca la torre sobre la base rival.',
  opt_sound: 'Sonido', opt_music: 'Música', opt_wind_assist: 'Ayuda de viento (trazador)', // trazador = legacy OFF (lock §9)
  opt_difficulty: 'Dificultad IA', opt_diff_easy: 'Fácil', opt_diff_normal: 'Normal', opt_diff_hard: 'Difícil',
  countdown_ready: '¡LISTOS!',
  hud_turn_you: 'Tu turno', hud_turn_rival: 'Turno rival', hud_turn_ai: 'Turno de la IA',
  hud_player1: 'Jugador 1', hud_player2: 'Jugador 2',
  hud_wind: 'Viento', hud_wind_calm: 'Calma', hud_wind_left: '← Cierzo', hud_wind_right: 'Cierzo →',
  hud_angle: 'Ángulo', hud_power: 'Potencia', hud_fire: '¡Fuego!',
  hud_tilt: 'Inclinación', hud_rope_you: 'Tu cuerda', hud_rope_enemy: 'Cuerda rival', hud_anchored: 'Anclados',
  hud_idol_you: 'Tu estatua', hud_idol_enemy: 'Estatua rival',
  pause: 'Pausa', resume: 'Seguir', resign: 'Rendirse', confirm_resign: '¿Rendirse y perder la partida?',
  yes: 'Sí', no: 'No',
  win_title: '¡Victoria!', win_body: 'La torre cae sobre el rival. Las Peñas son tuyas.', win_body_2p: '¡Jugador {n} gana!',
  lose_title: 'Derrota', lose_body: 'La torre aplasta tu base. El cierzo no perdonó.', lose_resign: 'Te has rendido.',
  draw_title: 'Empate', draw_body: 'Ambos ídolos caen a la vez.',
  result_again: 'Otra partida', result_menu: 'Menú',
  credits_title: 'Créditos', credits_design: 'Diseño', credits_code: 'Código', credits_art: 'Arte',
  credits_audio: 'Audio', credits_thanks: 'Gracias por jugar Cierzo.',
  faction_east: 'Torre del Alba', faction_west: 'Torre del Ocaso',
  tower: 'Torre del Cierzo', idol: 'Estatua de base', soldier: 'Soldado', rope: 'Cuerda', sling: 'Honda', wind: 'Cierzo', valley: 'Peñas del Cierzo',
  // Placeholders de build x_* (sin lock de Hidan; pendientes de naming)
  x_gust: '¡Racha!', x_wind_rule: 'El viento cambia al empezar cada turno (a veces racha).',
  x_vs: 'contra', x_turn: 'Turno',
  x_grab: '¡Agarrado! Cuerda +1', x_rope_max: 'Ya tienes 5 cuerdas', x_snipe: '¡Tirador derribado! Cuerda rota',
  x_snipe_grab: '¡Agarrado derribado! Cuerda rota', x_miss: 'Fallo', x_out: 'Fuera del valle', x_gorge: 'Al barranco',
  x_tilt_west: '← hacia el Ocaso', x_tilt_east: 'hacia el Alba →',
  x_how_ctrl_1: 'Ratón/táctil: pulsa, arrastra hacia atrás (tensión) y suelta. La flecha marca dirección y fuerza.',
  x_how_ctrl_2: 'Teclado: ← → / A D ángulo · ↑ ↓ / W S potencia · Mayús fino · Espacio: ¡Fuego! · Esc: Pausa',
  x_how_ctrl_2_touch: 'Botones: flechas para ángulo y potencia · Fino · Fuego · Pausa. También puedes arrastrar la honda.',
  x_how_ctrl_3: 'Más cuerdas tuyas → la torre se inclina hacia tu lado; a 22° vuelca y ganas. Snipa a sus tiradores del puente.',
  x_version: 'v0.3 · pivote torre'
};

CZ.TH = function (desk, touch) { return (window.TouchUI && TouchUI.enabled) ? touch : desk; };
