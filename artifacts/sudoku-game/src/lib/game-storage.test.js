import assert from "node:assert/strict";
import test from "node:test";
import { createBoard, generatePuzzle, PUZZLES } from "./sudoku.js";
import { readSavedGame, writeSavedGame } from "./game-storage.js";

const SAVE_KEY = "stillroom-sudoku-save-v1";

function createStorage(initialValue = null) {
  const values = new Map();
  if (initialValue !== null) values.set(SAVE_KEY, initialValue);

  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test("restores the puzzle, board, selected cell, and timer", () => {
  const puzzle = PUZZLES[0];
  const board = createBoard(puzzle);
  board[0][2] = puzzle.solution[0][2];
  const game = {
    puzzleId: puzzle.id,
    puzzle,
    board,
    selected: { row: 0, col: 2 },
    seconds: 94,
  };
  const storage = createStorage();

  assert.equal(writeSavedGame(() => storage, game), true);
  const result = readSavedGame(() => storage, PUZZLES);

  assert.equal(result.status, "restored");
  assert.equal(result.game.puzzle.id, puzzle.id);
  assert.deepEqual(result.game.board, board);
  assert.deepEqual(result.game.selected, game.selected);
  assert.equal(result.game.seconds, game.seconds);
});

test("restores generated puzzles after reload", () => {
  const puzzle = generatePuzzle("Medium");
  const game = {
    puzzleId: puzzle.id,
    puzzle,
    board: createBoard(puzzle),
    selected: null,
    seconds: 0,
  };
  const storage = createStorage();

  assert.equal(writeSavedGame(() => storage, game), true);
  const result = readSavedGame(() => storage, PUZZLES);

  assert.equal(result.status, "restored");
  assert.deepEqual(result.game.puzzle, puzzle);
});

test("continues to restore saves created before generated puzzles", () => {
  const puzzle = PUZZLES[0];
  const storage = createStorage(
    JSON.stringify({
      version: 1,
      puzzleId: puzzle.id,
      board: createBoard(puzzle),
      selected: null,
      seconds: 10,
    }),
  );

  const result = readSavedGame(() => storage, PUZZLES);

  assert.equal(result.status, "restored");
  assert.equal(result.game.puzzle.id, puzzle.id);
  assert.equal(result.game.seconds, 10);
});

test("starts fresh and removes a corrupted save", () => {
  const storage = createStorage("{not valid json");

  assert.equal(readSavedGame(() => storage, PUZZLES).status, "invalid");
  assert.equal(storage.getItem(SAVE_KEY), null);
});

test("rejects a save that changed a fixed clue", () => {
  const puzzle = PUZZLES[0];
  const board = createBoard(puzzle);
  board[0][0] = 1;
  const storage = createStorage(
    JSON.stringify({
      version: 1,
      puzzleId: puzzle.id,
      board,
      selected: null,
      seconds: 20,
    }),
  );

  assert.equal(readSavedGame(() => storage, PUZZLES).status, "invalid");
});

test("reports when browser storage cannot be accessed", () => {
  assert.equal(
    readSavedGame(() => {
      throw new Error("Storage is blocked");
    }, PUZZLES).status,
    "unavailable",
  );
  assert.equal(
    writeSavedGame(
      () => {
        throw new Error("Storage is blocked");
      },
      {
        puzzleId: PUZZLES[0].id,
        puzzle: PUZZLES[0],
        board: createBoard(PUZZLES[0]),
        selected: null,
        seconds: 0,
      },
    ),
    false,
  );
});
