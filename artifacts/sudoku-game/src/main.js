import { createBoard, findConflicts, isSolved, PUZZLES } from "./lib/sudoku.js";
import { readSavedGame, writeSavedGame } from "./lib/game-storage.js";
import "./index.css";

const root = document.getElementById("root");
const restoreResult = readSavedGame(() => window.localStorage, PUZZLES);
let storageAvailable = restoreResult.status !== "unavailable";
let saveNotice = {
  empty: "Your progress saves automatically on this device.",
  restored: "Welcome back — your last game is ready to continue.",
  invalid: "The previous save was invalid. A fresh puzzle is ready.",
  unavailable: "Auto-save is unavailable in this browser.",
}[restoreResult.status];
const restoredGame =
  restoreResult.status === "restored" ? restoreResult.game : null;

let puzzle = restoredGame?.puzzle ?? PUZZLES[0];
let board = restoredGame?.board ?? createBoard(puzzle);
let selected = restoredGame?.selected ?? null;
let seconds = restoredGame?.seconds ?? 0;
let hasRendered = false;

const icons = {
  sparkle:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/><path d="m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z"/></svg>',
  clock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
  erase:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 21-4-4a2 2 0 0 1 0-3l9-9a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-7 7H7Z"/><path d="m17 12-6 6"/></svg>',
  restart:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
  fresh:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/><path d="M4 12h11"/><path d="M19 5v14"/></svg>',
};

function getGivenCount() {
  return puzzle.givens.flat().filter(Boolean).length;
}

function getFilledCount() {
  return board.flat().filter(Boolean).length;
}

function getProgress() {
  const entered = getFilledCount() - getGivenCount();
  return Math.max(0, Math.round((entered / (81 - getGivenCount())) * 100));
}

function isEditable() {
  return (
    selected !== null &&
    puzzle.givens[selected.row][selected.col] === 0 &&
    !isSolved(board, puzzle)
  );
}

