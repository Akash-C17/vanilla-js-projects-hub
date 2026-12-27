(function (global) {
  "use strict";

  const KEY_DIRECTIONS = {
    arrowleft: "left",
    a: "left",
    arrowright: "right",
    d: "right",
    arrowup: "up",
    w: "up",
    arrowdown: "down",
    s: "down"
  };

  global.VoidRunnerInput = {
    attach: function (options) {
      const state = options.state;
      const canvas = options.canvas;
      const pauseButton = options.pauseButton;
      const held = { left: false, right: false, up: false, down: false };

      function updateKeyboardVector() {
        const x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        const y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (x === 0 && y === 0) {
          state.keyboard.x = 0;
          state.keyboard.y = 0;
          return;
        }
        // Normalize so a diagonal is not faster than a straight line.
        const length = Math.hypot(x, y);
        state.keyboard.x = x / length;
        state.keyboard.y = y / length;
      }

      function clearKeys() {
        held.left = false;
        held.right = false;
        held.up = false;
        held.down = false;
        updateKeyboardVector();
      }

      function updatePointer(event) {
        if (state.status === "paused" || state.status === "over") return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        state.target.x = ((event.clientX - rect.left) / rect.width) * 800;
        state.target.y = ((event.clientY - rect.top) / rect.height) * 600;
      }

      function handleKeydown(event) {
        const key = event.key.toLowerCase();
        if (key === "p" || event.key === "Escape") {
          if (event.repeat) return;
          clearKeys();
          if (state.status === "running" || state.status === "paused") {
            event.preventDefault();
            options.togglePause();
          }
          return;
        }
        const direction = KEY_DIRECTIONS[key];
        if (!direction) return;
        const canvasFocused = document.activeElement === canvas;
        if (state.status !== "running") {
          // Keep arrow keys from scrolling the page while the canvas has focus.
          if (canvasFocused) event.preventDefault();
          return;
        }
        event.preventDefault();
        held[direction] = true;
        updateKeyboardVector();
      }

      function handleKeyup(event) {
        const direction = KEY_DIRECTIONS[event.key.toLowerCase()];
        if (!direction) return;
        held[direction] = false;
        updateKeyboardVector();
      }

      canvas.addEventListener("pointermove", updatePointer);
      canvas.addEventListener("pointerdown", updatePointer);
      pauseButton.addEventListener("click", function () {
        clearKeys();
        options.togglePause();
      });
      document.addEventListener("keydown", handleKeydown);
      document.addEventListener("keyup", handleKeyup);
      document.addEventListener("focusin", clearKeys);
      window.addEventListener("blur", clearKeys);
      document.addEventListener("visibilitychange", function () {
        clearKeys();
        if (document.hidden) options.pauseGame();
      });
    }
  };
})(window);
