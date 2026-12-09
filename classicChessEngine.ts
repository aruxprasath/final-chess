export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';

export interface ChessPiece {
  type: PieceType;
  color: PieceColor;
  hasMoved?: boolean;
}

export type BoardGrid = (ChessPiece | null)[][];

export interface ChessMove {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  piece: ChessPiece;
  captured?: ChessPiece | null;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastle?: 'kingside' | 'queenside';
  san?: string;
}

export interface GameSnapshot {
  board: BoardGrid;
  turn: PieceColor;
  enPassantTarget: { r: number; c: number } | null;
  capturedByWhite: ChessPiece[];
  capturedByBlack: ChessPiece[];
  lastMove: ChessMove | null;
  status: 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw';
  winner: PieceColor | 'draw' | null;
}

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PST_PAWN = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const PST_KNIGHT = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

const PST_BISHOP = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];

const PST_ROOK = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  5,  5,  0,  0,  0]
];

const PST_QUEEN = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,  0,  5,  5,  5,  5,  0, -5],
  [0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20]
];

const PST_KING = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20, 20,  0,  0,  0,  0, 20, 20],
  [20, 30, 10,  0,  0, 10, 30, 20]
];

export function createInitialBoard(): BoardGrid {
  const board: BoardGrid = Array.from({ length: 8 }, () => Array(8).fill(null));
  const backRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: backRank[c], color: 'b', hasMoved: false };
    board[1][c] = { type: 'p', color: 'b', hasMoved: false };
    board[6][c] = { type: 'p', color: 'w', hasMoved: false };
    board[7][c] = { type: backRank[c], color: 'w', hasMoved: false };
  }
  return board;
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function findKing(board: BoardGrid, color: PieceColor): { r: number; c: number } | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') {
        return { r, c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: BoardGrid,
  targetR: number,
  targetC: number,
  byColor: PieceColor
): boolean {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? -1 : 1;
  const pawnStartR = targetR - pawnDir;
  for (const dc of [-1, 1]) {
    const pc = targetC + dc;
    if (inBounds(pawnStartR, pc)) {
      const p = board[pawnStartR][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knight attacks
  const knightJumps = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightJumps) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = targetR + dr;
      const nc = targetC + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal sliders (Rook / Queen)
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Diagonal sliders (Bishop / Queen)
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isInCheck(board: BoardGrid, color: PieceColor): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const enemy: PieceColor = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, kingPos.r, kingPos.c, enemy);
}

export function generatePseudoMovesForSquare(
  board: BoardGrid,
  r: number,
  c: number,
  enPassantTarget: { r: number; c: number } | null
): ChessMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: ChessMove[] = [];
  const { color, type } = piece;
  const enemy: PieceColor = color === 'w' ? 'b' : 'w';

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRank = color === 'w' ? 6 : 1;
    const promoRank = color === 'w' ? 0 : 7;
    const nextR = r + dir;

    if (inBounds(nextR, c) && !board[nextR][c]) {
      if (nextR === promoRank) {
        for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
          moves.push({ fromR: r, fromC: c, toR: nextR, toC: c, piece, promotion: promo });
        }
      } else {
        moves.push({ fromR: r, fromC: c, toR: nextR, toC: c, piece });
        const doubleR = r + dir * 2;
        if (r === startRank && inBounds(doubleR, c) && !board[doubleR][c]) {
          moves.push({ fromR: r, fromC: c, toR: doubleR, toC: c, piece });
        }
      }
    }

    for (const dc of [-1, 1]) {
      const capC = c + dc;
      if (!inBounds(nextR, capC)) continue;
      const target = board[nextR][capC];
      if (target && target.color === enemy) {
        if (nextR === promoRank) {
          for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
            moves.push({
              fromR: r,
              fromC: c,
              toR: nextR,
              toC: capC,
              piece,
              captured: target,
              promotion: promo,
            });
          }
        } else {
          moves.push({ fromR: r, fromC: c, toR: nextR, toC: capC, piece, captured: target });
        }
      } else if (
        enPassantTarget &&
        enPassantTarget.r === nextR &&
        enPassantTarget.c === capC
      ) {
        const epCaptured = board[r][capC];
        moves.push({
          fromR: r,
          fromC: c,
          toR: nextR,
          toC: capC,
          piece,
          captured: epCaptured || { type: 'p', color: enemy },
          isEnPassant: true,
        });
      }
    }
  } else if (type === 'n') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.color === enemy) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece, captured: target });
      }
    }
  } else if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece, captured: target });
        }
      }
    }

    // Castling
    if (!piece.hasMoved && !isInCheck(board, color)) {
      const homeRow = color === 'w' ? 7 : 0;
      if (r === homeRow && c === 4) {
        // Kingside
        const ksRook = board[homeRow][7];
        if (
          ksRook &&
          ksRook.type === 'r' &&
          ksRook.color === color &&
          !ksRook.hasMoved &&
          !board[homeRow][5] &&
          !board[homeRow][6] &&
          !isSquareAttacked(board, homeRow, 5, enemy) &&
          !isSquareAttacked(board, homeRow, 6, enemy)
        ) {
          moves.push({
            fromR: r,
            fromC: c,
            toR: homeRow,
            toC: 6,
            piece,
            isCastle: 'kingside',
          });
        }
        // Queenside
        const qsRook = board[homeRow][0];
        if (
          qsRook &&
          qsRook.type === 'r' &&
          qsRook.color === color &&
          !qsRook.hasMoved &&
          !board[homeRow][1] &&
          !board[homeRow][2] &&
          !board[homeRow][3] &&
          !isSquareAttacked(board, homeRow, 3, enemy) &&
          !isSquareAttacked(board, homeRow, 2, enemy)
        ) {
          moves.push({
            fromR: r,
            fromC: c,
            toR: homeRow,
            toC: 2,
            piece,
            isCastle: 'queenside',
          });
        }
      }
    }
  } else {
    const dirs: number[][] = [];
    if (type === 'r' || type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    if (type === 'b' || type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);

    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece });
        } else {
          if (target.color === enemy) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece, captured: target });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }

  return moves;
}

