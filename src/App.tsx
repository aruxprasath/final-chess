import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChessEngine } from './logic/chessEngine';
import { ChessAI, CAMPAIGN_BOSSES } from './logic/chessAI';
import { sound } from './logic/audioSynth';
import {
  BoardCoord,
  BossLevel,
  GameMode,
  Move,
  PieceColor,
  PieceType,
  PlayerProfile,
  PlayerRankTier,
} from './types/chess';
import { ChessScene } from './3d/ChessScene';
import { GothicHUD } from './components/GothicHUD';
import { PromotionModal } from './components/PromotionModal';
import { GameOverModal } from './components/GameOverModal';
import { CampaignModal } from './components/CampaignModal';
import { OnlineRoomModal } from './components/OnlineRoomModal';
import { RankInfoModal } from './components/RankInfoModal';

export const RANK_TIERS: PlayerRankTier[] = [
  { id: 'bronze', name: 'Novice Acolyte', minMMR: 0, maxMMR: 1099, color: '#cd7f32', icon: '🥉' },
  { id: 'silver', name: 'Sanctum Guardian', minMMR: 1100, maxMMR: 1299, color: '#c0c0c0', icon: '🥈' },
  { id: 'gold', name: 'Arcane Knight', minMMR: 1300, maxMMR: 1599, color: '#ffd700', icon: '🥇' },
  { id: 'platinum', name: 'Grand Inquisitor', minMMR: 1600, maxMMR: 1899, color: '#00e5ff', icon: '💎' },
  { id: 'master', name: 'Archmage Supreme', minMMR: 1900, maxMMR: 9999, color: '#e040fb', icon: '👑' },
];

export function getTierForMMR(mmr: number): PlayerRankTier {
  for (const t of RANK_TIERS) {
    if (mmr >= t.minMMR && mmr <= t.maxMMR) return t;
  }
  return RANK_TIERS[0];
}

const STORAGE_KEY = 'futecx_sanctum_chess_profile_v3';

