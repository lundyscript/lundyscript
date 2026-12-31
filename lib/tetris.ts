export const TETRIS_W = 10
export const TETRIS_H = 18

export type TetrisBoard = number[][] // 0 empty, >0 filled
export type TetrisPiece = { shape: number[][]; x: number; y: number; id: number }

export type TetrisState = {
  board: TetrisBoard
  piece: TetrisPiece
  next: number
  score: number
  lines: number
  status: "playing" | "paused" | "gameover"
}

const SHAPES: number[][][] = [
  [[1,1,1,1]], // I
  [[1,1],[1,1]], // O
  [[0,1,0],[1,1,1]], // T
  [[0,1,1],[1,1,0]], // S
  [[1,1,0],[0,1,1]], // Z
  [[1,0,0],[1,1,1]], // J
  [[0,0,1],[1,1,1]], // L
]

function cloneBoard(board: TetrisBoard): TetrisBoard {
  return board.map((r) => [...r])
}

export function emptyBoard(): TetrisBoard {
  return Array.from({ length: TETRIS_H }, () => Array(TETRIS_W).fill(0))
}

function rotate(shape: number[][]): number[][] {
  const h = shape.length
  const w = shape[0].length
  const res = Array.from({ length: w }, () => Array(h).fill(0))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) res[x][h - 1 - y] = shape[y][x]
  return res
}

function makePiece(id: number): TetrisPiece {
  const shape = SHAPES[id].map((r) => [...r])
  return { shape, x: Math.floor((TETRIS_W - shape[0].length) / 2), y: 0, id: id + 1 }
}

function randId() { return Math.floor(Math.random() * SHAPES.length) }

export function createTetris(): TetrisState {
  const next = randId()
  return { board: emptyBoard(), piece: makePiece(randId()), next, score: 0, lines: 0, status: "playing" }
}

export function collides(board: TetrisBoard, piece: TetrisPiece, dx = 0, dy = 0, shape = piece.shape): boolean {
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (!shape[y][x]) continue
      const nx = piece.x + x + dx
      const ny = piece.y + y + dy
      if (nx < 0 || nx >= TETRIS_W || ny >= TETRIS_H) return true
      if (ny >= 0 && board[ny][nx]) return true
    }
  }
  return false
}

function merge(board: TetrisBoard, piece: TetrisPiece): TetrisBoard {
  const b = cloneBoard(board)
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (!piece.shape[y][x]) continue
      const ny = piece.y + y
      const nx = piece.x + x
      if (ny >= 0 && ny < TETRIS_H && nx >= 0 && nx < TETRIS_W) b[ny][nx] = piece.id
    }
  }
  return b
}

function clearLines(board: TetrisBoard): { board: TetrisBoard; cleared: number } {
  const remaining = board.filter((row) => row.some((c) => c === 0))
  const cleared = TETRIS_H - remaining.length
  while (remaining.length < TETRIS_H) remaining.unshift(Array(TETRIS_W).fill(0))
  return { board: remaining, cleared }
}

function spawn(state: TetrisState, board: TetrisBoard): TetrisState {
  const piece = makePiece(state.next)
  const next = randId()
  if (collides(board, piece)) return { ...state, board, piece, next, status: "gameover" }
  return { ...state, board, piece, next }
}

export function stepTetris(state: TetrisState): TetrisState {
  if (state.status !== "playing") return state
  if (!collides(state.board, state.piece, 0, 1)) {
    return { ...state, piece: { ...state.piece, y: state.piece.y + 1 } }
  }
  const merged = merge(state.board, state.piece)
  const { board, cleared } = clearLines(merged)
  const score = state.score + (cleared === 0 ? 0 : [0, 100, 300, 500, 800][cleared] || cleared * 200)
  return spawn({ ...state, score, lines: state.lines + cleared }, board)
}

export function moveTetris(state: TetrisState, dx: number): TetrisState {
  if (state.status !== "playing") return state
  if (collides(state.board, state.piece, dx, 0)) return state
  return { ...state, piece: { ...state.piece, x: state.piece.x + dx } }
}

export function rotateTetris(state: TetrisState): TetrisState {
  if (state.status !== "playing") return state
  const shape = rotate(state.piece.shape)
  const kicks = [0, -1, 1, -2, 2]
  for (const k of kicks) {
    if (!collides(state.board, state.piece, k, 0, shape)) {
      return { ...state, piece: { ...state.piece, shape, x: state.piece.x + k } }
    }
  }
  return state
}

export function dropTetris(state: TetrisState): TetrisState {
  if (state.status !== "playing") return state
  let s = state
  while (!collides(s.board, s.piece, 0, 1)) {
    s = { ...s, piece: { ...s.piece, y: s.piece.y + 1 } }
  }
  return stepTetris(s) // lock
}

export function renderTetris(state: TetrisState): string[] {
  const board = cloneBoard(state.board)
  // overlay piece
  const p = state.piece
  for (let y = 0; y < p.shape.length; y++) {
    for (let x = 0; x < p.shape[y].length; x++) {
      if (!p.shape[y][x]) continue
      const ny = p.y + y
      const nx = p.x + x
      if (ny >= 0 && ny < TETRIS_H && nx >= 0 && nx < TETRIS_W) board[ny][nx] = p.id
    }
  }
  return board.map((row) => row.map((c) => (c ? "[]" : " .")).join(""))
}