export function applyMoveToBoard(
  board: BoardGrid,
  move: ChessMove
): { nextBoard: BoardGrid; nextEnPassant: { r: number; c: number } | null } {
  const nextBoard = cloneBoard(board);
  const movingPiece: ChessPiece = {
    ...move.piece,
    type: move.promotion || move.piece.type,
    hasMoved: true,
  };

  nextBoard[move.fromR][move.fromC] = null;

  if (move.isEnPassant) {
    nextBoard[move.fromR][move.toC] = null;
  }

  if (move.isCastle === 'kingside') {
    const rook = nextBoard[move.fromR][7];
    if (rook) {
      nextBoard[move.fromR][5] = { ...rook, hasMoved: true };
      nextBoard[move.fromR][7] = null;
    }
  } else if (move.isCastle === 'queenside') {
    const rook = nextBoard[move.fromR][0];
    if (rook) {
      nextBoard[move.fromR][3] = { ...rook, hasMoved: true };
      nextBoard[move.fromR][0] = null;
    }
  }

  nextBoard[move.toR][move.toC] = movingPiece;

  let nextEnPassant: { r: number; c: number } | null = null;
  if (move.piece.type === 'p' && Math.abs(move.toR - move.fromR) === 2) {
    nextEnPassant = { r: (move.fromR + move.toR) / 2, c: move.fromC };
  }

  return { nextBoard, nextEnPassant };
}

export function getLegalMovesForSquare(
  board: BoardGrid,
  r: number,
  c: number,
  enPassantTarget: { r: number; c: number } | null
): ChessMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const pseudo = generatePseudoMovesForSquare(board, r, c, enPassantTarget);
  return pseudo.filter((mv) => {
    const { nextBoard } = applyMoveToBoard(board, mv);
    return !isInCheck(nextBoard, piece.color);
  });
}

export function getAllLegalMoves(
  board: BoardGrid,
  color: PieceColor,
  enPassantTarget: { r: number; c: number } | null
): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color) {
        all.push(...getLegalMovesForSquare(board, r, c, enPassantTarget));
      }
    }
  }
  return all;
}

export function squareToAlgebraic(r: number, c: number): string {
  const file = String.fromCharCode(97 + c);
  const rank = String(8 - r);
  return `${file}${rank}`;
}

export function formatMoveSAN(
  board: BoardGrid,
  move: ChessMove,
  nextBoard: BoardGrid,
  nextTurn: PieceColor,
  nextEnPassant: { r: number; c: number } | null
): string {
  let san = '';
  if (move.isCastle === 'kingside') {
    san = 'O-O';
  } else if (move.isCastle === 'queenside') {
    san = 'O-O-O';
  } else {
    const pt = move.piece.type;
    const dest = squareToAlgebraic(move.toR, move.toC);
    const isCap = Boolean(move.captured || move.isEnPassant);
    if (pt === 'p') {
      if (isCap) {
        san = `${String.fromCharCode(97 + move.fromC)}x${dest}`;
      } else {
        san = dest;
      }
      if (move.promotion) {
        san += `=${move.promotion.toUpperCase()}`;
      }
    } else {
      san = `${pt.toUpperCase()}${isCap ? 'x' : ''}${dest}`;
    }
  }

  const oppInCheck = isInCheck(nextBoard, nextTurn);
  if (oppInCheck) {
    const oppMoves = getAllLegalMoves(nextBoard, nextTurn, nextEnPassant);
    san += oppMoves.length === 0 ? '#' : '+';
  }
  return san;
}

