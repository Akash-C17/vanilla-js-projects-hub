# Analog Clock

A responsive analog clock built with pure HTML, CSS, and vanilla JavaScript — no frameworks, libraries, fonts, or build tools.

## What it does

- Draws a circular clock face with all 12 hour markings positioned and kept upright with CSS transforms.
- Displays hour, minute, and second hands that rotate around the center of the face using your device's local time.
- Distinguishes the hands by length, thickness, and color, and joins them at a center pivot.
- Shows a synchronized 12-hour digital time with leading zeros, seconds, and an AM/PM indicator, plus today's date.
- Updates every second with accurate angles, including fractional movement of the hour and minute hands.
- Scales with the screen size and respects the `prefers-reduced-motion` setting.

## How to use

1. Open `analog-clock/index.html` in any modern browser. No server, installation, or build step is needed.
2. The clock starts immediately and follows your device's current system time.
3. Read the analog hands or the digital display below the clock — both always show the same time.
4. Resize the window or open it on a phone to see the clock face stay circular and proportional.

## Concepts practiced

- Reading local time with the JavaScript `Date` object (`getHours`, `getMinutes`, `getSeconds`)
- Converting time into angles: 30° per hour, 6° per minute, and 6° per second
- Adding smaller time units to the hour and minute hands for smooth, accurate positioning
- CSS custom properties with `transform: rotate()` and `transform-origin` to rotate hands around the clock center
- Rotating hour markings around the face and counter-rotating the numbers so they stay upright
- Keeping the clock in sync with `Date` and `setInterval`, plus an immediate first render
- Preventing duplicate intervals and keeping the timer reference so it can be cleared
- Formatting time with `padStart()` and converting 24-hour time to 12-hour AM/PM time
- Only writing to the DOM when a displayed value actually changes
- Responsive sizing with `aspect-ratio`, `clamp()`, and container query units
- Accessibility with semantic HTML, `role="img"` and `role="timer"` labels, and `prefers-reduced-motion`

## What I learned

I learned how to turn the current time into rotation angles: the second hand is `seconds × 6°`, the minute hand is `(minutes + seconds / 60) × 6°`, and the hour hand is `(hours % 12 + minutes / 60 + seconds / 3600) × 30°`. Each angle is written to a CSS custom property on a hand element, and `transform: translateX(-50%) rotate(var(--rotation))` with `transform-origin: 50% 100%` turns the hand around the center of the clock without moving its pivot.

I also practiced keeping the display accurate with `Date` and `setInterval`. The clock renders once right away instead of waiting for the first interval, and a stored interval reference with a guard prevents duplicate timers and makes cleanup possible. For the hour markings, I rotated a full-size layer for each number and counter-rotated the label so every number faces upright.

## Credits

Built by [mamtaa-dev](https://github.com/mamtaa-dev). Everything on the clock is drawn with CSS and vanilla JavaScript; no external libraries, images, or fonts are used.
