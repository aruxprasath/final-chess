export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

export interface ChessPiece {
  type: PieceType;
  color: PieceColor;
  id: string;
}

export interface BoardCoord {
  row: number; // 0 to 7 (0 is rank 8, 7 is rank 1)
  col: number; // 0 to 7 (0 is file A, 7 is file H)
}

export interface Move {
  from: BoardCoord;
  to: BoardCoord;
  piece: PieceType;
  color: PieceColor;
  captured?: PieceType;
  isEnPassant?: boolean;
  isCastling?: 'kingside' | 'queenside';
  promotion?: PieceType;
  notation: string;
  isCheck?: boolean;
  isCheckmate?: boolean;
}

export type GameMode = 'ranked' | 'campaign' | 'online' | 'local';

export type TimeControl = 'blitz' | 'rapid' | 'classical' | 'unlimited';

export interface BossLevel {
  level: number;
  name: string;
  title: string;
  avatar: string;
  depth: number;
  aggression: number;
  theme: 'blood_moon' | 'frozen_cathedral' | 'golden_citadel' | 'sanctum';
  dialogueCheck: string;
  dialogueCapture: string;
  dialogueDefeat: string;
}

export interface PlayerRankTier {
  id: string;
  name: string;
  minMMR: number;
  maxMMR: number;
  color: string;
  icon: string;
}

export interface PlayerProfile {
  username: string;
  mmr: number;
  level: number;
  xp: number;
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  highestMMR: number;
  campaignLevel: number;
}