export function isInsufficientMaterial(board: BoardGrid): boolean {
  const pieces: ChessPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]) pieces.push(board[r][c]!);
    }
  }
  if (pieces.length === 2) return true; // K vs K
  if (pieces.length === 3) {
    const minor = pieces.find((p) => p.type === 'n' || p.type === 'b');
    if (minor) return true; // K+N vs K or K+B vs K
  }
  return false;
}

function getPositionalBonus(piece: ChessPiece, r: number, c: number): number {
  const rowIdx = piece.color === 'w' ? r : 7 - r;
  switch (piece.type) {
    case 'p':
      return PST_PAWN[rowIdx][c];
    case 'n':
      return PST_KNIGHT[rowIdx][c];
    case 'b':
      return PST_BISHOP[rowIdx][c];
    case 'r':
      return PST_ROOK[rowIdx][c];
    case 'q':
      return PST_QUEEN[rowIdx][c];
    case 'k':
      return PST_KING[rowIdx][c];
  }
}

export function evaluateBoard(board: BoardGrid): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[p.type] + getPositionalBonus(p, r, c);
      score += p.color === 'w' ? val : -val;
    }
  }
  return score;
}

export function chooseAIMove(
  board: BoardGrid,
  aiColor: PieceColor,
  enPassantTarget: { r: number; c: number } | null,
  difficulty: 'easy' | 'medium' | 'hard' = 'medium'
): ChessMove | null {
  const legalMoves = getAllLegalMoves(board, aiColor, enPassantTarget);
  if (legalMoves.length === 0) return null;

  // Prefer Queen promotions for AI
  const filteredMoves = legalMoves.filter((m) => !m.promotion || m.promotion === 'q');
  const candidates = filteredMoves.length > 0 ? filteredMoves : legalMoves;

  if (difficulty === 'easy' && Math.random() < 0.35) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  const maxDepth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;

  // Order moves: captures and promotions first for better alpha-beta pruning
  const scoreMoveOrder = (m: ChessMove) => {
    let s = 0;
    if (m.captured) s += 10 * PIECE_VALUES[m.captured.type] - PIECE_VALUES[m.piece.type] / 10;
    if (m.promotion) s += 800;
    if (m.isCastle) s += 60;
    return s;
  };

  candidates.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  const minimax = (
    currBoard: BoardGrid,
    currEP: { r: number; c: number } | null,
    depth: number,
    alpha: number,
    beta: number,
    maximizingWhite: boolean
  ): number => {
    const turnColor: PieceColor = maximizingWhite ? 'w' : 'b';
    const moves = getAllLegalMoves(currBoard, turnColor, currEP).filter(
      (m) => !m.promotion || m.promotion === 'q'
    );

    if (moves.length === 0) {
      if (isInCheck(currBoard, turnColor)) {
        return maximizingWhite ? -99999 - depth * 100 : 99999 + depth * 100;
      }
      return 0; // Stalemate
    }

    if (depth === 0) {
      return evaluateBoard(currBoard);
    }

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    if (maximizingWhite) {
      let maxEval = -Infinity;
      for (const mv of moves) {
        const { nextBoard, nextEnPassant } = applyMoveToBoard(currBoard, mv);
        const ev = minimax(nextBoard, nextEnPassant, depth - 1, alpha, beta, false);
        if (ev > maxEval) maxEval = ev;
        if (ev > alpha) alpha = ev;
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const mv of moves) {
        const { nextBoard, nextEnPassant } = applyMoveToBoard(currBoard, mv);
        const ev = minimax(nextBoard, nextEnPassant, depth - 1, alpha, beta, true);
        if (ev < minEval) minEval = ev;
        if (ev < beta) beta = ev;
        if (beta <= alpha) break;
      }
      return minEval;
    }
  };

  const isMax = aiColor === 'w';
  let bestMove = candidates[0];
  let bestValue = isMax ? -Infinity : Infinity;

  for (const mv of candidates) {
    const { nextBoard, nextEnPassant } = applyMoveToBoard(board, mv);
    const jitter = (Math.random() - 0.5) * (difficulty === 'hard' ? 4 : 12);
    const val =
      minimax(nextBoard, nextEnPassant, maxDepth - 1, -Infinity, Infinity, !isMax) + jitter;

    if (isMax ? val > bestValue : val < bestValue) {
      bestValue = val;
      bestMove = mv;
    }
  }

  return bestMove;
}