export const App: React.FC = () => {
  // Engine instance
  const [engine, setEngine] = useState<ChessEngine>(() => new ChessEngine());
  const [engineVersion, setEngineVersion] = useState<number>(0);

  // Player Profile state
  const [profile, setProfile] = useState<PlayerProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      username: 'Acolyte Sorcerer',
      mmr: 1000,
      level: 1,
      xp: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
      highestMMR: 1000,
      campaignLevel: 1,
    };
  });

  // Save profile on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {}
  }, [profile]);

  // Game Settings
  const [gameMode, setGameMode] = useState<GameMode>('ranked');
  const [playerColor, setPlayerColor] = useState<PieceColor>('w');
  const [selectedBoss, setSelectedBoss] = useState<BossLevel>(CAMPAIGN_BOSSES[0]);
  const [bossDialogue, setBossDialogue] = useState<string>('');
  const [activeTheme, setActiveTheme] = useState<'sanctum' | 'blood_moon' | 'frozen_cathedral' | 'golden_citadel'>('sanctum');
  const [cameraPreset, setCameraPreset] = useState<'player_w' | 'player_b' | 'overhead' | 'side' | 'cinematic'>('player_w');

  // Interaction & Combat state
  const [selectedCoord, setSelectedCoord] = useState<BoardCoord | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [isCombatActive, setIsCombatActive] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [hintMove, setHintMove] = useState<Move | null>(null);

  // Promotion prompt state
  const [pendingPromotion, setPendingPromotion] = useState<{ from: BoardCoord; to: BoardCoord } | null>(null);

  // Clocks (Blitz: 180s = 3m)
  const [whiteTime, setWhiteTime] = useState<number>(180);
  const [blackTime, setBlackTime] = useState<number>(180);

  // Modals
  const [showGameOver, setShowGameOver] = useState<boolean>(false);
  const [gameOverReason, setGameOverReason] = useState<'checkmate' | 'stalemate' | 'draw_material' | 'draw_50moves' | 'timeout' | 'resignation'>('checkmate');
  const [gameOverWinner, setGameOverWinner] = useState<PieceColor | 'draw' | null>(null);
  const [prevMMR, setPrevMMR] = useState<number>(1000);
  const [showRankModal, setShowRankModal] = useState<boolean>(false);
  const [showCampaignModal, setShowCampaignModal] = useState<boolean>(false);
  const [showOnlineModal, setShowOnlineModal] = useState<boolean>(false);

  // Online Multiplayer BroadcastChannel
  const [onlineRoomCode, setOnlineRoomCode] = useState<string>('');
  const [isOnlineHost, setIsOnlineHost] = useState<boolean>(false);
  const [isOnlineConnected, setIsOnlineConnected] = useState<boolean>(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Sync theme with boss if in campaign mode
  useEffect(() => {
    if (gameMode === 'campaign') {
      setActiveTheme(selectedBoss.theme);
    }
  }, [gameMode, selectedBoss]);

  // Setup broadcast channel for online cross-window multiplayer
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const channel = new BroadcastChannel('futecx_chess_sanctum_net');
    channelRef.current = channel;

    channel.onmessage = (event) => {
      const data = event.data;
      if (!data) return;

      if (data.type === 'ROOM_PING' && isOnlineHost && data.roomCode === onlineRoomCode) {
        channel.postMessage({ type: 'ROOM_PONG', roomCode: onlineRoomCode });
        setIsOnlineConnected(true);
      } else if (data.type === 'ROOM_PONG' && !isOnlineHost && data.roomCode === onlineRoomCode) {
        setIsOnlineConnected(true);
      } else if (data.type === 'ONLINE_MOVE' && data.roomCode === onlineRoomCode) {
        // Opponent played a move
        const { from, to, promo } = data;
        const executed = engine.makeMove(from.row, from.col, to.row, to.col, promo);
        if (executed) {
          setLastMove(executed);
          setEngineVersion((v) => v + 1);
        }
      } else if (data.type === 'ONLINE_RESIGN' && data.roomCode === onlineRoomCode) {
        triggerGameOver('resignation', playerColor);
      }
    };

    return () => {
      channel.close();
    };
  }, [isOnlineHost, onlineRoomCode, engine, playerColor]);

  // Chess Clocks Interval
  useEffect(() => {
    if (engine.gameState !== 'active' && engine.gameState !== 'check') return;
    if (isCombatActive) return; // Clocks pause during combat sequences

    const timer = setInterval(() => {
      if (engine.turn === 'w') {
        setWhiteTime((prev) => {
          if (prev <= 1) {
            triggerGameOver('timeout', 'b');
            return 0;
          }
          if (prev <= 15) sound.playLowTimeTick();
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev <= 1) {
            triggerGameOver('timeout', 'w');
            return 0;
          }
          if (prev <= 15) sound.playLowTimeTick();
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [engine.turn, engine.gameState, isCombatActive]);

  // Trigger Match Completion Ceremony
  const triggerGameOver = useCallback(
    (
      reason: 'checkmate' | 'stalemate' | 'draw_material' | 'draw_50moves' | 'timeout' | 'resignation',
      forcedWinner?: PieceColor | 'draw'
    ) => {
      const w = forcedWinner !== undefined ? forcedWinner : engine.winner;
      setGameOverReason(reason);
      setGameOverWinner(w);
      setPrevMMR(profile.mmr);

      const isWin = w === playerColor;
      const isDraw = w === 'draw';

      // Calculate MMR & Progress updates
      let newMMR = profile.mmr;
      let newWins = profile.wins;
      let newLosses = profile.losses;
      let newDraws = profile.draws;
      let newStreak = profile.streak;
      let newCampLvl = profile.campaignLevel;

      if (gameMode === 'ranked') {
        if (isWin) {
          newMMR += 28;
          newWins += 1;
          newStreak += 1;
        } else if (isDraw) {
          newDraws += 1;
          newStreak = 0;
        } else {
          newMMR = Math.max(100, newMMR - 18);
          newLosses += 1;
          newStreak = 0;
        }
      } else if (gameMode === 'campaign') {
        if (isWin) {
          newWins += 1;
          newStreak += 1;
          if (selectedBoss.level === profile.campaignLevel && profile.campaignLevel < 10) {
            newCampLvl += 1;
          }
        } else if (!isDraw) {
          newLosses += 1;
          newStreak = 0;
        }
      }

      setProfile((prev) => ({
        ...prev,
        mmr: newMMR,
        highestMMR: Math.max(prev.highestMMR, newMMR),
        wins: newWins,
        losses: newLosses,
        draws: newDraws,
        streak: newStreak,
        campaignLevel: newCampLvl,
        xp: prev.xp + (isWin ? 100 : 35),
        level: Math.floor((prev.xp + (isWin ? 100 : 35)) / 500) + 1,
      }));

      setShowGameOver(true);
    },
    [engine.winner, playerColor, profile, gameMode, selectedBoss]
  );

  // Monitor engine gameState for checkmate or draw
  useEffect(() => {
    if (engine.gameState === 'checkmate') {
      triggerGameOver('checkmate');
    } else if (engine.gameState === 'stalemate') {
      triggerGameOver('stalemate');
    } else if (engine.gameState === 'draw_material') {
      triggerGameOver('draw_material');
    } else if (engine.gameState === 'draw_50moves') {
      triggerGameOver('draw_50moves');
    } else if (engine.gameState === 'check') {
      sound.playCheck();
      if (gameMode === 'campaign') {
        setBossDialogue(selectedBoss.dialogueCheck);
      }
    }
  }, [engine.gameState, engineVersion, triggerGameOver, gameMode, selectedBoss]);

  // Handle AI turn when playing vs AI (Ranked or Campaign)
  useEffect(() => {
    const isAiTurn =
      (gameMode === 'ranked' && engine.turn === 'b') ||
      (gameMode === 'campaign' && engine.turn !== playerColor);

    if (!isAiTurn || isCombatActive || engine.gameState !== 'active' && engine.gameState !== 'check') {
      return;
    }

    setIsThinking(true);

    const depth = gameMode === 'campaign' ? selectedBoss.depth : 3;
    const thinkTime = 400 + Math.random() * 450;

    const timer = setTimeout(() => {
      const best = ChessAI.getBestMove(engine, depth);
      setIsThinking(false);

      if (best) {
        const executed = engine.makeMove(
          best.from.row,
          best.from.col,
          best.to.row,
          best.to.col,
          best.promotion || 'q'
        );

        if (executed) {
          if (executed.captured && gameMode === 'campaign') {
            setBossDialogue(selectedBoss.dialogueCapture);
          }
          setLastMove(executed);
          setEngineVersion((v) => v + 1);
        }
      }
    }, thinkTime);

    return () => clearTimeout(timer);
  }, [engine.turn, engine.gameState, isCombatActive, gameMode, selectedBoss, playerColor, engine]);

  // Click on Chessboard Tile
  const handleTileClick = useCallback(
    (coord: BoardCoord) => {
      if (isCombatActive || isThinking) return;

      // Online check: can only move on your turn
      if (gameMode === 'online' && engine.turn !== playerColor) return;
      // Ranked/Campaign check: human is White by default
      if ((gameMode === 'ranked' || gameMode === 'campaign') && engine.turn !== playerColor) return;

      const pieceOnTile = engine.board[coord.row][coord.col];

      // If already selected a piece, check if clicked square is a legal destination
      if (selectedCoord) {
        const matchingLegal = legalMoves.find(
          (m) => m.to.row === coord.row && m.to.col === coord.col
        );

        if (matchingLegal) {
          // Check for Pawn Promotion
          const isPawn = matchingLegal.piece === 'p';
          const isFinalRank = coord.row === 0 || coord.row === 7;

          if (isPawn && isFinalRank) {
            setPendingPromotion({ from: selectedCoord, to: coord });
            setSelectedCoord(null);
            setLegalMoves([]);
            return;
          }

          // Execute Move
          const executed = engine.makeMove(
            selectedCoord.row,
            selectedCoord.col,
            coord.row,
            coord.col,
            'q'
          );

          if (executed) {
            setLastMove(executed);
            setSelectedCoord(null);
            setLegalMoves([]);
            setEngineVersion((v) => v + 1);
            setHintMove(null);

            // Broadcast if online
            if (gameMode === 'online' && channelRef.current && onlineRoomCode) {
              channelRef.current.postMessage({
                type: 'ONLINE_MOVE',
                roomCode: onlineRoomCode,
                from: selectedCoord,
                to: coord,
                promo: 'q',
              });
            }
          }
          return;
        }
      }

      // If clicked on own piece: select it and calculate legal moves
      if (pieceOnTile && pieceOnTile.color === engine.turn) {
        setSelectedCoord(coord);
        const legals = engine.getLegalMoves(coord.row, coord.col);
        setLegalMoves(legals);
      } else {
        setSelectedCoord(null);
        setLegalMoves([]);
      }
    },
    [isCombatActive, isThinking, gameMode, engine, playerColor, selectedCoord, legalMoves, onlineRoomCode]
  );

  // Complete Pawn Promotion Choice
  const handleSelectPromotion = (promo: PieceType) => {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    const executed = engine.makeMove(from.row, from.col, to.row, to.col, promo);
    if (executed) {
      setLastMove(executed);
      setEngineVersion((v) => v + 1);

      if (gameMode === 'online' && channelRef.current && onlineRoomCode) {
        channelRef.current.postMessage({
          type: 'ONLINE_MOVE',
          roomCode: onlineRoomCode,
          from,
          to,
          promo,
        });
      }
    }
    setPendingPromotion(null);
  };

  // Reset Match / Rematch
  const handleRematch = () => {
    engine.reset();
    setLastMove(null);
    setSelectedCoord(null);
    setLegalMoves([]);
    setWhiteTime(180);
    setBlackTime(180);
    setShowGameOver(false);
    setBossDialogue('');
    setHintMove(null);
    setEngineVersion((v) => v + 1);
  };

  // Undo Move (Allowed in Campaign & Local)
  const handleUndo = () => {
    if (gameMode === 'ranked') return;
    // In campaign mode vs AI, undo twice to step back before AI move
    if (gameMode === 'campaign') {
      engine.undo();
      engine.undo();
    } else {
      engine.undo();
    }
    setSelectedCoord(null);
    setLegalMoves([]);
    setLastMove(null);
    setHintMove(null);
    setEngineVersion((v) => v + 1);
  };

  // Request Oracle Tactical Hint
  const handleRequestHint = () => {
    const best = ChessAI.getBestMove(engine, 4);
    if (best) {
      setHintMove(best);
      sound.playCheck();
    }
  };

  // Resign Match
  const handleResign = () => {
    if (gameMode === 'online' && channelRef.current && onlineRoomCode) {
      channelRef.current.postMessage({
        type: 'ONLINE_RESIGN',
        roomCode: onlineRoomCode,
      });
    }
    const winnerColor = playerColor === 'w' ? 'b' : 'w';
    triggerGameOver('resignation', winnerColor);
  };

  // Draw Offer
  const handleDrawOffer = () => {
    triggerGameOver('stalemate', 'draw');
  };

  // Online Multiplayer Helpers
  const handleCreateRoom = () => {
    const code = 'SANC-' + Math.floor(100 + Math.random() * 900);
    setOnlineRoomCode(code);
    setIsOnlineHost(true);
    setIsOnlineConnected(false);
    setPlayerColor('w');
    setCameraPreset('player_w');
    setGameMode('online');
    handleRematch();
  };

  const handleJoinRoom = (code: string) => {
    setOnlineRoomCode(code);
    setIsOnlineHost(false);
    setPlayerColor('b');
    setCameraPreset('player_b');
    setGameMode('online');
    handleRematch();
    if (channelRef.current) {
      channelRef.current.postMessage({ type: 'ROOM_PING', roomCode: code });
    }
  };

  const currentTier = getTierForMMR(profile.mmr);
  const capturedMaterial = engine.getCapturedMaterial();

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#080a0f]">
      {/* 1. 3D WebGL Canvas Layer */}
      <ChessScene
        engine={engine}
        playerColor={playerColor}
        theme={activeTheme}
        cameraPreset={cameraPreset}
        selectedCoord={selectedCoord}
        legalMoves={legalMoves}
        lastMove={lastMove}
        onTileClick={handleTileClick}
        isCombatActive={isCombatActive}
        setIsCombatActive={setIsCombatActive}
      />

      {/* 2. Gothic HUD Overlay */}
      <GothicHUD
        engineTurn={engine.turn}
        gameState={engine.gameState}
        playerColor={playerColor}
        gameMode={gameMode}
        profile={profile}
        currentTier={currentTier}
        boss={selectedBoss}
        bossDialogue={bossDialogue}
        whiteTime={whiteTime}
        blackTime={blackTime}
        moveHistory={engine.moveHistory}
        capturedMaterial={capturedMaterial}
        cameraPreset={cameraPreset}
        activeTheme={activeTheme}
        isThinking={isThinking}
        hintMove={hintMove}
        onSetCamera={setCameraPreset}
        onSetTheme={setActiveTheme}
        onSelectMode={(mode) => {
          setGameMode(mode);
          if (mode === 'ranked') {
            setPlayerColor('w');
            setCameraPreset('player_w');
            setActiveTheme('sanctum');
            handleRematch();
          } else if (mode === 'local') {
            handleRematch();
          }
        }}
        onUndo={handleUndo}
        onRequestHint={handleRequestHint}
        onResign={handleResign}
        onDrawOffer={handleDrawOffer}
        onOpenRankModal={() => setShowRankModal(true)}
        onOpenCampaignModal={() => setShowCampaignModal(true)}
        onOpenOnlineModal={() => setShowOnlineModal(true)}
      />

      {/* 3. Promotion Choice Modal */}
      {pendingPromotion && (
        <PromotionModal color={engine.turn} onSelect={handleSelectPromotion} />
      )}

      {/* 4. Match Over Modal */}
      {showGameOver && (
        <GameOverModal
          reason={gameOverReason}
          winner={gameOverWinner}
          playerColor={playerColor}
          gameMode={gameMode}
          bossName={selectedBoss.name}
          bossDefeatDialogue={selectedBoss.dialogueDefeat}
          prevMMR={prevMMR}
          newMMR={profile.mmr}
          currentTier={currentTier}
          moveCount={engine.moveHistory.length}
          onRematch={handleRematch}
          onOpenGauntlet={() => {
            setShowGameOver(false);
            setShowCampaignModal(true);
          }}
          onClose={() => setShowGameOver(false)}
        />
      )}

      {/* 5. Campaign Gauntlet Modal */}
      {showCampaignModal && (
        <CampaignModal
          currentCampaignProgress={profile.campaignLevel}
          selectedBoss={selectedBoss}
          onSelectBoss={(boss) => {
            setSelectedBoss(boss);
            setGameMode('campaign');
            setPlayerColor('w');
            setCameraPreset('player_w');
            setActiveTheme(boss.theme);
            handleRematch();
            setShowCampaignModal(false);
          }}
          onClose={() => setShowCampaignModal(false)}
        />
      )}

      {/* 6. Online Chamber Modal */}
      {showOnlineModal && (
        <OnlineRoomModal
          currentRoomCode={onlineRoomCode}
          isHost={isOnlineHost}
          isConnected={isOnlineConnected}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onClose={() => setShowOnlineModal(false)}
        />
      )}

      {/* 7. Ranked ELO Hierarchy Info Modal */}
      {showRankModal && (
        <RankInfoModal
          profile={profile}
          currentTier={currentTier}
          allTiers={RANK_TIERS}
          onClose={() => setShowRankModal(false)}
        />
      )}
    </main>
  );
};
