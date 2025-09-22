const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 400;
canvas.height = 600;

// 玩家設定
let player = {
  x: canvas.width / 2 - 15,
  y: canvas.height - 60,
  width: 30,
  height: 40,
  speed: 220,
  normalSpeed: 220,
  color: "cyan",
  lives: 1,
  doubleShot: false,
  doubleTimer: 0,
  canShoot: true,
  shootCooldown: 0.15 // 子彈間隔秒數（越小越快）
};

let bullets = [];
let meteors = [];
let stars = [];
let bonuses = [];

let score = 0;
let highScore = 0;
let gameOver = false;
let gameStarted = false;
let keys = {};

let lastTime = 0;
let meteorTimer = 0;
let bonusTimer = 0;

// 控制鍵
document.addEventListener("keydown", e => {
  keys[e.key] = true;
  if (!gameStarted && e.code === "Space") startGame();
  if (gameOver && e.code === "Space") restartGame();
});
document.addEventListener("keyup", e => keys[e.key] = false);

// 遊戲主迴圈
function gameLoop(timestamp) {
  let deltaTime = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  if (gameStarted) update(deltaTime);
  draw();

  requestAnimationFrame(gameLoop);
}

// 更新遊戲狀態
function update(deltaTime) {
  if (gameOver) return;

  // 玩家移動
  if (keys["ArrowLeft"] && player.x > 0) player.x -= player.speed * deltaTime;
  if (keys["ArrowRight"] && player.x + player.width < canvas.width) player.x += player.speed * deltaTime;

  // 發射子彈（增加冷卻機制）
  player.shootCooldown -= deltaTime;
  if (keys[" "] && player.shootCooldown <= 0 && player.canShoot) {
    if (player.doubleShot) {
      bullets.push({ x: player.x + 5, y: player.y, width: 4, height: 10, speed: 400 });
      bullets.push({ x: player.x + player.width - 9, y: player.y, width: 4, height: 10, speed: 400 });
    } else {
      bullets.push({ x: player.x + player.width / 2 - 2, y: player.y, width: 4, height: 10, speed: 400 });
    }
    player.shootCooldown = 0.15; // 射擊間隔
  }

  // 更新子彈
  for (let b of bullets) b.y -= b.speed * deltaTime;
  bullets = bullets.filter(b => b.y > 0);

  // 生成隕石
  meteorTimer -= deltaTime;
  if (meteorTimer <= 0) {
    meteors.push({
      x: Math.random() * (canvas.width - 30),
      y: -30,
      size: 30,
      speed: 120 + Math.random() * (100 + score / 20)
    });
    meteorTimer = 0.8 - Math.min(score / 800, 0.6);
  }

  // 更新隕石
  for (let m of meteors) m.y += m.speed * deltaTime;

  // 子彈 vs 隕石（圓形判定）
  for (let b of bullets) {
    for (let m of meteors) {
      let dx = (b.x + b.width / 2) - m.x;
      let dy = (b.y + b.height / 2) - m.y;
      let distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < m.size / 2) {
        m.hit = true;
        b.remove = true;
        score += 5;
      }
    }
  }
  bullets = bullets.filter(b => !b.remove);
  meteors = meteors.filter(m => !m.hit && m.y < canvas.height);

  // 玩家 vs 隕石
  for (let m of meteors) {
    let dx = (player.x + player.width / 2) - m.x;
    let dy = (player.y + player.height / 2) - m.y;
    let distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < m.size / 2 + player.width / 2) {
      gameOver = true;
      if (score > highScore) highScore = score;
    }
  }

  // 生成 Buff / Debuff
  bonusTimer -= deltaTime;
  if (bonusTimer <= 0) {
    let types = ["heal", "double", "fast", "slow", "disable"];
    let type = types[Math.floor(Math.random() * types.length)];
    bonuses.push({
      x: Math.random() * (canvas.width - 15),
      y: -15,
      size: 15,
      speed: 100,
      type: type
    });
    bonusTimer = 8;
  }

  // 更新 Buff / Debuff
  for (let bonus of bonuses) bonus.y += bonus.speed * deltaTime;

  // 玩家撿到 Buff / Debuff
  for (let bonus of bonuses) {
    let dx = (player.x + player.width / 2) - bonus.x;
    let dy = (player.y + player.height / 2) - bonus.y;
    let distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < bonus.size / 2 + player.width / 2) {
      if (bonus.type === "heal") score += 10;
      if (bonus.type === "double") {
        player.doubleShot = true;
        player.doubleTimer = 15;
      }
      if (bonus.type === "fast") player.shootCooldown = 0.1;
      if (bonus.type === "slow") {
        player.speed = 100;
        setTimeout(() => player.speed = player.normalSpeed, 5000);
      }
      if (bonus.type === "disable") {
        player.canShoot = false;
        setTimeout(() => player.canShoot = true, 5000);
      }
      bonus.collect = true;
    }
  }
  bonuses = bonuses.filter(b => !b.collect && b.y < canvas.height);

  // Double Shot Timer
  if (player.doubleShot) {
    player.doubleTimer -= deltaTime;
    if (player.doubleTimer <= 0) player.doubleShot = false;
  }

  // 背景星星
  if (stars.length < 50) {
    stars.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, size: 2 });
  }
  for (let s of stars) {
    s.y += 20 * deltaTime;
    if (s.y > canvas.height) {
      s.y = 0;
      s.x = Math.random() * canvas.width;
    }
  }

  // 存活加分
  score += deltaTime;
}

