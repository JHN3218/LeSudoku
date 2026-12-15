const SAVE_KEY = "stillroom-sudoku-save-v1";
const SAVE_VERSION = 2;
const PUZZLE_NAMES = {
  Easy: "A Gentle Start",
  Medium: "Midday Break",
  Hard: "The Daily Grid",
};

function isValidCoordinate(coordinate) {
  return (
    coordinate === null ||
    (coordinate !== null &&
      typeof coordinate === "object" &&
      !Array.isArray(coordinate) &&
      Number.isInteger(coordinate.row) &&
      coordinate.row >= 0 &&
      coordinate.row < 9 &&
      Number.isInteger(coordinate.col) &&
      coordinate.col >= 0 &&
      coordinate.col < 9)
  );
}

function isValidBoard(board, puzzle) {
  if (!Array.isArray(board) || board.length !== 9) return false;

  return board.every(
    (row, rowIndex) =>
      Array.isArray(row) &&
      row.length === 9 &&
      row.every((value, colIndex) => {
        if (!Number.isInteger(value) || value < 0 || value > 9) return false;
        const given = puzzle.givens[rowIndex][colIndex];
        return given === 0 || value === given;
      }),
  );
}

function isValidPuzzle(puzzle) {
  if (
    !puzzle ||
    typeof puzzle !== "object" ||
    Array.isArray(puzzle) ||
    typeof puzzle.id !== "string" ||
    !/^[a-z0-9-]{1,80}$/.test(puzzle.id) ||
    !Object.hasOwn(PUZZLE_NAMES, puzzle.difficulty) ||
    puzzle.name !== PUZZLE_NAMES[puzzle.difficulty]
  ) {
    return false;
  }

  const validGrid = (grid, allowEmpty) =>
    Array.isArray(grid) &&
    grid.length === 9 &&
    grid.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 9 &&
        row.every(
          (value) =>
            Number.isInteger(value) &&
            value >= (allowEmpty ? 0 : 1) &&
            value <= 9,
        ),
    );

  if (!validGrid(puzzle.givens, true) || !validGrid(puzzle.solution, false)) {
    return false;
  }

  const digits = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const hasAllDigits = (values) =>
    values.length === 9 &&
    new Set(values).size === 9 &&
    values.every((value) => digits.has(value));
  const solutionIsValid =
    puzzle.solution.every(hasAllDigits) &&
    Array.from({ length: 9 }, (_, column) =>
      hasAllDigits(puzzle.solution.map((row) => row[column])),
    ).every(Boolean) &&
    Array.from({ length: 9 }, (_, box) => {
      const values = [];
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          values.push(
            puzzle.solution[Math.floor(box / 3) * 3 + row][
              (box % 3) * 3 + column
            ],
          );
        }
      }
      return hasAllDigits(values);
    }).every(Boolean);

  return (
    solutionIsValid &&
    puzzle.givens.every((row, rowIndex) =>
      row.every(
        (value, columnIndex) =>
          value === 0 || value === puzzle.solution[rowIndex][columnIndex],
      ),
    )
  );
}

function discardSave(storage) {
  try {
    storage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function readSavedGame(storageProvider, puzzles) {
  let storage;
  let serialized;
  try {
    storage = storageProvider();
    serialized = storage.getItem(SAVE_KEY);
  } catch {
    return { status: "unavailable" };
  }

  if (!serialized) return { status: "empty" };

  let saved;
  try {
    saved = JSON.parse(serialized);
  } catch {
    return { status: discardSave(storage) ? "invalid" : "unavailable" };
  }

  const legacyPuzzle =
    saved?.version === 1
      ? puzzles.find((item) => item.id === saved?.puzzleId)
      : null;
  const puzzle =
    saved?.version === 1
      ? legacyPuzzle
      : isValidPuzzle(saved?.puzzle) && saved.puzzle.id === saved.puzzleId
        ? saved.puzzle
        : null;
  const valid =
    (saved?.version === 1 || saved?.version === SAVE_VERSION) &&
    puzzle &&
    isValidBoard(saved.board, puzzle) &&
    isValidCoordinate(saved.selected) &&
    Number.isSafeInteger(saved.seconds) &&
    saved.seconds >= 0 &&
    saved.seconds <= 315_360_000;

  if (!valid) {
    return { status: discardSave(storage) ? "invalid" : "unavailable" };
  }

  return {
    status: "restored",
    game: {
      puzzle,
      board: saved.board.map((row) => [...row]),
      selected: saved.selected ? { ...saved.selected } : null,
      seconds: saved.seconds,
    },
  };
}

export function writeSavedGame(storageProvider, game) {
  try {
    storageProvider().setItem(
      SAVE_KEY,
      JSON.stringify({
        version: SAVE_VERSION,
        puzzleId: game.puzzleId,
        puzzle: game.puzzle,
        board: game.board,
        selected: game.selected,
        seconds: game.seconds,
      }),
    );
    return true;
  } catch {
    return false;
  }
}
