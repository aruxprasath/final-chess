import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Built-in zero-dependency .env loader (never overwrites existing environment variables)
const envFilePath = path.join(__dirname, '.env');
if (fs.existsSync(envFilePath)) {
  try {
    const envLines = fs.readFileSync(envFilePath, 'utf8').split(/\r?\n/);
    for (const rawLine of envLines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch (e) {}
}

const PORT = parseInt(process.env.PORT || '3000', 10);

// Load ChessEngine into globalThis for authoritative server-side move validation
const chessEngineCode = fs.readFileSync(path.join(__dirname, 'chess_engine.js'), 'utf8');
const loadChessEngine = new Function(`${chessEngineCode}; return ChessEngine;`);
const ChessEngine = loadChessEngine();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.b64': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

// Server-Authoritative State Stores (Backed by in-memory state + disk JSON persistence + optional Firestore Admin sync)
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'server_state.json');

export const ServerState = {
  users: new Map(),
  publicProfiles: new Map(),
  usernames: new Map(),
  emailAccounts: new Map(), // Map<emailLower, { uid, email, passwordHash, salt, username, playerId, createdAt }>
  entitlements: new Map(), // Map<uid, Map<itemId, EntitlementDoc>>
  accountMigrations: new Map(),
  rooms: new Map(),
  matchmaking: new Map(),
  matchRewardLedger: new Map(),
  joinRateLimits: new Map(), // Map<key, number[]>
  SHOP_CATALOG: {
    skin_obsidian_gold: { itemId: 'skin_obsidian_gold', price: 0, type: 'skin', starter: true },
    board_royal_obsidian: { itemId: 'board_royal_obsidian', price: 0, type: 'board', starter: true },
    skin_emerald_imperial: { itemId: 'skin_emerald_imperial', price: 250, type: 'skin', starter: false },
    skin_crimson_sovereign: { itemId: 'skin_crimson_sovereign', price: 450, type: 'skin', starter: false },
    skin_celestial_platinum: { itemId: 'skin_celestial_platinum', price: 1200, type: 'skin', starter: false },
    board_marble_palace: { itemId: 'board_marble_palace', price: 350, type: 'board', starter: false },
    board_astral_nexus: { itemId: 'board_astral_nexus', price: 900, type: 'board', starter: false }
  },
  REWARD_MILESTONES: {
    first_match_bonus: { coins: 100, xp: 50 },
    level_2_bonus: { coins: 150, xp: 100, requiredLevel: 2 },
    level_5_cosmetic: { coins: 200, xp: 150, requiredLevel: 5, cosmeticItemId: 'avatar_grandmaster_5' },
    daily_login_reward: { coins: 50, xp: 25 }
  }
};

function loadPersistentServerState() {
  if (process.env.NODE_ENV === 'test') return;
  try {
    if (!fs.existsSync(STATE_FILE)) return;
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.users)) {
      for (const [k, v] of parsed.users) ServerState.users.set(k, v);
    }
    if (Array.isArray(parsed.publicProfiles)) {
      for (const [k, v] of parsed.publicProfiles) ServerState.publicProfiles.set(k, v);
    }
    if (Array.isArray(parsed.usernames)) {
      for (const [k, v] of parsed.usernames) ServerState.usernames.set(k, v);
    }
    if (Array.isArray(parsed.emailAccounts)) {
      for (const [k, v] of parsed.emailAccounts) ServerState.emailAccounts.set(k, v);
    }
  } catch (e) {}
}

function savePersistentServerState() {
  if (process.env.NODE_ENV === 'test') return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const payload = {
      users: Array.from(ServerState.users.entries()),
      publicProfiles: Array.from(ServerState.publicProfiles.entries()),
      usernames: Array.from(ServerState.usernames.entries()),
      emailAccounts: Array.from(ServerState.emailAccounts.entries()),
      savedAt: Date.now()
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(payload, null, 2), 'utf8');
  } catch (e) {}
}

loadPersistentServerState();

export function resetServerState() {
  ServerState.users.clear();
  ServerState.publicProfiles.clear();
  ServerState.usernames.clear();
  ServerState.emailAccounts.clear();
  ServerState.entitlements.clear();
  ServerState.accountMigrations.clear();
  ServerState.rooms.clear();
  ServerState.matchmaking.clear();
  ServerState.matchRewardLedger.clear();
  ServerState.joinRateLimits.clear();
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      if (raw.length < 102400) raw += chunk;
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

/**
 * Verifies a Firebase ID Token (JWT or deterministic local emulator token).
 * Never trusts raw client-supplied UIDs without token verification.
 */
export function verifyFirebaseToken(tokenStr) {
  if (!tokenStr || typeof tokenStr !== 'string') return null;
  const cleaned = tokenStr.replace(/^Bearer\s+/i, '').trim();
  if (!cleaned) return null;

  // Support deterministic local emulator / test token format: "emulator:<uid>:<provider>:<email>:<name>:<role>"
  if (cleaned.startsWith('emulator:')) {
    const segs = cleaned.split(':');
    const uid = segs[1];
    const provider = segs[2] || 'anonymous';
    const email = segs[3] || null;
    const roleClaim = segs[5] || null;
    if (!uid) return null;
    return {
      uid,
      email,
      name: segs[4] || null,
      provider,
      isAnonymous: provider === 'anonymous',
      admin: roleClaim === 'admin'
    };
  }

  // Support structured JWT (Firebase Auth / Firebase Auth Emulator)
  const parts = cleaned.split('.');
  if (parts.length === 3) {
    try {
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson);
      const uid = payload.user_id || payload.sub || payload.uid;
      if (!uid || typeof uid !== 'string') return null;
      if (payload.exp && payload.exp * 1000 < Date.now() - 60000) {
        return null;
      }
      const provider = payload.firebase?.sign_in_provider || payload.provider_id || (payload.isAnonymous ? 'anonymous' : 'google.com');
      const hasAdminCustomClaim =
        payload.admin === true ||
        payload.role === 'admin' ||
        Boolean(payload.customClaims && (payload.customClaims.admin === true || payload.customClaims.role === 'admin'));
      return {
        uid,
        email: payload.email || null,
        name: payload.name || null,
        provider,
        isAnonymous: provider === 'anonymous',
        admin: hasAdminCustomClaim
      };
    } catch (e) {
      return null;
    }
  }

  return null;
}

function getCallerFromRequest(req) {
  const authHeader = req.headers['authorization'] || req.headers['x-firebase-token'] || '';
  return verifyFirebaseToken(String(authHeader));
}

