import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMoveToBoard,
  BoardGrid,
  ChessMove,
  ChessPiece,
  chooseAIMove,
  cloneBoard,
  createInitialBoard,
  findKing,
  formatMoveSAN,
  getAllLegalMoves,
  getLegalMovesForSquare,
  isInCheck,
  isInsufficientMaterial,
  PIECE_VALUES,
  PieceColor,
  PieceType,
} from './classicChessEngine';

export type AppGameMode = 'all-games' | 'chess-game' | 'visual-chess';

interface ClassicChessGameProps {
  onSelectMode: (mode: AppGameMode) => void;
}

type BoardThemeKey = 'wood' | 'tournament' | 'obsidian' | 'marble';

const BOARD_THEMES: Record<
  BoardThemeKey,
  { name: string; light: string; dark: string; border: string; coordLight: string; coordDark: string }
> = {
  wood: {
    name: 'Classic Walnut',
    light: '#f0d9b5',
    dark: '#b58863',
    border: '#3d2817',
    coordLight: '#8c6239',
    coordDark: '#f0d9b5',
  },
  tournament: {
    name: 'Tournament Green',
    light: '#eeeed2',
    dark: '#769656',
    border: '#263820',
    coordLight: '#5c7841',
    coordDark: '#eeeed2',
  },
  obsidian: {
    name: 'Sanctum Gold',
    light: '#d8cfc0',
    dark: '#384152',
    border: '#161b26',
    coordLight: '#384152',
    coordDark: '#d4af37',
  },
  marble: {
    name: 'Royal Alabaster',
    light: '#e8ecf2',
    dark: '#6f839c',
    border: '#222b38',
    coordLight: '#4e6178',
    coordDark: '#e8ecf2',
  },
};

export function renderChessPieceSVG(type: PieceType, color: PieceColor, size = '100%') {
  const isWhite = color === 'w';
  const fill = isWhite ? '#fcfaf2' : '#1e222d';
  const stroke = isWhite ? '#22252e' : '#d4af37';
  const innerStroke = isWhite ? '#555b6e' : '#f5d76e';

  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" width={size} height={size} className="chess-svg-piece">
          <path
            d="M 22.5,9 C 19.5,9 17,11.5 17,14.5 C 17,16.8 18.4,18.7 20.4,19.5 C 17.5,21.2 15.5,24.5 15.5,29 L 29.5,29 C 29.5,24.5 27.5,21.2 24.6,19.5 C 26.6,18.7 28,16.8 28,14.5 C 28,11.5 25.5,9 22.5,9 z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <path
            d="M 12.5,37 L 32.5,37 C 32.5,33.5 30,31 27,31 L 18,31 C 15,31 12.5,33.5 12.5,37 z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </svg>
      );
    case 'r':
      return (
        <svg viewBox="0 0 45 45" width={size} height={size} className="chess-svg-piece">
          <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z" />
            <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z" />
            <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" />
            <path d="M 34,14 L 31,17 L 14,17 L 11,14" />
            <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17" />
            <path d="M 14,29.5 L 12,32 L 33,32 L 31,29.5" />
          </g>
        </svg>
      );
    case 'n':
      return (
        <svg viewBox="0 0 45 45" width={size} height={size} className="chess-svg-piece">
          <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
            <circle cx="15.5" cy="14.5" r="1.2" fill={innerStroke} stroke="none" />
          </g>
        </svg>
      );
    case 'b':
      return (
        <svg viewBox="0 0 45 45" width={size} height={size} className="chess-svg-piece">
          <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 z" />
            <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z" />
            <circle cx="22.5" cy="8" r="2.2" />
            <path d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18" stroke={innerStroke} strokeWidth="1.6" />
          </g>
        </svg>
      );
    case 'q':
      return (
        <svg viewBox="0 0 45 45" width={size} height={size} className="chess-svg-piece">
          <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 z" />
            <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 11,36 11,36 C 9.5,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z" />
            <circle cx="6" cy="12" r="1.8" />
            <circle cx="14" cy="9" r="1.8" />
            <circle cx="22.5" cy="8" r="1.8" />
            <circle cx="31" cy="9" r="1.8" />
            <circle cx="39" cy="12" r="1.8" />
          </g>
        </svg>
      );
    case 'k':
      return (
        <svg viewBox="0 0 45 45" width={size} height={size} className="chess-svg-piece">
          <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 22.5,11.63 L 22.5,6" />
            <path d="M 20,8 L 25,8" />
            <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" />
            <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 z" />
            <path d="M 11.5,30 C 17,27 27,27 32.5,30" stroke={innerStroke} strokeWidth="1.5" />
            <path d="M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5" stroke={innerStroke} strokeWidth="1.5" />
          </g>
        </svg>
      );
  }
}

