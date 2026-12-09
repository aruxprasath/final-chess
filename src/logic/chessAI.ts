import { BossLevel, Move, PieceType } from '../types/chess';
import { ChessEngine } from './chessEngine';

// Piece-Square positional values
const PAWN_TABLE = [
  [0,   0,   0,   0,   0,   0,   0,   0],
  [50,  50,  50,  50,  50,  50,  50,  50],
  [10,  10,  20,  30,  30,  20,  10,  10],
  [5,   5,   10,  25,  25,  10,  5,   5],
  [0,   0,   0,   20,  20,  0,   0,   0],
  [5,   -5, -10,  0,   0,  -10, -5,   5],
  [5,   10,  10, -20, -20,  10,  10,  5],
  [0,   0,   0,   0,   0,   0,   0,   0]
];

const KNIGHT_TABLE = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20,   0,   5,   5,   0, -20, -40],
  [-30,   5,  10,  15,  15,  10,   5, -30],
  [-30,   0,  15,  20,  20,  15,   0, -30],
  [-30,   5,  15,  20,  20,  15,   5, -30],
  [-30,   0,  10,  15,  15,  10,   0, -30],
  [-40, -20,   0,   0,   0,   0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50]
];

const BISHOP_TABLE = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10,   5,   0,   0,   0,   0,   5, -10],
  [-10,  10,  10,  10,  10,  10,  10, -10],
  [-10,   0,  10,  10,  10,  10,   0, -10],
  [-10,   5,   5,  10,  10,   5,   5, -10],
  [-10,   0,   5,  10,  10,   5,   0, -10],
  [-10,   0,   0,   0,   0,   0,   0, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20]
];

const ROOK_TABLE = [
  [0,   0,   0,   5,   5,   0,   0,   0],
  [-5,  0,   0,   0,   0,   0,   0,  -5],
  [-5,  0,   0,   0,   0,   0,   0,  -5],
  [-5,  0,   0,   0,   0,   0,   0,  -5],
  [-5,  0,   0,   0,   0,   0,   0,  -5],
  [-5,  0,   0,   0,   0,   0,   0,  -5],
  [5,  10,  10,  10,  10,  10,  10,   5],
  [0,   0,   0,   0,   0,   0,   0,   0]
];

const QUEEN_TABLE = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10,   0,   5,  0,  0,   0,   0, -10],
  [-10,   5,   5,  5,  5,   5,   0, -10],
  [0,     0,   5,  5,  5,   5,   0,  -5],
  [-5,    0,   5,  5,  5,   5,   0,  -5],
  [-10,   0,   5,  5,  5,   5,   0, -10],
  [-10,   0,   0,  0,  0,   0,   0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20]
];

const KING_TABLE_MID = [
  [20,  30,  10,   0,   0,  10,  30,  20],
  [20,  20,   0,   0,   0,   0,  20,  20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30]
];

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
};

