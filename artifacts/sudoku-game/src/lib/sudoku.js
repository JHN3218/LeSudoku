const baseGivens = [
  "530070000",
  "600195000",
  "098000060",
  "800060003",
  "400803001",
  "700020006",
  "060000280",
  "000419005",
  "000080079",
].map((row) => [...row].map(Number));

const baseSolution = [
  "534678912",
  "672195348",
  "198342567",
  "859761423",
  "426853791",
  "713924856",
  "961537284",
  "287419635",
  "345286179",
].map((row) => [...row].map(Number));

const transforms = {
  Easy: {
    bandOrder: [1, 2, 0],
    rowOrder: [2, 0, 1],
    stackOrder: [2, 0, 1],
    columnOrder: [1, 2, 0],
    digitMap: [0, 7, 1, 9, 4, 2, 8, 5, 3, 6],
  },
  Medium: {
    bandOrder: [2, 0, 1],
    rowOrder: [1, 0, 2],
    stackOrder: [1, 2, 0],
    columnOrder: [2, 1, 0],
    digitMap: [0, 4, 8, 2, 6, 1, 9, 3, 7, 5],
  },
  Hard: {
    bandOrder: [0, 1, 2],
    rowOrder: [0, 1, 2],
    stackOrder: [0, 1, 2],
    columnOrder: [0, 1, 2],
    digitMap: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  },
};

function addClues(board, solution, amount) {
  const result = board.map((row) => [...row]);
  const emptyCells = [];

  for (let row = 0; row < 9; row += 1) {
    for (let column = 0; column < 9; column += 1) {
      if (result[row][column] === 0) emptyCells.push([row, column]);
    }
  }

  for (let index = 0; index < amount; index += 1) {
    const position = Math.floor(((index + 0.5) * emptyCells.length) / amount);
    const [row, column] = emptyCells[position];
    result[row][column] = solution[row][column];
  }

  return result;
}

function transformBoard(board, transform) {
  const rowIndices = transform.bandOrder.flatMap((band) =>
    transform.rowOrder.map((row) => band * 3 + row),
  );
  const columnIndices = transform.stackOrder.flatMap((stack) =>
    transform.columnOrder.map((column) => stack * 3 + column),
  );

  return rowIndices.map((sourceRow) =>
    columnIndices.map((sourceColumn) => {
      const value = board[sourceRow][sourceColumn];
      return value === 0 ? 0 : transform.digitMap[value];
    }),
  );
}

const puzzleDefinitions = [
  { id: "easy-01", name: "A Gentle Start", difficulty: "Easy", extraClues: 19 },
  { id: "medium-01", name: "Midday Break", difficulty: "Medium", extraClues: 9 },
  { id: "hard-01", name: "The Daily Grid", difficulty: "Hard", extraClues: 0 },
];

export const PUZZLES = puzzleDefinitions.map((definition) => {
  const transform = transforms[definition.difficulty];
  return {
    ...definition,
    givens: transformBoard(
      addClues(baseGivens, baseSolution, definition.extraClues),
      transform,
    ),
    solution: transformBoard(baseSolution, transform),
  };
});

const DIFFICULTY_SETTINGS = {
  Easy: { targetClues: 42, name: "A Gentle Start" },
  Medium: { targetClues: 35, name: "Midday Break" },
  Hard: { targetClues: 29, name: "The Daily Grid" },
};