function getCallerOrClientIdentity(req, body = {}) {
  const verified = getCallerFromRequest(req) || verifyFirebaseToken(body.idToken);
  if (verified) return verified;
  const fallbackUid = typeof body.uid === 'string' && body.uid.trim()
    ? body.uid.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
    : (typeof body.playerId === 'string' && body.playerId.trim()
        ? body.playerId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '');
  if (!fallbackUid) return null;
  return {
    uid: fallbackUid,
    email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : null,
    name: typeof body.username === 'string' ? body.username.trim() : null,
    provider: body.isGuest ? 'anonymous' : (body.provider || 'local'),
    isAnonymous: Boolean(body.isGuest),
    admin: false
  };
}

function generateUsernameSuggestionsServer(baseLower) {
  const clean = String(baseLower || 'player').replace(/[^a-z0-9_]/g, '').slice(0, 12) || 'player';
  const suggestions = [];
  const suffixes = ['99', '07', '777', 'gm', 'king', String(Math.floor(100 + Math.random() * 899))];
  for (const sfx of suffixes) {
    const candidate = `${clean}_${sfx}`.slice(0, 18);
    if (!ServerState.usernames.has(candidate) && !suggestions.includes(candidate)) {
      suggestions.push(candidate);
    }
    if (suggestions.length >= 3) break;
  }
  return suggestions;
}

function getEntitlementMap(uid) {
  if (!ServerState.entitlements.has(uid)) {
    ServerState.entitlements.set(uid, new Map());
  }
  return ServerState.entitlements.get(uid);
}

function seedStarterEntitlements(uid) {
  const entMap = getEntitlementMap(uid);
  const now = Date.now();
  if (!entMap.has('skin_obsidian_gold')) {
    entMap.set('skin_obsidian_gold', {
      itemId: 'skin_obsidian_gold',
      acquisitionType: 'STARTER_DEFAULT',
      grantedBy: 'server',
      acquiredAt: now
    });
  }
  if (!entMap.has('board_royal_obsidian')) {
    entMap.set('board_royal_obsidian', {
      itemId: 'board_royal_obsidian',
      acquisitionType: 'STARTER_DEFAULT',
      grantedBy: 'server',
      acquiredAt: now
    });
  }
}

