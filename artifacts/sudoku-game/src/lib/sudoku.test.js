import assert from "node:assert/strict";
import test from "node:test";
import { countSolutions, generatePuzzle } from "./sudoku.js";

const targetClues = { Easy: 42, Medium: 35, Hard: 29 };

function isValidSolution(solution) {
  const expected = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const hasAllDigits = (values) =>
    values.length === 9 &&
    new Set(values).size === 9 &&
    values.every((value) => expected.has(value));
  const rowsValid = solution.every(hasAllDigits);
  const columnsValid = Array.from({ length: 9 }, (_, column) =>
    hasAllDigits(solution.map((row) => row[column])),
  ).every(Boolean);
  const boxesValid = Array.from({ length: 9 }, (_, box) => {
    const values = [];
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        values.push(
          solution[Math.floor(box / 3) * 3 + row][
            (box % 3) * 3 + column
          ],
        );
      }
    }
    return hasAllDigits(values);
  }).every(Boolean);

  return rowsValid && columnsValid && boxesValid;
}

for (const difficulty of Object.keys(targetClues)) {
  test(`generates a valid uniquely solvable ${difficulty.toLowerCase()} puzzle`, () => {
    const puzzle = generatePuzzle(difficulty);
    const clueCount = puzzle.givens.flat().filter(Boolean).length;

    assert.equal(puzzle.difficulty, difficulty);
    assert.equal(clueCount, targetClues[difficulty]);
    assert.equal(isValidSolution(puzzle.solution), true);
    assert.equal(countSolutions(puzzle.givens), 1);
    assert.ok(
      puzzle.givens.every((row, rowIndex) =>
        row.every(
          (value, columnIndex) =>
            value === 0 || value === puzzle.solution[rowIndex][columnIndex],
        ),
      ),
    );
  });
}

test("rejects unknown difficulty levels", () => {
  assert.throws(() => generatePuzzle("Expert"), /Unknown Sudoku difficulty/);
});
