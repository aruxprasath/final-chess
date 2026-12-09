/**
 * MEERASH CHESS V6 - Firestore & Identity Service Layer
 * Implements Compat v10.7.1 initialization, FtechUsernameService (NFKC + 3-way atomic
 * username reservation + dynamic alternative generator), and public/private profile sync.
 */

const MEERASH_HOSTED_BACKEND_URL = 'https://ais-pre-pghrzhlpsjvgivhzrdirvs-905085241321.asia-southeast1.run.app';

function isCapacitorNativeWebView() {
    if (typeof window === 'undefined' || !window.location) return false;
    if (window.meerashDesktop && window.meerashDesktop.isDesktopApp) return false;
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
        return true;
    }
    const proto = window.location.protocol;
    const host = window.location.hostname;
    const port = window.location.port;
    if (proto === 'capacitor:' || proto === 'file:') return true;
    // Capacitor Android WebView with androidScheme: "https" runs at https://localhost with empty port
    if (proto === 'https:' && host === 'localhost' && !port) return true;
    return false;
}

function resolveMeerashApiUrl(apiPath) {
    const cleanPath = String(apiPath || '').startsWith('/') ? String(apiPath) : `/${apiPath}`;
    if (typeof window !== 'undefined') {
        if (typeof window.MEERASH_API_BASE === 'string' && window.MEERASH_API_BASE.trim()) {
            return `${window.MEERASH_API_BASE.trim().replace(/\/+$/, '')}${cleanPath}`;
        }
        if (isCapacitorNativeWebView()) {
            if (window.USE_FIREBASE_EMULATOR) {
                const emuBase = (typeof window.MEERASH_EMULATOR_API_BASE === 'string' && window.MEERASH_EMULATOR_API_BASE.trim())
                    ? window.MEERASH_EMULATOR_API_BASE.trim().replace(/\/+$/, '')
                    : 'http://10.0.2.2:3000';
                return `${emuBase}${cleanPath}`;
            }
            return `${MEERASH_HOSTED_BACKEND_URL}${cleanPath}`;
        }
    }
    return cleanPath;
}

function fetchMeerashRuntimeConfig(timeoutMs = 1500) {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (window.firebaseConfig && window.firebaseConfig.apiKey) {
        return Promise.resolve(window.firebaseConfig);
    }
    if (window._meerashConfigPromise) {
        return window._meerashConfigPromise;
    }
    const cfgUrl = resolveMeerashApiUrl('/api/config');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => {
        try { controller.abort(); } catch (e) {}
    }, timeoutMs) : null;

    window._meerashConfigPromise = fetch(cfgUrl, controller ? { signal: controller.signal } : undefined)
        .then(res => (res && res.ok ? res.json() : null))
        .then(cfgJson => {
            if (cfgJson && cfgJson.firebase) {
                window.firebaseConfig = { ...(window.firebaseConfig || {}), ...cfgJson.firebase };
                if (cfgJson.firebase.authEmulatorHost) {
                    window.USE_FIREBASE_EMULATOR = true;
                }
            }
            return window.firebaseConfig || null;
        })
        .catch(() => window.firebaseConfig || null)
        .finally(() => {
            if (timer) clearTimeout(timer);
        });

    return window._meerashConfigPromise;
}
if (typeof window !== 'undefined') {
    window.fetchMeerashRuntimeConfig = fetchMeerashRuntimeConfig;
}


function initMeerashFirebase(config) {
    if (typeof firebase === 'undefined') return null;
    const effectiveConfig = config || (typeof window !== 'undefined' && window.firebaseConfig) || {
        authDomain: 'd-chess-93c79.firebaseapp.com',
        databaseURL: 'https://d-chess-93c79-default-rtdb.firebaseio.com',
        projectId: 'd-chess-93c79',
        storageBucket: 'd-chess-93c79.firebasestorage.app',
        messagingSenderId: '626616850612',
        appId: '1:626616850612:web:e66e873931f36f9c9c1fe1',
        measurementId: 'G-088K3FRYNS'
    };

    const isEmulator = typeof window !== 'undefined' && window.USE_FIREBASE_EMULATOR;
    if (!effectiveConfig.apiKey && !isEmulator && (!firebase.apps || !firebase.apps.length)) {
        return null;
    }

    try {
        const app = firebase.apps && firebase.apps.length
            ? firebase.app()
            : firebase.initializeApp(effectiveConfig.apiKey ? effectiveConfig : { ...effectiveConfig, apiKey: 'emulator-demo-key' });
        const auth = firebase.auth();
        const db = firebase.firestore();

        if (auth && firebase.auth.Auth && firebase.auth.Auth.Persistence) {
            auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
        }

        try {
            db.settings({
                experimentalAutoDetectLongPolling: true,
                merge: true
            });
        } catch (e) {
            // Settings already locked by an earlier call
        }

        if (typeof window !== 'undefined' && window.USE_FIREBASE_EMULATOR) {
            try {
                auth.useEmulator('http://127.0.0.1:9099');
                db.useEmulator('127.0.0.1', 8080);
            } catch (e) {}
        } else if (db.enablePersistence) {
            db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
        }

        return { app, auth, db };
    } catch (e) {
        console.warn('[Firebase] initMeerashFirebase fallback:', e.message);
        return null;
    }
}

