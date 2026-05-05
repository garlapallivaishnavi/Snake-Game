const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const speedLabelEl = document.getElementById("speedLabel");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const restartButton = document.getElementById("restartButton");
const pauseButton = document.getElementById("pauseButton");
const difficultySelect = document.getElementById("difficulty");

const gridSize = 24;
const tileCount = canvas.width / gridSize;
const highScoreKey = "modernRetroSnakeHighScore";
const difficulties = {
  slow: { label: "Slow", interval: 150 },
  medium: { label: "Medium", interval: 115 },
  fast: { label: "Fast", interval: 85 }
};

let snake;
let food;
let direction;
let nextDirection;
let score;
let highScore;
let gameState;
let lastTick;
let tickInterval;
let audioContext;

function createInitialState() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 }
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  gameState = "ready";
  lastTick = 0;
  setDifficulty(difficultySelect.value);
  placeFood();
  updateHud();
  showOverlay("Snake", "Press any arrow key to start");
  pauseButton.textContent = "Pause";
  draw();
}

function setDifficulty(level) {
  const selected = difficulties[level] || difficulties.medium;
  tickInterval = selected.interval;
  speedLabelEl.textContent = selected.label;
}

function updateHud() {
  scoreEl.textContent = score;
  highScoreEl.textContent = highScore;
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function startGame() {
  if (gameState === "ready" || gameState === "paused") {
    gameState = "playing";
    lastTick = performance.now();
    hideOverlay();
    pauseButton.textContent = "Pause";
    requestAnimationFrame(gameLoop);
  }
}

function restartGame() {
  createInitialState();
}

function togglePause() {
  if (gameState === "playing") {
    gameState = "paused";
    pauseButton.textContent = "Resume";
    showOverlay("Paused", "Press P or Resume to continue");
    return;
  }

  if (gameState === "paused") {
    startGame();
  }
}

function gameLoop(timestamp) {
  if (gameState !== "playing") return;

  if (timestamp - lastTick >= tickInterval) {
    lastTick = timestamp;
    stepGame();
  }

  draw();
  requestAnimationFrame(gameLoop);
}

function stepGame() {
  direction = nextDirection;

  const head = snake[0];
  const newHead = {
    x: head.x + direction.x,
    y: head.y + direction.y
  };

  if (isWallCollision(newHead) || isSelfCollision(newHead)) {
    endGame();
    return;
  }

  snake.unshift(newHead);

  if (newHead.x === food.x && newHead.y === food.y) {
    score += 10;
    highScore = Math.max(highScore, score);
    localStorage.setItem(highScoreKey, highScore.toString());
    speedUp();
    placeFood();
    playTone(660, 0.055, "square", 0.045);
  } else {
    snake.pop();
  }

  updateHud();
}

function speedUp() {
  const minimumInterval = 48;
  const speedBoost = Math.floor(score / 50) * 5;
  const baseInterval = difficulties[difficultySelect.value].interval;
  tickInterval = Math.max(minimumInterval, baseInterval - speedBoost);
}

function isWallCollision(position) {
  return position.x < 0 || position.x >= tileCount || position.y < 0 || position.y >= tileCount;
}

function isSelfCollision(position) {
  return snake.some(segment => segment.x === position.x && segment.y === position.y);
}

function placeFood() {
  do {
    food = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount)
    };
  } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
}

function endGame() {
  gameState = "gameover";
  playTone(110, 0.2, "sawtooth", 0.06);
  showOverlay("Game Over", `Score: ${score} | Press Space to restart`);
}

function changeDirection(newDirection) {
  const reversing = newDirection.x + direction.x === 0 && newDirection.y + direction.y === 0;
  if (reversing) return;

  nextDirection = newDirection;
  startGame();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawFood();
  drawSnake();
}

function drawBackground() {
  ctx.fillStyle = "#07170d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(132, 255, 122, 0.07)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= tileCount; i += 1) {
    const position = i * gridSize;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const inset = index === 0 ? 3 : 4;
    const size = gridSize - inset * 2;
    const x = segment.x * gridSize + inset;
    const y = segment.y * gridSize + inset;

    ctx.fillStyle = index === 0 ? "#e2ffc6" : "#a7ff72";
    ctx.shadowColor = "rgba(167, 255, 114, 0.55)";
    ctx.shadowBlur = index === 0 ? 14 : 8;
    roundRect(x, y, size, size, 6);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
}

function drawFood() {
  const centerX = food.x * gridSize + gridSize / 2;
  const centerY = food.y * gridSize + gridSize / 2;

  ctx.fillStyle = "#ffef5a";
  ctx.shadowColor = "rgba(255, 239, 90, 0.85)";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(centerX, centerY, gridSize * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
}

function playTone(frequency, duration, waveType, volume) {
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = waveType;
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    // Audio is optional; gameplay should continue if a browser blocks it.
  }
}

document.addEventListener("keydown", event => {
  const directions = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 }
  };

  if (directions[event.key]) {
    event.preventDefault();
    changeDirection(directions[event.key]);
    return;
  }

  if (event.key.toLowerCase() === "p") {
    togglePause();
    return;
  }

  if (event.code === "Space" && gameState === "gameover") {
    restartGame();
    return;
  }

  if (gameState === "ready") {
    startGame();
  }
});

restartButton.addEventListener("click", restartGame);
pauseButton.addEventListener("click", togglePause);
difficultySelect.addEventListener("change", () => {
  setDifficulty(difficultySelect.value);
  speedUp();
});

highScore = Number(localStorage.getItem(highScoreKey)) || 0;
createInitialState();