// 10 Progressive Boss Levels for Sanctum Gauntlet
export const CAMPAIGN_BOSSES: BossLevel[] = [
  {
    level: 1,
    name: 'Gargoyle Sentry',
    title: 'Sanctum Gate Automaton',
    avatar: '🗿',
    depth: 1,
    aggression: 0.3,
    theme: 'sanctum',
    dialogueCheck: 'INTRUDER LOCATED! PREPARE TO BE CRUSHED.',
    dialogueCapture: 'STONE SHATTERS FLESH.',
    dialogueDefeat: 'CORE COMPROMISED... DEACTIVATING...'
  },
  {
    level: 2,
    name: 'Acolyte of Shadows',
    title: 'Crypt Initiate',
    avatar: '🕯️',
    depth: 2,
    aggression: 0.45,
    theme: 'sanctum',
    dialogueCheck: 'The shadows encircle your general!',
    dialogueCapture: 'Your ranks thin in the gloom.',
    dialogueDefeat: 'The dark fades... for now.'
  },
  {
    level: 3,
    name: 'Haunted Bishop',
    title: 'Specter of the Broken Altar',
    avatar: '👻',
    depth: 3,
    aggression: 0.6,
    theme: 'sanctum',
    dialogueCheck: 'Repent! The consecrated square burns beneath you!',
    dialogueCapture: 'A sacred sacrifice on my altar!',
    dialogueDefeat: 'My vigil... is finally broken...'
  },
  {
    level: 4,
    name: 'Iron Juggernaut',
    title: 'Cathedral Siege Golem',
    avatar: '⚙️',
    depth: 3,
    aggression: 0.7,
    theme: 'sanctum',
    dialogueCheck: 'HEAVY IMPACT IMMINENT. DEFENSES CRUMBLING.',
    dialogueCapture: 'PULVERIZED TO DUST.',
    dialogueDefeat: 'HYDRAULICS CEASING... RETREAT...'
  },
  {
    level: 5,
    name: 'Frost Lich',
    title: 'Guardian of the Frozen Crypt',
    avatar: '❄️',
    depth: 3,
    aggression: 0.75,
    theme: 'frozen_cathedral',
    dialogueCheck: 'Your blood runs as cold as winter stone!',
    dialogueCapture: 'Frozen and shattered into ice shards!',
    dialogueDefeat: 'The thaw comes... curses upon you...'
  },
  {
    level: 6,
    name: 'Blood Priestess',
    title: 'Mistress of the Crimson Moon',
    avatar: '🩸',
    depth: 4,
    aggression: 0.82,
    theme: 'blood_moon',
    dialogueCheck: 'The Blood Moon demands royal tribute!',
    dialogueCapture: 'Another soul fed to the sanctum!',
    dialogueDefeat: 'The moon wanes... but darkness remains.'
  },
  {
    level: 7,
    name: 'Obsidian Warlord',
    title: 'Champion of the Dark Host',
    avatar: '⚔️',
    depth: 4,
    aggression: 0.9,
    theme: 'blood_moon',
    dialogueCheck: 'No tactics can save your shattered crown!',
    dialogueCapture: 'Crushed beneath our obsidian hooves!',
    dialogueDefeat: 'Impossible... you strike with demonic fury!'
  },
  {
    level: 8,
    name: 'Void Inquisitor',
    title: 'Architect of the Abyss',
    avatar: '👁️',
    depth: 4,
    aggression: 0.92,
    theme: 'sanctum',
    dialogueCheck: 'Peer into the void. You are already checkmated.',
    dialogueCapture: 'Your pieces vanish into oblivion.',
    dialogueDefeat: 'The rift... collapses...'
  },
  {
    level: 9,
    name: 'Aurelius the Golden',
    title: 'Grand High Paladin',
    avatar: '🛡️',
    depth: 4,
    aggression: 0.95,
    theme: 'golden_citadel',
    dialogueCheck: 'Divine radiance pierces your corrupt defense!',
    dialogueCapture: 'Smote by holy vengeance!',
    dialogueDefeat: 'A noble adversary... take the golden mantle.'
  },
  {
    level: 10,
    name: 'Grand Archmage Malakar',
    title: 'Supreme Master of the Sanctum',
    avatar: '🧙‍♂️',
    depth: 4,
    aggression: 1.0,
    theme: 'blood_moon',
    dialogueCheck: 'Fool! You play in my sanctum, by my ancient laws!',
    dialogueCapture: 'Total arcane annihilation!',
    dialogueDefeat: 'You have conquered the Sanctum... Hail the Grandmaster!'
  }
];

