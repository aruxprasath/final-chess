import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { GameMode, PieceColor, PlayerRankTier } from '../types/chess';
import { Trophy, Skull, RotateCcw, ArrowRight, Award } from 'lucide-react';
import { sound } from '../logic/audioSynth';

interface GameOverModalProps {
  reason: 'checkmate' | 'stalemate' | 'draw_material' | 'draw_50moves' | 'timeout' | 'resignation';
  winner: PieceColor | 'draw' | null;
  playerColor: PieceColor;
  gameMode: GameMode;
  bossName?: string;
  bossDefeatDialogue?: string;
  prevMMR: number;
  newMMR: number;
  currentTier: PlayerRankTier;
  moveCount: number;
  onRematch: () => void;
  onOpenGauntlet?: () => void;
  onClose: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  reason,
  winner,
  playerColor,
  gameMode,
  bossName,
  bossDefeatDialogue,
  prevMMR,
  newMMR,
  currentTier,
  moveCount,
  onRematch,
  onOpenGauntlet,
  onClose,
}) => {
  const isDraw = winner === 'draw' || reason === 'stalemate' || reason === 'draw_material' || reason === 'draw_50moves';
  const isVictory = !isDraw && winner === playerColor;
  const isDefeat = !isDraw && !isVictory;

  const mmrDelta = newMMR - prevMMR;

  useEffect(() => {
    if (isVictory) {
      sound.playVictory();
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#ffd700', '#dfb76c', '#fff', '#e040fb'],
      });
    } else if (isDefeat) {
      sound.playDefeat();
    }
  }, [isVictory, isDefeat]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-lg p-6 md:p-8 rounded-xl gothic-panel-gold border border-[#d4af37]/60 shadow-[0_0_70px_rgba(212,175,55,0.3)] text-center text-[#ede6d6]">
        {/* Outcome Icon & Title */}
        <div className="flex justify-center mb-4">
          <div
            className={`w-20 h-20 rounded-2xl flex items-center justify-center border shadow-2xl ${
              isVictory
                ? 'bg-gradient-to-br from-[#d4af37]/40 to-black/80 border-[#ffd700] text-[#ffd700] shadow-[0_0_30px_rgba(255,215,0,0.5)]'
                : isDraw
                ? 'bg-neutral-800/80 border-neutral-500 text-neutral-300'
                : 'bg-gradient-to-br from-red-950/60 to-black/80 border-red-500/70 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.4)]'
            }`}
          >
            {isVictory ? (
              <Trophy className="w-10 h-10 animate-bounce" />
            ) : isDraw ? (
              <Award className="w-10 h-10" />
            ) : (
              <Skull className="w-10 h-10" />
            )}
          </div>
        </div>

        <h2 className="text-3xl font-['Cinzel'] font-extrabold tracking-wider uppercase mb-1">
          {isVictory ? (
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ffd700] via-[#fff] to-[#dfb76c]">
              Sanctum Ascended
            </span>
          ) : isDraw ? (
            <span className="text-neutral-300">Stalemate - Even Fate</span>
          ) : (
            <span className="text-red-500">Sanctum Vanquished</span>
          )}
        </h2>

        <p className="text-xs text-[#a0a5b5] font-['Montserrat'] mb-6">
          {reason === 'checkmate'
            ? 'The opposing sovereign lies shattered in checked ruins.'
            : reason === 'timeout'
            ? 'The sands of the hourglass have run dry.'
            : reason === 'resignation'
            ? 'A player bowed out of the dark duel.'
            : 'Neither army possesses the mortal power to deal checkmate.'}
        </p>

        {/* Campaign Boss Defeat dialogue */}
        {gameMode === 'campaign' && bossName && (
          <div className="p-4 rounded-xl bg-black/60 border border-white/10 mb-6 text-xs text-left">
            <div className="flex items-center gap-2 font-['Cinzel'] font-bold text-[#dfb76c] mb-1">
              <span>Keeper {bossName}:</span>
            </div>
            <p className="italic text-[#ede6d6]/90">
              "{isVictory ? bossDefeatDialogue : 'Your soul now belongs to this ancient altar.'}"
            </p>
          </div>
        )}

        {/* Ranked MMR Progression Delta */}
        {gameMode === 'ranked' && (
          <div className="p-4 rounded-xl bg-black/60 border border-[#d4af37]/30 mb-6">
            <div className="text-xs font-['Cinzel'] uppercase tracking-wider text-[#a0a5b5] mb-2">
              Competitive ELO Assessment
            </div>
            <div className="flex items-center justify-center gap-4 text-sm font-['JetBrains_Mono']">
              <div>
                <span className="text-xs text-[#a0a5b5]">Previous</span>
                <div className="text-lg text-neutral-300">{prevMMR}</div>
              </div>
              <ArrowRight className="w-5 h-5 text-[#dfb76c]" />
              <div>
                <span className="text-xs text-[#a0a5b5]">New MMR</span>
                <div className="text-xl font-bold text-white flex items-center justify-center gap-1">
                  {newMMR}
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded font-bold ${
                      mmrDelta > 0
                        ? 'text-green-400 bg-green-950/60'
                        : mmrDelta < 0
                        ? 'text-red-400 bg-red-950/60'
                        : 'text-neutral-400'
                    }`}
                  >
                    {mmrDelta > 0 ? `+${mmrDelta}` : mmrDelta}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-xs">
              <span className="text-base">{currentTier.icon}</span>
              <span className="font-['Cinzel'] font-bold" style={{ color: currentTier.color }}>
                {currentTier.name} Division
              </span>
            </div>
          </div>
        )}

        {/* Match Statistics */}
        <div className="grid grid-cols-2 gap-3 mb-6 text-xs font-['JetBrains_Mono'] text-[#a0a5b5]">
          <div className="p-2.5 rounded bg-black/40 border border-white/5">
            <div>Moves Played</div>
            <div className="text-base font-bold text-white">{moveCount}</div>
          </div>
          <div className="p-2.5 rounded bg-black/40 border border-white/5">
            <div>Battle Mode</div>
            <div className="text-base font-bold text-[#dfb76c] capitalize">{gameMode}</div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onRematch}
            className="flex-1 py-3 rounded-lg gothic-button-primary font-['Cinzel'] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Challenge Again
          </button>
          {gameMode === 'campaign' && onOpenGauntlet && (
            <button
              onClick={onOpenGauntlet}
              className="flex-1 py-3 rounded-lg gothic-button font-['Cinzel'] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
            >
              Gauntlet Ladder
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
