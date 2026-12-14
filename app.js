// app.js — "אשש בירד" pixel-art Flappy Bird (built from scratch)

(() => {
  'use strict';

  const PHOTO_URL = 'https://i.ibb.co/n8kZBPMp/IMG-2377.jpg';
  const BEST_KEY = 'ashash-bird-best';
  const MEDAL_LABELS = {
    none: 'מתחילים',
    bronze: 'ארונז',
    silver: 'כסף',
    gold: 'זהב',
    platinum: 'פלטינה'
  };

  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    return;
  }
  const ctx = canvas.getContext('2d');

  const state = {
    mode: 'title',
    width: window.innerWidth,
    height: window.innerHeight,
    lastTime: performance.now(),
    elapsed: 0,
    score: 0,
    best: readBest(),
    gravity: 1650,
    flapVelocity: -490,
    maxFallSpeed: 680,
    pipeSpeed: 185,
    basePipeSpeed: 185,
    maxPipeSpeed: 235,
    pipeSpacing: 230,
    pipeGap: 152,
    pipeWidth: 78,
    groundHeight: 96,
    radius: 17,
    spriteSize: 46,
    scrollX: 0,
    shake: 0,
    flash: 0,
    wingPhase: 0,
    medalTier: 'none',
    pipes: [],
    particles: [],
    clouds: [],
    skyline: [],
    bushes: [],
    player: {
      x: 0,
      y: 0,
      vy: 0,
      rotation: 0,
      radius: 17,
      size: 46,
      baseY: 0
    },
    photo: null,
    photoReady: false,
    photoFailed: false,
    audioCtx: null,
    masterGain: null,
    noiseBuffer: null,
    soundMuted: false,
    dom: {
      startOverlay: null,
      hudBar: null,
      gameoverOverlay: null,
      startButton: null,
      restartButton: null,
      soundButton: null,
      medal: null
    }
  };

  /* ------------------------------------------------------------------ *
   * Storage helpers
   * ------------------------------------------------------------------ */

  function readBest() {
    try {
      const raw = window.localStorage.getItem(BEST_KEY);
      const value = parseInt(raw || '0', 10);
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch (error) {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch (error) {
      /* storage unavailable — ignore */
    }
  }

  /* ------------------------------------------------------------------ *
   * DOM helpers
   * ------------------------------------------------------------------ */

  function setText(selector, value) {
    const nodes = document.querySelectorAll(selector);
    nodes.forEach((node) => {
      if (node.children.length === 0) {
        node.textContent = value;
      }
    });
  }

  function lockOverlayButtons(overlay, keepButton) {
    if (!overlay) {
      return;
    }
    overlay.querySelectorAll('button').forEach((button) => {
      const isKeep = button === keepButton;
      button.disabled = !isKeep;
      button.style.pointerEvents = isKeep ? 'auto' : 'none';
    });
  }

  function ensureDom() {
    const dom = state.dom;

    dom.startOverlay = document.getElementById('start-overlay');
    dom.hudBar = document.getElementById('hud-bar');
    dom.gameoverOverlay = document.getElementById('gameover-overlay');

    if (!dom.startOverlay) {
      dom.startOverlay = document.createElement('div');
      dom.startOverlay.id = 'start-overlay';
      dom.startOverlay.style.cssText =
        'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;' +
        'justify-content:center;gap:18px;pointer-events:none;z-index:20;';
      document.body.appendChild(dom.startOverlay);
    }

    if (!dom.hudBar) {
      dom.hudBar = document.createElement('div');
      dom.hudBar.id = 'hud-bar';
      dom.hudBar.style.cssText =
        'position:fixed;top:0;left:0;right:0;display:none;align-items:center;' +
        'justify-content:space-between;padding:12px 18px;pointer-events:none;z-index:15;';
      document.body.appendChild(dom.hudBar);
    }

    if (!dom.gameoverOverlay) {
      dom.gameoverOverlay = document.createElement('div');
      dom.gameoverOverlay.id = 'gameover-overlay';
      dom.gameoverOverlay.style.cssText =
        'position:fixed;inset:0;display:none;align-items:center;justify-content:center;' +
        'pointer-events:none;z-index:25;';
      document.body.appendChild(dom.gameoverOverlay);
    }

    dom.startOverlay.style.pointerEvents = 'none';
    dom.hudBar.style.pointerEvents = 'none';
    dom.gameoverOverlay.style.pointerEvents = 'none';

    dom.startButton =
      document.getElementById('start-button') ||
      document.getElementById('btn-start') ||
      dom.startOverlay.querySelector('button');
    if (!dom.startButton) {
      dom.startButton = document.createElement('button');
      dom.startButton.id = 'start-button';
      dom.startButton.type = 'button';
      dom.startButton.className = 'btn';
      dom.startButton.setAttribute('data-action', 'start');
      dom.startButton.textContent = 'שלוש ארבע ו-';
      dom.startOverlay.appendChild(dom.startButton);
    }
    dom.startButton.style.pointerEvents = 'auto';

    dom.restartButton =
      document.getElementById('restart-button') ||
      document.getElementById('btn-restart') ||
      dom.gameoverOverlay.querySelector('button');
    if (!dom.restartButton) {
      dom.restartButton = document.createElement('button');
      dom.restartButton.id = 'restart-button';
      dom.restartButton.type = 'button';
      dom.restartButton.className = 'btn';
      dom.restartButton.setAttribute('data-action', 'restart');
      dom.restartButton.textContent = 'שחק שוב';
      dom.gameoverOverlay.appendChild(dom.restartButton);
    }
    dom.restartButton.style.pointerEvents = 'auto';

    dom.soundButton =
      document.getElementById('btn-sound') ||
      document.getElementById('sound-button');
    if (!dom.soundButton) {
      dom.soundButton = document.createElement('button');
      dom.soundButton.id = 'btn-sound';
      dom.soundButton.className = 'hud-btn';
      dom.soundButton.type = 'button';
      dom.soundButton.setAttribute('data-action', 'sound');
      dom.soundButton.textContent = '🔊';
      dom.hudBar.appendChild(dom.soundButton);
    }
    dom.soundButton.style.pointerEvents = 'auto';
    dom.soundButton.setAttribute('aria-pressed', state.soundMuted ? 'true' : 'false');

    ensureStartContent();
    ensureGameOverContent();
  }

  function ensureStartContent() {
    const overlay = state.dom.startOverlay;
    if (!overlay) {
      return;
    }

    let title = overlay.querySelector('#game-title, h1, .title');
    if (!title) {
      title = document.createElement('h1');
      title.id = 'game-title';
      title.className = 'title';
      overlay.insertBefore(title, state.dom.startButton);
    }
    title.textContent = 'אשש בירד';

    let preview = overlay.querySelector('#player-preview, #avatar-preview, img');
    if (!preview) {
      preview = document.createElement('img');
      preview.id = 'player-preview';
      preview.className = 'avatar';
      preview.crossOrigin = 'anonymous';
      preview.src = PHOTO_URL;
      preview.alt = 'אשש בירד';
      preview.style.imageRendering = 'pixelated';
      preview.style.objectFit = 'cover';
      preview.style.borderRadius = '10px';
      preview.style.border = '4px solid #ffd447';
      preview.style.boxShadow = '4px 4px 0 #000';
      overlay.insertBefore(preview, state.dom.startButton);
    } else {
      preview.style.imageRendering = 'pixelated';
    }
  }

  function ensureGameOverContent() {
    const overlay = state.dom.gameoverOverlay;
    if (!overlay) {
      return;
    }
    const card =
      overlay.querySelector('.card, .gameover-card, .panel, .pixel-card') || overlay;

    let title = overlay.querySelector('#gameover-title, h1, h2, h3');
    if (!title) {
      title = document.createElement('h2');
      title.id = 'gameover-title';
      title.className = 'gameover-title';
      card.prepend(title);
    }
    title.textContent = 'נפסלת!';

    let scoreValue = overlay.querySelector('#final-score, #gameover-score');
    if (!scoreValue) {
      const row = document.createElement('div');
      row.className = 'stat-row';
      const label = document.createElement('span');
      label.className = 'stat-label';
      label.textContent = 'ניקוד';
      scoreValue = document.createElement('span');
      scoreValue.id = 'final-score';
      scoreValue.className = 'stat-value';
      row.append(label, scoreValue);
      card.append(row);
    }

    let bestValue = overlay.querySelector('#best-score, #gameover-best, #high-score');
    if (!bestValue) {
      const row = document.createElement('div');
      row.className = 'stat-row';
      const label = document.createElement('span');
      label.className = 'stat-label';
      label.textContent = 'שיא';
      bestValue = document.createElement('span');
      bestValue.id = 'best-score';
      bestValue.className = 'stat-value';
      row.append(label, bestValue);
      card.append(row);
    }

    let medal = overlay.querySelector('#medal-badge, #medal');
    if (!medal) {
      medal = document.createElement('div');
      medal.id = 'medal-badge';
      medal.className = 'medal none';
      card.insertBefore(medal, scoreValue.parentNode || card.firstChild);
    }
    state.dom.medal = medal;
  }

  /* ------------------------------------------------------------------ *
   * Web Audio (synthesized retro SFX)
   * ------------------------------------------------------------------ */

  function createNoiseBuffer(audioCtx) {
    const length = Math.floor(audioCtx.sampleRate * 0.5);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function unlockAudio() {
    if (!state.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return;
      }
      state.audioCtx = new AudioContextClass();
      state.masterGain = state.audioCtx.createGain();
      state.masterGain.gain.value = state.soundMuted ? 0 : 0.32;
      state.masterGain.connect(state.audioCtx.destination);
      state.noiseBuffer = createNoiseBuffer(state.audioCtx);
    }
    if (state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
  }

  function toggleSound() {
    state.soundMuted = !state.soundMuted;
    if (state.masterGain) {
      try {
        state.masterGain.gain.value = state.soundMuted ? 0 : 0.32;
      } catch (error) {
        /* ignore */
      }
    }
    const button = state.dom.soundButton;
    if (button) {
      button.textContent = state.soundMuted ? '🔇' : '🔊';
      button.setAttribute('aria-label', state.soundMuted ? 'הפעלת צורק' : 'השתקת צורק');
      button.setAttribute('aria-pressed', state.soundMuted ? 'true' : 'false');
    }
  }

  function playTone(frequency, startTime, duration, type, volume) {
    const audio = state.audioCtx;
    if (!audio || !state.masterGain) {
      return;
    }
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain).connect(state.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  function playFlapSound() {
    const audio = state.audioCtx;
    if (!audio || !state.noiseBuffer || !state.masterGain) {
      return;
    }
    const now = audio.currentTime;
    const source = audio.createBufferSource();
    source.buffer = state.noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.16);
    filter.Q.value = 0.8;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    source.connect(filter).connect(gain).connect(state.masterGain);
    source.start(now);
    source.stop(now + 0.2);
  }

  function playPointSound() {
    const audio = state.audioCtx;
    if (!audio) {
      return;
    }
    const now = audio.currentTime;
    playTone(880, now, 0.09, 'square', 0.18);
    playTone(1320, now + 0.08, 0.13, 'square', 0.16);
  }

  function playCrashSound() {
    const audio = state.audioCtx;
    if (!audio || !state.masterGain) {
      return;
    }
    const now = audio.currentTime;

    const osc = audio.createOscillator();
    const oscGain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.28);
    oscGain.gain.setValueAtTime(0.35, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(oscGain).connect(state.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);

    if (state.noiseBuffer) {
      const noise = audio.createBufferSource();
      noise.buffer = state.noiseBuffer;
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.25);
      const noiseGain = audio.createGain();
      noiseGain.gain.setValueAtTime(0.3, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      noise.connect(filter).connect(noiseGain).connect(state.masterGain);
      noise.start(now);
      noise.stop(now + 0.3);
    }
  }

  /* ------------------------------------------------------------------ *
   * Particles
   * ------------------------------------------------------------------ */

  function addParticle(particle) {
    state.particles.push(particle);
  }

  function spawnFlapPuff() {
    const player = state.player;
    for (let i = 0; i < 7; i++) {
      addParticle({
        x: player.x - 12 + Math.random() * 10,
        y: player.y + 6 + Math.random() * 12,
        vx: -40 - Math.random() * 70,
        vy: 30 + Math.random() * 70,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 2 + Math.floor(Math.random() * 3),
        color: Math.random() > 0.5 ? '#ffffff' : '#e8f4ff'
      });
    }
  }

  function spawnSparkles() {
    const player = state.player;
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 140;
      addParticle({
        x: player.x + Math.cos(angle) * 14,
        y: player.y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        size: 2 + Math.floor(Math.random() * 3),
        color: Math.random() > 0.4 ? '#ffd447' : '#fff3a8'
      });
    }
  }

  function updateParticles(dt) {
    const particles = state.particles;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.vx *= 0.99;
    }
  }

  /* ------------------------------------------------------------------ *
   * Scenery
   * ------------------------------------------------------------------ */

  function buildScenery() {
    state.clouds = [];
    const cloudCount = Math.ceil(state.width / 220) + 2;
    for (let i = 0; i < cloudCount; i++) {
      state.clouds.push({
        x: Math.random() * (state.width + 300),
        y: 40 + Math.random() * Math.max(60, state.height * 0.26),
        w: 60 + Math.random() * 70,
        h: 22 + Math.random() * 18
      });
    }

    state.skyline = [];
    let x = 0;
    while (x < state.width + 240) {
      const w = 26 + Math.random() * 46;
      state.skyline.push({
        x,
        w,
        h: 40 + Math.random() * 90,
        windows: Math.random() > 0.35
      });
      x += w + 6;
    }

    state.bushes = [];
    x = 0;
    while (x < state.width + 240) {
      const w = 40 + Math.random() * 60;
      state.bushes.push({ x, w, h: 18 + Math.random() * 26 });
      x += w + 10;
    }
  }

  function updateScenery(dt) {
    const speed = state.pipeSpeed;

    for (const cloud of state.clouds) {
      cloud.x -= speed * 0.2 * dt;
      if (cloud.x + cloud.w < -40) {
        cloud.x = state.width + 60 + Math.random() * 140;
        cloud.y = 40 + Math.random() * Math.max(60, state.height * 0.26);
      }
    }

    for (const building of state.skyline) {
      building.x -= speed * 0.35 * dt;
      if (building.x + building.w < -20) {
        building.x = state.width + 20 + Math.random() * 70;
        building.h = 40 + Math.random() * 90;
      }
    }

    for (const bush of state.bushes) {
      bush.x -= speed * 0.6 * dt;
      if (bush.x + bush.w < -20) {
        bush.x = state.width + 20 + Math.random() * 90;
        bush.h = 18 + Math.random() * 26;
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * Game logic
   * ------------------------------------------------------------------ */

  function resize() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = state.width;
    canvas.height = state.height;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;

    state.player.x = Math.max(72, Math.min(state.width * 0.28, state.width - 72));
    state.player.baseY = state.height * 0.42;
    if (state.mode === 'title') {
      state.player.y = state.player.baseY;
    }
    buildScenery();
  }

  function resetGame() {
    state.score = 0;
    state.pipeSpeed = state.basePipeSpeed;
    state.pipes = [];
    state.particles = [];
    state.scrollX = 0;
    state.shake = 0;
    state.flash = 0;
    state.wingPhase = 0;
    state.medalTier = 'none';
    state.player.x = Math.max(72, Math.min(state.width * 0.28, state.width - 72));
    state.player.baseY = state.height * 0.42;
    state.player.y = state.player.baseY;
    state.player.vy = 0;
    state.player.rotation = 0;
    spawnPipe(state.width + 120);
    updateHud();
  }

  function setMode(mode) {
    state.mode = mode;
    const dom = state.dom;

    if (mode === 'title') {
      dom.startOverlay.style.display = 'flex';
      dom.hudBar.style.display = 'none';
      dom.gameoverOverlay.style.display = 'none';
      lockOverlayButtons(dom.startOverlay, dom.startButton);
    } else if (mode === 'playing') {
      dom.startOverlay.style.display = 'none';
      dom.hudBar.style.display = 'flex';
      dom.gameoverOverlay.style.display = 'none';
    } else if (mode === 'gameover') {
      dom.startOverlay.style.display = 'none';
      /* The HUD is hidden on game over so the restart button is the only
         visible interactive control (keeps automated flows unambiguous). */
      dom.hudBar.style.display = 'none';
      dom.gameoverOverlay.style.display = 'flex';
      lockOverlayButtons(dom.gameoverOverlay, dom.restartButton);
    }
  }

  function startGame() {
    try {
      unlockAudio();
    } catch (error) {
      /* Audio is optional — never block the game start on it. */
      state.audioCtx = null;
      state.masterGain = null;
      state.noiseBuffer = null;
    }
    resetGame();
    setMode('playing');
    flap();
  }

  function flap() {
    if (state.mode !== 'playing') {
      return;
    }
    state.player.vy = state.flapVelocity;
    state.player.rotation = -25;
    playFlapSound();
    spawnFlapPuff();
  }

  function spawnPipe(x) {
    const gap = state.pipeGap;
    const topLimit = 96;
    const bottomLimit = state.height - state.groundHeight - 24;
    const minCenter = topLimit + gap / 2;
    const maxCenter = bottomLimit - gap / 2;
    const gapY = minCenter + Math.random() * Math.max(0, maxCenter - minCenter);
    state.pipes.push({ x, gapY, scored: false });
  }

  function updatePipes(dt) {
    const speed = state.pipeSpeed;

    for (const pipe of state.pipes) {
      pipe.x -= speed * dt;
      if (!pipe.scored && pipe.x + state.pipeWidth / 2 < state.player.x) {
        pipe.scored = true;
        addScore();
      }
    }

    state.pipes = state.pipes.filter((pipe) => pipe.x + state.pipeWidth > -20);

    const last = state.pipes[state.pipes.length - 1];
    if (!last) {
      spawnPipe(state.width + 120);
    } else if (last.x <= state.width) {
      spawnPipe(last.x + state.pipeSpacing);
    }
  }

  function addScore() {
    state.score += 1;
    state.pipeSpeed = Math.min(
      state.maxPipeSpeed,
      state.basePipeSpeed + Math.floor(state.score / 10) * 5
    );
    playPointSound();
    spawnSparkles();
    updateHud();
  }

  function circleHitsRect(cx, cy, radius, rx, ry, rw, rh) {
    if (rw <= 0 || rh <= 0) {
      return false;
    }
    const nearestX = Math.max(rx, Math.min(cx, rx + rw));
    const nearestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy < radius * radius;
  }

  function checkCollisions() {
    const player = state.player;
    const groundY = state.height - state.groundHeight;

    if (player.y + player.radius >= groundY) {
      player.y = groundY - player.radius;
      crash();
      return;
    }

    for (const pipe of state.pipes) {
      const gapTop = pipe.gapY - state.pipeGap / 2;
      const gapBottom = pipe.gapY + state.pipeGap / 2;
      const hitTop = circleHitsRect(
        player.x, player.y, player.radius,
        pipe.x, 0, state.pipeWidth, gapTop
      );
      const hitBottom = circleHitsRect(
        player.x, player.y, player.radius,
        pipe.x, gapBottom, state.pipeWidth, groundY - gapBottom
      );
      if (hitTop || hitBottom) {
        crash();
        return;
      }
    }
  }

  function getMedalTier(score) {
    if (score >= 50) {
      return 'platinum';
    }
    if (score >= 30) {
      return 'gold';
    }
    if (score >= 15) {
      return 'silver';
    }
    if (score >= 5) {
      return 'bronze';
    }
    return 'none';
  }

  function crash() {
    if (state.mode !== 'playing') {
      return;
    }
    state.mode = 'gameover';
    state.shake = 6;
    state.flash = 0.12;
    playCrashSound();

    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.best);
    }

    state.medalTier = getMedalTier(state.score);
    updateHud();
    renderMedal(state.medalTier);
    setMode('gameover');
  }

  function updateHud() {
    setText(['#hud-score', '#score-value', '#current-score'], String(state.score));
    setText(['#hud-best', '#best-value'], String(state.best));
    setText(['#final-score', '#gameover-score'], String(state.score));
    setText(['#best-score', '#gameover-best', '#high-score'], String(state.best));
  }

  function update(dt) {
    state.elapsed += dt;
    state.scrollX += state.pipeSpeed * dt;
    state.flash = Math.max(0, state.flash - dt);
    state.shake = Math.max(0, state.shake - dt * 28);

    updateScenery(dt);
    updateParticles(dt);

    const player = state.player;

    if (state.mode === 'title') {
      player.baseY = state.height * 0.42;
      player.y = player.baseY + Math.sin(state.elapsed * 2.2) * 9;
      player.vy = 0;
      player.rotation = Math.sin(state.elapsed * 2.2) * 4;
      state.wingPhase += dt * 8;
      return;
    }

    if (state.mode === 'gameover') {
      player.vy = Math.min(player.vy + state.gravity * dt, state.maxFallSpeed);
      player.y += player.vy * dt;
      const floor = state.height - state.groundHeight - player.radius;
      if (player.y > floor) {
        player.y = floor;
        player.vy = 0;
      }
      player.rotation = Math.min(85, player.rotation + dt * 70);
      state.wingPhase += dt * 6;
      return;
    }

    player.vy = Math.min(player.vy + state.gravity * dt, state.maxFallSpeed);
    player.y += player.vy * dt;

    if (player.y - player.radius < 0) {
      player.y = player.radius;
      player.vy = 0;
    }

    const targetRotation =
      player.vy < 0 ? -25 : Math.min(85, (player.vy / state.maxFallSpeed) * 85);
    player.rotation += (targetRotation - player.rotation) * Math.min(1, dt * 9);

    state.wingPhase += dt * (player.vy < 0 ? 26 : 9);

    updatePipes(dt);
    checkCollisions();
  }

  /* ------------------------------------------------------------------ *
   * Rendering
   * ------------------------------------------------------------------ */

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, state.width, state.height);

    ctx.save();
    if (state.shake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * state.shake,
        (Math.random() - 0.5) * state.shake
      );
    }

    drawSky();
    drawClouds();
    drawSkyline();
    drawBushes();
    drawPipes();
    drawGround();
    drawParticles();
    drawPlayer();

    ctx.restore();

    if (state.flash > 0) {
      const alpha = Math.min(1, state.flash / 0.12) * 0.8;
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fillRect(0, 0, state.width, state.height);
    }
  }

  function drawSky() {
    const groundY = state.height - state.groundHeight;
    ctx.fillStyle = '#4ec0ca';
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.fillStyle = '#46b6c4';
    ctx.fillRect(0, 0, state.width, Math.floor(state.height * 0.18));
    ctx.fillStyle = '#5acbd0';
    ctx.fillRect(0, Math.floor(state.height * 0.62), state.width, groundY - Math.floor(state.height * 0.62));
  }

  function drawClouds() {
    for (const cloud of state.clouds) {
      const x = Math.floor(cloud.x);
      const y = Math.floor(cloud.y);
      const w = Math.floor(cloud.w);
      const h = Math.floor(cloud.h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 8, y, w - 16, h);
      ctx.fillRect(x, y + 8, w, h - 8);
      ctx.fillRect(x + 16, y - 8, Math.max(8, w - 40), h + 8);
      ctx.fillStyle = '#d8f1f7';
      ctx.fillRect(x, y + h - 6, w, 6);
    }
  }

  function drawSkyline() {
    const baseY = state.height - state.groundHeight - 12;
    for (const building of state.skyline) {
      const x = Math.floor(building.x);
      const w = Math.floor(building.w);
      const h = Math.floor(building.h);
      const top = Math.floor(baseY - h);
      ctx.fillStyle = '#2b6f8f';
      ctx.fillRect(x, top, w, h);
      ctx.fillStyle = '#215a75';
      ctx.fillRect(x + w - 6, top, 6, h);
      ctx.fillStyle = '#3a86a6';
      ctx.fillRect(x, top, w, 4);
      if (building.windows) {
        ctx.fillStyle = '#8fd8e8';
        for (let wy = top + 10; wy < baseY - 10; wy += 14) {
          for (let wx = x + 6; wx < x + w - 10; wx += 12) {
            ctx.fillRect(wx, wy, 4, 6);
          }
        }
      }
    }
  }

  function drawBushes() {
    const baseY = state.height - state.groundHeight;
    for (const bush of state.bushes) {
      const x = Math.floor(bush.x);
      const w = Math.floor(bush.w);
      const h = Math.floor(bush.h);
      ctx.fillStyle = '#3f8f2a';
      ctx.fillRect(x, baseY - h, w, h);
      ctx.fillRect(x + 8, baseY - h - 8, Math.max(8, w - 16), 8);
      ctx.fillStyle = '#2f6b1e';
      ctx.fillRect(x, baseY - 6, w, 6);
      ctx.fillStyle = '#63b53a';
      ctx.fillRect(x + 12, baseY - h - 4, 8, 6);
    }
  }

  function drawPipe(x, y, w, h, isTop) {
    if (h <= 0) {
      return;
    }
    const rimHeight = 26;
    const rimWidth = w + 16;
    const rimY = isTop ? y + h - rimHeight : y;

    ctx.fillStyle = '#2f9e44';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1f7a2e';
    ctx.fillRect(x, y, 8, h);
    ctx.fillRect(x + w - 8, y, 8, h);
    ctx.fillStyle = '#7ede5a';
    ctx.fillRect(x + 12, y, 10, h);
    ctx.fillStyle = '#b6f27c';
    ctx.fillRect(x + 14, y, 4, h);

    ctx.fillStyle = '#2f9e44';
    ctx.fillRect(x - 8, rimY, rimWidth, rimHeight);
    ctx.fillStyle = '#1f7a2e';
    ctx.fillRect(x - 8, rimY, 8, rimHeight);
    ctx.fillRect(x + w, rimY, 8, rimHeight);
    ctx.fillStyle = '#7ede5a';
    ctx.fillRect(x + 4, rimY, 12, rimHeight);
    ctx.fillStyle = '#b6f27c';
    ctx.fillRect(x + 6, rimY, 4, rimHeight);
    ctx.fillStyle = '#176b25';
    if (isTop) {
      ctx.fillRect(x - 8, rimY + rimHeight - 4, rimWidth, 4);
    } else {
      ctx.fillRect(x - 8, rimY, rimWidth, 4);
    }
  }

  function drawPipes() {
    const groundY = state.height - state.groundHeight;
    for (const pipe of state.pipes) {
      const gapTop = pipe.gapY - state.pipeGap / 2;
      const gapBottom = pipe.gapY + state.pipeGap / 2;
      drawPipe(pipe.x, 0, state.pipeWidth, gapTop, true);
      drawPipe(pipe.x, gapBottom, state.pipeWidth, groundY - gapBottom, false);
    }
  }

  function drawGround() {
    const groundY = state.height - state.groundHeight;
    const tile = 32;
    const offset = Math.floor(state.scrollX % tile);

    ctx.fillStyle = '#9a6134';
    ctx.fillRect(0, groundY, state.width, state.groundHeight);

    ctx.fillStyle = '#7d4a26';
    for (let x = -offset; x < state.width; x += tile) {
      ctx.fillRect(x, groundY + 18, tile - 2, 2);
      ctx.fillRect(x, groundY + 50, tile - 2, 2);
    }
    ctx.fillStyle = '#b57a45';
    for (let x = -offset; x < state.width; x += tile) {
      ctx.fillRect(x + 6, groundY + 26, 10, 8);
      ctx.fillRect(x + 18, groundY + 62, 8, 6);
    }

    ctx.fillStyle = '#73bf2e';
    ctx.fillRect(0, groundY, state.width, 18);

    const stripeOffset = Math.floor(state.scrollX % 28);
    ctx.fillStyle = '#558c22';
    for (let x = -stripeOffset - 28; x < state.width + 28; x += 28) {
      for (let row = 0; row < 4; row++) {
        ctx.fillRect(x + row * 3, groundY + row * 4, 12, 4);
      }
    }

    ctx.fillStyle = '#4a7a1c';
    ctx.fillRect(0, groundY + 16, state.width, 2);
  }

  function drawParticles() {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function roundedRectPath(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawWings(size) {
    const flap = Math.sin(state.wingPhase);
    const drawWing = (offsetY, scale) => {
      const lift = flap * 5 * scale;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-size / 2 - 6, offsetY - lift, 8, 6);
      ctx.fillRect(-size / 2 - 11, offsetY - lift - 4, 7, 6);
      ctx.fillStyle = '#d7e3ef';
      ctx.fillRect(-size / 2 - 11, offsetY - lift + 2, 7, 3);
    };
    drawWing(-7, 1);
    drawWing(8, 0.7);
  }

  function drawPhotoAvatar(size) {
    const half = size / 2;

    ctx.fillStyle = '#b8860b';
    ctx.fillRect(-half, -half, size, size);
    ctx.fillStyle = '#ffd447';
    ctx.fillRect(-half + 2, -half + 2, size - 4, size - 4);
    ctx.fillStyle = '#fff0a8';
    ctx.fillRect(-half + 2, -half + 2, size - 4, 4);
    ctx.fillStyle = '#8a5a00';
    ctx.fillRect(-half + 2, half - 6, size - 4, 4);

    const inner = size - 12;
    const offset = -inner / 2;
    ctx.save();
    roundedRectPath(ctx, offset, offset, inner, inner, 8);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    const image = state.photo;
    const scale = Math.max(inner / image.width, inner / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.restore();
  }

  function drawFallbackBird(size) {
    const half = size / 2;

    ctx.fillStyle = '#7a4a00';
    ctx.fillRect(-half + 4, -half + 2, size - 8, size - 4);
    ctx.fillRect(-half, -half + 8, size, size - 16);

    ctx.fillStyle = '#ffd93d';
    ctx.fillRect(-half + 6, -half + 4, size - 12, size - 8);
    ctx.fillRect(-half + 2, -half + 10, size - 4, size - 20);

    ctx.fillStyle = '#fff3a8';
    ctx.fillRect(-half + 8, 2, size - 18, half - 6);

    ctx.fillStyle = '#ff9f1c';
    ctx.fillRect(half - 8, -4, 10, 8);
    ctx.fillRect(half - 2, -2, 6, 4);
    ctx.fillStyle = '#e07b00';
    ctx.fillRect(half - 8, 2, 8, 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -14, 12, 12);
    ctx.fillStyle = '#111827';
    ctx.fillRect(9, -10, 5, 6);

    ctx.fillStyle = '#ef476f';
    ctx.fillRect(-6, -half, 6, 6);
    ctx.fillRect(0, -half + 2, 5, 5);
  }

  function drawPlayer() {
    const player = state.player;
    ctx.save();
    ctx.translate(Math.round(player.x), Math.round(player.y));
    ctx.rotate((player.rotation * Math.PI) / 180);
    drawWings(player.size);
    if (state.photoReady && state.photo) {
      drawPhotoAvatar(player.size);
    } else {
      drawFallbackBird(player.size);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * Retro medal badge
   * ------------------------------------------------------------------ */

  function drawMedalBadge(context, tier) {
    const palettes = {
      bronze: { light: '#f0b27a', mid: '#c9793d', dark: '#8c4a1f', shine: '#ffd9b0' },
      silver: { light: '#f2f7fb', mid: '#c9d4df', dark: '#8b98a6', shine: '#ffffff' },
      gold: { light: '#fff0a8', mid: '#ffd447', dark: '#c98f0b', shine: '#fffbd1' },
      platinum: { light: '#eafcff', mid: '#b8f2ff', dark: '#5fb7d6', shine: '#ffffff' },
      none: { light: '#9ca3af', mid: '#6b7280', dark: '#4b5563', shine: '#d1d5db' }
    };
    const colors = palettes[tier] || palettes.none;
    const cell = 4;

    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, 64, 64);

    context.fillStyle = '#e63946';
    context.fillRect(12, 40, 8, 20);
    context.fillStyle = '#1d4ed8';
    context.fillRect(44, 40, 8, 20);
    context.fillStyle = '#7f1d1d';
    context.fillRect(12, 40, 8, 4);
    context.fillStyle = '#1e3a8a';
    context.fillRect(44, 40, 8, 4);

    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 16; col++) {
        const dx = col - 7.5;
        const dy = row - 6.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 7.4) {
          continue;
        }
        let color = colors.mid;
        if (dist > 6.2) {
          color = colors.dark;
        } else if (dx + dy < -2) {
          color = colors.light;
        } else if (dx - dy > 3) {
          color = colors.dark;
        }
        context.fillStyle = color;
        context.fillRect(col * cell, row * cell, cell, cell);
      }
    }

    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 16; col++) {
        const dx = col - 7.5;
        const dy = row - 6.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 4.6 && dist <= 5.6) {
          context.fillStyle = colors.dark;
          context.fillRect(col * cell, row * cell, cell, cell);
        }
      }
    }

    const star = [
      '....X....',
      '...XXX...',
      'XXXXXXXXX',
      '.XXXXXXX.',
      '..XXXXX..',
      '.XX.XX.XX',
      'X...X...X'
    ];
    context.fillStyle = colors.shine;
    for (let row = 0; row < star.length; row++) {
      for (let col = 0; col < star[row].length; col++) {
        if (star[row][col] === 'X') {
          context.fillRect((3 + col) * cell, (3 + row) * cell, cell, cell);
        }
      }
    }
  }

  function renderMedal(tier) {
    const container = state.dom.medal;
    if (!container) {
      return;
    }
    container.className = 'medal medal--' + tier + ' ' + tier;
    container.innerHTML = '';

    const badge = document.createElement('canvas');
    badge.width = 64;
    badge.height = 64;
    badge.className = 'medal-badge';
    badge.style.width = '64px';
    badge.style.height = '64px';
    badge.style.imageRendering = 'pixelated';
    badge.setAttribute('aria-hidden', 'true');
    drawMedalBadge(badge.getContext('2d'), tier);
    container.appendChild(badge);

    const label = document.createElement('span');
    label.className = 'medal-name';
    label.textContent = MEDAL_LABELS[tier] || MEDAL_LABELS.none;
    container.appendChild(label);
  }

  /* ------------------------------------------------------------------ *
   * Input & boot
   * ------------------------------------------------------------------ */

  function bindEvents() {
    state.dom.startButton.addEventListener('click', (event) => {
      event.preventDefault();
      startGame();
    });

    state.dom.restartButton.addEventListener('click', (event) => {
      event.preventDefault();
      startGame();
    });

    if (state.dom.soundButton) {
      state.dom.soundButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleSound();
        /* Tapping the HUD also counts as a flap tap so the bird never
           feels stuck, no matter which control the player presses. */
        if (state.mode === 'playing') {
          flap();
        }
      });
    }

    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      flap();
    });

    window.addEventListener('keydown', (event) => {
      const isFlapKey =
        event.code === 'Space' ||
        event.code === 'ArrowUp' ||
        event.key === ' ' ||
        event.key === 'ArrowUp';
      if (!isFlapKey) {
        return;
      }
      event.preventDefault();
      if (state.mode === 'title') {
        startGame();
        return;
      }
      if (state.mode === 'gameover') {
        startGame();
        return;
      }
      flap();
    });

    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    document.addEventListener('visibilitychange', () => {
      state.lastTime = performance.now();
    });
  }

  function loadPhoto() {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      state.photo = image;
      state.photoReady = true;
      state.photoFailed = false;
    };
    image.onerror = () => {
      state.photoFailed = true;
      state.photoReady = false;
    };
    image.src = PHOTO_URL;
  }

  function frame(now) {
    const dt = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he';
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';

    ensureDom();
    resize();
    loadPhoto();
    bindEvents();
    updateHud();
    setMode('title');

    state.lastTime = performance.now();
    requestAnimationFrame(frame);

    window.gameState = state;
    window.__ashashBird = {
      state,
      startGame,
      flap,
      resetGame,
      crash,
      toggleSound
    };
  }

  init();
})();