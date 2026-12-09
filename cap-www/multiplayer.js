/**
 * Classic 3D Chess - Multiplayer Networking Module (Firebase Edition).
 * Leverages Cloud Firestore to orchestrate serverless, premium real-time lobbies,
 * presence synchronization, chess move queues, checkmates, and live timers-sync.
 */

window.firebaseConfig = window.firebaseConfig || {
    authDomain: "d-chess-93c79.firebaseapp.com",
    databaseURL: "https://d-chess-93c79-default-rtdb.firebaseio.com",
    projectId: "d-chess-93c79",
    storageBucket: "d-chess-93c79.firebasestorage.app",
    messagingSenderId: "626616850612",
    appId: "1:626616850612:web:e66e873931f36f9c9c1fe1",
    measurementId: "G-088K3FRYNS"
};

class ChessMultiplayer {
    constructor(onMessageCallback, onStatusChangeCallback) {
        this.onMessage = onMessageCallback;
        this.onStatusChange = onStatusChangeCallback;
        this.db = null;
        this.roomCode = null;
        this.playerId = 'player_' + Math.random().toString(36).substring(2, 9);
        this.myColor = 'w'; // 'w' (room creator) or 'b' (room joiner)
        this.isConnected = false;
        this.isMultiplayerActive = false;
        this.processedEventCount = 0;
        this.processedEventIds = new Set();
        this.unsubscribe = null;
        this.creatorId = null;

        // Auto-Reconnect Watchdog
        window.addEventListener('online', () => {
            if (this.isMultiplayerActive && this.roomCode) {
                console.log("Multiplayer: Network online detected. Forcing listener reconnect...");
                this.forceListenerReconnect();
            }
        });

        this.initFirebase();
    }

    async initFirebase() {
        console.log("Multiplayer: Initializing Cloud Firestore interface...");
        this.updateStatus('CONNECTING...', 'error');

        // Fetch runtime Firebase config from /api/config with fast timeout if apiKey is not populated yet
        if (!window.firebaseConfig || !window.firebaseConfig.apiKey) {
            try {
                if (typeof window.fetchMeerashRuntimeConfig === 'function') {
                    await window.fetchMeerashRuntimeConfig(1500);
                } else {
                    const cfgUrl = typeof window.resolveMeerashApiUrl === 'function'
                        ? window.resolveMeerashApiUrl('/api/config')
                        : '/api/config';
                    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
                    const tId = controller ? setTimeout(() => controller.abort(), 1500) : null;
                    const cfgRes = await fetch(cfgUrl, controller ? { signal: controller.signal } : undefined);
                    if (tId) clearTimeout(tId);
                    if (cfgRes.ok) {
                        const cfgJson = await cfgRes.json();
                        if (cfgJson && cfgJson.firebase) {
                            window.firebaseConfig = { ...window.firebaseConfig, ...cfgJson.firebase };
                        }
                    }
                }
            } catch (e) {}
        }

        // Check availability of the Firebase JS library from HTML CDN imports
        if (typeof firebase === 'undefined') {
            console.warn("Multiplayer: Firebase SDK not loaded yet. Retrying in 2s...");
            setTimeout(() => this.initFirebase(), 2000);
            return;
        }

        try {
            const isEmulator = Boolean(window.USE_FIREBASE_EMULATOR || (window.firebaseConfig && window.firebaseConfig.authEmulatorHost));
            if (!firebase.apps.length) {
                if ((!window.firebaseConfig || !window.firebaseConfig.apiKey) && !isEmulator) {
                    console.info("Multiplayer: Cloud Firebase API key not set in server .env; using Server-Authoritative HTTP Arena & Local Mode.");
                    this.updateStatus('LOCAL ARENA READY', 'connected');
                    return;
                }
                const initCfg = window.firebaseConfig && window.firebaseConfig.apiKey
                    ? window.firebaseConfig
                    : { ...(window.firebaseConfig || {}), apiKey: 'emulator-demo-key', projectId: 'd-chess-93c79' };
                firebase.initializeApp(initCfg);
            }
            if (window.firebaseConfig && window.firebaseConfig.firestoreEmulatorHost) {
                this.db = firebase.firestore();
                try {
                    const [host, portStr] = String(window.firebaseConfig.firestoreEmulatorHost).split(':');
                    this.db.useEmulator(host || '127.0.0.1', parseInt(portStr || '8080', 10));
                } catch (e) {}
            } else if (!window.firebaseConfig || !window.firebaseConfig.apiKey) {
                this.updateStatus('LOCAL ARENA READY', 'connected');
                return;
            } else {
                this.db = firebase.firestore();
            }
            
            // Auto-detect long polling for WebView / restrictive proxy compatibility
            try {
                this.db.settings({
                    experimentalAutoDetectLongPolling: true,
                    merge: true
                });
                console.log("Multiplayer: Firestore configured with experimentalAutoDetectLongPolling = true");
            } catch (settingsError) {
                console.warn("Multiplayer: Firestore settings already active/locked, ignoring modification:", settingsError);
            }

            this.isConnected = true;
            this.updateStatus('FIRESTORE ACTIVE', 'connected');
            console.log("Multiplayer: Firebase app and Firestore successfully initialized.");
            
            // Sync pending room in the background once connected
            if (this.roomCode && this.myColor === 'w') {
                this.writeRoomToFirestore();
            } else if (this.roomCode && this.myColor === 'b') {
                this.listenToRoom();
            }
        } catch (e) {
            console.error("Multiplayer: Failed to boot Firebase core.", e);
            this.updateStatus('OFFLINE/DISCONNECTED', 'error');
            setTimeout(() => this.initFirebase(), 6000);
        }
    }