function shuffled(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function createSolution() {
  const bands = shuffled([0, 1, 2]);
  const rows = bands.flatMap((band) =>
    shuffled([0, 1, 2]).map((row) => band * 3 + row),
  );
  const stacks = shuffled([0, 1, 2]);
  const columns = stacks.flatMap((stack) =>
    shuffled([0, 1, 2]).map((column) => stack * 3 + column),
  );
  const digits = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const pattern = (row, column) => (row * 3 + Math.floor(row / 3) + column) % 9;

  return rows.map((row) =>
    columns.map((column) => digits[pattern(row, column)]),
  );
}

export function countSolutions(board, limit = 2) {
  const rows = Array(9).fill(0);
  const columns = Array(9).fill(0);
  const boxes = Array(9).fill(0);

  for (let row = 0; row < 9; row += 1) {
    for (let column = 0; column < 9; column += 1) {
      const value = board[row][column];
      if (value === 0) continue;
      if (!Number.isInteger(value) || value < 1 || value > 9) return 0;

      const bit = 1 << value;
      const box = Math.floor(row / 3) * 3 + Math.floor(column / 3);
      if (rows[row] & bit || columns[column] & bit || boxes[box] & bit) {
        return 0;
      }
      rows[row] |= bit;
      columns[column] |= bit;
      boxes[box] |= bit;
    }
  }

  function search() {
    let bestRow = -1;
    let bestColumn = -1;
    let bestCandidates = 0;
    let fewestCandidates = 10;

    for (let row = 0; row < 9; row += 1) {
      for (let column = 0; column < 9; column += 1) {
        if (board[row][column] !== 0) continue;
        const box = Math.floor(row / 3) * 3 + Math.floor(column / 3);
        const candidates =
          0x3fe & ~(rows[row] | columns[column] | boxes[box]);
        const candidateCount = candidates.toString(2).replaceAll("0", "").length;
        if (candidateCount === 0) return 0;
        if (candidateCount < fewestCandidates) {
          bestRow = row;
          bestColumn = column;
          bestCandidates = candidates;
          fewestCandidates = candidateCount;
          if (candidateCount === 1) break;
        }
      }
      if (fewestCandidates === 1) break;
    }

    if (bestRow === -1) return 1;

    let solutions = 0;
    const box = Math.floor(bestRow / 3) * 3 + Math.floor(bestColumn / 3);
    for (let value = 1; value <= 9; value += 1) {
      const bit = 1 << value;
      if (!(bestCandidates & bit)) continue;

      board[bestRow][bestColumn] = value;
      rows[bestRow] |= bit;
      columns[bestColumn] |= bit;
      boxes[box] |= bit;
      solutions += search();
      board[bestRow][bestColumn] = 0;
      rows[bestRow] ^= bit;
      columns[bestColumn] ^= bit;
      boxes[box] ^= bit;
      if (solutions >= limit) return solutions;
    }
    return solutions;
  }

  return search();
}

export function generatePuzzle(difficulty) {
  if (!Object.hasOwn(DIFFICULTY_SETTINGS, difficulty)) {
    throw new Error(`Unknown Sudoku difficulty: ${difficulty}`);
  }
  const settings = DIFFICULTY_SETTINGS[difficulty];

  const solution = createSolution();
  const givens = solution.map((row) => [...row]);
  const cells = shuffled(Array.from({ length: 81 }, (_, index) => index));
  let clueCount = 81;

  for (const cell of cells) {
    if (clueCount <= settings.targetClues) break;
    const row = Math.floor(cell / 9);
    const column = cell % 9;
    const value = givens[row][column];
    givens[row][column] = 0;
    if (countSolutions(givens) === 1) {
      clueCount -= 1;
    } else {
      givens[row][column] = value;
    }
  }

  return {
    id: [
      "generated",
      difficulty.toLowerCase(),
      Date.now().toString(36),
      Math.random().toString(36).slice(2, 8),
    ].join("-"),
    name: settings.name,
    difficulty,
    givens,
    solution,
  };
}

export function createBoard(puzzle) {
  return puzzle.givens.map((row) => [...row]);
}

export function findConflicts(board) {
  const conflicts = new Set();

  for (let row = 0; row < 9; row += 1) {
    const positions = new Map();

    for (let column = 0; column < 9; column += 1) {
      const value = board[row][column];
      if (value === 0) continue;
      const cells = positions.get(value) ?? [];
      cells.push(column);
      positions.set(value, cells);
    }

    for (const cells of positions.values()) {
      if (cells.length > 1) {
        cells.forEach((column) => conflicts.add(`${row}-${column}`));
      }
    }
  }

  for (let column = 0; column < 9; column += 1) {
    const positions = new Map();
    for (let row = 0; row < 9; row += 1) {
      const value = board[row][column];
      if (value === 0) continue;
      const cells = positions.get(value) ?? [];
      cells.push(row);
      positions.set(value, cells);
    }

    for (const cells of positions.values()) {
      if (cells.length > 1) {
        cells.forEach((row) => conflicts.add(`${row}-${column}`));
      }
    }
  }

  for (let boxRow = 0; boxRow < 3; boxRow += 1) {
    for (let boxColumn = 0; boxColumn < 3; boxColumn += 1) {
      const positions = new Map();
      for (let rowOffset = 0; rowOffset < 3; rowOffset += 1) {
        for (let columnOffset = 0; columnOffset < 3; columnOffset += 1) {
          const row = boxRow * 3 + rowOffset;
          const column = boxColumn * 3 + columnOffset;
          const value = board[row][column];
          if (value === 0) continue;
          const cells = positions.get(value) ?? [];
          cells.push([row, column]);
          positions.set(value, cells);
        }
      }

      for (const cells of positions.values()) {
        if (cells.length > 1) {
          cells.forEach(([row, column]) =>
            conflicts.add(`${row}-${column}`),
          );
        }
      }
    }
  }

  return conflicts;
}

export function isSolved(board, puzzle) {
  return board.every((row, rowIndex) =>
    row.every(
      (value, columnIndex) =>
        value === puzzle.solution[rowIndex][columnIndex],
    ),
  );
}
