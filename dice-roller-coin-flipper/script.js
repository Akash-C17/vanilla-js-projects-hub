"use strict";

(() => {
  const DICE_SIDES = 6;
  const COIN_SIDES = ["Heads", "Tails"];
  const MAX_HISTORY_ITEMS = 12;
  const DICE_ROLL_DURATION_MS = 700;
  const COIN_FLIP_FALLBACK_MS = 1300;
  const REDUCED_MOTION_DELAY_MS = 80;
  const COIN_SPINS = 4;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const elements = {
    die: document.getElementById("die"),
    dieStage: document.getElementById("dieStage"),
    diceResult: document.getElementById("diceResult"),
    rollButton: document.getElementById("rollButton"),
    diceHistoryList: document.getElementById("diceHistoryList"),
    diceHistoryEmpty: document.getElementById("diceHistoryEmpty"),
    clearDiceHistory: document.getElementById("clearDiceHistory"),
    diceStatus: document.getElementById("diceStatus"),
    coin: document.getElementById("coin"),
    coinStage: document.getElementById("coinStage"),
    coinResult: document.getElementById("coinResult"),
    flipButton: document.getElementById("flipButton"),
    coinHistoryList: document.getElementById("coinHistoryList"),
    coinHistoryEmpty: document.getElementById("coinHistoryEmpty"),
    clearCoinHistory: document.getElementById("clearCoinHistory"),
    coinStatus: document.getElementById("coinStatus"),
  };

  if (Object.values(elements).some((element) => element === null)) {
    return;
  }

  const historyViews = {
    dice: {
      list: elements.diceHistoryList,
      emptyState: elements.diceHistoryEmpty,
      clearButton: elements.clearDiceHistory,
    },
    coin: {
      list: elements.coinHistoryList,
      emptyState: elements.coinHistoryEmpty,
      clearButton: elements.clearCoinHistory,
    },
  };

  const state = {
    dice: {
      currentResult: 1,
      history: [],
      rollCount: 0,
      isRolling: false,
      timeoutId: null,
    },
    coin: {
      currentResult: "Heads",
      history: [],
      flipCount: 0,
      isFlipping: false,
      rotation: 0,
      pendingResult: null,
      timeoutId: null,
    },
  };

  /* ── Shared helpers ─────────────────────────────────────────────── */

  function randomIndex(length) {
    return Math.floor(Math.random() * length);
  }

  function formatTimestamp(date) {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  }

  function setActionDisabled(button, isDisabled) {
    button.setAttribute("aria-disabled", String(isDisabled));
  }

  function setBusy(stage, isBusy) {
    stage.setAttribute("aria-busy", String(isBusy));
  }

  function clearPendingTimer(operation) {
    if (operation.timeoutId !== null) {
      window.clearTimeout(operation.timeoutId);
      operation.timeoutId = null;
    }
  }

  function addHistoryEntry(history, entry) {
    history.unshift(entry);
    if (history.length > MAX_HISTORY_ITEMS) {
      history.length = MAX_HISTORY_ITEMS;
    }
  }

  function createHistoryItem({ label, value, timestamp }) {
    const item = document.createElement("li");
    item.className = "history-item";

    const labelElement = document.createElement("span");
    labelElement.className = "history-label";
    labelElement.textContent = label;

    const valueElement = document.createElement("span");
    valueElement.className = "history-value";
    valueElement.textContent = value;

    const timeElement = document.createElement("time");
    timeElement.className = "history-time";
    timeElement.dateTime = timestamp.toISOString();
    timeElement.textContent = formatTimestamp(timestamp);

    item.append(labelElement, valueElement, timeElement);
    return item;
  }

  function renderHistory(view, entries, describeEntry) {
    const fragment = document.createDocumentFragment();

    entries.forEach((entry) => {
      fragment.append(createHistoryItem(describeEntry(entry)));
    });

    view.list.replaceChildren(fragment);
    view.list.hidden = entries.length === 0;
    view.emptyState.hidden = entries.length > 0;
    setActionDisabled(view.clearButton, entries.length === 0);
  }

  /* ── Dice roller ────────────────────────────────────────────────── */

  function generateDiceResult() {
    return randomIndex(DICE_SIDES) + 1;
  }

  function renderDiceFace(value) {
    elements.die.dataset.value = String(value);
    elements.die.setAttribute("aria-label", `Die showing ${value}`);
  }

  function renderDiceHistory() {
    renderHistory(historyViews.dice, state.dice.history, (entry) => ({
      label: `Roll #${entry.number}`,
      value: `Landed on ${entry.result}`,
      timestamp: entry.timestamp,
    }));
  }

  function startDiceAnimation() {
    elements.die.classList.remove("is-rolling");
    void elements.die.offsetWidth;
    elements.die.classList.add("is-rolling");
  }

  function finalizeDiceRoll(result) {
    const dice = state.dice;
    clearPendingTimer(dice);

    dice.isRolling = false;
    dice.rollCount += 1;
    dice.currentResult = result;

    elements.die.classList.remove("is-rolling");
    renderDiceFace(result);
    setBusy(elements.dieStage, false);
    setActionDisabled(elements.rollButton, false);

    elements.diceResult.textContent = `You rolled a ${result}.`;
    elements.diceStatus.textContent = `Roll ${dice.rollCount}: ${result}.`;

    addHistoryEntry(dice.history, {
      number: dice.rollCount,
      result,
      timestamp: new Date(),
    });
    renderDiceHistory();
  }

  function handleRollDice() {
    const dice = state.dice;
    if (dice.isRolling) {
      return;
    }

    const result = generateDiceResult();

    dice.isRolling = true;
    setActionDisabled(elements.rollButton, true);
    setBusy(elements.dieStage, true);
    elements.diceResult.textContent = "Rolling…";
    elements.die.setAttribute("aria-label", "Die is rolling");

    startDiceAnimation();

    const delay = prefersReducedMotion.matches
      ? REDUCED_MOTION_DELAY_MS
      : DICE_ROLL_DURATION_MS;

    dice.timeoutId = window.setTimeout(() => finalizeDiceRoll(result), delay);
  }

  function clearDiceHistory() {
    if (state.dice.history.length === 0) {
      return;
    }
    state.dice.history = [];
    renderDiceHistory();
  }

  /* ── Coin flipper ───────────────────────────────────────────────── */

  function generateCoinResult() {
    return COIN_SIDES[randomIndex(COIN_SIDES.length)];
  }

  function renderCoinSide(side) {
    elements.coin.dataset.side = side.toLowerCase();
    elements.coin.setAttribute("aria-label", `Coin showing ${side}`);
  }

  function renderCoinHistory() {
    renderHistory(historyViews.coin, state.coin.history, (entry) => ({
      label: `Flip #${entry.number}`,
      value: entry.result,
      timestamp: entry.timestamp,
    }));
  }

  function calculateNextCoinRotation(currentRotation, result) {
    const fullTurn = 360;
    const spinBase =
      Math.ceil((currentRotation + fullTurn * COIN_SPINS) / fullTurn) * fullTurn;
    const targetOffset = result === "Tails" ? 180 : 0;
    return spinBase + targetOffset;
  }

  function finalizeCoinFlip(result) {
    const coin = state.coin;
    if (result === null || !coin.isFlipping) {
      return;
    }

    clearPendingTimer(coin);

    coin.isFlipping = false;
    coin.flipCount += 1;
    coin.currentResult = result;
    coin.pendingResult = null;

    renderCoinSide(result);
    setBusy(elements.coinStage, false);
    setActionDisabled(elements.flipButton, false);

    elements.coinResult.textContent = `You got ${result}.`;
    elements.coinStatus.textContent = `Flip ${coin.flipCount}: ${result}.`;

    addHistoryEntry(coin.history, {
      number: coin.flipCount,
      result,
      timestamp: new Date(),
    });
    renderCoinHistory();
  }

  function handleFlipCoin() {
    const coin = state.coin;
    if (coin.isFlipping) {
      return;
    }

    const result = generateCoinResult();

    coin.isFlipping = true;
    coin.pendingResult = result;
    setActionDisabled(elements.flipButton, true);
    setBusy(elements.coinStage, true);
    elements.coinResult.textContent = "Flipping…";
    elements.coin.setAttribute("aria-label", "Coin is flipping");

    coin.rotation = calculateNextCoinRotation(coin.rotation, result);
    elements.coin.style.transform = `rotateY(${coin.rotation}deg)`;

    const fallbackDelay = prefersReducedMotion.matches
      ? REDUCED_MOTION_DELAY_MS
      : COIN_FLIP_FALLBACK_MS;

    coin.timeoutId = window.setTimeout(
      () => finalizeCoinFlip(result),
      fallbackDelay,
    );
  }

  function handleCoinTransitionEnd(event) {
    const coin = state.coin;
    if (
      event.target !== elements.coin ||
      event.propertyName !== "transform" ||
      !coin.isFlipping ||
      coin.pendingResult === null
    ) {
      return;
    }
    finalizeCoinFlip(coin.pendingResult);
  }

  function clearCoinHistory() {
    if (state.coin.history.length === 0) {
      return;
    }
    state.coin.history = [];
    renderCoinHistory();
  }

  /* ── Initialization ─────────────────────────────────────────────── */

  function cleanupPendingOperations() {
    clearPendingTimer(state.dice);
    clearPendingTimer(state.coin);
  }

  function init() {
    elements.coin.style.transform = "rotateY(0deg)";

    renderDiceFace(state.dice.currentResult);
    renderDiceHistory();
    renderCoinSide(state.coin.currentResult);
    renderCoinHistory();

    setActionDisabled(elements.rollButton, false);
    setActionDisabled(elements.flipButton, false);
    setBusy(elements.dieStage, false);
    setBusy(elements.coinStage, false);

    elements.rollButton.addEventListener("click", handleRollDice);
    elements.clearDiceHistory.addEventListener("click", clearDiceHistory);
    elements.flipButton.addEventListener("click", handleFlipCoin);
    elements.clearCoinHistory.addEventListener("click", clearCoinHistory);
    elements.coin.addEventListener("transitionend", handleCoinTransitionEnd);
    window.addEventListener("pagehide", cleanupPendingOperations);
  }

  init();
})();
