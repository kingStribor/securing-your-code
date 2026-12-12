const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

const COLS = 10;
const ROWS = 20;
const SIZE = 30;
const EMPTY = null;

const PIECES = [
  { name: "I", color: "#43d9f5", matrix: [[1,1,1,1]] },
  { name: "J", color: "#4e78ff", matrix: [[1,0,0],[1,1,1]] },
  { name: "L", color: "#ff9b45", matrix: [[0,0,1],[1,1,1]] },
  { name: "O", color: "#ffe45e", matrix: [[1,1],[1,1]] },
  { name: "S", color: "#64dd73", matrix: [[0,1,1],[1,1,0]] },
  { name: "T", color: "#b66cff", matrix: [[0,1,0],[1,1,1]] },
  { name: "Z", color: "#ff5577", matrix: [[1,1,0],[0,1,1]] }
];

let board;
let piece;
let nextPiece;
let score;
let lines;
let level;
let dropCounter;
let lastTime;
let running;
let bag = [];

const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayCopy = document.getElementById("overlay-copy");
const startButton = document.getElementById("start-button");

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
}

function shuffleBag() {
  bag = [...PIECES].sort(() => Math.random() - 0.5);
}

function randomPiece() {
  if (!bag.length) shuffleBag();
  const template = bag.pop();
  return {
    name: template.name,
    color: template.color,
    matrix: template.matrix.map(row => [...row]),
    x: 0,
    y: 0
  };
}

function resetGame() {
  board = createBoard();
  bag = [];
  score = 0;
  lines = 0;
  level = 1;
  dropCounter = 0;
  lastTime = 0;
  nextPiece = randomPiece();
  spawnPiece();
  updateStats();
  running = true;
  overlay.classList.add("hidden");
  requestAnimationFrame(update);
}

function spawnPiece() {
  piece = nextPiece;
  nextPiece = randomPiece();
  piece.x = Math.floor((COLS - piece.matrix[0].length) / 2);
  piece.y = 0;
  drawNext();
  if (collides(piece, 0, 0)) endGame();
}

function collides(testPiece, offsetX = 0, offsetY = 0) {
  for (let y = 0; y < testPiece.matrix.length; y++) {
    for (let x = 0; x < testPiece.matrix[y].length; x++) {
      if (!testPiece.matrix[y][x]) continue;
      const boardX = testPiece.x + x + offsetX;
      const boardY = testPiece.y + y + offsetY;
      if (boardX < 0 || boardX >= COLS || boardY >= ROWS) return true;
      if (boardY >= 0 && board[boardY][boardX]) return true;
    }
  }
  return false;
}

function merge() {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) board[piece.y + y][piece.x + x] = piece.color;
    });
  });
}

function clearLines() {
  let cleared = 0;
  outer: for (let y = ROWS - 1; y >= 0; y--) {
    for (let x = 0; x < COLS; x++) {
      if (!board[y][x]) continue outer;
    }
    board.splice(y, 1);
    board.unshift(Array(COLS).fill(EMPTY));
    cleared++;
    y++;
  }
  if (cleared) {
    const points = [0, 100, 300, 500, 800];
    score += points[cleared] * level;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    updateStats();
  }
}

function move(direction) {
  if (!running || collides(piece, direction, 0)) return;
  piece.x += direction;
}

function softDrop() {
  if (!running) return;
  if (!collides(piece, 0, 1)) {
    piece.y++;
    score += 1;
    updateStats();
  } else {
    lockPiece();
  }
  dropCounter = 0;
}

function hardDrop() {
  if (!running) return;
  let distance = 0;
  while (!collides(piece, 0, 1)) {
    piece.y++;
    distance++;
  }
  score += distance * 2;
  lockPiece();
  updateStats();
  dropCounter = 0;
}

function lockPiece() {
  merge();
  clearLines();
  spawnPiece();
}

