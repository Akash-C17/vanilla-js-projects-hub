"use strict";

/* =====================================================================
   Memory Match Card Game — pure vanilla JS
   One state object drives the board; timer and DOM updates stay separate.
===================================================================== */

// ── Constants ──────────────────────────────────────────────────────────

const SYMBOLS = [
  { id: "apple", symbol: "🍎", name: "Apple" },
  { id: "banana", symbol: "🍌", name: "Banana" },
  { id: "grapes", symbol: "🍇", name: "Grapes" },
  { id: "strawberry", symbol: "🍓", name: "Strawberry" },
  { id: "kiwi", symbol: "🥝", name: "Kiwi" },
  { id: "cherries", symbol: "🍒", name: "Cherries" },
  { id: "peach", symbol: "🍑", name: "Peach" },
  { id: "pineapple", symbol: "🍍", name: "Pineapple" },
];

const TOTAL_PAIRS = SYMBOLS.length;
const MISMATCH_DELAY_MS = 900;
const TIMER_INTERVAL_MS = 250;

// ── DOM references ─────────────────────────────────────────────────────

const cardGrid = document.getElementById("cardGrid");
const restartButton = document.getElementById("restartButton");
const playAgainButton = document.getElementById("playAgainButton");
const movesCount = document.getElementById("movesCount");
const matchedCount = document.getElementById("matchedCount");
const pairTotal = document.getElementById("pairTotal");
const timerDisplay = document.getElementById("timer");
const liveRegion = document.getElementById("liveRegion");
const resultPanel = document.getElementById("resultPanel");
const resultMessage = document.getElementById("resultMessage");
const finalTime = document.getElementById("finalTime");
const finalMoves = document.getElementById("finalMoves");
const finalPairs = document.getElementById("finalPairs");

// ── State ──────────────────────────────────────────────────────────────

const state = {
  cards: [],
  selectedIndices: [],
  matchedPairs: 0,
  moves: 0,
  elapsedSeconds: 0,
  isLocked: false,
  isComplete: false,
  gameVersion: 0,
};

let cardElements = [];
let comparisonTimeoutId = null;
let timerIntervalId = null;
let timerStartedAt = null;

// ── Helpers ────────────────────────────────────────────────────────────

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function announce(message) {
  liveRegion.textContent = "";
  window.requestAnimationFrame(() => {
    liveRegion.textContent = message;
  });
}

// ── Timer management ───────────────────────────────────────────────────

function updateTimerDisplay() {
  timerDisplay.textContent = formatTime(state.elapsedSeconds);
}

function startTimer() {
  if (timerIntervalId !== null || state.isComplete) {
    return;
  }

  timerStartedAt = Date.now();
  state.elapsedSeconds = 0;
  updateTimerDisplay();

  timerIntervalId = window.setInterval(() => {
    if (state.isComplete || timerStartedAt === null) {
      stopTimer();
      return;
    }
    state.elapsedSeconds = Math.floor((Date.now() - timerStartedAt) / 1000);
    updateTimerDisplay();
  }, TIMER_INTERVAL_MS);
}

function stopTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }

  if (timerStartedAt !== null) {
    state.elapsedSeconds = Math.floor((Date.now() - timerStartedAt) / 1000);
    timerStartedAt = null;
  }

  updateTimerDisplay();
}

function resetTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }

  timerStartedAt = null;
  state.elapsedSeconds = 0;
  updateTimerDisplay();
}

// ── Deck creation ──────────────────────────────────────────────────────

function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function generateDeck() {
  const deck = [];

  SYMBOLS.forEach((symbolInfo) => {
    deck.push({
      id: `${symbolInfo.id}-a`,
      symbolId: symbolInfo.id,
      symbol: symbolInfo.symbol,
      name: symbolInfo.name,
    });
    deck.push({
      id: `${symbolInfo.id}-b`,
      symbolId: symbolInfo.id,
      symbol: symbolInfo.symbol,
      name: symbolInfo.name,
    });
  });

  return shuffle(deck).map((card) => ({
    ...card,
    faceUp: false,
    matched: false,
    mismatch: false,
  }));
}

// ── Card rendering ─────────────────────────────────────────────────────

