import { BoardCoord, ChessPiece, Move, PieceColor, PieceType } from '../types/chess';

export class ChessEngine {
  public board: (ChessPiece | null)[][];
  public turn: PieceColor;
  public castlingRights: {
    w: { kingside: boolean; queenside: boolean };
    b: { kingside: boolean; queenside: boolean };
  };
  public enPassantSquare: BoardCoord | null;
  public halfMoveClock: number;
  public fullMoveNumber: number;
  public moveHistory: Move[];
  public gameState: 'active' | 'check' | 'checkmate' | 'stalemate' | 'draw_material' | 'draw_50moves';
  public winner: PieceColor | 'draw' | null;

  constructor() {
    this.board = this.createInitialBoard();
    this.turn = 'w';
    this.castlingRights = {
      w: { kingside: true, queenside: true },
      b: { kingside: true, queenside: true },
    };
    this.enPassantSquare = null;
    this.halfMoveClock = 0;
    this.fullMoveNumber = 1;
    this.moveHistory = [];
    this.gameState = 'active';
    this.winner = null;
  }

  public reset() {
    this.board = this.createInitialBoard();
    this.turn = 'w';
    this.castlingRights = {
      w: { kingside: true, queenside: true },
      b: { kingside: true, queenside: true },
    };
    this.enPassantSquare = null;
    this.halfMoveClock = 0;
    this.fullMoveNumber = 1;
    this.moveHistory = [];
    this.gameState = 'active';
    this.winner = null;
  }

  private createInitialBoard(): (ChessPiece | null)[][] {
    const b: (ChessPiece | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));