const FtechUsernameService = {
    RESERVED: new Set([
        'admin', 'moderator', 'system', 'meerash', 'ftech', 'official',
        'support', 'guest', 'null', 'undefined', 'system_bot', 'bot', 'root', 'owner'
    ]),
    BLOCKED_SUBSTRINGS: ['admin', 'mod_', 'system', 'support', 'official', 'fuck', 'shit', 'bitch', 'nazi', 'slur'],

    validateAndNormalize(rawInput) {
        if (typeof rawInput !== 'string') {
            return { valid: false, error: 'Username is required.' };
        }
        const trimmed = rawInput.normalize('NFKC').trim();
        if (trimmed.length < 3 || trimmed.length > 16) {
            return { valid: false, error: 'Username must be between 3 and 16 characters.' };
        }
        if (!/^[A-Za-z0-9_]{3,16}$/.test(trimmed)) {
            return { valid: false, error: 'Only letters, numbers, and underscores (_) are allowed.' };
        }
        const lower = trimmed.toLowerCase();
        if (this.RESERVED.has(lower)) {
            return { valid: false, error: 'This username is reserved.' };
        }
        if (this.BLOCKED_SUBSTRINGS.some((sub) => lower.includes(sub))) {
            return { valid: false, error: 'Username contains restricted terms.' };
        }
        return { valid: true, display: trimmed, lower };
    },

    async isHandleAvailable(lowerHandle, checkFn) {
        if (typeof checkFn === 'function') {
            return Boolean(await checkFn(lowerHandle));
        }
        if (typeof FirestoreDB !== 'undefined' && FirestoreDB.db) {
            try {
                const snap = await FirestoreDB.db.collection('usernames').doc(lowerHandle).get();
                return !snap.exists;
            } catch (e) {
                return true;
            }
        }
        return true;
    },

    async generateAvailableAlternatives(rawInput, checkAvailabilityFn) {
        const cleanBase = String(rawInput || 'Player')
            .normalize('NFKC')
            .replace(/[^A-Za-z0-9_]/g, '')
            .slice(0, 10) || 'Player';
        const base = cleanBase.length < 3 ? cleanBase.padEnd(3, 'X') : cleanBase;

        const yearSuffix = String(new Date().getFullYear()).slice(-2);
        const rand2 = () => String(Math.floor(10 + Math.random() * 89));
        const rand3 = () => String(Math.floor(100 + Math.random() * 899));

        const rawCandidates = [
            `${base}_01`,
            `${base}${yearSuffix}`,
            `${base}_chess`,
            `${base}_gm`,
            `${base}_${rand2()}`,
            `${base}_pro`,
            `${base}${rand3()}`,
            `${base}_royal`,
            `${base}_king`,
            `${base}_x`
        ]
            .map((c) => c.slice(0, 16))
            .filter((c) => this.validateAndNormalize(c).valid);

        const uniqueCandidates = [...new Set(rawCandidates)];
        const checks = await Promise.all(
            uniqueCandidates.map(async (candidate) => {
                const lower = candidate.toLowerCase();
                const free = await this.isHandleAvailable(lower, checkAvailabilityFn);
                return free ? candidate : null;
            })
        );

        const available = checks.filter(Boolean);

        // Fallback pass with 4-digit random suffixes if fewer than 3 primary candidates are free
        if (available.length < 3) {
            const fallbackBase = base.slice(0, 11);
            const fallbackCandidates = [];
            for (let i = 0; i < 6; i++) {
                const suffix = Math.floor(1000 + Math.random() * 9000);
                const cand = `${fallbackBase}_${suffix}`.slice(0, 16);
                if (this.validateAndNormalize(cand).valid && !available.includes(cand)) {
                    fallbackCandidates.push(cand);
                }
            }
            const fallbackChecks = await Promise.all(
                fallbackCandidates.map(async (candidate) => {
                    const free = await this.isHandleAvailable(candidate.toLowerCase(), checkAvailabilityFn);
                    return free ? candidate : null;
                })
            );
            for (const item of fallbackChecks.filter(Boolean)) {
                if (available.length >= 5) break;
                if (!available.includes(item)) available.push(item);
            }
        }

        return available.slice(0, 5);
    },

    async reserveOrRenameUsername(uid, rawInput, extraProfileFields = {}) {
        return FirestoreDB.claimOrRenameUsername(uid, rawInput, extraProfileFields);
    }
};