    updateStatus(message, styleClass) {
        if (this.onStatusChange) {
            this.onStatusChange(message, styleClass);
        }
    }

    // Generate isolated, human-readable 6-character room codes
    generateRoomCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Avoid indistinguishable characters like 1/I/O/0
        let code = '';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    _getCallerIdentityPayload() {
        const acc = (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? FtechSystem.account : null;
        const uid = (acc && acc.uid) || this.playerId;
        return {
            uid,
            playerId: (acc && acc.playerId) || this.playerId,
            username: (acc && acc.username) || 'Grandmaster',
            avatar: (acc && acc.avatar) || 'king_gold',
            level: (acc && acc.level) || 1,
            rp: (acc && acc.rp) || 0,
            isGuest: acc ? Boolean(acc.isGuest) : true
        };
    }

    // Host room action
    createRoom() {
        this.roomCode = this.generateRoomCode();
        this.myColor = 'w';
        this.isMultiplayerActive = true;
        this.processedEventCount = 0;
        this.processedEventIds = new Set();
        this._httpJoinedNotified = false;
        this._httpMoveCount = 0;

        console.log(`Multiplayer: Structuring room [${this.roomCode}] as White.`);

        // Always register room with Server-Authoritative HTTP endpoint as well
        const identity = this._getCallerIdentityPayload();
        if (typeof fetch === 'function') {
            fetch('/api/match/create-room', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer emulator:${identity.uid}:anonymous`
                },
                body: JSON.stringify({
                    uid: identity.uid,
                    roomCode: this.roomCode,
                    hostProfile: {
                        uid: identity.uid,
                        name: identity.username,
                        username: identity.username,
                        avatar: identity.avatar,
                        rank: identity.rp,
                        level: identity.level
                    },
                    mode: (typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode === 'ranked') ? 'ranked' : 'casual',
                    boardViewMode: window.currentBoardViewMode || 'default3d'
                })
            }).then(() => {
                if (!this.db) {
                    this.isConnected = true;
                    this.listenToRoomHttp();
                }
            }).catch(() => {});
        }
        
        if (this.isConnected && this.db) {
            this.writeRoomToFirestore();
        } else {
            this.isConnected = true;
            this.listenToRoomHttp();
        }

        return this.roomCode;
    }

    writeRoomToFirestore() {
        if (!this.db || !this.roomCode) return;
        
        try {
            const hostInfo = (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? {
                uid: FtechSystem.account.uid || this.playerId,
                name: FtechSystem.account.username || 'Host',
                avatar: FtechSystem.account.avatar || '1',
                rank: FtechSystem.account.rp || 0
            } : {
                uid: this.playerId,
                name: 'Host',
                avatar: '1',
                rank: 0
            };

            const initialDoc = {
                creatorId: this.playerId,
                joinedPlayerId: null,
                players: {
                    white: hostInfo,
                    black: null
                },
                events: [],
                gameState: 'waiting',
                timers: {
                    whiteTime: 600,
                    blackTime: 600,
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                },
                lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
            };

            this.db.collection('rooms').doc(this.roomCode).set(initialDoc)
                .then(() => {
                    console.log(`Multiplayer: Room ${this.roomCode} created/synced in Firestore.`);
                    this.listenToRoom();
                })
                .catch(err => {
                    console.error("Multiplayer: Room set failure", err);
                    this.listenToRoomHttp();
                });
        } catch (e) {
            console.error("Multiplayer: Exception writing room to Firestore:", e);
            this.listenToRoomHttp();
        }
    }

    // Guest room action
    joinRoom(code) {
        const cleanCode = (code || '').trim().toUpperCase();
        if (cleanCode.length !== 6) {
            if (typeof showToast === 'function') showToast("INVALID ROOM CODE.");
            return false;
        }

        console.log(`Multiplayer: Querying lobby code [${cleanCode}] as Black.`);

        // If Cloud Firestore is not active, use Server-Authoritative HTTP Room Join
        if (!this.db) {
            const identity = this._getCallerIdentityPayload();
            this.roomCode = cleanCode;
            this.myColor = 'b';
            this.isMultiplayerActive = true;
            this.processedEventCount = 0;
            this.processedEventIds = new Set();
            this._httpJoinedNotified = true;
            this._httpMoveCount = 0;

            fetch('/api/match/join-room', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer emulator:${identity.uid}:anonymous`
                },
                body: JSON.stringify({
                    uid: identity.uid,
                    roomCode: cleanCode,
                    guestProfile: {
                        uid: identity.uid,
                        name: identity.username,
                        username: identity.username,
                        avatar: identity.avatar,
                        rank: identity.rp,
                        level: identity.level
                    }
                })
            }).then(async (res) => {
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.room) {
                    if (typeof showToast === 'function') showToast(data.error || "ROOM CODE NOT FOUND.");
                    if (typeof returnToLobby === 'function') returnToLobby();
                    return;
                }
                this.isConnected = true;
                const hostProf = (data.room.players && data.room.players.w) || data.room.hostProfile || {
                    uid: data.room.hostId,
                    name: data.room.hostName || 'Host',
                    username: data.room.hostName || 'Host',
                    avatar: 'king_gold'
                };
                if (this.onMessage) {
                    this.onMessage('player_joined', { joinedPlayerId: identity.uid, profile: hostProf }, data.room.hostId || 'host');
                }
                this.listenToRoomHttp();
            }).catch((err) => {
                if (typeof showToast === 'function') showToast("JOIN FAILED: " + (err.message || 'Network Error'));
                if (typeof returnToLobby === 'function') returnToLobby();
            });
            return true;
        }
        
        this.db.collection('rooms').doc(cleanCode).get().then(doc => {
            if (!doc.exists) {
                showToast("ROOM CODE NOT FOUND IN FIRESTORE.");
                if (typeof returnToLobby === 'function') returnToLobby();
                return;
            }

            const data = doc.data();
            if (data.joinedPlayerId && data.joinedPlayerId !== this.playerId) {
                showToast("ROOM ALREADY PACKED.");
                if (typeof returnToLobby === 'function') returnToLobby();
                return;
            }

            this.roomCode = cleanCode;
            this.myColor = 'b';
            this.isMultiplayerActive = true;
            this.processedEventCount = 0;
            this.processedEventIds = new Set();

            const guestInfo = (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? {
                uid: FtechSystem.account.uid || this.playerId,
                name: FtechSystem.account.username || 'Guest',
                avatar: FtechSystem.account.avatar || '1',
                rank: FtechSystem.account.rp || 0
            } : {
                uid: this.playerId,
                name: 'Guest',
                avatar: '1',
                rank: 0
            };

            const joinEvent = {
                id: this.playerId + '_' + Date.now() + '_join',
                action: 'player_joined',
                payload: { joinedPlayerId: this.playerId, profile: guestInfo },
                sender: this.playerId,
                timestamp: Date.now()
            };

            return this.db.collection('rooms').doc(this.roomCode).update({
                joinedPlayerId: this.playerId,
                'players.black': guestInfo,
                events: firebase.firestore.FieldValue.arrayUnion(joinEvent),
                lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
            });
        }).then(() => {
            console.log(`Multiplayer: Join acknowledged in ${this.roomCode}`);
            this.listenToRoom();
        }).catch(err => {
            console.error("Multiplayer: Room link error", err);
            showToast("JOIN FAILED: " + err.message);
            if (typeof returnToLobby === 'function') returnToLobby();
        });

        return true;
    }

    listenToRoomHttp() {
        if (this._httpPollTimer) {
            clearInterval(this._httpPollTimer);
            this._httpPollTimer = null;
        }
        if (!this.roomCode) return;
        const identity = this._getCallerIdentityPayload();

        this._httpPollTimer = setInterval(async () => {
            if (!this.isMultiplayerActive || !this.roomCode) {
                clearInterval(this._httpPollTimer);
                this._httpPollTimer = null;
                return;
            }
            try {
                const res = await fetch(`/api/match/room-state?roomCode=${encodeURIComponent(this.roomCode)}&uid=${encodeURIComponent(identity.uid)}`, {
                    headers: { 'Authorization': `Bearer emulator:${identity.uid}:anonymous` }
                });
                if (!res.ok) return;
                const data = await res.json();
                const room = data && data.room;
                if (!room) return;

                // Notify host when challenger joins
                if (this.myColor === 'w' && room.guestId && !this._httpJoinedNotified) {
                    this._httpJoinedNotified = true;
                    const guestProf = (room.players && room.players.b) || room.guestProfile || {
                        uid: room.guestId,
                        name: room.guestName || 'Challenger',
                        username: room.guestName || 'Challenger',
                        avatar: 'queen_gold'
                    };
                    if (this.onMessage) {
                        this.onMessage('player_joined', { joinedPlayerId: room.guestId, profile: guestProf }, room.guestId);
                    }
                }

                // Sync moves
                const history = Array.isArray(room.moveHistory) ? room.moveHistory : [];
                if (history.length > (this._httpMoveCount || 0)) {
                    const latestMove = history[history.length - 1];
                    this._httpMoveCount = history.length;
                    if (latestMove && latestMove.by && latestMove.by !== this.myColor) {
                        if (typeof window.executeOpponentMove === 'function' && latestMove.from && latestMove.to) {
                            window.executeOpponentMove(latestMove, history.length);
                        } else if (this.onMessage && latestMove.from && latestMove.to) {
                            this.onMessage('move', latestMove, 'opponent');
                        }
                    } else {
                        window.localBoardVersion = history.length;
                        window.isWaitingForNetworkAck = false;
                    }
                }

                // Sync real-time match chat messages from opponent
                if (Array.isArray(room.chatMessages) && room.chatMessages.length > 0) {
                    if (!this._processedHttpChatIds) this._processedHttpChatIds = new Set();
                    for (const msg of room.chatMessages) {
                        if (!msg || !msg.id) continue;
                        if (this._processedHttpChatIds.has(msg.id)) continue;
                        this._processedHttpChatIds.add(msg.id);
                        if (msg.senderUid !== identity.uid && msg.senderUid !== this.playerId) {
                            if (this.onMessage) {
                                this.onMessage('chat', msg, msg.senderUid);
                            }
                        }
                    }
                }

                // Sync terminal game state (resign / game_over)
                if (room.gameState === 'resign' && room.winner && !this._httpTerminalNotified) {
                    this._httpTerminalNotified = true;
                    const resignedColor = room.winner === 'w' ? 'b' : 'w';
                    if (resignedColor !== this.myColor && this.onMessage) {
                        this.onMessage('resign', { resignedColor }, 'opponent');
                    }
                }
            } catch (e) {}
        }, 600);
    }

    // Real-time server-push listener
    listenToRoom() {
        if (!this.db) {
            this.listenToRoomHttp();
            return;
        }
        if (this.unsubscribe) {
            console.log(`[FIRESTORE_LISTENER_CLOSED] Room listener explicitly cleaned up for ${this.roomCode}`);
            this.unsubscribe();
            this.unsubscribe = null;
        }

        if (!this.processedEventIds) {
            this.processedEventIds = new Set();
        }

        console.log(`[FIRESTORE_LISTENER_START] Room listener initialized for ${this.roomCode}`);
        let lastFromCache = false;
        let isFirstFetch = true;

        this.unsubscribe = this.db.collection('rooms').doc(this.roomCode).onSnapshot({ includeMetadataChanges: true }, doc => {
            const currentFromCache = doc.metadata.fromCache;
            if (isFirstFetch) {
                isFirstFetch = false;
            } else if (lastFromCache && !currentFromCache) {
                console.log(`[FIRESTORE_LISTENER_RECONNECTED] Firestore connection re-established for room ${this.roomCode}`);
            }
            lastFromCache = currentFromCache;

            if (!doc.exists) {
                console.warn(`Multiplayer: Room ${this.roomCode} got deleted on host side.`);
                return;
            }

            const data = doc.data();
            this.creatorId = data.creatorId;
            this.joinedPlayerId = data.joinedPlayerId;
            const events = data.events || [];

            // Process isolated timers for non-host
            if (this.myColor === 'b' && data.timers) {
                this.onMessage('timer_sync', {
                    whiteTime: data.timers.whiteTime,
                    blackTime: data.timers.blackTime
                }, 'host');
            }

            // Detect offline mode in Firestore
            if (typeof window.updateNetworkWarningUI === 'function') {
                window.updateNetworkWarningUI(!navigator.onLine);
            }

            // Extract and sort server-validated Moves to handle version checks
            const serverMoves = events
                .filter(e => e.action === 'move')
                .sort((a, b) => (a.payload.boardVersion || 0) - (b.payload.boardVersion || 0));
            const expectedServerVersion = serverMoves.length; // Each move increments version by exactly 1
            const currentLocalVersion = window.localBoardVersion || 0;

            if (expectedServerVersion > currentLocalVersion) {
                // There are new move(s) on the server!
                const diff = expectedServerVersion - currentLocalVersion;
                if (diff === 1) {
                    const lastMoveEvent = serverMoves[serverMoves.length - 1];
                    if (lastMoveEvent.sender !== this.playerId) {
                        console.log(`[MOVE RECEIVED] Opponent move received: Version ${expectedServerVersion}`);
                        if (typeof window.executeOpponentMove === 'function') {
                            window.executeOpponentMove(lastMoveEvent.payload, expectedServerVersion);
                        } else {
                            if (typeof window.resynchronizeWithServer === 'function') {
                                window.resynchronizeWithServer(events, expectedServerVersion);
                            }
                        }
                    } else {
                        console.log(`[MULTIPLAYER] Confirming our own move: Version ${expectedServerVersion}`);
                        window.localBoardVersion = expectedServerVersion;
                        window.isWaitingForNetworkAck = false;
                    }
                } else {
                    console.log(`[MULTIPLAYER RECOVER] State discrepancy! Server moves: ${expectedServerVersion}, Local moves: ${currentLocalVersion}. Invoking hard resync...`);
                    if (typeof window.resynchronizeWithServer === 'function') {
                        window.resynchronizeWithServer(events, expectedServerVersion);
                    }
                }
            } else if (expectedServerVersion < currentLocalVersion) {
                console.log(`[MULTIPLAYER RECOVER] Local version is ahead! Server: ${expectedServerVersion}, Local: ${currentLocalVersion}. Invoking hard resync...`);
                if (typeof window.resynchronizeWithServer === 'function') {
                    window.resynchronizeWithServer(events, expectedServerVersion);
                }
            } else {
                // Perfectly synced
                window.isWaitingForNetworkAck = false;
            }

            // Parse non-move sync packets (like game_over, resign, user disconnects) sequentially
            for (const ev of events) {
                if (ev.action !== 'move') {
                    const evId = ev.id || (ev.sender + '_' + ev.timestamp + '_' + ev.action);
                    if (!this.processedEventIds.has(evId)) {
                        this.processedEventIds.add(evId);
                        if (ev.sender !== this.playerId) {
                            console.log(`Multiplayer Recv non-move event: [${ev.action}]`, ev.payload);
                            this.onMessage(ev.action, ev.payload, ev.sender);
                        }
                    }
                }
            }

            this.processedEventCount = events.length;
        }, err => {
            console.error("Multiplayer: Snapshot update listener intercepted error", err);
            if (typeof window.updateNetworkWarningUI === 'function') {
                window.updateNetworkWarningUI(true);
            }
        });
    }

    forceListenerReconnect() {
        console.log("Multiplayer Watchdog: Reviving Firestore room listeners...");
        this.listenToRoom();
    }

    // Direct Firestore action queue dispatcher
    broadcast(action, payload) {
        if (!this.roomCode) return;

        if (!this.db) {
            const identity = this._getCallerIdentityPayload();
            if (action === 'resign') {
                fetch('/api/match/submit-move', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer emulator:${identity.uid}:anonymous`
                    },
                    body: JSON.stringify({
                        uid: identity.uid,
                        roomCode: this.roomCode,
                        action: 'resign'
                    })
                }).catch(() => {});
            } else if (action === 'move' && payload) {
                fetch('/api/match/broadcast', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer emulator:${identity.uid}:anonymous`
                    },
                    body: JSON.stringify({
                        uid: identity.uid,
                        roomCode: this.roomCode,
                        lastMove: { ...payload, by: this.myColor, timestamp: Date.now() }
                    })
                }).catch(() => {});
            }
            return;
        }

        if (!this.isConnected) {
            console.warn("Multiplayer: Client not ready. Broadcast skipped:", action);
            return;
        }

        const packet = {
            id: this.playerId + '_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7) + '_' + action,
            action: action,
            payload: payload,
            sender: this.playerId,
            timestamp: Date.now()
        };

        this.db.collection('rooms').doc(this.roomCode).update({
            events: firebase.firestore.FieldValue.arrayUnion(packet),
            lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(err => {
            console.error("Multiplayer: Update push failed", err);
        });
    }

    async sendMoveAuthoritative(fromRow, fromCol, toRow, toCol, promotionPiece = 'Q', expectedVersion, checksum) {
        if (!this.isMultiplayerActive) return;

        console.log(`[MOVE SENT] Sending authoritative move to server. expectedVersion: ${expectedVersion}`);

        // 1. Validate move via server-authoritative endpoint (/api/match/submit-move)
        try {
            const uid = (typeof FtechSystem !== 'undefined' && FtechSystem.account && FtechSystem.account.uid) || this.playerId;
            const authUser = (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) || null;
            const token = authUser ? await authUser.getIdToken() : `emulator:${uid}:anonymous`;
            const moveUrl = typeof window.resolveMeerashApiUrl === 'function'
                ? window.resolveMeerashApiUrl('/api/match/submit-move')
                : '/api/match/submit-move';
            const res = await fetch(moveUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    uid,
                    roomCode: this.roomCode,
                    move: {
                        from: { row: fromRow, col: fromCol },
                        to: { row: toRow, col: toCol },
                        promotion: promotionPiece
                    },
                    expectedVersion,
                    checksum
                })
            });
            if (res.status === 400 || res.status === 403) {
                const errData = await res.json().catch(() => ({}));
                console.warn('[MOVE REJECTED BY SERVER]', errData);
                window.isWaitingForNetworkAck = false;
                if (typeof showToast === 'function') {
                    showToast(errData.error || 'Illegal move rejected by server');
                }
                return;
            }
            if (res.ok) {
                window.localBoardVersion = expectedVersion;
                window.isWaitingForNetworkAck = false;
            }
        } catch (e) {
            // Network/local mode fallback continues to Firestore room sync if connected
        }

        if (!this.db || !this.roomCode) {
            const identity = this._getCallerIdentityPayload();
            fetch('/api/match/broadcast', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer emulator:${identity.uid}:anonymous`
                },
                body: JSON.stringify({
                    uid: identity.uid,
                    roomCode: this.roomCode,
                    lastMove: {
                        from: { row: fromRow, col: fromCol },
                        to: { row: toRow, col: toCol },
                        promotion: promotionPiece,
                        boardVersion: expectedVersion,
                        by: this.myColor,
                        timestamp: Date.now()
                    }
                })
            }).catch(() => {});
            window.localBoardVersion = expectedVersion;
            window.isWaitingForNetworkAck = false;
            return;
        }

        const packet = {
            id: this.playerId + '_' + Date.now() + '_move_' + expectedVersion,
            action: 'move',
            payload: {
                from: { row: fromRow, col: fromCol },
                to: { row: toRow, col: toCol },
                promotion: promotionPiece,
                boardVersion: expectedVersion,
                checksum: checksum,
                matchId: this.roomCode
            },
            sender: this.playerId,
            timestamp: Date.now()
        };

        this.db.collection('rooms').doc(this.roomCode).update({
            boardVersion: expectedVersion,
            turn: this.myColor === 'w' ? 'b' : 'w',
            events: firebase.firestore.FieldValue.arrayUnion(packet),
            lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
        }).then(() => {
            console.log(`[MOVE WRITTEN] Move successfully written to Firestore. expectedVersion: ${expectedVersion}`);
        }).catch(err => {
            console.warn("Multiplayer: Direct Firestore move update restricted (handled by server):", err.message);
            window.isWaitingForNetworkAck = false;
        });
    }

    sendMove(fromRow, fromCol, toRow, toCol, promotionPiece = 'Q') {
        // Fallback for standard moves; normally sendMoveAuthoritative is utilized
        if (!this.isMultiplayerActive) return;
        
        this.broadcast('move', {
            from: { row: fromRow, col: fromCol },
            to: { row: toRow, col: toCol },
            promotion: promotionPiece
        });
    }

    syncTimers(whiteTimeRemaining, blackTimeRemaining) {
        if (!this.isMultiplayerActive || this.myColor !== 'w' || !this.db) return; // White acts as authoritative host time provider
        
        // Push simple broadcast event via timers object rather than polluting events array
        this.db.collection('rooms').doc(this.roomCode).update({
            timers: {
                whiteTime: whiteTimeRemaining,
                blackTime: blackTimeRemaining,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }
        }).catch(err => {
            console.warn("Multiplayer: Timer sync update dropped", err);
        });
    }

    claimVictory(reason) {
        if (!this.isMultiplayerActive) return;
        
        this.broadcast('game_over', {
            winnerColor: this.myColor,
            reason: reason
        });
        this.purgeMatchChat();
    }

    broadcastResignation() {
        if (!this.isMultiplayerActive) return;
        
        this.broadcast('resign', {
            resignedColor: this.myColor
        });
        this.purgeMatchChat();
    }

    disconnectRoom() {
        if (this._httpPollTimer) {
            clearInterval(this._httpPollTimer);
            this._httpPollTimer = null;
        }
        const closingRoomCode = this.roomCode;
        if (closingRoomCode) {
            this.broadcast('player_left', {
                color: this.myColor
            });
            this.purgeMatchChat(closingRoomCode);
            if (this.unsubscribe) {
                console.log(`[FIRESTORE_LISTENER_CLOSED] Room listener explicitly closed for ${closingRoomCode}`);
                this.unsubscribe();
                this.unsubscribe = null;
            }
        }
        this._processedHttpChatIds = new Set();
        this.roomCode = null;
        this.isMultiplayerActive = false;
        this.myColor = 'w';
    }

    sendChatMessage(content, type = 'text', meta = {}) {
        if (!content) return null;
        const cleanContent = String(content).replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 200);
        if (!cleanContent) return null;
        const cleanType = String(type || 'text').slice(0, 32);
        const identity = this._getCallerIdentityPayload();
        const senderName = (meta && meta.senderName)
            || (typeof FtechSystem !== 'undefined' && FtechSystem.account && FtechSystem.account.username)
            || identity.username
            || 'Player';
        const msgId = (meta && meta.id) || `${identity.uid}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const timestamp = Date.now();

        if (!this._processedHttpChatIds) this._processedHttpChatIds = new Set();
        this._processedHttpChatIds.add(msgId);

        const payload = {
            id: msgId,
            senderUid: identity.uid,
            senderName,
            senderColor: this.myColor || 'w',
            content: cleanContent,
            type: cleanType,
            timestamp
        };

        // 1. Always push to server HTTP match chat endpoint when in a room
        if (this.roomCode) {
            const chatUrl = typeof window.resolveMeerashApiUrl === 'function'
                ? window.resolveMeerashApiUrl('/api/match/chat')
                : '/api/match/chat';
            fetch(chatUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer emulator:${identity.uid}:anonymous`
                },
                body: JSON.stringify({
                    uid: identity.uid,
                    roomCode: this.roomCode,
                    id: msgId,
                    senderName,
                    content: cleanContent,
                    type: cleanType
                })
            }).catch(() => {});
        }

        // 2. Also broadcast via Firestore room events when Firestore is connected
        if (this.db && this.roomCode) {
            this.broadcast('chat', payload);
        }

        return payload;
    }

    async purgeMatchChat(roomCodeOverride = null) {
        const targetCode = roomCodeOverride || this.roomCode;
        this._processedHttpChatIds = new Set();
        if (!targetCode) return;

        const identity = this._getCallerIdentityPayload();

        // 1. Purge match chat from server database
        try {
            const cleanupUrl = typeof window.resolveMeerashApiUrl === 'function'
                ? window.resolveMeerashApiUrl('/api/match/cleanup-chat')
                : '/api/match/cleanup-chat';
            fetch(cleanupUrl, {
                method: 'POST',
                keepalive: true,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer emulator:${identity.uid}:anonymous`
                },
                body: JSON.stringify({
                    uid: identity.uid,
                    roomCode: targetCode
                })
            }).catch(() => {});
        } catch (e) {}

        // 2. Purge match chat events & fields from Firestore database
        if (this.db) {
            try {
                const roomRef = this.db.collection('rooms').doc(targetCode);
                const snap = await roomRef.get();
                if (snap && snap.exists) {
                    const data = snap.data() || {};
                    const filteredEvents = Array.isArray(data.events)
                        ? data.events.filter((ev) => !ev || ev.action !== 'chat')
                        : [];
                    const updatePayload = {
                        events: filteredEvents,
                        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
                    };
                    if (data.chatMessages !== undefined) {
                        updatePayload.chatMessages = firebase.firestore.FieldValue.delete();
                    }
                    await roomRef.update(updatePayload);
                }
            } catch (e) {
                console.warn('Multiplayer: Match chat Firestore cleanup skipped:', e && e.message ? e.message : e);
            }
        }
    }

    syncCapturedPieces(capturedByWhite, capturedByBlack) {
        if (!this.isMultiplayerActive || !this.isConnected || !this.db || !this.roomCode) return;
        try {
            const cleanWhite = Array.isArray(capturedByWhite) ? JSON.parse(JSON.stringify(capturedByWhite)) : [];
            const cleanBlack = Array.isArray(capturedByBlack) ? JSON.parse(JSON.stringify(capturedByBlack)) : [];
            this.db.collection('rooms').doc(this.roomCode).update({
                capturedByWhite: cleanWhite,
                capturedByBlack: cleanBlack,
                lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
            }).catch(() => {});
        } catch (e) {
            console.warn("Multiplayer: Failed to sync captured pieces", e);
        }
    }
}

// ─── Global scope binding ────────────────────────────────────────────────────
// Expose ChessMultiplayer on window so chess_3d.js and ftech_v3_ui.js can
// safely reference it regardless of script module isolation.
window.ChessMultiplayer = ChessMultiplayer;

/**
 * Singleton factory — returns the shared instance, creating it once.
 * chess_3d.js always calls this first; the class constructor is a fallback.
 */
function getChessMultiplayer(onMessage, onStatus) {
    if (!window._chessMultiplayerInstance) {
        window._chessMultiplayerInstance = new window.ChessMultiplayer(onMessage, onStatus);
    }
    return window._chessMultiplayerInstance;
}

window.getChessMultiplayer = getChessMultiplayer;

