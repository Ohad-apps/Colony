const FALLBACK_DATA = {
  physics: { gravity: 1500, jumpForce: -620, moveSpeed: 260, friction: 0.85 },
  levels: [{
    id: 1,
    name: "עולם 1: מישורי הדשא",
    width: 3200,
    height: 600,
    platforms: [
      { x: 0, y: 540, w: 400, h: 60, type: "ground" },
      { x: 500, y: 540, w: 400, h: 60, type: "ground" },
      { x: 1000, y: 540, w: 400, h: 60, type: "ground" },
      { x: 1500, y: 540, w: 400, h: 60, type: "ground" },
      { x: 2000, y: 540, w: 400, h: 60, type: "ground" },
      { x: 2500, y: 540, w: 700, h: 60, type: "ground" },
      { x: 600, y: 420, w: 120, h: 40, type: "brick" },
      { x: 1200, y: 380, w: 120, h: 40, type: "brick" },
      { x: 1800, y: 340, w: 120, h: 40, type: "brick" },
      { x: 2400, y: 300, w: 120, h: 40, type: "brick" },
      { x: 800, y: 460, w: 40, h: 40, type: "question" },
      { x: 1400, y: 420, w: 40, h: 40, type: "question" },
      { x: 2200, y: 380, w: 40, h: 40, type: "question" }
    ],
    coins: [
      { x: 200, y: 500 },
      { x: 700, y: 380 },
      { x: 1300, y: 340 },
      { x: 1900, y: 300 },
      { x: 2600, y: 500 },
      { x: 3000, y: 380 }
    ],
    enemies: [
      { x: 700, y: 500, minX: 600, maxX: 900, speed: 80, w: 40, h: 40, dir: 1 },
      { x: 1500, y: 500, minX: 1400, maxX: 1800, speed: 100, w: 40, h: 40, dir: 1 },
      { x: 2300, y: 500, minX: 2100, maxX: 2600, speed: 90, w: 40, h: 40, dir: 1 }
    ],
    goal: { x: 3050, y: 420, w: 30, h: 120 }
  }]
};

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

const state = {
  screen: "start",
  score: 0,
  coins: 0,
  lives: 3,
  highScore: 0,
  level: null,
  physics: null,
  paused: false,
  player: {
    x: 100, y: 400, vx: 0, vy: 0,
    w: 40, h: 40,
    grounded: false,
    coyote: 0,
    facing: 1,
    invulnerable: 0,
    squash: 1,
    dead: false
  },
  cameraX: 0,
  input: { left: false, right: false, jump: false },
  images: { player: null },
  particles: [],
  last: 0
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
  const down = () => { setInput(key, true); };
  const up = () => { setInput(key, false); };
  btn.addEventListener("touchstart", e => { e.preventDefault(); down(); }, { passive: false });
  btn.addEventListener("touchend", e => { e.preventDefault(); up(); }, { passive: false });
  btn.addEventListener("mousedown", down);
  btn.addEventListener("mouseup", up);
  btn.addEventListener("mouseleave", up);
}
addBtn("btn-left", "left");
addBtn("btn-right", "right");
addBtn("btn-jump", "jump");

document.getElementById("btn-start").addEventListener("click", startGame);
document.getElementById("btn-restart").addEventListener("click", startGame);
document.getElementById("btn-pause").addEventListener("click", togglePause);
document.getElementById("btn-resume").addEventListener("click", togglePause);

function updateScreens() {
  ["screen-start", "screen-game", "screen-end"].forEach(id => {
    document.getElementById(id).style.display = id === state.screen ? "block" : "none";
  });
}

async function loadLevel() {
  try {
    const resp = await fetch("./data.json");
    const data = await resp.json();
    state.level = data.levels[0];
    state.physics = data.physics;
  } catch (e) {
    state.level = FALLBACK_DATA.levels[0];
    state.physics = FALLBACK_DATA.physics;
  }
}

function resetPlayer() {
  const p = state.player;
  p.x = 100; p.y = 400; p.vx = 0; p.vy = 0;
  p.lives = 3; p.score = 0; p.coins = 0;
  p.dead = false; p.invulnerable = 0; p.squash = 1;
  state.cameraX = 0;
}

function startGame() {
  loadLevel().then(() => {
    resetPlayer();
    state.screen = "game";
    state.paused = false;
    document.getElementById("pause-overlay").style.display = "none";
    updateScreens();
    document.getElementById("high-score-display").textContent = state.highScore;
    state.last = performance.now();
    requestAnimationFrame(loop);
  });
}

function togglePause() {
  if (state.screen !== "game") return;
  state.paused = !state.paused;
  document.getElementById("pause-overlay").style.display = state.paused ? "block" : "none";
}

function endGame(win) {
  state.screen = "end";
  updateScreens();
  document.getElementById("end-message").textContent = win ? "ניצחון!" : "נגמר המשחק";
  document.getElementById("final-score").textContent = `ניקוד סופי: ${state.score}`;
  if (state.score > state.highScore) state.highScore = state.score;
  document.getElementById("high-score-display").textContent = state.highScore;
}

function loseLife() {
  const p = state.player;
  if (p.invulnerable > 0) return;
  state.lives--;
  p.invulnerable = 1.5;
  p.vy = -400;
  p.vx = p.facing * -200;
  if (state.lives <= 0) {
    p.dead = true;
    endGame(false);
  }
}

