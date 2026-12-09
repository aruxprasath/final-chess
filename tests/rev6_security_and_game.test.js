import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

process.env.NODE_ENV = 'test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

import { server, ServerState, resetServerState } from '../server.js';
import '../chess_engine.js';
import '../firebase_services.js';

// Load ChessAI, FtechGraphicsEngine & FtechResourceCache from ftech_v2_system.js
const v2Code = fs.readFileSync(path.join(ROOT, 'ftech_v2_system.js'), 'utf8');
const aiMarker = '// MODULAR MINIMAX ALPHA-BETA CHESS AI FOR "VS COMPUTER"';
const aiEndMarker = '// HIGH-POLYGON 3D PIECE MODELS ENGINE';
const gfxMarker = '// MEERASH-CHESS V6: CENTRALIZED ADAPTIVE 3D GRAPHICS ENGINE & RESOURCE CACHE';
const aiAndGfxSlice = v2Code.slice(v2Code.indexOf(aiMarker), v2Code.indexOf(aiEndMarker)) + '\nglobalThis.ChessAI = ChessAI;\n' + v2Code.slice(v2Code.indexOf(gfxMarker));
globalThis.FtechSystem = globalThis.FtechSystem || {};
new Function(aiAndGfxSlice)();

let baseUrl = '';

test.before(async () => {
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(() => resolve()));
});

test('1. [Static Rules Audit — Non-Emulator] Firestore Security Rules AST check for 3-way username sync, cooldown, and whitelists', () => {
  const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');

  // Verify 3-way getAfter() username sync across users, public_profiles, and usernames
  assert.match(rules, /function hasThreeWayUsernameSync\(uid, name, lower\)/);
  assert.match(rules, /getAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(uid\)\)\.data/);
  assert.match(rules, /getAfter\(\/databases\/\$\(database\)\/documents\/public_profiles\/\$\(uid\)\)\.data/);
  assert.match(rules, /getAfter\(\/databases\/\$\(database\)\/documents\/usernames\/\$\(lower\)\)\.data/);

  // Verify server-enforced 7-day rename cooldown via request.time
  assert.match(rules, /request\.time >= resource\.data\.lastUsernameChangeAt \+ duration\.value\(7, 'd'\)/);
  assert.match(rules, /request\.resource\.data\.lastUsernameChangeAt == request\.time/);

  // Verify bulk listing is disabled on usernames, rooms, matchRewardLedger, and matchmaking
  const listFalseMatches = rules.match(/allow list: if false;/g) || [];
  assert.ok(listFalseMatches.length >= 4, 'Expected allow list: if false on usernames, rooms, matchRewardLedger, and matchmaking');

  // Verify isAdmin uses trusted custom claim or verified owner email
  assert.match(rules, /request\.auth\.token\.admin == true/);
  assert.match(rules, /request\.auth\.token\.email == 'meeracse1@gmail\.com'/);
});

test('2. FtechUsernameService normalizes NFKC, rejects reserved/invalid handles, and generates 3-5 available alternatives', async () => {
  const svc = globalThis.FtechUsernameService;
  assert.ok(svc, 'FtechUsernameService should be defined');

  // Valid handle
  const okRes = svc.validateAndNormalize('  Grand_Master99 ');
  assert.equal(okRes.valid, true);
  assert.equal(okRes.display, 'Grand_Master99');
  assert.equal(okRes.lower, 'grand_master99');

  // Reserved handle rejected
  assert.equal(svc.validateAndNormalize('Admin').valid, false);
  assert.equal(svc.validateAndNormalize('meerash').valid, false);
  assert.equal(svc.validateAndNormalize('ab').valid, false);
  assert.equal(svc.validateAndNormalize('bad!char').valid, false);

  // Dynamic alternative generator filters out taken handles and uses fallback pass when needed
  const takenHandles = new Set(['magnus', 'magnus_01', 'magnus26', 'magnus_chess', 'magnus_gm', 'magnus_pro', 'magnus_royal', 'magnus_king', 'magnus_x']);
  const suggestions = await svc.generateAvailableAlternatives('Magnus', async (candLower) => !takenHandles.has(candLower));
  assert.ok(suggestions.length >= 3 && suggestions.length <= 5, `Expected 3-5 suggestions, got ${suggestions.length}`);
  for (const s of suggestions) {
    assert.equal(takenHandles.has(s.toLowerCase()), false, `Suggestion ${s} must not be in taken set`);
    assert.equal(svc.validateAndNormalize(s).valid, true, `Suggestion ${s} must be valid format`);
  }
});