export class ChessAI {
  public static evaluate(engine: ChessEngine): number {
    if (engine.gameState === 'checkmate') {
      return engine.winner === 'b' ? 100000 : -100000;
    }
    if (engine.gameState === 'stalemate' || engine.gameState === 'draw_material' || engine.gameState === 'draw_50moves') {
      return 0;
    }

    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = engine.board[r][c];
        if (!piece) continue;

        let pieceVal = PIECE_VALUES[piece.type];
        let posVal = 0;

        // Position value lookup
        if (piece.type === 'p') posVal = piece.color === 'w' ? PAWN_TABLE[r][c] : PAWN_TABLE[7 - r][c];
        else if (piece.type === 'n') posVal = piece.color === 'w' ? KNIGHT_TABLE[r][c] : KNIGHT_TABLE[7 - r][c];
        else if (piece.type === 'b') posVal = piece.color === 'w' ? BISHOP_TABLE[r][c] : BISHOP_TABLE[7 - r][c];
        else if (piece.type === 'r') posVal = piece.color === 'w' ? ROOK_TABLE[r][c] : ROOK_TABLE[7 - r][c];
        else if (piece.type === 'q') posVal = piece.color === 'w' ? QUEEN_TABLE[r][c] : QUEEN_TABLE[7 - r][c];
        else if (piece.type === 'k') posVal = piece.color === 'w' ? KING_TABLE_MID[r][c] : KING_TABLE_MID[7 - r][c];

        const total = pieceVal + posVal;
        if (piece.color === 'b') {
          score += total;
        } else {
          score -= total;
        }
      }
    }
    return score;
  }

  // Alpha-Beta Minimax search
  private static minimax(
    engine: ChessEngine,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean
  ): { score: number; move: Move | null } {
    if (depth === 0 || engine.gameState !== 'active' && engine.gameState !== 'check') {
      return { score: this.evaluate(engine), move: null };
    }

    const legalMoves = engine.getAllLegalMoves(isMaximizing ? 'b' : 'w');
    if (legalMoves.length === 0) {
      return { score: this.evaluate(engine), move: null };
    }

    // Move Ordering: prioritize captures (MVV-LVA) and checks to maximize alpha-beta cutoffs
    legalMoves.sort((a, b) => {
      const valA = (a.captured ? PIECE_VALUES[a.captured] * 10 - PIECE_VALUES[a.piece] : 0) + (a.isCheck ? 50 : 0);
      const valB = (b.captured ? PIECE_VALUES[b.captured] * 10 - PIECE_VALUES[b.piece] : 0) + (b.isCheck ? 50 : 0);
      return valB - valA;
    });

    let bestMove: Move = legalMoves[0];

    if (isMaximizing) {
      let maxScore = -Infinity;
      for (const move of legalMoves) {
        const sim = engine.clone();
        sim.makeMove(move.from.row, move.from.col, move.to.row, move.to.col, move.promotion);
        const { score } = this.minimax(sim, depth - 1, alpha, beta, false);
        if (score > maxScore) {
          maxScore = score;
          bestMove = move;
        }
        alpha = Math.max(alpha, score);
        if (beta <= alpha) break; // Beta cutoff
      }
      return { score: maxScore, move: bestMove };
    } else {
      let minScore = Infinity;
      for (const move of legalMoves) {
        const sim = engine.clone();
        sim.makeMove(move.from.row, move.from.col, move.to.row, move.to.col, move.promotion);
        const { score } = this.minimax(sim, depth - 1, alpha, beta, true);
        if (score < minScore) {
          minScore = score;
          bestMove = move;
        }
        beta = Math.min(beta, score);
        if (beta <= alpha) break; // Alpha cutoff
      }
      return { score: minScore, move: bestMove };
    }
  }

  public static getBestMove(engine: ChessEngine, depth: number = 3, randomness: number = 0.05): Move | null {
    const legalMoves = engine.getAllLegalMoves(engine.turn);
    if (legalMoves.length === 0) return null;

    // Slight randomness for lower levels
    if (Math.random() < randomness) {
      return legalMoves[Math.floor(Math.random() * legalMoves.length)];
    }

    const isMax = engine.turn === 'b';
    const result = this.minimax(engine, depth, -Infinity, Infinity, isMax);
    return result.move || legalMoves[0];
  }
}