function getTimeLabel() {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(seconds % 60).padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function updateSaveNotice(message) {
  saveNotice = message;
  const notice = root.querySelector('[data-testid="status-autosave"]');
  if (notice) notice.textContent = message;
}

function saveCurrentGame() {
  const wasUnavailable = !storageAvailable;
  const saved = writeSavedGame(() => window.localStorage, {
    puzzleId: puzzle.id,
    board,
    selected,
    seconds,
  });
  if (!saved) {
    storageAvailable = false;
    updateSaveNotice("Auto-save is unavailable in this browser.");
    return;
  }

  storageAvailable = true;
  if (wasUnavailable) {
    updateSaveNotice("Auto-save is available again; your progress is saved.");
  }
}

function renderCell(rowIndex, colIndex, value, conflicts) {
  const key = `${rowIndex}-${colIndex}`;
  const given = puzzle.givens[rowIndex][colIndex] !== 0;
  const active =
    selected?.row === rowIndex && selected?.col === colIndex;
  const related =
    selected &&
    (selected.row === rowIndex ||
      selected.col === colIndex ||
      (Math.floor(selected.row / 3) === Math.floor(rowIndex / 3) &&
        Math.floor(selected.col / 3) === Math.floor(colIndex / 3)));
  const selectedValue = selected ? board[selected.row][selected.col] : 0;
  const sameNumber = Boolean(selectedValue && value === selectedValue);
  const conflict = conflicts.has(key);
  const classes = [
    "cell",
    given ? "is-given" : "",
    related ? "is-related" : "",
    sameNumber ? "is-same-number" : "",
    active ? "is-selected" : "",
    conflict ? "is-conflict" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `
    <button
      type="button"
      role="gridcell"
      aria-selected="${Boolean(active)}"
      aria-readonly="${given}"
      aria-label="Row ${rowIndex + 1}, column ${colIndex + 1}${value ? `, ${value}` : ", empty"}${given ? ", fixed clue" : ""}${conflict ? ", conflict" : ""}"
      class="${classes}"
      data-cell-row="${rowIndex}"
      data-cell-col="${colIndex}"
      data-testid="cell-${rowIndex + 1}-${colIndex + 1}"
    >${value || ""}</button>
  `;
}

function renderBoard() {
  const conflicts = findConflicts(board);
  return board
    .map((row, rowIndex) =>
      row
        .map((value, colIndex) =>
          renderCell(rowIndex, colIndex, value, conflicts),
        )
        .join(""),
    )
    .join("");
}

function renderPuzzlePicker() {
  return PUZZLES.map(
    (item, index) => `
      <button
        type="button"
        class="puzzle-choice ${item.id === puzzle.id ? "is-active" : ""}"
        aria-pressed="${item.id === puzzle.id}"
        data-puzzle-id="${item.id}"
        data-testid="puzzle-choice-${item.id}"
      >
        ${item.difficulty} <span aria-hidden="true">·</span> ${index + 1}
      </button>
    `,
  ).join("");
}

function renderNumberPad() {
  const disabled = !isEditable();
  const selectedValue = selected ? board[selected.row][selected.col] : 0;
  const buttons = Array.from({ length: 9 }, (_, index) => index + 1)
    .map(
      (digit) => `
        <button
          type="button"
          class="num-key"
          data-digit="${digit}"
          data-testid="button-number-${digit}"
          aria-label="Enter ${digit}"
          ${disabled ? "disabled" : ""}
        >${digit}</button>
      `,
    )
    .join("");

  return `${buttons}
    <button
      type="button"
      class="num-key erase"
      data-action="erase"
      data-testid="button-erase"
      ${disabled || !selectedValue ? "disabled" : ""}
    >${icons.erase} Erase</button>`;
}

function renderCompletion(solved) {
  if (!solved) return "";
  return `
    <div class="completion" role="status" data-testid="status-complete">
      ${icons.check}
      <div>
        <h3>Beautifully done.</h3>
        <p>You finished ${puzzle.name} in ${getTimeLabel()}. Take a moment; you earned it.</p>
      </div>
    </div>
  `;
}

function render() {
  if (hasRendered && storageAvailable) {
    saveNotice = "Progress saved on this device.";
  }

  const conflicts = findConflicts(board);
  const solved = isSolved(board, puzzle);
  const givenCount = getGivenCount();
  const filledCount = getFilledCount();
  const progress = getProgress();
  const conflictMessage =
    conflicts.size > 0 && !solved
      ? `<span> · ${conflicts.size} conflict${conflicts.size === 1 ? "" : "s"} to resolve</span>`
      : "";
  const selectionMessage = selected
    ? `<strong>R${selected.row + 1} · C${selected.col + 1}</strong>${isEditable() ? " selected — choose a number" : " · fixed clue"}`
    : "Select an empty square to get started";
  const statusMessage = solved
    ? `Puzzle complete in ${getTimeLabel()}.`
    : conflicts.size
      ? `${conflicts.size} conflicting entries.`
      : `${progress}% filled.`;

  root.innerHTML = `
    <main class="app-shell">
      <div class="page-frame">
        <header class="topbar">
          <div class="brand" aria-label="Stillroom Sudoku">
            <span class="brand-mark" aria-hidden="true">S</span>
            <span class="brand-name">Stillroom</span>
          </div>
          <div class="top-note">${icons.sparkle}<span>A little room to think</span></div>
        </header>

        <section class="intro" aria-labelledby="page-title">
          <div>
            <p class="eyebrow">Your daily pause</p>
            <h1 id="page-title">A puzzle, at your pace.</h1>
            <p class="intro-copy">Settle in, find a rhythm, and let the next number come to you.</p>
          </div>
        </section>

        <p class="save-notice" role="status" data-testid="status-autosave">${saveNotice}</p>

        <section class="game-layout" aria-label="Sudoku game">
          <div class="board-column">
            <div class="board-wrap">
              <div class="board" role="grid" aria-label="${puzzle.difficulty} Sudoku puzzle: ${puzzle.name}">
                ${renderBoard()}
              </div>
              <div class="board-legend" aria-hidden="true">
                <span class="legend-item"><span class="legend-dot"></span> Given clue</span>
                <span class="legend-item"><span class="legend-dot entry"></span> Your entry</span>
                <span>Use arrows to move</span>
              </div>
            </div>
          </div>

          <aside class="side-panel" aria-label="Puzzle controls">
            <div class="panel-heading">
              <h2>${puzzle.name}</h2>
              <span class="difficulty-tag">${puzzle.difficulty}</span>
            </div>
            <p class="puzzle-name">Choose a table to begin your next round.</p>
            <div class="puzzle-picker" role="group" aria-label="Choose puzzle">
              ${renderPuzzlePicker()}
            </div>

            ${renderCompletion(solved)}

            <div class="stats-card" aria-label="Game status">
              <div class="stat">
                <div class="stat-label">${icons.clock} Time</div>
                <div class="stat-value" data-testid="text-game-timer" aria-live="off">${getTimeLabel()}</div>
              </div>
              <div class="stat">
                <div class="stat-label">${icons.check} Filled</div>
                <div class="stat-value" data-testid="text-game-progress">
                  ${Math.max(0, filledCount - givenCount)}
                  <span style="color:hsl(var(--muted-foreground));font-size:13px"> / ${81 - givenCount}</span>
                </div>
              </div>
            </div>
            <div class="progress-track" role="progressbar" aria-label="Puzzle completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
              <div class="progress-fill" style="width:${progress}%"></div>
            </div>

            <p class="control-label">Place a number</p>
            <p class="selection-note" data-testid="status-selection">${selectionMessage}${conflictMessage}</p>
            <div class="numpad" role="group" aria-label="Number pad">
              ${renderNumberPad()}
            </div>

            <div class="tool-row">
              <button type="button" class="tool-button" data-action="restart" data-testid="button-restart">
                ${icons.restart} Restart
              </button>
              <button type="button" class="tool-button primary-action" data-action="fresh" data-testid="button-new-puzzle">
                ${icons.fresh} Fresh puzzle
              </button>
            </div>
            <span class="sr-status" role="status" data-testid="status-game">${statusMessage}</span>
          </aside>
        </section>
        <footer class="footer-note">A quiet little corner for your curious mind.</footer>
      </div>
    </main>
  `;

  if (selected) {
    root
      .querySelector(
        `[data-cell-row="${selected.row}"][data-cell-col="${selected.col}"]`,
      )
      ?.focus({ preventScroll: true });
  }

  hasRendered = true;
  saveCurrentGame();
}

function enterDigit(digit) {
  if (!isEditable()) return;
  board[selected.row][selected.col] = digit;
  render();
}

function eraseSelected() {
  if (!isEditable()) return;
  board[selected.row][selected.col] = 0;
  render();
}

function findFirstEmpty(nextPuzzle) {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (nextPuzzle.givens[row][col] === 0) return { row, col };
    }
  }
  return null;
}