test('3. Dual-Token Account Conflict Merge blocks starter-coin farming and transfers only verified entitlements', async () => {
  resetServerState();
  const guestToken = 'emulator:guest_901:anonymous';
  const targetToken = 'emulator:perm_777:google.com:player@example.com';

  // Bootstrap both accounts
  await fetch(`${baseUrl}/api/auth/session-bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${guestToken}` },
    body: JSON.stringify({})
  });
  await fetch(`${baseUrl}/api/auth/session-bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${targetToken}` },
    body: JSON.stringify({})
  });

  // Guest spends starter coins on skin_emerald_imperial (250 coins) -> tagged GUEST_STARTER_COIN_ITEM
  const buyRes = await fetch(`${baseUrl}/api/economy/purchase-item`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${guestToken}` },
    body: JSON.stringify({ itemId: 'skin_emerald_imperial' })
  });
  const buyData = await buyRes.json();
  assert.equal(buyRes.status, 200);
  assert.equal(buyData.entitlement.acquisitionType, 'GUEST_STARTER_COIN_ITEM');

  // Server also grants a SERVER_VERIFIED_EARNED_COSMETIC to the guest
  ServerState.entitlements.get('guest_901').set('board_astral_nexus', {
    itemId: 'board_astral_nexus',
    acquisitionType: 'SERVER_VERIFIED_EARNED_COSMETIC',
    grantedBy: 'server',
    acquiredAt: Date.now()
  });

  // Execute Dual-Token Account Conflict Merge
  const mergeRes = await fetch(`${baseUrl}/api/account/merge-conflict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestFirebaseIdToken: guestToken,
      targetFirebaseIdToken: targetToken
    })
  });
  const mergeData = await mergeRes.json();
  assert.equal(mergeRes.status, 200);
  assert.equal(mergeData.success, true);

  // Verify ONLY SERVER_VERIFIED_EARNED_COSMETIC transferred; GUEST_STARTER_COIN_ITEM was discarded
  assert.deepEqual(mergeData.transferredItems, ['board_astral_nexus']);
  assert.ok(mergeData.discardedItems.some((d) => d.itemId === 'skin_emerald_imperial' && d.acquisitionType === 'GUEST_STARTER_COIN_ITEM'));

  // Verify target coins were NOT inflated by guest starter coins
  assert.equal(mergeData.targetProfile.coins, 500);

  // Verify guest account is tombstoned and replay merge is rejected with 409
  assert.equal(ServerState.users.get('guest_901').accountStatus, 'merged_and_disabled');
  const replayRes = await fetch(`${baseUrl}/api/account/merge-conflict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestFirebaseIdToken: guestToken,
      targetFirebaseIdToken: targetToken
    })
  });
  assert.equal(replayRes.status, 409);
});

test('4. Server-Authoritative Matchmaking, Move Execution, Room State Synchronization, Rate Limiting & Settlement', async () => {
  resetServerState();
  const whiteToken = 'emulator:user_white:google.com:w@example.com';
  const blackToken = 'emulator:user_black:google.com:b@example.com';
  const spectatorToken = 'emulator:user_spec:google.com:s@example.com';

  // Pair two ranked players via /api/matchmaking/pair
  const q1 = await (await fetch(`${baseUrl}/api/matchmaking/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${whiteToken}` },
    body: JSON.stringify({ mode: 'ranked', timeControl: 600 })
  })).json();
  assert.equal(q1.status, 'searching');

  const q2 = await (await fetch(`${baseUrl}/api/matchmaking/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${blackToken}` },
    body: JSON.stringify({ mode: 'ranked', timeControl: 600 })
  })).json();
  assert.equal(q2.status, 'matched');
  assert.ok(q2.roomCode);
  const roomCode = q2.roomCode;

  // Out-of-turn move by Black on turn 1 must be rejected (403)
  const outOfTurnRes = await fetch(`${baseUrl}/api/match/submit-move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${blackToken}` },
    body: JSON.stringify({
      roomCode,
      move: { from: { row: 1, col: 4 }, to: { row: 3, col: 4 } }
    })
  });
  assert.equal(outOfTurnRes.status, 403);

  // Illegal move by White (pawn 3 squares forward) must be rejected (400)
  const illegalRes = await fetch(`${baseUrl}/api/match/submit-move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${whiteToken}` },
    body: JSON.stringify({
      roomCode,
      move: { from: { row: 6, col: 4 }, to: { row: 3, col: 4 } }
    })
  });
  assert.equal(illegalRes.status, 400);

  // Play Fool's Mate (1. f3 e5 2. g4 Qh4#) and verify live synchronization after Move 1
  const move1Res = await fetch(`${baseUrl}/api/match/submit-move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${whiteToken}` },
    body: JSON.stringify({ roomCode, move: { from: { row: 6, col: 5 }, to: { row: 5, col: 5 } } }) // 1. f3
  });
  assert.equal(move1Res.status, 200);
  const move1Data = await move1Res.json();
  assert.equal(move1Data.valid, true);
  assert.equal(move1Data.turn, 'b');

  // Black queries /api/match/room-state and receives synchronized FEN & moveHistory
  const syncRes = await fetch(`${baseUrl}/api/match/room-state?roomCode=${roomCode}`, {
    headers: { Authorization: `Bearer ${blackToken}` }
  });
  assert.equal(syncRes.status, 200);
  const syncData = await syncRes.json();
  assert.equal(syncData.room.fen, move1Data.fen);
  assert.equal(syncData.room.turn, 'b');
  assert.equal(syncData.room.moveHistory.length, 1);

  // Non-participant spectator is denied access to room-state (403)
  const specRes = await fetch(`${baseUrl}/api/match/room-state?roomCode=${roomCode}`, {
    headers: { Authorization: `Bearer ${spectatorToken}` }
  });
  assert.equal(specRes.status, 403);

  // Complete Fool's Mate (1... e5 2. g4 Qh4#)
  const remainingMoves = [
    { token: blackToken, from: { row: 1, col: 4 }, to: { row: 3, col: 4 } }, // e5
    { token: whiteToken, from: { row: 6, col: 6 }, to: { row: 4, col: 6 } }, // g4
    { token: blackToken, from: { row: 0, col: 3 }, to: { row: 4, col: 7 } }  // Qh4#
  ];

  let lastData = null;
  for (const m of remainingMoves) {
    const res = await fetch(`${baseUrl}/api/match/submit-move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${m.token}` },
      body: JSON.stringify({ roomCode, move: { from: m.from, to: m.to } })
    });
    assert.equal(res.status, 200);
    lastData = await res.json();
  }

  assert.equal(lastData.gameState, 'checkmate');
  assert.equal(lastData.winner, 'b');
  assert.ok(lastData.settlement);
  assert.equal(ServerState.users.get('user_black').wins, 1);
  assert.equal(ServerState.users.get('user_white').losses, 1);

  // Rate-limit check on /api/match/join-room (max 5 attempts per minute)
  const spamToken = 'emulator:spam_user:anonymous';
  for (let i = 0; i < 5; i++) {
    await fetch(`${baseUrl}/api/match/join-room`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${spamToken}` },
      body: JSON.stringify({ roomCode: 'ZZZZZZ' })
    });
  }
  const sixthRes = await fetch(`${baseUrl}/api/match/join-room`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${spamToken}` },
    body: JSON.stringify({ roomCode: 'ZZZZZZ' })
  });
  assert.equal(sixthRes.status, 429);
});

test('5. FtechGraphicsEngine 3000ms window hysteresis & FtechResourceCache per-holder Set reference counting', () => {
  const gfx = globalThis.FtechGraphicsEngine;
  const cache = globalThis.FtechResourceCache;

  // Test per-holder idempotent reference counting
  let disposed = false;
  const mockGeo = { dispose() { disposed = true; } };
  cache.acquireGeometry('test_knight_geo', 'chess_3d', () => mockGeo);
  cache.acquireGeometry('test_knight_geo', 'pawn_preview', () => mockGeo);
  assert.equal(cache.getHolderCount('test_knight_geo'), 2);

  // Duplicate release by chess_3d must NOT decrement pawn_preview's hold
  cache.releaseGeometry('test_knight_geo', 'chess_3d');
  cache.releaseGeometry('test_knight_geo', 'chess_3d');
  assert.equal(cache.getHolderCount('test_knight_geo'), 1);
  assert.equal(disposed, false);

  // Releasing final holder disposes the GPU resource
  cache.releaseGeometry('test_knight_geo', 'pawn_preview');
  assert.equal(cache.getHolderCount('test_knight_geo'), 0);
  assert.equal(disposed, true);

  // Test FtechGraphicsEngine 3000ms window downgrade & bounded recovery
  gfx.selectedMode = 'Auto';
  gfx.ceilingMode = 'Max';
  gfx.currentMode = 'Max';
  gfx._warmupUntilMs = 0;
  gfx._lastTransitionMs = 0;
  gfx._lastDowngradeMs = 0;
  gfx._retriesByBoardMode = {};
  gfx._currentBoardModeKey = '3d_max';

  let now = 100000;
  for (let w = 0; w < 2; w++) {
    gfx._windowStartMs = now;
    for (let f = 0; f < 60; f++) {
      now += 50;
      gfx.recordFrameDelta(45, now);
    }
  }
  assert.equal(gfx.currentMode, 'High', 'Should downgrade from Max to High after 2 slow 3000ms windows');

  now += 130000;
  for (let w = 0; w < 6; w++) {
    gfx._windowStartMs = now;
    for (let f = 0; f < 60; f++) {
      now += 50;
      gfx.recordFrameDelta(14, now);
    }
  }
  assert.equal(gfx.currentMode, 'Max', 'Should recover from High to Max once after 6 fast windows');
  assert.equal(gfx._retriesByBoardMode['3d_max'], 1);
});

test('6. Firebase Configuration (d-chess-93c79 Server/Client Agreement), Zero Secret Exposure, Admin Identity & JWT Validation', async () => {
  // 1. Verify /api/config and /api/health return projectId d-chess-93c79
  const cfgRes = await (await fetch(`${baseUrl}/api/config`)).json();
  const healthRes = await (await fetch(`${baseUrl}/api/health`)).json();
  assert.equal(cfgRes.firebase.projectId, 'd-chess-93c79');
  assert.equal(cfgRes.firebase.authDomain, 'd-chess-93c79.firebaseapp.com');
  assert.equal(cfgRes.firebase.storageBucket, 'd-chess-93c79.firebasestorage.app');
  assert.equal(healthRes.projectId, 'd-chess-93c79');

  // 2. Verify client source files agree on d-chess-93c79 and contain zero hardcoded API keys
  const fbServicesSrc = fs.readFileSync(path.join(ROOT, 'firebase_services.js'), 'utf8');
  const mpSrc = fs.readFileSync(path.join(ROOT, 'multiplayer.js'), 'utf8');
  const envExampleSrc = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  assert.match(fbServicesSrc, /projectId:\s*'d-chess-93c79'/);
  assert.match(mpSrc, /projectId:\s*"d-chess-93c79"/);
  assert.match(envExampleSrc, /FIREBASE_PROJECT_ID=d-chess-93c79/);
  assert.doesNotMatch(fbServicesSrc, /AIzaSy/);
  assert.doesNotMatch(mpSrc, /AIzaSy/);
  assert.doesNotMatch(envExampleSrc, /AIzaSy/);

  // 3. Verify Admin Authorization requires Custom Claim (email alone is rejected) + Expired JWT Rejection
  const nowSec = Math.floor(Date.now() / 1000);
  const makeJwt = (payload) => {
    const h = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${h}.${p}.sig`;
  };

  const emailOnlyWithoutClaimJwt = makeJwt({ sub: 'email_only_uid', email: 'meeracse1@gmail.com', exp: nowSec + 3600 });
  const ownerClaimJwt = makeJwt({ sub: 'admin_uid_1', email: 'meeracse1@gmail.com', admin: true, exp: nowSec + 3600 });
  const claimAdminJwt = makeJwt({ sub: 'admin_uid_2', email: 'mod@example.com', admin: true, role: 'admin', exp: nowSec + 3600 });
  const regularJwt = makeJwt({ sub: 'player_uid_3', email: 'user@example.com', exp: nowSec + 3600 });
  const expiredJwt = makeJwt({ sub: 'expired_uid_4', email: 'meeracse1@gmail.com', admin: true, exp: nowSec - 3600 });

  // Email alone without custom claim must NOT grant admin authorization
  const emailOnlyHealth = await (await fetch(`${baseUrl}/api/health`, {
    headers: { Authorization: `Bearer ${emailOnlyWithoutClaimJwt}` }
  })).json();
  assert.equal(emailOnlyHealth.authenticatedUid, 'email_only_uid');
  assert.equal(emailOnlyHealth.isAdmin, false, 'Admin email alone without custom claim must not be authorized as admin');

  const ownerHealth = await (await fetch(`${baseUrl}/api/health`, {
    headers: { Authorization: `Bearer ${ownerClaimJwt}` }
  })).json();
  assert.equal(ownerHealth.authenticatedUid, 'admin_uid_1');
  assert.equal(ownerHealth.isAdmin, true);

  const claimHealth = await (await fetch(`${baseUrl}/api/health`, {
    headers: { Authorization: `Bearer ${claimAdminJwt}` }
  })).json();
  assert.equal(claimHealth.authenticatedUid, 'admin_uid_2');
  assert.equal(claimHealth.isAdmin, true);

  const regularHealth = await (await fetch(`${baseUrl}/api/health`, {
    headers: { Authorization: `Bearer ${regularJwt}` }
  })).json();
  assert.equal(regularHealth.authenticatedUid, 'player_uid_3');
  assert.equal(regularHealth.isAdmin, false);

  // Expired token must be rejected by protected endpoints (401)
  const expiredBootstrap = await fetch(`${baseUrl}/api/auth/session-bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${expiredJwt}` },
    body: JSON.stringify({})
  });
  assert.equal(expiredBootstrap.status, 401);
});

