import React, { useState, useEffect } from 'react';
import {
  ChessPiece,
  GameMode,
  Move,
  PieceColor,
  PieceType,
  PlayerProfile,
  PlayerRankTier,
  BossLevel,
} from '../types/chess';
import {
  Trophy,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  Lightbulb,
  Flag,
  Handshake,
  Swords,
  Globe,
  Users,
  Eye,
  EyeOff,
  Flame,
  ChevronRight,
  Sparkles,
  Palette,
} from 'lucide-react';
import { sound } from '../logic/audioSynth';

interface GothicHUDProps {
  engineTurn: PieceColor;
  gameState: string;
  playerColor: PieceColor;
  gameMode: GameMode;
  profile: PlayerProfile;
  currentTier: PlayerRankTier;
  boss?: BossLevel;
  bossDialogue?: string;
  whiteTime: number; // in seconds
  blackTime: number; // in seconds
  moveHistory: Move[];
  capturedMaterial: {
    whiteAdvantage: number;
    capturedByWhite: PieceType[];
    capturedByBlack: PieceType[];
  };
  cameraPreset: 'player_w' | 'player_b' | 'overhead' | 'side' | 'cinematic';
  activeTheme: 'sanctum' | 'blood_moon' | 'frozen_cathedral' | 'golden_citadel';
  isThinking: boolean;
  hintMove: Move | null;
  onSetCamera: (preset: 'player_w' | 'player_b' | 'overhead' | 'side' | 'cinematic') => void;
  onSetTheme: (theme: 'sanctum' | 'blood_moon' | 'frozen_cathedral' | 'golden_citadel') => void;
  onSelectMode: (mode: GameMode) => void;
  onUndo: () => void;
  onRequestHint: () => void;
  onResign: () => void;
  onDrawOffer: () => void;
  onOpenRankModal: () => void;
  onOpenCampaignModal: () => void;
  onOpenOnlineModal: () => void;
}