const FirestoreDB = {
    db: null,
    auth: null,
    currentUid: null,

    init() {
        if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) {
            initMeerashFirebase();
        }
        if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return;
        try {
            this.db = firebase.firestore();
            this.auth = firebase.auth();
        } catch (e) {
            console.warn('[DB] Init skipped (offline/local mode):', e.message);
        }
    },

    uid() {
        return this.currentUid
            || (this.auth && this.auth.currentUser && this.auth.currentUser.uid)
            || null;
    },

    col(name) { return this.db.collection(name); },

    generatePlayerId() {
        return 'FUTX' + Math.floor(100000 + Math.random() * 900000);
    },

    getTodayDateString() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    },

    buildDefaultUserDoc({ uid, username, avatar, country, playerId, isGuest = false, authProviders = [] }) {
        const check = FtechUsernameService.validateAndNormalize(username || 'Grandmaster');
        const displayUsername = check.valid ? check.display : 'Grandmaster';
        const lowerUsername = displayUsername.toLowerCase();
        const pid = playerId || this.generatePlayerId();
        return {
            uid: uid || this.uid() || '',
            playerId: pid,
            username: displayUsername,
            username_lowercase: lowerUsername,
            displayName: displayUsername,
            avatar: avatar || 'avatar_pawn',
            customAvatar: null,
            title: 'Novice',
            country: country || 'GLOBAL',
            bio: '',
            equipped: { skin: 'skin_obsidian_gold', board: 'board_royal_obsidian' },
            isGuest: Boolean(isGuest),
            authProviders: Array.isArray(authProviders) ? authProviders : [],
            accountStatus: 'active',
            coins: 500,
            xp: 0,
            rp: 0,
            level: 1,
            wins: 0,
            losses: 0,
            draws: 0,
            rankTier: 'Bronze',
            rankDivision: 'IV'
        };
    },

    async isUsernameTaken(username) {
        const check = FtechUsernameService.validateAndNormalize(username);
        if (!check.valid) return true;
        if (!this.db) return false;
        try {
            const snap = await this.col('usernames').doc(check.lower).get();
            if (!snap.exists) return false;
            const currentUid = this.uid();
            return snap.data()?.uid !== currentUid;
        } catch (e) {
            console.error('[DB] isUsernameTaken failed:', e);
            return false;
        }
    },

    /**
     * Single Canonical 3-Document Atomic Username Reservation & Rename Transaction
     * Atomically updates:
     *   1. usernames/{username_lowercase}
     *   2. users/{uid}
     *   3. public_profiles/{uid}
     * And releases usernames/{old_lowercase} when renaming.
     */
    async claimOrRenameUsername(uid, rawInput, extraProfileFields = {}) {
        const check = FtechUsernameService.validateAndNormalize(rawInput);
        if (!check.valid) {
            return { ok: false, success: false, code: 'INVALID_FORMAT', error: check.error, msg: check.error };
        }
        const { display, lower } = check;

        if (!this.db || !uid) {
            return { ok: true, success: true, username: display, lower, offline: true };
        }

        const usernameRef = this.col('usernames').doc(lower);
        const userRef = this.col('users').doc(uid);
        const publicProfileRef = this.col('public_profiles').doc(uid);

        try {
            await this.db.runTransaction(async (tx) => {
                // All reads MUST execute before any writes in Firestore transactions
                const [unameSnap, userSnap, pubSnap] = await Promise.all([
                    tx.get(usernameRef),
                    tx.get(userRef),
                    tx.get(publicProfileRef)
                ]);

                if (unameSnap.exists && unameSnap.data().uid !== uid) {
                    const err = new Error('USERNAME_TAKEN');
                    err.code = 'USERNAME_TAKEN';
                    throw err;
                }

                const existingUser = userSnap.exists ? userSnap.data() : {};
                const oldLower = existingUser.username_lowercase || null;

                // Client-side pre-check for 7-day cooldown (enforced authoritatively by Firestore request.time rule)
                if (oldLower && oldLower !== lower && existingUser.lastUsernameChangeAt) {
                    const lastMs = typeof existingUser.lastUsernameChangeAt.toMillis === 'function'
                        ? existingUser.lastUsernameChangeAt.toMillis()
                        : Number(existingUser.lastUsernameChangeAt) || 0;
                    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
                    if (lastMs > 0 && Date.now() - lastMs < sevenDaysMs) {
                        const remainingDays = Math.ceil((sevenDaysMs - (Date.now() - lastMs)) / (24 * 60 * 60 * 1000));
                        const err = new Error(`Username can only be changed once every 7 days (${remainingDays}d remaining).`);
                        err.code = 'COOLDOWN_ACTIVE';
                        throw err;
                    }
                }

                if (oldLower && oldLower !== lower) {
                    const oldRef = this.col('usernames').doc(oldLower);
                    tx.delete(oldRef);
                }

                const serverNow = (typeof firebase !== 'undefined' && firebase.firestore && firebase.firestore.FieldValue)
                    ? firebase.firestore.FieldValue.serverTimestamp()
                    : Date.now();

                tx.set(usernameRef, {
                    uid,
                    username: display,
                    username_lowercase: lower,
                    claimedAt: unameSnap.exists ? (unameSnap.data().claimedAt || serverNow) : serverNow,
                    updatedAt: serverNow
                });

                if (!userSnap.exists) {
                    const baseDoc = this.buildDefaultUserDoc({
                        uid,
                        username: display,
                        avatar: extraProfileFields.avatar,
                        country: extraProfileFields.country,
                        playerId: extraProfileFields.playerId,
                        isGuest: extraProfileFields.isGuest,
                        authProviders: extraProfileFields.authProviders
                    });
                    tx.set(userRef, {
                        ...baseDoc,
                        createdAt: serverNow,
                        updatedAt: serverNow,
                        lastUsernameChangeAt: serverNow
                    });
                } else {
                    tx.update(userRef, {
                        username: display,
                        username_lowercase: lower,
                        displayName: display,
                        ...(extraProfileFields.avatar ? { avatar: extraProfileFields.avatar } : {}),
                        ...(extraProfileFields.country ? { country: extraProfileFields.country } : {}),
                        lastUsernameChangeAt: serverNow,
                        updatedAt: serverNow
                    });
                }

                if (!pubSnap.exists) {
                    const playerId = existingUser.playerId || extraProfileFields.playerId || this.generatePlayerId();
                    tx.set(publicProfileRef, {
                        uid,
                        username: display,
                        username_lowercase: lower,
                        displayName: display,
                        avatar: extraProfileFields.avatar || existingUser.avatar || 'avatar_pawn',
                        customAvatar: existingUser.customAvatar || null,
                        title: existingUser.title || 'Novice',
                        country: extraProfileFields.country || existingUser.country || 'GLOBAL',
                        bio: existingUser.bio || '',
                        equipped: existingUser.equipped || { skin: 'skin_obsidian_gold', board: 'board_royal_obsidian' },
                        playerId,
                        rp: 0,
                        xp: 0,
                        level: 1,
                        wins: 0,
                        losses: 0,
                        draws: 0,
                        rankTier: 'Bronze',
                        rankDivision: 'IV',
                        updatedAt: serverNow
                    });
                } else {
                    tx.update(publicProfileRef, {
                        username: display,
                        username_lowercase: lower,
                        displayName: display,
                        ...(extraProfileFields.avatar ? { avatar: extraProfileFields.avatar } : {}),
                        ...(extraProfileFields.country ? { country: extraProfileFields.country } : {}),
                        updatedAt: serverNow
                    });
                }
            });

            return { ok: true, success: true, username: display, lower };
        } catch (err) {
            if (err.code === 'USERNAME_TAKEN' || String(err.message).includes('USERNAME_TAKEN')) {
                const suggestions = await FtechUsernameService.generateAvailableAlternatives(display);
                return {
                    ok: false,
                    success: false,
                    code: 'USERNAME_TAKEN',
                    error: 'This username is already taken. Here are some available alternatives.',
                    msg: 'This username is already taken. Here are some available alternatives.',
                    suggestions
                };
            }
            return {
                ok: false,
                success: false,
                code: err.code || 'TRANSACTION_FAILED',
                error: err.message || 'Could not reserve username. Please try again.',
                msg: err.message || 'Could not reserve username. Please try again.'
            };
        }
    },

    stripUndefined(obj) {
        if (!obj || typeof obj !== 'object') return {};
        return JSON.parse(JSON.stringify(obj));
    },

    async bootstrapNewUser(uid, profileData) {
        if (!uid) return { ok: false, msg: 'UID unavailable' };
        const claimRes = await this.claimOrRenameUsername(uid, profileData.username, profileData);
        if (!claimRes.ok) {
            return claimRes;
        }
        const doc = this.buildDefaultUserDoc({
            uid,
            username: claimRes.username,
            avatar: profileData.avatar,
            country: profileData.country,
            playerId: profileData.playerId,
            isGuest: profileData.isGuest,
            authProviders: profileData.authProviders
        });
        return { ok: true, data: doc };
    },

    async loadUser(uid) {
        if (!this.db || !uid) return null;
        this.currentUid = uid;
        try {
            const snap = await this.col('users').doc(uid).get();
            return snap.exists ? snap.data() : null;
        } catch (e) {
            console.error('[DB] loadUser failed:', e);
            return null;
        }
    },

    async saveUser(uid, data) {
        if (!this.db || !uid) return;
        // Filter to owner-mutable fields only so client writes never trigger Firestore security rule rejections
        const allowedKeys = [
            'displayName', 'avatar', 'customAvatar', 'title', 'country',
            'bio', 'equipped', 'updatedAt', 'lastActive', 'isGuest', 'authProviders'
        ];
        const safePatch = {};
        for (const k of allowedKeys) {
            if (data && data[k] !== undefined) safePatch[k] = data[k];
        }
        safePatch.updatedAt = Date.now();
        try {
            await this.col('users').doc(uid).set(this.stripUndefined(safePatch), { merge: true });
        } catch (e) {
            console.warn('[DB] saveUser skipped or restricted:', e.message);
        }
    },

    async updateUser(uid, partial) {
        if (!this.db || !uid) return;
        const allowedKeys = [
            'displayName', 'avatar', 'customAvatar', 'title', 'country',
            'bio', 'equipped', 'updatedAt', 'lastActive', 'isGuest', 'authProviders'
        ];
        const safePatch = {};
        for (const k of allowedKeys) {
            if (partial && partial[k] !== undefined) safePatch[k] = partial[k];
        }
        if (Object.keys(safePatch).length === 0) return;
        safePatch.updatedAt = Date.now();
        try {
            await this.col('users').doc(uid).update(this.stripUndefined(safePatch));
        } catch (e) {
            console.warn('[DB] updateUser restricted:', e.message);
        }
    },

    listenUser(uid, callback) {
        if (!this.db || !uid) return () => {};
        return this.col('users').doc(uid).onSnapshot(snap => {
            if (snap.exists) callback(snap.data());
        }, e => console.error('[DB] listenUser error:', e));
    },

    async acquireSessionLock(uid, sessionToken) {
        return { ok: true, token: sessionToken };
    },

    async releaseSessionLock(uid) {
        if (!this.db || !uid) return;
        await this.updateUser(uid, { lastActive: Date.now() });
    },

    /** Server-assisted & Firestore matchmaking queue */
    async joinMatchmakingQueue(uid, playerData, mode = 'ranked', timeControl = 600) {
        const cleanMode = mode === 'ranked' ? 'ranked' : 'casual';
        // Attempt server-authoritative pairing first
        try {
            const token = (this.auth && this.auth.currentUser)
                ? await this.auth.currentUser.getIdToken()
                : `emulator:${uid || 'guest'}:anonymous`;
            const res = await fetch(resolveMeerashApiUrl('/api/matchmaking/pair'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ mode: cleanMode, timeControl })
            });
            if (res.ok) {
                const data = await res.json();
                if (data && data.status === 'matched') {
                    return data;
                }
            }
        } catch (e) {}

        if (!this.db || !uid) return { uid, status: 'searching', mode: cleanMode };
        const now = Date.now();
        const entry = {
            uid,
            username: playerData.username || 'Player',
            mode: cleanMode,
            timeControl: Number(timeControl) || 600,
            status: 'searching',
            createdAt: now,
            updatedAt: now
        };
        try {
            await this.col('matchmaking').doc(uid).set(entry);
        } catch (e) {}
        return entry;
    },

    async leaveMatchmakingQueue(uid) {
        if (!this.db || !uid) return;
        try { await this.col('matchmaking').doc(uid).delete(); } catch (e) {}
    },

    async findRankedOpponent(uid, rp, range = 150) {
        try {
            const token = (this.auth && this.auth.currentUser)
                ? await this.auth.currentUser.getIdToken()
                : `emulator:${uid || 'guest'}:anonymous`;
            const res = await fetch(resolveMeerashApiUrl('/api/matchmaking/pair'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ mode: 'ranked', rp, range })
            });
            if (res.ok) {
                const data = await res.json();
                if (data && data.status === 'matched') return data;
            }
        } catch (e) {}
        return null;
    },

    async findCasualOpponent(uid) {
        try {
            const token = (this.auth && this.auth.currentUser)
                ? await this.auth.currentUser.getIdToken()
                : `emulator:${uid || 'guest'}:anonymous`;
            const res = await fetch(resolveMeerashApiUrl('/api/matchmaking/pair'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ mode: 'casual' })
            });
            if (res.ok) {
                const data = await res.json();
                if (data && data.status === 'matched') return data;
            }
        } catch (e) {}
        return null;
    },

    computeSeasonSoftReset(rp) {
        if (rp <= 100) return 0;
        const details = typeof FtechSystem !== 'undefined' && FtechSystem.getRankDetails
            ? FtechSystem.getRankDetails(rp)
            : { rankGroup: 'Pawn' };
        const group = (details.rankGroup || '').toLowerCase();
        if (group === 'grandmaster' || group === 'legend') return 400;
        if (group === 'master' || group === 'king' || group === 'queen') return 45;
        if (group === 'elite' || group === 'rook' || group === 'bishop') return 45;
        return 15;
    },

    async applySeasonSoftReset(uid, currentData) {
        return currentData;
    },

    async sendFriendInvite(fromUid, fromData, toUid) {
        if (!this.db || !fromUid || !toUid || fromUid === toUid) return { ok: false, msg: 'Invalid target' };
        try {
            await this.col('notifications').doc(toUid).collection('items').add({
                fromUid,
                fromName: fromData.username || 'Grandmaster',
                type: 'match_invite',
                roomCode: fromData.roomCode || '',
                message: `${fromData.username || 'A friend'} invited you to a match!`,
                read: false,
                createdAt: Date.now()
            });
            return { ok: true };
        } catch (e) {
            return { ok: false, msg: e.message };
        }
    },

    async appendMatchHistory(uid, entry) {
        // Competitive stats and match rewards are settled authoritatively by the server
        return true;
    },

    async refreshFriendsStatus(friendUids) {
        if (!this.db || !friendUids || !friendUids.length) return [];
        const results = [];
        for (const fUid of friendUids.slice(0, 30)) {
            try {
                const snap = await this.col('public_profiles').doc(fUid).get();
                if (snap.exists) {
                    const d = snap.data();
                    results.push({
                        uid: fUid,
                        name: d.username || d.displayName,
                        playerId: d.playerId,
                        avatar: d.avatar,
                        rp: d.rp || 0,
                        online: true,
                        inMatch: false,
                        lastSeen: d.updatedAt || Date.now()
                    });
                }
            } catch (e) {}
        }
        return results;
    }
};

if (typeof window !== 'undefined') {
    window.isCapacitorNativeWebView = isCapacitorNativeWebView;
    window.resolveMeerashApiUrl = resolveMeerashApiUrl;
    window.initMeerashFirebase = initMeerashFirebase;
    window.FtechUsernameService = FtechUsernameService;
    window.FirestoreDB = FirestoreDB;
}
if (typeof globalThis !== 'undefined') {
    globalThis.isCapacitorNativeWebView = isCapacitorNativeWebView;
    globalThis.resolveMeerashApiUrl = resolveMeerashApiUrl;
    globalThis.initMeerashFirebase = initMeerashFirebase;
    globalThis.FtechUsernameService = FtechUsernameService;
    globalThis.FirestoreDB = FirestoreDB;
}