function rectIntersect(r1, r2) {
  return r1.x < r2.x + r2.w && r1.x + r1.w > r2.x &&
         r1.y < r2.y + r2.h && r1.y + r1.h > r2.y;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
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

let dt = 0;
function update() {
  const ph = state.physics;
  const p = state.player;
  const level = state.level;
  if (!level || p.dead) return;

  if (state.input.left) { p.vx -= ph.moveSpeed * dt; p.facing = -1; }
  if (state.input.right) { p.vx += ph.moveSpeed * dt; p.facing = 1; }
  p.vx *= ph.friction;

  if (p.grounded) p.coyote = 0.1;
  else p.coyote = Math.max(0, p.coyote - dt);

  if (state.input.jump && (p.grounded || p.coyote > 0)) {
    p.vy = ph.jumpForce;
    p.grounded = false;
    p.coyote = 0;
    p.squash = 0.6;
  }
  if (!state.input.jump && p.vy < 0) p.vy *= 0.5;

  p.vy += ph.gravity * dt;
  if (p.vy > 1000) p.vy = 1000;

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
        p.y = plat.y + plat.h;
        p.vy = 0;
        if (plat.type === "question" && !plat.hit) {
          plat.hit = true;
          state.score += 50;
          spawnParticles(plat.x + 20, plat.y - 10, "#ffd700");
        }
      }
    }
  }

  if (p.x < 0) p.x = 0;
  if (p.x + p.w > level.width) p.x = level.width - p.w;
  if (p.y > level.height) loseLife();

  for (let c of level.coins) {
    if (!c.collected && rectIntersect(p, { x: c.x, y: c.y, w: 20, h: 20 })) {
      c.collected = true;
      state.coins++;
      state.score += 10;
      spawnParticles(c.x, c.y, "#ffd700");
    }
  }

  for (let e of level.enemies) {
    if (e.dead) continue;
    e.x += e.speed * dt * e.dir;
    if (e.x > e.maxX) { e.x = e.maxX; e.dir = -1; }
    if (e.x < e.minX) { e.x = e.minX; e.dir = 1; }

    if (rectIntersect(p, e)) {
      const footY = p.y + p.h - p.vy * dt;
      if (p.vy > 0 && footY <= e.y + 10) {
        e.dead = true;
        p.vy = ph.jumpForce * 0.6;
        state.score += 100;
        p.squash = 0.7;
        spawnParticles(e.x + 20, e.y + 20, "#ff0000");
      } else if (p.invulnerable <= 0) {
        loseLife();
      }
    }
  }

  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (rectIntersect(p, level.goal)) endGame(true);

  state.cameraX += (p.x - canvas.width / 3 - state.cameraX) * 0.1;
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
}

function draw() {
  const p = state.player;
  const level = state.level;
  if (!level) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#87CEEB";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#228B22";
  ctx.fillRect(0, canvas.height - 100, canvas.width, 100);

  ctx.save();
  ctx.translate(-state.cameraX, 0);

  for (let plat of level.platforms) {
    if (plat.type === "ground") {
      ctx.fillStyle = "#8B4513";
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = "#228B22";
      ctx.fillRect(plat.x, plat.y, plat.w, 10);
    } else if (plat.type === "brick") {
      ctx.fillStyle = "#a0522d";
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.strokeStyle = "#5d2e1a";
      ctx.lineWidth = 2;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    } else if (plat.type === "question") {
      ctx.fillStyle = plat.hit ? "#8B4513" : "#ffd700";
      roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 4);
      ctx.fill();
      if (!plat.hit) {
        ctx.fillStyle = "#000";
        ctx.font = "bold 20px Rubik";
        ctx.fillText("?", plat.x + plat.w / 2 - 6, plat.y + plat.h / 2 + 7);
      }
    }
  }

  for (let c of level.coins) {
    if (c.collected) continue;
    ctx.fillStyle = "#ffd700";
    ctx.beginPath();
    ctx.arc(c.x + 10, c.y + 10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b8860b";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  for (let e of level.enemies) {
    if (e.dead) continue;
    ctx.fillStyle = "#ff0000";
    ctx.beginPath();
    ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillRect(e.x + 8, e.y + 8, 7, 7);
    ctx.fillRect(e.x + e.w - 15, e.y + 8, 7, 7);
  }

  const g = level.goal;
  ctx.fillStyle = "#ff0000";
  ctx.fillRect(g.x, g.y, g.w, 10);
  ctx.fillRect(g.x + g.w / 2 - 2, g.y, 4, g.h);
  ctx.fillStyle = "#ffd700";
  ctx.fillRect(g.x, g.y + g.h - 10, g.w, 10);

  if (!p.dead && (p.invulnerable <= 0 || Math.floor(Date.now() / 100) % 2 === 0)) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const sy = p.squash;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, sy);
    ctx.translate(-cx, -cy);

    ctx.fillStyle = "#fff";
    roundRect(ctx, p.x, p.y, p.w, p.h, 8);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    roundRect(ctx, p.x + 4, p.y + 4, p.w - 8, p.h - 8, 6);
    ctx.clip();
    if (state.images.player && state.images.player.complete) {
      ctx.drawImage(state.images.player, p.x + 4, p.y + 4, p.w - 8, p.h - 8);
    } else {
      ctx.fillStyle = "#ff6b6b";
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4ecdc4";
      ctx.fillRect(p.x + 8, p.y + 14, p.w - 16, p.h - 14);
    }
    ctx.restore();

    ctx.restore();

    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffd700";
    roundRect(ctx, p.x, p.y, p.w, p.h, 8);
    ctx.stroke();
  }

  for (let pt of state.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillRect(pt.x, pt.y, 4, 4);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function loop(now) {
  dt = Math.min((now - state.last) / 1000, 0.05);
  state.last = now;
  if (state.screen === "game" && !state.paused) update();
  if (state.screen === "game") draw();
  requestAnimationFrame(loop);
}