function createCardElement(card, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card";
  button.dataset.index = String(index);

  const inner = document.createElement("span");
  inner.className = "card-inner";
  inner.setAttribute("aria-hidden", "true");

  const front = document.createElement("span");
  front.className = "card-face card-front";

  const back = document.createElement("span");
  back.className = "card-face card-back";

  const symbol = document.createElement("span");
  symbol.className = "card-symbol";
  symbol.textContent = card.symbol;

  const badge = document.createElement("span");
  badge.className = "card-badge";

  back.append(symbol, badge);
  inner.append(front, back);
  button.append(inner);

  return button;
}

function updateCardElement(index) {
  const card = state.cards[index];
  const button = cardElements[index];
  if (!card || !button) {
    return;
  }

  const isRevealed = card.matched || card.faceUp;
  const isDisabled = card.matched || card.faceUp || state.isLocked || state.isComplete;

  button.classList.toggle("is-flipped", isRevealed);
  button.classList.toggle("is-matched", card.matched);
  button.classList.toggle("is-mismatch", card.mismatch);
  button.classList.toggle("is-disabled", isDisabled);
  button.setAttribute("aria-disabled", String(isDisabled));

  let label = `Card ${index + 1}, ${isRevealed ? card.name : "hidden"}`;
  if (card.matched) {
    label += ", matched";
  } else if (card.mismatch) {
    label += ", not a match";
  }
  button.setAttribute("aria-label", label);

  const badge = button.querySelector(".card-badge");
  if (badge) {
    if (card.matched) {
      badge.textContent = "✓";
    } else if (card.mismatch) {
      badge.textContent = "✕";
    } else {
      badge.textContent = "";
    }
  }
}

function updateAllCardElements() {
  state.cards.forEach((card, index) => updateCardElement(index));
}

function renderBoard() {
  cardGrid.replaceChildren();
  cardElements = state.cards.map((card, index) => {
    const element = createCardElement(card, index);
    cardGrid.append(element);
    return element;
  });
  updateAllCardElements();
}

function setBoardInert(isInert) {
  cardGrid.toggleAttribute("inert", isInert);
}

function updateStats() {
  movesCount.textContent = String(state.moves);
  matchedCount.textContent = String(state.matchedPairs);
}

// ── Game flow ──────────────────────────────────────────────────────────

function handleCardSelection(index) {
  if (state.isLocked || state.isComplete) {
    return;
  }

  const card = state.cards[index];
  if (!card || card.matched || card.faceUp) {
    return;
  }

  if (state.selectedIndices.includes(index)) {
    return;
  }

  // Timer starts on the first valid card selection of a game.
  if (timerIntervalId === null) {
    startTimer();
  }

  card.faceUp = true;
  state.selectedIndices.push(index);
  updateCardElement(index);

  if (state.selectedIndices.length === 1) {
    announce(`Card ${index + 1}: ${card.name}.`);
    return;
  }

  handleMove();
}

function handleMove() {
  if (state.selectedIndices.length !== 2) {
    return;
  }

  const [firstIndex, secondIndex] = state.selectedIndices;
  const firstCard = state.cards[firstIndex];
  const secondCard = state.cards[secondIndex];
  if (!firstCard || !secondCard) {
    return;
  }

  state.moves += 1;
  updateStats();

  if (firstCard.symbolId === secondCard.symbolId) {
    handleMatch(firstIndex, secondIndex);
  } else {
    handleMismatch(firstIndex, secondIndex);
  }
}

function handleMatch(firstIndex, secondIndex) {
  const firstCard = state.cards[firstIndex];
  const secondCard = state.cards[secondIndex];

  firstCard.matched = true;
  firstCard.faceUp = true;
  firstCard.mismatch = false;
  secondCard.matched = true;
  secondCard.faceUp = true;
  secondCard.mismatch = false;

  state.matchedPairs += 1;
  state.selectedIndices = [];

  updateCardElement(firstIndex);
  updateCardElement(secondIndex);
  updateStats();

  if (state.matchedPairs === TOTAL_PAIRS) {
    completeGame();
    return;
  }

  announce(`Match! ${firstCard.name}. ${state.matchedPairs} of ${TOTAL_PAIRS} pairs matched.`);
}