    // Black major pieces (Row 0)
    const backRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    for (let c = 0; c < 8; c++) {
      b[0][c] = { type: backRank[c], color: 'b', id: `b_${backRank[c]}_${c}` };
      b[1][c] = { type: 'p', color: 'b', id: `b_p_${c}` };
      b[6][c] = { type: 'p', color: 'w', id: `w_p_${c}` };
      b[7][c] = { type: backRank[c], color: 'w', id: `w_${backRank[c]}_${c}` };
    }
    return b;
  }

  public getPieceAt(r: number, c: number): ChessPiece | null {
    if (r < 0 || r > 7 || c < 0 || c > 7) return null;
    return this.board[r][c];
  }

  public clone(): ChessEngine {
    const next = new ChessEngine();
    next.board = this.board.map(row => row.map(cell => cell ? { ...cell } : null));
    next.turn = this.turn;
    next.castlingRights = {
      w: { ...this.castlingRights.w },
      b: { ...this.castlingRights.b },
    };
    next.enPassantSquare = this.enPassantSquare ? { ...this.enPassantSquare } : null;
    next.halfMoveClock = this.halfMoveClock;
    next.fullMoveNumber = this.fullMoveNumber;
    next.moveHistory = [...this.moveHistory];
    next.gameState = this.gameState;
    next.winner = this.winner;
    return next;
  }

  // Find King coordinates for a specific color
  public findKing(color: PieceColor): BoardCoord {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.type === 'k' && p.color === color) {
          return { row: r, col: c };
        }
      }
    }
    return { row: color === 'w' ? 7 : 0, col: 4 };
  }

  // Check if a square is under attack by the opponent color
  public isSquareAttacked(target: BoardCoord, attackerColor: PieceColor): boolean {
    const { row: tr, col: tc } = target;

    // 1. Pawn attacks
    const pawnRow = attackerColor === 'w' ? tr + 1 : tr - 1;
    if (pawnRow >= 0 && pawnRow < 8) {
      if (tc - 1 >= 0) {
        const p = this.board[pawnRow][tc - 1];
        if (p && p.type === 'p' && p.color === attackerColor) return true;
      }
      if (tc + 1 < 8) {
        const p = this.board[pawnRow][tc + 1];
        if (p && p.type === 'p' && p.color === attackerColor) return true;
      }
    }

    // 2. Knight attacks
    const knightOffsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    for (const [dr, dc] of knightOffsets) {
      const nr = tr + dr, nc = tc + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = this.board[nr][nc];
        if (p && p.type === 'n' && p.color === attackerColor) return true;
      }
    }

    // 3. Straight lines (Rook & Queen)
    const straightDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of straightDirs) {
      let step = 1;
      while (true) {
        const nr = tr + dr * step, nc = tc + dc * step;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) break;
        const p = this.board[nr][nc];
        if (p) {
          if (p.color === attackerColor && (p.type === 'r' || p.type === 'q')) return true;
          break;
        }
        step++;
      }
    }

    // 4. Diagonal lines (Bishop & Queen)
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let step = 1;
      while (true) {
        const nr = tr + dr * step, nc = tc + dc * step;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) break;
        const p = this.board[nr][nc];
        if (p) {
          if (p.color === attackerColor && (p.type === 'b' || p.type === 'q')) return true;
          break;
        }
        step++;
      }
    }

    // 5. King adjacent
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = tr + dr, nc = tc + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const p = this.board[nr][nc];
          if (p && p.type === 'k' && p.color === attackerColor) return true;
        }
      }
    }

    return false;
  }

  public isKingInCheck(color: PieceColor): boolean {
    const kingPos = this.findKing(color);
    const opponent = color === 'w' ? 'b' : 'w';
    return this.isSquareAttacked(kingPos, opponent);
  }

  // Generate pseudo-legal moves for a piece at (r, c)
  public getPseudoMoves(r: number, c: number): Move[] {
    const piece = this.board[r][c];
    if (!piece) return [];
    const moves: Move[] = [];
    const opp = piece.color === 'w' ? 'b' : 'w';

    const addMove = (toR: number, toC: number, extra: Partial<Move> = {}) => {
      const destPiece = this.board[toR][toC];
      moves.push({
        from: { row: r, col: c },
        to: { row: toR, col: toC },
        piece: piece.type,
        color: piece.color,
        captured: destPiece ? destPiece.type : extra.captured,
        notation: '',
        ...extra
      });
    };

    if (piece.type === 'p') {
      const dir = piece.color === 'w' ? -1 : 1;
      const startRow = piece.color === 'w' ? 6 : 1;
      const promoRow = piece.color === 'w' ? 0 : 7;

      // 1 square forward
      const f1R = r + dir;
      if (f1R >= 0 && f1R < 8 && !this.board[f1R][c]) {
        if (f1R === promoRow) {
          ['q', 'r', 'b', 'n'].forEach(pt => addMove(f1R, c, { promotion: pt as PieceType }));
        } else {
          addMove(f1R, c);
          // 2 squares forward
          const f2R = r + dir * 2;
          if (r === startRow && !this.board[f2R][c]) {
            addMove(f2R, c);
          }
        }
      }

      // Captures
      for (const dc of [-1, 1]) {
        const cc = c + dc;
        if (cc >= 0 && cc < 8 && f1R >= 0 && f1R < 8) {
          const target = this.board[f1R][cc];
          if (target && target.color === opp) {
            if (f1R === promoRow) {
              ['q', 'r', 'b', 'n'].forEach(pt => addMove(f1R, cc, { promotion: pt as PieceType, captured: target.type }));
            } else {
              addMove(f1R, cc);
            }
          }
          // En passant
          if (this.enPassantSquare && this.enPassantSquare.row === f1R && this.enPassantSquare.col === cc) {
            addMove(f1R, cc, { isEnPassant: true, captured: 'p' });
          }
        }
      }
    } else if (piece.type === 'n') {
      const offsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      for (const [dr, dc] of offsets) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const dest = this.board[nr][nc];
          if (!dest || dest.color === opp) {
            addMove(nr, nc);
          }
        }
      }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const dirs: number[][] = [];
      if (piece.type === 'b' || piece.type === 'q') {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      if (piece.type === 'r' || piece.type === 'q') {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }
      for (const [dr, dc] of dirs) {
        let step = 1;
        while (true) {
          const nr = r + dr * step, nc = c + dc * step;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) break;
          const dest = this.board[nr][nc];
          if (!dest) {
            addMove(nr, nc);
          } else {
            if (dest.color === opp) addMove(nr, nc);
            break;
          }
          step++;
        }
      }
    } else if (piece.type === 'k') {
      // 1 square all directions
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const dest = this.board[nr][nc];
            if (!dest || dest.color === opp) addMove(nr, nc);
          }
        }
      }

      // Castling
      const row = piece.color === 'w' ? 7 : 0;
      if (r === row && c === 4 && !this.isKingInCheck(piece.color)) {
        const rights = this.castlingRights[piece.color];
        // Kingside (O-O)
        if (rights.kingside && !this.board[row][5] && !this.board[row][6]) {
          if (!this.isSquareAttacked({ row, col: 5 }, opp) && !this.isSquareAttacked({ row, col: 6 }, opp)) {
            addMove(row, 6, { isCastling: 'kingside' });
          }
        }
        // Queenside (O-O-O)
        if (rights.queenside && !this.board[row][3] && !this.board[row][2] && !this.board[row][1]) {
          if (!this.isSquareAttacked({ row, col: 3 }, opp) && !this.isSquareAttacked({ row, col: 2 }, opp)) {
            addMove(row, 2, { isCastling: 'queenside' });
          }
        }
      }
    }

    return moves;
  }

  // Get strictly legal moves that do not leave the King in check
  public getLegalMoves(r: number, c: number): Move[] {
    const piece = this.board[r][c];
    if (!piece || piece.color !== this.turn) return [];
    const pseudos = this.getPseudoMoves(r, c);
    const legals: Move[] = [];

    for (const move of pseudos) {
      const sim = this.clone();
      sim.applyMoveInternal(move);
      if (!sim.isKingInCheck(piece.color)) {
        // Generate algebraic notation
        move.notation = this.formatMoveNotation(move, sim);
        legals.push(move);
      }
    }
    return legals;
  }

  public getAllLegalMoves(color: PieceColor = this.turn): Move[] {
    const moves: Move[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color === color) {
          const valid = this.getLegalMoves(r, c);
          moves.push(...valid);
        }
      }
    }
    return moves;
  }

  private applyMoveInternal(move: Move) {
    const { from, to, piece, color, promotion, isCastling, isEnPassant } = move;

    // Move piece
    const movedPiece = this.board[from.row][from.col];
    this.board[from.row][from.col] = null;

    if (promotion) {
      this.board[to.row][to.col] = {
        type: promotion,
        color,
        id: `${color}_${promotion}_${Date.now()}`
      };
    } else {
      this.board[to.row][to.col] = movedPiece;
    }

    // En passant capture
    if (isEnPassant) {
      const capRow = color === 'w' ? to.row + 1 : to.row - 1;
      this.board[capRow][to.col] = null;
    }

    // Castling rook movement
    if (isCastling === 'kingside') {
      const rook = this.board[from.row][7];
      this.board[from.row][7] = null;
      this.board[from.row][5] = rook;
    } else if (isCastling === 'queenside') {
      const rook = this.board[from.row][0];
      this.board[from.row][0] = null;
      this.board[from.row][3] = rook;
    }

    // Update castling rights
    if (piece === 'k') {
      this.castlingRights[color].kingside = false;
      this.castlingRights[color].queenside = false;
    } else if (piece === 'r') {
      if (from.row === (color === 'w' ? 7 : 0)) {
        if (from.col === 0) this.castlingRights[color].queenside = false;
        if (from.col === 7) this.castlingRights[color].kingside = false;
      }
    }

    // En passant state
    if (piece === 'p' && Math.abs(to.row - from.row) === 2) {
      this.enPassantSquare = { row: (from.row + to.row) / 2, col: from.col };
    } else {
      this.enPassantSquare = null;
    }

    // Halfmove clock (pawn move or capture resets)
    if (piece === 'p' || move.captured) {
      this.halfMoveClock = 0;
    } else {
      this.halfMoveClock++;
    }

    if (color === 'b') {
      this.fullMoveNumber++;
    }
    this.turn = color === 'w' ? 'b' : 'w';
  }

  public makeMove(fromR: number, fromC: number, toR: number, toC: number, promo: PieceType = 'q'): Move | null {
    const validMoves = this.getLegalMoves(fromR, fromC);
    const chosen = validMoves.find(m => m.to.row === toR && m.to.col === toC && (!m.promotion || m.promotion === promo));
    if (!chosen) return null;

    this.applyMoveInternal(chosen);
    this.moveHistory.push(chosen);

    // Update game status
    const oppMoves = this.getAllLegalMoves(this.turn);
    const inCheck = this.isKingInCheck(this.turn);

    if (oppMoves.length === 0) {
      if (inCheck) {
        this.gameState = 'checkmate';
        this.winner = chosen.color;
        chosen.isCheckmate = true;
        chosen.notation += '#';
      } else {
        this.gameState = 'stalemate';
        this.winner = 'draw';
      }
    } else if (inCheck) {
      this.gameState = 'check';
      chosen.isCheck = true;
      chosen.notation += '+';
    } else if (this.halfMoveClock >= 100) {
      this.gameState = 'draw_50moves';
      this.winner = 'draw';
    } else if (this.isInsufficientMaterial()) {
      this.gameState = 'draw_material';
      this.winner = 'draw';
    } else {
      this.gameState = 'active';
    }

    return chosen;
  }

  private isInsufficientMaterial(): boolean {
    const pieces: ChessPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p) pieces.push(p);
      }
    }
    if (pieces.length === 2) return true; // Just two Kings
    if (pieces.length === 3) {
      const nonKing = pieces.find(p => p.type !== 'k');
      if (nonKing && (nonKing.type === 'b' || nonKing.type === 'n')) return true; // K+B vs K or K+N vs K
    }
    return false;
  }

  private formatMoveNotation(move: Move, nextSim: ChessEngine): string {
    if (move.isCastling === 'kingside') return 'O-O';
    if (move.isCastling === 'queenside') return 'O-O-O';

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

    let notation = '';
    if (move.piece !== 'p') {
      notation += move.piece.toUpperCase();
    } else if (move.captured) {
      notation += files[move.from.col];
    }

    if (move.captured) notation += 'x';
    notation += files[move.to.col] + ranks[move.to.row];

    if (move.promotion) {
      notation += '=' + move.promotion.toUpperCase();
    }

    if (nextSim.isKingInCheck(nextSim.turn)) {
      if (nextSim.getAllLegalMoves(nextSim.turn).length === 0) {
        notation += '#';
      } else {
        notation += '+';
      }
    }

    return notation;
  }

  public getCapturedMaterial(): { whiteAdvantage: number; capturedByWhite: PieceType[]; capturedByBlack: PieceType[] } {
    const pieceValues: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const startingCounts: Record<PieceColor, Record<PieceType, number>> = {
      w: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
      b: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
    };

    const currentCounts: Record<PieceColor, Record<PieceType, number>> = {
      w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
      b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    };

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p) currentCounts[p.color][p.type]++;
      }
    }

    const capturedByWhite: PieceType[] = [];
    const capturedByBlack: PieceType[] = [];
    let whiteScore = 0;
    let blackScore = 0;

    (['p', 'n', 'b', 'r', 'q'] as PieceType[]).forEach(t => {
      const lostByBlack = startingCounts.b[t] - currentCounts.b[t];
      for (let i = 0; i < lostByBlack; i++) capturedByWhite.push(t);

      const lostByWhite = startingCounts.w[t] - currentCounts.w[t];
      for (let i = 0; i < lostByWhite; i++) capturedByBlack.push(t);

      whiteScore += currentCounts.w[t] * pieceValues[t];
      blackScore += currentCounts.b[t] * pieceValues[t];
    });

    return {
      whiteAdvantage: whiteScore - blackScore,
      capturedByWhite,
      capturedByBlack
    };
  }

  public undo(): boolean {
    if (this.moveHistory.length === 0) return false;
    const history = [...this.moveHistory];
    history.pop();
    this.reset();
    for (const m of history) {
      this.makeMove(m.from.row, m.from.col, m.to.row, m.to.col, m.promotion);
    }
    return true;
  }
}