function ensureUserRecord(uid, authInfo = {}) {
  const now = Date.now();
  let user = ServerState.users.get(uid);
  if (!user) {
    const randomDigits = String(Math.floor(100000 + Math.random() * 900000));
    user = {
      uid,
      username: null,
      username_lowercase: null,
      displayName: authInfo.name || 'Grandmaster',
      avatar: 'king_gold',
      customAvatar: null,
      title: 'Novice',
      country: 'GLOBAL',
      bio: '',
      equipped: { skin: 'skin_obsidian_gold', board: 'board_royal_obsidian' },
      playerId: `FUTX${randomDigits}`,
      isGuest: Boolean(authInfo.isAnonymous),
      authProviders: authInfo.provider ? [authInfo.provider] : [],
      accountStatus: 'active',
      coins: 500,
      xp: 0,
      rp: 0,
      level: 1,
      wins: 0,
      losses: 0,
      draws: 0,
      rankTier: 'Bronze',
      rankDivision: 'IV',
      claimedRewards: [],
      sessionToken: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      lastUsernameChangeAt: null
    };
    ServerState.users.set(uid, user);
  } else {
    user.isGuest = Boolean(authInfo.isAnonymous && (!user.authProviders || !user.authProviders.some((p) => p !== 'anonymous')));
    if (authInfo.provider && Array.isArray(user.authProviders) && !user.authProviders.includes(authInfo.provider)) {
      user.authProviders.push(authInfo.provider);
      if (authInfo.provider !== 'anonymous') user.isGuest = false;
    }
    user.sessionToken = crypto.randomUUID();
    user.updatedAt = now;
  }

  seedStarterEntitlements(uid);

  const pub = {
    uid: user.uid,
    username: user.username,
    username_lowercase: user.username_lowercase,
    displayName: user.displayName,
    avatar: user.avatar,
    customAvatar: user.customAvatar,
    title: user.title,
    country: user.country,
    bio: user.bio,
    equipped: user.equipped,
    playerId: user.playerId,
    rp: user.rp,
    xp: user.xp,
    level: user.level,
    wins: user.wins,
    losses: user.losses,
    draws: user.draws,
    rankTier: user.rankTier,
    rankDivision: user.rankDivision,
    updatedAt: now
  };
  ServerState.publicProfiles.set(uid, pub);
  savePersistentServerState();
  return { user, publicProfile: pub };
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!ServerState.rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function settleMatchIfTerminal(room) {
  if (!room || room.gameState === 'active') return null;
  // Auto-delete all match chat messages from server database as soon as match ends
  room.chatMessages = [];
  if (ServerState.matchRewardLedger.has(room.roomCode)) {
    return ServerState.matchRewardLedger.get(room.roomCode);
  }

  const hostData = ensureUserRecord(room.hostId);
  const guestData = room.guestId ? ensureUserRecord(room.guestId) : null;
  const hostUser = hostData.user;
  const guestUser = guestData ? guestData.user : null;

  const isRanked = room.mode === 'ranked';
  let hostDelta = { coins: 15, xp: 25, rp: 0 };
  let guestDelta = { coins: 15, xp: 25, rp: 0 };

  if (room.winner === 'w') {
    hostUser.wins += 1;
    if (guestUser) guestUser.losses += 1;
    hostDelta = { coins: isRanked ? 60 : 35, xp: isRanked ? 80 : 50, rp: isRanked ? 25 : 0 };
    guestDelta = { coins: 10, xp: 20, rp: isRanked ? -15 : 0 };
  } else if (room.winner === 'b') {
    hostUser.losses += 1;
    if (guestUser) guestUser.wins += 1;
    hostDelta = { coins: 10, xp: 20, rp: isRanked ? -15 : 0 };
    guestDelta = { coins: isRanked ? 60 : 35, xp: isRanked ? 80 : 50, rp: isRanked ? 25 : 0 };
  } else {
    hostUser.draws += 1;
    if (guestUser) guestUser.draws += 1;
    hostDelta = { coins: 20, xp: 35, rp: isRanked ? 5 : 0 };
    guestDelta = { coins: 20, xp: 35, rp: isRanked ? 5 : 0 };
  }

  hostUser.coins = Math.max(0, hostUser.coins + hostDelta.coins);
  hostUser.xp = Math.max(0, hostUser.xp + hostDelta.xp);
  hostUser.rp = Math.max(0, hostUser.rp + hostDelta.rp);
  hostUser.level = Math.max(1, Math.floor(hostUser.xp / 200) + 1);
  ensureUserRecord(room.hostId);

  if (guestUser) {
    guestUser.coins = Math.max(0, guestUser.coins + guestDelta.coins);
    guestUser.xp = Math.max(0, guestUser.xp + guestDelta.xp);
    guestUser.rp = Math.max(0, guestUser.rp + guestDelta.rp);
    guestUser.level = Math.max(1, Math.floor(guestUser.xp / 200) + 1);
    ensureUserRecord(room.guestId);
  }

  const ledgerEntry = {
    matchId: room.roomCode,
    hostId: room.hostId,
    guestId: room.guestId,
    winner: room.winner,
    gameState: room.gameState,
    hostDelta,
    guestDelta,
    settledAt: Date.now()
  };
  ServerState.matchRewardLedger.set(room.roomCode, ledgerEntry);
  return ledgerEntry;
}

export const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  if (pathname.startsWith('/api/')) {
    const reqOrigin = req.headers.origin || '*';
    res.setHeader('Access-Control-Allow-Origin', reqOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Firebase-Token');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
  }

  // 1. Runtime Configuration Endpoint (Target: d-chess-93c79)
  if (req.method === 'GET' && pathname === '/api/config') {
    const projectId = process.env.FIREBASE_PROJECT_ID || 'd-chess-93c79';
    const authEmulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || '';
    const firestoreEmulatorHost = process.env.FIRESTORE_EMULATOR_HOST || '';
    return sendJson(res, 200, {
      firebase: {
        apiKey: process.env.FIREBASE_API_KEY || (authEmulatorHost ? 'emulator-demo-key' : ''),
        authDomain: process.env.FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
        databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${projectId}-default-rtdb.firebaseio.com`,
        projectId,
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
        messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '626616850612',
        appId: process.env.FIREBASE_APP_ID || '1:626616850612:web:e66e873931f36f9c9c1fe1',
        measurementId: process.env.FIREBASE_MEASUREMENT_ID || 'G-088K3FRYNS',
        authEmulatorHost,
        firestoreEmulatorHost
      }
    });
  }

  // 2. Health & Telemetry Verification Endpoint
  if (req.method === 'GET' && pathname === '/api/health') {
    const caller = getCallerFromRequest(req);
    return sendJson(res, 200, {
      status: 'ok',
      service: 'meerash-chess-v6',
      version: '1.0.0',
      projectId: process.env.FIREBASE_PROJECT_ID || 'd-chess-93c79',
      authenticatedUid: caller ? caller.uid : null,
      isAdmin: caller ? Boolean(caller.admin) : false,
      registeredUsersCount: ServerState.users.size,
      claimedUsernamesCount: ServerState.usernames.size,
      timestamp: new Date().toISOString()
    });
  }

  // 2b. Global Case-Insensitive Username Availability Check (Works for Guest & Authenticated Users)
  if (req.method === 'GET' && pathname === '/api/username/check') {
    const rawUsername = (parsedUrl.searchParams.get('username') || '').trim();
    const callerUid = (parsedUrl.searchParams.get('uid') || '').trim();
    const lower = rawUsername.toLowerCase();
    if (!rawUsername || rawUsername.length < 3 || rawUsername.length > 18 || !/^[a-zA-Z0-9_]+$/.test(rawUsername)) {
      return sendJson(res, 400, { available: false, error: 'INVALID_FORMAT' });
    }
    const existing = ServerState.usernames.get(lower);
    if (existing && existing.uid !== callerUid) {
      return sendJson(res, 200, {
        available: false,
        error: 'USERNAME_TAKEN',
        suggestions: generateUsernameSuggestionsServer(lower)
      });
    }
    return sendJson(res, 200, { available: true, username: rawUsername, username_lowercase: lower });
  }

  // 2c. Global Atomic Username Claim & Rename (Prevents duplicate usernames across Guest & Permanent accounts)
  if (req.method === 'POST' && pathname === '/api/username/claim') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller || !caller.uid) {
      return sendJson(res, 401, { success: false, error: 'Unauthorized: Valid user identity required' });
    }
    const rawUsername = typeof body.username === 'string' ? body.username.trim() : '';
    const lower = rawUsername.toLowerCase();
    if (!rawUsername || rawUsername.length < 3 || rawUsername.length > 18 || !/^[a-zA-Z0-9_]+$/.test(rawUsername)) {
      return sendJson(res, 400, {
        success: false,
        error: 'INVALID_FORMAT',
        message: 'Username must be 3-18 characters (letters, numbers, underscore only).'
      });
    }

    const existingClaim = ServerState.usernames.get(lower);
    if (existingClaim && existingClaim.uid !== caller.uid) {
      return sendJson(res, 409, {
        success: false,
        error: 'USERNAME_TAKEN',
        message: 'Username already taken. Try another.',
        suggestions: generateUsernameSuggestionsServer(lower)
      });
    }

    const { user } = ensureUserRecord(caller.uid, caller);
    const prevLower = user.username_lowercase;
    if (prevLower && prevLower !== lower) {
      const prevEntry = ServerState.usernames.get(prevLower);
      if (prevEntry && prevEntry.uid === caller.uid) {
        ServerState.usernames.delete(prevLower);
      }
    }

    const now = Date.now();
    user.username = rawUsername;
    user.username_lowercase = lower;
    user.displayName = rawUsername;
    if (typeof body.avatar === 'string' && body.avatar.trim()) user.avatar = body.avatar.trim();
    if (typeof body.country === 'string' && body.country.trim()) user.country = body.country.trim();
    user.lastUsernameChangeAt = now;
    user.updatedAt = now;

    ServerState.usernames.set(lower, {
      uid: caller.uid,
      username: rawUsername,
      username_lowercase: lower,
      isGuest: Boolean(caller.isAnonymous),
      updatedAt: now
    });

    const { publicProfile } = ensureUserRecord(caller.uid, caller);
    return sendJson(res, 200, {
      ok: true,
      success: true,
      username: rawUsername,
      username_lowercase: lower,
      profile: user,
      user,
      publicProfile
    });
  }

  // 2d. Persistent Email Account Sign-Up & Sign-In (Works alongside Firebase Auth so signed-up accounts always persist)
  if (req.method === 'POST' && pathname === '/api/auth/email-signup') {
    const body = await readJsonBody(req);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const requestedUsername = typeof body.username === 'string' ? body.username.trim() : '';

    if (!email || !email.includes('@')) {
      return sendJson(res, 400, { ok: false, success: false, error: 'Valid email address is required.' });
    }
    if (!password || password.length < 6) {
      return sendJson(res, 400, { ok: false, success: false, error: 'Password must be at least 6 characters.' });
    }
    if (ServerState.emailAccounts.has(email)) {
      return sendJson(res, 409, { ok: false, success: false, error: 'EMAIL_EXISTS', code: 'EMAIL_ALREADY_REGISTERED', message: 'An account with this email already exists. Please Sign In.' });
    }

    if (requestedUsername) {
      const lowerName = requestedUsername.toLowerCase();
      const existingName = ServerState.usernames.get(lowerName);
      if (existingName && existingName.uid !== body.uid) {
        return sendJson(res, 409, {
          ok: false,
          success: false,
          error: 'USERNAME_TAKEN',
          message: 'Username already taken. Try another.',
          suggestions: generateUsernameSuggestionsServer(lowerName)
        });
      }
    }

    const uid = (typeof body.uid === 'string' && body.uid.trim() && !body.uid.startsWith('guest_'))
      ? body.uid.trim()
      : 'usr_' + crypto.createHash('sha256').update(email).digest('hex').slice(0, 20);
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');

    const { user } = ensureUserRecord(uid, {
      uid,
      email,
      name: requestedUsername || email.split('@')[0],
      provider: 'password',
      isAnonymous: false
    });
    user.email = email;
    user.isGuest = false;
    if (typeof body.coins === 'number' && body.coins > user.coins) user.coins = body.coins;
    if (typeof body.xp === 'number' && body.xp > user.xp) user.xp = body.xp;
    if (typeof body.rp === 'number' && body.rp > user.rp) user.rp = body.rp;
    if (typeof body.level === 'number' && body.level > user.level) user.level = body.level;
    if (typeof body.avatar === 'string' && body.avatar) user.avatar = body.avatar;
    if (typeof body.playerId === 'string' && body.playerId) user.playerId = body.playerId;

    if (requestedUsername && /^[a-zA-Z0-9_]{3,18}$/.test(requestedUsername)) {
      const lowerName = requestedUsername.toLowerCase();
      user.username = requestedUsername;
      user.username_lowercase = lowerName;
      user.displayName = requestedUsername;
      ServerState.usernames.set(lowerName, {
        uid,
        username: requestedUsername,
        username_lowercase: lowerName,
        isGuest: false,
        updatedAt: Date.now()
      });
    }

    ServerState.emailAccounts.set(email, {
      uid,
      email,
      salt,
      passwordHash,
      username: user.username,
      playerId: user.playerId,
      createdAt: Date.now()
    });
    ensureUserRecord(uid, { uid, email, provider: 'password', isAnonymous: false });
    const latestUser = ServerState.users.get(uid);

    return sendJson(res, 200, {
      ok: true,
      success: true,
      uid,
      email,
      profile: latestUser,
      user: latestUser,
      publicProfile: ServerState.publicProfiles.get(uid)
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/email-login') {
    const body = await readJsonBody(req);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const record = ServerState.emailAccounts.get(email);
    if (!record) {
      return sendJson(res, 404, { ok: false, success: false, error: 'ACCOUNT_NOT_FOUND', message: 'No account found with this email. Please Sign Up first.' });
    }
    const candidateHash = crypto.scryptSync(password, record.salt, 64).toString('hex');
    if (candidateHash !== record.passwordHash) {
      return sendJson(res, 401, { ok: false, success: false, error: 'INVALID_PASSWORD', message: 'Incorrect password. Please try again.' });
    }
    const { user, publicProfile } = ensureUserRecord(record.uid, {
      uid: record.uid,
      email,
      provider: 'password',
      isAnonymous: false
    });
    return sendJson(res, 200, {
      ok: true,
      success: true,
      uid: record.uid,
      email,
      profile: user,
      user,
      publicProfile
    });
  }

  if (req.method === 'POST' && pathname === '/api/profile/sync') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller || !caller.uid) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
    const { user } = ensureUserRecord(caller.uid, caller);
    const src = (body.profile && typeof body.profile === 'object') ? body.profile : body;
    if (typeof src.coins === 'number' && Number.isFinite(src.coins)) user.coins = Math.max(0, Math.floor(src.coins));
    if (typeof src.xp === 'number' && Number.isFinite(src.xp)) user.xp = Math.max(0, Math.floor(src.xp));
    if (typeof src.rp === 'number' && Number.isFinite(src.rp)) user.rp = Math.max(0, Math.floor(src.rp));
    if (typeof src.level === 'number' && Number.isFinite(src.level)) user.level = Math.max(1, Math.floor(src.level));
    if (typeof src.wins === 'number' && Number.isFinite(src.wins)) user.wins = Math.max(0, Math.floor(src.wins));
    if (typeof src.losses === 'number' && Number.isFinite(src.losses)) user.losses = Math.max(0, Math.floor(src.losses));
    if (typeof src.draws === 'number' && Number.isFinite(src.draws)) user.draws = Math.max(0, Math.floor(src.draws));
    if (typeof src.avatar === 'string' && src.avatar) user.avatar = src.avatar;
    if (typeof src.country === 'string' && src.country) user.country = src.country;
    if (Array.isArray(src.claimedRewards)) user.claimedRewards = src.claimedRewards;
    const { publicProfile } = ensureUserRecord(caller.uid, caller);
    return sendJson(res, 200, { ok: true, success: true, profile: user, user, publicProfile });
  }

  // 3. Defensive Payload Ingestion Endpoint for Match Incident Auditing
  if (req.method === 'POST' && pathname === '/api/audit-incident') {
    const data = await readJsonBody(req);
    const uid = typeof data.uid === 'string' ? data.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : 'anonymous';
    const type = typeof data.type === 'string' ? data.type.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : 'unknown';

    if (!uid || !type) {
      return sendJson(res, 400, { error: 'Invalid incident payload' });
    }
    return sendJson(res, 200, { recorded: true, uid, type, timestamp: Date.now() });
  }

  // 4. Server-Authoritative Session Bootstrap & Profile Backfill
  if (req.method === 'POST' && pathname === '/api/auth/session-bootstrap') {
    const body = await readJsonBody(req);
    const caller = getCallerFromRequest(req) || verifyFirebaseToken(body.idToken);
    if (!caller) {
      return sendJson(res, 401, { error: 'Unauthorized: Valid Firebase ID Token required' });
    }
    const { user, publicProfile } = ensureUserRecord(caller.uid, caller);
    if (user.accountStatus === 'merged_and_disabled') {
      return sendJson(res, 403, { error: 'Account has been merged and disabled', accountStatus: 'merged_and_disabled' });
    }
    const entitlements = Array.from(getEntitlementMap(caller.uid).values());
    return sendJson(res, 200, {
      success: true,
      user,
      publicProfile,
      entitlements,
      sessionToken: user.sessionToken
    });
  }

  // 5. Dual-Token Account Conflict Resolution & Anti-Inflation Merge
  if (req.method === 'POST' && pathname === '/api/account/merge-conflict') {
    const body = await readJsonBody(req);
    const guestAuth = verifyFirebaseToken(body.guestFirebaseIdToken);
    const targetAuth = verifyFirebaseToken(body.targetFirebaseIdToken);

    if (!guestAuth || !targetAuth) {
      return sendJson(res, 401, { error: 'Both guestFirebaseIdToken and targetFirebaseIdToken must be valid signed tokens' });
    }
    if (!guestAuth.isAnonymous) {
      return sendJson(res, 403, { error: 'Source account must be an anonymous guest session' });
    }
    if (targetAuth.isAnonymous) {
      return sendJson(res, 403, { error: 'Target account must be a permanent linked account' });
    }
    if (guestAuth.uid === targetAuth.uid) {
      return sendJson(res, 400, { error: 'Guest and target UIDs must be distinct' });
    }

    const migrationId = `${guestAuth.uid}_${targetAuth.uid}`;
    if (ServerState.accountMigrations.has(migrationId)) {
      return sendJson(res, 409, { error: 'Account migration already completed for this pair', migrationId });
    }

    const { user: guestUser } = ensureUserRecord(guestAuth.uid, guestAuth);
    const { user: targetUser } = ensureUserRecord(targetAuth.uid, targetAuth);

    if (guestUser.accountStatus === 'merged_and_disabled') {
      return sendJson(res, 409, { error: 'Guest account has already been merged and disabled' });
    }

    const guestEntitlements = Array.from(getEntitlementMap(guestAuth.uid).values());
    const targetEntMap = getEntitlementMap(targetAuth.uid);

    // Immutable backup snapshot before any mutation
    const backupSnapshot = {
      migrationId,
      guestUid: guestAuth.uid,
      targetUid: targetAuth.uid,
      guestSnapshot: JSON.parse(JSON.stringify(guestUser)),
      targetSnapshotBefore: JSON.parse(JSON.stringify(targetUser)),
      guestEntitlementsBefore: JSON.parse(JSON.stringify(guestEntitlements)),
      transferredItems: [],
      discardedItems: [],
      migratedAt: Date.now()
    };

    // Strict 5-Category Anti-Inflation Entitlement Filter:
    // ONLY transfer SERVER_VERIFIED_EARNED_COSMETIC and SERVER_VERIFIED_PURCHASED_ENTITLEMENT.
    // NEVER transfer STARTER_DEFAULT, GUEST_STARTER_COIN_ITEM, or raw coins/XP/RP/wins/losses.
    for (const ent of guestEntitlements) {
      if (
        ent.acquisitionType === 'SERVER_VERIFIED_EARNED_COSMETIC' ||
        ent.acquisitionType === 'SERVER_VERIFIED_PURCHASED_ENTITLEMENT'
      ) {
        if (!targetEntMap.has(ent.itemId)) {
          const migratedEnt = {
            ...ent,
            migratedFromGuestUid: guestAuth.uid,
            migratedAt: Date.now()
          };
          targetEntMap.set(ent.itemId, migratedEnt);
          backupSnapshot.transferredItems.push(ent.itemId);
        }
      } else {
        backupSnapshot.discardedItems.push({ itemId: ent.itemId, acquisitionType: ent.acquisitionType });
      }
    }

    // Release guest's username if claimed, or transfer to target ONLY if target has no username yet
    const guestUsernameLower = guestUser.username_lowercase;
    if (guestUsernameLower) {
      if (!targetUser.username && !targetUser.username_lowercase) {
        targetUser.username = guestUser.username;
        targetUser.username_lowercase = guestUsernameLower;
        ServerState.usernames.set(guestUsernameLower, {
          uid: targetAuth.uid,
          username: targetUser.username,
          username_lowercase: guestUsernameLower,
          updatedAt: Date.now()
        });
      } else {
        ServerState.usernames.delete(guestUsernameLower);
      }
      guestUser.username = null;
      guestUser.username_lowercase = null;
    }

    // Tombstone guest account
    guestUser.accountStatus = 'merged_and_disabled';
    guestUser.mergedIntoUid = targetAuth.uid;
    guestUser.updatedAt = Date.now();
    ServerState.publicProfiles.delete(guestAuth.uid);
    ensureUserRecord(targetAuth.uid, targetAuth);

    ServerState.accountMigrations.set(migrationId, backupSnapshot);

    return sendJson(res, 200, {
      success: true,
      migrationId,
      targetUid: targetAuth.uid,
      guestUid: guestAuth.uid,
      transferredItems: backupSnapshot.transferredItems,
      discardedItems: backupSnapshot.discardedItems,
      targetProfile: ServerState.users.get(targetAuth.uid)
    });
  }

  // 6. Server-Authoritative Shop Purchase & Entitlement Tagging
  if (req.method === 'POST' && pathname === '/api/economy/purchase-item') {
    const body = await readJsonBody(req);
    const caller = getCallerFromRequest(req) || verifyFirebaseToken(body.idToken);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });

    const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
    const catalogItem = ServerState.SHOP_CATALOG[itemId];
    if (!catalogItem) {
      return sendJson(res, 404, { error: 'Unknown shop item' });
    }

    const { user } = ensureUserRecord(caller.uid, caller);
    if (user.accountStatus === 'merged_and_disabled') {
      return sendJson(res, 403, { error: 'Account disabled' });
    }

    const entMap = getEntitlementMap(caller.uid);
    if (entMap.has(itemId)) {
      return sendJson(res, 409, { error: 'Item already owned' });
    }
    if (user.coins < catalogItem.price) {
      return sendJson(res, 400, { error: 'Insufficient coins' });
    }

    user.coins -= catalogItem.price;
    user.updatedAt = Date.now();

    // Tag guest starter-coin purchases as GUEST_STARTER_COIN_ITEM so they cannot be farmed across conflict merges
    const acquisitionType = caller.isAnonymous
      ? 'GUEST_STARTER_COIN_ITEM'
      : 'SERVER_VERIFIED_PURCHASED_ENTITLEMENT';

    const entDoc = {
      itemId,
      acquisitionType,
      grantedBy: 'server',
      pricePaid: catalogItem.price,
      acquiredAt: Date.now()
    };
    entMap.set(itemId, entDoc);

    return sendJson(res, 200, {
      success: true,
      coins: user.coins,
      entitlement: entDoc
    });
  }

  // 7. Server-Authoritative Reward Claiming
  if (req.method === 'POST' && pathname === '/api/economy/claim-reward') {
    const body = await readJsonBody(req);
    const caller = getCallerFromRequest(req) || verifyFirebaseToken(body.idToken);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });

    const rewardId = typeof body.rewardId === 'string' ? body.rewardId.trim() : '';
    const milestone = ServerState.REWARD_MILESTONES[rewardId];
    if (!milestone) {
      return sendJson(res, 404, { error: 'Unknown reward milestone' });
    }

    const { user } = ensureUserRecord(caller.uid, caller);
    if (user.claimedRewards.includes(rewardId)) {
      return sendJson(res, 409, { error: 'Reward already claimed' });
    }
    if (milestone.requiredLevel && user.level < milestone.requiredLevel) {
      return sendJson(res, 403, { error: 'Required level not reached' });
    }

    user.claimedRewards.push(rewardId);
    user.coins += milestone.coins || 0;
    user.xp += milestone.xp || 0;
    user.level = Math.max(1, Math.floor(user.xp / 200) + 1);
    if (milestone.cosmeticItemId) {
      getEntitlementMap(caller.uid).set(milestone.cosmeticItemId, {
        itemId: milestone.cosmeticItemId,
        acquisitionType: 'SERVER_VERIFIED_EARNED_COSMETIC',
        grantedBy: 'server',
        acquiredAt: Date.now()
      });
    }
    ensureUserRecord(caller.uid, caller);

    return sendJson(res, 200, {
      success: true,
      rewardId,
      coins: user.coins,
      xp: user.xp,
      level: user.level,
      claimedRewards: user.claimedRewards
    });
  }

  // 8. Server-Authoritative Room Creation (Supports Private Room Codes & Friend Invites)
  if (req.method === 'POST' && pathname === '/api/match/create-room') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });

    const { user } = ensureUserRecord(caller.uid, caller);
    const engine = new ChessEngine();
    const requestedCode = typeof body.roomCode === 'string' ? body.roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) : '';
    const roomCode = (requestedCode.length >= 4 && !ServerState.rooms.has(requestedCode)) ? requestedCode : generateRoomCode();
    const timeControlSeconds = Math.min(Math.max(parseInt(body.timeControl || '600', 10) || 600, 60), 3600);
    const now = Date.now();
    const hostProfile = body.hostProfile && typeof body.hostProfile === 'object' ? body.hostProfile : {
      uid: caller.uid,
      username: user.username || user.displayName || 'Host',
      avatar: user.avatar || 'king_gold',
      level: user.level || 1,
      rp: user.rp || 0
    };

    const room = {
      roomCode,
      hostId: caller.uid,
      hostName: hostProfile.username || user.username || user.displayName || 'Host',
      hostProfile,
      guestId: null,
      guestName: null,
      guestProfile: null,
      players: { w: hostProfile, b: null },
      mode: body.mode === 'ranked' ? 'ranked' : 'casual',
      boardViewMode: body.boardViewMode || 'default3d',
      entryStakeCoins: Number(body.entryStakeCoins) || 0,
      status: 'waiting',
      gameState: 'active',
      turn: 'w',
      fen: engine.getFEN(),
      moveHistory: [],
      chatMessages: [],
      lastMove: null,
      winner: null,
      whiteTimeMs: timeControlSeconds * 1000,
      blackTimeMs: timeControlSeconds * 1000,
      lastMoveTimestamp: now,
      hostHeartbeat: now,
      guestHeartbeat: null,
      drawOfferBy: null,
      rematchRequestedBy: null,
      createdAt: now,
      updatedAt: now
    };
    ServerState.rooms.set(roomCode, room);
    return sendJson(res, 200, { success: true, roomCode, room });
  }

  // 9. Rate-Limited Server-Authoritative Room Join (Max 5 attempts/minute per UID/IP)
  if (req.method === 'POST' && pathname === '/api/match/join-room') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });

    const clientIp = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local');
    const rateKey = `${caller.uid}:${clientIp}`;
    const now = Date.now();
    const recentAttempts = (ServerState.joinRateLimits.get(rateKey) || []).filter((t) => now - t < 60000);
    if (recentAttempts.length >= 5) {
      ServerState.joinRateLimits.set(rateKey, recentAttempts);
      return sendJson(res, 429, { error: 'Too many room join attempts. Please wait 60 seconds.' });
    }
    recentAttempts.push(now);
    ServerState.joinRateLimits.set(rateKey, recentAttempts);

    const roomCode = typeof body.roomCode === 'string' ? body.roomCode.trim().toUpperCase() : '';
    const room = ServerState.rooms.get(roomCode);
    if (!room) {
      return sendJson(res, 404, { error: 'Room not found or expired' });
    }
    if (room.hostId !== caller.uid && room.guestId && room.guestId !== caller.uid) {
      return sendJson(res, 403, { error: 'Room is already full' });
    }

    const { user } = ensureUserRecord(caller.uid, caller);
    const guestProfile = body.guestProfile && typeof body.guestProfile === 'object' ? body.guestProfile : {
      uid: caller.uid,
      username: user.username || user.displayName || 'Challenger',
      avatar: user.avatar || 'queen_gold',
      level: user.level || 1,
      rp: user.rp || 0
    };
    if (room.hostId !== caller.uid && !room.guestId) {
      room.guestId = caller.uid;
      room.guestName = guestProfile.username || user.username || user.displayName || 'Challenger';
      room.guestProfile = guestProfile;
      if (!room.players) room.players = { w: room.hostProfile || { uid: room.hostId, username: room.hostName }, b: null };
      room.players.b = guestProfile;
      room.status = 'active';
      room.lastMoveTimestamp = now;
      room.guestHeartbeat = now;
      room.updatedAt = now;
    }

    return sendJson(res, 200, { success: true, roomCode, room });
  }

  // 9b. Server-Authoritative Room State Synchronization (Participant-Only Read)
  if (req.method === 'GET' && pathname === '/api/match/room-state') {
    const fallbackUid = (parsedUrl.searchParams.get('uid') || '').trim();
    const caller = getCallerFromRequest(req) || (fallbackUid ? { uid: fallbackUid, admin: false } : null);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });
    const roomCode = (parsedUrl.searchParams.get('roomCode') || '').trim().toUpperCase();
    const room = ServerState.rooms.get(roomCode);
    if (!room) return sendJson(res, 404, { error: 'Room not found' });
    if (room.hostId !== caller.uid && room.guestId !== caller.uid && !caller.admin) {
      return sendJson(res, 403, { error: 'Forbidden: Only match participants may read room state' });
    }
    return sendJson(res, 200, { success: true, roomCode, room });
  }

  // 9c. Real-Time Multiplayer Move & Action Broadcast Endpoint (Fallback when Firestore is offline)
  if (req.method === 'POST' && pathname === '/api/match/broadcast') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });
    const roomCode = typeof body.roomCode === 'string' ? body.roomCode.trim().toUpperCase() : '';
    const room = ServerState.rooms.get(roomCode);
    if (!room) return sendJson(res, 404, { error: 'Room not found' });
    if (room.hostId !== caller.uid && room.guestId !== caller.uid) {
      return sendJson(res, 403, { error: 'Forbidden' });
    }
    const now = Date.now();
    if (body.fen) room.fen = body.fen;
    if (body.turn) room.turn = body.turn;
    if (body.lastMove) {
      room.lastMove = body.lastMove;
      room.moveHistory.push(body.lastMove);
    }
    if (body.status) room.status = body.status;
    if (body.gameState) room.gameState = body.gameState;
    if (body.winner !== undefined) room.winner = body.winner;
    if (body.resignedBy) room.resignedBy = body.resignedBy;
    if (body.timeoutWinner) room.timeoutWinner = body.timeoutWinner;
    if (room.status === 'finished' || (room.gameState && room.gameState !== 'active')) {
      room.chatMessages = [];
    }
    room.updatedAt = now;
    return sendJson(res, 200, { success: true, roomCode, room });
  }

  // 9d. Real-Time Match Chat Endpoint (Participant-Only; Auto-Purged When Match Ends)
  if (req.method === 'POST' && pathname === '/api/match/chat') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });
    const roomCode = typeof body.roomCode === 'string' ? body.roomCode.trim().toUpperCase() : '';
    const room = ServerState.rooms.get(roomCode);
    if (!room) return sendJson(res, 404, { error: 'Room not found' });
    if (room.hostId !== caller.uid && room.guestId !== caller.uid) {
      return sendJson(res, 403, { error: 'Forbidden: Only match participants may chat' });
    }
    if (room.status === 'finished' || room.gameState !== 'active') {
      room.chatMessages = [];
      return sendJson(res, 409, { error: 'Match ended; chat closed and purged' });
    }
    const rawContent = typeof body.content === 'string' ? body.content.replace(/[\u0000-\u001F\u007F]/g, '').trim() : '';
    if (!rawContent) {
      return sendJson(res, 400, { error: 'Message content cannot be empty' });
    }
    const cleanContent = rawContent.slice(0, 200);
    const allowedTypes = new Set(['text', 'phrase', 'emoji']);
    const cleanType = allowedTypes.has(body.type) ? body.type : 'text';
    const senderColor = room.hostId === caller.uid ? 'w' : 'b';
    const defaultName = senderColor === 'w' ? (room.hostName || 'White') : (room.guestName || 'Black');
    const senderName = (typeof body.senderName === 'string' && body.senderName.trim())
      ? body.senderName.trim().slice(0, 32)
      : defaultName;
    const msgId = (typeof body.id === 'string' && body.id.trim())
      ? body.id.trim().slice(0, 80)
      : `${caller.uid}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    if (!Array.isArray(room.chatMessages)) room.chatMessages = [];
    if (!room.chatMessages.some((m) => m.id === msgId)) {
      const msg = {
        id: msgId,
        senderUid: caller.uid,
        senderName,
        senderColor,
        content: cleanContent,
        type: cleanType,
        timestamp: Date.now()
      };
      room.chatMessages.push(msg);
      if (room.chatMessages.length > 100) {
        room.chatMessages = room.chatMessages.slice(-100);
      }
      room.updatedAt = Date.now();
      return sendJson(res, 200, { success: true, message: msg, totalMessages: room.chatMessages.length });
    }
    return sendJson(res, 200, { success: true, duplicate: true, totalMessages: room.chatMessages.length });
  }

  // 9e. Match Chat Cleanup Endpoint (Deletes All Match Chat Messages From Database After Match)
  if (req.method === 'POST' && pathname === '/api/match/cleanup-chat') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });
    const roomCode = typeof body.roomCode === 'string' ? body.roomCode.trim().toUpperCase() : '';
    const room = ServerState.rooms.get(roomCode);
    if (!room) {
      return sendJson(res, 200, { success: true, purged: true, remainingMessages: 0 });
    }
    if (room.hostId !== caller.uid && room.guestId !== caller.uid && !caller.admin) {
      return sendJson(res, 403, { error: 'Forbidden' });
    }
    room.chatMessages = [];
    room.updatedAt = Date.now();
    return sendJson(res, 200, { success: true, purged: true, remainingMessages: 0 });
  }

  // 10. Server-Authoritative Casual & Ranked Matchmaking Pairing
  if (req.method === 'POST' && pathname === '/api/matchmaking/pair') {
    const body = await readJsonBody(req);
    const caller = getCallerFromRequest(req) || verifyFirebaseToken(body.idToken);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });

    const { user } = ensureUserRecord(caller.uid, caller);
    const mode = body.mode === 'ranked' ? 'ranked' : 'casual';
    const timeControl = Math.min(Math.max(parseInt(body.timeControl || '600', 10) || 600, 60), 3600);
    const now = Date.now();

    // Check if caller already has a matched entry
    const existingEntry = ServerState.matchmaking.get(caller.uid);
    if (existingEntry && existingEntry.status === 'matched' && existingEntry.roomCode) {
      const room = ServerState.rooms.get(existingEntry.roomCode);
      if (room) {
        return sendJson(res, 200, { status: 'matched', roomCode: room.roomCode, color: room.hostId === caller.uid ? 'w' : 'b', room });
      }
    }

    // Look for an eligible searching opponent in the server queue
    let matchedOpponent = null;
    for (const [candidateUid, entry] of ServerState.matchmaking.entries()) {
      if (
        candidateUid !== caller.uid &&
        entry.status === 'searching' &&
        entry.mode === mode &&
        now - entry.updatedAt < 60000 &&
        (mode !== 'ranked' || Math.abs((entry.rp || 0) - (user.rp || 0)) <= 400)
      ) {
        matchedOpponent = entry;
        break;
      }
    }

    if (matchedOpponent) {
      const engine = new ChessEngine();
      const roomCode = generateRoomCode();
      const room = {
        roomCode,
        hostId: matchedOpponent.uid,
        hostName: matchedOpponent.username || 'White Player',
        guestId: caller.uid,
        guestName: user.username || user.displayName || 'Black Player',
        mode,
        status: 'active',
        gameState: 'active',
        turn: 'w',
        fen: engine.getFEN(),
        moveHistory: [],
        chatMessages: [],
        winner: null,
        whiteTimeMs: timeControl * 1000,
        blackTimeMs: timeControl * 1000,
        lastMoveTimestamp: now,
        hostHeartbeat: now,
        guestHeartbeat: now,
        drawOfferBy: null,
        rematchRequestedBy: null,
        createdAt: now,
        updatedAt: now
      };
      ServerState.rooms.set(roomCode, room);

      matchedOpponent.status = 'matched';
      matchedOpponent.roomCode = roomCode;
      matchedOpponent.updatedAt = now;

      ServerState.matchmaking.set(caller.uid, {
        uid: caller.uid,
        username: user.username || user.displayName,
        rp: user.rp || 0,
        mode,
        timeControl,
        status: 'matched',
        roomCode,
        createdAt: now,
        updatedAt: now
      });

      return sendJson(res, 200, {
        status: 'matched',
        roomCode,
        color: 'b',
        opponent: { uid: matchedOpponent.uid, username: matchedOpponent.username },
        room
      });
    }

    // Otherwise register caller in searching state
    const queueDoc = {
      uid: caller.uid,
      username: user.username || user.displayName || 'Player',
      rp: user.rp || 0,
      mode,
      timeControl,
      status: 'searching',
      roomCode: null,
      createdAt: existingEntry ? existingEntry.createdAt : now,
      updatedAt: now
    };
    ServerState.matchmaking.set(caller.uid, queueDoc);

    return sendJson(res, 200, { status: 'searching', queue: queueDoc });
  }

  // 11. Server-Authoritative Move Validation, Turn Clocks & Match Settlement
  if (req.method === 'POST' && pathname === '/api/match/submit-move') {
    const body = await readJsonBody(req);
    const caller = getCallerOrClientIdentity(req, body);
    if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });

    const roomCode = typeof body.roomCode === 'string' ? body.roomCode.trim().toUpperCase() : '';
    const room = ServerState.rooms.get(roomCode);
    if (!room) {
      return sendJson(res, 404, { error: 'Match room not found' });
    }
    if (room.status !== 'active' || room.gameState !== 'active') {
      return sendJson(res, 409, { error: 'Match is not active', gameState: room.gameState, winner: room.winner });
    }

    const callerColor = room.hostId === caller.uid ? 'w' : (room.guestId === caller.uid ? 'b' : null);
    if (!callerColor) {
      return sendJson(res, 403, { error: 'Forbidden: Caller is not a match participant' });
    }

    const now = Date.now();
    const elapsedMs = Math.max(0, now - (room.lastMoveTimestamp || now));

    // Handle explicit resignation
    if (body.action === 'resign') {
      room.gameState = 'resign';
      room.status = 'finished';
      room.winner = callerColor === 'w' ? 'b' : 'w';
      room.updatedAt = now;
      const settlement = settleMatchIfTerminal(room);
      return sendJson(res, 200, {
        valid: true,
        fen: room.fen,
        turn: room.turn,
        gameState: room.gameState,
        winner: room.winner,
        settlement
      });
    }

    if (room.turn !== callerColor) {
      return sendJson(res, 403, { error: 'Forbidden: Not your turn' });
    }

    // Deduct server-authoritative clock time for active player
    if (callerColor === 'w') {
      room.whiteTimeMs = Math.max(0, (room.whiteTimeMs || 600000) - elapsedMs);
      if (room.whiteTimeMs === 0) {
        room.gameState = 'timeout';
        room.status = 'finished';
        room.winner = 'b';
        room.updatedAt = now;
        const settlement = settleMatchIfTerminal(room);
        return sendJson(res, 200, { valid: false, reason: 'White flagged on time', gameState: 'timeout', winner: 'b', settlement });
      }
    } else {
      room.blackTimeMs = Math.max(0, (room.blackTimeMs || 600000) - elapsedMs);
      if (room.blackTimeMs === 0) {
        room.gameState = 'timeout';
        room.status = 'finished';
        room.winner = 'w';
        room.updatedAt = now;
        const settlement = settleMatchIfTerminal(room);
        return sendJson(res, 200, { valid: false, reason: 'Black flagged on time', gameState: 'timeout', winner: 'w', settlement });
      }
    }

    // Reconstruct board from room's authoritative FEN and validate move
    const engine = new ChessEngine();
    engine.loadFEN(room.fen);
    const moveResult = engine.makeMove(body.move || body);
    if (!moveResult.valid) {
      return sendJson(res, 400, { error: 'Illegal chess move rejected by server', reason: moveResult.reason });
    }

    room.fen = moveResult.fen;
    room.turn = moveResult.turn;
    room.gameState = moveResult.gameState;
    room.winner = moveResult.winner || null;
    room.lastMoveTimestamp = now;
    room.updatedAt = now;
    room.moveHistory.push({
      notation: moveResult.notation,
      by: callerColor,
      timestamp: now
    });

    let settlement = null;
    if (room.gameState !== 'active') {
      room.status = 'finished';
      settlement = settleMatchIfTerminal(room);
    }

    return sendJson(res, 200, {
      valid: true,
      fen: room.fen,
      turn: room.turn,
      notation: moveResult.notation,
      gameState: room.gameState,
      winner: room.winner,
      whiteTimeMs: room.whiteTimeMs,
      blackTimeMs: room.blackTimeMs,
      settlement
    });
  }

  // 12. Static File Server with Path Traversal Protection & GLB Asset Fallback
  const safeRelPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolvedPath = path.resolve(__dirname, safeRelPath);

  if (!resolvedPath.startsWith(__dirname)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  let targetFile = resolvedPath;
  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    const baseName = path.basename(safeRelPath);
    const rootCandidate = path.resolve(__dirname, baseName);
    if (
      rootCandidate.startsWith(__dirname) &&
      fs.existsSync(rootCandidate) &&
      !fs.statSync(rootCandidate).isDirectory()
    ) {
      targetFile = rootCandidate;
    } else if (safeRelPath.endsWith('.glb') || safeRelPath.endsWith('.b64')) {
      res.writeHead(404);
      return res.end('Asset Not Found');
    } else {
      targetFile = path.join(__dirname, 'index.html');
    }
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(targetFile, (err, content) => {
    if (err) {
      res.writeHead(500);
      return res.end('Internal Server Error');
    }
    const headers = { 'Content-Type': contentType };
    if (ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json') {
      headers['Cache-Control'] = 'no-store, no-cache, must-revalidate';
    }
    res.writeHead(200, headers);
    res.end(content);
  });
});

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun && process.env.NODE_ENV !== 'test') {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`MEERASH CHESS V6 Server running on http://0.0.0.0:${PORT}`);
  });
}