function handleMismatch(firstIndex, secondIndex) {
  const firstCard = state.cards[firstIndex];
  const secondCard = state.cards[secondIndex];

  firstCard.mismatch = true;
  secondCard.mismatch = true;
  state.isLocked = true;

  updateAllCardElements();
  announce(`No match. ${firstCard.name} and ${secondCard.name} will flip back.`);

  const currentVersion = state.gameVersion;
  comparisonTimeoutId = window.setTimeout(() => {
    comparisonTimeoutId = null;

    // Ignore a late callback from a previous game after a restart.
    if (currentVersion !== state.gameVersion || state.isComplete) {
      return;
    }

    const cardA = state.cards[firstIndex];
    const cardB = state.cards[secondIndex];
    if (cardA) {
      cardA.mismatch = false;
      cardA.faceUp = false;
    }
    if (cardB) {
      cardB.mismatch = false;
      cardB.faceUp = false;
    }

    state.selectedIndices = [];
    state.isLocked = false;
    updateAllCardElements();
  }, MISMATCH_DELAY_MS);
}

function getPerformanceMessage(moves) {
  if (moves === TOTAL_PAIRS) {
    return "Perfect memory! You matched every pair without a single mismatch.";
  }
  if (moves <= TOTAL_PAIRS + 4) {
    return "Excellent work! Your memory is sharp.";
  }
  if (moves <= TOTAL_PAIRS + 10) {
    return "Nice job! You kept your focus and found every pair.";
  }
  return "Well done! Every pair is matched. Play again to improve your score.";
}

function completeGame() {
  state.isComplete = true;
  state.isLocked = true;

  stopTimer();
  updateAllCardElements();
  setBoardInert(true);

  resultMessage.textContent = getPerformanceMessage(state.moves);
  finalTime.textContent = formatTime(state.elapsedSeconds);
  finalMoves.textContent = String(state.moves);
  finalPairs.textContent = `${state.matchedPairs} / ${TOTAL_PAIRS}`;
  resultPanel.hidden = false;

  announce(
    `Congratulations! You matched all ${TOTAL_PAIRS} pairs in ${formatTime(state.elapsedSeconds)} with ${state.moves} moves.`,
  );
  playAgainButton.focus();
}

function clearComparisonTimeout() {
  if (comparisonTimeoutId !== null) {
    window.clearTimeout(comparisonTimeoutId);
    comparisonTimeoutId = null;
  }
}

function startNewGame(options = {}) {
  const { announceStart = true, focusFirstCard = false } = options;

  // Invalidate any callback scheduled by the previous game.
  state.gameVersion += 1;
  clearComparisonTimeout();
  resetTimer();

  state.cards = generateDeck();
  state.selectedIndices = [];
  state.matchedPairs = 0;
  state.moves = 0;
  state.isLocked = false;
  state.isComplete = false;

  setBoardInert(false);
  resultPanel.hidden = true;
  resultMessage.textContent = "";
  finalTime.textContent = "00:00";
  finalMoves.textContent = "0";
  finalPairs.textContent = `0 / ${TOTAL_PAIRS}`;

  renderBoard();
  updateStats();
  updateTimerDisplay();

  if (announceStart) {
    announce("New game started. Find all matching pairs.");
  }

  if (focusFirstCard && cardElements[0]) {
    cardElements[0].focus();
  }
}

// ── Event handling ─────────────────────────────────────────────────────

function handleBoardClick(event) {
  if (!(event.target instanceof Element)) {
    return;
  }

  const cardButton = event.target.closest(".card");
  if (!cardButton || !cardGrid.contains(cardButton)) {
    return;
  }

  const index = Number(cardButton.dataset.index);
  if (!Number.isInteger(index) || index < 0 || index >= state.cards.length) {
    return;
  }

  handleCardSelection(index);
}

function initGame() {
  pairTotal.textContent = String(TOTAL_PAIRS);
  cardGrid.addEventListener("click", handleBoardClick);
  restartButton.addEventListener("click", () => startNewGame());
  playAgainButton.addEventListener("click", () => startNewGame({ focusFirstCard: true }));

  startNewGame({ announceStart: false });
}

initGame();