function rotate() {
  if (!running) return;
  const original = piece.matrix;
  piece.matrix = original[0].map((_, index) => original.map(row => row[index]).reverse());
  let kick = 0;
  while (collides(piece) && kick < 3) {
    kick++;
    piece.x -= kick;
  }
  if (collides(piece)) piece.matrix = original;
  else if (kick) piece.x += 0;
}

function endGame() {
  running = false;
  overlayTitle.textContent = "GAME OVER";
  overlayCopy.textContent = `Final score: ${String(score).padStart(6, "0")}`;
  startButton.textContent = "PLAY AGAIN";
  overlay.classList.remove("hidden");
}

function updateStats() {
  scoreEl.textContent = String(score).padStart(6, "0");
  linesEl.textContent = String(lines);
  levelEl.textContent = String(level);
}

function drawBlock(context, x, y, color, size = SIZE) {
  context.fillStyle = color;
  context.fillRect(x + 1, y + 1, size - 2, size - 2);
  context.fillStyle = "rgba(255,255,255,.28)";
  context.fillRect(x + 3, y + 3, size - 6, 3);
  context.fillRect(x + 3, y + 3, 3, size - 6);
  context.fillStyle = "rgba(0,0,0,.18)";
  context.fillRect(x + 3, y + size - 5, size - 6, 3);
  context.fillRect(x + size - 5, y + 3, 3, size - 6);
}

function drawBoard() {
  ctx.fillStyle = "#090b20";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(133,151,211,.09)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * SIZE, 0);
    ctx.lineTo(x * SIZE, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * SIZE);
    ctx.lineTo(canvas.width, y * SIZE);
    ctx.stroke();
  }

  board.forEach((row, y) => {
    row.forEach((color, x) => {
      if (color) drawBlock(ctx, x * SIZE, y * SIZE, color);
    });
  });

  if (piece) {
    let ghostY = piece.y;
    while (!collides({ ...piece, y: ghostY }, 0, 1)) ghostY++;
    piece.matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          ctx.globalAlpha = 0.18;
          drawBlock(ctx, (piece.x + x) * SIZE, (ghostY + y) * SIZE, piece.color);
          ctx.globalAlpha = 1;
          drawBlock(ctx, (piece.x + x) * SIZE, (piece.y + y) * SIZE, piece.color);
        }
      });
    });
  }
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const size = 24;
  const width = nextPiece.matrix[0].length * size;
  const height = nextPiece.matrix.length * size;
  const offsetX = (nextCanvas.width - width) / 2;
  const offsetY = (nextCanvas.height - height) / 2;
  nextPiece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) drawBlock(nextCtx, offsetX + x * size, offsetY + y * size, nextPiece.color, size);
    });
  });
}

function update(time = 0) {
  if (!running) {
    drawBoard();
    return;
  }
  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;
  const interval = Math.max(100, 900 - (level - 1) * 70);
  if (dropCounter > interval) {
    if (!collides(piece, 0, 1)) piece.y++;
    else lockPiece();
    dropCounter = 0;
  }
  drawBoard();
  requestAnimationFrame(update);
}

document.addEventListener("keydown", event => {
  if (["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"," ","Enter"].includes(event.key)) event.preventDefault();
  if (event.key === "Enter" && !running) resetGame();
  if (!running) return;
  if (event.key === "ArrowLeft") move(-1);
  else if (event.key === "ArrowRight") move(1);
  else if (event.key === "ArrowDown") hardDrop();
  else if (event.key === "ArrowUp") softDrop();
  else if (event.key === " ") rotate();
});

document.querySelectorAll(".mobile-controls button").forEach(button => {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    const action = button.dataset.action;
    if (action === "left") move(-1);
    if (action === "right") move(1);
    if (action === "down") hardDrop();
    if (action === "soft") softDrop();
    if (action === "rotate") rotate();
    if (action === "drop") hardDrop();
  });
});

startButton.addEventListener("click", resetGame);

board = createBoard();
piece = null;
nextPiece = randomPiece();
score = 0;
lines = 0;
level = 1;
running = false;
updateStats();
drawNext();
drawBoard();
