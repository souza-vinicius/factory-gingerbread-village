const ROUND_LENGTH_MS = 30_000;
const ROUND_LENGTH_SECONDS = ROUND_LENGTH_MS / 1_000;

let nextGameId = 0;

function createElement(document, tagName, className, text) {
  const element = document.createElement(tagName);

  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function directionForKey(event) {
  const key = typeof event.key === "string" ? event.key.toLowerCase() : "";

  if (event.code === "ArrowLeft" || key === "arrowleft" || key === "a" || event.code === "KeyA") {
    return "left";
  }
  if (event.code === "ArrowRight" || key === "arrowright" || key === "d" || event.code === "KeyD") {
    return "right";
  }

  return null;
}

function roundedRectangle(context, x, y, width, height, radius) {
  const corner = Math.min(radius, width / 2, height / 2);

  context.beginPath();
  context.moveTo(x + corner, y);
  context.lineTo(x + width - corner, y);
  context.quadraticCurveTo(x + width, y, x + width, y + corner);
  context.lineTo(x + width, y + height - corner);
  context.quadraticCurveTo(x + width, y + height, x + width - corner, y + height);
  context.lineTo(x + corner, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - corner);
  context.lineTo(x, y + corner);
  context.quadraticCurveTo(x, y, x + corner, y);
  context.closePath();
}

function drawPeppermint(context, candy) {
  context.save();
  context.translate(candy.x, candy.y);
  context.rotate(candy.rotation);
  context.beginPath();
  context.arc(0, 0, candy.radius, 0, Math.PI * 2);
  context.fillStyle = "#fffdf5";
  context.fill();

  context.save();
  context.beginPath();
  context.arc(0, 0, candy.radius - 0.5, 0, Math.PI * 2);
  context.clip();
  context.strokeStyle = candy.color;
  context.lineWidth = 4;

  for (let stripe = -candy.radius * 2; stripe <= candy.radius * 2; stripe += 7) {
    context.beginPath();
    context.moveTo(stripe, -candy.radius * 2);
    context.lineTo(stripe + candy.radius * 2, candy.radius * 2);
    context.stroke();
  }

  context.restore();
  context.beginPath();
  context.arc(0, 0, candy.radius, 0, Math.PI * 2);
  context.lineWidth = 1.5;
  context.strokeStyle = "#fffdf5";
  context.stroke();
  context.restore();
}

function drawTree(context, x, base, width, height, color) {
  context.fillStyle = color;

  for (let tier = 0; tier < 3; tier += 1) {
    const top = base - height + tier * height * 0.24;
    const halfWidth = width * (0.22 + tier * 0.13);

    context.beginPath();
    context.moveTo(x, top);
    context.lineTo(x - halfWidth, top + height * 0.42);
    context.lineTo(x + halfWidth, top + height * 0.42);
    context.closePath();
    context.fill();
  }

  context.fillStyle = "#815039";
  context.fillRect(x - 2, base - height * 0.1, 4, height * 0.1);
}

export function mountGingerbreadGame(container) {
  if (!container || typeof container.replaceChildren !== "function") {
    throw new TypeError("mountGingerbreadGame(container) needs a DOM element.");
  }

  const document = container.ownerDocument;
  const view = document?.defaultView;

  if (!document || !view) {
    throw new TypeError("The game container must belong to a browser document.");
  }

  const root = createElement(document, "div", "gingerbread-game");
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", "Catch the falling candy game");
  root.dataset.state = "ready";

  const stats = createElement(document, "dl", "gingerbread-game__stats");
  const scoreStat = createElement(document, "div", "gingerbread-game__stat");
  const scoreLabel = createElement(document, "dt", "gingerbread-game__label", "Score");
  const scoreValue = createElement(document, "dd", "gingerbread-game__value", "0");
  const timeStat = createElement(document, "div", "gingerbread-game__stat");
  const timeLabel = createElement(document, "dt", "gingerbread-game__label", "Time left");
  const timeValue = createElement(document, "dd", "gingerbread-game__value");
  const timeNumber = createElement(document, "span", "gingerbread-game__time-value", String(ROUND_LENGTH_SECONDS));
  const timeUnit = createElement(document, "span", "gingerbread-game__time-unit", "s");
  timeStat.append(timeLabel, timeValue);
  timeValue.append(timeNumber, timeUnit);
  scoreStat.append(scoreLabel, scoreValue);
  stats.append(scoreStat, timeStat);

  const canvas = createElement(document, "canvas", "gingerbread-game__canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    "Gingerbread catcher game board. Use the left and right arrow keys or A and D to move.",
  );
  canvas.tabIndex = 0;
  canvas.textContent = "Catch falling candy with the gingerbread character.";

  const instructionsId = `gingerbread-game-instructions-${++nextGameId}`;
  const instructions = createElement(
    document,
    "p",
    "gingerbread-game__instructions",
    "Use the left and right arrow keys or A and D to move. On a touch screen, press and hold the arrow buttons. Catch as many candies as you can in 30 seconds.",
  );
  instructions.id = instructionsId;
  canvas.setAttribute("aria-describedby", instructionsId);

  const controls = createElement(document, "div", "gingerbread-game__controls");
  const leftButton = createElement(document, "button", "gingerbread-game__button gingerbread-game__direction", "←");
  leftButton.type = "button";
  leftButton.setAttribute("aria-label", "Hold to move left");
  const startButton = createElement(document, "button", "gingerbread-game__button gingerbread-game__start", "Start game");
  startButton.type = "button";
  const rightButton = createElement(document, "button", "gingerbread-game__button gingerbread-game__direction", "→");
  rightButton.type = "button";
  rightButton.setAttribute("aria-label", "Hold to move right");
  controls.append(leftButton, startButton, rightButton);

  const status = createElement(
    document,
    "p",
    "gingerbread-game__status",
    "Press Start game to begin. Catch as many candies as you can.",
  );
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");

  root.append(stats, canvas, instructions, controls, status);

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("This browser could not create a canvas for the game.");
  }

  container.replaceChildren(root);

  const reducedMotion = Boolean(view.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const movementSpeed = reducedMotion ? 220 : 310;
  const candySpawnInterval = reducedMotion ? 920 : 760;
  const candySpeedMin = reducedMotion ? 74 : 112;
  const candySpeedRange = reducedMotion ? 32 : 64;
  const candySpinSpeed = reducedMotion ? 0 : 0.9;

  let state = "ready";
  let disposed = false;
  let boardWidth = 0;
  let boardHeight = 0;
  let pixelRatio = 1;
  let playerX = 0;
  let score = 0;
  let shownSeconds = ROUND_LENGTH_SECONDS;
  let roundEndsAt = 0;
  let previousFrameAt = 0;
  let spawnElapsed = 0;
  let frameId = null;
  let resizeObserver = null;
  const candies = [];
  const heldKeys = new Set();
  const activePointers = new Map();
  const listeners = [];

  function listen(target, type, callback, options) {
    target.addEventListener(type, callback, options);
    listeners.push([target, type, callback, options]);
  }

  function basketWidth() {
    return Math.min(88, Math.max(52, boardWidth * 0.18));
  }

  function playerLimits() {
    const inset = Math.min(basketWidth() / 2 + 4, boardWidth / 2);
    return { min: inset, max: boardWidth - inset };
  }

  function basketTop() {
    return boardHeight - 25;
  }

  function setTime(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1_000));
    if (seconds === shownSeconds) {
      return;
    }

    shownSeconds = seconds;
    timeNumber.textContent = String(seconds);
  }

  function drawBackground() {
    const sky = context.createLinearGradient(0, 0, 0, boardHeight);
    sky.addColorStop(0, "#f8f5eb");
    sky.addColorStop(0.66, "#edf1e8");
    sky.addColorStop(1, "#e3eadf");
    context.fillStyle = sky;
    context.fillRect(0, 0, boardWidth, boardHeight);

    for (let fleck = 0; fleck < 22; fleck += 1) {
      const x = (fleck * 73 + 19) % boardWidth;
      const y = (fleck * 37 + 13) % Math.max(1, boardHeight * 0.68);
      context.beginPath();
      context.arc(x, y, fleck % 3 === 0 ? 1.7 : 1.1, 0, Math.PI * 2);
      context.fillStyle = "#fffdf5";
      context.fill();
    }

    const horizon = boardHeight * 0.77;
    context.beginPath();
    context.moveTo(0, horizon);
    context.quadraticCurveTo(boardWidth * 0.18, boardHeight * 0.63, boardWidth * 0.38, horizon);
    context.quadraticCurveTo(boardWidth * 0.65, boardHeight * 0.85, boardWidth, boardHeight * 0.68);
    context.lineTo(boardWidth, boardHeight);
    context.lineTo(0, boardHeight);
    context.closePath();
    context.fillStyle = "#e9eee5";
    context.fill();

    context.beginPath();
    context.moveTo(0, boardHeight * 0.88);
    context.quadraticCurveTo(boardWidth * 0.2, boardHeight * 0.8, boardWidth * 0.42, boardHeight * 0.89);
    context.quadraticCurveTo(boardWidth * 0.72, boardHeight * 0.98, boardWidth, boardHeight * 0.84);
    context.lineTo(boardWidth, boardHeight);
    context.lineTo(0, boardHeight);
    context.closePath();
    context.fillStyle = "#fffdf7";
    context.fill();

    drawTree(context, 28, boardHeight * 0.83, 30, 54, "#8fa78e");
    drawTree(context, boardWidth - 28, boardHeight * 0.83, 30, 54, "#9caf98");
  }

  function drawCatcher() {
    const top = basketTop();
    const width = basketWidth();

    context.fillStyle = "#963f50";
    roundedRectangle(context, playerX - width / 2, top, width, 15, 5);
    context.fill();
    context.strokeStyle = "#743141";
    context.lineWidth = 1.5;
    context.stroke();

    context.save();
    roundedRectangle(context, playerX - width / 2 + 2, top + 2, width - 4, 11, 4);
    context.clip();
    context.strokeStyle = "#f4d9c6";
    context.lineWidth = 2;
    for (let stripeX = playerX - width / 2 + 8; stripeX < playerX + width / 2; stripeX += 13) {
      context.beginPath();
      context.moveTo(stripeX, top + 2);
      context.lineTo(stripeX - 5, top + 14);
      context.stroke();
    }
    context.restore();

    const headY = top - 51;
    const bodyTop = top - 43;
    const bodyBottom = top - 12;
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#a65d3a";
    context.lineWidth = 10;

    context.beginPath();
    context.moveTo(playerX - 8, bodyTop + 8);
    context.lineTo(playerX - 23, top - 20);
    context.moveTo(playerX + 8, bodyTop + 8);
    context.lineTo(playerX + 23, top - 20);
    context.stroke();

    context.beginPath();
    context.arc(playerX - 23, top - 20, 5, 0, Math.PI * 2);
    context.arc(playerX + 23, top - 20, 5, 0, Math.PI * 2);
    context.fillStyle = "#a65d3a";
    context.fill();

    roundedRectangle(context, playerX - 11, bodyTop, 22, 31, 8);
    context.fillStyle = "#a65d3a";
    context.fill();
    context.strokeStyle = "#815039";
    context.lineWidth = 1.5;
    context.stroke();

    context.beginPath();
    context.moveTo(playerX - 5, bodyBottom);
    context.lineTo(playerX - 9, top - 2);
    context.moveTo(playerX + 5, bodyBottom);
    context.lineTo(playerX + 9, top - 2);
    context.strokeStyle = "#a65d3a";
    context.lineWidth = 8;
    context.stroke();

    context.beginPath();
    context.arc(playerX, headY, 11, 0, Math.PI * 2);
    context.fillStyle = "#b96e45";
    context.fill();
    context.strokeStyle = "#815039";
    context.lineWidth = 1.5;
    context.stroke();

    context.fillStyle = "#fff3d4";
    context.beginPath();
    context.arc(playerX - 4, headY - 1, 1.5, 0, Math.PI * 2);
    context.arc(playerX + 4, headY - 1, 1.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(playerX, headY + 3, 3.5, 0.15, Math.PI - 0.15);
    context.strokeStyle = "#815039";
    context.lineWidth = 1.3;
    context.stroke();

    context.fillStyle = "#f4d9a0";
    for (let button = 0; button < 2; button += 1) {
      context.beginPath();
      context.arc(playerX, bodyTop + 10 + button * 10, 2, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawOverlay() {
    if (state === "playing") {
      return;
    }

    const isReady = state === "ready";
    const label = isReady ? "READY TO CATCH" : "TIME'S UP";
    const pillWidth = Math.min(boardWidth - 28, isReady ? 142 : 122);
    const pillHeight = 29;
    const pillX = (boardWidth - pillWidth) / 2;
    const pillY = boardHeight * 0.12;

    context.fillStyle = "rgba(255, 253, 245, 0.9)";
    roundedRectangle(context, pillX, pillY, pillWidth, pillHeight, 15);
    context.fill();
    context.strokeStyle = "rgba(129, 80, 57, 0.18)";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "#743141";
    context.font = "700 10px 'Avenir Next', 'Gill Sans', sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, boardWidth / 2, pillY + pillHeight / 2 + 0.5);
  }

  function render() {
    if (disposed || boardWidth <= 0 || boardHeight <= 0) {
      return;
    }

    context.clearRect(0, 0, boardWidth, boardHeight);
    drawBackground();
    for (const candy of candies) {
      drawPeppermint(context, candy);
    }
    drawCatcher();
    drawOverlay();
  }

  function resizeCanvas() {
    if (disposed) {
      return;
    }

    const bounds = canvas.getBoundingClientRect();
    const nextWidth = bounds.width;
    const nextHeight = bounds.height;

    if (nextWidth <= 0 || nextHeight <= 0) {
      return;
    }

    const nextPixelRatio = Math.min(2, Math.max(1, view.devicePixelRatio || 1));
    if (
      Math.abs(nextWidth - boardWidth) < 0.5
      && Math.abs(nextHeight - boardHeight) < 0.5
      && nextPixelRatio === pixelRatio
    ) {
      return;
    }

    const oldWidth = boardWidth;
    const oldHeight = boardHeight;
    boardWidth = nextWidth;
    boardHeight = nextHeight;
    pixelRatio = nextPixelRatio;

    if (oldWidth > 0 && oldHeight > 0) {
      const scaleX = boardWidth / oldWidth;
      const scaleY = boardHeight / oldHeight;
      playerX *= scaleX;
      for (const candy of candies) {
        candy.x *= scaleX;
        candy.y *= scaleY;
      }
    } else {
      playerX = boardWidth / 2;
    }

    const limits = playerLimits();
    playerX = clamp(playerX, limits.min, limits.max);

    canvas.width = Math.max(1, Math.round(boardWidth * pixelRatio));
    canvas.height = Math.max(1, Math.round(boardHeight * pixelRatio));
    context.setTransform(
      canvas.width / boardWidth,
      0,
      0,
      canvas.height / boardHeight,
      0,
      0,
    );
    render();
  }

  function directionIsHeld(direction) {
    if (heldKeys.has(direction)) {
      return true;
    }

    for (const heldDirection of activePointers.values()) {
      if (heldDirection === direction) {
        return true;
      }
    }

    return false;
  }

  function clearInput() {
    heldKeys.clear();
    activePointers.clear();
  }

  function spawnCandy() {
    const radius = 9 + Math.random() * 3;
    const availableWidth = Math.max(0, boardWidth - radius * 2);
    candies.push({
      x: radius + Math.random() * availableWidth,
      y: -radius,
      radius,
      speed: candySpeedMin + Math.random() * candySpeedRange,
      rotation: 0,
      color: Math.random() < 0.5 ? "#963f50" : "#2f6852",
    });
  }

  function updateGame(deltaMilliseconds) {
    const boundedDelta = Math.min(deltaMilliseconds, 50);
    const deltaSeconds = boundedDelta / 1_000;
    const moveDirection = Number(directionIsHeld("right")) - Number(directionIsHeld("left"));
    const limits = playerLimits();
    playerX = clamp(playerX + moveDirection * movementSpeed * deltaSeconds, limits.min, limits.max);

    spawnElapsed += boundedDelta;
    if (spawnElapsed >= candySpawnInterval) {
      spawnElapsed -= candySpawnInterval;
      spawnCandy();
    }

    const catcherTop = basketTop();
    const catcherWidth = basketWidth();
    for (let index = candies.length - 1; index >= 0; index -= 1) {
      const candy = candies[index];
      candy.y += candy.speed * deltaSeconds;
      candy.rotation += candySpinSpeed * deltaSeconds;

      const crossesBasket = candy.y + candy.radius >= catcherTop
        && candy.y - candy.radius <= catcherTop + 15;
      const overlapsBasket = Math.abs(candy.x - playerX) <= catcherWidth / 2 + candy.radius * 0.65;

      if (crossesBasket && overlapsBasket) {
        candies.splice(index, 1);
        score += 1;
        scoreValue.textContent = String(score);
        status.textContent = score === 1
          ? "You caught your first candy! Score: 1."
          : `Candy caught! Score: ${score}.`;
      } else if (candy.y - candy.radius > boardHeight) {
        candies.splice(index, 1);
      }
    }
  }

  function finishRound() {
    if (state !== "playing") {
      return;
    }

    state = "ended";
    root.dataset.state = state;
    startButton.textContent = "Play again";
    clearInput();
    status.textContent = `Time is up! You caught ${score} ${score === 1 ? "candy" : "candies"}. Press Play again for another round.`;
    render();
  }

  function runFrame(timestamp) {
    frameId = null;
    if (disposed || state !== "playing") {
      return;
    }

    const remaining = Math.max(0, roundEndsAt - timestamp);
    setTime(remaining);
    if (remaining === 0) {
      finishRound();
      return;
    }

    const delta = Math.max(0, timestamp - previousFrameAt);
    previousFrameAt = timestamp;
    updateGame(delta);
    render();
    frameId = view.requestAnimationFrame(runFrame);
  }

  function startRound() {
    if (disposed) {
      return;
    }
    if (frameId !== null) {
      view.cancelAnimationFrame(frameId);
      frameId = null;
    }

    state = "playing";
    root.dataset.state = state;
    startButton.textContent = "Restart game";
    score = 0;
    scoreValue.textContent = "0";
    shownSeconds = ROUND_LENGTH_SECONDS;
    timeNumber.textContent = String(ROUND_LENGTH_SECONDS);
    candies.length = 0;
    spawnElapsed = 0;
    clearInput();

    const now = view.performance.now();
    roundEndsAt = now + ROUND_LENGTH_MS;
    previousFrameAt = now;
    status.textContent = "Round started. Move the catcher and collect the falling candy!";
    render();

    try {
      canvas.focus({ preventScroll: true });
    } catch {
      canvas.focus();
    }

    frameId = view.requestAnimationFrame(runFrame);
  }

  function handleKeyDown(event) {
    const direction = directionForKey(event);
    if (!direction || state !== "playing") {
      return;
    }

    event.preventDefault();
    heldKeys.add(direction);
  }

  function handleKeyUp(event) {
    const direction = directionForKey(event);
    if (direction) {
      heldKeys.delete(direction);
    }
  }

  function handlePointerDown(event, direction) {
    if (state !== "playing" || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }

    activePointers.set(event.pointerId, direction);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // The pointer may have ended before capture was available.
    }
  }

  function handlePointerUp(event) {
    activePointers.delete(event.pointerId);
  }

  function handleArrowClick(event, direction) {
    if (event.detail !== 0 || state !== "playing") {
      return;
    }

    const limits = playerLimits();
    playerX = clamp(
      playerX + (direction === "left" ? -1 : 1) * Math.max(32, boardWidth * 0.12),
      limits.min,
      limits.max,
    );
    render();
  }

  function handleWindowBlur() {
    clearInput();
  }

  listen(root, "keydown", handleKeyDown);
  listen(view, "keyup", handleKeyUp);
  listen(view, "blur", handleWindowBlur);
  listen(startButton, "click", startRound);
  listen(leftButton, "pointerdown", (event) => handlePointerDown(event, "left"));
  listen(rightButton, "pointerdown", (event) => handlePointerDown(event, "right"));
  listen(leftButton, "click", (event) => handleArrowClick(event, "left"));
  listen(rightButton, "click", (event) => handleArrowClick(event, "right"));
  listen(view, "pointerup", handlePointerUp);
  listen(view, "pointercancel", handlePointerUp);
  listen(leftButton, "lostpointercapture", handlePointerUp);
  listen(rightButton, "lostpointercapture", handlePointerUp);

  const onResize = () => resizeCanvas();
  if (typeof view.ResizeObserver === "function") {
    resizeObserver = new view.ResizeObserver(onResize);
    resizeObserver.observe(canvas);
  } else {
    listen(view, "resize", onResize);
  }
  resizeCanvas();

  return function cleanupGingerbreadGame() {
    if (disposed) {
      return;
    }

    disposed = true;
    if (frameId !== null) {
      view.cancelAnimationFrame(frameId);
      frameId = null;
    }
    clearInput();
    resizeObserver?.disconnect();

    for (const [target, type, callback, options] of listeners) {
      target.removeEventListener(type, callback, options);
    }
    listeners.length = 0;

    if (root.parentNode === container) {
      root.remove();
    }
  };
}