interface HistoryEntry {
  board: BoardGrid;
  turn: PieceColor;
  enPassantTarget: { r: number; c: number } | null;
  capturedByWhite: ChessPiece[];
  capturedByBlack: ChessPiece[];
  lastMove: ChessMove | null;
  sanList: string[];
}

export default function ClassicChessGame({ onSelectMode }: ClassicChessGameProps) {
  const [board, setBoard] = useState<BoardGrid>(() => createInitialBoard());
  const [turn, setTurn] = useState<PieceColor>('w');
  const [enPassantTarget, setEnPassantTarget] = useState<{ r: number; c: number } | null>(null);
  const [selectedSq, setSelectedSq] = useState<{ r: number; c: number } | null>(null);
  const [lastMove, setLastMove] = useState<ChessMove | null>(null);
  const [hintMove, setHintMove] = useState<ChessMove | null>(null);
  const [capturedByWhite, setCapturedByWhite] = useState<ChessPiece[]>([]);
  const [capturedByBlack, setCapturedByBlack] = useState<ChessPiece[]>([]);
  const [sanList, setSanList] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const [vsAI, setVsAI] = useState<boolean>(true);
  const [playerColor, setPlayerColor] = useState<PieceColor>('w');
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [flipped, setFlipped] = useState<boolean>(false);
  const [theme, setTheme] = useState<BoardThemeKey>('wood');
  const [pendingPromotion, setPendingPromotion] = useState<{
    fromR: number;
    fromC: number;
    toR: number;
    toC: number;
  } | null>(null);

  // Timers (in seconds, 10 minutes default)
  const [whiteTime, setWhiteTime] = useState<number>(600);
  const [blackTime, setBlackTime] = useState<number>(600);
  const [clockEnabled, setClockEnabled] = useState<boolean>(true);

  const aiTimeoutRef = useRef<number | null>(null);
  const moveListEndRef = useRef<HTMLDivElement | null>(null);

  const inCheckCurrent = useMemo(() => isInCheck(board, turn), [board, turn]);
  const allLegalMoves = useMemo(
    () => getAllLegalMoves(board, turn, enPassantTarget),
    [board, turn, enPassantTarget]
  );

  const gameState = useMemo(() => {
    if (whiteTime <= 0) return { status: 'timeout' as const, winner: 'b' as PieceColor };
    if (blackTime <= 0) return { status: 'timeout' as const, winner: 'w' as PieceColor };
    if (allLegalMoves.length === 0) {
      if (inCheckCurrent) {
        return { status: 'checkmate' as const, winner: (turn === 'w' ? 'b' : 'w') as PieceColor };
      }
      return { status: 'stalemate' as const, winner: 'draw' as const };
    }
    if (isInsufficientMaterial(board)) {
      return { status: 'draw' as const, winner: 'draw' as const };
    }
    if (inCheckCurrent) {
      return { status: 'check' as const, winner: null };
    }
    return { status: 'playing' as const, winner: null };
  }, [allLegalMoves, inCheckCurrent, turn, board, whiteTime, blackTime]);

  const isGameOver =
    gameState.status === 'checkmate' ||
    gameState.status === 'stalemate' ||
    gameState.status === 'draw' ||
    gameState.status === 'timeout';

  // Selected piece legal moves
  const selectedLegalMoves = useMemo(() => {
    if (!selectedSq) return [];
    return getLegalMovesForSquare(board, selectedSq.r, selectedSq.c, enPassantTarget);
  }, [board, selectedSq, enPassantTarget]);

  // Countdown clock
  useEffect(() => {
    if (!clockEnabled || isGameOver || sanList.length === 0) return;
    const timer = window.setInterval(() => {
      if (turn === 'w') {
        setWhiteTime((t) => Math.max(0, t - 1));
      } else {
        setBlackTime((t) => Math.max(0, t - 1));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [clockEnabled, isGameOver, turn, sanList.length]);

  // Auto-scroll move history
  useEffect(() => {
    moveListEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [sanList.length]);

  const executeMove = (move: ChessMove) => {
    setHistory((prev) => [
      ...prev,
      {
        board: cloneBoard(board),
        turn,
        enPassantTarget,
        capturedByWhite: [...capturedByWhite],
        capturedByBlack: [...capturedByBlack],
        lastMove,
        sanList: [...sanList],
      },
    ]);

    const { nextBoard, nextEnPassant } = applyMoveToBoard(board, move);
    const nextTurn: PieceColor = turn === 'w' ? 'b' : 'w';
    const san = formatMoveSAN(board, move, nextBoard, nextTurn, nextEnPassant);

    if (move.captured) {
      if (turn === 'w') {
        setCapturedByWhite((prev) => [...prev, move.captured!]);
      } else {
        setCapturedByBlack((prev) => [...prev, move.captured!]);
      }
    }

    setBoard(nextBoard);
    setTurn(nextTurn);
    setEnPassantTarget(nextEnPassant);
    setLastMove({ ...move, san });
    setSelectedSq(null);
    setHintMove(null);
    setPendingPromotion(null);
    setSanList((prev) => [...prev, san]);
  };

  // AI auto-response when vsAI is enabled and it is AI's turn
  useEffect(() => {
    if (aiTimeoutRef.current) {
      window.clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }
    if (!vsAI || isGameOver) return;
    if (turn !== playerColor) {
      aiTimeoutRef.current = window.setTimeout(() => {
        const aiMv = chooseAIMove(board, turn, enPassantTarget, aiDifficulty);
        if (aiMv) {
          executeMove(aiMv);
        }
      }, 360);
    }
    return () => {
      if (aiTimeoutRef.current) window.clearTimeout(aiTimeoutRef.current);
    };
  }, [vsAI, turn, playerColor, isGameOver, board, enPassantTarget, aiDifficulty]);

  const handleSquareClick = (r: number, c: number) => {
    if (isGameOver || pendingPromotion) return;
    if (vsAI && turn !== playerColor) return;

    // Check if clicked square is a legal destination for currently selected piece
    if (selectedSq) {
      const matchingMoves = selectedLegalMoves.filter((m) => m.toR === r && m.toC === c);
      if (matchingMoves.length > 0) {
        if (matchingMoves.some((m) => m.promotion)) {
          setPendingPromotion({ fromR: selectedSq.r, fromC: selectedSq.c, toR: r, toC: c });
          return;
        }
        executeMove(matchingMoves[0]);
        return;
      }
    }

    const clickedPiece = board[r][c];
    if (clickedPiece && clickedPiece.color === turn) {
      if (selectedSq && selectedSq.r === r && selectedSq.c === c) {
        setSelectedSq(null);
      } else {
        setSelectedSq({ r, c });
        setHintMove(null);
      }
    } else {
      setSelectedSq(null);
    }
  };

  const handlePromotionChoice = (promoType: PieceType) => {
    if (!pendingPromotion) return;
    const legal = getLegalMovesForSquare(
      board,
      pendingPromotion.fromR,
      pendingPromotion.fromC,
      enPassantTarget
    );
    const chosen = legal.find(
      (m) =>
        m.toR === pendingPromotion.toR &&
        m.toC === pendingPromotion.toC &&
        m.promotion === promoType
    );
    if (chosen) {
      executeMove(chosen);
    } else {
      setPendingPromotion(null);
    }
  };

  const handleNewGame = (newSide?: PieceColor) => {
    if (aiTimeoutRef.current) window.clearTimeout(aiTimeoutRef.current);
    const sideToUse = newSide || playerColor;
    setBoard(createInitialBoard());
    setTurn('w');
    setEnPassantTarget(null);
    setSelectedSq(null);
    setLastMove(null);
    setHintMove(null);
    setCapturedByWhite([]);
    setCapturedByBlack([]);
    setSanList([]);
    setHistory([]);
    setPendingPromotion(null);
    setWhiteTime(600);
    setBlackTime(600);
    if (newSide) {
      setPlayerColor(sideToUse);
      setFlipped(sideToUse === 'b');
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    if (aiTimeoutRef.current) window.clearTimeout(aiTimeoutRef.current);
    // If vs AI and it's player's turn, undo 2 plies (AI + Player) so it's player's turn again
    const stepsBack = vsAI && turn === playerColor && history.length >= 2 ? 2 : 1;
    const targetIdx = Math.max(0, history.length - stepsBack);
    const snap = history[targetIdx];
    setBoard(snap.board);
    setTurn(snap.turn);
    setEnPassantTarget(snap.enPassantTarget);
    setCapturedByWhite(snap.capturedByWhite);
    setCapturedByBlack(snap.capturedByBlack);
    setLastMove(snap.lastMove);
    setSanList(snap.sanList);
    setHistory((prev) => prev.slice(0, targetIdx));
    setSelectedSq(null);
    setHintMove(null);
    setPendingPromotion(null);
  };

  const handleRequestHintOrAIMove = () => {
    if (isGameOver) return;
    const best = chooseAIMove(board, turn, enPassantTarget, 'hard');
    if (best) {
      setHintMove(best);
      setSelectedSq({ r: best.fromR, c: best.fromC });
    }
  };

  const handleForceAIMove = () => {
    if (isGameOver) return;
    const best = chooseAIMove(board, turn, enPassantTarget, aiDifficulty);
    if (best) {
      executeMove(best);
    }
  };

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Material advantage calculation
  const materialDiff = useMemo(() => {
    let wMat = 0;
    let bMat = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p || p.type === 'k') continue;
        const pts = Math.round(PIECE_VALUES[p.type] / 100);
        if (p.color === 'w') wMat += pts;
        else bMat += pts;
      }
    }
    return wMat - bMat;
  }, [board]);

  const checkKingSq = useMemo(() => {
    if (!inCheckCurrent) return null;
    return findKing(board, turn);
  }, [board, turn, inCheckCurrent]);

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const activeTheme = BOARD_THEMES[theme];

  // Pair moves for algebraic table
  const movePairs = useMemo(() => {
    const pairs: { moveNumber: number; white?: string; black?: string }[] = [];
    for (let i = 0; i < sanList.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: sanList[i],
        black: sanList[i + 1],
      });
    }
    return pairs;
  }, [sanList]);

  const topColor: PieceColor = flipped ? 'w' : 'b';
  const bottomColor: PieceColor = flipped ? 'b' : 'w';

  return (
    <div className="classic-chess-shell">
      {/* Top Header with Mode Switcher */}
      <header className="classic-header">
        <div className="classic-header-left">
          <div className="classic-brand">
            <span className="classic-brand-icon">♞</span>
            <div>
              <h1 className="classic-brand-title">Chess Game</h1>
              <span className="classic-brand-sub">Classic 2D Strategy Edition</span>
            </div>
          </div>

          <nav className="mode-switcher-bar" aria-label="Game Mode Switcher">
            <button
              type="button"
              className="mode-tab-btn"
              onClick={() => onSelectMode('all-games')}
            >
              ⊞ All Games
            </button>
            <button
              type="button"
              className="mode-tab-btn active"
              onClick={() => onSelectMode('chess-game')}
            >
              ♟ Chess Game
            </button>
            <button
              type="button"
              className="mode-tab-btn visual-mode-tab"
              onClick={() => onSelectMode('visual-chess')}
            >
              🏰 Visual Chess
              <span className="new-mode-chip">NEW MODE</span>
            </button>
          </nav>
        </div>

        <div className="classic-header-actions">
          <div className="classic-segmented">
            <button
              type="button"
              className={`seg-btn ${vsAI ? 'active' : ''}`}
              onClick={() => setVsAI(true)}
            >
              vs Computer
            </button>
            <button
              type="button"
              className={`seg-btn ${!vsAI ? 'active' : ''}`}
              onClick={() => setVsAI(false)}
            >
              2 Players
            </button>
          </div>

          {vsAI && (
            <div className="classic-segmented">
              {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`seg-btn ${aiDifficulty === lvl ? 'active' : ''}`}
                  onClick={() => setAiDifficulty(lvl)}
                >
                  {lvl === 'easy' ? 'Casual' : lvl === 'medium' ? 'Club' : 'Master'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            className="classic-action-btn primary"
            onClick={() => handleNewGame()}
          >
            New Game
          </button>
        </div>
      </header>

      {/* Main 2D Chess Workspace */}
      <main className="classic-main-grid">
        {/* Left / Center: Board Column */}
        <section className="classic-board-section">
          {/* Opponent Player Strip */}
          <div className={`player-strip ${turn === topColor && !isGameOver ? 'active-turn' : ''}`}>
            <div className="player-info">
              <div className={`player-avatar ${topColor === 'w' ? 'white-av' : 'black-av'}`}>
                {topColor === 'w' ? '♔' : '♚'}
              </div>
              <div>
                <div className="player-name-row">
                  <span className="player-name">
                    {topColor === 'w' ? 'White' : 'Black'}{' '}
                    {vsAI ? (playerColor === topColor ? '(You)' : `(${aiDifficulty.toUpperCase()} AI)`) : ''}
                  </span>
                  {(topColor === 'w' ? materialDiff > 0 : materialDiff < 0) && (
                    <span className="material-badge">+{Math.abs(materialDiff)}</span>
                  )}
                </div>
                <div className="captured-mini-row">
                  {(topColor === 'w' ? capturedByWhite : capturedByBlack).map((p, idx) => (
                    <span key={idx} className="captured-mini-icon">
                      {renderChessPieceSVG(p.type, p.color, '18px')}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className={`chess-clock ${turn === topColor && !isGameOver ? 'clock-ticking' : ''}`}>
              {formatClock(topColor === 'w' ? whiteTime : blackTime)}
            </div>
          </div>

          {/* 2D Chessboard */}
          <div
            className="classic-board-frame"
            style={{ backgroundColor: activeTheme.border }}
          >
            <div className="classic-board-grid">
              {rows.map((r, rVisualIdx) =>
                cols.map((c, cVisualIdx) => {
                  const isLight = (r + c) % 2 === 0;
                  const piece = board[r][c];
                  const isSelected = selectedSq?.r === r && selectedSq?.c === c;
                  const isLastMoveSq =
                    (lastMove?.fromR === r && lastMove?.fromC === c) ||
                    (lastMove?.toR === r && lastMove?.toC === c);
                  const isHintSq =
                    (hintMove?.fromR === r && hintMove?.fromC === c) ||
                    (hintMove?.toR === r && hintMove?.toC === c);
                  const isKingInCheckSq = checkKingSq?.r === r && checkKingSq?.c === c;

                  const legalDest = selectedLegalMoves.find((m) => m.toR === r && m.toC === c);
                  const isCaptureDest = Boolean(legalDest && (piece || legalDest.isEnPassant));

                  const showRankLabel = cVisualIdx === 0;
                  const showFileLabel = rVisualIdx === 7;

                  return (
                    <div
                      key={`${r}-${c}`}
                      onClick={() => handleSquareClick(r, c)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleSquareClick(r, c)}
                      className={[
                        'classic-sq',
                        isSelected ? 'sq-selected' : '',
                        isLastMoveSq ? 'sq-last-move' : '',
                        isHintSq ? 'sq-hint' : '',
                        isKingInCheckSq ? 'sq-check' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={{
                        backgroundColor: isLight ? activeTheme.light : activeTheme.dark,
                      }}
                    >
                      {showRankLabel && (
                        <span
                          className="sq-coord-rank"
                          style={{
                            color: isLight ? activeTheme.coordLight : activeTheme.coordDark,
                          }}
                        >
                          {8 - r}
                        </span>
                      )}
                      {showFileLabel && (
                        <span
                          className="sq-coord-file"
                          style={{
                            color: isLight ? activeTheme.coordLight : activeTheme.coordDark,
                          }}
                        >
                          {String.fromCharCode(97 + c)}
                        </span>
                      )}

                      {legalDest && !isCaptureDest && <span className="legal-move-dot" />}
                      {legalDest && isCaptureDest && <span className="legal-capture-ring" />}

                      {piece && (
                        <div
                          className="classic-piece-wrap"
                          draggable={!isGameOver && (!vsAI || piece.color === playerColor)}
                          onDragStart={() => {
                            if (!isGameOver && (!vsAI || piece.color === playerColor) && piece.color === turn) {
                              setSelectedSq({ r, c });
                            }
                          }}
                        >
                          {renderChessPieceSVG(piece.type, piece.color)}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Pawn Promotion Modal Overlay */}
            {pendingPromotion && (
              <div className="promotion-overlay">
                <div className="promotion-dialog">
                  <div className="promotion-title">Promote Pawn To</div>
                  <div className="promotion-options">
                    {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        className="promotion-option-btn"
                        onClick={() => handlePromotionChoice(pt)}
                      >
                        {renderChessPieceSVG(pt, turn, '48px')}
                        <span>
                          {pt === 'q' ? 'Queen' : pt === 'r' ? 'Rook' : pt === 'b' ? 'Bishop' : 'Knight'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Game Over Banner on Board */}
            {isGameOver && (
              <div className="classic-gameover-overlay">
                <div className="classic-gameover-card">
                  <div className="classic-gameover-crown">
                    {gameState.winner === 'w' ? '♔' : gameState.winner === 'b' ? '♚' : '½'}
                  </div>
                  <h2 className="classic-gameover-title">
                    {gameState.status === 'checkmate'
                      ? 'Checkmate!'
                      : gameState.status === 'timeout'
                      ? 'Time Out!'
                      : 'Draw Game'}
                  </h2>
                  <p className="classic-gameover-sub">
                    {gameState.winner === 'w'
                      ? 'White wins the match'
                      : gameState.winner === 'b'
                      ? 'Black wins the match'
                      : gameState.status === 'stalemate'
                      ? 'Draw by Stalemate'
                      : 'Draw by Insufficient Material'}
                  </p>
                  <div className="classic-gameover-actions">
                    <button
                      type="button"
                      className="classic-action-btn primary"
                      onClick={() => handleNewGame()}
                    >
                      Play Again
                    </button>
                    <button
                      type="button"
                      className="classic-action-btn"
                      onClick={() => onSelectMode('visual-chess')}
                    >
                      Try 3D Visual Chess
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Player Strip */}
          <div className={`player-strip ${turn === bottomColor && !isGameOver ? 'active-turn' : ''}`}>
            <div className="player-info">
              <div className={`player-avatar ${bottomColor === 'w' ? 'white-av' : 'black-av'}`}>
                {bottomColor === 'w' ? '♔' : '♚'}
              </div>
              <div>
                <div className="player-name-row">
                  <span className="player-name">
                    {bottomColor === 'w' ? 'White' : 'Black'}{' '}
                    {vsAI ? (playerColor === bottomColor ? '(You)' : `(${aiDifficulty.toUpperCase()} AI)`) : ''}
                  </span>
                  {(bottomColor === 'w' ? materialDiff > 0 : materialDiff < 0) && (
                    <span className="material-badge">+{Math.abs(materialDiff)}</span>
                  )}
                </div>
                <div className="captured-mini-row">
                  {(bottomColor === 'w' ? capturedByWhite : capturedByBlack).map((p, idx) => (
                    <span key={idx} className="captured-mini-icon">
                      {renderChessPieceSVG(p.type, p.color, '18px')}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className={`chess-clock ${turn === bottomColor && !isGameOver ? 'clock-ticking' : ''}`}>
              {formatClock(bottomColor === 'w' ? whiteTime : blackTime)}
            </div>
          </div>
        </section>

        {/* Right: Controls, Themes & Move Notation Sidebar */}
        <aside className="classic-sidebar">
          {/* Status Banner */}
          <div className={`classic-status-box ${gameState.status === 'check' ? 'in-check' : ''}`}>
            <div className="status-indicator-row">
              <span className={`status-dot ${turn === 'b' ? 'black' : 'white'}`} />
              <span className="status-main-text">
                {isGameOver
                  ? gameState.winner === 'draw'
                    ? 'Game Drawn'
                    : `${gameState.winner === 'w' ? 'White' : 'Black'} Wins!`
                  : `${turn === 'w' ? 'White' : 'Black'} to Move`}
              </span>
              {gameState.status === 'check' && <span className="check-alert-tag">CHECK</span>}
            </div>
            <div className="status-sub-text">
              {vsAI
                ? `Playing as ${playerColor === 'w' ? 'White' : 'Black'} vs ${
                    aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)
                  } AI`
                : '2-Player Pass & Play Mode'}
            </div>
          </div>

          {/* Quick Controls Grid */}
          <div className="classic-controls-grid">
            <button
              type="button"
              className="classic-tool-btn"
              onClick={handleUndo}
              disabled={history.length === 0}
              title="Undo Move"
            >
              ↶ Undo
            </button>
            <button
              type="button"
              className="classic-tool-btn"
              onClick={handleRequestHintOrAIMove}
              disabled={isGameOver}
              title="Highlight Best Move"
            >
              💡 Hint
            </button>
            <button
              type="button"
              className="classic-tool-btn"
              onClick={handleForceAIMove}
              disabled={isGameOver}
              title="Let AI Make Next Move"
            >
              ⚡ AI Move
            </button>
            <button
              type="button"
              className="classic-tool-btn"
              onClick={() => setFlipped((f) => !f)}
              title="Flip Board Orientation"
            >
              ⇅ Flip Board
            </button>
            <button
              type="button"
              className="classic-tool-btn"
              onClick={() => handleNewGame(playerColor === 'w' ? 'b' : 'w')}
              title="Switch Side & Restart"
            >
              ⇄ Play as {playerColor === 'w' ? 'Black' : 'White'}
            </button>
            <button
              type="button"
              className="classic-tool-btn"
              onClick={() => setClockEnabled((c) => !c)}
              title="Toggle Game Timer"
            >
              ⏱ {clockEnabled ? 'Timer On' : 'Timer Off'}
            </button>
          </div>

          {/* Board Theme Selector */}
          <div className="classic-panel-block">
            <div className="panel-block-label">Board Theme</div>
            <div className="theme-swatches-row">
              {(Object.keys(BOARD_THEMES) as BoardThemeKey[]).map((key) => {
                const t = BOARD_THEMES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className={`theme-swatch-btn ${theme === key ? 'active' : ''}`}
                    onClick={() => setTheme(key)}
                  >
                    <span
                      className="swatch-dual"
                      style={{
                        background: `linear-gradient(135deg, ${t.light} 50%, ${t.dark} 50%)`,
                      }}
                    />
                    <span>{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Move History Table */}
          <div className="classic-history-block">
            <div className="panel-block-header">
              <span className="panel-block-label">Move Notation</span>
              <span className="move-count-label">{sanList.length} plies</span>
            </div>
            <div className="classic-moves-scroll">
              {movePairs.length === 0 ? (
                <div className="empty-moves-msg">
                  Click or drag any {turn === 'w' ? 'White' : 'Black'} piece to begin the match.
                </div>
              ) : (
                <table className="moves-table">
                  <tbody>
                    {movePairs.map((pair) => (
                      <tr key={pair.moveNumber}>
                        <td className="move-num-cell">{pair.moveNumber}.</td>
                        <td className="move-san-cell">{pair.white}</td>
                        <td className="move-san-cell">{pair.black || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div ref={moveListEndRef} />
            </div>
          </div>

          {/* Promo Card to switch to 3D Visual Chess */}
          <div className="visual-chess-promo-card" onClick={() => onSelectMode('visual-chess')}>
            <div className="promo-card-top">
              <span className="promo-title">🏰 Experience Visual Chess 3D</span>
              <span className="new-mode-chip">NEW MODE</span>
            </div>
            <p className="promo-desc">
              Enter the Gothic Cathedral Sanctum with sculpted stone statues, melee combat captures &amp; shatter physics.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
