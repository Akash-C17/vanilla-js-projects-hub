# Memory Match Card Game

A polished, accessible memory matching game built with pure vanilla HTML, CSS, and JavaScript — no frameworks or build tools.

## What it does

- Displays a 4 × 4 grid of 16 cards containing 8 unique symbol pairs.
- Shuffles the deck at the start of every new game, with all cards hidden initially.
- Reveals a card when clicked or activated with the keyboard, allowing two unmatched cards to be face-up at once.
- Keeps matching pairs face-up, marks them as matched, and prevents them from being selected again.
- Flips non-matching pairs back after a short delay while temporarily locking the board.
- Tracks moves (one move per two different cards revealed), elapsed time in `MM:SS`, and matched pairs.
- Shows a completion panel with the final time, moves, matched pairs, a performance message, and a Play again button.

## How to use

1. Open `memory-card-game/index.html` in any modern browser — no build step or server is required.
2. Click or tap a card, or focus it with `Tab` and press `Enter` or `Space`, to reveal its symbol.
3. Reveal a second card. If both symbols match, they stay face-up; otherwise they flip back after a short delay.
4. One move is counted each time two different cards are revealed. Clicking the same card twice does not count as a move.
5. The timer starts on the first valid card selection and stops when all 8 pairs are matched.
6. Use **Restart** at any time to shuffle the cards and reset the timer, moves, and matched pairs. Use **Play again** on the completion panel to start a fresh game after winning.

## Concepts practiced

- HTML5 semantic structure
- CSS Grid and Flexbox
- CSS transitions
- DOM manipulation
- Event handling
- Arrays and array methods
- Objects
- State management
- Conditional rendering
- Timer management using `setInterval()` and `clearInterval()`

## What I learned

I practiced keeping one state object as the source of truth for cards, selections, moves, matched pairs, elapsed time, and completion. Separating timer management from matching logic made it easier to prevent duplicate intervals and stop the clock on completion. I also learned to guard delayed mismatch callbacks with a game version so restarting during a comparison cannot affect the new game, and to make the board usable without a mouse through native buttons, `aria-disabled`, live-region announcements, focus-visible styles, and `prefers-reduced-motion` support.

## Credits

Built by [mamtaa-dev](https://github.com/mamtaa-dev). Card symbols are native Unicode emoji rendered by the browser; no external libraries, images, or other assets are used.
