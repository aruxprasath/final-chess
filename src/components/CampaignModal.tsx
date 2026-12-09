import React from 'react';
import { BossLevel } from '../types/chess';
import { CAMPAIGN_BOSSES } from '../logic/chessAI';
import { Swords, Lock, CheckCircle2, X, Skull, ShieldAlert } from 'lucide-react';

interface CampaignModalProps {
  currentCampaignProgress: number; // 1 to 10
  selectedBoss: BossLevel;
  onSelectBoss: (boss: BossLevel) => void;
  onClose: () => void;
}

export const CampaignModal: React.FC<CampaignModalProps> = ({
  currentCampaignProgress,
  selectedBoss,
  onSelectBoss,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col p-6 md:p-8 rounded-xl gothic-panel-gold border border-[#d4af37]/60 shadow-[0_0_60px_rgba(212,175,55,0.25)] text-[#ede6d6]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg bg-black/40 border border-[#d4af37]/30 text-[#a0a5b5] hover:text-white hover:border-[#ffd700] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-gradient-to-br from-red-900/40 to-black/60 border border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
            <Swords className="w-8 h-8 text-red-400" />
          </div>
          <div>
            <h2 className="text-2xl font-['Cinzel'] font-bold text-[#dfb76c] tracking-wider uppercase">
              Sanctum Campaign Gauntlet
            </h2>
            <p className="text-xs text-[#a0a5b5]">
              Defeat the 10 Keepers of the Abyss. Each boss yields custom cathedral aesthetics and ranked mastery.
            </p>
          </div>
        </div>

        {/* Boss Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto pr-1 flex-1 mb-4">
          {CAMPAIGN_BOSSES.map((boss) => {
            const isUnlocked = boss.level <= currentCampaignProgress;
            const isDefeated = boss.level < currentCampaignProgress;
            const isSelected = selectedBoss.level === boss.level;

            return (
              <div
                key={boss.level}
                onClick={() => {
                  if (isUnlocked) onSelectBoss(boss);
                }}
                className={`relative p-4 rounded-xl border transition-all ${
                  !isUnlocked
                    ? 'bg-black/30 border-white/5 opacity-50 cursor-not-allowed'
                    : isSelected
                    ? 'bg-gradient-to-br from-[#d4af37]/25 to-black/80 border-[#ffd700] shadow-[0_0_20px_rgba(212,175,55,0.3)] cursor-pointer scale-[1.01]'
                    : 'bg-black/50 border-[#d4af37]/30 hover:border-[#d4af37]/70 hover:bg-black/70 cursor-pointer'
                }`}
              >
                {/* Header of Boss Card */}
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl filter drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]">
                      {boss.avatar}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-0.5 rounded font-['JetBrains_Mono'] bg-[#d4af37]/20 border border-[#d4af37]/40 text-[#dfb76c]">
                          Tier {boss.level}
                        </span>
                        <h4 className="font-['Cinzel'] font-bold text-base text-white">
                          {boss.name}
                        </h4>
                      </div>
                      <div className="text-xs text-[#a0a5b5] italic">{boss.title}</div>
                    </div>
                  </div>

                  <div>
                    {isDefeated ? (
                      <span className="flex items-center gap-1 text-[11px] font-['Cinzel'] text-green-400 bg-green-950/40 border border-green-500/40 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Defeated
                      </span>
                    ) : !isUnlocked ? (
                      <span className="flex items-center gap-1 text-[11px] font-['Cinzel'] text-neutral-400 bg-black/60 border border-neutral-700 px-2 py-0.5 rounded-full">
                        <Lock className="w-3.5 h-3.5" /> Locked
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] font-['Cinzel'] text-amber-400 bg-amber-950/40 border border-amber-500/40 px-2 py-0.5 rounded-full animate-pulse">
                        <ShieldAlert className="w-3.5 h-3.5" /> Active Prey
                      </span>
                    )}
                  </div>
                </div>

                {/* Boss Details */}
                <div className="text-xs text-[#a0a5b5] space-y-1 mb-2 font-['JetBrains_Mono']">
                  <div className="flex justify-between">
                    <span>Engine Depth:</span>
                    <span className="text-[#dfb76c]">Depth {boss.depth} (Minimax)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cathedral Realm:</span>
                    <span className="capitalize text-white">{boss.theme.replace('_', ' ')}</span>
                  </div>
                </div>

                {/* Lore / Dialogue Quote */}
                <div className="p-2.5 rounded bg-black/60 border border-white/5 text-[11px] text-[#dfb76c]/90 italic flex items-center gap-2">
                  <Skull className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>"{boss.dialogueCapture}"</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Boss Action Bar */}
        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
          <div className="text-xs text-[#a0a5b5]">
            Targeting:{' '}
            <strong className="text-white font-['Cinzel'] text-sm">
              {selectedBoss.name} (Tier {selectedBoss.level})
            </strong>
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg gothic-button-primary text-xs uppercase tracking-wider font-['Cinzel']"
          >
            Enter Boss Sanctum
          </button>
        </div>
      </div>
    </div>
  );
};
