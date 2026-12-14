document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  const FALLBACK_LEVEL = {
    width: 3600,
    height: 700,
    platforms: [
      { x: 0, y: 600, w: 500, h: 100, type: "ground" },
      { x: 600, y: 600, w: 400, h: 100, type: "ground" },
      { x: 1100, y: 600, w: 400, h: 100, type: "ground" },
      { x: 1600, y: 600, w: 400, h: 100, type: "ground" },
      { x: 2100, y: 600, w: 400, h: 100, type: "ground" },
      { x: 2600, y: 600, w: 500, h: 100, type: "ground" },
      { x: 3200, y: 600, w: 400, h: 100, type: "ground" },
      { x: 700, y: 480, w: 140, h: 40, type: "brick" },
      { x: 1300, y: 440, w: 140, h: 40, type: "brick" },
      { x: 1900, y: 400, w: 140, h: 40, type: "brick" },
      { x: 2500, y: 460, w: 140, h: 40, type: "brick" },
      { x: 900, y: 520, w: 40, h: 40, type: "question" },
      { x: 1500, y: 480, w: 40, h: 40, type: "question" },
      { x: 2100, y: 440, w: 40, h: 40, type: "question" },
      { x: 2800, y: 500, w: 40, h: 40, type: "question" },
      { x: 800, y: 520, w: 60, h: 160, type: "pipe" },
      { x: 2000, y: 480, w: 60, h: 200, type: "pipe" },
      { x: 3000, y: 500, w: 60, h: 160, type: "pipe" }
    ],
    coins: [
      { x: 100, y: 540 }, { x: 300, y: 540 }, { x: 500, y: 540 },
      { x: 750, y: 440 }, { x: 850, y: 440 }, { x: 950, y: 440 },
      { x: 1150, y: 540 }, { x: 1350, y: 400 }, { x: 1450, y: 400 }, { x: 1550, y: 400 },
      { x: 1750, y: 540 }, { x: 1950, y: 360 }, { x: 2050, y: 360 }, { x: 2150, y: 360 },
      { x: 2350, y: 540 }, { x: 2550, y: 420 }, { x: 2650, y: 420 }, { x: 2750, y: 420 },
      { x: 2950, y: 540 }, { x: 3100, y: 540 }, { x: 3300, y: 540 }, { x: 3400, y: 540 },
      { x: 3500, y: 540 }, { x: 1000, y: 540 }, { x: 1200, y: 540 }
    ],
    enemies: [
      { x: 800, y: 560, minX: 650, maxX: 1000, speed: 90, w: 40, h: 40, dir: 1 },
      { x: 1400, y: 560, minX: 1250, maxX: 1600, speed: 110, w: 40, h: 40, dir: 1 },
      { x: 2000, y: 560, minX: 1850, maxX: 2200, speed: 100, w: 40, h: 40, dir: 1 },
      { x: 2600, y: 560, minX: 2450, maxX: 2900, speed: 95, w: 40, h: 40, dir: 1 },
      { x: 3200, y: 560, minX: 3050, maxX: 3500, speed: 105, w: 40, h: 40, dir: 1 },
      { x: 1800, y: 360, minX: 1700, maxX: 2100, speed: 80, w: 40, h: 40, dir: 1 }
    ],
    goal: { x: 3400, y: 440, w: 30, h: 160 }
  };

  const state = {
    mode: "title",
    score: 0,
    coins: 0,
    lives: 3,
    timeLeft: 180,
    timerTick: 0,
    combo: 0,
    comboTimer: 0,
    level: null,
    physics: {
      gravityUp: 1250,
      gravityDown: 1950,
      accelGround: 1400,
      accelAir: 950,
      decel: 1600,
      turnaround: 2400,
      maxSpeed: 280,
      jumpForce: -620,
      jumpCut: 0.55,
      jumpCutThreshold: -220,
      coyoteTime: 0.12,
      jumpBufferTime: 0.12,
      stompBounce: -420,
      stompBounceJump: -560,
      knockbackVx: 200,
      knockbackVy: -350
    },
    player: {
      x: 100, y: 400, vx: 0, vy: 0, w: 46, h: 46,
      grounded: false, coyote: 0, jumpBuffer: 0,
      facing: 1, invulnerable: 0, squash: 1, dead: false,
      prevY: 400, wasJumpHeld: false, jumpLocked: false
    },
    cameraX: 0,
    input: { left: false, right: false, jump: false },
    images: { player: null },
    particles: [],
    floatingTexts: [],
    last: 0,
    titleTime: 0
  };

  const playerImg = new Image();
  playerImg.crossOrigin = "anonymous";
  playerImg.src = "https://i.ibb.co/n8kZBPMp/IMG-2377.jpg";
  playerImg.onload = () => { state.images.player = playerImg; };
  playerImg.onerror = () => { state.images.player = null; };

  function setInput(key, val) { state.input[key] = val; }

  window.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "א") setInput("left", true);
    if (e.key === "ArrowRight" || e.key === "ד") setInput("right", true);
    if (e.key === "ArrowUp" || e.key === " ") setInput("jump", true);
  });
  window.addEventListener("keyup", e => {
    if (e.key === "ArrowLeft" || e.key === "א") setInput("left", false);
    if (e.key === "ArrowRight" || e.key === "ד") setInput("right", false);
    if (e.key === "ArrowUp" || e.key === " ") setInput("jump", false);
  });

  function addBtn(id, key) {
    const btn = document.getElementById(id);
    const down = (e) => { e.preventDefault(); setInput(key, true); };
    const up = (e) => { e.preventDefault(); setInput(key, false); };
    btn.addEventListener("touchstart", down, { passive: false });
    btn.addEventListener("touchend", up, { passive: false });
    btn.addEventListener("mousedown", down);
    btn.addEventListener("mouseup", up);
    btn.addEventListener("mouseleave", up);
  }
  addBtn("btn-left", "left");
  addBtn("btn-right", "right");
  addBtn("btn-jump", "jump");

  document.getElementById("btn-start").addEventListener("click", () => {
    document.getElementById("start-overlay").style.display = "none";
    state.mode = "playing";
    resetGame();
    state.last = performance.now();
  });
  document.getElementById("btn-restart").addEventListener("click", () => {
    document.getElementById("gameover-overlay").style.display = "none";
    state.mode = "playing";
    resetGame();
    state.last = performance.now();
  });

  async function loadLevel() {
    try {
      const resp = await fetch("./data.json");
      const data = await resp.json();
      state.level = data.levels[0];
      state.physics = data.physics || state.physics;
    } catch (e) {
      state.level = FALLBACK_LEVEL;
    }
  }

  function resetGame() {
    const p = state.player;
    p.x = 100; p.y = 400; p.vx = 0; p.vy = 0;
    p.grounded = false; p.coyote = 0; p.jumpBuffer = 0;
    p.facing = 1; p.invulnerable = 0; p.squash = 1; p.dead = false;
    p.prevY = 400; p.wasJumpHeld = false; p.jumpLocked = false;
    state.score = 0; state.coins = 0; state.lives = 3;
    state.timeLeft = 180; state.timerTick = 0;
    state.combo = 0; state.comboTimer = 0;
    state.cameraX = 0;
    if (state.level) {
      state.level.coins.forEach(c => c.collected = false);
      state.level.enemies.forEach(e => { e.dead = false; });
      state.level.platforms.forEach(pl => { pl.hit = false; pl.bump = 0; });
    }
    updateHUD();
  }

  function updateHUD() {
    document.getElementById("hud-score").textContent = state.score;
    document.getElementById("hud-coins").textContent = state.coins;
    document.getElementById("hud-lives").textContent = state.lives;
    document.getElementById("hud-timer").textContent = Math.ceil(state.timeLeft);
  }

  function addFloatingText(x, y, text, color = "#fff") {
    state.floatingTexts.push({ x, y, vy: -70, life: 1.0, text, color });
  }

  function spawnParticles(x, y, color) {
    for (let i = 0; i < 6; i++) {
      state.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 200,
        vy: (Math.random() - 0.5) * 200,
        life: 0.5,
        color
      });
    }
  }

  function loseLife(cause = "פגיעה", ignoreInvuln = false) {
    const p = state.player;
    if (!ignoreInvuln && p.invulnerable > 0) return;
    state.lives--;
    p.invulnerable = 1.8;
    p.vy = state.physics.knockbackVy;
    p.vx = p.facing * -state.physics.knockbackVx;
    p.squash = 0.6;
    updateHUD();
    if (state.lives <= 0) {
      p.dead = true;
      state.mode = "gameover";
      const overlay = document.getElementById("gameover-overlay");
      overlay.style.display = "flex";
      document.getElementById("end-message").textContent = cause === "זמן" ? "נגמר הזמן!" : "נגמרו החיים!";
      document.getElementById("final-score").textContent = `ניקוד סופי: ${state.score} | מטבעות: ${state.coins}`;
      const high = localStorage.getItem("ashio_highscore") || 0;
      document.getElementById("high-score").textContent = `שיא: ${high}`;
      if (state.score > high) localStorage.setItem("ashio_highscore", state.score);
    } else {
      respawnPlayer();
    }
  }

  function respawnPlayer() {
    const p = state.player;
    p.x = 100; p.y = 400; p.vx = 0; p.vy = 0;
    p.grounded = false; p.coyote = 0; p.jumpBuffer = 0;
    p.invulnerable = 1.5; p.squash = 1; p.dead = false;
    p.wasJumpHeld = false; p.jumpLocked = false;
    state.timeLeft = 180; state.timerTick = 0;
    state.combo = 0;
    updateHUD();
  }

  function showVictory() {
    const p = state.player;
    p.dead = true;
    state.mode = "gameover";
    const bonus = Math.floor(state.timeLeft * 10);
    state.score += bonus;
    const overlay = document.getElementById("gameover-overlay");
    overlay.style.display = "flex";
    document.getElementById("end-message").textContent = "ניצחון!";
    document.getElementById("final-score").textContent = `ניקוד סופי: ${state.score} | בונוס זמן: ${bonus}`;
    const high = localStorage.getItem("ashio_highscore") || 0;
    document.getElementById("high-score").textContent = `שיא: ${high}`;
    if (state.score > high) localStorage.setItem("ashio_highscore", state.score);
  }

  function rectIntersect(r1, r2) {
    return r1.x < r2.x + r2.w && r1.x + r1.w > r2.x &&
           r1.y < r2.y + r2.h && r1.y + r1.h > r2.y;
  }

  function hitBlock(plat) {
    if (plat.hit) return;
    plat.hit = true;
    plat.bump = -14;
    if (plat.type === "question") {
      state.score += 50;
      state.coins++;
      addFloatingText(plat.x + 20, plat.y - 10, "+50", "#ffd700");
      spawnParticles(plat.x + 20, plat.y - 10, "#ffd700");
    } else if (plat.type === "brick") {
      for (let e of state.level.enemies) {
        if (e.dead) continue;
        if (e.x + e.w > plat.x && e.x < plat.x + plat.w && e.y + e.h >= plat.y - 2 && e.y + e.h <= plat.y + 10) {
          e.dead = true;
          state.score += 100;
          addFloatingText(e.x, e.y, "+100", "#fff");
          spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ff0000");
        }
      }
    }
    updateHUD();
  }

  function drawHill(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.quadraticCurveTo(x + w / 2, y, x + w, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function drawCloud(x, y, w, h) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(x, y + h / 2, h / 2, 0, Math.PI);
    ctx.arc(x + w / 2, y - h / 4, h / 2, 0, Math.PI);
    ctx.arc(x + w, y + h / 2, h / 2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  }

  function drawCoin(x, y, time) {
    const spin = Math.sin(time * 5) * 0.5 + 0.5;
    const sx = 4 + spin * 16;
    const sw = 16 - spin * 16;
    ctx.fillStyle = "#ffd700";
    ctx.fillRect(x + sx, y, sw, 24);
    ctx.strokeStyle = "#b8860b";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + sx, y, sw, 24);
  }

  function drawEnemy(x, y, w, h, dir) {
    ctx.fillStyle = "#ff0000";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    const eyeX = dir > 0 ? x + w - 12 : x + 5;
    ctx.fillStyle = "#fff";
    ctx.fillRect(eyeX, y + 6, 6, 6);
    ctx.fillRect(eyeX + (dir > 0 ? -6 : 6), y + 6, 6, 6);
    ctx.fillStyle = "#000";
    ctx.fillRect(eyeX + 2, y + 8, 2, 2);
    ctx.fillRect(eyeX + (dir > 0 ? -4 : 4), y + 8, 2, 2);
  }

  function drawPipe(x, y, w, h) {
    ctx.fillStyle = "#2e7d32";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#1b5e20";
    ctx.fillRect(x - 4, y - 8, w + 8, 8);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  function drawQuestionBlock(x, y, w, h, hit, bump) {
    const drawY = y + (bump || 0);
    ctx.fillStyle = hit ? "#8b4513" : "#ffd700";
    ctx.fillRect(x, drawY, w, h);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, drawY, w, h);
    if (!hit) {
      ctx.fillStyle = "#000";
      ctx.font = "bold 20px Rubik";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", x + w / 2, drawY + h / 2 + 4);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    }
  }

  function drawPlayer(p, time) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const sy = p.squash;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, sy);
    ctx.translate(-cx, -cy);

    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffd700";
    ctx.strokeRect(p.x, p.y, p.w, p.h);

    ctx.fillStyle = "#fff";
    ctx.fillRect(p.x, p.y, p.w, p.h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
    ctx.clip();
    const img = state.images.player;
    if (img && img.complete) {
      ctx.drawImage(img, p.x + 2, p.y + 2, p.w - 4, p.h - 4);
    } else {
      ctx.fillStyle = "#ff6b6b";
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4ecdc4";
      ctx.fillRect(p.x + 6, p.y + 12, p.w - 12, p.h - 14);
      ctx.fillStyle = "#ffd700";
      ctx.fillRect(p.x + 8, p.y + 6, 8, 8);
      ctx.fillRect(p.x + p.w - 16, p.y + 6, 8, 8);
    }
    ctx.restore();

    ctx.restore();
  }

  function update() {
    const ph = state.physics;
    const p = state.player;
    const level = state.level;
    if (!level) return;

    state.timerTick += dt;
    if (state.timerTick >= 1) {
      state.timerTick = 0;
      state.timeLeft--;
      updateHUD();
      if (state.timeLeft <= 0) {
        loseLife("זמן");
        return;
      }
    }

    if (state.combo > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    const jumpPressed = state.input.jump && !p.wasJumpHeld;
    p.wasJumpHeld = state.input.jump;
    if (jumpPressed) p.jumpBuffer = ph.jumpBufferTime;

    const accel = p.grounded ? ph.accelGround : ph.accelAir;
    if (state.input.left) {
      p.facing = -1;
      if (p.vx > 0) p.vx -= ph.turnaround * dt;
      else p.vx -= accel * dt;
    } else if (state.input.right) {
      p.facing = 1;
      if (p.vx < 0) p.vx += ph.turnaround * dt;
      else p.vx += accel * dt;
    } else {
      const friction = p.grounded ? ph.decel : ph.accelAir * 0.4;
      if (p.vx > 0) p.vx = Math.max(0, p.vx - friction * dt);
      else if (p.vx < 0) p.vx = Math.min(0, p.vx + friction * dt);
    }
    if (p.vx > ph.maxSpeed) p.vx = ph.maxSpeed;
    if (p.vx < -ph.maxSpeed) p.vx = -ph.maxSpeed;

    if (p.grounded) p.coyote = ph.coyoteTime;
    else p.coyote = Math.max(0, p.coyote - dt);
    if (p.jumpBuffer > 0) p.jumpBuffer -= dt;

    if (p.vy < 0 && !state.input.jump && p.vy < ph.jumpCutThreshold) {
      p.vy *= ph.jumpCut;
    }

    const gravity = p.vy < 0 ? ph.gravityUp : ph.gravityDown;
    p.vy += gravity * dt;
    if (p.vy > 1200) p.vy = 1200;

    const canJump = p.grounded || p.coyote > 0 || p.jumpBuffer > 0;
    if (canJump && state.input.jump && !p.jumpLocked) {
      p.vy = ph.jumpForce;
      p.grounded = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.squash = 0.6;
      p.jumpLocked = true;
    }
    if (!state.input.jump) p.jumpLocked = false;

    p.prevY = p.y;
    p.x += p.vx * dt;
    p.grounded = false;
    for (let plat of level.platforms) {
      if (rectIntersect(p, plat)) {
        if (p.vx > 0) { p.x = plat.x - p.w; p.vx = 0; }
        else if (p.vx < 0) { p.x = plat.x + plat.w; p.vx = 0; }
      }
    }

    p.y += p.vy * dt;
    for (let plat of level.platforms) {
      if (rectIntersect(p, plat)) {
        if (p.vy > 0) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.grounded = true;
          if (p.squash < 1) p.squash = 1.2;
        } else if (p.vy < 0) {
          const overlapX = Math.min(p.x + p.w, plat.x + plat.w) - Math.max(p.x, plat.x);
          if (overlapX < 6) {
            const cx = plat.x + plat.w / 2;
            const px = p.x + p.w / 2;
            if (px < cx) p.x = plat.x - p.w - 0.5;
            else p.x = plat.x + plat.w + 0.5;
            p.y = plat.y + plat.h + 0.5;
            p.vx *= 0.4;
            p.vy = 0;
          } else {
            p.y = plat.y + plat.h;
            p.vy = 0;
            if ((plat.type === "question" || plat.type === "brick") && !plat.hit) {
              hitBlock(plat);
            }
          }
        }
      }
    }

    if (p.x < 0) p.x = 0;
    if (p.x + p.w > level.width) p.x = level.width - p.w;
    if (p.y > level.height + 60) { loseLife("פיט", true); return; }

    for (let c of level.coins) {
      if (!c.collected && rectIntersect(p, { x: c.x, y: c.y, w: 24, h: 24 })) {
        c.collected = true;
        state.coins++;
        state.score += 10;
        addFloatingText(c.x, c.y, "+10", "#ffd700");
        spawnParticles(c.x + 12, c.y + 12, "#ffd700");
        updateHUD();
      }
    }

    for (let e of level.enemies) {
      if (e.dead) continue;
      e.x += e.speed * dt * e.dir;
      if (e.x > e.maxX) { e.x = e.maxX; e.dir = -1; }
      if (e.x < e.minX) { e.x = e.minX; e.dir = 1; }

      const playerBottomPrev = p.prevY + p.h;
      const enemyMid = e.y + e.h / 2;
      const isStomp = p.vy > 0 && playerBottomPrev <= enemyMid + 4 && rectIntersect(p, e);

      if (isStomp) {
        e.dead = true;
        state.combo++;
        state.comboTimer = 1.0;
        let points = 100;
        for (let i = 1; i < state.combo; i++) points *= 2;
        if (points >= 800) {
          state.lives = Math.min(5, state.lives + 1);
          addFloatingText(e.x, e.y, "1UP!", "#0f0");
        } else {
          addFloatingText(e.x, e.y, "+" + points, "#fff");
        }
        state.score += points;
        p.vy = state.input.jump ? ph.stompBounceJump : ph.stompBounce;
        p.squash = 0.7;
        spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ff0000");
        updateHUD();
      } else if (rectIntersect(p, e) && p.invulnerable <= 0) {
        loseLife();
        return;
      }
    }

    if (p.invulnerable > 0) p.invulnerable -= dt;

    const g = level.goal;
    if (rectIntersect(p, g)) {
      showVictory();
      return;
    }

    state.cameraX += (p.x - canvas.width * 0.35 - state.cameraX) * 0.1;
    state.cameraX = Math.max(0, Math.min(state.cameraX, level.width - canvas.width));

    p.squash += (1 - p.squash) * 6 * dt;
    if (p.squash > 1.1) p.squash = 1.1;

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 400 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  function draw() {
    const p = state.player;
    const level = state.level;
    const now = performance.now() * 0.001;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#5c94fc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pan = state.mode === "title" ? Math.sin(state.titleTime * 0.3) * 80 : 0;
    drawHill(-100 + pan, canvas.height - 140, 300, 120, "#6fb1fc");
    drawHill(400 + pan * 0.7, canvas.height - 160, 350, 140, "#6fb1fc");
    drawHill(900 + pan * 0.5, canvas.height - 130, 280, 110, "#6fb1fc");

    drawCloud(100 + (now * 30 % 900), 100, 120, 50);
    drawCloud(400 + (now * 25 % 800), 160, 140, 60);
    drawCloud(700 + (now * 20 % 700), 80, 100, 40);

    if (level) {
      ctx.save();
      ctx.translate(-state.cameraX, 0);

      ctx.fillStyle = "#228b22";
      ctx.fillRect(0, canvas.height - 100, canvas.width, 100);

      for (let plat of level.platforms) {
        const px = plat.x - state.cameraX;
        if (px + plat.w < -50 || px > canvas.width + 50) continue;
        const bump = plat.bump || 0;
        if (plat.type === "ground") {
          ctx.fillStyle = "#8b4513";
          ctx.fillRect(plat.x, plat.y + bump, plat.w, plat.h);
          ctx.fillStyle = "#228b22";
          ctx.fillRect(plat.x, plat.y + bump, plat.w, 12);
          ctx.strokeStyle = "#5d2e1a";
          ctx.lineWidth = 2;
          ctx.strokeRect(plat.x, plat.y + bump, plat.w, plat.h);
        } else if (plat.type === "brick") {
          ctx.fillStyle = "#a0522d";
          ctx.fillRect(plat.x, plat.y + bump, plat.w, plat.h);
          ctx.strokeStyle = "#5d2e1a";
          ctx.lineWidth = 2;
          ctx.strokeRect(plat.x, plat.y + bump, plat.w, plat.h);
          ctx.strokeStyle = "#8b4513";
          ctx.lineWidth = 1;
          for (let i = 0; i < plat.w; i += 20) {
            ctx.beginPath();
            ctx.moveTo(plat.x + i, plat.y + bump);
            ctx.lineTo(plat.x + i, plat.y + bump + plat.h);
            ctx.stroke();
          }
        } else if (plat.type === "question") {
          drawQuestionBlock(plat.x, plat.y, plat.w, plat.h, plat.hit, bump);
        } else if (plat.type === "pipe") {
          drawPipe(plat.x, plat.y, plat.w, plat.h);
        }

        if (bump !== 0) {
          plat.bump += 400 * dt;
          if (plat.bump >= 0) plat.bump = 0;
        }
      }

      for (let c of level.coins) {
        if (c.collected) continue;
        drawCoin(c.x, c.y, now);
      }

      for (let e of level.enemies) {
        if (e.dead) continue;
        drawEnemy(e.x, e.y, e.w, e.h, e.dir);
      }

      const g = level.goal;
      ctx.fillStyle = "#8b4513";
      ctx.fillRect(g.x, g.y, 6, g.h);
      ctx.fillStyle = "#ff0000";
      ctx.fillRect(g.x + 6, g.y, 20, 10);
      ctx.fillStyle = "#ffd700";
      ctx.fillRect(g.x, g.y + g.h - 12, 32, 12);
      ctx.fillStyle = "#228b22";
      ctx.fillRect(g.x + 32, g.y + g.h - 60, 60, 60);
      ctx.fillStyle = "#ffd700";
      ctx.fillRect(g.x + 40, g.y + g.h - 70, 10, 10);
      ctx.fillRect(g.x + 70, g.y + g.h - 70, 10, 10);

      if (state.mode === "title") {
        const bob = Math.sin(now * 3) * 10;
        const tp = { x: 150, y: 480 + bob, w: 46, h: 46, squash: 1, facing: 1, invulnerable: 0, dead: false };
        ctx.imageSmoothingEnabled = true;
        drawPlayer(tp, now);
        ctx.imageSmoothingEnabled = false;
      } else if (!p.dead && (p.invulnerable <= 0 || Math.floor(Date.now() / 100) % 2 === 0)) {
        ctx.imageSmoothingEnabled = true;
        drawPlayer(p, now);
        ctx.imageSmoothingEnabled = false;
      }

      for (let pt of state.particles) {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillRect(pt.x, pt.y, 4, 4);
        ctx.globalAlpha = 1;
      }

      for (let ft of state.floatingTexts) {
        ctx.fillStyle = ft.color;
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.font = "bold 16px Rubik";
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.textAlign = "left";
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    } else if (state.mode === "title") {
      const bob = Math.sin(now * 3) * 10;
      const tp = { x: 150, y: 480 + bob, w: 46, h: 46, squash: 1, facing: 1, invulnerable: 0, dead: false };
      ctx.imageSmoothingEnabled = true;
      drawPlayer(tp, now);
      ctx.imageSmoothingEnabled = false;
    }
  }

  let dt = 0;
  function loop(now) {
    dt = Math.min((now - state.last) / 1000, 0.05);
    state.last = now;
    state.titleTime += dt;
    if (state.mode === "playing" && !state.player.dead) update();
    draw();
    requestAnimationFrame(loop);
  }

  loadLevel();
  document.getElementById("start-overlay").style.display = "flex";
  state.last = performance.now();
  requestAnimationFrame(loop);
});