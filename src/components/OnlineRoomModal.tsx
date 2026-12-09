import React, { useState } from 'react';
import { Globe, Users, Copy, Check, X, Play } from 'lucide-react';

interface OnlineRoomModalProps {
  currentRoomCode: string;
  isHost: boolean;
  isConnected: boolean;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onClose: () => void;
}

export const OnlineRoomModal: React.FC<OnlineRoomModalProps> = ({
  currentRoomCode,
  isHost,
  isConnected,
  onCreateRoom,
  onJoinRoom,
  onClose,
}) => {
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(currentRoomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-lg p-6 md:p-8 rounded-xl gothic-panel-gold border border-[#d4af37]/60 shadow-[0_0_60px_rgba(212,175,55,0.25)] text-[#ede6d6]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg bg-black/40 border border-[#d4af37]/30 text-[#a0a5b5] hover:text-white hover:border-[#ffd700] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-900/40 to-black/60 border border-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
            <Globe className="w-8 h-8 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-2xl font-['Cinzel'] font-bold text-[#dfb76c] tracking-wider uppercase">
              Online Sanctum Chamber
            </h2>
            <p className="text-xs text-[#a0a5b5]">
              Real-time cross-window battle chamber. Play against a friend in another browser window or tab!
            </p>
          </div>
        </div>

        {/* Current Room Status */}
        {currentRoomCode ? (
          <div className="p-5 rounded-xl bg-black/60 border border-[#d4af37]/40 mb-6 text-center">
            <div className="text-xs font-['Cinzel'] text-[#a0a5b5] uppercase tracking-wider mb-1">
              Active Chamber Code
            </div>
            <div className="flex items-center justify-center gap-3 my-2">
              <span className="text-3xl font-['JetBrains_Mono'] font-bold text-[#ffd700] tracking-widest bg-black/50 px-4 py-2 rounded-lg border border-[#ffd700]/40">
                {currentRoomCode}
              </span>
              <button
                onClick={handleCopy}
                className="p-3 rounded-lg bg-[#d4af37]/20 border border-[#d4af37]/50 hover:bg-[#d4af37]/40 text-[#ffd700] transition-all"
                title="Copy Room Code"
              >
                {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>

            <div className="mt-3 flex items-center justify-center gap-2 text-xs">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isConnected ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-amber-500 animate-ping'
                }`}
              />
              <span className="font-['Cinzel'] tracking-wider">
                {isConnected
                  ? 'Challenger Connected! Battle Ready.'
                  : isHost
                  ? 'Waiting for challenger to join in another window...'
                  : 'Connected to Host chamber.'}
              </span>
            </div>
            <p className="text-[11px] text-[#a0a5b5] mt-2">
              {isHost ? 'You play as WHITE.' : 'You play as BLACK.'} Open another browser tab to test!
            </p>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            {/* Host Section */}
            <div className="p-5 rounded-xl bg-black/50 border border-white/10 hover:border-[#d4af37]/40 transition-colors">
              <h4 className="font-['Cinzel'] font-bold text-base text-white mb-1 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#dfb76c]" /> Host a New Sanctum Chamber
              </h4>
              <p className="text-xs text-[#a0a5b5] mb-4">
                Generates a secure chamber code to share with your opponent. You play as White (First Move).
              </p>
              <button
                onClick={onCreateRoom}
                className="w-full py-2.5 rounded-lg gothic-button-primary text-xs uppercase tracking-wider font-['Cinzel'] flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" /> Create Chamber (Play White)
              </button>
            </div>

            {/* Join Section */}
            <div className="p-5 rounded-xl bg-black/50 border border-white/10 hover:border-[#d4af37]/40 transition-colors">
              <h4 className="font-['Cinzel'] font-bold text-base text-white mb-1 flex items-center gap-2">
                <Globe className="w-4 h-4 text-cyan-400" /> Join an Existing Chamber
              </h4>
              <p className="text-xs text-[#a0a5b5] mb-3">
                Enter the chamber code provided by the host. You play as Black.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. SANC-49"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  className="flex-1 px-4 py-2 bg-black/60 border border-white/20 rounded-lg text-white font-['JetBrains_Mono'] uppercase tracking-widest text-sm focus:outline-none focus:border-[#ffd700]"
                />
                <button
                  disabled={!inputCode.trim()}
                  onClick={() => onJoinRoom(inputCode.trim())}
                  className="px-5 py-2 rounded-lg gothic-button disabled:opacity-40 text-xs uppercase tracking-wider font-['Cinzel'] font-bold"
                >
                  Join
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="text-center">
          <button
            onClick={onClose}
            className="text-xs text-[#a0a5b5] hover:text-white underline font-['Cinzel']"
          >
            Return to Arena
          </button>
        </div>
      </div>
    </div>
  );
};
