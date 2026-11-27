const SAVE_KEY = "stillroom-sudoku-save-v1";
const SAVE_VERSION = 1;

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

  const puzzle = puzzles.find((item) => item.id === saved?.puzzleId);
  const valid =
    saved?.version === SAVE_VERSION &&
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