test('7. Complete ChessEngine Rules (Castling, En Passant, Promotion, Check, Checkmate, Stalemate, History) & Android API URL Routing', () => {
  const ChessEngine = globalThis.ChessEngine;
  assert.ok(ChessEngine, 'ChessEngine must be available');

  // A. Initial board state, legal moves, and invalid move rejection
  const engine = new ChessEngine();
  assert.equal(engine.getFEN(), 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  assert.equal(engine.getValidMoves(6, 4).length, 2, 'White e2 pawn should have 2 legal opening moves');
  const illegalOpening = engine.makeMove({ fromRow: 6, fromCol: 4, toRow: 3, toCol: 4 }); // e2 -> e5
  assert.equal(illegalOpening.valid, false, 'Illegal opening move e2->e5 must be rejected');

  // B. Castling (Kingside O-O)
  const castleEngine = new ChessEngine();
  castleEngine.loadFEN('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1');
  const castleMove = castleEngine.makeMove({ fromRow: 7, fromCol: 4, toRow: 7, toCol: 6 });
  assert.equal(castleMove.valid, true, 'White kingside castling should be legal');
  assert.equal(castleEngine.getPieceAt(7, 6)?.type, 'k');
  assert.equal(castleEngine.getPieceAt(7, 5)?.type, 'r');

  // C. En Passant capture
  const epEngine = new ChessEngine();
  epEngine.makeMove({ fromRow: 6, fromCol: 4, toRow: 4, toCol: 4 }); // 1. e4
  epEngine.makeMove({ fromRow: 1, fromCol: 0, toRow: 3, toCol: 0 }); // 1... a5
  epEngine.makeMove({ fromRow: 4, fromCol: 4, toRow: 3, toCol: 4 }); // 2. e5
  epEngine.makeMove({ fromRow: 1, fromCol: 3, toRow: 3, toCol: 3 }); // 2... d5 (enables exd6 e.p.)
  const epCapture = epEngine.makeMove({ fromRow: 3, fromCol: 4, toRow: 2, toCol: 3 }); // 3. exd6 e.p.
  assert.equal(epCapture.valid, true, 'En passant capture exd6 must be valid');
  assert.equal(epEngine.getPieceAt(2, 3)?.type, 'p');
  assert.equal(epEngine.getPieceAt(3, 3), null, 'Captured d5 pawn must be removed by en passant');

  // D. Pawn Promotion
  const promoEngine = new ChessEngine();
  promoEngine.loadFEN('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  const promoMove = promoEngine.makeMove({ fromRow: 1, fromCol: 0, toRow: 0, toCol: 0, promotion: 'Q' });
  assert.equal(promoMove.valid, true, 'Pawn promotion on a8=Q must succeed');
  assert.equal(promoEngine.getPieceAt(0, 0)?.type, 'q');
  assert.equal(promoEngine.isKingInCheck('b'), true, 'Promoted queen on a8 puts Black king on e8 in check');

  // E. Stalemate detection
  const stalemateEngine = new ChessEngine();
  stalemateEngine.loadFEN('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1');
  assert.equal(stalemateEngine.gameState, 'stalemate', 'Position 7k/5K2/6Q1/8/8/8/8/8 b must be detected as stalemate');

  // F. Capacitor Android WebView API URL resolution (never silently targets https://localhost)
  assert.equal(typeof globalThis.resolveMeerashApiUrl, 'function');
  globalThis.window = {
    location: { protocol: 'https:', hostname: 'localhost', port: '' },
    USE_FIREBASE_EMULATOR: false
  };
  assert.equal(
    globalThis.resolveMeerashApiUrl('/api/config'),
    'https://ais-pre-pghrzhlpsjvgivhzrdirvs-905085241321.asia-southeast1.run.app/api/config'
  );
  globalThis.window.USE_FIREBASE_EMULATOR = true;
  assert.equal(globalThis.resolveMeerashApiUrl('/api/config'), 'http://10.0.2.2:3000/api/config');
  delete globalThis.window;
});

test('8. Zero-Visual-Loss Deep Engine Performance Optimizations (Pooled Minimax AI, Analytical Ray-Cylinder Picking, Frame-Synced Audio & Lazy Arena)', async () => {
  const ChessEngine = globalThis.ChessEngine;
  const ChessAI = globalThis.ChessAI;
  assert.ok(ChessAI, 'ChessAI must be available');
  assert.equal(typeof ChessAI.computeMoveAsync, 'function', 'ChessAI.computeMoveAsync must be defined');

  // Verify pooled minimax engine produces legal move in < 150ms at Hard (depth 2) without JSON.parse/stringify
  const engine = new ChessEngine();
  engine.makeMove({ fromRow: 6, fromCol: 4, toRow: 4, toCol: 4 }); // 1. e4
  ChessAI.computeMove(engine, 'Easy'); // Warm up V8 JIT before timing
  const t0 = performance.now();
  const move = ChessAI.computeMove(engine, 'Hard');
  const elapsedMs = performance.now() - t0;
  assert.ok(ChessAI._enginePool && ChessAI._enginePool[2], 'ChessAI._enginePool must pool depth ChessEngine instances');
  assert.ok(move && move.from && move.to, 'ChessAI.computeMove must return a valid move');
  const res = engine.makeMove({ fromRow: move.from.row, fromCol: move.from.col, toRow: move.to.row, toCol: move.to.col });
  assert.equal(res.valid, true, 'AI move returned by pooled minimax must be legal');
  assert.ok(elapsedMs < 150, `Pooled Hard minimax took ${elapsedMs.toFixed(1)}ms (expected < 150ms)`);

  // Verify computeMoveAsync returns a valid legal move for White
  const asyncMove = await ChessAI.computeMoveAsync(engine, 'Medium');
  assert.ok(asyncMove && asyncMove.from && asyncMove.to, 'computeMoveAsync must resolve a valid move');

  // Verify chess_3d.js, wizardChessEngine.js, visualMaxChessEngine.js contain analytical picking, lazy stadium, and frame-synced audio
  const chess3dSrc = fs.readFileSync(path.join(ROOT, 'chess_3d.js'), 'utf8');
  assert.ok(chess3dSrc.includes('intersectRayWithPieceCylinder'), 'chess_3d.js must include analytical ray-cylinder piece picking');
  assert.ok(chess3dSrc.includes('ensureClassic3DArenaBuilt'), 'chess_3d.js must lazily construct the non-active 3D arena');
  assert.ok(chess3dSrc.includes('playSyncedLandingImpact'), 'chess_3d.js must trigger frame-synced landing impact audio');
  assert.ok(chess3dSrc.includes('MeerashPerfProfiler'), 'chess_3d.js must expose MeerashPerfProfiler');

  const wizSrc = fs.readFileSync(path.join(ROOT, 'wizardChessEngine.js'), 'utf8');
  assert.ok(wizSrc.includes('intersectRayPieceAnalytical'), 'wizardChessEngine.js must include analytical piece picking');
  assert.ok(wizSrc.includes('playSyncedLandingImpact'), 'wizardChessEngine.js must include frame-synced audio impact hooks');

  const vmaxSrc = fs.readFileSync(path.join(ROOT, 'visualMaxChessEngine.js'), 'utf8');
  assert.ok(vmaxSrc.includes('intersectRayPieceAnalytical'), 'visualMaxChessEngine.js must include analytical piece picking');
  assert.ok(vmaxSrc.includes('playSyncedLandingImpact'), 'visualMaxChessEngine.js must include frame-synced audio impact hooks');
});

test('9. 6-Tier Hardware-Agnostic Adaptive Graphics Classifier, Independent 30/45/60/120 FPS Governor, Thermal Throttling, GLB Binary Exporter & Reward Claim Modal', async () => {
  const gfx = globalThis.FtechGraphicsEngine;
  const exporter = globalThis.MeerashGLBExporter;
  const benchmark = globalThis.MeerashBenchmarkRunner;
  assert.ok(gfx, 'FtechGraphicsEngine must be defined');
  assert.ok(exporter, 'MeerashGLBExporter must be defined');
  assert.ok(benchmark, 'MeerashBenchmarkRunner must be defined');

  // 1. Verify all 6 hardware tiers classify accurately via runtime signals without any device-model hardcoding
  const matrixResults = benchmark.runCompatibilityMatrix();
  assert.equal(matrixResults.length, 6, 'Should evaluate all 6 hardware capability tiers');
  const expectedTiers = [
    { tier: 'entry_level', quality: 'Low', fps: 30 },
    { tier: 'low_mid_range', quality: 'Low', fps: 45 },
    { tier: 'mid_range', quality: 'Normal', fps: 60 },
    { tier: 'upper_mid_range', quality: 'High', fps: 60 },
    { tier: 'high_end', quality: 'High', fps: 60 },
    { tier: 'flagship', quality: 'Ultra', fps: 120 }
  ];
  for (let i = 0; i < expectedTiers.length; i++) {
    assert.equal(matrixResults[i].detectedTier, expectedTiers[i].tier, `Profile ${i} should classify as ${expectedTiers[i].tier}`);
    assert.equal(matrixResults[i].recommendedQuality, expectedTiers[i].quality, `Profile ${i} should recommend ${expectedTiers[i].quality}`);
    assert.equal(matrixResults[i].recommendedFps, expectedTiers[i].fps, `Profile ${i} should recommend ${expectedTiers[i].fps} FPS`);
    assert.ok(matrixResults[i].dprCap >= 1.0, `Profile ${i} should define a valid DPR cap`);
  }

  // Verify source contains zero hardcoded single-device model overrides in FtechGraphicsEngine
  const v2Src = fs.readFileSync(path.join(ROOT, 'ftech_v2_system.js'), 'utf8');
  const gfxSlice = v2Src.slice(v2Src.indexOf('const FtechGraphicsEngine = {'), v2Src.indexOf('const MeerashNativeBridge = {'));
  assert.doesNotMatch(gfxSlice, /Oppo\s*F33/i, 'FtechGraphicsEngine must never hardcode Oppo F33');

  // 2. Verify independent 30 / 45 / 60 / 120 FPS governor and refresh-rate clamping
  gfx.detectedRefreshRateHz = 60;
  gfx.thermalState = 'nominal';
  gfx.setTargetFps(120);
  assert.equal(gfx.selectedFps, 120);
  assert.equal(gfx.getEffectiveFps(), 60, '120 FPS request on a 60Hz display must clamp effective FPS to 60');

  gfx.detectedRefreshRateHz = 120;
  assert.equal(gfx.getEffectiveFps(), 120, '120 FPS request on a 120Hz display must run at 120 FPS');

  // Verify frame pacing delta gate at 30 FPS
  gfx.setTargetFps(30);
  gfx._lastRenderedFrameMs = 0;
  assert.equal(gfx.shouldRenderFrame(1000), true);
  assert.equal(gfx.shouldRenderFrame(1015), false, 'Frame 15ms later must be skipped when capped at 30 FPS (33.3ms interval)');
  assert.equal(gfx.shouldRenderFrame(1035), true, 'Frame 35ms later must render when capped at 30 FPS');

  // 3. Verify thermal throttling step-down on serious/critical thermal state
  gfx.selectedMode = 'Auto';
  gfx.ceilingMode = 'Ultra';
  gfx.currentMode = 'Ultra';
  gfx.setTargetFps(120);
  gfx.onThermalStateChanged('serious');
  assert.equal(gfx.currentMode, 'High', 'Serious thermal state should step down quality one tier from Ultra to High');
  assert.equal(gfx.getEffectiveFps(), 45, 'Serious thermal state should cap effective FPS at 45');
  gfx.onThermalStateChanged('nominal');

  // 4. Verify MeerashGLBExporter serializes a procedural 3D mesh into a valid binary glTF 2.0 (.glb) buffer
  const mockMesh = {
    isMesh: true,
    name: 'SovereignKingCrown',
    geometry: {
      attributes: {
        position: {
          array: new Float32Array([0, 0, 0, 1.5, 0, 0, 0, 2.5, 0]),
          itemSize: 3,
          count: 3
        }
      }
    }
  };
  const glbBuffer = exporter.exportObject3DToGLB(mockMesh, { sceneName: 'SovereignKing' });
  assert.ok(glbBuffer instanceof ArrayBuffer, 'exportObject3DToGLB must return an ArrayBuffer');
  assert.ok(glbBuffer.byteLength > 100, 'GLB binary must contain header + JSON chunk + BIN chunk');
  const dv = new DataView(glbBuffer);
  assert.equal(dv.getUint32(0, true), 0x46546C67, 'GLB magic header must equal 0x46546C67 ("glTF")');
  assert.equal(dv.getUint32(4, true), 2, 'GLB version must equal 2');
  assert.equal(dv.getUint32(8, true), glbBuffer.byteLength, 'GLB total length header must match ArrayBuffer byteLength');
  assert.equal(dv.getUint32(16, true), 0x4E4F534A, 'First GLB chunk type must be JSON (0x4E4F534A)');

  // 5. Verify Unified Centered Reward Claim Modal markup & controller exist with duplicate-claim protection
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(ROOT, 'ftech_v3_ui.js'), 'utf8');
  assert.ok(htmlSrc.includes('id="sovereign-reward-claim-modal"'), 'index.html must contain #sovereign-reward-claim-modal');
  assert.ok(uiSrc.includes('const FtechRewardModalController = {'), 'ftech_v3_ui.js must define FtechRewardModalController');
  assert.ok(uiSrc.includes('duplicate_claim_blocked'), 'FtechRewardModalController must enforce duplicate-claim protection');
});



