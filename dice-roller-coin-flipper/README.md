# Dice Roller and Coin Flipper

An interactive dice roller and coin flipper built with pure HTML, CSS, and vanilla JavaScript — no frameworks, libraries, or build tools.

## What it does

- Displays a six-sided die rendered entirely with CSS pips and rolls it to a random value from 1 to 6.
- Animates each roll with a short 3D tumble and reveals the final face when the animation finishes.
- Displays a two-sided coin (Heads and Tails) and flips it to a random side with an equal 50/50 chance.
- Animates each flip with a 3D rotation that lands on the correct side.
- Keeps a history of recent dice rolls and coin flips, showing the roll or flip number, result, and time of each attempt with the newest result at the top.
- Lets you clear each history independently without resetting the result currently shown on the die or coin.
- Blocks repeated interactions while an animation is running, respects `prefers-reduced-motion`, and announces finished results to assistive technology.

## How to use

1. Open `dice-roller-coin-flipper/index.html` in any modern browser — no server or build step is needed.
2. Click **Roll Dice** (or focus it with `Tab` and press `Enter` or `Space`). The die tumbles briefly, then shows a random number from 1 to 6.
3. Click **Flip Coin** the same way. The coin spins and lands on either **Heads** or **Tails**.
4. Each roll and flip appears at the top of its history list with its number, result, and timestamp. Up to 12 recent entries are kept per tool.
5. Click **Clear History** under either tool to remove its stored entries. The die face and coin side currently displayed stay as they are.
6. Results are generated locally in your browser with `Math.random()` — nothing is sent anywhere.

## Concepts practiced

- HTML5 semantic structure
- CSS Grid and Flexbox
- CSS transforms, including 3D `preserve-3d` and `backface-visibility`
- CSS transitions and keyframe animations
- DOM manipulation with `createElement()` and `textContent`
- Event handling
- JavaScript `Math.random()`
- Arrays and array methods (`unshift()`, `forEach()`)
- State management
- Conditional rendering
- `setTimeout()` and animation state management
- Accessibility: live regions, `aria-disabled`, `aria-busy`, and `prefers-reduced-motion`

## What I learned

I practiced generating unbiased random results, keeping dice and coin state independent, and coordinating CSS animations with JavaScript timeouts and transition events so results are only recorded once an animation finishes. I also learned to guard against overlapping interactions, keep history lists bounded, clear only the intended results, and use semantic buttons, live regions, and reduced-motion support so the app works well for keyboard and screen-reader users.

## Credits

Built by [mamtaa-dev](https://github.com/mamtaa-dev). The dice pips, coin faces, and icons are created with CSS and inline SVG; no external libraries, images, fonts, or other assets are used.
