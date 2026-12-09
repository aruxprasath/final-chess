import React from 'react';
import { PieceColor, PieceType } from '../types/chess';

interface PromotionModalProps {
  color: PieceColor;
  onSelect: (piece: PieceType) => void;
}

export const PromotionModal: React.FC<PromotionModalProps> = ({ color, onSelect }) => {
  const options: { type: PieceType; name: string; symbol: string }[] = [
    { type: 'q', name: 'Queen', symbol: color === 'w' ? '♕' : '♛' },
    { type: 'r', name: 'Rook', symbol: color === 'w' ? '♖' : '♜' },
    { type: 'b', name: 'Bishop', symbol: color === 'w' ? '♗' : '♝' },
    { type: 'n', name: 'Knight', symbol: color === 'w' ? '♘' : '♞' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-sm p-6 rounded-xl gothic-panel-gold text-center border border-[#d4af37]/60 shadow-[0_0_50px_rgba(212,175,55,0.3)]">
        <h3 className="text-xl font-['Cinzel'] font-bold text-[#dfb76c] tracking-wider mb-1 uppercase">
          Ascension of the Pawn
        </h3>
        <p className="text-xs text-[#a0a5b5] mb-5">
          Choose a higher sanctum entity to channel this mortal vessel.
        </p>

        <div className="grid grid-cols-4 gap-3">
          {options.map((opt) => (
            <button
              key={opt.type}
              onClick={() => onSelect(opt.type)}
              className="flex flex-col items-center justify-center p-3 rounded-lg bg-black/60 border border-[#d4af37]/30 hover:border-[#ffd700] hover:bg-[#d4af37]/20 hover:scale-105 active:scale-95 transition-all group"
            >
              <span className="text-4xl mb-1 filter drop-shadow-[0_0_8px_rgba(212,175,55,0.5)] group-hover:scale-110 transition-transform">
                {opt.symbol}
              </span>
              <span className="text-[11px] font-['Cinzel'] tracking-wider text-[#dfb76c] group-hover:text-white">
                {opt.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
