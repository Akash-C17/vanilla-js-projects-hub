"use strict";

const DEGREES_PER_HOUR = 30;
const DEGREES_PER_MINUTE = 6;
const DEGREES_PER_SECOND = 6;
const HOURS_ON_CLOCK = 12;
const TICK_INTERVAL_MS = 1000;

let clockIntervalId = null;

function padTwo(value) {
  return String(value).padStart(2, "0");
}

/**
 * Convert a Date into rotation angles for the three clock hands.
 * The hour and minute hands include smaller units so they move gradually
 * and stay accurate between whole hours and minutes.
 */
function calculateHandAngles(date) {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes();
  const hours = date.getHours() % HOURS_ON_CLOCK;

  return {
    hour: (hours + minutes / 60 + seconds / 3600) * DEGREES_PER_HOUR,
    minute: (minutes + seconds / 60) * DEGREES_PER_MINUTE,
    second: seconds * DEGREES_PER_SECOND,
  };
}

function formatDigitalTime(date) {
  const hours24 = date.getHours();
  const hours12 = hours24 % 12 || 12;

  return {
    hours: padTwo(hours12),
    minutes: padTwo(date.getMinutes()),
    seconds: padTwo(date.getSeconds()),
    period: hours24 >= 12 ? "PM" : "AM",
  };
}

function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getClockElements() {
  return {
    clock: document.getElementById("clock"),
    hourHand: document.getElementById("hourHand"),
    minuteHand: document.getElementById("minuteHand"),
    secondHand: document.getElementById("secondHand"),
    hours: document.getElementById("digitalHours"),
    minutes: document.getElementById("digitalMinutes"),
    seconds: document.getElementById("digitalSeconds"),
    period: document.getElementById("digitalPeriod"),
    digitalTime: document.getElementById("digitalTime"),
    date: document.getElementById("currentDate"),
  };
}

function updateHandRotation(element, angle, previousRotation) {
  if (!element) return previousRotation;

  const rotation = `${angle.toFixed(3)}deg`;
  if (rotation === previousRotation) return previousRotation;

  element.style.setProperty("--rotation", rotation);
  return rotation;
}

function updateText(element, value, previousValue) {
  if (!element || value === previousValue) return previousValue;

  element.textContent = value;
  return value;
}

/**
 * Create a renderer that keeps track of the last values written to the DOM
 * so each tick only updates what actually changed.
 */
function createClockView(elements) {
  const previous = {
    hourRotation: "",
    minuteRotation: "",
    secondRotation: "",
    hours: "",
    minutes: "",
    seconds: "",
    period: "",
    date: "",
    clockLabel: "",
    digitalLabel: "",
  };

  function render(date) {
    const angles = calculateHandAngles(date);
    const time = formatDigitalTime(date);
    const spokenTime = `${time.hours}:${time.minutes}:${time.seconds} ${time.period}`;
    const clockLabel = `Analog clock showing ${spokenTime}`;
    const digitalLabel = `Digital time: ${spokenTime}`;

    previous.hourRotation = updateHandRotation(
      elements.hourHand,
      angles.hour,
      previous.hourRotation,
    );
    previous.minuteRotation = updateHandRotation(
      elements.minuteHand,
      angles.minute,
      previous.minuteRotation,
    );
    previous.secondRotation = updateHandRotation(
      elements.secondHand,
      angles.second,
      previous.secondRotation,
    );

    previous.hours = updateText(elements.hours, time.hours, previous.hours);
    previous.minutes = updateText(elements.minutes, time.minutes, previous.minutes);
    previous.seconds = updateText(elements.seconds, time.seconds, previous.seconds);
    previous.period = updateText(elements.period, time.period, previous.period);
    previous.date = updateText(elements.date, formatDate(date), previous.date);

    if (elements.clock && clockLabel !== previous.clockLabel) {
      elements.clock.setAttribute("aria-label", clockLabel);
      previous.clockLabel = clockLabel;
    }

    if (elements.digitalTime && digitalLabel !== previous.digitalLabel) {
      elements.digitalTime.setAttribute("aria-label", digitalLabel);
      previous.digitalLabel = digitalLabel;
    }
  }

  return { render };
}

/**
 * Start the clock. Calling this more than once does not create extra timers.
 * The first render happens immediately so there is no one-second delay.
 */
function startClock() {
  if (clockIntervalId !== null) return;

  const elements = getClockElements();
  if (!elements.clock) return;

  const view = createClockView(elements);
  const tick = () => view.render(new Date());

  tick();
  clockIntervalId = window.setInterval(tick, TICK_INTERVAL_MS);
}

function stopClock() {
  if (clockIntervalId === null) return;

  window.clearInterval(clockIntervalId);
  clockIntervalId = null;
}

startClock();
