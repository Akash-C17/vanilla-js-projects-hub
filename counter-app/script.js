const Decrement = document.getElementById("Decrement");
const Increment = document.getElementById("Increment");
const Reset = document.getElementById("Reset");
const Count = document.getElementById("Count");
const Status = document.getElementById("Status");

let count = 0;

Decrement.addEventListener("click", () => {
  if (0 === count) {
    Status.textContent = "Count cannot go below zero.";
  } else {
    count--;
    Count.textContent = count;
    Status.textContent = "";
  }
});

Increment.addEventListener("click", () => {
  count++;
  Count.textContent = count;
  Status.textContent = "";
});

Reset.addEventListener("click", () => {
  count = 0;
  Count.textContent = count;
  Status.textContent = "";
});

function activateWithKeyboard(e) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    e.currentTarget.click();
  }
}

[Decrement, Increment, Reset].forEach((control) => {
  control.addEventListener("keydown", activateWithKeyboard);
});