function resetTo(nextPuzzle) {
  puzzle = nextPuzzle;
  board = createBoard(nextPuzzle);
  selected = findFirstEmpty(nextPuzzle);
  seconds = 0;
  render();
}

function startFresh() {
  const index = PUZZLES.findIndex((item) => item.id === puzzle.id);
  resetTo(PUZZLES[(index + 1) % PUZZLES.length]);
}

function handleClick(event) {
  const cell = event.target.closest("[data-cell-row]");
  if (cell) {
    selected = {
      row: Number(cell.dataset.cellRow),
      col: Number(cell.dataset.cellCol),
    };
    render();
    return;
  }

  const puzzleChoice = event.target.closest("[data-puzzle-id]");
  if (puzzleChoice) {
    const nextPuzzle = PUZZLES.find(
      (item) => item.id === puzzleChoice.dataset.puzzleId,
    );
    if (nextPuzzle) resetTo(nextPuzzle);
    return;
  }

  const digitButton = event.target.closest("[data-digit]");
  if (digitButton) {
    enterDigit(Number(digitButton.dataset.digit));
    return;
  }

  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "erase") eraseSelected();
  if (action === "restart") resetTo(puzzle);
  if (action === "fresh") startFresh();
}

function handleKeyDown(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (/^[1-9]$/.test(event.key)) {
    event.preventDefault();
    enterDigit(Number(event.key));
    return;
  }
  if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
    event.preventDefault();
    eraseSelected();
    return;
  }
  if (!selected) return;

  const moves = {
    ArrowUp: { row: -1, col: 0 },
    ArrowDown: { row: 1, col: 0 },
    ArrowLeft: { row: 0, col: -1 },
    ArrowRight: { row: 0, col: 1 },
  };
  const move = moves[event.key];
  if (move) {
    event.preventDefault();
    selected = {
      row: Math.max(0, Math.min(8, selected.row + move.row)),
      col: Math.max(0, Math.min(8, selected.col + move.col)),
    };
    render();
  }
}

root.addEventListener("click", handleClick);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("pagehide", saveCurrentGame);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveCurrentGame();
});
render();

window.setInterval(() => {
  if (!isSolved(board, puzzle)) seconds += 1;
  const timer = root.querySelector('[data-testid="text-game-timer"]');
  if (timer) timer.textContent = getTimeLabel();
  if (seconds % 5 === 0) saveCurrentGame();
}, 1000);