// 繪製玩家
function drawPlayer() {
  ctx.fillStyle = "cyan";
  ctx.beginPath();
  ctx.moveTo(player.x + player.width / 2, player.y);
  ctx.lineTo(player.x, player.y + player.height);
  ctx.lineTo(player.x + player.width, player.y + player.height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "blue";
  ctx.fillRect(player.x - 8, player.y + player.height - 15, 8, 12);
  ctx.fillRect(player.x + player.width, player.y + player.height - 15, 8, 12);

  ctx.fillStyle = "red";
  ctx.fillRect(player.x + player.width / 2 - 3, player.y + player.height, 6, 10);
}

// 繪製畫面
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 星星
  ctx.fillStyle = "white";
  for (let s of stars) ctx.fillRect(s.x, s.y, s.size, s.size);

  if (!gameStarted) {
    ctx.fillStyle = "white";
    ctx.font = "14px 'Press Start 2P'";
    ctx.fillText("SPACE SURVIVOR", 60, 200);
    ctx.font = "10px 'Press Start 2P'";
    ctx.fillText("← → 移動  |  SPACE 射擊", 40, 250);
    ctx.fillText("Buff: 綠=+10分  金=雙發  藍=快射", 20, 300);
    ctx.fillText("Debuff: 紅=減速  紫=禁止射擊", 20, 330);
    ctx.fillText("按 SPACE 開始遊戲", 60, 400);
    return;
  }

  // 玩家
  drawPlayer();

  // 子彈
  ctx.fillStyle = "yellow";
  for (let b of bullets) ctx.fillRect(b.x, b.y, b.width, b.height);

  // 隕石
  ctx.fillStyle = "gray";
  for (let m of meteors) {
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Buff / Debuff
  for (let bonus of bonuses) {
    if (bonus.type === "heal") ctx.fillStyle = "lime";
    if (bonus.type === "double") ctx.fillStyle = "gold";
    if (bonus.type === "fast") ctx.fillStyle = "blue";
    if (bonus.type === "slow") ctx.fillStyle = "red";
    if (bonus.type === "disable") ctx.fillStyle = "purple";
    ctx.beginPath();
    ctx.arc(bonus.x, bonus.y, bonus.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 分數
  ctx.fillStyle = "white";
  ctx.font = "14px 'Press Start 2P'";
  ctx.fillText("Score: " + Math.floor(score), 10, 20);
  ctx.fillText("High: " + Math.floor(highScore), 10, 40);

  // Game Over
  if (gameOver) {
    ctx.fillStyle = "red";
    ctx.font = "24px 'Press Start 2P'";
    ctx.fillText("GAME OVER", 70, 280);
    ctx.font = "14px 'Press Start 2P'";
    ctx.fillText("Press SPACE to restart", 40, 320);
  }
}

// 開始遊戲
function startGame() {
  gameStarted = true;
  score = 0;
  player.lives = 1;
  meteors = [];
  bullets = [];
  bonuses = [];
  gameOver = false;
}

// 重新開始
function restartGame() {
  startGame();
}

// 啟動
requestAnimationFrame(gameLoop);
