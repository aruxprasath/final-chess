import React from 'react';
import { PlayerProfile, PlayerRankTier } from '../types/chess';
import { Trophy, Flame, Shield, Award, X, Swords } from 'lucide-react';

interface RankInfoModalProps {
  profile: PlayerProfile;
  currentTier: PlayerRankTier;
  allTiers: PlayerRankTier[];
  onClose: () => void;
}

export const RankInfoModal: React.FC<RankInfoModalProps> = ({
  profile,
  currentTier,
  allTiers,
  onClose,
}) => {
  const totalMatches = profile.wins + profile.losses + profile.draws;
  const winRate = totalMatches > 0 ? Math.round((profile.wins / totalMatches) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 md:p-8 rounded-xl gothic-panel-gold border border-[#d4af37]/60 shadow-[0_0_60px_rgba(212,175,55,0.25)] text-[#ede6d6]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg bg-black/40 border border-[#d4af37]/30 text-[#a0a5b5] hover:text-white hover:border-[#ffd700] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-gradient-to-br from-[#d4af37]/30 to-black/60 border border-[#d4af37]/50 shadow-[0_0_20px_rgba(212,175,55,0.3)]">
            <Trophy className="w-8 h-8 text-[#ffd700]" />
          </div>
          <div>
            <h2 className="text-2xl font-['Cinzel'] font-bold text-[#dfb76c] tracking-wider uppercase">
              Sanctum Ranked Hierarchy
            </h2>
            <p className="text-xs text-[#a0a5b5]">
              Master the dark board to ascend into the high halls of the Archmage.
            </p>
          </div>
        </div>

        {/* Current Player Card */}
        <div className="p-5 rounded-xl bg-black/50 border border-[#d4af37]/40 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-4xl filter drop-shadow-[0_0_10px_rgba(212,175,55,0.5)]">
              {currentTier.icon}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-['Cinzel'] font-bold text-lg text-white">
                  {profile.username}
                </span>
                <span
                  className="text-xs px-2 py-0.5 rounded font-['Cinzel'] font-semibold tracking-wider uppercase border"
                  style={{
                    color: currentTier.color,
                    borderColor: `${currentTier.color}66`,
                    backgroundColor: `${currentTier.color}18`,
                  }}
                >
                  {currentTier.name}
                </span>
              </div>
              <div className="text-sm font-['JetBrains_Mono'] text-[#dfb76c] mt-0.5">
                Rating: <strong className="text-white text-base">{profile.mmr} MMR</strong> (Peak: {profile.highestMMR})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-['JetBrains_Mono']">
            <div className="text-center">
              <div className="text-[#a0a5b5]">Win Rate</div>
              <div className="text-base font-bold text-[#4ade80]">{winRate}%</div>
            </div>
            <div className="w-[1px] h-8 bg-white/10" />
            <div className="text-center">
              <div className="text-[#a0a5b5]">Record</div>
              <div className="text-sm font-bold text-white">
                {profile.wins}W - {profile.losses}L - {profile.draws}D
              </div>
            </div>
            <div className="w-[1px] h-8 bg-white/10" />
            <div className="text-center flex flex-col items-center">
              <div className="text-[#a0a5b5] flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> Streak
              </div>
              <div className="text-base font-bold text-amber-400">{profile.streak}</div>
            </div>
          </div>
        </div>

        {/* Tier Ladder List */}
        <h4 className="font-['Cinzel'] text-sm tracking-wider uppercase text-[#dfb76c] mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#d4af37]" /> Sanctum ELO Divisions
        </h4>
        <div className="space-y-2 mb-6">
          {allTiers.map((tier) => {
            const isCurrent = currentTier.id === tier.id;
            return (
              <div
                key={tier.id}
                className={`flex items-center justify-between p-3.5 rounded-lg border transition-all ${
                  isCurrent
                    ? 'bg-[#d4af37]/15 border-[#ffd700] shadow-[0_0_15px_rgba(212,175,55,0.2)]'
                    : 'bg-black/40 border-white/10 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{tier.icon}</span>
                  <div>
                    <span
                      className="font-['Cinzel'] font-bold text-sm tracking-wider"
                      style={{ color: tier.color }}
                    >
                      {tier.name}
                    </span>
                    <div className="text-xs text-[#a0a5b5] font-['JetBrains_Mono']">
                      {tier.minMMR} – {tier.maxMMR >= 9999 ? 'MAX' : `${tier.maxMMR} MMR`}
                    </div>
                  </div>
                </div>

                {isCurrent && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-[#ffd700]/20 border border-[#ffd700] text-[#ffd700] font-['Cinzel'] font-semibold tracking-wider">
                    CURRENT RANK
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Scoring Rules */}
        <div className="p-4 rounded-lg bg-black/40 border border-white/10 text-xs text-[#a0a5b5] space-y-1.5">
          <div className="flex items-center gap-2 font-['Cinzel'] font-bold text-[#dfb76c]">
            <Award className="w-4 h-4" /> Ranked Scoring Mechanics
          </div>
          <p>
            • Every Ranked Match win yields <strong className="text-green-400">+28 MMR</strong>. Defeats deduct <strong className="text-red-400">-18 MMR</strong>.
          </p>
          <p>
            • Win streaks of 3 or more grant double XP bonuses to unlock seasonal cosmetics.
          </p>
          <p>
            • Matches use Blitz 3+2 or Rapid 5+0 clocks with strict checkmate validation.
          </p>
        </div>
      </div>
    </div>
  );
};