export const GothicHUD: React.FC<GothicHUDProps> = ({
  engineTurn,
  gameState,
  playerColor,
  gameMode,
  profile,
  currentTier,
  boss,
  bossDialogue,
  whiteTime,
  blackTime,
  moveHistory,
  capturedMaterial,
  cameraPreset,
  activeTheme,
  isThinking,
  hintMove,
  onSetCamera,
  onSetTheme,
  onSelectMode,
  onUndo,
  onRequestHint,
  onResign,
  onDrawOffer,
  onOpenRankModal,
  onOpenCampaignModal,
  onOpenOnlineModal,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUiHidden, setIsUiHidden] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Keyboard shortcut [H] to toggle UI visibility for pure cinematic beauty
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setIsUiHidden((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    sound.enabled = !next;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const pieceSymbols: Record<PieceType, { w: string; b: string }> = {
    p: { w: '♙', b: '♟' },
    n: { w: '♘', b: '♞' },
    b: { w: '♗', b: '♝' },
    r: { w: '♖', b: '♜' },
    q: { w: '♕', b: '♛' },
    k: { w: '♔', b: '♚' },
  };

  if (isUiHidden) {
    return (
      <button
        onClick={() => setIsUiHidden(false)}
        className="fixed bottom-6 right-6 z-40 p-3 rounded-full bg-black/60 border border-[#d4af37]/40 text-[#dfb76c] hover:text-white backdrop-blur-md shadow-2xl transition-all"
        title="Show HUD [Press H]"
      >
        <Eye className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 md:p-6 select-none overflow-hidden font-['Montserrat']">
      {/* ============================================================ */}
      {/* 1. TOP HEADER BAR: PLAYER STATS, MODE, CLOCKS, OPPONENT      */}
      {/* ============================================================ */}
      <header className="pointer-events-auto flex items-start justify-between gap-3 w-full max-w-7xl mx-auto">
        {/* Left: Player Profile Card */}
        <div
          onClick={onOpenRankModal}
          className="flex items-center gap-3 p-2.5 md:p-3 rounded-xl gothic-panel-gold border border-[#d4af37]/40 hover:border-[#ffd700] cursor-pointer transition-all hover:scale-[1.02] shadow-[0_4px_20px_rgba(0,0,0,0.6)]"
        >
          <div className="relative">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-black/60 border border-[#d4af37]/50 flex items-center justify-center text-2xl shadow-inner">
              {currentTier.icon}
            </div>
            {profile.streak > 1 && (
              <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded-full bg-amber-500 text-[10px] font-bold text-black flex items-center shadow-[0_0_8px_#f59e0b]">
                <Flame className="w-2.5 h-2.5 fill-black" />
                {profile.streak}
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-['Cinzel'] font-bold text-sm md:text-base text-white">
                {profile.username}
              </span>
              <span
                className="text-[10px] px-1.5 py-0.5 rounded font-['Cinzel'] font-semibold tracking-wider uppercase border"
                style={{
                  color: currentTier.color,
                  borderColor: `${currentTier.color}55`,
                  backgroundColor: `${currentTier.color}15`,
                }}
              >
                {currentTier.name}
              </span>
            </div>
            <div className="text-xs font-['JetBrains_Mono'] text-[#dfb76c] flex items-center gap-2">
              <span>{profile.mmr} MMR</span>
              <span className="text-white/40">•</span>
              <span className="text-[#a0a5b5]">Lv.{profile.level}</span>
            </div>
          </div>
        </div>

        {/* Center: Match Mode Badge & Turn Indicator */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          {/* Mode Switcher Pills */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-black/70 border border-white/10 backdrop-blur-md shadow-lg text-[11px] font-['Cinzel']">
            <button
              onClick={() => onSelectMode('ranked')}
              className={`px-3 py-1 rounded flex items-center gap-1.5 transition-all ${
                gameMode === 'ranked'
                  ? 'bg-gradient-to-r from-[#d4af37] to-[#b8860b] text-black font-bold shadow-[0_0_12px_rgba(212,175,55,0.4)]'
                  : 'text-[#a0a5b5] hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" /> Ranked
            </button>
            <button
              onClick={onOpenCampaignModal}
              className={`px-3 py-1 rounded flex items-center gap-1.5 transition-all ${
                gameMode === 'campaign'
                  ? 'bg-gradient-to-r from-red-600 to-red-800 text-white font-bold shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                  : 'text-[#a0a5b5] hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" /> Campaign
            </button>
            <button
              onClick={onOpenOnlineModal}
              className={`px-3 py-1 rounded flex items-center gap-1.5 transition-all ${
                gameMode === 'online'
                  ? 'bg-gradient-to-r from-cyan-600 to-cyan-800 text-white font-bold shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                  : 'text-[#a0a5b5] hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" /> Online
            </button>
            <button
              onClick={() => onSelectMode('local')}
              className={`px-3 py-1 rounded flex items-center gap-1.5 transition-all ${
                gameMode === 'local'
                  ? 'bg-gradient-to-r from-neutral-600 to-neutral-800 text-white font-bold'
                  : 'text-[#a0a5b5] hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Local
            </button>
          </div>

          {/* Turn Banner with Active Gemstone */}
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/80 border border-[#d4af37]/30 shadow-md">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                engineTurn === 'w'
                  ? 'bg-amber-200 shadow-[0_0_8px_#fef08a]'
                  : 'bg-red-500 shadow-[0_0_8px_#ef4444]'
              } ${isThinking ? 'animate-ping' : ''}`}
            />
            <span className="font-['Cinzel'] font-bold text-xs tracking-wider text-[#ede6d6] uppercase">
              {isThinking
                ? 'AI Deciding Strike...'
                : engineTurn === 'w'
                ? "White's Turn"
                : "Black's Turn"}
            </span>
          </div>

          {/* In-Check Alert Banner */}
          {gameState === 'check' && (
            <div className="px-4 py-1 rounded-full bg-red-950/90 border border-red-500 text-red-200 text-xs font-['Cinzel'] font-bold tracking-widest uppercase shadow-[0_0_18px_rgba(239,68,68,0.7)] animate-bounce">
              ⚠️ KING UNDER SIEGE (CHECK)
            </div>
          )}

          {/* Campaign Boss Speech Bubble */}
          {gameMode === 'campaign' && bossDialogue && (
            <div className="max-w-xs px-3 py-1.5 rounded-lg bg-black/90 border border-red-500/40 text-[11px] text-[#ffd700] italic shadow-lg flex items-center gap-2 animate-in fade-in">
              <span className="text-base">{boss?.avatar}</span>
              <span>"{bossDialogue}"</span>
            </div>
          )}
        </div>

        {/* Right: Opponent Card & Clocks */}
        <div className="flex items-center gap-3">
          {/* Dual Clocks */}
          <div className="flex flex-col gap-1 text-right font-['JetBrains_Mono']">
            {/* White Clock */}
            <div
              className={`px-3 py-1 rounded-lg border text-xs flex items-center gap-2 justify-end ${
                engineTurn === 'w'
                  ? whiteTime < 30
                    ? 'bg-red-950/80 border-red-500 text-red-300 animate-pulse'
                    : 'bg-black/80 border-[#d4af37] text-[#ffd700] shadow-[0_0_10px_rgba(212,175,55,0.3)]'
                  : 'bg-black/50 border-white/10 text-[#a0a5b5]'
              }`}
            >
              <span className="text-[10px] font-['Cinzel'] uppercase text-[#a0a5b5]">W:</span>
              <span className="font-bold">{formatTime(whiteTime)}</span>
            </div>

            {/* Black Clock */}
            <div
              className={`px-3 py-1 rounded-lg border text-xs flex items-center gap-2 justify-end ${
                engineTurn === 'b'
                  ? blackTime < 30
                    ? 'bg-red-950/80 border-red-500 text-red-300 animate-pulse'
                    : 'bg-black/80 border-[#d4af37] text-[#ffd700] shadow-[0_0_10px_rgba(212,175,55,0.3)]'
                  : 'bg-black/50 border-white/10 text-[#a0a5b5]'
              }`}
            >
              <span className="text-[10px] font-['Cinzel'] uppercase text-[#a0a5b5]">B:</span>
              <span className="font-bold">{formatTime(blackTime)}</span>
            </div>
          </div>

          {/* Opponent Portrait */}
          <div className="flex items-center gap-2.5 p-2.5 md:p-3 rounded-xl gothic-panel border border-white/15">
            <div className="text-right hidden sm:block">
              <div className="font-['Cinzel'] font-bold text-sm text-white">
                {gameMode === 'campaign'
                  ? boss?.name || 'Sanctum Boss'
                  : gameMode === 'ranked'
                  ? 'Ranked Master'
                  : gameMode === 'online'
                  ? 'Opponent (Black)'
                  : 'Player 2'}
              </div>
              <div className="text-xs text-[#a0a5b5] font-['JetBrains_Mono']">
                {gameMode === 'campaign'
                  ? `Depth ${boss?.depth}`
                  : gameMode === 'ranked'
                  ? `${profile.mmr + 35} MMR`
                  : 'Local Guest'}
              </div>
            </div>
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-black/60 border border-white/20 flex items-center justify-center text-2xl shadow-inner">
              {gameMode === 'campaign' ? boss?.avatar || '💀' : '♟️'}
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* 2. SIDE MOVE HISTORY & CAPTURED MATERIAL PANEL               */}
      {/* ============================================================ */}
      <aside className="pointer-events-auto absolute left-3 md:left-6 top-24 bottom-24 w-56 flex flex-col justify-between pointer-events-none">
        {/* Move History Log */}
        <div
          className={`pointer-events-auto flex flex-col max-h-[50vh] p-3 rounded-xl gothic-panel border border-[#d4af37]/25 shadow-xl transition-all ${
            isHistoryOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <span className="font-['Cinzel'] text-xs font-bold uppercase tracking-wider text-[#dfb76c]">
              Altar Chronicle
            </span>
            <span className="text-[10px] font-['JetBrains_Mono'] text-[#a0a5b5]">
              {moveHistory.length} moves
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1 font-['JetBrains_Mono'] text-xs">
            {moveHistory.length === 0 ? (
              <div className="text-[#a0a5b5] text-[11px] italic text-center py-4">
                No blood drawn yet.
              </div>
            ) : (
              Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, idx) => {
                const whiteMove = moveHistory[idx * 2];
                const blackMove = moveHistory[idx * 2 + 1];
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-0.5 px-1 rounded hover:bg-white/5"
                  >
                    <span className="text-[#a0a5b5] w-6 text-[11px]">{idx + 1}.</span>
                    <span
                      className={`flex-1 ${
                        whiteMove?.captured ? 'text-red-400 font-bold' : 'text-neutral-200'
                      }`}
                    >
                      {whiteMove?.notation}
                    </span>
                    <span
                      className={`flex-1 text-right ${
                        blackMove?.captured ? 'text-red-400 font-bold' : 'text-neutral-300'
                      }`}
                    >
                      {blackMove?.notation || ''}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Captured Pieces Material Advantage */}
          <div className="pt-2 mt-2 border-t border-white/10 text-xs">
            {/* White captured */}
            <div className="flex items-center justify-between text-neutral-300">
              <span className="text-[10px] text-[#a0a5b5]">White captures:</span>
              <div className="flex items-center gap-0.5 text-sm">
                {capturedMaterial.capturedByWhite.map((t, i) => (
                  <span key={i}>{pieceSymbols[t].b}</span>
                ))}
                {capturedMaterial.whiteAdvantage > 0 && (
                  <span className="text-[10px] font-bold text-green-400 ml-1">
                    +{capturedMaterial.whiteAdvantage}
                  </span>
                )}
              </div>
            </div>

            {/* Black captured */}
            <div className="flex items-center justify-between text-neutral-300 mt-0.5">
              <span className="text-[10px] text-[#a0a5b5]">Black captures:</span>
              <div className="flex items-center gap-0.5 text-sm">
                {capturedMaterial.capturedByBlack.map((t, i) => (
                  <span key={i}>{pieceSymbols[t].w}</span>
                ))}
                {capturedMaterial.whiteAdvantage < 0 && (
                  <span className="text-[10px] font-bold text-red-400 ml-1">
                    +{Math.abs(capturedMaterial.whiteAdvantage)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tactical Coach Hint Box */}
        {hintMove && (
          <div className="pointer-events-auto p-3 rounded-xl bg-gradient-to-br from-amber-950/90 to-black border border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.3)] animate-in fade-in">
            <div className="flex items-center gap-1.5 font-['Cinzel'] font-bold text-xs text-amber-300 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Sanctum Oracle Hint</span>
            </div>
            <p className="text-xs text-white font-['JetBrains_Mono']">
              Recommended Move:{' '}
              <strong className="text-amber-400 text-sm">{hintMove.notation}</strong>
            </p>
            <p className="text-[10px] text-[#a0a5b5] mt-1">
              Controls high-value central lanes and limits opponent mobility.
            </p>
          </div>
        )}
      </aside>

      {/* ============================================================ */}
      {/* 3. SLEEK FLOATING BOTTOM DOCK: CAMERAS, TACTICAL ACTIONS     */}
      {/* ============================================================ */}
      <footer className="pointer-events-auto flex flex-col items-center gap-2 w-full max-w-4xl mx-auto">
        {/* Theme Picker Dropdown if open */}
        {showThemePicker && (
          <div className="flex items-center gap-2 p-2 rounded-xl gothic-panel-gold border border-[#d4af37]/50 shadow-2xl animate-in slide-in-from-bottom-2">
            {(
              [
                { id: 'sanctum', name: 'Sanctum Altar', color: '#d4af37' },
                { id: 'blood_moon', name: 'Blood Moon', color: '#ef4444' },
                { id: 'frozen_cathedral', name: 'Frozen Cathedral', color: '#38bdf8' },
                { id: 'golden_citadel', name: 'Golden Citadel', color: '#ffd700' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  onSetTheme(t.id);
                  setShowThemePicker(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-['Cinzel'] font-semibold flex items-center gap-1.5 border transition-all ${
                  activeTheme === t.id
                    ? 'bg-[#d4af37]/30 border-[#ffd700] text-white'
                    : 'bg-black/60 border-white/10 text-[#a0a5b5] hover:text-white'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Main Dock Container */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl gothic-panel-gold border border-[#d4af37]/40 backdrop-blur-xl shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
          {/* Camera Presets Selector */}
          <div className="flex items-center gap-1 pr-3 border-r border-white/10">
            <button
              onClick={() => onSetCamera('player_w')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-['Cinzel'] tracking-wider transition-all ${
                cameraPreset === 'player_w'
                  ? 'bg-[#d4af37]/30 border border-[#ffd700] text-[#ffd700]'
                  : 'text-[#a0a5b5] hover:text-white hover:bg-white/5'
              }`}
              title="White Player Camera"
            >
              ♔ White
            </button>
            <button
              onClick={() => onSetCamera('player_b')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-['Cinzel'] tracking-wider transition-all ${
                cameraPreset === 'player_b'
                  ? 'bg-[#d4af37]/30 border border-[#ffd700] text-[#ffd700]'
                  : 'text-[#a0a5b5] hover:text-white hover:bg-white/5'
              }`}
              title="Black Player Camera"
            >
              ♚ Black
            </button>
            <button
              onClick={() => onSetCamera('overhead')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-['Cinzel'] tracking-wider transition-all ${
                cameraPreset === 'overhead'
                  ? 'bg-[#d4af37]/30 border border-[#ffd700] text-[#ffd700]'
                  : 'text-[#a0a5b5] hover:text-white hover:bg-white/5'
              }`}
              title="Tactical Overhead 2D/3D View"
            >
              👁 2D/3D
            </button>
            <button
              onClick={() => onSetCamera('side')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-['Cinzel'] tracking-wider transition-all ${
                cameraPreset === 'side'
                  ? 'bg-[#d4af37]/30 border border-[#ffd700] text-[#ffd700]'
                  : 'text-[#a0a5b5] hover:text-white hover:bg-white/5'
              }`}
              title="Side Profile View"
            >
              📐 Side
            </button>
            <button
              onClick={() => onSetCamera('cinematic')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-['Cinzel'] tracking-wider transition-all ${
                cameraPreset === 'cinematic'
                  ? 'bg-[#d4af37]/30 border border-[#ffd700] text-[#ffd700]'
                  : 'text-[#a0a5b5] hover:text-white hover:bg-white/5'
              }`}
              title="Wide Cathedral View"
            >
              🎥 Cinematic
            </button>
          </div>

          {/* Tactical Game Actions */}
          <div className="flex items-center gap-1.5">
            {/* Undo */}
            <button
              disabled={gameMode === 'ranked'}
              onClick={onUndo}
              className="p-2 rounded-lg text-[#a0a5b5] hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              title={gameMode === 'ranked' ? 'Undo disabled in Ranked' : 'Undo Move'}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Hint */}
            <button
              onClick={onRequestHint}
              className="p-2 rounded-lg text-[#dfb76c] hover:text-[#ffd700] hover:bg-white/10 transition-all"
              title="Request Oracle Hint"
            >
              <Lightbulb className="w-4 h-4" />
            </button>

            {/* Resign */}
            <button
              onClick={onResign}
              className="p-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-950/40 transition-all"
              title="Resign Battle"
            >
              <Flag className="w-4 h-4" />
            </button>

            {/* Draw Offer */}
            <button
              onClick={onDrawOffer}
              className="p-2 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-white/10 transition-all"
              title="Propose Stalemate Draw"
            >
              <Handshake className="w-4 h-4" />
            </button>
          </div>

          {/* Environment & App Settings */}
          <div className="flex items-center gap-1.5 pl-3 border-l border-white/10">
            {/* Theme switcher */}
            <button
              onClick={() => setShowThemePicker((prev) => !prev)}
              className="p-2 rounded-lg text-[#dfb76c] hover:text-white hover:bg-white/10 transition-all"
              title="Change Cathedral Atmosphere Theme"
            >
              <Palette className="w-4 h-4" />
            </button>

            {/* Audio Toggle */}
            <button
              onClick={toggleSound}
              className="p-2 rounded-lg text-[#a0a5b5] hover:text-white hover:bg-white/10 transition-all"
              title={isMuted ? 'Unmute Web Audio' : 'Mute Web Audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg text-[#a0a5b5] hover:text-white hover:bg-white/10 transition-all"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Hide HUD */}
            <button
              onClick={() => setIsUiHidden(true)}
              className="p-2 rounded-lg text-[#a0a5b5] hover:text-white hover:bg-white/10 transition-all"
              title="Hide HUD for Cinematic Screenshots [Key H]"
            >
              <EyeOff className="w-4 h-4" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
