/**
 * Futecx Chess V2 - Complete Production Upgrade
 * System controller for Authentication, Progress (XP/Levels/Ranks), Coins Store,
 * Daily Rewards, Friend & Invites, Achievements list, Match History logs,
 * and a modular Alpha-Beta MiniMax Search Chess AI.
 */

// Global state controller
var FtechSystem = window.FtechSystem = {
    // Current Active Mode and parameters
    currentGameMode: 'practice', // 'practice', 'computer', 'classic', 'ranked', 'play_online', 'friend'
    computerDifficulty: 'easy',  // 'easy', 'medium', 'hard', 'master', 'grandmaster'
    myPlayerColor: 'w',           // 'w' or 'b'
    isProcessingAIMove: false,
   
    // Auth and sync state
    sessionActive: false,
    authSkipped: false,
    currentUser: null,           // holds Firebase auth payload
    authInitialized: false,      // tracking state for initial boot
   
    // Account stats model (mirrors users/{uid} Firestore schema)
    account: {
        uid: 'guest_' + Math.random().toString(36).substring(2, 8),
        playerId: 'FUTX' + Math.floor(100000 + Math.random() * 900000),
        username: 'Grandmaster Guest',
        username_lowercase: '',
        avatar: 'avatar_pawn',
        frame: 'frame_none',
        title: 'Novice Duelist',
        level: 1,
        xp: 0,
        rp: 0,
        coins: 100,
        gems: 0,
        matches: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        isCurrentlyPlaying: false,
        sessionToken: '',
        streakCount: 0,
        lastClaimDate: '',
        claimedRankRewards: [],
        inventory: ['avatar_pawn', 'frame_none', 'title_novice', 'board_default'],
        history: [],
        friendRequests: [],
        achievements: [],
        email: '',
        country: '',
        hasCompletedSetup: false,
        seasonStartDate: '',
        currentSeason: 1,
        seasonPeakRp: 0,
        seasonMatches: 0,
        seasonWins: 0,
        seasonHistory: [],
        equippedBoard: 'board_default',
        equippedSkin: 'skin_default',
        skin: 'skin_default',
        board: 'board_default',
        theme: 'theme_default',
        sound: 'sound_default',
        equippedEmotes: ['emote_gg'],
        equippedMoveFlash: 'flash_default',
        quitCount: 0,
        banStatus: '',
        banUntil: 0,
        streakShields: 1,
        claimedDailyDays: [],
        lastDailyClaimTimestamp: 0,
        equippedPawnModel: 'pawn_model_default',
        unlockedPawnModels: ['pawn_model_default'],
        equippedPieceModels: {
            pawn: 'pawn_model_default',
            knight: 'knight_model_default',
            bishop: 'bishop_model_default',
            rook: 'rook_model_default',
            queen: 'queen_model_default',
            king: 'king_model_default'
        },
        unlockedPieceModels: [
            'pawn_model_default',
            'knight_model_default',
            'bishop_model_default',
            'rook_model_default',
            'queen_model_default',
            'king_model_default'
        ],
        unlockedPieceSetTiers: ['default']
    },

    sessionToken: null,
    _sessionUnsub: null,
    _matchmakingTimer: null,
    _friendRosterTimer: null,
    inviteCooldowns: {},
    matchOpponentInfo: null,

    // Entry fee payout matrices for private/ranked lobbies
    ENTRY_FEE_TIERS: {
        none: { fee: 0, payout: 0 },
        standard: { fee: 50, payout: 80 },
        premium: { fee: 200, payout: 350 },
        tournament: { fee: 500, payout: 900 }
    },
    currentEntryFeeTier: 'none',

    // Lists & Standings (hydrated from Firestore friends[])
    friends: [],
    recentPlayers: [
        { name: 'ChessMaster99', date: 'Yesterday' },
        { name: 'StrategicSavant', date: '2 days ago' }
    ],
    friendRequests: [],
   
    // Store customization catalogue
    catalog: {
        pawnModels: [
            {
                id: 'pawn_model_default',
                pieceType: 'pawn',
                tier: 0,
                name: 'Default Pawn',
                subtitle: 'Original Board Pawn (Standard Design)',
                polyBadge: 'DEFAULT • STANDARD',
                polyLabel: 'DEFAULT • STANDARD',
                rarity: 'Common',
                cost: 0,
                accent: '#94A3B8',
                desc: 'Original classic chess board pawn coin with clean silhouette.'
            },
            {
                id: 'pawn_model_1',
                pieceType: 'pawn',
                tier: 1,
                name: 'Vanguard Sentinel',
                subtitle: '16-Flute Armored Column & Sentinel Crest',
                polyBadge: 'TIER I • 6,400 POLYS',
                polyLabel: 'TIER I • 6,400 POLYS',
                rarity: 'Rare',
                cost: 1000,
                accent: '#38BDF8',
                desc: '16-fluted architectural column, 4 cardinal shield bosses & faceted crystal finial.'
            },
            {
                id: 'pawn_model_2',
                pieceType: 'pawn',
                tier: 2,
                name: 'Astral Paladin',
                subtitle: '24-Flute Spire, 4 Paladin Wing Shields & Dual Halos',
                polyBadge: 'TIER II • 12,800 POLYS',
                polyLabel: 'TIER II • 12,800 POLYS',
                rarity: 'Epic',
                cost: 2500,
                accent: '#10B981',
                desc: '24-fluted chalice torso, 4 swept paladin shield fins & dual floating orbital halos.'
            },
            {
                id: 'pawn_model_3',
                pieceType: 'pawn',
                tier: 3,
                name: 'Chrono Valkyrie',
                subtitle: '6-Pillar Sanctum Core, 6 Valkyrie Wings & Gyro Rings',
                polyBadge: 'TIER III • 21,500 POLYS',
                polyLabel: 'TIER III • 21,500 POLYS',
                rarity: 'Legendary',
                cost: 5000,
                accent: '#A855F7',
                desc: 'Open 6-column cage architecture housing a suspended glowing icosahedron energy core.'
            },
            {
                id: 'pawn_model_4',
                pieceType: 'pawn',
                tier: 4,
                name: 'Seraphim Archon',
                subtitle: '18-Blade Six-Winged Reliquary & Torus-Knot Core',
                polyBadge: 'TIER IV • 34,000 POLYS',
                polyLabel: 'TIER IV • 34,000 POLYS',
                rarity: 'Legendary',
                cost: 10000,
                accent: '#F59E0B',
                desc: 'Spiral braided torus base, 18 layered seraphim wing pinions & 12-ray sunburst crown.'
            },
            {
                id: 'pawn_model_5',
                pieceType: 'pawn',
                tier: 5,
                name: 'Celestial Titan',
                subtitle: 'Apex 36-Flute Citadel, Double Helix & 16-Ray Crown',
                polyBadge: 'TIER V • 54,000+ POLYS',
                polyLabel: 'TIER V • 54,000+ POLYS',
                rarity: 'Mythic',
                cost: 25000,
                accent: '#FFD54F',
                desc: 'Ultra high-polygon 36-flute cathedral base, double-helix core, 8 floating shards & astrolabe.'
            }
        ],
        pieceModels: {
            pawn: [
                { id: 'pawn_model_default', pieceType: 'pawn', tier: 0, name: 'Default Pawn', subtitle: 'Original Board Pawn (Standard Design)', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', rarity: 'Common', cost: 0, accent: '#94A3B8', desc: 'Original classic chess board pawn coin with clean silhouette.' },
                { id: 'pawn_model_1', pieceType: 'pawn', tier: 1, name: 'Vanguard Sentinel', subtitle: '16-Flute Armored Column & Sentinel Crest', polyBadge: 'TIER I • 6,400 POLYS', polyLabel: 'TIER I • 6,400 POLYS', rarity: 'Rare', cost: 1000, accent: '#38BDF8', desc: '16-fluted architectural column, 4 cardinal shield bosses & faceted crystal finial.' },
                { id: 'pawn_model_2', pieceType: 'pawn', tier: 2, name: 'Astral Paladin', subtitle: '24-Flute Spire, 4 Paladin Wing Shields & Dual Halos', polyBadge: 'TIER II • 12,800 POLYS', polyLabel: 'TIER II • 12,800 POLYS', rarity: 'Epic', cost: 2500, accent: '#10B981', desc: '24-fluted chalice torso, 4 swept paladin shield fins & dual floating orbital halos.' },
                { id: 'pawn_model_3', pieceType: 'pawn', tier: 3, name: 'Chrono Valkyrie', subtitle: '6-Pillar Sanctum Core, 6 Valkyrie Wings & Gyro Rings', polyBadge: 'TIER III • 21,500 POLYS', polyLabel: 'TIER III • 21,500 POLYS', rarity: 'Legendary', cost: 5000, accent: '#A855F7', desc: 'Open 6-column cage architecture housing a suspended glowing icosahedron energy core.' },
                { id: 'pawn_model_4', pieceType: 'pawn', tier: 4, name: 'Seraphim Archon', subtitle: '18-Blade Six-Winged Reliquary & Torus-Knot Core', polyBadge: 'TIER IV • 34,000 POLYS', polyLabel: 'TIER IV • 34,000 POLYS', rarity: 'Legendary', cost: 10000, accent: '#F59E0B', desc: 'Spiral braided torus base, 18 layered seraphim wing pinions & 12-ray sunburst crown.' },
                { id: 'pawn_model_5', pieceType: 'pawn', tier: 5, name: 'Celestial Titan', subtitle: 'Apex 36-Flute Citadel, Double Helix & 16-Ray Crown', polyBadge: 'TIER V • 54,000+ POLYS', polyLabel: 'TIER V • 54,000+ POLYS', rarity: 'Mythic', cost: 25000, accent: '#FFD54F', desc: 'Ultra high-polygon 36-flute cathedral base, double-helix core, 8 floating shards & astrolabe.' }
            ],
            knight: [
                { id: 'knight_model_default', pieceType: 'knight', tier: 0, name: 'Default Knight', subtitle: 'Original Royal Warhorse Stallion', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', rarity: 'Common', cost: 0, accent: '#94A3B8', desc: 'Classic sculpted warhorse stallion bust with arched neck and bridle.' },
                { id: 'knight_model_1', pieceType: 'knight', tier: 1, name: 'Obsidian Cavalier', subtitle: 'Barded Warhorse Bust, Fluted Mane & Steel Chamfron', polyBadge: 'TIER I • 8,200 POLYS', polyLabel: 'TIER I • 8,200 POLYS', rarity: 'Rare', cost: 1000, accent: '#38BDF8', desc: 'Armored warhorse with gilded chamfron noseplate, brow jewel & rearing hooves.' },
                { id: 'knight_model_2', pieceType: 'knight', tier: 2, name: 'Stormwing Pegasus', subtitle: 'Rearing Destrier, 4 Swept Shoulder Wings & Halos', polyBadge: 'TIER II • 16,400 POLYS', polyLabel: 'TIER II • 16,400 POLYS', rarity: 'Epic', cost: 2500, accent: '#10B981', desc: 'Winged Pegasus warhorse with torus-knot barding & dual orbital neck halos.' },
                { id: 'knight_model_3', pieceType: 'knight', tier: 3, name: 'Valkyrie Destrier', subtitle: '6-Pinion Pegasus Stallion, Sanctum Pillars & Gyro', polyBadge: 'TIER III • 26,800 POLYS', polyLabel: 'TIER III • 26,800 POLYS', rarity: 'Legendary', cost: 5000, accent: '#A855F7', desc: '6-pillar sanctum base, 6 valkyrie feather-blades & spinning chrono halo.' },
                { id: 'knight_model_4', pieceType: 'knight', tier: 4, name: 'Seraphim Pegasus', subtitle: '12-Blade Celestial Winged Steed & Sunburst Crest', polyBadge: 'TIER IV • 42,000 POLYS', polyLabel: 'TIER IV • 42,000 POLYS', rarity: 'Legendary', cost: 10000, accent: '#F59E0B', desc: '12-pinion multi-layered seraphim wings, braided torus base & 12-ray sunburst aura.' },
                { id: 'knight_model_5', pieceType: 'knight', tier: 5, name: 'Astral Sovereign Steed', subtitle: 'Apex 16-Winged Mythic Pegasus, Helix & 8 Lances', polyBadge: 'TIER V • 64,000+ POLYS', polyLabel: 'TIER V • 64,000+ POLYS', rarity: 'Mythic', cost: 25000, accent: '#FFD54F', desc: '16-petal lotus citadel, double-helix crystals, 16 sovereign wings & 8 floating lances.' }
            ],
            bishop: [
                { id: 'bishop_model_default', pieceType: 'bishop', tier: 0, name: 'Default Bishop', subtitle: 'Original Prelate Mitre Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', rarity: 'Common', cost: 0, accent: '#94A3B8', desc: 'Classic cleft mitre bishop with diagonal golden sash and orb finial.' },
                { id: 'bishop_model_1', pieceType: 'bishop', tier: 1, name: 'Sanctum Prelate', subtitle: '16-Flute Cassock, Golden Stole & Jeweled Mitre', polyBadge: 'TIER I • 7,600 POLYS', polyLabel: 'TIER I • 7,600 POLYS', rarity: 'Rare', cost: 1000, accent: '#38BDF8', desc: '16-fluted ecclesiastical column, embroidered twin stoles & faceted mitre jewel.' },
                { id: 'bishop_model_2', pieceType: 'bishop', tier: 2, name: 'Luminous Hierophant', subtitle: '24-Flute Vestment, Twin Croziers & 8-Ray Halo', polyBadge: 'TIER II • 15,200 POLYS', polyLabel: 'TIER II • 15,200 POLYS', rarity: 'Epic', cost: 2500, accent: '#10B981', desc: 'Torus-knot cincture belt, twin sacred crozier staffs & rotating 8-ray halo.' },
                { id: 'bishop_model_3', pieceType: 'bishop', tier: 3, name: 'Oracle Inquisitor', subtitle: '6-Pillar Reliquary Cage, Crystal Core & 12-Ray Sun', polyBadge: 'TIER III • 25,400 POLYS', polyLabel: 'TIER III • 25,400 POLYS', rarity: 'Legendary', cost: 5000, accent: '#A855F7', desc: 'Open 6-column reliquary with levitating icosahedron core & 12-ray sunburst.' },
                { id: 'bishop_model_4', pieceType: 'bishop', tier: 4, name: 'Archbishop Seraph', subtitle: '18-Pinion Seraphic Wings & Triple Papal Tiara', polyBadge: 'TIER IV • 39,500 POLYS', polyLabel: 'TIER IV • 39,500 POLYS', rarity: 'Legendary', cost: 10000, accent: '#F59E0B', desc: '18 seraphic wing pinions, triple-crowned mitre & torus-knot reliquary core.' },
                { id: 'bishop_model_5', pieceType: 'bishop', tier: 5, name: 'Divinity Pontiff', subtitle: 'Apex 36-Flute Cathedral, Double Helix & 16-Ray Halo', polyBadge: 'TIER V • 62,000+ POLYS', polyLabel: 'TIER V • 62,000+ POLYS', rarity: 'Mythic', cost: 25000, accent: '#FFD54F', desc: '36-flute cathedral base, double-helix crystals, 8 orbital relics & diamond cross.' }
            ],
            rook: [
                { id: 'rook_model_default', pieceType: 'rook', tier: 0, name: 'Default Rook', subtitle: 'Original Castle Turret Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', rarity: 'Common', cost: 0, accent: '#94A3B8', desc: 'Classic crenellated castle turret rook with 8 battlements.' },
                { id: 'rook_model_1', pieceType: 'rook', tier: 1, name: 'Iron Bastion', subtitle: '12-Buttress Keep, Arrow Slits & Twin War-Tusks', polyBadge: 'TIER I • 8,500 POLYS', polyLabel: 'TIER I • 8,500 POLYS', rarity: 'Rare', cost: 1000, accent: '#38BDF8', desc: 'Fortified castle keep with 8 glowing arrow-slit windows & curved golden war-tusks.' },
                { id: 'rook_model_2', pieceType: 'rook', tier: 2, name: 'Aegis Fortress', subtitle: '16-Buttress Citadel, 12 Corbels & Beacon Orb', polyBadge: 'TIER II • 17,000 POLYS', polyLabel: 'TIER II • 17,000 POLYS', rarity: 'Epic', cost: 2500, accent: '#10B981', desc: '16 machicolation corbels, quad war-tusks & levitating octahedron turret beacon.' },
                { id: 'rook_model_3', pieceType: 'rook', tier: 3, name: 'Obsidian Monolith', subtitle: '8-Column Siege Sanctum, Reactor Core & Gyro Ring', polyBadge: 'TIER III • 28,200 POLYS', polyLabel: 'TIER III • 28,200 POLYS', rarity: 'Legendary', cost: 5000, accent: '#A855F7', desc: '8 outer siege pillars enclosing a spinning energy reactor core & defense gyro.' },
                { id: 'rook_model_4', pieceType: 'rook', tier: 4, name: 'Colossus Dreadnought', subtitle: '12-Merlon Double Crown & Torus-Knot Generator', polyBadge: 'TIER IV • 44,000 POLYS', polyLabel: 'TIER IV • 44,000 POLYS', rarity: 'Legendary', cost: 10000, accent: '#F59E0B', desc: 'Double-tiered 12-merlon battlement crown, 8 angled bastions & torus-knot core.' },
                { id: 'rook_model_5', pieceType: 'rook', tier: 5, name: 'Eternal Sky-Citadel', subtitle: 'Apex 16-Merlon Keep, Double Helix & 8 Obelisks', polyBadge: 'TIER V • 68,000+ POLYS', polyLabel: 'TIER V • 68,000+ POLYS', rarity: 'Mythic', cost: 25000, accent: '#FFD54F', desc: '16-petal lotus fortress, double-helix conduits, 8 floating obelisks & star beacon.' }
            ],
            queen: [
                { id: 'queen_model_default', pieceType: 'queen', tier: 0, name: 'Default Queen', subtitle: 'Original Royal Coronet Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', rarity: 'Common', cost: 0, accent: '#94A3B8', desc: 'Classic royal coronet queen with 12-pearl diadem and velvet dome.' },
                { id: 'queen_model_1', pieceType: 'queen', tier: 1, name: 'Aurelia Duchess', subtitle: '16-Flute Velvet Gown, Collar Torc & 12-Pearl Tiara', polyBadge: 'TIER I • 9,200 POLYS', polyLabel: 'TIER I • 9,200 POLYS', rarity: 'Rare', cost: 1000, accent: '#38BDF8', desc: 'Sculpted hourglass empress gown, golden collar torc & 12-spike pearl coronet.' },
                { id: 'queen_model_2', pieceType: 'queen', tier: 2, name: 'Celestia Valkyrie', subtitle: '24-Flute Corset, 4 Mantle Wings & 16-Spike Coronet', polyBadge: 'TIER II • 18,500 POLYS', polyLabel: 'TIER II • 18,500 POLYS', rarity: 'Epic', cost: 2500, accent: '#10B981', desc: 'Torus-knot corset brooch, 4 swept empress mantle wings & dual orbital halos.' },
                { id: 'queen_model_3', pieceType: 'queen', tier: 3, name: 'Astral Maharani', subtitle: '6-Pillar Lotus Sanctum, 6 Phoenix Wings & Star Halo', polyBadge: 'TIER III • 30,500 POLYS', polyLabel: 'TIER III • 30,500 POLYS', rarity: 'Legendary', cost: 5000, accent: '#A855F7', desc: 'Open 6-column lotus cage with levitating heart gem & 6 phoenix feather-blades.' },
                { id: 'queen_model_4', pieceType: 'queen', tier: 4, name: 'Seraphim Empress', subtitle: '18-Blade Six-Winged Empress & 16-Ray Sunburst Diadem', polyBadge: 'TIER IV • 48,000 POLYS', polyLabel: 'TIER IV • 48,000 POLYS', rarity: 'Legendary', cost: 10000, accent: '#F59E0B', desc: '18 sculpted seraphim wing pinions, torus-knot heart core & 16-ray sunburst tiara.' },
                { id: 'queen_model_5', pieceType: 'queen', tier: 5, name: 'Sovereign Goddess', subtitle: 'Apex 36-Flute Gown, Double Helix & 20-Spike Crown', polyBadge: 'TIER V • 74,000+ POLYS', polyLabel: 'TIER V • 74,000+ POLYS', rarity: 'Mythic', cost: 25000, accent: '#FFD54F', desc: '36-flute lotus cathedral gown, double helix, 8 floating diamonds & 20-spike diadem.' }
            ],
            king: [
                { id: 'king_model_default', pieceType: 'king', tier: 0, name: 'Default King', subtitle: 'Original Imperial Cross Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', rarity: 'Common', cost: 0, accent: '#94A3B8', desc: 'Classic sovereign monarch piece with 8 crown arches and imperial cross.' },
                { id: 'king_model_1', pieceType: 'king', tier: 1, name: 'Highland Monarch', subtitle: '20-Flute Sovereign Armor, Cape & 8-Arched Crown', polyBadge: 'TIER I • 9,800 POLYS', polyLabel: 'TIER I • 9,800 POLYS', rarity: 'Rare', cost: 1000, accent: '#38BDF8', desc: '20-fluted royal column, ermine mantle cape, sun breastplate & 8-arched crown.' },
                { id: 'king_model_2', pieceType: 'king', tier: 2, name: 'Solaris Crusader', subtitle: 'Planted Ceremonial Greatsword, 4 Aegis Fins & Cross', polyBadge: 'TIER II • 19,600 POLYS', polyLabel: 'TIER II • 19,600 POLYS', rarity: 'Epic', cost: 2500, accent: '#10B981', desc: 'Front-planted two-handed ceremonial greatsword, 4 shoulder fins & haloed cross.' },
                { id: 'king_model_3', pieceType: 'king', tier: 3, name: 'Chrono Arch-Emperor', subtitle: '8-Pillar Throne Sanctum, 6 Wings & Gyro Monde Cross', polyBadge: 'TIER III • 32,800 POLYS', polyLabel: 'TIER III • 32,800 POLYS', rarity: 'Legendary', cost: 5000, accent: '#A855F7', desc: '8-pillar throne cage with spinning core, 6 monarch wings & greatsword.' },
                { id: 'king_model_4', pieceType: 'king', tier: 4, name: 'Seraphim God-King', subtitle: '18-Blade Six-Winged Monarch, Twin Scepters & Sun Crown', polyBadge: 'TIER IV • 52,000 POLYS', polyLabel: 'TIER IV • 52,000 POLYS', rarity: 'Legendary', cost: 10000, accent: '#F59E0B', desc: '18 seraphim monarch wings, planted greatsword, torus-knot core & 16-ray crown.' },
                { id: 'king_model_5', pieceType: 'king', tier: 5, name: 'Omnipotent Sovereign', subtitle: 'Apex 36-Flute Throne, Double Helix & 8 Royal Blades', polyBadge: 'TIER V • 82,000+ POLYS', polyLabel: 'TIER V • 82,000+ POLYS', rarity: 'Mythic', cost: 25000, accent: '#FFD54F', desc: '36-flute lotus throne, double helix, 8 floating royal blades & supreme diamond cross.' }
            ]
        },
        avatars: [
            { id: 'avatar_pawn', pieceType: 'pawn', name: 'Pawn', cost: 0, icon: '♟️', rarity: 'Common', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_knight', pieceType: 'knight', name: 'Obsidian Knight', cost: 120, icon: '♞', rarity: 'Rare', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_bishop', pieceType: 'bishop', name: 'Holy Bishop', cost: 180, icon: '♝', rarity: 'Rare', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_rook', pieceType: 'rook', name: 'Iron Citadel Rook', cost: 250, icon: '♜', rarity: 'Epic', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_queen', pieceType: 'queen', name: 'Royal Empress Queen', cost: 400, icon: '♛', rarity: 'Legendary', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_king', pieceType: 'king', name: 'Epitaph Emperor King', cost: 600, icon: '♚', rarity: 'Mythic', hasModels: true, has3DModelsSublist: true }
        ],
        frames: [
            { id: 'frame_none', name: 'No Frame', subtitle: 'Standard Unframed Medallion', polyBadge: 'DEFAULT • STANDARD', frameCategory: 'default', tierIndex: 0, cost: 0, border: 'rgba(255,255,255,0.18)', accent: '#90A4AE', pieceIcon: '♟', wingCount: 0, rarity: 'Common' },
            // ==================== 10 NORMAL HIGH-POLYGON CHESS CREST FRAMES (500 TO 5,000 COINS) ====================
            { id: 'frame_pawn', name: 'Vanguard Pawn Crest', subtitle: 'Faceted Silver Shield & Scout Winglets', polyBadge: 'NORMAL I • 4,200 POLYS', frameCategory: 'normal', tierIndex: 1, cost: 500, border: '#B0BEC5', accent: '#CFD8DC', gemColor: '#E0F7FA', pieceIcon: '♟', wingCount: 2, rarity: 'Common' },
            { id: 'frame_squire', name: 'Iron Bastion Frame', subtitle: '10-Facet Gunmetal Octagon & Twin Pikes', polyBadge: 'NORMAL II • 5,400 POLYS', frameCategory: 'normal', tierIndex: 2, cost: 1000, border: '#90A4AE', accent: '#B0BEC5', gemColor: '#80DEEA', pieceIcon: '♜', wingCount: 2, rarity: 'Common' },
            { id: 'frame_knight', name: 'Emerald Knight Crest', subtitle: 'Jade Warhorse Polygon & Courser Wings', polyBadge: 'NORMAL III • 6,800 POLYS', frameCategory: 'normal', tierIndex: 3, cost: 1500, border: '#66BB6A', accent: '#A5D6A7', gemColor: '#00E676', pieceIcon: '♞', wingCount: 3, rarity: 'Rare' },
            { id: 'frame_bishop', name: 'Sapphire Mitre Frame', subtitle: 'Cobalt Sacred Hex & Feather Winglets', polyBadge: 'NORMAL IV • 8,100 POLYS', frameCategory: 'normal', tierIndex: 4, cost: 2000, border: '#42A5F5', accent: '#90CAF9', gemColor: '#00E5FF', pieceIcon: '♝', wingCount: 3, rarity: 'Rare' },
            { id: 'frame_rook', name: 'Amethyst Citadel Frame', subtitle: 'Violet Battlement Ring & Spire Wings', polyBadge: 'NORMAL V • 9,500 POLYS', frameCategory: 'normal', tierIndex: 5, cost: 2500, border: '#AB47BC', accent: '#CE93D8', gemColor: '#EA80FC', pieceIcon: '♜', wingCount: 3, rarity: 'Rare' },
            { id: 'frame_tactician', name: 'Crimson Gambit Frame', subtitle: 'Ruby 12-Facet Star & Bladed Winglets', polyBadge: 'NORMAL VI • 11,200 POLYS', frameCategory: 'normal', tierIndex: 6, cost: 3000, border: '#EF5350', accent: '#FF8A80', gemColor: '#FF1744', pieceIcon: '♞', wingCount: 4, rarity: 'Epic' },
            { id: 'frame_paladin', name: 'Aegis Templar Frame', subtitle: 'Burnished Gold Polygon & Valor Wings', polyBadge: 'NORMAL VII • 13,000 POLYS', frameCategory: 'normal', tierIndex: 7, cost: 3500, border: '#FFA726', accent: '#FFE082', gemColor: '#FFD54F', pieceIcon: '♝', wingCount: 4, rarity: 'Epic' },
            { id: 'frame_queen', name: 'Rose Empress Frame', subtitle: 'Rose-Diamond Coronet & Royal Swan Wings', polyBadge: 'NORMAL VIII • 15,400 POLYS', frameCategory: 'normal', tierIndex: 8, cost: 4000, border: '#EC407A', accent: '#F48FB1', gemColor: '#FF80AB', pieceIcon: '♛', wingCount: 4, rarity: 'Epic' },
            { id: 'frame_king', name: 'Sovereign King Frame', subtitle: '24K Gold Monarch Crest & Eagle Wings', polyBadge: 'NORMAL IX • 18,000 POLYS', frameCategory: 'normal', tierIndex: 9, cost: 4500, border: '#FFCA28', accent: '#FFF59D', gemColor: '#FFD700', pieceIcon: '♚', wingCount: 5, rarity: 'Legendary' },
            { id: 'frame_grandmaster', name: 'Grandmaster Diamond Frame', subtitle: 'Celestial Cyan Polygon & Valkyrie Wings', polyBadge: 'NORMAL X • 21,500 POLYS', frameCategory: 'normal', tierIndex: 10, cost: 5000, border: '#00E5FF', accent: '#84FFFF', gemColor: '#FFFFFF', pieceIcon: '♚', wingCount: 5, rarity: 'Legendary' },
            // ==================== 10 ADVANCED LUXURY WINGED HIGH-POLYGON CHESS FRAMES (10,000 TO 50,000 COINS) ====================
            { id: 'frame_adv_valkyrie', name: 'Valkyrie Arch-Wing Frame', subtitle: '6-Blade 24K Gold Valkyrie Wings & Warhorse Crown', polyBadge: 'ADV LUXURY I • 34,000 POLYS', frameCategory: 'advanced', tierIndex: 1, cost: 10000, border: '#FFD54F', accent: '#FFF8E1', gemColor: '#00E5FF', pieceIcon: '♞', wingCount: 6, rarity: 'Legendary' },
            { id: 'frame_adv_phoenix', name: 'Solaris Phoenix Wings', subtitle: '8-Blade Molten Gold & Ruby Phoenix Wings + Sun Crown', polyBadge: 'ADV LUXURY II • 40,000 POLYS', frameCategory: 'advanced', tierIndex: 2, cost: 12500, border: '#FF7043', accent: '#FFD54F', gemColor: '#FF1744', pieceIcon: '♛', wingCount: 6, rarity: 'Legendary' },
            { id: 'frame_adv_griffin', name: 'Imperial Griffin Aegis', subtitle: '10-Blade Platinum-Gold Eagle Wings & Crossed Swords', polyBadge: 'ADV LUXURY III • 46,500 POLYS', frameCategory: 'advanced', tierIndex: 3, cost: 15000, border: '#FFE082', accent: '#FFFFFF', gemColor: '#FFD700', pieceIcon: '♚', wingCount: 7, rarity: 'Legendary' },
            { id: 'frame_adv_pegasus', name: 'Astral Pegasus Wings', subtitle: '10-Blade Ice-Diamond Crystal Wings & Starlight Crest', polyBadge: 'ADV LUXURY IV • 52,000 POLYS', frameCategory: 'advanced', tierIndex: 4, cost: 18000, border: '#40C4FF', accent: '#E0F7FA', gemColor: '#84FFFF', pieceIcon: '♞', wingCount: 7, rarity: 'Legendary' },
            { id: 'frame_adv_dragon', name: 'Obsidian Dragon Sovereign', subtitle: '12-Blade Black-Gold & Crimson Wyvern Armored Wings', polyBadge: 'ADV LUXURY V • 60,000 POLYS', frameCategory: 'advanced', tierIndex: 5, cost: 22000, border: '#FF5252', accent: '#FFD54F', gemColor: '#FF1744', pieceIcon: '♜', wingCount: 8, rarity: 'Mythic' },
            { id: 'frame_adv_seraphim', name: 'Seraphim Six-Wing Halo', subtitle: 'Triple-Tier 12-Feather Sacred Seraph Wings & Mitre Gem', polyBadge: 'ADV LUXURY VI • 68,000 POLYS', frameCategory: 'advanced', tierIndex: 6, cost: 26000, border: '#FFF176', accent: '#FFFFFF', gemColor: '#00E5FF', pieceIcon: '♝', wingCount: 8, rarity: 'Mythic' },
            { id: 'frame_adv_chrono', name: 'Chrono Mecha-Wing Matrix', subtitle: '14-Blade Arcane Violet & Gold Cyber-Crystal Wings', polyBadge: 'ADV LUXURY VII • 76,000 POLYS', frameCategory: 'advanced', tierIndex: 7, cost: 30000, border: '#E040FB', accent: '#FFD54F', gemColor: '#EA80FC', pieceIcon: '♜', wingCount: 9, rarity: 'Mythic' },
            { id: 'frame_adv_empress', name: 'Cosmic Empress Arch-Wings', subtitle: '14-Blade Rose-Diamond & Gold Grand Sovereign Wings', polyBadge: 'ADV LUXURY VIII • 85,000 POLYS', frameCategory: 'advanced', tierIndex: 8, cost: 35000, border: '#FF80AB', accent: '#FFF8E1', gemColor: '#FF4081', pieceIcon: '♛', wingCount: 9, rarity: 'Mythic' },
            { id: 'frame_adv_leviathan', name: 'Emerald Titan Wing-Crest', subtitle: '16-Blade Jade-Emerald & 24K Gold Dragon-Scale Wings', polyBadge: 'ADV LUXURY IX • 94,000 POLYS', frameCategory: 'advanced', tierIndex: 9, cost: 42000, border: '#00E676', accent: '#FFD54F', gemColor: '#69F0AE', pieceIcon: '♞', wingCount: 10, rarity: 'Mythic' },
            { id: 'frame_legend', name: 'Omnipotent God-King Wings', subtitle: 'Supreme 18-Blade 24K Gold & Diamond Imperial Arch-Wings', polyBadge: 'ADV LUXURY X • 120,000+ POLYS', frameCategory: 'advanced', tierIndex: 10, cost: 50000, border: '#FFD700', accent: '#FFFFFF', gemColor: '#00E5FF', pieceIcon: '♚', wingCount: 10, rarity: 'Mythic' }
        ],
        titles: [
            { id: 'title_novice', name: 'Novice Duelist', subtitle: 'Standard Contender Scroll', fxBadge: 'DEFAULT • STANDARD', titleCategory: 'default', tierIndex: 0, cost: 0, primary: '#90A4AE', accent: '#CFD8DC', glow: 'rgba(144,164,174,0.28)', emblem: '♟', fxType: 'standard', rarity: 'Common' },
            // ==================== 10 STANDARD TACTICAL CHESS TITLES (100 TO 1,000 COINS) ====================
            { id: 'title_tactician', name: 'Chess Tactician', subtitle: 'Silver Foil Scroll & Tactical Gleam', fxBadge: 'FX I • SILVER GLEAM', titleCategory: 'normal', tierIndex: 1, cost: 100, primary: '#B0BEC5', accent: '#FFFFFF', glow: 'rgba(176,190,197,0.45)', emblem: '♟', fxType: 'silver_gleam', rarity: 'Common' },
            { id: 'title_vanguard', name: 'Pawn Storm Vanguard', subtitle: 'Burnished Bronze Crest & Ember Pulse', fxBadge: 'FX II • BRONZE FLARE', titleCategory: 'normal', tierIndex: 2, cost: 200, primary: '#FF8A65', accent: '#FFE0B2', glow: 'rgba(255,138,101,0.48)', emblem: '⚔️', fxType: 'bronze_flare', rarity: 'Common' },
            { id: 'title_expert', name: 'Eminent Expert', subtitle: 'Emerald Jade Foil & Verdant Aura', fxBadge: 'FX III • EMERALD PULSE', titleCategory: 'normal', tierIndex: 3, cost: 250, primary: '#00E676', accent: '#B9F6CA', glow: 'rgba(0,230,118,0.48)', emblem: '♝', fxType: 'emerald_pulse', rarity: 'Rare' },
            { id: 'title_knight_rider', name: 'Outpost Knight Rider', subtitle: 'Glacial Cyan Edge & Frost Shimmer', fxBadge: 'FX IV • CYAN FROST', titleCategory: 'normal', tierIndex: 4, cost: 350, primary: '#00E5FF', accent: '#E0F7FA', glow: 'rgba(0,229,255,0.50)', emblem: '♞', fxType: 'cyan_frost', rarity: 'Rare' },
            { id: 'title_bishop_sniper', name: 'Diagonal Phantom', subtitle: 'Sapphire Laser Sweep & Cobalt Wing', fxBadge: 'FX V • SAPPHIRE BEAM', titleCategory: 'normal', tierIndex: 5, cost: 450, primary: '#448AFF', accent: '#82B1FF', glow: 'rgba(68,138,255,0.52)', emblem: '♝', fxType: 'sapphire_beam', rarity: 'Rare' },
            { id: 'title_rook_warden', name: 'Iron File Warden', subtitle: 'Amethyst Citadel Glow & Violet Runes', fxBadge: 'FX VI • AMETHYST AURA', titleCategory: 'normal', tierIndex: 6, cost: 550, primary: '#E040FB', accent: '#EA80FC', glow: 'rgba(224,64,251,0.52)', emblem: '♜', fxType: 'amethyst_aura', rarity: 'Epic' },
            { id: 'title_gambit_king', name: 'Blood Gambit Master', subtitle: 'Crimson Ruby Flame & War Banner', fxBadge: 'FX VII • CRIMSON EMBER', titleCategory: 'normal', tierIndex: 7, cost: 650, primary: '#FF5252', accent: '#FF8A80', glow: 'rgba(255,82,82,0.55)', emblem: '🔥', fxType: 'crimson_ember', rarity: 'Epic' },
            { id: 'title_endgame_virtuoso', name: 'Endgame Virtuoso', subtitle: 'Rose-Diamond Prism & Starlight Sweep', fxBadge: 'FX VIII • ROSE PRISM', titleCategory: 'normal', tierIndex: 8, cost: 750, primary: '#FF4081', accent: '#FF80AB', glow: 'rgba(255,64,129,0.55)', emblem: '♛', fxType: 'rose_diamond', rarity: 'Epic' },
            { id: 'title_blitz_assassin', name: 'Blitz Time Assassin', subtitle: 'Electric Volt Arcs & Neon Telemetry', fxBadge: 'FX IX • CYBER VOLT', titleCategory: 'normal', tierIndex: 9, cost: 900, primary: '#18FFFF', accent: '#FFFFFF', glow: 'rgba(24,255,255,0.58)', emblem: '⚡', fxType: 'cyber_volt', rarity: 'Legendary' },
            { id: 'title_legend', name: 'Grandmaster Legend', subtitle: '24K Sovereign Gold Foil & Crown Halo', fxBadge: 'FX X • ROYAL 24K GOLD', titleCategory: 'normal', tierIndex: 10, cost: 1000, primary: '#FFD54F', accent: '#FFFDF5', glow: 'rgba(255,213,79,0.62)', emblem: '♚', fxType: 'royal_gold', rarity: 'Legendary' },
            // ==================== 10 HIGH SOVEREIGN VISUAL FX TITLES (1,500 TO 25,000 COINS) ====================
            { id: 'title_immortal_strategist', name: 'Immortal Strategist', subtitle: 'Animated Solar Corona & Golden Winged Scroll', fxBadge: 'HIGH FX I • SOLAR CORONA', titleCategory: 'advanced', tierIndex: 1, cost: 1500, primary: '#FFAB00', accent: '#FFF8E1', glow: 'rgba(255,171,0,0.68)', emblem: '☀️', fxType: 'solar_flare', rarity: 'Legendary' },
            { id: 'title_valkyrie_commander', name: 'Valkyrie War-Commander', subtitle: 'Winged Golden Heraldry & Feather Shimmer FX', fxBadge: 'HIGH FX II • VALKYRIE WINGS', titleCategory: 'advanced', tierIndex: 2, cost: 2500, primary: '#FFD740', accent: '#FFFFFF', glow: 'rgba(255,215,64,0.70)', emblem: '🦅', fxType: 'valkyrie_wings', rarity: 'Legendary' },
            { id: 'title_dragon_grandmaster', name: 'Dragonfire Grandmaster', subtitle: 'Molten Dragonfire Embers & Wyvern Wing Plaque', fxBadge: 'HIGH FX III • DRAGON INFERNO', titleCategory: 'advanced', tierIndex: 3, cost: 4000, primary: '#FF3D00', accent: '#FFD54F', glow: 'rgba(255,61,0,0.72)', emblem: '🐉', fxType: 'dragon_inferno', rarity: 'Legendary' },
            { id: 'title_astral_archmage', name: 'Astral Board Archmage', subtitle: 'Cosmic Nebula Shimmer & Orbiting Starlight FX', fxBadge: 'HIGH FX IV • ASTRAL NEBULA', titleCategory: 'advanced', tierIndex: 4, cost: 6000, primary: '#7C4DFF', accent: '#84FFFF', glow: 'rgba(124,77,255,0.74)', emblem: '🌌', fxType: 'astral_nebula', rarity: 'Mythic' },
            { id: 'title_chrono_sovereign', name: 'Chrono Time Sovereign', subtitle: 'Dual Arc-Lightning Bolts & Cyber-Gold Wings', fxBadge: 'HIGH FX V • CHRONO LIGHTNING', titleCategory: 'advanced', tierIndex: 5, cost: 8500, primary: '#00E5FF', accent: '#FFD54F', glow: 'rgba(0,229,255,0.76)', emblem: '⏳', fxType: 'chrono_lightning', rarity: 'Mythic' },
            { id: 'title_seraphim_arbiter', name: 'Seraphim High Arbiter', subtitle: 'Six-Winged Sacred Halo & Radiant Diamond Beam', fxBadge: 'HIGH FX VI • SERAPHIM HALO', titleCategory: 'advanced', tierIndex: 6, cost: 11500, primary: '#FFF176', accent: '#FFFFFF', glow: 'rgba(255,241,118,0.78)', emblem: '✨', fxType: 'seraph_halo', rarity: 'Mythic' },
            { id: 'title_obsidian_emperor', name: 'Obsidian Crown Emperor', subtitle: 'Black-Gold Royal Flames & Imperial Sword Crest', fxBadge: 'HIGH FX VII • OBSIDIAN FLAME', titleCategory: 'advanced', tierIndex: 7, cost: 15000, primary: '#FF1744', accent: '#FFD700', glow: 'rgba(255,23,68,0.80)', emblem: '👑', fxType: 'obsidian_gold_fire', rarity: 'Mythic' },
            { id: 'title_celestial_conqueror', name: 'Celestial Starlight Conqueror', subtitle: 'Prismatic Diamond Aurora & 12-Star Halo FX', fxBadge: 'HIGH FX VIII • DIAMOND AURORA', titleCategory: 'advanced', tierIndex: 8, cost: 18500, primary: '#69F0AE', accent: '#84FFFF', glow: 'rgba(105,240,174,0.82)', emblem: '💎', fxType: 'celestial_diamond', rarity: 'Mythic' },
            { id: 'title_archon_checkmate', name: 'Archon of Checkmate', subtitle: 'Crimson Storm Lightning & Sovereign Crown Aura', fxBadge: 'HIGH FX IX • STORM ARCHON', titleCategory: 'advanced', tierIndex: 9, cost: 22000, primary: '#FF1744', accent: '#00E5FF', glow: 'rgba(255,23,68,0.85)', emblem: '⚔️', fxType: 'crimson_lightning_crown', rarity: 'Mythic' },
            { id: 'title_omnipotent_deity', name: 'Omnipotent Chess Deity', subtitle: 'Supreme 24K Supernova, Arch-Wings & Divine Lightning', fxBadge: 'HIGH FX X • OMNIPOTENT DEITY', titleCategory: 'advanced', tierIndex: 10, cost: 25000, primary: '#FFD700', accent: '#00E5FF', glow: 'rgba(255,215,0,0.92)', emblem: '♚', fxType: 'omnipotent_supernova', rarity: 'Mythic' }
        ],
        themes: [
            { id: 'theme_default', badgeTier: 0, name: 'No Profile Badge (Default)', subtitle: 'Standard Clean Profile Logo Header without Prestige Crest', badgeLabel: 'DEFAULT • NO CREST', cost: 0, icon: '🛡️', rarity: 'Common' },
            { id: 'theme_badge_1', badgeTier: 1, name: 'Vanguard Winged Shield Batch', subtitle: '24K Golden Winged Shield Crest displayed above your Profile Logo', badgeLabel: 'BATCH I • VANGUARD CREST', cost: 10000, icon: '🦅', rarity: 'Rare', primary: '#fbbf24', secondary: '#d97706' },
            { id: 'theme_badge_2', badgeTier: 2, name: 'Imperial Jade Dragon Batch', subtitle: 'Twin Emerald Dragon Halo Seal mounted atop your Profile Logo', badgeLabel: 'BATCH II • JADE DRAGON', cost: 14000, icon: '🐉', rarity: 'Rare', primary: '#10b981', secondary: '#059669' },
            { id: 'theme_badge_3', badgeTier: 3, name: 'Cryo-Sapphire Valkyrie Batch', subtitle: 'Glacial Diamond Wings & Frost Crown displayed above your Profile Logo', badgeLabel: 'BATCH III • CRYO VALKYRIE', cost: 18000, icon: '❄️', rarity: 'Epic', primary: '#38bdf8', secondary: '#0284c7' },
            { id: 'theme_badge_4', badgeTier: 4, name: 'Crimson Phoenix Warlord Batch', subtitle: 'Blazing Hellfire Phoenix Wings & Ruby Core above your Profile Logo', badgeLabel: 'BATCH IV • PHOENIX WARLORD', cost: 22000, icon: '🔥', rarity: 'Epic', primary: '#f43f5e', secondary: '#e11d48' },
            { id: 'theme_badge_5', badgeTier: 5, name: 'Amethyst Chrono-Astrolabe Batch', subtitle: 'Spinning Royal Amethyst GearHalo & Star Crest above your Profile Logo', badgeLabel: 'BATCH V • CHRONO ASTROLABE', cost: 27000, icon: '⏳', rarity: 'Epic', primary: '#a855f7', secondary: '#7e22ce' },
            { id: 'theme_badge_6', badgeTier: 6, name: 'Solar Pharaoh Sunburst Batch', subtitle: 'Radiant 24K Egyptian Sun-Disc & Cobra Wings above your Profile Logo', badgeLabel: 'BATCH VI • SOLAR PHARAOH', cost: 32000, icon: '☀️', rarity: 'Legendary', primary: '#facc15', secondary: '#ca8a04' },
            { id: 'theme_badge_7', badgeTier: 7, name: 'Cyber-Matrix Overlord Batch', subtitle: 'Holographic Neon Hex-Reactor & Laser Wings above your Profile Logo', badgeLabel: 'BATCH VII • CYBER OVERLORD', cost: 38000, icon: '⚡', rarity: 'Legendary', primary: '#00f0ff', secondary: '#3b82f6' },
            { id: 'theme_badge_8', badgeTier: 8, name: 'Bloodmoon Eclipse Sovereign Batch', subtitle: 'Dark Obsidian Crescent & Crimson Diamond Crown above your Profile Logo', badgeLabel: 'BATCH VIII • BLOODMOON ECLIPSE', cost: 44000, icon: '🩸', rarity: 'Legendary', primary: '#fb7185', secondary: '#9f1239' },
            { id: 'theme_badge_9', badgeTier: 9, name: 'Seraphim Six-Winged Archon Batch', subtitle: 'Six Celestial Archangel Golden Feathered Wings above your Profile Logo', badgeLabel: 'BATCH IX • SERAPHIM ARCHON', cost: 50000, icon: '👼', rarity: 'Mythic', primary: '#fef08a', secondary: '#f59e0b' },
            { id: 'theme_badge_10', badgeTier: 10, name: 'Omnipotent Grandmaster Apex Batch', subtitle: 'Ultimate Supernova Galaxy Crown & Twin Dragon Wings above your Profile Logo', badgeLabel: 'BATCH X • OMNIPOTENT APEX', cost: 60000, icon: '👑', rarity: 'Mythic', primary: '#e879f9', secondary: '#38bdf8' }
        ],
        skins: [
            {
                id: 'skin_default',
                structureTier: 0,
                name: 'Default Arena Coins (Restore Current)',
                subtitle: 'Restores the original default 3D & 3D Max coins across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'DEFAULT • ORIGINAL 6-PIECE SET',
                cost: 0,
                icon: '♟️',
                rarity: 'Common',
                wHex: '#f5f0e6',
                bHex: '#1e293b',
                trimHex: '#d4af37',
                glowHex: '#94a3b8'
            },
            {
                id: 'skin_obsidian',
                structureTier: 1,
                name: 'Volcanic Obsidian & Platinum Citadel Set',
                subtitle: 'Tier I Fluted Armour Structure & Mirror Obsidian Finish across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'TIER I 3D LINE • OBSIDIAN & PLATINUM',
                cost: 1500,
                icon: '🖤',
                rarity: 'Rare',
                wHex: '#e2e8f0',
                bHex: '#090d16',
                trimHex: '#94a3b8',
                glowHex: '#38bdf8'
            },
            {
                id: 'skin_emerald_jade',
                structureTier: 2,
                name: 'Imperial Jade Dragon & 24K Gold Set',
                subtitle: 'Tier II Dragon-Scale Mecha Relief & Imperial Emerald Jade across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'TIER II 3D LINE • IMPERIAL EMERALD JADE',
                cost: 3000,
                icon: '🐉',
                rarity: 'Rare',
                wHex: '#d1fae5',
                bHex: '#022c22',
                trimHex: '#34d399',
                glowHex: '#10b981'
            },
            {
                id: 'skin_sapphire_ice',
                structureTier: 2,
                name: 'Cryo-Sapphire Glacial Prism Set',
                subtitle: 'Tier II Crystalline Frost Armour & Deep Arctic Sapphire across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'TIER II 3D LINE • CRYO-SAPPHIRE PRISM',
                cost: 5000,
                icon: '❄️',
                rarity: 'Epic',
                wHex: '#e0f2fe',
                bHex: '#082f49',
                trimHex: '#38bdf8',
                glowHex: '#00f0ff'
            },
            {
                id: 'skin_royal_gold',
                structureTier: 3,
                name: '24K Sun-Pharaoh Sovereign Gold Set',
                subtitle: 'Tier III Crowned Royal Regalia & Mirror 24K Bullion across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'TIER III 3D LINE • 24K SOVEREIGN GOLD',
                cost: 8500,
                icon: '👑',
                rarity: 'Epic',
                wHex: '#fef3c7',
                bHex: '#451a03',
                trimHex: '#facc15',
                glowHex: '#f59e0b'
            },
            {
                id: 'skin_amethyst_valkyrie',
                structureTier: 4,
                name: 'Amethyst Valkyrie Winged Void Set',
                subtitle: 'Tier IV Swept Valkyrie Wings & Royal Amethyst Crystal across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'TIER IV 3D LINE • VALKYRIE AMETHYST',
                cost: 13000,
                icon: '🔮',
                rarity: 'Legendary',
                wHex: '#f3e8ff',
                bHex: '#2e1065',
                trimHex: '#e879f9',
                glowHex: '#a855f7'
            },
            {
                id: 'skin_blood_dragon',
                structureTier: 4,
                name: 'Crimson Blood-Dragon Overlord Set',
                subtitle: 'Tier IV Hellfire Spiked Armour & Molten Ruby Core across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'TIER IV 3D LINE • BLOOD-DRAGON RUBY',
                cost: 18500,
                icon: '🩸',
                rarity: 'Legendary',
                wHex: '#ffe4e6',
                bHex: '#4c0519',
                trimHex: '#fb7185',
                glowHex: '#f43f5e'
            },
            {
                id: 'skin_celestial_titan',
                structureTier: 5,
                name: 'Celestial Archon Supernova Apex Set',
                subtitle: 'Tier V Floating Astral Halo & Starlight Diamond Architecture across Pawn, Knight, Bishop, Rook, Queen & King',
                lineBadge: 'TIER V 3D LINE • CELESTIAL SUPERNOVA',
                cost: 25000,
                icon: '✨',
                rarity: 'Mythic',
                wHex: '#ffffff',
                bHex: '#0f172a',
                trimHex: '#facc15',
                glowHex: '#38bdf8'
            }
        ],
        boards: [
            {
                id: 'board_default',
                tier: 0,
                name: 'Default Arena Board',
                subtitle: 'Original Sanctuary Board Design for 3D & 3D Max',
                polyBadge: 'DEFAULT • ORIGINAL BOARD',
                materialBadge: 'STANDARD ARENA FINISH',
                cost: 0,
                icon: '♟️',
                rarity: 'Common'
            },
            {
                id: 'board_3d_1',
                tier: 1,
                name: 'Carrara & Nero Royal Sapphire Marble',
                subtitle: 'Royal Blue Sapphire & Italian White Carrara Gold-Veined Marble with 24K Crown Corner Pillars',
                polyBadge: 'TIER I • 28,400 POLYS',
                materialBadge: 'ROYAL SAPPHIRE & CARRARA MARBLE',
                cost: 100,
                icon: '🏛️',
                rarity: 'Rare'
            },
            {
                id: 'board_3d_2',
                tier: 2,
                name: 'Cyber-Forge Damascus & Plasma Reactor',
                subtitle: 'Forged Gunmetal Damascus Steel & Neon Magenta Circuits with Rotating 12-Tooth Mecha Gear Turrets',
                polyBadge: 'TIER II • 42,800 POLYS',
                materialBadge: 'DAMASCUS STEEL & MECHA GEARS',
                cost: 3500,
                icon: '⚙️',
                rarity: 'Rare'
            },
            {
                id: 'board_3d_3',
                tier: 3,
                name: 'Pharaoh Sun-Gold & Scarab Pyramid',
                subtitle: 'Hammered 24K Egyptian Sun-Gold & Bronze Onyx with 4 Stepped Pyramids & Tall Cleopatra Obelisks',
                polyBadge: 'TIER III • 58,600 POLYS',
                materialBadge: '24K SUN-GOLD & PYRAMID OBELISKS',
                cost: 5500,
                icon: '👑',
                rarity: 'Epic'
            },
            {
                id: 'board_3d_4',
                tier: 4,
                name: 'Imperial Jade Dragon & Emerald Pagoda',
                subtitle: 'Imperial Emerald Jade Dragon-Scale Tiles with 4 Multi-Tiered Oriental Temple Pagodas & Dragon Pearls',
                polyBadge: 'TIER IV • 74,200 POLYS',
                materialBadge: 'IMPERIAL JADE & 3-TIER PAGODAS',
                cost: 8000,
                icon: '🐉',
                rarity: 'Epic'
            },
            {
                id: 'board_3d_5',
                tier: 5,
                name: 'Infernal Lava-Forge & Demon Spire',
                subtitle: 'Tectonic Volcanic Basalt & Glowing Molten Magma Rivers with Jagged Hellfire Spires & Horned Fangs',
                polyBadge: 'TIER V • 92,000 POLYS',
                materialBadge: 'VOLCANIC MAGMA & DEMON SPIRES',
                cost: 11500,
                icon: '🔥',
                rarity: 'Legendary'
            },
            {
                id: 'board_3d_6',
                tier: 6,
                name: 'Cryo-Prism Amethyst & Crystal Shard',
                subtitle: 'Faceted Royal Amethyst & Rose-Quartz Voronoi Prism Tiles with Giant Multi-Crystal Geode Clusters',
                polyBadge: 'TIER VI • 114,500 POLYS',
                materialBadge: 'AMETHYST GEODE & QUARTZ SHARDS',
                cost: 15500,
                icon: '💎',
                rarity: 'Legendary'
            },
            {
                id: 'board_3d_7',
                tier: 7,
                name: 'Steampunk Chronometer & Brass Astrolabe',
                subtitle: 'Burnished Copper-Rose & Victorian Clockwork Gear Dials with Spinning Dual-Ring Brass Astrolabes & Steam Pipes',
                polyBadge: 'TIER VII • 138,000 POLYS',
                materialBadge: 'CLOCKWORK BRASS & ASTROLABES',
                cost: 20000,
                icon: '⏳',
                rarity: 'Mythic'
            },
            {
                id: 'board_3d_8',
                tier: 8,
                name: 'Celestial Valkyrie Wing & Supernova Citadel',
                subtitle: 'Cosmic Starlight Mandala & 24K Diamond Tiles with Swept-Back Golden Valkyrie Wings & Triple Gyroscopes',
                polyBadge: 'TIER VIII • 168,000 POLYS',
                materialBadge: 'VALKYRIE ARCH-WINGS & SUPERNOVA',
                cost: 26000,
                icon: '✨',
                rarity: 'Mythic'
            }
        ],
        sounds: [
            { id: 'sound_default', name: 'Rosewood Classic', subtitle: 'Weighted wood move & classic check', icon: '♟️', acousticBadge: 'Q1 • CLASSIC', qualityTier: 1, cost: 0, rarity: 'Common' },
            { id: 'sound_marble_glass', name: 'Crystal Glass', subtitle: 'Crystal tap & chime check', icon: '💎', acousticBadge: 'Q1 • STUDIO', qualityTier: 1, cost: 100, rarity: 'Rare' },
            { id: 'sound_arcade', name: 'Cyber Pulse', subtitle: 'Tactical synth move & pulse mate', icon: '⚡', acousticBadge: 'Q2 • HI-FI', qualityTier: 2, cost: 300, rarity: 'Rare' },
            { id: 'sound_metal_forge', name: 'Damascus Steel', subtitle: 'Anvil move & blade check clash', icon: '⚔️', acousticBadge: 'Q2 • HI-FI', qualityTier: 2, cost: 600, rarity: 'Epic' },
            { id: 'sound_orchestral', name: 'Royal Orchestra', subtitle: 'Timpani move & brass fanfare', icon: '🎺', acousticBadge: 'Q3 • CONCERT', qualityTier: 3, cost: 1000, rarity: 'Epic' },
            { id: 'sound_piano_grand', name: 'Concert Piano', subtitle: 'Grand felt hammer & chord mate', icon: '🎹', acousticBadge: 'Q3 • CONCERT', qualityTier: 3, cost: 1400, rarity: 'Epic' },
            { id: 'sound_jade_zen', name: 'Jade Temple', subtitle: 'Bamboo click & bronze gong mate', icon: '🐉', acousticBadge: 'Q3 • CONCERT', qualityTier: 3, cost: 1800, rarity: 'Legendary' },
            { id: 'sound_obsidian_thunder', name: 'Obsidian Storm', subtitle: 'Deep sub-bass & thunder check', icon: '🌩️', acousticBadge: 'Q4 • MASTER', qualityTier: 4, cost: 2400, rarity: 'Legendary' },
            { id: 'sound_chrono_clock', name: 'Chrono Brass', subtitle: 'Gear click & tower bell mate', icon: '⏳', acousticBadge: 'Q4 • MASTER', qualityTier: 4, cost: 3000, rarity: 'Legendary' },
            { id: 'sound_celestial', name: 'Astral Harp', subtitle: 'Starlight harp & choir check', icon: '🌌', acousticBadge: 'Q4 • MASTER', qualityTier: 4, cost: 5000, rarity: 'Mythic' },
            { id: 'sound_cathedral_organ', name: 'Grand Cathedral', subtitle: 'Pipe organ & hall reverb mate', icon: '🏛️', acousticBadge: 'Q5 • ULTRA', qualityTier: 5, cost: 7500, rarity: 'Mythic' },
            { id: 'sound_sovereign_nova', name: 'Sovereign Nova', subtitle: '3D studio master symphony', icon: '✨', acousticBadge: 'Q5 • ULTRA', qualityTier: 5, cost: 12000, rarity: 'Sovereign' }
        ],
        emotes: [
            { id: 'emote_gg', name: 'Good Game Handshake', subtitle: 'Classic Sportsmanship Handshake Emote', cost: 0, icon: '🤝', rarity: 'Common' },
            { id: 'emote_wow', name: 'Mind Blown Shock', subtitle: 'Expressive Brilliant Move Reaction Emote', cost: 500, icon: '🤯', rarity: 'Rare' },
            { id: 'emote_fire', name: 'Blazing On Fire', subtitle: 'Unstoppable Winning Streak Flame Emote', cost: 1200, icon: '🔥', rarity: 'Epic' },
            { id: 'emote_crown', name: 'Sovereign King Crown', subtitle: 'Royal Grandmaster Crown Emote', cost: 2500, icon: '👑', rarity: 'Legendary' },
            { id: 'emote_laugh_king', name: 'Royal Laugh', subtitle: 'Playful Grandmaster Laughing Emote', cost: 3000, icon: '😂', rarity: 'Epic' },
            { id: 'emote_cool', name: 'Cool Grandmaster', subtitle: 'Calm & Collected Tactical Shades Emote', cost: 3500, icon: '😎', rarity: 'Epic' },
            { id: 'emote_salute', name: 'Noble Honor Salute', subtitle: 'Respectful Grandmaster Salute Emote', cost: 4000, icon: '🫡', rarity: 'Legendary' },
            { id: 'emote_genius', name: '200 IQ Mastermind', subtitle: 'Calculated Deep Strategy Brain Emote', cost: 4500, icon: '🧠', rarity: 'Legendary' },
            { id: 'emote_trophy', name: 'Checkmate Champion', subtitle: 'Golden Championship Trophy Emote', cost: 5000, icon: '🏆', rarity: 'Mythic' },
            { id: 'emote_thunder_taunt', name: 'Lightning Blitz', subtitle: 'Fast Tactical Strike Emote', cost: 6000, icon: '⚡', rarity: 'Mythic' }
        ]
    },
   
    // Core engine booting and data hydration
    async init() {
        console.log("Ftech V2: Booting core system module.");
        this.loadLocalData();
        this.authInitialized = false;
        this.setupConnectionMonitors();
        this.checkSeasonReset();

        // Hydrate /api/config with fast timeout before initializing Firebase Auth/Firestore
        if (typeof window !== 'undefined' && (!window.firebaseConfig || !window.firebaseConfig.apiKey)) {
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
                            window.firebaseConfig = { ...(window.firebaseConfig || {}), ...cfgJson.firebase };
                            if (cfgJson.firebase.authEmulatorHost) {
                                window.USE_FIREBASE_EMULATOR = true;
                            }
                        }
                    }
                }
            } catch (e) {}
        }

        if (typeof FirestoreDB !== 'undefined') FirestoreDB.init();
       
        // Setup Firebase state listeners if Firebase matches and auth is packed
        if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && typeof firebase.auth === 'function') {
            try {
                firebase.auth().onAuthStateChanged(user => {
                    this.authInitialized = true;
                    if (user) {
                        console.log("Ftech V2: User authenticated:", user.email || (user.isAnonymous ? 'anonymous_guest' : user.uid));
                        this.sessionActive = true;
                        this.currentUser = user;
                        this.loadAccountData(user.uid);
                        this.account.uid = user.uid;
                        this.account.isGuest = Boolean(user.isAnonymous);
                        if (!this.account.username || this.account.username === 'Grandmaster Guest') {
                            this.account.username = user.displayName || (user.email ? user.email.split('@')[0] : 'Grandmaster');
                        }
                        this.fetchCloudProfile();
                        if (typeof FtechSocial !== 'undefined') FtechSocial.init();
                    } else {
                        console.log("Ftech V2: No active Firebase session.");
                        this.sessionActive = false;
                        this.currentUser = null;
                    }
                    this.renderDashboard();
                });
            } catch (err) {
                console.error("Ftech V2: Firebase Auth error", err);
                this.authInitialized = true;
                this.authSkipped = true;
                this.renderDashboard();
            }
        } else {
            this.authInitialized = true;
            this.authSkipped = true;
            this.migrateSchema();
            this.renderDashboard();
        }
    },
   
    // Local memory sync
    loadLocalData() {
        try {
            const cached = localStorage.getItem('ftech_chess_v2_profile');
            if (cached) {
                const parsed = JSON.parse(cached);
                // Hydrate safety defaults preserves values
                this.account = { ...this.account, ...parsed };
                console.log("Ftech V2: Restored profile database from Storage:", this.account.username);
            }
            if (!this.account.playerId || !/^FUTX\d{6}$/.test(this.account.playerId)) {
                this.account.playerId = this.generatePlayerId();
            }
            this.migrateSchema();
        } catch(e) {
            console.error("Ftech V2: Local Storage reading blocked", e);
        }
    },

    loadAccountData(uid) {
        if (!uid) return false;
        try {
            const cached = localStorage.getItem('ftech_chess_v2_profile_' + uid);
            if (cached) {
                const parsed = JSON.parse(cached);
                this.account = { ...this.account, ...parsed };
                this.account.uid = uid; // guarantee uid consistency
                console.log("Ftech V2: Restored UID matched profile database:", this.account.username);
            }
            this.migrateSchema();
            return true;
        } catch(e) {
            console.error("Ftech V2: UID Storage reading blocked", e);
            return false;
        }
    },
   
    migrateSchema() {
        const defaults = [
            'avatar_pawn', 'frame_none', 'title_novice', 'skin_default',
            'board_default', 'theme_default', 'sound_default', 'emote_gg', 'flash_default',
            'pawn_model_default', 'knight_model_default', 'bishop_model_default',
            'rook_model_default', 'queen_model_default', 'king_model_default'
        ];
        if (!this.account.inventory) this.account.inventory = [];
        defaults.forEach(item => {
            if (!this.account.inventory.includes(item)) {
                this.account.inventory.push(item);
            }
        });
        const validBoards = ['board_default', 'board_3d_1', 'board_3d_2', 'board_3d_3', 'board_3d_4', 'board_3d_5', 'board_3d_6', 'board_3d_7', 'board_3d_8'];
        if (validBoards.includes(this.account.equippedBoard) && this.account.equippedBoard !== 'board_default') {
            this.account.board = this.account.equippedBoard;
        } else if (validBoards.includes(this.account.board) && this.account.board !== 'board_default') {
            this.account.equippedBoard = this.account.board;
        } else {
            if (!validBoards.includes(this.account.equippedBoard)) this.account.equippedBoard = 'board_default';
            if (!validBoards.includes(this.account.board)) this.account.board = this.account.equippedBoard || 'board_default';
        }
        if (this.account.boardVaultCoinsGrantedV2 && !this.account.boardVaultCoinsResetTo100) {
            this.account.coins = 100;
            this.account.boardVaultCoinsResetTo100 = true;
        }
        if (!this.account.inventory.includes('board_3d_1') && (Number(this.account.coins) || 0) < 100) {
            this.account.coins = 100;
        }
        if (!this.account.equippedEmotes) this.account.equippedEmotes = ['emote_gg'];
        if (!this.account.equippedMoveFlash) this.account.equippedMoveFlash = 'flash_default';
        if (!this.account.theme) this.account.theme = 'theme_default';
        if (!this.account.sound) this.account.sound = 'sound_default';
        this.ensureSeasonFields();
        if (!Array.isArray(this.account.unlockedPawnModels)) {
            this.account.unlockedPawnModels = ['pawn_model_default'];
        }
        if (!this.account.unlockedPawnModels.includes('pawn_model_default')) {
            this.account.unlockedPawnModels.unshift('pawn_model_default');
        }
        if (!this.account.equippedPawnModel) {
            this.account.equippedPawnModel = 'pawn_model_default';
        }
        const defaultPieceMap = {
            pawn: this.account.equippedPawnModel || 'pawn_model_default',
            knight: 'knight_model_default',
            bishop: 'bishop_model_default',
            rook: 'rook_model_default',
            queen: 'queen_model_default',
            king: 'king_model_default'
        };
        if (!this.account.equippedPieceModels || typeof this.account.equippedPieceModels !== 'object') {
            this.account.equippedPieceModels = { ...defaultPieceMap };
        } else {
            Object.keys(defaultPieceMap).forEach(pt => {
                if (!this.account.equippedPieceModels[pt]) {
                    this.account.equippedPieceModels[pt] = defaultPieceMap[pt];
                }
            });
        }
        // Keep equippedPawnModel synced with equippedPieceModels.pawn
        this.account.equippedPawnModel = this.account.equippedPieceModels.pawn || 'pawn_model_default';

        if (!Array.isArray(this.account.unlockedPieceModels)) {
            this.account.unlockedPieceModels = [];
        }
        const defaultPieceUnlocked = [
            'pawn_model_default', 'knight_model_default', 'bishop_model_default',
            'rook_model_default', 'queen_model_default', 'king_model_default',
            ...this.account.unlockedPawnModels
        ];
        defaultPieceUnlocked.forEach(id => {
            if (!this.account.unlockedPieceModels.includes(id)) {
                this.account.unlockedPieceModels.push(id);
            }
        });
        if (!Array.isArray(this.account.unlockedPieceSetTiers)) {
            this.account.unlockedPieceSetTiers = ['default'];
        }
        if (!this.account.trialItems || typeof this.account.trialItems !== 'object') {
            this.account.trialItems = {};
        }
        if (!Array.isArray(this.account.permanentInventory)) {
            this.account.permanentInventory = this.account.inventory.filter(id => !this.account.trialItems[id]);
        }
        defaults.forEach(item => {
            if (!this.account.permanentInventory.includes(item)) {
                this.account.permanentInventory.push(item);
            }
        });
        this.purgeExpiredTrialItems();
    },

    formatTrialRemaining(expiresAt, now = Date.now()) {
        const remainingMs = Number(expiresAt || 0) - Number(now || Date.now());
        if (remainingMs <= 0) return 'Expired';
        const totalMinutes = Math.ceil(remainingMs / (60 * 1000));
        const totalHours = Math.floor(remainingMs / (60 * 60 * 1000));
        const days = Math.floor(totalHours / 24);
        const hours = totalHours % 24;
        if (days >= 1) return hours > 0 ? `${days}d ${hours}h left` : `${days}d left`;
        if (totalHours >= 1) {
            const mins = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
            return mins > 0 ? `${totalHours}h ${mins}m left` : `${totalHours}h left`;
        }
        return totalMinutes <= 1 ? '<1m left' : `${totalMinutes}m left`;
    },

    markPermanentOwnership(itemId) {
        if (!this.account || !itemId) return false;
        if (!Array.isArray(this.account.inventory)) this.account.inventory = [];
        if (!Array.isArray(this.account.permanentInventory)) {
            this.account.permanentInventory = this.account.inventory.filter(id => !(this.account.trialItems && this.account.trialItems[id]));
        }
        if (!this.account.permanentInventory.includes(itemId)) {
            this.account.permanentInventory.push(itemId);
        }
        if (!this.account.inventory.includes(itemId)) {
            this.account.inventory.push(itemId);
        }
        if (this.account.trialItems && this.account.trialItems[itemId]) {
            delete this.account.trialItems[itemId];
        }
        return true;
    },

    getActiveTrialInfo(itemId, now = Date.now()) {
        const acc = this.account;
        if (!acc || !itemId || !acc.trialItems) return null;
        if (Array.isArray(acc.permanentInventory) && acc.permanentInventory.includes(itemId)) return null;
        const entry = acc.trialItems[itemId];
        if (!entry) return null;
        const remainingMs = Number(entry.expiresAt || 0) - Number(now || Date.now());
        if (remainingMs <= 0) return null;
        return {
            ...entry,
            remainingMs,
            remainingLabel: this.formatTrialRemaining(entry.expiresAt, now)
        };
    },

    grantTrialItem(spec, now = Date.now()) {
        if (!this.account || !spec || !spec.itemId) return { granted: false };
        if (!Array.isArray(this.account.inventory)) this.account.inventory = [];
        if (!this.account.trialItems || typeof this.account.trialItems !== 'object') this.account.trialItems = {};
        if (!Array.isArray(this.account.permanentInventory)) {
            this.account.permanentInventory = this.account.inventory.filter(id => !this.account.trialItems[id]);
        }
        const { itemId, category = 'frames', name = itemId, durationDays = 3 } = spec;
        if (this.account.permanentInventory.includes(itemId)) {
            if (!this.account.inventory.includes(itemId)) this.account.inventory.push(itemId);
            return { granted: false, alreadyPermanent: true, itemId };
        }
        const dayMs = 24 * 60 * 60 * 1000;
        const durationMs = Math.max(1, Number(durationDays || 1)) * dayMs;
        const existing = this.account.trialItems[itemId];
        const baseTime = existing && existing.expiresAt > now ? existing.expiresAt : now;
        const expiresAt = baseTime + durationMs;
        this.account.trialItems[itemId] = {
            itemId,
            category,
            name,
            durationDays: Number(durationDays || 1),
            grantedAt: now,
            expiresAt
        };
        if (!this.account.inventory.includes(itemId)) {
            this.account.inventory.push(itemId);
        }
        this.saveData();
        return {
            granted: true,
            alreadyPermanent: false,
            itemId,
            expiresAt,
            remainingLabel: this.formatTrialRemaining(expiresAt, now)
        };
    },

    purgeExpiredTrialItems(now = Date.now()) {
        const acc = this.account;
        if (!acc || !acc.trialItems || typeof acc.trialItems !== 'object') {
            return { expiredIds: [], unequippedSlots: [] };
        }
        if (!Array.isArray(acc.inventory)) acc.inventory = [];
        if (!Array.isArray(acc.permanentInventory)) {
            acc.permanentInventory = acc.inventory.filter(id => !acc.trialItems[id]);
        }
        const expiredIds = [];
        const unequippedSlots = [];
        Object.keys(acc.trialItems).forEach(itemId => {
            const entry = acc.trialItems[itemId];
            if (!entry || Number(now) >= Number(entry.expiresAt || 0)) {
                expiredIds.push(itemId);
                delete acc.trialItems[itemId];
                if (!acc.permanentInventory.includes(itemId)) {
                    acc.inventory = acc.inventory.filter(id => id !== itemId);
                    if (Array.isArray(acc.unlockedPieceModels)) {
                        acc.unlockedPieceModels = acc.unlockedPieceModels.filter(id => id !== itemId);
                    }
                    if (Array.isArray(acc.unlockedPawnModels)) {
                        acc.unlockedPawnModels = acc.unlockedPawnModels.filter(id => id !== itemId);
                    }
                    if (acc.avatar === itemId) { acc.avatar = 'avatar_pawn'; unequippedSlots.push('avatars'); }
                    if (acc.frame === itemId) { acc.frame = 'frame_none'; unequippedSlots.push('frames'); }
                    if (acc.title === itemId) { acc.title = 'title_novice'; unequippedSlots.push('titles'); }
                    if (acc.theme === itemId) { acc.theme = 'theme_default'; unequippedSlots.push('themes'); }
                    if (acc.skin === itemId || acc.equippedSkin === itemId) {
                        acc.skin = 'skin_default';
                        acc.equippedSkin = 'skin_default';
                        unequippedSlots.push('skins');
                    }
                    if (acc.board === itemId || acc.equippedBoard === itemId) {
                        acc.board = 'board_default';
                        acc.equippedBoard = 'board_default';
                        unequippedSlots.push('boards');
                    }
                    if (acc.sound === itemId) { acc.sound = 'sound_default'; unequippedSlots.push('sounds'); }
                    if (Array.isArray(acc.equippedEmotes) && acc.equippedEmotes.includes(itemId)) {
                        acc.equippedEmotes = acc.equippedEmotes.filter(e => e !== itemId);
                        if (!acc.equippedEmotes.length) acc.equippedEmotes = ['emote_gg'];
                        unequippedSlots.push('emotes');
                    }
                }
            }
        });
        if (expiredIds.length > 0 && typeof this.saveData === 'function') {
            this.saveData();
        }
        return { expiredIds, unequippedSlots };
    },

    saveData() {
        try {
            const hasFirebaseApp = (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length > 0);
            let firebaseUser = null;
            if (hasFirebaseApp && typeof firebase.auth === 'function') {
                try {
                    firebaseUser = firebase.auth().currentUser;
                } catch (authErr) {
                    firebaseUser = null;
                }
            }
            if (firebaseUser) {
                this.account.uid = firebaseUser.uid;
                this.sessionActive = true;
            } else if (this.sessionActive && this.currentUser) {
                this.account.uid = this.currentUser.uid;
            }
            // Always save to standard key for active session
            localStorage.setItem('ftech_chess_v2_profile', JSON.stringify(this.account));
            // Save to account-specific key to never lose data across logins/logouts
            if (this.account.uid) {
                localStorage.setItem('ftech_chess_v2_profile_' + this.account.uid, JSON.stringify(this.account));
            }
            // Keep device-wide claimed username registry in sync
            if (this.account.uid && this.account.username && this.account.username !== 'Grandmaster Guest') {
                try {
                    const mapRaw = localStorage.getItem('meerash_claimed_usernames_map_v1');
                    const claimedMap = mapRaw ? JSON.parse(mapRaw) : {};
                    claimedMap[this.account.username.toLowerCase()] = {
                        uid: this.account.uid,
                        username: this.account.username,
                        playerId: this.account.playerId,
                        updatedAt: Date.now()
                    };
                    localStorage.setItem('meerash_claimed_usernames_map_v1', JSON.stringify(claimedMap));
                } catch (e) {}
            }
            if (this.sessionActive && hasFirebaseApp) {
                this.syncCloudProfile();
            }
            if (typeof fetch === 'function' && this.account.uid) {
                fetch('/api/profile/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        uid: this.account.uid,
                        playerId: this.account.playerId,
                        username: this.account.username,
                        avatar: this.account.avatar,
                        country: this.account.country,
                        coins: this.account.coins,
                        xp: this.account.xp,
                        rp: this.account.rp,
                        level: this.account.level,
                        wins: this.account.wins,
                        losses: this.account.losses,
                        draws: this.account.draws,
                        isGuest: Boolean(this.account.isGuest)
                    })
                }).catch(() => {});
            }
        } catch (e) {
            console.error("Ftech V2: Save aborted", e);
        }
        this.renderDashboard();
    },
   
    // Firestore Profile Syncing
    showIncomingInvitePopup(invite) {
        // If we choose to run in a game, decline automatically
        if (typeof isGameActive !== 'undefined' && isGameActive) {
            this.declineIncomingInvite(invite);
            return;
        }

        let popup = document.getElementById('incoming-invite-popup');
        if (!popup) {
            popup = document.createElement('div');
            popup.id = 'incoming-invite-popup';
            popup.style = "position: fixed; bottom: 20px; right: 20px; background: #12121a; border: 2px solid var(--gold); border-radius: 8px; padding: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.8); z-index: 10000; width: 320px; transition: all 0.3s ease; font-family: var(--font-body); text-align: left;";
            document.body.appendChild(popup);
        }

        popup.innerHTML = `
            <div style="display: flex; gap: 12px; align-items: flex-start;">
                <span style="font-size: 24px;">⚔️</span>
                <div style="flex: 1;">
                    <h4 style="margin: 0; font-family: var(--font-display); font-size: 13px; color: #fff; letter-spacing: 0.5px;">DUEL CHALLENGE</h4>
                    <p style="margin: 6px 0; font-size: 11px; color: var(--text-muted); line-height: 1.4;">
                        <strong style="color: var(--gold);">${invite.hostName.toUpperCase()}</strong> has invited you to a Room Match!
                    </p>
                    <div style="display: flex; gap: 8px; margin-top: 10px;">
                        <button class="btn btn-primary" id="btn-accept-invite" style="flex: 1; font-size: 9px; padding: 6px 12px; width: auto; border-radius:4px; height:28px;">ACCEPT</button>
                        <button class="btn btn-outline" id="btn-decline-invite" style="flex: 1; font-size: 9px; padding: 6px 12px; border-color: rgba(255,255,255,0.1); width: auto; border-radius:4px; height:28px;">DECLINE</button>
                    </div>
                </div>
            </div>
        `;

        popup.style.display = 'block';

        document.getElementById('btn-accept-invite').onclick = () => {
            popup.style.display = 'none';
            this.acceptIncomingInvite(invite);
        };

        document.getElementById('btn-decline-invite').onclick = () => {
            popup.style.display = 'none';
            this.declineIncomingInvite(invite);
        };
    },

    acceptIncomingInvite(invite) {
        if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length) {
            const db = firebase.firestore();
            db.collection('users').doc(this.account.uid).update({
                incomingInvitation: null
            }).then(() => {
                console.log("Cleared incoming invitation after acceptance.");
            });
        }
       
        this.currentGameMode = 'friend';
        if (typeof joinRoomDirectly === 'function') {
            joinRoomDirectly(invite.roomCode);
        } else {
            const inp = document.getElementById('v3-join-input') || document.getElementById('join-room-input');
            if (inp) inp.value = invite.roomCode;
            if (typeof joinRoomFromInput === 'function') {
                joinRoomFromInput();
            }
        }
    },

    declineIncomingInvite(invite) {
        if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length) {
            const db = firebase.firestore();
            db.collection('users').doc(this.account.uid).update({
                incomingInvitation: null
            }).then(() => {
                console.log("Cleared incoming invitation after declination.");
            });
        }
        if (typeof showToast === 'function') {
            showToast("INVITATION DECLINED.");
        }
    },

    fetchCloudProfile() {
        if (!this.sessionActive) return;
        if (this.isFetchingProfile) {
            console.log("Ftech V2: Profile fetching already in progress, skipping duplicate call.");
            return;
        }
        if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length || typeof firebase.firestore !== 'function') {
            console.warn("Ftech V2: Firestore SDK unavailable.");
            return;
        }
        try {
            this.isFetchingProfile = true;
            const db = firebase.firestore();
            // Safeguard uid value to be exact Firebase Auth UID
            const firebaseUser = (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && firebase.auth) ? firebase.auth().currentUser : null;
            const currentAuthUid = firebaseUser ? firebaseUser.uid : (this.currentUser ? this.currentUser.uid : this.account.uid);
            this.account.uid = currentAuthUid;
            const docRef = db.collection('users').doc(currentAuthUid);
           
            // Initial fetch hydration
            docRef.get().then(doc => {
                this.isFetchingProfile = false;
                if (doc.exists) {
                    const cloudData = doc.data();
                    const localEquippedBoard = this.account.equippedBoard || this.account.board || 'board_default';
                    const localInv = Array.isArray(this.account.inventory) ? [...this.account.inventory] : [];
                    this.account = { ...this.account, ...cloudData };
                    this.account.uid = currentAuthUid;
                    if (!Array.isArray(this.account.inventory)) this.account.inventory = [];
                    localInv.forEach(item => {
                        if (!this.account.inventory.includes(item)) this.account.inventory.push(item);
                    });
                    if (localEquippedBoard && localEquippedBoard !== 'board_default' && (!cloudData.equippedBoard || cloudData.equippedBoard === 'board_default')) {
                        this.account.equippedBoard = localEquippedBoard;
                        this.account.board = localEquippedBoard;
                    }
                    this.migrateSchema();
                    if (cloudData.friends) this.friends = cloudData.friends;
                    if (cloudData.friendRequests) this.friendRequests = cloudData.friendRequests;
                    if (!this.account.claimedRankRewards) this.account.claimedRankRewards = [];
                    if (!this.account.lastClaimDate) this.account.lastClaimDate = '';
                    console.log("Ftech V2: Hydrated profiles from Cloud!");
                    localStorage.setItem('ftech_chess_v2_profile', JSON.stringify(this.account));
                    if (this.account.uid) {
                        localStorage.setItem('ftech_chess_v2_profile_' + this.account.uid, JSON.stringify(this.account));
                    }
                    this.renderDashboard();
                    if (typeof applyBoardSkin === 'function') applyBoardSkin();
                    if (typeof window.refreshVisual3DBoardSkin === 'function') window.refreshVisual3DBoardSkin();
                    if (typeof window.refreshVisualMaxBoardSkin === 'function') window.refreshVisualMaxBoardSkin();
                   
                    // Route if on login screen or splash screen to prevent active race conditions
                    const activeScreen = document.querySelector('.active-screen');
                    const activeScreenId = activeScreen ? activeScreen.id : '';
                    if (activeScreenId === 'login-screen' || activeScreenId === 'splash-screen') {
                        const setupDone = (this.account.hasCompletedSetup === true) ||
                                          (this.account.username && this.account.username !== 'Grandmaster Guest' && this.account.country);
                        if (setupDone) {
                            if (typeof transitionScreenV3 === 'function') {
                                transitionScreenV3('lobby');
                                if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
                            }
                        } else {
                            if (typeof generateSetupUID === 'function') generateSetupUID();
                            if (typeof transitionScreenV3 === 'function') transitionScreenV3('setup-screen');
                        }
                    }
                } else {
                    console.log("Ftech V2: No document found. Checking local configuration.");
                    const localSetupDone = (this.account.hasCompletedSetup === true) ||
                                           (this.account.username && this.account.username !== 'Grandmaster Guest' && this.account.country);
                    if (localSetupDone) {
                        console.log("Ftech V2: Local setup matches existing, syncing to database...");
                        this.syncCloudProfile();
                        const activeScreen = document.querySelector('.active-screen');
                        const activeScreenId = activeScreen ? activeScreen.id : '';
                        if (activeScreenId === 'login-screen' || activeScreenId === 'splash-screen') {
                            if (typeof transitionScreenV3 === 'function') {
                                transitionScreenV3('lobby');
                                if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
                            }
                        }
                    } else {
                        // Truly new user
                        const activeScreen = document.querySelector('.active-screen');
                        const activeScreenId = activeScreen ? activeScreen.id : '';
                        if (activeScreenId === 'login-screen' || activeScreenId === 'splash-screen') {
                            if (typeof generateSetupUID === 'function') generateSetupUID();
                            if (typeof transitionScreenV3 === 'function') transitionScreenV3('setup-screen');
                        }
                    }
                }
            }).catch(err => {
                this.isFetchingProfile = false;
                console.error("Ftech V2: Firestore hydration failure", err);
                const activeScreen = document.querySelector('.active-screen');
                const activeScreenId = activeScreen ? activeScreen.id : '';
                if (activeScreenId === 'login-screen' || activeScreenId === 'splash-screen') {
                    const localSetupDone = (this.account.hasCompletedSetup === true) ||
                                           (this.account.username && this.account.username !== 'Grandmaster Guest' && this.account.country);
                    if (localSetupDone) {
                        console.log("Ftech V2: Local profile loaded; bypassing cloud offline state.");
                        if (typeof transitionScreenV3 === 'function') {
                            transitionScreenV3('lobby');
                            if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
                        }
                    } else {
                        if (typeof generateSetupUID === 'function') generateSetupUID();
                        if (typeof transitionScreenV3 === 'function') transitionScreenV3('setup-screen');
                    }
                }
            });

            // Spin live sync snap listener
            if (this.unsubUserDoc) this.unsubUserDoc();
            this.unsubUserDoc = docRef.onSnapshot(doc => {
                if (doc.exists) {
                    const data = doc.data();
                    let updated = false;

                    if (data.friendRequests && JSON.stringify(data.friendRequests) !== JSON.stringify(this.friendRequests)) {
                        this.friendRequests = data.friendRequests;
                        updated = true;
                    }

                    if (data.friends && JSON.stringify(data.friends) !== JSON.stringify(this.friends)) {
                        this.friends = data.friends;
                        updated = true;
                    }

                    if (data.incomingInvitation) {
                        const invite = data.incomingInvitation;
                        if (!this.lastHandledInviteTime || this.lastHandledInviteTime !== invite.timestamp) {
                            this.lastHandledInviteTime = invite.timestamp;
                            this.showIncomingInvitePopup(invite);
                        }
                    }

                    // Deep compare fields (excluding friend lists handled uniquely above)
                    const currentClean = { ...this.account };
                    delete currentClean.friends;
                    delete currentClean.friendRequests;
                   
                    const incomingClean = { ...data };
                    delete incomingClean.friends;
                    delete incomingClean.friendRequests;

                    const mergedClean = { ...currentClean, ...incomingClean };
                    if (JSON.stringify(mergedClean) !== JSON.stringify(currentClean)) {
                        updated = true;
                    }

                    if (updated) {
                        const localEquippedBoard = this.account.equippedBoard || this.account.board || 'board_default';
                        const localInv = Array.isArray(this.account.inventory) ? [...this.account.inventory] : [];
                        this.account = { ...this.account, ...data };
                        if (!Array.isArray(this.account.inventory)) this.account.inventory = [];
                        localInv.forEach(item => {
                            if (!this.account.inventory.includes(item)) this.account.inventory.push(item);
                        });
                        if (localEquippedBoard && localEquippedBoard !== 'board_default' && (!data.equippedBoard || data.equippedBoard === 'board_default')) {
                            this.account.equippedBoard = localEquippedBoard;
                            this.account.board = localEquippedBoard;
                        }
                        this.migrateSchema();
                        localStorage.setItem('ftech_chess_v2_profile', JSON.stringify(this.account));
                        if (this.account.uid) {
                            localStorage.setItem('ftech_chess_v2_profile_' + this.account.uid, JSON.stringify(this.account));
                        }
                        this.renderDashboard();
                        if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
                        if (typeof applyBoardSkin === 'function') applyBoardSkin();
                        if (typeof window.refreshVisual3DBoardSkin === 'function') window.refreshVisual3DBoardSkin();
                        if (typeof window.refreshVisualMaxBoardSkin === 'function') window.refreshVisualMaxBoardSkin();
                    }
                }
            }, err => {
                console.error("Ftech live user snap listener error", err);
            });

        } catch (err) {
            console.error("Ftech V2: Firestore accessing aborted", err);
        }
    },
   
    syncCloudProfile() {
        if (!this.sessionActive) return;
        if (typeof FirestoreDB !== 'undefined' && FirestoreDB.saveUser && this.account.uid) {
            FirestoreDB.saveUser(this.account.uid, {
                displayName: this.account.username,
                avatar: this.account.avatar,
                customAvatar: this.account.customAvatar || null,
                title: this.account.title || this.account.equippedTitle || 'Novice',
                country: this.account.country || 'GLOBAL',
                bio: (this.account.bio || '').slice(0, 160),
                equipped: {
                    skin: this.account.equippedSkin || this.account.skin || 'skin_obsidian_gold',
                    board: this.account.equippedBoard || this.account.board || 'board_royal_obsidian',
                    frame: this.account.equippedFrame || this.account.frame || 'frame_default'
                },
                isGuest: Boolean(this.account.isGuest),
                authProviders: Array.isArray(this.account.authProviders) ? this.account.authProviders : []
            });
        }
    },

    formatDisplayName(name, maxLength = 13) {
        if (!name) return '';
        if (name.length <= maxLength) return name;
        return name.substring(0, maxLength) + '...';
    },

    isRankedBanned() {
        if (this.account.banUntil && Date.now() < this.account.banUntil) {
            return true;
        }
        return false;
    },

    getRankedBanRemainingString() {
        if (!this.account.banUntil) return '';
        const diff = this.account.banUntil - Date.now();
        if (diff <= 0) return '';
        const mins = Math.ceil(diff / 60000);
        if (mins >= 60) {
            const hrs = Math.ceil(mins / 60);
            return `${hrs} HOUR(S)`;
        }
        return `${mins} MINUTE(S)`;
    },

    handleRankedQuit() {
        if (!this.account.quitCount) this.account.quitCount = 0;
        this.account.quitCount++;
        this.account.losses++;
        this.account.matches++;
       
        const originalRp = this.account.rp;
        let rpLoss = 10;
        let warningMsg = '';
        let banDuration = 0; // in minutes
       
        const count = this.account.quitCount;
        if (count === 1) {
            warningMsg = "⚠️ WARNING (1st Quit): You left an active ranked match! Leaving another match will result in an immediate -20 RP penalty and matchmaking bans.";
            rpLoss = 10;
        } else if (count === 2) {
            warningMsg = "💥 RP PENALTY (2nd Quit): You have been penalized -20 RP for leaving an active Ranked match.";
            rpLoss = 20;
        } else if (count === 3) {
            warningMsg = "🚫 30 MIN BAN (3rd Quit): You have been penalized -20 RP and banned from Ranked matchmaking for 30 minutes!";
            rpLoss = 20;
            banDuration = 30;
        } else if (count === 4) {
            warningMsg = "🚫 1 HOUR BAN (4th Quit): You have been penalized -20 RP and banned from Ranked matchmaking for 1 hour!";
            rpLoss = 20;
            banDuration = 60;
        } else {
            warningMsg = "🚫 24 HOUR BAN (5th+ Quit): You have been penalized -20 RP and banned from Ranked matchmaking for 24 hours!";
            rpLoss = 20;
            banDuration = 24 * 60;
        }
       
        let finalRp = Math.max(0, originalRp - rpLoss);
       
        let shieldUsed = false;
        // Shield Protection Check
        if (this.account.streakShields > 0) {
            this.account.streakShields--;
            finalRp = originalRp;
            shieldUsed = true;
            warningMsg += " [RP loss protected by Streak Shield!]";
        } else {
            this.account.rp = finalRp;
        }
       
        if (banDuration > 0) {
            this.account.banUntil = Date.now() + (banDuration * 60 * 1000);
            this.account.banStatus = `Banned until ${new Date(this.account.banUntil).toLocaleTimeString()}`;
        }
       
        // Record to History
        const logDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        this.account.history.unshift({
            opponent: 'FORFEIT ABANDONMENT',
            date: logDate,
            mode: this.currentGameMode ? this.currentGameMode.toUpperCase() : 'RANKED',
            result: 'LOSS',
            duration: '00:00',
            xp: 0,
            rp: shieldUsed ? 0 : -rpLoss,
            coins: 0
        });
       
        this.saveData();

        this.releaseMatchSession();

        // Close any active game
        if (typeof isGameActive !== 'undefined') isGameActive = false;
        if (typeof currentTimer !== 'undefined' && currentTimer) clearInterval(currentTimer);
        if (typeof networkSync !== 'undefined' && networkSync) {
            try { networkSync.disconnectRoom(); } catch(e){}
        }

        const ordinalLabels = ['1ST', '2ND', '3RD', '4TH', '5TH+'];
        const strikeLabel = ordinalLabels[Math.min(count - 1, 4)] + ' INFRACTION';
        const rpDeltaDisplay = shieldUsed ? '0 RP (SHIELDED)' : `-${rpLoss} RP`;
        const queueStatusDisplay = banDuration > 0
            ? (banDuration >= 60 ? `${Math.round(banDuration / 60)}H SUSPENSION` : `${banDuration}M SUSPENSION`)
            : 'ACTIVE • PROBATION';

        // Display Luxury Imperial Tribunal Quit Penalty Modal
        let alertDiv = document.createElement('div');
        alertDiv.className = 'modal-overlay imperial-penalty-overlay';
        alertDiv.style.zIndex = '20000';
        alertDiv.innerHTML = `
            <div class="modal-card imperial-penalty-dossier-card">
                <div class="imperial-penalty-topbar">
                    <div class="imperial-penalty-topbar-left">
                        <span class="imperial-penalty-seal-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                                <path d="M12 2L20 6V12C20 16.8 16.6 20.8 12 22C7.4 20.8 4 16.8 4 12V6L12 2Z" fill="rgba(239,68,68,0.22)" stroke="#F5D77F" stroke-width="1.6"/>
                                <path d="M12 7.5V13.5M12 16.8H12.01" stroke="#FFF8DC" stroke-width="2.2" stroke-linecap="round"/>
                            </svg>
                        </span>
                        <div class="imperial-penalty-topbar-titles">
                            <span class="imperial-penalty-kicker">IMPERIAL ARBITER TRIBUNAL • FAIR PLAY DECREE</span>
                            <h4 class="imperial-penalty-header-title">RANKED ABANDONMENT VERDICT</h4>
                        </div>
                    </div>
                    <span class="imperial-penalty-strike-badge">${strikeLabel}</span>
                </div>

                <div class="imperial-penalty-body">
                    <div class="imperial-penalty-hero-box">
                        <div class="imperial-penalty-medallion-ring" aria-hidden="true">
                            <svg viewBox="0 0 72 72" width="60" height="60" fill="none">
                                <defs>
                                    <radialGradient id="penCrestGlow" cx="50%" cy="40%" r="60%">
                                        <stop offset="0%" stop-color="#FF5252" stop-opacity="0.55"/>
                                        <stop offset="65%" stop-color="#7F1D1D" stop-opacity="0.35"/>
                                        <stop offset="100%" stop-color="#09080D" stop-opacity="0"/>
                                    </radialGradient>
                                    <linearGradient id="penGoldRim" x1="8" y1="6" x2="64" y2="66" gradientUnits="userSpaceOnUse">
                                        <stop offset="0%" stop-color="#FFF8DC"/>
                                        <stop offset="45%" stop-color="#F5D77F"/>
                                        <stop offset="100%" stop-color="#9A6F18"/>
                                    </linearGradient>
                                    <linearGradient id="penCrimsonCore" x1="18" y1="14" x2="54" y2="58" gradientUnits="userSpaceOnUse">
                                        <stop offset="0%" stop-color="#EF4444"/>
                                        <stop offset="55%" stop-color="#991B1B"/>
                                        <stop offset="100%" stop-color="#3F0A0A"/>
                                    </linearGradient>
                                </defs>
                                <circle cx="36" cy="36" r="34" fill="url(#penCrestGlow)"/>
                                <polygon points="36,5 62,19 62,53 36,67 10,53 10,19" fill="url(#penCrimsonCore)" stroke="url(#penGoldRim)" stroke-width="2.4"/>
                                <polygon points="36,11 56,22 56,50 36,61 16,50 16,22" fill="none" stroke="rgba(255,248,220,0.35)" stroke-width="1" stroke-dasharray="3 2"/>
                                <path d="M36 20V39" stroke="#FFF8DC" stroke-width="4" stroke-linecap="round"/>
                                <circle cx="36" cy="48.5" r="2.8" fill="#F5D77F"/>
                            </svg>
                        </div>
                        <div class="imperial-penalty-hero-copy">
                            <span class="imperial-penalty-verdict-tag">⚡ OFFICIAL LEAGUE SANCTION APPLIED</span>
                            <h3 class="imperial-penalty-main-heading">RANKED QUIT PENALTY</h3>
                            <p class="imperial-penalty-verdict-msg">${warningMsg}</p>
                        </div>
                    </div>

                    <div class="imperial-penalty-telemetry-grid">
                        <div class="imperial-penalty-stat-box stat-sanction">
                            <span class="pen-stat-label">RATING SANCTION</span>
                            <strong class="pen-stat-val">${rpDeltaDisplay}</strong>
                        </div>
                        <div class="imperial-penalty-stat-box">
                            <span class="pen-stat-label">UPDATED STANDING</span>
                            <strong class="pen-stat-val" style="color: #F5D77F;">${finalRp} RP</strong>
                        </div>
                        <div class="imperial-penalty-stat-box">
                            <span class="pen-stat-label">QUEUE STANDING</span>
                            <strong class="pen-stat-val" style="color: ${banDuration > 0 ? '#FCA5A5' : '#A7F3D0'};">${queueStatusDisplay}</strong>
                        </div>
                    </div>

                    <div class="imperial-penalty-escalation-strip">
                        <span class="escalation-title">⚖️ TRIBUNAL ESCALATION CODE:</span>
                        <div class="escalation-pills-row">
                            <span class="escalation-pill ${count === 1 ? 'active' : ''}">1st: -10 RP</span>
                            <span class="escalation-pill ${count === 2 ? 'active' : ''}">2nd: -20 RP</span>
                            <span class="escalation-pill ${count === 3 ? 'active' : ''}">3rd: 30m Ban</span>
                            <span class="escalation-pill ${count >= 4 ? 'active' : ''}">4th+: 1h–24h Ban</span>
                        </div>
                    </div>

                    <button class="btn btn-primary imperial-penalty-ack-btn" id="btn-quit-ack">
                        <span>⚖️ ACKNOWLEDGE VERDICT &amp; RETURN TO SANCTUARY</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(alertDiv);
       
        document.getElementById('btn-quit-ack').onclick = () => {
            alertDiv.remove();
            if (typeof transitionScreenV3 === 'function') {
                transitionScreenV3('lobby');
            } else if (typeof transitionScreen === 'function') {
                transitionScreen('game-screen', 'lobby');
            }
           
            const roomInput = document.getElementById('join-room-input') || document.getElementById('v3-join-input');
            if (roomInput) roomInput.value = "";
            const movesList = document.getElementById('moves-list');
            if (movesList) movesList.innerHTML = `<div class="empty-moves-placeholder">Awaiting first move...</div>`;
            try { resetCameraAngle(); } catch(e){}
        };
    },
   
    // Progression, Level, and Rank calculations
    RANK_TIERS: [
        { label: 'Pawn I', group: 'Pawn', minRp: 0 },
        { label: 'Pawn II', group: 'Pawn', minRp: 50 },
        { label: 'Pawn III', group: 'Pawn', minRp: 100 },
        { label: 'Pawn Elite', group: 'Pawn', minRp: 150 },
        { label: 'Knight I', group: 'Knight', minRp: 200 },
        { label: 'Knight II', group: 'Knight', minRp: 275 },
        { label: 'Knight III', group: 'Knight', minRp: 350 },
        { label: 'Knight Elite', group: 'Knight', minRp: 425 },
        { label: 'Bishop I', group: 'Bishop', minRp: 500 },
        { label: 'Bishop II', group: 'Bishop', minRp: 575 },
        { label: 'Bishop III', group: 'Bishop', minRp: 650 },
        { label: 'Bishop Elite', group: 'Bishop', minRp: 725 },
        { label: 'Rook I', group: 'Rook', minRp: 800 },
        { label: 'Rook II', group: 'Rook', minRp: 875 },
        { label: 'Rook III', group: 'Rook', minRp: 950 },
        { label: 'Rook Elite', group: 'Rook', minRp: 1025 },
        { label: 'Queen I', group: 'Queen', minRp: 1100 },
        { label: 'Queen II', group: 'Queen', minRp: 1175 },
        { label: 'Queen III', group: 'Queen', minRp: 1250 },
        { label: 'Queen Elite', group: 'Queen', minRp: 1325 },
        { label: 'King I', group: 'King', minRp: 1400 },
        { label: 'King II', group: 'King', minRp: 1475 },
        { label: 'King III', group: 'King', minRp: 1550 },
        { label: 'King Elite', group: 'King', minRp: 1625 },
        { label: 'Grandmaster I', group: 'Grandmaster', minRp: 1700 },
        { label: 'Grandmaster II', group: 'Grandmaster', minRp: 1800 },
        { label: 'Grandmaster III', group: 'Grandmaster', minRp: 1900 },
        { label: 'Grandmaster Elite', group: 'Grandmaster', minRp: 2000 },
        { label: 'Legend I', group: 'Legend', minRp: 2100 },
        { label: 'Legend II', group: 'Legend', minRp: 2300 },
        { label: 'Legend III', group: 'Legend', minRp: 2500 },
        { label: 'Legend Elite', group: 'Legend', minRp: 2700 }
    ],

    getRankDetails(rpVal) {
        const tiers = this.RANK_TIERS;
        let current = tiers[0];
        let next = tiers[1] || null;
        for (let i = 0; i < tiers.length; i++) {
            if (rpVal >= tiers[i].minRp) {
                current = tiers[i];
                next = tiers[i + 1] || null;
            } else break;
        }
        const spaceIdx = current.label.indexOf(' ');
        const rankName = spaceIdx === -1 ? current.label : current.label.substring(0, spaceIdx);
        const subTier = spaceIdx === -1 ? '' : current.label.substring(spaceIdx + 1);
        let progress = 100;
        let rpRemaining = 0;
        if (next) {
            const range = next.minRp - current.minRp;
            progress = Math.min(100, Math.floor(((rpVal - current.minRp) / range) * 100));
            rpRemaining = next.minRp - rpVal;
        }
        return {
            rankName,
            subTier,
            fullLabel: current.label,
            rankGroup: current.group,
            rankId: current.group.toLowerCase(),
            progress,
            rpRemaining,
            totalRP: rpVal,
            badgeClass: `rank-${rankName.toLowerCase()}`
        };
    },

    getRankGroup(fullLabel) {
        const t = this.RANK_TIERS.find(r => r.label === fullLabel);
        return t ? t.group : (fullLabel || '').split(' ')[0];
    },

    generatePlayerId() {
        if (typeof FirestoreDB !== 'undefined' && FirestoreDB.generatePlayerId) {
            return FirestoreDB.generatePlayerId();
        }
        return 'FUTX' + Math.floor(100000 + Math.random() * 900000);
    },

    containsEmoji(str) {
        return /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(str);
    },

    getServerDateString() {
        if (typeof FirestoreDB !== 'undefined' && FirestoreDB.getTodayDateString) {
            return FirestoreDB.getTodayDateString();
        }
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    async validateAndSetProfileSetup({ username, avatar, country, playerId }) {
        const raw = (username || '').trim();
        if (!raw || raw.toLowerCase() === 'grandmaster guest') {
            return { ok: false, msg: 'PLEASE INPUT A DESCRIPTIVE GAMER TAG.' };
        }
        if (this.containsEmoji(raw)) {
            return { ok: false, msg: 'Usernames cannot contain emojis or emoticons.' };
        }

        const uid = (this.currentUser && this.currentUser.uid) || this.account.uid || ('guest_' + Date.now() + '_' + Math.floor(1000 + Math.random() * 9000));
        const pid = playerId || this.account.playerId || this.generatePlayerId();
        let normLower = raw.toLowerCase();
        let normDisplay = raw.normalize('NFKC').trim();

        if (typeof FtechUsernameService !== 'undefined') {
            const norm = FtechUsernameService.validateAndNormalize(raw);
            if (!norm.valid) {
                return { ok: false, msg: norm.error };
            }
            normLower = norm.lower;
            normDisplay = norm.display;

            // 1. Check in-memory simulated registry
            const localTakenSet = (typeof window !== 'undefined' && window._takenUsernamesSet) || null;
            if (localTakenSet && localTakenSet.has(norm.lower)) {
                const suggestions = await FtechUsernameService.generateAvailableAlternatives(
                    norm.display,
                    async (candLower) => !localTakenSet.has(candLower)
                );
                return {
                    ok: false,
                    code: 'USERNAME_TAKEN',
                    msg: 'Username already taken. Try another.',
                    suggestions
                };
            }
        }

        // 2. Check persistent device-wide claimed usernames map (blocks multiple Guest sessions on same device from claiming same name)
        try {
            const mapRaw = typeof localStorage !== 'undefined' ? localStorage.getItem('meerash_claimed_usernames_map_v1') : null;
            const claimedMap = mapRaw ? JSON.parse(mapRaw) : {};
            const existingLocal = claimedMap[normLower];
            if (existingLocal && existingLocal.uid && existingLocal.uid !== uid) {
                const suggestions = (typeof FtechUsernameService !== 'undefined')
                    ? await FtechUsernameService.generateAvailableAlternatives(normDisplay, async (c) => !claimedMap[c])
                    : [`${normLower}_99`, `${normLower}_07`, `${normLower}_gm`];
                return {
                    ok: false,
                    code: 'USERNAME_TAKEN',
                    msg: 'Username already taken. Try another.',
                    suggestions
                };
            }
        } catch (e) {}

        // 3. Check Server-Authoritative Global Username Registry (/api/username/claim) for ALL accounts (Guest & Signed-In)
        if (typeof fetch === 'function') {
            try {
                const resp = await fetch('/api/username/claim', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        uid,
                        playerId: pid,
                        username: normDisplay,
                        avatar: avatar || 'avatar_pawn',
                        country: country || 'GLOBAL',
                        isGuest: Boolean(this.account.isGuest)
                    })
                });
                if (resp.status === 409) {
                    const errData = await resp.json().catch(() => ({}));
                    return {
                        ok: false,
                        code: 'USERNAME_TAKEN',
                        msg: errData.message || 'Username already taken. Try another.',
                        suggestions: Array.isArray(errData.suggestions) ? errData.suggestions : [`${normLower}_99`, `${normLower}_07`, `${normLower}_gm`]
                    };
                } else if (resp.status === 400) {
                    const errData = await resp.json().catch(() => ({}));
                    return {
                        ok: false,
                        msg: errData.message || 'Invalid username format.'
                    };
                }
            } catch (netErr) {
                // Offline fallback continues using local & Firestore check
            }
        }

        // 4. Check Cloud Firestore atomic transaction when connected
        if (uid && typeof FirestoreDB !== 'undefined' && FirestoreDB.db) {
            try {
                const claimRes = await FirestoreDB.claimOrRenameUsername(uid, normDisplay, {
                    avatar: avatar || 'avatar_pawn',
                    country: country || 'GLOBAL',
                    playerId: pid,
                    isGuest: Boolean(this.account.isGuest),
                    authProviders: this.account.authProviders || []
                });
                if (claimRes && !claimRes.ok && claimRes.code === 'USERNAME_TAKEN') {
                    return claimRes;
                }
            } catch (fsErr) {}
        }

        // Release old username in device map if renaming
        try {
            const prevLower = this.account.username_lowercase || (this.account.username ? this.account.username.toLowerCase() : '');
            const mapRaw = typeof localStorage !== 'undefined' ? localStorage.getItem('meerash_claimed_usernames_map_v1') : null;
            const claimedMap = mapRaw ? JSON.parse(mapRaw) : {};
            if (prevLower && prevLower !== normLower && claimedMap[prevLower] && claimedMap[prevLower].uid === uid) {
                delete claimedMap[prevLower];
            }
            claimedMap[normLower] = {
                uid,
                username: normDisplay,
                playerId: pid,
                updatedAt: Date.now()
            };
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('meerash_claimed_usernames_map_v1', JSON.stringify(claimedMap));
            }
        } catch (e) {}

        this.account.uid = uid;
        this.account.username = normDisplay;
        this.account.username_lowercase = normLower;
        this.account.avatar = avatar || 'avatar_pawn';
        this.account.country = country || 'GLOBAL';
        this.account.playerId = pid;
        this.account.hasCompletedSetup = true;
        if (!this.account.inventory.includes(this.account.avatar)) {
            this.account.inventory.push(this.account.avatar);
        }
        this.saveData();
        return { ok: true, username: this.account.username };
    },

    buildUserDocPayload() {
        const a = this.account;
        return {
            playerId: a.playerId,
            username: a.username,
            username_lowercase: (a.username || '').toLowerCase(),
            avatar: a.avatar,
            frame: a.frame || a.equippedFrame || 'frame_default',
            equippedFrame: a.equippedFrame || a.frame || 'frame_default',
            title: a.title || a.equippedTitle || 'title_default',
            equippedTitle: a.equippedTitle || a.title || 'title_default',
            board: a.board || a.equippedBoard || 'board_default',
            equippedBoard: a.equippedBoard || a.board || 'board_default',
            skin: a.skin || a.equippedSkin || 'skin_default',
            equippedSkin: a.equippedSkin || a.skin || 'skin_default',
            theme: a.theme || 'theme_default',
            sound: a.sound || a.equippedSound || 'sound_default',
            equippedSound: a.equippedSound || a.sound || 'sound_default',
            equippedPawnModel: a.equippedPawnModel || 'pawn_model_default',
            equippedPieceModels: a.equippedPieceModels || {},
            unlockedPawnModels: a.unlockedPawnModels || ['pawn_model_default'],
            unlockedPieceModels: a.unlockedPieceModels || [],
            unlockedPieceSetTiers: a.unlockedPieceSetTiers || ['default'],
            boardVaultCoinsGrantedV2: !!a.boardVaultCoinsGrantedV2,
            country: a.country,
            coins: a.coins,
            gems: a.gems || 0,
            xp: a.xp,
            rp: a.rp,
            wins: a.wins,
            losses: a.losses,
            draws: a.draws,
            matches: a.matches,
            isCurrentlyPlaying: !!a.isCurrentlyPlaying,
            sessionToken: a.sessionToken || '',
            streakCount: a.streakCount || 0,
            lastClaimDate: a.lastClaimDate || '',
            claimedRankRewards: a.claimedRankRewards || [],
            inventory: a.inventory || [],
            history: a.history || [],
            friendRequests: this.friendRequests || [],
            friends: this.friends || [],
            hasCompletedSetup: !!a.hasCompletedSetup,
            seasonStartDate: a.seasonStartDate || '',
            currentSeason: Number(a.currentSeason) || 1,
            seasonPeakRp: Number(a.seasonPeakRp) || Number(a.rp) || 0,
            seasonMatches: Number(a.seasonMatches) || 0,
            seasonWins: Number(a.seasonWins) || 0,
            seasonHistory: Array.isArray(a.seasonHistory) ? a.seasonHistory : [],
            status: a.isCurrentlyPlaying ? 'in_match' : 'online',
            lastSeen: Date.now()
        };
    },

    async acquireMatchSession() {
        this.sessionToken = 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
        this.account.isCurrentlyPlaying = true;
        this.account.sessionToken = this.sessionToken;
        const uid = this.account.uid;
        if (this.sessionActive && uid && typeof FirestoreDB !== 'undefined') {
            await FirestoreDB.acquireSessionLock(uid, this.sessionToken);
        }
        this.watchSessionMismatch();
        this.saveData();
        return this.sessionToken;
    },

    async releaseMatchSession() {
        this.account.isCurrentlyPlaying = false;
        this.account.sessionToken = '';
        this.sessionToken = null;
        if (this._sessionUnsub) {
            this._sessionUnsub();
            this._sessionUnsub = null;
        }
        const uid = this.account.uid;
        if (this.sessionActive && uid && typeof FirestoreDB !== 'undefined') {
            await FirestoreDB.releaseSessionLock(uid);
        }
        this.saveData();
    },

    watchSessionMismatch() {
        if (!this.sessionActive || typeof firebase === 'undefined') return;
        const uid = this.account.uid;
        if (!uid) return;
        if (this._sessionUnsub) this._sessionUnsub();
        const docRef = firebase.firestore().collection('users').doc(uid);
        this._sessionUnsub = docRef.onSnapshot(doc => {
            if (!doc.exists || !this.account.isCurrentlyPlaying) return;
            const data = doc.data();
            if (data.sessionToken && this.sessionToken && data.sessionToken !== this.sessionToken) {
                this.handleSessionHijackForfeit();
            }
        });
    },

    handleSessionHijackForfeit() {
        console.warn('Ftech V2: Session token mismatch — immediate forfeit on this device.');
        if (typeof isGameActive !== 'undefined') isGameActive = false;
        if (typeof currentTimer !== 'undefined' && currentTimer) clearInterval(currentTimer);
        if (typeof networkSync !== 'undefined' && networkSync) {
            try { networkSync.disconnectRoom(); } catch (e) {}
        }
        this.account.losses++;
        this.account.matches++;
        this.account.rp = Math.max(0, this.account.rp - 15);
        this.account.history.unshift({
            opponent: 'MULTI-DEVICE FORFEIT',
            date: new Date().toLocaleDateString(),
            mode: 'RANKED',
            result: 'LOSS',
            duration: '00:00',
            xp: 0,
            rp: -15,
            coins: 0
        });
        this.releaseMatchSession();
        this.saveData();
        if (typeof showToast === 'function') showToast('SESSION OVERRIDE: FORFEIT LOSS ASSIGNED.');
        if (typeof firebase !== 'undefined' && firebase.auth) {
            firebase.auth().signOut().finally(() => {
                this.sessionActive = false;
                this.currentUser = null;
                if (typeof transitionScreenV3 === 'function') transitionScreenV3('login-screen');
            });
        }
    },

    setupConnectionMonitors() {
        if (typeof window === 'undefined') return;
        let slowTimer = null;
        window.addEventListener('offline', () => {
            if (typeof showToast === 'function') showToast('Reconnecting to Server...');
        });
        window.addEventListener('online', () => {
            if (typeof showToast === 'function') showToast('Connection restored.');
        });
        if (typeof firebase !== 'undefined' && firebase.firestore) {
            try {
                firebase.firestore().enableNetwork().catch(() => {});
            } catch (e) {}
        }
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && navigator.onLine === false && typeof showToast === 'function') {
                showToast('Network Connection Slow');
            }
        });
    },

    claimRankTierReward(tierLabel) {
        if (!tierLabel) return false;
        if (!this.account.claimedRankRewards) this.account.claimedRankRewards = [];
        if (this.account.claimedRankRewards.includes(tierLabel)) {
            return false;
        }
        const details = this.getRankDetails(this.account.rp);
        if (this.account.rp < (this.RANK_TIERS.find(t => t.label === tierLabel) || { minRp: 99999 }).minRp) {
            if (typeof showToast === 'function') showToast('RANK TIER NOT YET UNLOCKED.');
            return false;
        }
        this.account.claimedRankRewards.push(tierLabel);
        this.account.coins += 200;
        this.saveData();
        return true;
    },

    triggerRankPromotionUI(oldDetails, newDetails, isPromotion) {
        if (!isPromotion) return;
        const oldGroup = this.getRankGroup(oldDetails.fullLabel);
        const newGroup = this.getRankGroup(newDetails.fullLabel);
        const oldStr = `${oldDetails.rankName} ${oldDetails.subTier}`.trim();
        const newStr = `${newDetails.rankName} ${newDetails.subTier}`.trim();
        if (oldGroup !== newGroup) {
            if (typeof triggerV3PromotionCelebration === 'function') {
                triggerV3PromotionCelebration(oldStr, newStr, true);
            }
        } else {
            if (typeof showSubTierPromotionGlow === 'function') {
                showSubTierPromotionGlow(newStr);
            }
        }
    },
   
    getXPRequiredForNextLevel(lvl) {
        if (lvl === 1) return 100;
        if (lvl === 2) return 150;
        if (lvl === 3) return 250;
        if (lvl === 4) return 300;
        if (lvl === 5) return 400;
        if (lvl === 6) return 400;
        if (lvl === 7) return 400;
        if (lvl === 8) return 500;
        if (lvl === 9) return 500;
        return 1000;
    },
   
    addXP(amount) {
        this.account.xp += amount;
        let needed = this.getXPRequiredForNextLevel(this.account.level);
        let leveledUp = false;
        let levelBonusCoins = 0;
        const unlockedItems = [];
       
        while (this.account.xp >= needed) {
            this.account.xp -= needed;
            this.account.level++;
            leveledUp = true;
            this.account.coins += 100; // Level milestone grant!
            levelBonusCoins += 100;
            needed = this.getXPRequiredForNextLevel(this.account.level);
           
            // Unlock notifications / awards
            const newlyUnlocked = this.checkLevelUnlocks();
            if (Array.isArray(newlyUnlocked)) unlockedItems.push(...newlyUnlocked);
        }
       
        if (leveledUp && typeof window !== 'undefined' && window.FtechRewardModalController) {
            const rewards = [
                { type: 'coins', amount: levelBonusCoins, label: 'LEVEL MILESTONE GOLD', icon: 'coin' }
            ];
            unlockedItems.forEach(u => rewards.push(u));
            window.FtechRewardModalController.presentRewardClaim({
                claimKey: `level_up_${this.account.level}`,
                category: 'LEVEL ASCENSION',
                title: `REACHED LEVEL ${this.account.level}`,
                subtitle: 'Imperial Experience Milestone Unlocked & Credited',
                emblemType: 'xp',
                rewards
            });
        }
    },
   
    checkLevelUnlocks() {
        const lvl = this.account.level;
        const unlocked = [];
        if (lvl >= 3 && !this.account.inventory.includes('avatar_knight')) {
            this.account.inventory.push('avatar_knight');
            unlocked.push({ type: 'item', amount: 1, label: 'Obsidian Knight Avatar', icon: 'knight' });
        }
        if (lvl >= 5 && !this.account.inventory.includes('title_tactician')) {
            this.account.inventory.push('title_tactician');
            unlocked.push({ type: 'item', amount: 1, label: 'Chess Tactician Title', icon: 'scroll' });
        }
        if (lvl >= 10 && !this.account.inventory.includes('frame_silver')) {
            this.account.inventory.push('frame_silver');
            unlocked.push({ type: 'item', amount: 1, label: 'Silver Steel Ring Frame', icon: 'frame' });
        }
        return unlocked;
    },
   
    addRP(amount) {
        const oldRank = this.getRankDetails(this.account.rp);
       
        if (amount < 0) {
            if (this.account.streakShields > 0) {
                this.account.streakShields--;
                if (typeof showToast === 'function') showToast("LOSS SHIELD ACTIVATED! Rank Protection active.");
                this.saveData();
                return;
            }
        }
       
        this.account.rp = Math.max(0, this.account.rp + amount);
        this.trackSeasonProgress(this.account.rp);
        const newRank = this.getRankDetails(this.account.rp);
       
        if (newRank.fullLabel !== oldRank.fullLabel) {
            this.triggerRankPromotionUI(oldRank, newRank, amount >= 0);
            if (amount < 0 && typeof showToast === 'function') {
                showToast(`DEMOTED: Now ${newRank.fullLabel}`);
            }
        }
        this.saveData();
    },
   
    awardMatchEnd(outcome, resultText) {
        const primaryStr = String(outcome || '').trim().toLowerCase();
        const fallbackStr = String(resultText || '').trim().toLowerCase();

        let outcomeStatus = 'draw';
        if (primaryStr === 'win' || primaryStr === 'victory') {
            outcomeStatus = 'win';
        } else if (primaryStr === 'lose' || primaryStr === 'loss' || primaryStr === 'defeat' || primaryStr === 'forfeit') {
            outcomeStatus = 'loss';
        } else if (primaryStr === 'draw' || primaryStr === 'stalemate') {
            outcomeStatus = 'draw';
        } else if (primaryStr.includes('defeat') || primaryStr.includes('lose') || primaryStr.includes('loss') || primaryStr.includes('forfeit')) {
            outcomeStatus = 'loss';
        } else if (primaryStr.includes('victory') || primaryStr.includes('win')) {
            outcomeStatus = 'win';
        } else if (fallbackStr.includes('defeat') || fallbackStr.includes('forfeit loss') || fallbackStr.includes('your time expired') || fallbackStr.includes('your king has fallen')) {
            outcomeStatus = 'loss';
        } else if (fallbackStr.includes('victory') || fallbackStr.includes('opponent time expired') || fallbackStr.includes('opponent has resigned')) {
            outcomeStatus = 'win';
        }

        // Deduce payout matrices based on current Game Mode and outcomeStatus
        let coinsEarned = 10;
        let xpEarned = 5;
        let rpEarned = 0;

        if (outcomeStatus === 'win') {
            coinsEarned = 40;
            this.account.wins++;
           
            if (this.currentGameMode === 'friend') {
                xpEarned = 20; // Friend battle win = +20 EXP
                rpEarned = 0;
            } else if (this.currentGameMode === 'ranked') {
                xpEarned = 30; // Ranked win = +30 EXP
                rpEarned = 25; // Ranked win = +25 RP
            } else {
                // Normal (computer, practice)
                xpEarned = 30; // Normal win = +30 EXP
                rpEarned = 0;
            }
        } else if (outcomeStatus === 'loss') {
            coinsEarned = 10;
            this.account.losses++;
           
            if (this.currentGameMode === 'friend') {
                xpEarned = 5; // Friend loss = +5 EXP
                rpEarned = 0;
            } else if (this.currentGameMode === 'ranked') {
                xpEarned = 5; // Ranked loss = +5 EXP
                rpEarned = -10; // Ranked loss = -10 RP
            } else {
                xpEarned = 5; // Normal loss = +5 EXP
                rpEarned = 0;
            }
        } else {
            coinsEarned = 15;
            this.account.draws++;
           
            if (this.currentGameMode === 'friend') {
                xpEarned = 10; // Friend draw = +10 EXP
                rpEarned = 0;
            } else if (this.currentGameMode === 'ranked') {
                xpEarned = 10; // Ranked draw = +10 EXP
                rpEarned = 5; // Ranked draw = +5 RP
            } else {
                xpEarned = 10; // Normal draw = +10 EXP
                rpEarned = 0;
            }
        }
       
        // Check Rank Shield Protection
        if (rpEarned < 0 && this.account.streakShields > 0) {
            this.account.streakShields--;
            rpEarned = 0;
        }
       
        // Update stats counters
        this.account.matches++;
        this.account.coins += coinsEarned;
        this.addRP(rpEarned);
        this.addXP(xpEarned);
       
        // Compile match listing to archive logs
        let oppName = 'Online Contender';
        if (this.currentGameMode === 'computer') {
            oppName = `Stockfish AI (${this.computerDifficulty.toUpperCase()})`;
        } else if (this.currentGameMode === 'practice') {
            oppName = 'Pass & Play Partner';
        } else if (this.currentGameMode === 'friend') {
            oppName = 'Friendly Duelist';
        }

        const matchEntry = {
            id: 'm_' + Date.now(),
            opponent: oppName,
            date: new Date().toLocaleDateString(),
            result: outcomeStatus.toUpperCase(),
            duration: formatTimerValue(matchTimeLimit - Math.min(whiteTime, blackTime)),
            mode: this.currentGameMode.toUpperCase(),
            xp: xpEarned,
            rp: (this.currentGameMode === 'ranked' ? rpEarned : 0),
            coins: coinsEarned
        };
        this.account.history.unshift(matchEntry);
       
        // Check structural Achievements unlocks
        this.verifyAchievementsTriggered(outcome, resultText);
        this.saveData();
    },
   
    verifyAchievementsTriggered(outcome, resultText) {
        const rewardEntries = [];
       
        // 1. First Win
        if (resultText === 'win' && !this.account.achievements.includes('first_win')) {
            this.account.achievements.push('first_win');
            this.account.coins += 100;
            rewardEntries.push({ id: 'first_win', title: 'First Victory Achieved', coins: 100 });
        }
        // 2. Ten Wins
        if (this.account.wins >= 10 && !this.account.achievements.includes('wins_10')) {
            this.account.achievements.push('wins_10');
            this.account.coins += 250;
            rewardEntries.push({ id: 'wins_10', title: 'Ten Matches Master', coins: 250 });
        }
        // 3. First Checkmate
        if (resultText === 'win' && outcome && outcome.specialAction !== 'timeout' && !this.account.achievements.includes('checkmate_one')) {
            this.account.achievements.push('checkmate_one');
            this.account.coins += 100;
            rewardEntries.push({ id: 'checkmate_one', title: 'First Utter Checkmate', coins: 100 });
        }
        // 4. Perfect Match
        if (resultText === 'win' && !this.account.achievements.includes('perfect_match')) {
            this.account.achievements.push('perfect_match');
            this.account.coins += 300;
            rewardEntries.push({ id: 'perfect_match', title: 'Perfect Tactical Sweep', coins: 300 });
        }
       
        if (rewardEntries.length > 0 && typeof window !== 'undefined' && window.FtechRewardModalController) {
            const totalCoins = rewardEntries.reduce((sum, r) => sum + r.coins, 0);
            window.FtechRewardModalController.presentRewardClaim({
                claimKey: 'auto_ach_' + rewardEntries.map(r => r.id).join('_'),
                category: 'COMBAT HONORS UNLOCKED',
                title: rewardEntries.length === 1 ? rewardEntries[0].title.toUpperCase() : `${rewardEntries.length} COMBAT TROPHIES UNLOCKED`,
                subtitle: rewardEntries.map(r => r.title).join(' • '),
                emblemType: 'trophy',
                rewards: [
                    { type: 'coins', amount: totalCoins, label: '24K GOLD BOUNTY', icon: 'coin' },
                    ...rewardEntries.map(r => ({ type: 'trophy', amount: 1, label: r.title, icon: 'trophy' }))
                ]
            });
        }
    },
   
    // Store, Inventory, Purchase interface
    purchaseItem(section, itemId, cost) {
        if (!Array.isArray(this.account.inventory)) this.account.inventory = [];
        if (!Array.isArray(this.account.unlockedPieceModels)) this.account.unlockedPieceModels = [];
        if (!Array.isArray(this.account.unlockedPawnModels)) this.account.unlockedPawnModels = ['pawn_model_default'];
        const isActiveTrial = !!(typeof this.getActiveTrialInfo === 'function' && this.getActiveTrialInfo(itemId));
        if (!isActiveTrial && this.account.inventory.includes(itemId) && (section !== 'pieceModels' && section !== 'pawnModels' || this.account.unlockedPieceModels.includes(itemId))) {
            if (typeof showToast === 'function') showToast("ITEM ALREADY IN OWNERSHIP.");
            return false;
        }
        if (this.account.coins < cost) {
            if (typeof showToast === 'function') showToast("INSUFFICIENT RESERVE COINS!");
            return false;
        }
       
        this.account.coins -= cost;
        this.markPermanentOwnership(itemId);
        if (section === 'pawnModels' || section === 'pieceModels' || /_model_\d+$/.test(itemId)) {
            if (!this.account.unlockedPieceModels.includes(itemId)) {
                this.account.unlockedPieceModels.push(itemId);
            }
            if (itemId.startsWith('pawn_model_') && !this.account.unlockedPawnModels.includes(itemId)) {
                this.account.unlockedPawnModels.push(itemId);
            }
        }
        this.saveData();
        return true;
    },
   
    equipItem(section, itemId) {
        this.purgeExpiredTrialItems();
        if (!Array.isArray(this.account.inventory)) this.account.inventory = [];
        const catItems = (this.catalog && Array.isArray(this.catalog[section])) ? this.catalog[section] : [];
        const matchedObj = catItems.find(it => it && it.id === itemId);
        if (matchedObj && Number(matchedObj.cost) === 0 && !this.account.inventory.includes(itemId)) {
            this.account.inventory.push(itemId);
        }
        if (!this.account.inventory.includes(itemId)) {
            showToast("LOCKED: Item must be unlocked first.");
            return;
        }
       
        if (section === 'avatars') {
            this.account.avatar = itemId;
        } else if (section === 'frames') {
            this.account.frame = itemId;
        } else if (section === 'titles') {
            this.account.title = itemId;
        } else if (section === 'skins') {
            this.account.skin = itemId;
            this.account.equippedSkin = itemId;
            // When 'skin_default' is clicked, restore all 6 piece models to default so original coins appear!
            if (itemId === 'skin_default') {
                this.account.equippedPawnModel = 'pawn_model_default';
                this.account.equippedPieceModels = {
                    pawn: 'pawn_model_default',
                    knight: 'knight_model_default',
                    bishop: 'bishop_model_default',
                    rook: 'rook_model_default',
                    queen: 'queen_model_default',
                    king: 'king_model_default'
                };
                showToast("DEFAULT COINS RESTORED ACROSS 3D & 3D MAX.");
            } else {
                showToast("3D 6-PIECE SKIN EQUIPPED FOR 3D & 3D MAX!");
            }
            if (typeof syncPiecesWithEngineState === 'function') syncPiecesWithEngineState();
            if (typeof window.refreshVisual3DCoinSkin === 'function') window.refreshVisual3DCoinSkin();
            if (typeof window.refreshVisualMaxCoinSkin === 'function') window.refreshVisualMaxCoinSkin();
            if (window.wizardChess) {
                window.wizardChess._forcePawnModelRebuild = true;
                if (typeof window.wizardChess.isReady === 'function' && window.wizardChess.isReady() && typeof window.activeEngine !== 'undefined') {
                    window.wizardChess.syncFromActiveEngine(window.activeEngine, window.myPlayerColor || 'w', false);
                }
            }
            if (window.visualMaxChess) {
                window.visualMaxChess._forcePawnModelRebuild = true;
                if (typeof window.visualMaxChess.isReady === 'function' && window.visualMaxChess.isReady() && typeof window.activeEngine !== 'undefined') {
                    window.visualMaxChess.syncFromActiveEngine(window.activeEngine, window.myPlayerColor || 'w', false);
                }
            }
        } else if (section === 'boards') {
            this.account.board = itemId;
            this.account.equippedBoard = itemId;
            showToast(itemId === 'board_default' ? "DEFAULT ARENA BOARD RESTORED." : "3D ARCHITECTURAL BOARD EQUIPPED!");
            if (typeof applyBoardSkin === 'function') applyBoardSkin();
            if (typeof window.refreshVisual3DBoardSkin === 'function') window.refreshVisual3DBoardSkin();
            if (typeof window.refreshVisualMaxBoardSkin === 'function') window.refreshVisualMaxBoardSkin();
        } else if (section === 'themes') {
            this.account.theme = itemId;
            showToast(itemId === 'theme_default' ? "PROFILE PRESTIGE BATCH REMOVED." : "PRESTIGE BATCH MOUNTED ABOVE PROFILE LOGO!");
            if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
            if (typeof updateMatchPlayerNames === 'function') updateMatchPlayerNames();
        } else if (section === 'sounds') {
            this.account.sound = itemId;
            showToast("SOUND PACK & CHECKMATE FANFARE EQUIPPED.");
        } else if (section === 'emotes') {
            if (itemId === 'flash_default' || itemId.startsWith('emote_flash_')) {
                this.account.equippedMoveFlash = itemId;
                showToast(itemId === 'flash_default' ? "DEFAULT COIN MOVE RESTORED." : "COIN MOVEMENT FLASH EQUIPPED!");
            } else {
                if (!this.account.equippedEmotes) this.account.equippedEmotes = [];
                if (!this.account.equippedEmotes.includes(itemId)) {
                    this.account.equippedEmotes.push(itemId);
                }
                this.account.activeEmote = itemId;
                showToast("ANIMATED EMOTE EQUIPPED TO WHEEL.");
            }
        }
       
        showToast("CUSTOMIZATION ACCESSORIES INSTANTLY INSTALLED");
        this.saveData();
    },
   
    // Social System methods
    addFriendInput() {
        const usernameInput = document.getElementById('add-friend-text-field').value.trim();
        if (!usernameInput) return;
       
        const newFriend = {
            id: 'f_dynamic_' + Math.random().toString(36).substring(2, 6),
            name: usernameInput,
            level: Math.floor(Math.random() * 20 + 5),
            rank: 'Knight II',
            online: true,
            lastSeen: 'Active'
        };
       
        this.friends.unshift(newFriend);
        showToast(`FRIEND REQUEST DISPATCHED TO ${usernameInput.toUpperCase()}`);
        document.getElementById('add-friend-text-field').value = "";
        this.renderDashboard();
    },
   
    blockOrDeleteFriend(id) {
        this.friends = this.friends.filter(f => f.id !== id);
        showToast("FRIEND SUCCESSFULLY REMOVED.");
        this.renderDashboard();
    },
   
    // Daily Rewards Claim
    claimDailySlot(day) {
        if (typeof claimV3DailySlot === 'function') {
            const rewards = [
                { day: 1, text: 'Day 1', reward: '🪙 150', icon: '🪙', coins: 150 },
                { day: 2, text: 'Day 2', reward: '🪙 250', icon: '🪙', coins: 250 },
                { day: 3, text: 'Day 3', reward: '♞ Avatar', icon: '♞', item: 'avatar_knight' },
                { day: 4, text: 'Day 4', reward: '🪙 500', icon: '🪙', coins: 500 },
                { day: 5, text: 'Day 5', reward: '⭕ Frame', icon: '⭕', item: 'frame_silver' },
                { day: 6, text: 'Day 6', reward: '🪙 1000', icon: '🪙', coins: 1000 },
                { day: 7, text: 'Day 7', reward: '👑 Pre-Pack', icon: '👑', coins: 2500, item: 'title_tactician' }
            ];
            const rObj = rewards.find(r => r.day === day);
            if (rObj) {
                claimV3DailySlot(rObj);
            } else {
                showToast("INVALID CLAIM DAY REQUESTED.");
            }
        } else {
            console.error("V3 claimV3DailySlot function not found");
        }
    },
   
    resetDailyStreak() {
        if (typeof resetV3DailyStreak === 'function') {
            resetV3DailyStreak();
        } else {
            console.warn("V3 daily reward system not found");
        }
    },

    // -----------------------------------------------------
    // SCREEN RENDERING CORE (DYNAMIC, MOBILE ENGINE DASHBOARD)
    // -----------------------------------------------------
    setTab(tabId) {
        this.currentTab = tabId;
        this.renderDashboard();
    },
   
    renderDashboard() {
        const lobbyContainer = document.querySelector('.lobby-container');
        if (!lobbyContainer) return;
       
        // Rebranding header and status bars
        const details = this.getRankDetails(this.account.rp);
        const nextXpReq = this.getXPRequiredForNextLevel(this.account.level);
        const xpPercent = Math.min(100, Math.floor((this.account.xp / nextXpReq) * 100));
       
        // Active visual equipping item lookups
        const avatarAsset = this.catalog.avatars.find(a => a.id === this.account.avatar) || this.catalog.avatars[0];
        const frameAsset = this.catalog.frames.find(f => f.id === this.account.frame) || this.catalog.frames[0];
        const titleAsset = this.catalog.titles.find(t => t.id === this.account.title) || this.catalog.titles[0];
       
        // Calculate Win Ratio
        const winrate = this.account.matches > 0 ? Math.floor((this.account.wins / this.account.matches) * 100) : 0;
       
        // HTML templates binding
        let headerHtml = `
            <div class="user-strip" style="background: rgba(13,13,17,0.85); border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px;">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div class="profile-avatar-container" style="position: relative; width: 48px; height: 48px; border: 2px solid ${frameAsset.border || 'transparent'}; border-radius: 50%; background: #1a1a24; display: flex; align-items: center; justify-content: center; font-size: 24px;">
                        <span class="avatar-piece-emoji">${avatarAsset.icon}</span>
                    </div>
                    <div style="text-align: left;">
                        <div style="font-family: var(--font-display); font-size: 13px; font-weight: 800; color: #fff; letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px;">
                            ${this.formatDisplayName(this.account.username).toUpperCase()}
                        </div>
                        <div style="font-size: 10px; color: var(--gold); letter-spacing: 1px; font-weight: 600; text-transform: uppercase;">
                            ${titleAsset.name}
                        </div>
                        <div style="font-size: 9px; color: var(--text-muted); display: flex; align-items: center; gap: 4px; margin-top: 3px;">
                            <span style="background: var(--blue-accent); color: #fff; padding: 1px 3px; border-radius: 2px; font-size: 7.5px; font-weight: 700;">LVL ${this.account.level}</span>
                            <span>XP: ${this.account.xp}/${nextXpReq}</span>
                        </div>
                    </div>
                </div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
                    <div style="display: flex; align-items: center; gap: 4px; color: var(--gold); font-size: 12px; font-weight: 700; font-family: var(--font-mono);">
                        🪙 <span>${this.account.coins}</span>
                    </div>
                    <div style="font-size: 9px; color: var(--text-muted); font-weight: 500;">
                        🏆 <span style="color:#fff;">${this.account.rp}</span> RP (${details.rankName} ${details.subTier})
                    </div>
                </div>
            </div>
           
            <!-- XP Progress Bar -->
            <div style="background: rgba(255,255,255,0.04); height: 3px; border-radius: 2px; width: 100%; margin-top: -6px; margin-bottom: 12px; overflow: hidden; border: 1px solid rgba(255,255,255,0.02);">
                <div style="width: ${xpPercent}%; height: 100%; background: var(--blue-accent); border-radius: 2px; transition: width 0.4s ease;"></div>
            </div>
           
            <!-- Navigation Panel Tabs -->
            <nav style="display: flex; background: rgba(5,5,5,0.9); border: 1px solid var(--border-color); border-radius: 6px; padding: 4px; gap: 2px; margin-bottom: 20px;">
                <button class="tab-btn ${this.currentTab === 'lobby' ? 'active-tab' : ''}" onclick="FtechSystem.setTab('lobby')" style="flex: 1; padding: 10px 4px; background: transparent; border: none; font-size: 10px; font-family: var(--font-display); font-weight:700; letter-spacing:0.5px; color:${this.currentTab === 'lobby' ? 'var(--gold)' : 'var(--text-muted)'}; cursor:pointer; text-align:center;">PLAY</button>
                <button class="tab-btn ${this.currentTab === 'store' ? 'active-tab' : ''}" onclick="FtechSystem.setTab('store')" style="flex: 1; padding: 10px 4px; background: transparent; border: none; font-size: 10px; font-family: var(--font-display); font-weight:700; letter-spacing:0.5px; color:${this.currentTab === 'store' ? 'var(--gold)' : 'var(--text-muted)'}; cursor:pointer; text-align:center;">STORE</button>
                <button class="tab-btn ${this.currentTab === 'leader' ? 'active-tab' : ''}" onclick="FtechSystem.setTab('leader')" style="flex: 1; padding: 10px 4px; background: transparent; border: none; font-size: 10px; font-family: var(--font-display); font-weight:700; letter-spacing:0.5px; color:${this.currentTab === 'leader' ? 'var(--gold)' : 'var(--text-muted)'}; cursor:pointer; text-align:center;">LEADER</button>
                <button class="tab-btn ${this.currentTab === 'social' ? 'active-tab' : ''}" onclick="FtechSystem.setTab('social')" style="flex: 1; padding: 10px 4px; background: transparent; border: none; font-size: 10px; font-family: var(--font-display); font-weight:700; letter-spacing:0.5px; color:${this.currentTab === 'social' ? 'var(--gold)' : 'var(--text-muted)'}; cursor:pointer; text-align:center;">FRIENDS</button>
                <button class="tab-btn ${this.currentTab === 'profile' ? 'active-tab' : ''}" onclick="FtechSystem.setTab('profile')" style="flex: 1; padding: 10px 4px; background: transparent; border: none; font-size: 10px; font-family: var(--font-display); font-weight:700; letter-spacing:0.5px; color:${this.currentTab === 'profile' ? 'var(--gold)' : 'var(--text-muted)'}; cursor:pointer; text-align:center;">STATS</button>
                <button class="tab-btn ${this.currentTab === 'rewards' ? 'active-tab' : ''}" onclick="FtechSystem.setTab('rewards')" style="flex: 1; padding: 10px 4px; background: transparent; border: none; font-size: 10px; font-family: var(--font-display); font-weight:700; letter-spacing:0.5px; color:${this.currentTab === 'rewards' ? 'var(--gold)' : 'var(--text-muted)'}; cursor:pointer; text-align:center;">REWARDS</button>
            </nav>
        `;
       
        let bodyHtml = '';
       
        switch (this.currentTab) {
            case 'lobby': {
                bodyHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px;">
                        <!-- Game Modes Header Card -->
                        <div class="lobby-card" style="background: radial-gradient(circle at top right, rgba(223,183,108,0.06), rgba(0,0,0,0)), var(--bg-secondary); border-color: rgba(223,183,108,0.18);">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <h3 style="font-family: var(--font-display); color: #fff; font-size: 13px; letter-spacing: 1px;">VERSUS COMPUTER</h3>
                                <span style="background: var(--blue-accent); color: #fff; padding: 2px 5px; border-radius: 2px; font-size: 8px; font-weight: 700; letter-spacing: 1px;">OFFLINE STOCKFISH</span>
                            </div>
                            <p style="font-size: 10.5px; color: var(--text-muted);">Calibrate and duel against chess AI engine levels.</p>
                           
                            <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px;">
                                <select id="computer-diff-select" onchange="FtechSystem.computerDifficulty = this.value" style="background:#050505; border:1px solid var(--border-color); color:#fff; padding:10px; font-family:var(--font-mono); font-size:11px; border-radius:4px; outline:none; text-transform:uppercase; cursor:pointer; width:100%;">
                                    <option value="easy" ${this.computerDifficulty === 'easy' ? 'selected' : ''}>🤖 Easy Mode (Depth 1)</option>
                                    <option value="medium" ${this.computerDifficulty === 'medium' ? 'selected' : ''}>⚔️ Medium Mode (Depth 2)</option>
                                    <option value="hard" ${this.computerDifficulty === 'hard' ? 'selected' : ''}>🔥 Hard Mode (Depth 3)</option>
                                    <option value="master" ${this.computerDifficulty === 'master' ? 'selected' : ''}>👑 Master Mode (Depth 4)</option>
                                    <option value="grandmaster" ${this.computerDifficulty === 'grandmaster' ? 'selected' : ''}>🏆 Grandmaster Legend (Depth 4+ PST)</option>
                                </select>
                                <button class="btn btn-primary" onclick="FtechSystem.startComputerMatch()" style="width:100%; border-radius:4px; background:linear-gradient(135deg, var(--gold-dark), var(--gold)); color:#000; border:none; padding:12px; font-family:var(--font-display); font-weight:800; letter-spacing:1px; cursor:pointer;">CHALLENGE ROBOT</button>
                            </div>
                        </div>

                        <!-- Online section with competitive options -->
                        <div class="lobby-card online-section" style="border-color: rgba(33,150,243,0.18);">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <h3 style="font-family: var(--font-display); color: #fff; font-size: 13px; letter-spacing: 1px;">ONLINE PLAYERS LOBBY</h3>
                                <span style="background: rgba(223,183,108,0.2); border: 1px solid var(--gold); color: var(--gold); padding: 1px 4px; border-radius:2px; font-size:7.5px; font-weight:700;">FIRESTORE SYNC</span>
                            </div>
                            <p style="font-size: 10.5px; color: var(--text-muted); margin-bottom: 6px;">Battle online contenders in casual or competitive Ranked matches.</p>
                           
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                                <button class="btn" onclick="FtechSystem.startRankedLobby()" style="background: linear-gradient(135deg, #0b5999, #2196f3); color:#fff; border:none; padding:11px; font-family:var(--font-display); font-size:11px; font-weight:700; border-radius:4px; cursor:pointer;">
                                    🏆 RANKED DUEL
                                </button>
                                <button id="btn-create-room" class="btn btn-outline" onclick="createRoom()" style="padding:11px; font-size:11px; border-radius:4px;">
                                    🤝 PRIVATE ROOM
                                </button>
                            </div>
                           
                            <div class="join-room-box" style="margin-top: 6px; display:flex; gap:6px;">
                                <input type="text" id="join-room-input" placeholder="ENTER ROOM CODE" maxlength="6" style="background:#050505; border:1px solid var(--border-color); color:#fff; padding:10px; font-family:var(--font-mono); font-size:11px; border-radius:4px; outline:none; text-transform:uppercase; flex:1;">
                                <button id="btn-join-room" class="btn btn-outline" onclick="joinRoomFromInput()" style="padding:0 14px; font-size:11px; border-radius:4px;">JOIN</button>
                            </div>
                        </div>

                        <!-- Local play section -->
                        <div class="lobby-card local-section">
                            <h3 style="font-family: var(--font-display); color: #fff; font-size: 13px; letter-spacing: 1px;">PRACTICE & OFFLINE DUELS</h3>
                            <p style="font-size: 10.5px; color: var(--text-muted); margin-bottom: 4px;">Pass the device to a friend locally or try specific tactical positions.</p>
                            <button id="btn-local-play" class="btn btn-outline" onclick="startLocalPlay()" style="width:100%; border-radius:4px; padding:11px; font-size:11px;">
                                LOCAL PASS & PLAY DUEL
                            </button>
                        </div>
                    </div>
                `;
                break;
            }
           
            case 'store': {
                bodyHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px; max-height:450px; overflow-y:auto; padding-right:4px;">
                        <div style="text-align:left; border-left:3px solid var(--gold); padding-left:10px; margin-bottom:4px;">
                            <h2 style="font-family: var(--font-display); font-size: 15px; color: #fff; letter-spacing: 1px;">CUSTOMIZATION EMPORIUM</h2>
                            <p style="font-size: 10.5px; color: var(--text-muted);">Spend coins to personalize profiles and chess components.</p>
                        </div>
                       
                        <!-- Avatars Category -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px;">
                            <h3 style="font-family: var(--font-display); font-size:11px; color:var(--gold); letter-spacing:1px; margin-bottom:8px; text-transform:uppercase;">Player Icons</h3>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                ${this.catalog.avatars.map(item => {
                                    const owned = this.account.inventory.includes(item.id);
                                    const equipped = this.account.avatar === item.id;
                                    return `
                                        <div style="background:#050505; border:1px solid ${equipped ? 'var(--gold)' : 'var(--border-color)'}; border-radius:4px; padding:10px; text-align:center; position:relative;">
                                            <span style="font-size:28px;">${item.icon}</span>
                                            <div style="font-size:10px; color:#fff; font-weight:700; margin-top:4px;">${item.name}</div>
                                            <div style="display:flex; flex-direction:column; gap:4px; margin-top:6px;">
                                                ${equipped ? `
                                                    <span style="background:var(--gold-dark); color:#000; font-size:8px; font-weight:800; padding:4px; border-radius:2px; letter-spacing:0.5px;">EQUIPPED</span>
                                                ` : owned ? `
                                                    <button onclick="FtechSystem.equipItem('avatars', '${item.id}')" style="background:#222; color:#fff; font-size:8px; border:none; padding:4px 0; border-radius:2px; font-weight:700; cursor:pointer;">EQUIP</button>
                                                ` : `
                                                    <button onclick="FtechSystem.purchaseItem('avatars', '${item.id}', ${item.cost})" style="background:var(--blue-dark); color:#fff; font-size:8px; border:none; padding:4px 0; border-radius:2px; font-weight:700; cursor:pointer;">🪙 ${item.cost}</button>
                                                `}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <!-- Profile Frames Category -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px;">
                            <h3 style="font-family: var(--font-display); font-size:11px; color:var(--gold); letter-spacing:1px; margin-bottom:8px; text-transform:uppercase;">Avatar Frames</h3>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                ${this.catalog.frames.map(item => {
                                    const owned = this.account.inventory.includes(item.id);
                                    const equipped = this.account.frame === item.id;
                                    return `
                                        <div style="background:#050505; border:1px solid ${equipped ? 'var(--gold)' : 'var(--border-color)'}; border-radius:4px; padding:10px; text-align:center;">
                                            <div style="width:36px; height:36px; margin: 0 auto; border:3px solid ${item.border}; border-radius:50%; background:#111;"></div>
                                            <div style="font-size:10px; color:#fff; font-weight:700; margin-top:6px;">${item.name}</div>
                                            <div style="display:flex; flex-direction:column; gap:4px; margin-top:6px;">
                                                ${equipped ? `
                                                    <span style="background:var(--gold-dark); color:#000; font-size:8px; font-weight:800; padding:4px; border-radius:2px; letter-spacing:0.5px;">EQUIPPED</span>
                                                ` : owned ? `
                                                    <button onclick="FtechSystem.equipItem('frames', '${item.id}')" style="background:#222; color:#fff; font-size:8px; border:none; padding:4px 0; border-radius:2px; font-weight:700; cursor:pointer;">EQUIP</button>
                                                ` : `
                                                    <button onclick="FtechSystem.purchaseItem('frames', '${item.id}', ${item.cost})" style="background:var(--blue-dark); color:#fff; font-size:8px; border:none; padding:4px 0; border-radius:2px; font-weight:700; cursor:pointer;">🪙 ${item.cost}</button>
                                                `}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <!-- Custom Titles Category -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px;">
                            <h3 style="font-family: var(--font-display); font-size:11px; color:var(--gold); letter-spacing:1px; margin-bottom:8px; text-transform:uppercase;">Honorary Titles</h3>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                ${this.catalog.titles.map(item => {
                                    const owned = this.account.inventory.includes(item.id);
                                    const equipped = this.account.title === item.id;
                                    return `
                                        <div style="background:#050505; border:1px solid ${equipped ? 'var(--gold)' : 'var(--border-color)'}; border-radius:4px; padding:10px; text-align:center;">
                                            <div style="font-size:9.5px; font-weight:800; background:#111; color:var(--gold); padding:4px; border-radius:2px; text-transform:uppercase; letter-spacing:1px;">${item.name}</div>
                                            <div style="display:flex; flex-direction:column; gap:4px; margin-top:8px;">
                                                ${equipped ? `
                                                    <span style="background:var(--gold-dark); color:#000; font-size:8px; font-weight:800; padding:4px; border-radius:2px; letter-spacing:0.5px;">EQUIPPED</span>
                                                ` : owned ? `
                                                    <button onclick="FtechSystem.equipItem('titles', '${item.id}')" style="background:#222; color:#fff; font-size:8px; border:none; padding:4px 0; border-radius:2px; font-weight:700; cursor:pointer;">EQUIP</button>
                                                ` : `
                                                    <button onclick="FtechSystem.purchaseItem('titles', '${item.id}', ${item.cost})" style="background:var(--blue-dark); color:#fff; font-size:8px; border:none; padding:4px 0; border-radius:2px; font-weight:700; cursor:pointer;">🪙 ${item.cost}</button>
                                                `}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>
                `;
                break;
            }
           
            case 'leader': {
                bodyHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px;">
                        <div style="text-align:left; border-left:3px solid var(--gold); padding-left:10px;">
                            <h2 style="font-family: var(--font-display); font-size:15px; color:#fff; letter-spacing:1px;">LEADERBOARD</h2>
                            <p style="font-size:10.5px; color:var(--text-muted);">Compare rankings amongst tactical gladiators.</p>
                        </div>
                       
                        <div style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 6px; padding: 10px; display:flex; flex-direction:column; gap:6px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; font-size:9px; color:var(--text-muted); font-weight:800; border-bottom:1px solid var(--border-color); padding-bottom:6px; text-transform:uppercase; letter-spacing:1px;">
                                <span>RANK / NAME</span>
                                <span>RATING RP</span>
                            </div>
                           
                            <!-- Master Standings list -->
                            <div style="display:flex; flex-direction:column; gap:5px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(223,183,108,0.06); border:1px solid rgba(223,183,108,0.18); border-radius:4px; padding:8px 10px; font-size:11px;">
                                    <span style="font-weight:700; color:var(--gold);">👑 1. Stockfish Master</span>
                                    <span style="font-family:var(--font-mono); font-weight:700; color:var(--gold);">3600 RP</span>
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center; background:#050505; border:1px solid var(--border-color); border-radius:4px; padding:8px 10px; font-size:11px;">
                                    <span style="font-weight:700; color:#fff;">🛡️ 2. BobbyFischer88</span>
                                    <span style="font-family:var(--font-mono); color:#fff;">3450 RP</span>
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center; background:#050505; border:1px solid var(--border-color); border-radius:4px; padding:8px 10px; font-size:11px;">
                                    <span style="font-weight:700; color:#fff;">⚔️ 3. Kasparov_Bot</span>
                                    <span style="font-family:var(--font-mono); color:#fff;">2420 RP</span>
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center; background:#050505; border:1px solid var(--border-color); border-radius:4px; padding:8px 10px; font-size:11px;">
                                    <span style="font-weight:700; color:#fff;">⚡ 4. MagnusCarlsenJr</span>
                                    <span style="font-family:var(--font-mono); color:#fff;">1640 RP</span>
                                </div>
                               
                                <!-- PLAYER SELF SCORE -->
                                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(33,150,243,0.06); border:1px solid rgba(33,150,243,0.3); border-radius:4px; padding:10px 12px; font-size:11px; margin-top:14px;">
                                    <span style="font-weight:800; color:var(--blue-accent);">👉 YOU (${this.formatDisplayName(this.account.username).toUpperCase()})</span>
                                    <span style="font-family:var(--font-mono); font-weight:800; color:var(--blue-accent);">${this.account.rp} RP</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                break;
            }
           
            case 'social': {
                bodyHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px; max-height:450px; overflow-y:auto; padding-right:2px;">
                        <div style="text-align:left; border-left:3px solid var(--gold); padding-left:10px;">
                            <h2 style="font-family: var(--font-display); font-size:15px; color:#fff; letter-spacing:1px;">FRIEND SOCIAL HUB</h2>
                            <p style="font-size:10.5px; color:var(--text-muted);">Manage friends and custom room invitations.</p>
                        </div>
                       
                        <!-- Add friend section -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px; display:flex; gap:6px;">
                            <input type="text" id="add-friend-text-field" placeholder="ENTER FRIEND USERNAME" style="background:#050505; border:1px solid var(--border-color); color:#fff; padding:10px; font-family:var(--font-mono); font-size:11px; border-radius:4px; outline:none; text-transform:uppercase; flex:1;">
                            <button onclick="FtechSystem.addFriendInput()" style="background:var(--blue-dark); color:#fff; border:none; padding:0 14px; font-size:11px; font-weight:700; border-radius:4px; cursor:pointer;">ADD</button>
                        </div>
                       
                        <!-- Friend status grid -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px; display:flex; flex-direction:column; gap:8px;">
                            <h3 style="font-family: var(--font-display); font-size:11px; color:var(--gold); letter-spacing:1px; margin-bottom:4px; text-transform:uppercase;">My Friends</h3>
                           
                            ${this.friends.length === 0 ? `
                                <div style="font-size:11px; color:var(--text-muted); font-style:italic; padding:10px; text-align:center;">Your social lobby is empty. Add a friend to start!</div>
                            ` : this.friends.map(f => `
                                <div style="background:#050505; border:1px solid var(--border-color); border-radius:4px; padding:10px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
                                    <div style="text-align:left; display:flex; align-items:center; gap:8px;">
                                        <div style="width:8px; height:8px; border-radius:50%; background:${f.online ? '#4af626' : '#555'};"></div>
                                        <div>
                                            <div style="font-size:11.5px; font-weight:800; color:#fff;">${f.name} (LVL ${f.level})</div>
                                            <div style="font-size:9px; color:var(--text-muted);">${f.rank} &bull; ${f.lastSeen}</div>
                                        </div>
                                    </div>
                                    <div style="display:flex; gap:4px;">
                                        ${f.online ? `
                                            <button onclick="FtechSystem.inviteFriendRoom('${f.name}')" style="background:var(--gold-dark); color:#000; font-size:8px; border:none; padding:4px 8px; border-radius:2px; font-weight:800; cursor:pointer;">INVITE</button>
                                        ` : ''}
                                        <button onclick="FtechSystem.blockOrDeleteFriend('${f.id}')" style="background:#900; color:#fff; font-size:8px; border:none; padding:4px 6px; border-radius:2px; font-weight:700; cursor:pointer;">✖</button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
                break;
            }
           
            case 'profile': {
                bodyHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px; max-height:450px; overflow-y:auto; padding-right:2px;">
                        <div style="text-align:left; border-left:3px solid var(--gold); padding-left:10px;">
                            <h2 style="font-family: var(--font-display); font-size:15px; color:#fff; letter-spacing:1px;">STATS OVERVIEW</h2>
                        </div>
                       
                        <!-- Rank progressions circular graphic elements -->
                        <div style="background: var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:16px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; text-align:center;">
                            <h3 style="font-family: var(--font-display); font-size:11px; color:#fff; letter-spacing:1.5px; text-transform:uppercase;">RANK VISUAL PROGRESSION</h3>
                            <div style="position:relative; width:100px; height:100px; display:flex; align-items:center; justify-content:center; margin:10px 0;">
                                <!-- Semi-circular SVG Ring representing rank completion -->
                                <svg style="width:100%; height:100%; transform: rotate(-90deg);">
                                    <circle cx="50" cy="50" r="42" fill="transparent" stroke="rgba(255,255,255,0.05)" stroke-width="6"/>
                                    <circle cx="50" cy="50" r="42" fill="transparent" stroke="var(--gold)" stroke-width="6" stroke-dasharray="264" stroke-dashoffset="${264 - (264 * details.progress) / 100}" stroke-linecap="round" style="transition: stroke-dashoffset 0.8s ease;"/>
                                </svg>
                                <div style="position:absolute; font-family:var(--font-display); font-weight:800; font-size:11px; text-align:center; color:#fff; display:flex; flex-direction:column;">
                                    <span>${details.rankName.toUpperCase()}</span>
                                    <span style="font-family:var(--font-mono); font-size:13px; color:var(--gold); margin-top:2px;">${details.subTier}</span>
                                </div>
                            </div>
                            <div style="font-size:10px; color:var(--text-muted); font-weight:500;">
                                Rank progress represents <strong style="color:var(--gold);">${details.progress}%</strong> completion scale.
                            </div>
                        </div>

                        <!-- Statistics Grid details -->
                        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px;">
                            <div style="background:var(--bg-secondary); border:1px solid var(--border-color); padding:10px; border-radius:4px; text-align:center;">
                                <div style="font-size:18px; font-weight:800; color:#fff; font-family:var(--font-mono);">${this.account.matches}</div>
                                <div style="font-size:8.5px; color:var(--text-muted); font-weight:700; margin-top:2px; letter-spacing:0.5px;">MATCHES</div>
                            </div>
                            <div style="background:rgba(74,246,38,0.06); border:1px solid rgba(74,246,38,0.18); padding:10px; border-radius:4px; text-align:center;">
                                <div style="font-size:18px; font-weight:800; color:#4af626; font-family:var(--font-mono);">${this.account.wins}</div>
                                <div style="font-size:8.5px; color:#4af626; font-weight:700; margin-top:2px; letter-spacing:0.5px;">VICTORIES</div>
                            </div>
                            <div style="background:var(--bg-secondary); border:1px solid var(--border-color); padding:10px; border-radius:4px; text-align:center;">
                                <div style="font-size:18px; font-weight:800; color:#fff; font-family:var(--font-mono);">${winrate}%</div>
                                <div style="font-size:8.5px; color:var(--text-muted); font-weight:700; margin-top:2px; letter-spacing:0.5px;">WIN RATE</div>
                            </div>
                        </div>

                        <!-- History logs archive -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px;">
                            <h3 style="font-family: var(--font-display); font-size:11px; color:#fff; letter-spacing:1px; margin-bottom:8px; text-transform:uppercase; border-bottom:1px solid var(--border-color); padding-bottom:6px;">RECENT MATCH ARCHIVE</h3>
                            <div style="display:flex; flex-direction:column; gap:6px;">
                                ${this.account.history.length === 0 ? `
                                    <div style="font-size:10.5px; color:var(--text-muted); font-style:italic; text-align:center; padding:10px;">No competitive matches recorded yet.</div>
                                ` : this.account.history.slice(0, 5).map(log => `
                                    <div style="background:#050505; border:1px solid var(--border-color); border-radius:4px; padding:8px 10px; display:flex; justify-content:space-between; align-items:center; font-size:9.5px;">
                                        <div style="text-align:left;">
                                            <div style="font-weight:800; color:#fff;">VS ${log.opponent.toUpperCase()}</div>
                                            <div style="color:var(--text-muted); font-size:8px;">${log.date} &bull; ${log.mode}</div>
                                        </div>
                                        <div style="text-align:right;">
                                            <span style="color:${log.result === 'WIN' ? '#4af626' : (log.result === 'LOSS' ? '#ff3333' : '#aaa')}; font-weight:800; font-family:var(--font-mono);">${log.result}</span>
                                            <div style="font-size:8px; color:var(--gold);">🪙 +${log.coins} | +${log.xp} XP</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                `;
                break;
            }
           
            case 'rewards': {
                bodyHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px; max-height:450px; overflow-y:auto; padding-right:2px;">
                        <div style="text-align:left; border-left:3px solid var(--gold); padding-left:10px;">
                            <h2 style="font-family: var(--font-display); font-size:15px; color:#fff; letter-spacing:1px;">REWARDS & ACHIEVEMENT CENTER</h2>
                        </div>
                       
                        <!-- Daily Reward Streaks Map -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                <h3 style="font-family: var(--font-display); font-size:11px; color:#fff; letter-spacing:1px; text-transform:uppercase;">Daily 7-Day Rewards</h3>
                                <button onclick="FtechSystem.resetDailyStreak()" style="background:transparent; border:none; border-bottom:1px dashed #777; color:var(--text-muted); font-size:8.5px; cursor:pointer;">Reset</button>
                            </div>
                            <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:6px;">
                                ${[1, 2, 3, 4, 5, 6, 7].map(day => {
                                    const claimed = this.account.claimedDailyDays.includes(day);
                                    let content = `Day ${day}`;
                                    let subText = `🪙 Gift`;
                                    if (day === 3) subText = `♞ Avatar`;
                                    if (day === 5) subText = `⭕ Frame`;
                                    if (day === 7) subText = `👑 Rare`;
                                   
                                    return `
                                        <button onclick="FtechSystem.claimDailySlot(${day})" style="background:${claimed ? 'rgba(74,246,38,0.06)' : '#050505'}; border:1px solid ${claimed ? '#4af626' : 'var(--border-color)'}; border-radius:4px; padding:8px 4px; color:#fff; text-align:center; height:50px; cursor:pointer;" ${claimed ? 'disabled' : ''}>
                                            <div style="font-size:9.5px; font-weight:800; color:${claimed ? '#4af626' : '#fff'};">${content}</div>
                                            <div style="font-size:7.5px; color:${claimed ? '#4af626' : 'var(--text-muted)'}; margin-top:4px;">${claimed ? '✔️' : subText}</div>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <!-- Achievements List -->
                        <div style="background:var(--bg-secondary); border:1px solid var(--border-color); border-radius:6px; padding:12px;">
                            <h3 style="font-family: var(--font-display); font-size:11px; color:var(--gold); letter-spacing:1px; margin-bottom:8px; text-transform:uppercase;">AWARDS & TROPHIES</h3>
                            <div style="display:flex; flex-direction:column; gap:6px;">
                                ${[
                                    { id: 'first_win', name: 'First Victory', desc: 'Secure first win under chess rules.', coins: 100 },
                                    { id: 'wins_10', name: 'Decimator Stand', desc: 'Slay opponents on 10 matches total.', coins: 250 },
                                    { id: 'checkmate_one', name: 'Flawless Checkmate', desc: 'Close match by absolute checkmate.', coins: 100 },
                                    { id: 'perfect_match', name: 'Tactical Sweep', desc: 'Secure win without losing major pieces.', coins: 300 }
                                ].map(ach => {
                                    const earned = this.account.achievements.includes(ach.id);
                                    return `
                                        <div style="background:#050505; border:1px solid var(--border-color); border-radius:4px; padding:10px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
                                            <div style="text-align:left;">
                                                <div style="font-size:11.5px; font-weight:800; color:${earned ? 'var(--gold)' : '#fff'};">${ach.name}</div>
                                                <div style="font-size:9px; color:var(--text-muted);">${ach.desc}</div>
                                            </div>
                                            <div style="text-align:right;">
                                                <div style="font-size:10px; font-weight:800; color:var(--gold); font-family:var(--font-mono);">🪙 +${ach.coins}</div>
                                                <div style="font-size:8px; font-weight:700; color:${earned ? '#4af626' : '#555'}; margin-top:2px;">${earned ? 'EARNED' : 'LOCKED'}</div>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>
                `;
                break;
            }
        }
       
        // Output compilation to lobby screen UI
        lobbyContainer.innerHTML = `
            ${headerHtml}
            <div class="lobby-actions-block" style="flex:1;">
                ${bodyHtml}
            </div>
           
            <!-- Connection stats trailer -->
            <footer class="lobby-footer" style="margin-top:16px;">
                <div class="connection-status" style="display:flex; align-items:center; justify-content:center; gap:8px; font-size:9.5px; font-family:var(--font-mono); color:var(--text-muted);">
                    <span class="status-indicator success" id="status-dot"></span>
                    <span id="status-text">${this.sessionActive ? 'FIRESTORE ADVANCED SYNCED' : 'OFFLINE DUELIST CACHE ACTIVE'}</span>
                </div>
            </footer>
        `;
    },
   
    // Auth flow prompts / overlays
    renderAuthOverlay() {
        // Build floating modal over app to offer Login/SignUp
        const appDiv = document.getElementById('app');
        if (document.getElementById('ftech-auth-overlay')) return;
       
        const overlay = document.createElement('div');
        overlay.id = 'ftech-auth-overlay';
        overlay.className = 'modal-overlay';
        overlay.style.background = 'radial-gradient(circle, #101015 0%, #000 100%)';
        overlay.style.zIndex = '999';
       
        overlay.innerHTML = `
            <div class="modal-card" style="max-width:380px; padding:28px; border-color:#2a2a35; text-align:center;">
                <span class="subtitle-badge" style="letter-spacing:6px; color:var(--gold)">FUTECX CHESS</span>
                <h1 style="font-family:var(--font-display); font-size:26px; color:#fff; font-weight:800; letter-spacing:4px; margin-top:4px; margin-bottom:12px;">RISE TO LEGEND</h1>
                <p style="font-size:11.5px; color:var(--text-muted); line-height:1.5; margin-bottom:20px;">
                    Unlock Cloud syncing, ranked matchmaking rating, global leaderboards, and persistent coin rewards inventory!
                </p>
               
                <div id="auth-inputs-box" style="display:flex; flex-direction:column; gap:10px; text-align:left; margin-bottom:16px;">
                    <div>
                        <label style="font-size:8px; font-weight:700; letter-spacing:1.5px; color:var(--text-muted); text-transform:uppercase;">Email Address</label>
                        <input id="auth-email-field" type="email" placeholder="example@chess.com" style="background:#050505; border:1px solid var(--border-color); color:#fff; width:100%; padding:10px; font-family:var(--font-mono); font-size:11px; border-radius:4px; outline:none; margin-top:4px;">
                    </div>
                    <div>
                        <label style="font-size:8px; font-weight:700; letter-spacing:1.5px; color:var(--text-muted); text-transform:uppercase;">Password</label>
                        <input id="auth-pass-field" type="password" placeholder="••••••••" style="background:#050505; border:1px solid var(--border-color); color:#fff; width:100%; padding:10px; font-family:var(--font-mono); font-size:11px; border-radius:4px; outline:none; margin-top:4px;">
                    </div>
                </div>
               
                <div style="display:flex; flex-direction:column; gap:8px;">
                    <button class="btn" onclick="FtechSystem.handleEmailLogin()" style="background:var(--blue-dark); color:#fff; font-size:11px; font-family:var(--font-display); font-weight:700; border:none; padding:12px 0; border-radius:4px; letter-spacing:1px; cursor:pointer;">SIGN IN ACCOUNT</button>
                    <button class="btn btn-outline" onclick="FtechSystem.handleEmailSignUp()" style="border-radius:4px; font-size:11px; padding:10px 0;">CREATE NEW ACCOUNT</button>
                    <div style="display:flex; justify-content:space-between; margin-top:4px; font-size:9.5px;">
                        <a href="#" onclick="FtechSystem.handlePasswordRecovery()" style="color:var(--text-muted); text-decoration:underline;">Forgot Password?</a>
                        <a href="#" onclick="FtechSystem.skipAuthPrompt()" style="color:var(--gold); font-weight:700;">Play as Guest (Skip)</a>
                    </div>
                </div>
            </div>
        `;
        appDiv.appendChild(overlay);
    },
   
    skipAuthPrompt() {
        const overlay = document.getElementById('ftech-auth-overlay');
        if (overlay) overlay.remove();
        this.authSkipped = true;
        showToast("WELCOME! PLAYING AS TOURNEY GUEST.");
        this.renderDashboard();
    },
   
    handleEmailLogin() {
        const email = document.getElementById('auth-email-field').value.trim();
        const pass = document.getElementById('auth-pass-field').value;
        if (!email || !pass) {
            showToast("COMPLETE EMAIL AND PASSWORD FIELDS.");
            return;
        }
       
        if (typeof firebase === 'undefined') {
            showToast("DATA PORT DISCONNECTED. SKIPPING AUTH.");
            this.skipAuthPrompt();
            return;
        }
       
        showToast("AUTHENTICATING CREDENTIALS...");
        firebase.auth().signInWithEmailAndPassword(email, pass)
            .then(res => {
                showToast("WELCOME BACK COMMITTED GRANDMASTER!");
                const overlay = document.getElementById('ftech-auth-overlay');
                if (overlay) overlay.remove();
            })
            .catch(err => {
                showToast("LOGIN FAILED: " + err.message);
            });
    },
   
    handleEmailSignUp() {
        const email = document.getElementById('auth-email-field').value.trim();
        const pass = document.getElementById('auth-pass-field').value;
        if (!email || pass.length < 6) {
            showToast("EMAIL REQUIRED & PASSWORD MIN 6 CHARACTERS.");
            return;
        }
       
        showToast("PROVISIONING CHESS ACCOUNT...");
        firebase.auth().createUserWithEmailAndPassword(email, pass)
            .then(res => {
                showToast("ACCOUNT COMMISSIONED SUCCESSFULLY!");
                const overlay = document.getElementById('ftech-auth-overlay');
                if (overlay) overlay.remove();
            })
            .catch(err => {
                showToast("SIGNUP FAILED: " + err.message);
            });
    },
   
    handlePasswordRecovery() {
        const email = document.getElementById('auth-email-field').value.trim();
        if (!email) {
            showToast("ENTER EMAIL TO RECEIVE RECOVERY LINK.");
            return;
        }
        showToast("TRANSMITTING RECOVERY EMAIL...");
        firebase.auth().sendPasswordResetEmail(email)
            .then(() => showToast("RECOVERY EMAIL FILED SUCCESS. CHECK INBOX!"))
            .catch(err => showToast("FAILED: " + err.message));
    },
   
    // Custom match routes
    startComputerMatch() {
        this.currentGameMode = 'computer';
        localPlayMode = true; // Block network listener queues
        myPlayerColor = 'w';  // Player remains White, Robot responds as Black
       
        document.getElementById('room-code-display-box').classList.add('hidden-info');
        document.getElementById('opponent-name').innerText = `BOT - STOCKFISH AI (${this.computerDifficulty.toUpperCase()})`;
        document.getElementById('opponent-status').innerText = "CALCULATING TACTICS ONBOARD";
        const v2DisplayName = this.formatDisplayName(this.account.username);
        document.getElementById('player-name').innerText = `${v2DisplayName.toUpperCase()} (YOU)`;
        document.getElementById('player-status').innerText = `LEVEL ${this.account.level} &bull; ${this.account.title}`;
       
        transitionScreen('lobby', 'game-screen');
       
        activeEngine.reset();
        syncPiecesWithEngineState();
        startMatch();
    },
   
    ensureSeasonFields(targetAccount) {
        const a = targetAccount || this.account;
        if (!a) return a;
        if (!Number.isInteger(a.currentSeason) || a.currentSeason < 1) {
            a.currentSeason = 1;
        }
        if (!Array.isArray(a.seasonHistory)) {
            a.seasonHistory = [];
        }
        const curRp = Math.max(0, Number(a.rp) || 0);
        if (typeof a.seasonPeakRp !== 'number' || Number.isNaN(a.seasonPeakRp) || curRp > a.seasonPeakRp) {
            a.seasonPeakRp = curRp;
        }
        if (typeof a.seasonMatches !== 'number' || Number.isNaN(a.seasonMatches)) {
            a.seasonMatches = Math.max(0, Number(a.matches) || 0);
        }
        if (typeof a.seasonWins !== 'number' || Number.isNaN(a.seasonWins)) {
            a.seasonWins = Math.max(0, Number(a.wins) || 0);
        }
        return a;
    },

    computeSeasonSoftResetRp(currentRp) {
        const rp = Math.max(0, Math.floor(Number(currentRp) || 0));
        if (rp <= 100) return rp;
        if (rp >= 2100) return 1100; // Legend -> Queen I
        if (rp >= 1700) return 900;  // Grandmaster -> Rook III
        if (rp >= 1400) return 750;  // King -> Rook II
        if (rp >= 1100) return 600;  // Queen -> Rook I
        if (rp >= 700)  return 400;  // Rook -> Bishop I
        if (rp >= 400)  return 220;  // Bishop -> Knight I
        if (rp >= 200)  return 100;  // Knight -> Pawn II
        return Math.max(50, Math.floor(rp * 0.7));
    },

    trackSeasonProgress(newRp, outcomeStatus) {
        this.ensureSeasonFields();
        const rpVal = Math.max(0, Number(newRp) || 0);
        if (rpVal > this.account.seasonPeakRp) {
            this.account.seasonPeakRp = rpVal;
        }
        if (outcomeStatus === 'win' || outcomeStatus === 'loss' || outcomeStatus === 'draw') {
            this.account.seasonMatches = (this.account.seasonMatches || 0) + 1;
            if (outcomeStatus === 'win') {
                this.account.seasonWins = (this.account.seasonWins || 0) + 1;
            }
        }
    },

    archiveAndAdvanceSeason(endDateStr) {
        this.ensureSeasonFields();
        const today = endDateStr || this.getServerDateString();
        const finishingSeason = this.account.currentSeason || 1;
        const finalRp = Math.max(0, Number(this.account.rp) || 0);
        const peakRp = Math.max(finalRp, Number(this.account.seasonPeakRp) || 0);
        const details = this.getRankDetails(peakRp);
        const rankGroup = details.rankGroup || details.rankName || 'Pawn';
        const rankId = (details.rankId || rankGroup || 'pawn').toLowerCase();
        const peakRankLabel = (details.fullLabel || `${details.rankName || 'Pawn'} ${details.subTier || 'I'}`).trim();
        const isHighTier = ['Queen', 'King', 'Grandmaster', 'Legend'].includes(rankGroup);
        const tierBand = (rankId === 'legend' || rankId === 'grandmaster')
            ? 'mythic'
            : (isHighTier ? 'prestige' : 'standard');

        const resetToRp = this.computeSeasonSoftResetRp(finalRp);
        const record = {
            seasonNumber: finishingSeason,
            seasonCode: `S${finishingSeason}`,
            peakRp,
            finalRp,
            resetToRp,
            rpDelta: resetToRp - finalRp,
            peakRankId: rankId,
            peakRankGroup: rankGroup,
            peakRankLabel,
            isHighTier,
            tierBand,
            matches: Math.max(0, Number(this.account.seasonMatches) || 0),
            wins: Math.max(0, Number(this.account.seasonWins) || 0),
            endedDate: today
        };

        const idx = this.account.seasonHistory.findIndex(e => e && e.seasonNumber === finishingSeason);
        if (idx >= 0) {
            this.account.seasonHistory[idx] = record;
        } else {
            this.account.seasonHistory.push(record);
        }
        this.account.seasonHistory.sort((a, b) => (a.seasonNumber || 0) - (b.seasonNumber || 0));

        this.account.rp = resetToRp;
        this.account.currentSeason = finishingSeason + 1;
        this.account.seasonPeakRp = resetToRp;
        this.account.seasonMatches = 0;
        this.account.seasonWins = 0;
        this.account.claimedRankRewards = [];
        this.account.seasonStartDate = today;
        this.saveData();

        if (this.sessionActive && this.account.uid && typeof FirestoreDB !== 'undefined') {
            FirestoreDB.updateUser(this.account.uid, {
                rp: this.account.rp,
                currentSeason: this.account.currentSeason,
                seasonPeakRp: this.account.seasonPeakRp,
                seasonMatches: 0,
                seasonWins: 0,
                seasonHistory: this.account.seasonHistory,
                claimedRankRewards: [],
                seasonStartDate: today
            });
        }

        return {
            archivedRecord: record,
            newSeason: this.account.currentSeason,
            oldRp: finalRp,
            newRp: resetToRp
        };
    },

    getSeasonLegacyView() {
        this.ensureSeasonFields();
        const curSeason = this.account.currentSeason || 1;
        const activePeakRp = Math.max(Number(this.account.rp) || 0, Number(this.account.seasonPeakRp) || 0);
        const activeDetails = this.getRankDetails(activePeakRp);
        const activeGroup = activeDetails.rankGroup || activeDetails.rankName || 'Pawn';
        const activeRankId = (activeDetails.rankId || activeGroup || 'pawn').toLowerCase();
        const activeHigh = ['Queen', 'King', 'Grandmaster', 'Legend'].includes(activeGroup);

        const activeBadge = {
            seasonNumber: curSeason,
            seasonCode: `S${curSeason}`,
            isLive: true,
            peakRp: activePeakRp,
            finalRp: Math.max(0, Number(this.account.rp) || 0),
            resetToRp: null,
            peakRankId: activeRankId,
            peakRankGroup: activeGroup,
            peakRankLabel: (activeDetails.fullLabel || `${activeDetails.rankName || 'Pawn'} ${activeDetails.subTier || 'I'}`).trim(),
            isHighTier: activeHigh,
            tierBand: (activeRankId === 'legend' || activeRankId === 'grandmaster')
                ? 'mythic'
                : (activeHigh ? 'prestige' : 'standard'),
            matches: Math.max(0, Number(this.account.seasonMatches) || 0),
            wins: Math.max(0, Number(this.account.seasonWins) || 0),
            endedDate: ''
        };

        const pastBadges = (this.account.seasonHistory || [])
            .filter(item => item && typeof item.seasonNumber === 'number')
            .slice()
            .sort((a, b) => a.seasonNumber - b.seasonNumber)
            .map(item => ({
                ...item,
                seasonCode: item.seasonCode || `S${item.seasonNumber}`,
                isLive: false,
                isHighTier: typeof item.isHighTier === 'boolean'
                    ? item.isHighTier
                    : ['Queen', 'King', 'Grandmaster', 'Legend'].includes(item.peakRankGroup)
            }));

        return {
            currentSeason: curSeason,
            currentSeasonCode: `S${curSeason}`,
            activeBadge,
            pastBadges,
            allBadges: [...pastBadges, activeBadge],
            prestigeCount: pastBadges.filter(b => b.isHighTier).length,
            totalCompletedSeasons: pastBadges.length
        };
    },

    checkSeasonReset() {
        const SEASON_DAYS = 60;
        const today = this.getServerDateString();
        this.ensureSeasonFields();
        if (!this.account.seasonStartDate) {
            this.account.seasonStartDate = today;
            return;
        }
        const start = new Date(this.account.seasonStartDate + 'T12:00:00');
        const now = new Date(today + 'T12:00:00');
        const daysElapsed = Math.floor((now - start) / (24 * 60 * 60 * 1000));
        if (daysElapsed >= SEASON_DAYS) {
            const transition = this.archiveAndAdvanceSeason(today);
            if (typeof showToast === 'function') {
                showToast(`SEASON ${transition.newSeason} LIVE! ${transition.archivedRecord.seasonCode} Badge (${transition.archivedRecord.peakRankLabel}) saved • RP ${transition.oldRp} → ${transition.newRp}`);
            }
        }
    },

    deductEntryFee(tierKey) {
        const tier = this.ENTRY_FEE_TIERS[tierKey] || this.ENTRY_FEE_TIERS.none;
        if (tier.fee <= 0) return true;
        if (this.account.coins < tier.fee) {
            if (typeof showToast === 'function') showToast(`INSUFFICIENT COINS. NEED 🪙 ${tier.fee}`);
            return false;
        }
        this.account.coins -= tier.fee;
        this.saveData();
        return true;
    },

    payoutEntryFeeWinner(tierKey) {
        const tier = this.ENTRY_FEE_TIERS[tierKey] || this.ENTRY_FEE_TIERS.none;
        if (tier.payout > 0) {
            this.account.coins += tier.payout;
        }
    },

    getAdaptiveBotProfile(rp) {
        const names = ['ShadowKnight', 'IronBishop', 'CyberRook', 'NeonQueen', 'PhantomKing', 'VoidMaster'];
        const rank = this.getRankDetails(rp || this.account.rp);
        return {
            username: names[Math.floor(Math.random() * names.length)] + Math.floor(Math.random() * 90 + 10),
            rp: Math.max(0, (rp || this.account.rp) + Math.floor(Math.random() * 40 - 20)),
            rankLabel: rank.fullLabel,
            isBot: true
        };
    },

    startPlayOnlineLobby() {
        this.currentGameMode = 'play_online';
        window.moveAssistEnabled = true;
        if (typeof openPlayOnlineMatchmakingModal === 'function') {
            openPlayOnlineMatchmakingModal();
            return;
        }
        this.runPlayOnlineMatchmaking();
    },

    _matchmakingCancelled: false,

    async runPlayOnlineMatchmaking() {
        this._matchmakingCancelled = false;
        showToast('SEARCHING CASUAL PLAYERS WORLDWIDE...');
        const uid = this.account.uid;
        const timeoutMs = 6000;
        let matched = false;
        let opponentInfo = null;

        if (this.sessionActive && typeof FirestoreDB !== 'undefined' && FirestoreDB.db) {
            await FirestoreDB.joinMatchmakingQueue(uid, {
                playerId: this.account.playerId,
                username: this.account.username,
                rp: this.account.rp
            }, 'casual');
            const start = Date.now();
            while (Date.now() - start < timeoutMs && !matched && !this._matchmakingCancelled) {
                const opponent = await FirestoreDB.findCasualOpponent(uid);
                if (opponent) {
                    matched = true;
                    opponentInfo = opponent;
                    await FirestoreDB.leaveMatchmakingQueue(uid);
                    showToast(`MATCH FOUND: ${opponent.username.toUpperCase()}!`);
                    break;
                }
                await new Promise(r => setTimeout(r, 1000));
            }
            await FirestoreDB.leaveMatchmakingQueue(uid);
        } else {
            const start = Date.now();
            while (Date.now() - start < 2400 && !this._matchmakingCancelled) {
                await new Promise(r => setTimeout(r, 400));
            }
        }

        if (this._matchmakingCancelled) {
            return;
        }

        if (matched && opponentInfo) {
            const oppProfile = opponentInfo.opponent || opponentInfo;
            this.matchOpponentInfo = { ...oppProfile, roomCode: opponentInfo.roomCode || null, isBot: false };
            this.launchOnlineMatchUI(
                oppProfile.username || 'Challenger',
                oppProfile.rp || 0,
                false,
                opponentInfo.roomCode || null,
                opponentInfo.color || 'w'
            );
        } else {
            showToast('CASUAL BOT OPPONENT DEPLOYED.');
            const bot = this.getAdaptiveBotProfile(this.account.rp);
            bot.isBot = true;
            this.matchOpponentInfo = bot;
            this.computerDifficulty = 'medium';
            this.launchCasualBotMatch(bot);
        }
    },

    launchOnlineMatchUI(oppName, oppRp, isBot, roomCode = null, assignedColor = 'w') {
        window.moveAssistEnabled = true;
        if (roomCode && !isBot && typeof networkSync !== 'undefined' && networkSync) {
            localPlayMode = false;
            myPlayerColor = assignedColor === 'b' ? 'b' : 'w';
            networkSync.roomCode = roomCode;
            networkSync.myColor = myPlayerColor;
            networkSync.isMultiplayerActive = true;
            if (networkSync.isConnected && networkSync.db) {
                networkSync.listenToRoom();
            }
        } else {
            localPlayMode = true;
            myPlayerColor = 'w';
        }
        if (typeof closeQuickMatchRadar === 'function') closeQuickMatchRadar();
        if (typeof transitionScreenV3 === 'function') transitionScreenV3('game-screen');
        if (typeof updateMatchPlayerNames === 'function') {
            updateMatchPlayerNames(oppName, oppRp, isBot);
        }
        if (activeEngine) activeEngine.reset();
        if (typeof syncPiecesWithEngineState === 'function') syncPiecesWithEngineState();
        if (typeof startMatch === 'function') startMatch();
    },

    launchCasualBotMatch(bot) {
        window.moveAssistEnabled = true;
        localPlayMode = true;
        myPlayerColor = 'w';
        if (typeof closeQuickMatchRadar === 'function') closeQuickMatchRadar();
        if (typeof transitionScreenV3 === 'function') transitionScreenV3('game-screen');
        if (typeof updateMatchPlayerNames === 'function') {
            updateMatchPlayerNames(bot.username, bot.rp, true);
        }
        this.currentGameMode = 'play_online';
        if (activeEngine) activeEngine.reset();
        if (typeof syncPiecesWithEngineState === 'function') syncPiecesWithEngineState();
        if (typeof startMatch === 'function') startMatch();
    },

    startRankedLobby() {
        if (typeof clearPrivateRoomState === 'function') clearPrivateRoomState();
        if (this.isRankedBanned && this.isRankedBanned()) {
            const banStr = this.getRankedBanRemainingString ? this.getRankedBanRemainingString() : 'Active Ban';
            showToast(`ACCESS REJECTED: BANNED FOR ${banStr.toUpperCase()}`);
            return;
        }
        this.currentGameMode = 'ranked';
        window.moveAssistEnabled = true;
        if (typeof openRankedMatchmakingModal === 'function') {
            openRankedMatchmakingModal();
            return;
        }
        this.runSmartRankedMatchmaking();
    },

    async runSmartRankedMatchmaking() {
        this._matchmakingCancelled = false;
        showToast('SEARCHING COMPETITIVE PLAYERS...');
        window.moveAssistEnabled = true;
        const uid = this.account.uid;
        const rp = this.account.rp || 0;
        const timeoutMs = 6000;
        let matched = false;
        let opponentInfo = null;

        if (this.sessionActive && typeof FirestoreDB !== 'undefined' && FirestoreDB.db) {
            await FirestoreDB.joinMatchmakingQueue(uid, {
                playerId: this.account.playerId,
                username: this.account.username,
                rp
            }, 'ranked');
            const start = Date.now();
            while (Date.now() - start < timeoutMs && !matched && !this._matchmakingCancelled) {
                const opponent = await FirestoreDB.findRankedOpponent(uid, rp, 150);
                if (opponent) {
                    matched = true;
                    opponentInfo = opponent;
                    await FirestoreDB.leaveMatchmakingQueue(uid);
                    showToast(`MATCH FOUND: ${opponent.username.toUpperCase()}!`);
                    break;
                }
                await new Promise(r => setTimeout(r, 1000));
            }
            await FirestoreDB.leaveMatchmakingQueue(uid);
        } else {
            const start = Date.now();
            while (Date.now() - start < 2400 && !this._matchmakingCancelled) {
                await new Promise(r => setTimeout(r, 400));
            }
        }

        if (this._matchmakingCancelled) {
            return;
        }

        if (typeof closeQuickMatchRadar === 'function') closeQuickMatchRadar();

        if (matched && opponentInfo) {
            const oppProfile = opponentInfo.opponent || opponentInfo;
            const assignedRoom = opponentInfo.roomCode || null;
            const assignedColor = opponentInfo.color || 'w';
            this.matchOpponentInfo = { ...oppProfile, roomCode: assignedRoom, isBot: false };
            if (assignedRoom && typeof networkSync !== 'undefined' && networkSync) {
                localPlayMode = false;
                myPlayerColor = assignedColor === 'b' ? 'b' : 'w';
                networkSync.roomCode = assignedRoom;
                networkSync.myColor = myPlayerColor;
                networkSync.isMultiplayerActive = true;
                if (networkSync.isConnected && networkSync.db) {
                    networkSync.listenToRoom();
                }
            } else {
                localPlayMode = true;
                myPlayerColor = 'w';
            }
            window.moveAssistEnabled = true;
            if (typeof transitionScreenV3 === 'function') transitionScreenV3('game-screen');
            if (typeof updateMatchPlayerNames === 'function') {
                updateMatchPlayerNames(oppProfile.username || 'Challenger', oppProfile.rp || rp, false);
            }
            if (activeEngine) activeEngine.reset();
            if (typeof syncPiecesWithEngineState === 'function') syncPiecesWithEngineState();
            if (typeof startMatch === 'function') startMatch();
            return;
        }

        showToast('ADAPTIVE COMPETITOR ENGAGED.');
        const bot = this.getAdaptiveBotProfile(rp);
        bot.isBot = true;
        this.matchOpponentInfo = bot;
        this.computerDifficulty = rp >= 2100 ? 'grandmaster' : rp >= 1400 ? 'master' : rp >= 800 ? 'hard' : rp >= 350 ? 'medium' : 'easy';
        localPlayMode = true;
        myPlayerColor = 'w';
        window.moveAssistEnabled = true;
        if (typeof transitionScreenV3 === 'function') transitionScreenV3('game-screen');
        if (typeof updateMatchPlayerNames === 'function') {
            updateMatchPlayerNames(bot.username, bot.rp, true);
        }
        if (typeof closeVSComputerMenu === 'function') closeVSComputerMenu();
        if (activeEngine) activeEngine.reset();
        if (typeof syncPiecesWithEngineState === 'function') syncPiecesWithEngineState();
        if (typeof startMatch === 'function') startMatch();
    },
   
    inviteFriendRoom(friendName) {
        // Invite Friend -> Set Room code and show code block instantly inside UI
        showToast(`INVITING ${friendName.toUpperCase()} TO DUEL BOARD...`);
        const code = createRoom(); // host room
        if (code) {
            showToast(`ROOM COMMISSIONED. CODE: ${code}. SEND LINK`);
            this.currentGameMode = 'friend';
        }
    }
};

// -----------------------------------------------------
// MODULAR MINIMAX ALPHA-BETA CHESS AI FOR "VS COMPUTER"
// -----------------------------------------------------
const ChessAI = {
    PAWN_PST: [
        [  0,   0,   0,   0,   0,   0,   0,   0],
        [ 50,  50,  50,  50,  50,  50,  50,  50],
        [ 10,  10,  20,  30,  30,  20,  10,  10],
        [  5,   5,  10,  25,  25,  10,   5,   5],
        [  0,   0,   0,  20,  20,   0,   0,   0],
        [  5,  -5, -10,   0,   0, -10,  -5,   5],
        [  5,  10,  10, -20, -20,  10,  10,   5],
        [  0,   0,   0,   0,   0,   0,   0,   0]
    ],
    KNIGHT_PST: [
        [-50, -40, -30, -30, -30, -30, -40, -50],
        [-40, -20,   0,   0,   0,   0, -20, -40],
        [-30,   0,  10,  15,  15,  10,   0, -30],
        [-30,   5,  15,  20,  20,  15,   5, -30],
        [-30,   0,  15,  20,  20,  15,   0, -30],
        [-30,   5,  10,  15,  15,  10,   5, -30],
        [-40, -20,   0,   5,   5,   0, -20, -40],
        [-50, -40, -30, -30, -30, -30, -40, -50]
    ],
    BISHOP_PST: [
        [-20, -10, -10, -10, -10, -10, -10, -20],
        [-10,   0,   0,   0,   0,   0,   0, -10],
        [-10,   0,   5,  10,  10,   5,   0, -10],
        [-10,   5,   5,  10,  10,   5,   5, -10],
        [-10,   0,  10,  10,  10,  10,   0, -10],
        [-10,  10,  10,  10,  10,  10,  10, -10],
        [-10,   5,   0,   0,   0,   0,   5, -10],
        [-20, -10, -10, -10, -10, -10, -10, -20]
    ],
    ROOK_PST: [
        [  0,   0,   0,   0,   0,   0,   0,   0],
        [  5,  10,  10,  10,  10,  10,  10,   5],
        [ -5,   0,   0,   0,   0,   0,   0,  -5],
        [ -5,   0,   0,   0,   0,   0,   0,  -5],
        [ -5,   0,   0,   0,   0,   0,   0,  -5],
        [ -5,   0,   0,   0,   0,   0,   0,  -5],
        [ -5,   0,   0,   0,   0,   0,   0,  -5],
        [  0,   0,   0,   5,   5,   0,   0,   0]
    ],
    QUEEN_PST: [
        [-20, -10, -10,  -5,  -5, -10, -10, -20],
        [-10,   0,   0,   0,   0,   0,   0, -10],
        [-10,   0,   5,   5,   5,   5,   0, -10],
        [ -5,   0,   5,   5,   5,   5,   0,  -5],
        [  0,   0,   5,   5,   5,   5,   0,  -5],
        [-10,   5,   5,   5,   5,   5,   0, -10],
        [-10,   0,   5,   0,   0,   5,   0, -10],
        [-20, -10, -10,  -5,  -5, -10, -10, -20]
    ],
    KING_PST: [
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-20, -30, -30, -40, -40, -30, -30, -20],
        [-10, -20, -20, -20, -20, -20, -20, -10],
        [ 20,  20,   0,   0,   0,   0,  20,  20],
        [ 20,  30,  10,   0,   0,  10,  30,  20]
    ],

    // Material definitions evaluation
    getPieceValue(type) {
        switch(type) {
            case 'p': return 100;
            case 'n': return 320;
            case 'b': return 330;
            case 'r': return 500;
            case 'q': return 900;
            case 'k': return 20000;
            default: return 0;
        }
    },

    evaluateBoard(board) {
        let score = 0;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = board[r][c];
                if (piece) {
                    let val = this.getPieceValue(piece.type);
                   
                    // PST additives based on piece positioning mapping
                    let table = null;
                    if (piece.type === 'p') table = this.PAWN_PST;
                    else if (piece.type === 'n') table = this.KNIGHT_PST;
                    else if (piece.type === 'b') table = this.BISHOP_PST;
                    else if (piece.type === 'r') table = this.ROOK_PST;
                    else if (piece.type === 'q') table = this.QUEEN_PST;
                    else if (piece.type === 'k') table = this.KING_PST;
                   
                    if (table) {
                        let tableVal = piece.color === 'w' ? table[r][c] : table[7-r][c];
                        val += tableVal;
                    }
                   
                    if (piece.color === 'w') {
                        score += val;
                    } else {
                        score -= val;
                    }
                }
            }
        }
        return score;
    },

    // MiniMax Recursive alpha-beta engine
    minimax(engine, depth, alpha, beta, isMaximizing) {
        if (depth === 0 || engine.gameState !== 'active') {
            return { score: this.evaluateBoard(engine.board) };
        }

        const turnColor = engine.turn;
        const allMoves = [];
       
        // Find compiling valid lists
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = engine.getPieceAt(r, c);
                if (piece && piece.color === turnColor) {
                    const valids = engine.getValidMoves(r, c);
                    for (const move of valids) {
                        allMoves.push({
                            from: { row: r, col: c },
                            to: { row: move.row, col: move.col },
                            isDouble: move.isDoublePush,
                            isEP: move.isENPassant
                        });
                    }
                }
            }
        }

        // Capture terminal nodes
        if (allMoves.length === 0) {
            if (engine.isKingInCheck(turnColor)) {
                return { score: isMaximizing ? (-25000 - depth * 100) : (25000 + depth * 100) }; // Faster checkmate preferred
            }
            return { score: 0 }; // Stalemate
        }

        // Basic move ordering: Prioritize Captures to accelerate Alpha-Beta pruning!
        allMoves.sort((x, y) => {
            const destX = engine.getPieceAt(x.to.row, x.to.col);
            const destY = engine.getPieceAt(y.to.row, y.to.col);
            let scoreX = destX ? this.getPieceValue(destX.type) : 0;
            let scoreY = destY ? this.getPieceValue(destY.type) : 0;
            return scoreY - scoreX;
        });

        let bestMove = null;
        if (!this._enginePool) this._enginePool = {};
        let simulatedEngine = this._enginePool[depth];
        if (!simulatedEngine) {
            simulatedEngine = new ChessEngine();
            this._enginePool[depth] = simulatedEngine;
        }

        if (isMaximizing) {
            let maxScore = -Infinity;
            for (const move of allMoves) {
                // Simulate action directly using depth-pooled engine & fast struct clone
                simulatedEngine.board = simulatedEngine.cloneBoard(engine.board);
                simulatedEngine.turn = engine.turn;
                simulatedEngine.castlingRights = {
                    w: { k: engine.castlingRights.w.k, q: engine.castlingRights.w.q },
                    b: { k: engine.castlingRights.b.k, q: engine.castlingRights.b.q }
                };
                simulatedEngine.enPassantSquare = engine.enPassantSquare
                    ? { row: engine.enPassantSquare.row, col: engine.enPassantSquare.col }
                    : null;
                simulatedEngine.halfMoveClock = engine.halfMoveClock || 0;
                simulatedEngine.fullMoveNumber = engine.fullMoveNumber || 1;
                simulatedEngine.moveHistory = [];
                simulatedEngine.positionCounts = {};
                simulatedEngine.gameState = 'active';

                simulatedEngine.move(move.from.row, move.from.col, move.to.row, move.to.col);
               
                const res = this.minimax(simulatedEngine, depth - 1, alpha, beta, false);
                if (res.score > maxScore) {
                    maxScore = res.score;
                    bestMove = move;
                }
                alpha = Math.max(alpha, maxScore);
                if (beta <= alpha) break; // Pruning
            }
            return { score: maxScore, move: bestMove };
        } else {
            let minScore = Infinity;
            for (const move of allMoves) {
                simulatedEngine.board = simulatedEngine.cloneBoard(engine.board);
                simulatedEngine.turn = engine.turn;
                simulatedEngine.castlingRights = {
                    w: { k: engine.castlingRights.w.k, q: engine.castlingRights.w.q },
                    b: { k: engine.castlingRights.b.k, q: engine.castlingRights.b.q }
                };
                simulatedEngine.enPassantSquare = engine.enPassantSquare
                    ? { row: engine.enPassantSquare.row, col: engine.enPassantSquare.col }
                    : null;
                simulatedEngine.halfMoveClock = engine.halfMoveClock || 0;
                simulatedEngine.fullMoveNumber = engine.fullMoveNumber || 1;
                simulatedEngine.moveHistory = [];
                simulatedEngine.positionCounts = {};
                simulatedEngine.gameState = 'active';

                simulatedEngine.move(move.from.row, move.from.col, move.to.row, move.to.col);
               
                const res = this.minimax(simulatedEngine, depth - 1, alpha, beta, true);
                if (res.score < minScore) {
                    minScore = res.score;
                    bestMove = move;
                }
                beta = Math.min(beta, minScore);
                if (beta <= alpha) break; // Pruning
            }
            return { score: minScore, move: bestMove };
        }
    },

    computeMove(engine, difficulty) {
        const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const turnColor = engine.turn;
        const allMoves = [];
       
        // Find compiling valid lists
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = engine.getPieceAt(r, c);
                if (piece && piece.color === turnColor) {
                    const valids = engine.getValidMoves(r, c);
                    for (const move of valids) {
                        allMoves.push({
                            from: { row: r, col: c },
                            to: { row: move.row, col: move.col }
                        });
                    }
                }
            }
        }

        if (allMoves.length === 0) return null;

        let chosenMove = null;
        const diff = String(difficulty || 'medium').trim().toLowerCase();
        // Difficulty calibration limits depth search
        if (diff === 'easy') {
            if (Math.random() < 0.75) {
                chosenMove = allMoves[Math.floor(Math.random() * allMoves.length)];
            } else {
                const res = this.minimax(engine, 1, -Infinity, Infinity, turnColor === 'w');
                chosenMove = res.move || allMoves[Math.floor(Math.random() * allMoves.length)];
            }
        } else if (diff === 'medium') {
            if (Math.random() < 0.3) {
                chosenMove = allMoves[Math.floor(Math.random() * allMoves.length)];
            } else {
                const res = this.minimax(engine, 1, -Infinity, Infinity, turnColor === 'w');
                chosenMove = res.move || allMoves[Math.floor(Math.random() * allMoves.length)];
            }
        } else if (diff === 'hard') {
            const res = this.minimax(engine, 2, -Infinity, Infinity, turnColor === 'w');
            chosenMove = res.move || allMoves[Math.floor(Math.random() * allMoves.length)];
        } else if (diff === 'master') {
            const res = this.minimax(engine, 3, -Infinity, Infinity, turnColor === 'w');
            chosenMove = res.move || allMoves[Math.floor(Math.random() * allMoves.length)];
        } else {
            const depth = allMoves.length < 15 ? 3 : 2;
            const res = this.minimax(engine, depth, -Infinity, Infinity, turnColor === 'w');
            chosenMove = res.move || allMoves[Math.floor(Math.random() * allMoves.length)];
        }

        const dt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
        if (typeof window !== 'undefined' && window.MeerashPerfProfiler) {
            window.MeerashPerfProfiler.recordAICompute(dt, false);
        }
        return chosenMove;
    },

    _ensureWorker() {
        if (this._aiWorker !== undefined) return this._aiWorker;
        if (typeof window === 'undefined' || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof ChessEngine === 'undefined') {
            this._aiWorker = null;
            return null;
        }
        try {
            const workerSrc = `
                ${ChessEngine.toString()}
                const ChessAI = {
                    PAWN_PST: ${JSON.stringify(this.PAWN_PST)},
                    KNIGHT_PST: ${JSON.stringify(this.KNIGHT_PST)},
                    BISHOP_PST: ${JSON.stringify(this.BISHOP_PST)},
                    ROOK_PST: ${JSON.stringify(this.ROOK_PST)},
                    QUEEN_PST: ${JSON.stringify(this.QUEEN_PST)},
                    KING_PST: ${JSON.stringify(this.KING_PST)},
                    ${this.getPieceValue.toString()},
                    ${this.evaluateBoard.toString()},
                    ${this.minimax.toString()},
                    ${this.computeMove.toString()}
                };
                self.onmessage = function(e) {
                    const { id, state, difficulty } = e.data;
                    try {
                        const eng = new ChessEngine();
                        eng.board = state.board;
                        eng.turn = state.turn;
                        eng.castlingRights = state.castlingRights;
                        eng.enPassantSquare = state.enPassantSquare;
                        eng.halfMoveClock = state.halfMoveClock || 0;
                        eng.fullMoveNumber = state.fullMoveNumber || 1;
                        eng.gameState = state.gameState || 'active';
                        const move = ChessAI.computeMove(eng, difficulty);
                        self.postMessage({ id, move });
                    } catch (err) {
                        self.postMessage({ id, move: null, error: err && err.message });
                    }
                };
            `;
            const blob = new Blob([workerSrc], { type: 'application/javascript' });
            const url = URL.createObjectURL(blob);
            const worker = new Worker(url);
            this._pendingCallbacks = new Map();
            this._reqSeq = 0;
            worker.onmessage = (e) => {
                const { id, move } = e.data || {};
                const cb = this._pendingCallbacks.get(id);
                if (cb) {
                    this._pendingCallbacks.delete(id);
                    cb(move);
                }
            };
            worker.onerror = () => {
                this._aiWorker = null;
            };
            this._aiWorker = worker;
            return worker;
        } catch (e) {
            this._aiWorker = null;
            return null;
        }
    },

    computeMoveAsync(engine, difficulty) {
        const tMainStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const worker = this._ensureWorker();
        if (!worker) {
            return Promise.resolve(this.computeMove(engine, difficulty));
        }
        return new Promise((resolve) => {
            const id = ++this._reqSeq;
            const timeout = setTimeout(() => {
                if (this._pendingCallbacks.has(id)) {
                    this._pendingCallbacks.delete(id);
                    resolve(this.computeMove(engine, difficulty));
                }
            }, 2500);
            this._pendingCallbacks.set(id, (move) => {
                clearTimeout(timeout);
                if (move) {
                    resolve(move);
                } else {
                    resolve(this.computeMove(engine, difficulty));
                }
            });
            worker.postMessage({
                id,
                difficulty,
                state: {
                    board: engine.cloneBoard(engine.board),
                    turn: engine.turn,
                    castlingRights: {
                        w: { k: engine.castlingRights.w.k, q: engine.castlingRights.w.q },
                        b: { k: engine.castlingRights.b.k, q: engine.castlingRights.b.q }
                    },
                    enPassantSquare: engine.enPassantSquare,
                    halfMoveClock: engine.halfMoveClock,
                    fullMoveNumber: engine.fullMoveNumber,
                    gameState: engine.gameState
                }
            });
            const mainThreadDispatchMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - tMainStart;
            if (typeof window !== 'undefined' && window.MeerashPerfProfiler) {
                window.MeerashPerfProfiler.recordAICompute(mainThreadDispatchMs, true);
            }
        });
    }
};

// ============================================================================
// HIGH-POLYGON 3D PIECE MODELS ENGINE (ALL 6 PIECES: PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING • TIERS 0–5)
// ============================================================================
window.PAWN_3D_MODELS_CATALOG = FtechSystem.catalog.pawnModels;
window.PIECE_3D_MODELS_CATALOG = FtechSystem.catalog.pieceModels;

function _normalizePieceTypeKey(pieceType) {
    const raw = String(pieceType || 'pawn').toLowerCase().trim();
    const map = {
        p: 'pawn', pawn: 'pawn', avatar_pawn: 'pawn',
        n: 'knight', knight: 'knight', avatar_knight: 'knight',
        b: 'bishop', bishop: 'bishop', avatar_bishop: 'bishop',
        r: 'rook', rook: 'rook', avatar_rook: 'rook',
        q: 'queen', queen: 'queen', avatar_queen: 'queen',
        k: 'king', king: 'king', avatar_king: 'king',
        gm: 'grandmaster', grandmaster: 'grandmaster', avatar_grandmaster: 'grandmaster',
        legend: 'legend', avatar_legend: 'legend'
    };
    return map[raw] || 'pawn';
}
window.normalizeChessPieceTypeKey = _normalizePieceTypeKey;

window.getPieceModelsCatalogForType = function (pieceType) {
    const key = _normalizePieceTypeKey(pieceType);
    if (window.FtechSystem && window.FtechSystem.catalog && window.FtechSystem.catalog.pieceModels && Array.isArray(window.FtechSystem.catalog.pieceModels[key])) {
        return window.FtechSystem.catalog.pieceModels[key];
    }
    if (window.PIECE_3D_MODELS_CATALOG && Array.isArray(window.PIECE_3D_MODELS_CATALOG[key])) {
        return window.PIECE_3D_MODELS_CATALOG[key];
    }
    return window.PAWN_3D_MODELS_CATALOG || [];
};

window.getEquippedPieceModelId = function (pieceType) {
    const key = _normalizePieceTypeKey(pieceType);
    const acc = (window.FtechSystem && window.FtechSystem.account) || {};
    if (acc.equippedPieceModels && acc.equippedPieceModels[key]) {
        return acc.equippedPieceModels[key];
    }
    if (key === 'pawn' && acc.equippedPawnModel) {
        return acc.equippedPawnModel;
    }
    return `${key}_model_default`;
};

const SKIN_STRUCTURE_TIER_MAP = {
    'skin_default': 0,
    'skin_obsidian': 1,
    'skin_emerald_jade': 2,
    'skin_sapphire_ice': 2,
    'skin_blue': 2,
    'skin_royal_gold': 3,
    'skin_amethyst_valkyrie': 4,
    'skin_neon': 4,
    'skin_blood_dragon': 4,
    'skin_celestial_titan': 5
};
window.SKIN_STRUCTURE_TIER_MAP = SKIN_STRUCTURE_TIER_MAP;

window.getEquippedPieceTier = function (pieceType) {
    const key = _normalizePieceTypeKey(pieceType);
    const id = window.getEquippedPieceModelId(key);
    const list = window.getPieceModelsCatalogForType(key);
    const found = (list || []).find(m => m.id === id);
    let explicitTier = 0;
    if (found && typeof found.tier === 'number') {
        explicitTier = found.tier;
    } else {
        const match = /_model_(\d+)$/.exec(id || '');
        explicitTier = match ? Number(match[1]) : 0;
    }
    if (explicitTier > 0) return explicitTier;

    // If a unified 3D Skin is claimed & equipped (and not 'skin_default'), apply its 3D structure tier across all 6 pieces!
    const acc = (window.FtechSystem && window.FtechSystem.account) || {};
    const activeSkin = acc.equippedSkin || acc.skin || 'skin_default';
    if (activeSkin && activeSkin !== 'skin_default' && SKIN_STRUCTURE_TIER_MAP[activeSkin]) {
        return SKIN_STRUCTURE_TIER_MAP[activeSkin];
    }
    return 0;
};

window.getEquippedPawnModelId = function () {
    return window.getEquippedPieceModelId('pawn');
};

window.getEquippedPawnTier = function () {
    return window.getEquippedPieceTier('pawn');
};

const _customPawnGeoCache = {};
function _getCachedPawnGeo(key, factory) {
    if (!_customPawnGeoCache[key]) {
        _customPawnGeoCache[key] = factory();
    }
    return _customPawnGeoCache[key];
}

function _buildSmoothPawnLathe(profilePts, radialSegs, verticalSubdivs = 64) {
    const curvePts = profilePts.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
    const spline = new THREE.SplineCurve(curvePts);
    const sampled = spline.getPoints(verticalSubdivs).map(v => new THREE.Vector2(Math.max(0.002, v.x), v.y));
    const geo = new THREE.LatheGeometry(sampled, radialSegs);
    geo.computeVertexNormals();
    return geo;
}

/**
 * True High-Polygon Sculpted Gadrooned & Fluted 3D Lathe Mesh Generator.
 * Bakes smooth sinusoidal royal fluting and spiral armor ribs directly into the 3D body surface
 * (16,000 to 38,000+ triangles) so there are ZERO floating sticks ("kuchi kuchi") outside the waist!
 */
function _buildSculptedGadroonedLatheGeo(profilePts, radialSegs = 112, verticalSubdivs = 88, fluteCount = 16, fluteDepth = 0.014, yMin = 0.22, yMax = 0.82, twist = 0.0) {
    const curvePts = profilePts.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
    const spline = new THREE.SplineCurve(curvePts);
    const sampled = spline.getPoints(verticalSubdivs);

    const positions = [];
    const indices = [];

    for (let i = 0; i <= verticalSubdivs; i++) {
        const pt = sampled[i];
        const baseR = Math.max(0.002, pt.x);
        const y = pt.y;

        // Smooth bell envelope so fluting blends seamlessly into the collar and pedestal
        let env = 0;
        if (fluteCount > 0 && y > yMin && y < yMax) {
            const normY = (y - yMin) / Math.max(0.001, yMax - yMin);
            env = Math.pow(Math.sin(normY * Math.PI), 1.6);
        }

        for (let j = 0; j <= radialSegs; j++) {
            const u = j / radialSegs;
            const theta = u * Math.PI * 2;
            const wave = env > 0 ? Math.cos(theta * fluteCount + y * twist) * fluteDepth * env : 0;
            const r = Math.max(0.002, baseR + wave);
            positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
        }
    }

    const stride = radialSegs + 1;
    for (let i = 0; i < verticalSubdivs; i++) {
        for (let j = 0; j < radialSegs; j++) {
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            indices.push(a, b, d, b, c, d);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

/**
 * Sculpted 3D Bevelled Royal Feathered Wing (`THREE.ExtrudeGeometry`).
 * Mounted strictly as Left & Right Bilateral Royal Wings sweeping upward from the shoulders.
 */
function _getSculptedRoyalWingGeo(sizeScale = 1.0) {
    return _getCachedPawnGeo(`sculpted_royal_wing_${sizeScale}`, () => {
        const s = sizeScale;
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.bezierCurveTo(0.04 * s, 0.14 * s, 0.12 * s, 0.34 * s, 0.28 * s, 0.52 * s);
        shape.bezierCurveTo(0.32 * s, 0.44 * s, 0.26 * s, 0.34 * s, 0.18 * s, 0.28 * s);
        shape.bezierCurveTo(0.28 * s, 0.30 * s, 0.31 * s, 0.24 * s, 0.24 * s, 0.17 * s);
        shape.bezierCurveTo(0.22 * s, 0.18 * s, 0.24 * s, 0.12 * s, 0.17 * s, 0.06 * s);
        shape.bezierCurveTo(0.11 * s, 0.04 * s, 0.05 * s, 0.01 * s, 0, 0);

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.022 * s,
            bevelEnabled: true,
            bevelThickness: 0.014 * s,
            bevelSize: 0.010 * s,
            bevelSegments: 5,
            curveSegments: 28
        });
        geo.center();
        geo.computeVertexNormals();
        return geo;
    });
}

/**
 * Sculpted 3D Bevelled Royal Kite-Shield / Armor Pauldron (`THREE.ExtrudeGeometry`).
 */
function _getSculptedShieldPauldronGeo(scale = 1.0) {
    return _getCachedPawnGeo(`sculpted_pauldron_${scale}`, () => {
        const s = scale;
        const shape = new THREE.Shape();
        shape.moveTo(0, 0.11 * s);
        shape.bezierCurveTo(0.07 * s, 0.11 * s, 0.09 * s, 0.04 * s, 0.06 * s, -0.05 * s);
        shape.bezierCurveTo(0.03 * s, -0.10 * s, 0.01 * s, -0.12 * s, 0, -0.14 * s);
        shape.bezierCurveTo(-0.01 * s, -0.12 * s, -0.03 * s, -0.10 * s, -0.06 * s, -0.05 * s);
        shape.bezierCurveTo(-0.09 * s, 0.04 * s, -0.07 * s, 0.11 * s, 0, 0.11 * s);

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.018 * s,
            bevelEnabled: true,
            bevelThickness: 0.014 * s,
            bevelSize: 0.010 * s,
            bevelSegments: 4,
            curveSegments: 24
        });
        geo.center();
        geo.computeVertexNormals();
        return geo;
    });
}

/**
 * Sculpted 3D Bevelled Imperial Broadsword / Excalibur Blade (`THREE.ExtrudeGeometry`).
 */
function _getSculptedBroadSwordBladeGeo(len = 0.62, halfW = 0.042) {
    return _getCachedPawnGeo(`sculpted_sword_${len}_${halfW}`, () => {
        const shape = new THREE.Shape();
        shape.moveTo(0, len * 0.5);
        shape.lineTo(halfW, len * 0.28);
        shape.lineTo(halfW * 0.82, -len * 0.46);
        shape.lineTo(0, -len * 0.5);
        shape.lineTo(-halfW * 0.82, -len * 0.46);
        shape.lineTo(-halfW, len * 0.28);
        shape.closePath();

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.014,
            bevelEnabled: true,
            bevelThickness: 0.014,
            bevelSize: 0.010,
            bevelSegments: 4
        });
        geo.center();
        geo.computeVertexNormals();
        return geo;
    });
}

/**
 * Sculpted 3D Bevelled Imperial War-Halberd Crescent Blade (`THREE.ExtrudeGeometry`).
 */
function _getSculptedHalberdAxeGeo() {
    return _getCachedPawnGeo('sculpted_halberd_axe_v2', () => {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0.16);
        shape.bezierCurveTo(0.09, 0.14, 0.15, 0.06, 0.13, -0.06);
        shape.bezierCurveTo(0.11, -0.13, 0.05, -0.17, 0, -0.15);
        shape.bezierCurveTo(0.04, -0.06, 0.04, 0.06, 0, 0.16);

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.016,
            bevelEnabled: true,
            bevelThickness: 0.012,
            bevelSize: 0.009,
            bevelSegments: 4,
            curveSegments: 24
        });
        geo.center();
        geo.computeVertexNormals();
        return geo;
    });
}

/**
 * Builds the 3D Material Palette for a given Piece & Tier.
 * In 'preview' mode (League Rank Journey, Personal Armory, Grandmaster Emporium),
 * uses rich, high-contrast Royal Obsidian-Bronze & Burnished 24K Gold metallic finishes
 * so pieces never blow out to flat white!
 */
function _createSculptedPieceMaterials(pType, tier, opts = {}) {
    const color = opts.color || (opts.isWhite === false ? 'b' : 'w');
    const isWhite = color === 'w';
    const isPreview = opts.mode === 'preview';

    let bodyHex = isWhite ? 0xeae2d0 : 0x161922;
    let bodyMetalness = isWhite ? 0.42 : 0.78;
    let bodyRoughness = isWhite ? 0.24 : 0.18;

    if (isPreview) {
        if (pType === 'legend') {
            bodyHex = tier >= 4 ? 0x1e1633 : (tier >= 2 ? 0x161e31 : 0x141824);
            bodyMetalness = 0.86;
            bodyRoughness = 0.14;
        } else if (pType === 'grandmaster') {
            bodyHex = tier >= 4 ? 0x380c16 : (tier >= 2 ? 0x291018 : 0x1d141b);
            bodyMetalness = 0.84;
            bodyRoughness = 0.15;
        } else if (tier <= 1) {
            bodyHex = 0x1b1924;
            bodyMetalness = 0.80;
            bodyRoughness = 0.18;
        } else if (tier === 2) {
            bodyHex = 0x3b2a16;
            bodyMetalness = 0.85;
            bodyRoughness = 0.16;
        } else if (tier === 3) {
            bodyHex = 0x5c4218;
            bodyMetalness = 0.88;
            bodyRoughness = 0.15;
        } else {
            bodyHex = 0x7c5816;
            bodyMetalness = 0.92;
            bodyRoughness = 0.13;
        }
    }

    const bodyMat = opts.bodyMat || new THREE.MeshStandardMaterial({
        color: bodyHex,
        roughness: bodyRoughness,
        metalness: bodyMetalness,
        emissive: isPreview ? (tier >= 4 ? 0x241400 : 0x0a080e) : 0x000000,
        emissiveIntensity: isPreview ? 0.22 : 0.0
    });

    const trimMat = opts.trimMat || new THREE.MeshStandardMaterial({
        color: tier >= 4 ? 0xffe169 : 0xffd54f,
        roughness: 0.12,
        metalness: 0.96,
        emissive: 0x4a3000,
        emissiveIntensity: 0.34
    });

    const tierGemColors = {
        0: 0x38bdf8,
        1: 0x38bdf8,
        2: 0x10b981,
        3: 0xc084fc,
        4: 0xff2a5f,
        5: 0x00f0ff
    };
    const gemHex = pType === 'legend'
        ? 0x00f0ff
        : (pType === 'grandmaster' ? 0xff2a4b : (tierGemColors[tier] || 0x38bdf8));

    const gemMat = opts.gemMat || new THREE.MeshStandardMaterial({
        color: gemHex,
        roughness: 0.06,
        metalness: 0.32,
        emissive: gemHex,
        emissiveIntensity: 0.78
    });

    const velvetHex = pType === 'grandmaster'
        ? 0x7f1d1d
        : (pType === 'legend' ? 0x1e1b4b : (tier >= 4 ? 0x6b0f24 : 0x1e293b));

    const velvetMat = opts.velvetMat || new THREE.MeshStandardMaterial({
        color: velvetHex,
        roughness: 0.26,
        metalness: 0.55
    });

    return { bodyMat, trimMat, gemMat, velvetMat };
}

/**
 * Adds a clean, regal 24K Gold & Jewel Sunburst Halo Ring behind the piece's head/crown
 * (never tangling over the face!).
 */
function _addCleanBackHaloCrest(group, registerAnim, yPos, zOffset, radius, rayCount, trimMat, gemMat, animKey = 'halo') {
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, yPos, zOffset);

    const outerRing = new THREE.Mesh(
        _getCachedPawnGeo(`clean_halo_outer_${radius}`, () => new THREE.TorusGeometry(radius, 0.015, 24, 84)),
        trimMat
    );
    const innerRing = new THREE.Mesh(
        _getCachedPawnGeo(`clean_halo_inner_${radius}`, () => new THREE.TorusGeometry(radius * 0.82, 0.010, 20, 72)),
        gemMat
    );
    haloGroup.add(outerRing, innerRing);

    if (rayCount > 0) {
        const rayGeo = _getCachedPawnGeo(`clean_halo_ray_${rayCount}`, () => new THREE.ConeGeometry(0.020, 0.11, 16));
        for (let i = 0; i < rayCount; i++) {
            const ang = (i / rayCount) * Math.PI * 2;
            const ray = new THREE.Mesh(rayGeo, i % 2 === 0 ? trimMat : gemMat);
            ray.position.set(Math.cos(ang) * (radius + 0.045), Math.sin(ang) * (radius + 0.045), 0);
            ray.rotation.z = ang - Math.PI / 2;
            haloGroup.add(ray);
        }
    }

    group.add(haloGroup);
    if (typeof registerAnim === 'function') {
        registerAnim(haloGroup, animKey, 1.8, yPos);
    }
    return haloGroup;
}

/**
 * Adds Bilateral Sculpted Feathered Royal Wings (`ExtrudeGeometry`) to Left & Right Shoulders.
 */
function _addBilateralRoyalWings(parent, tier, shoulderX, shoulderY, shoulderZ, wingScale, trimMat, gemMat, velvetMat) {
    const wingGeo = _getSculptedRoyalWingGeo(wingScale);
    const layers = tier >= 4 ? 2 : 1;

    for (const side of [-1, 1]) {
        for (let l = 0; l < layers; l++) {
            const wMesh = new THREE.Mesh(wingGeo, l === 0 ? trimMat : gemMat);
            wMesh.scale.set(side * (1.0 + l * 0.18), 1.0 + l * 0.22, 1.0);
            wMesh.position.set(
                side * (shoulderX + l * 0.05),
                shoulderY + l * 0.10,
                shoulderZ - l * 0.04
            );
            wMesh.rotation.y = -side * (0.28 + l * 0.10);
            wMesh.rotation.z = -side * (0.14 - l * 0.16);
            wMesh.castShadow = true;
            parent.add(wMesh);
        }
    }
}

/**
 * Adds Sculpted 24K Gold Lotus / Acanthus Chalice Petals hugging the Pedestal Base.
 */
function _addPedestalLotusChalice(group, petalCount, radius, trimMat, gemMat) {
    const pauldronGeo = _getSculptedShieldPauldronGeo(0.58);
    for (let i = 0; i < petalCount; i++) {
        const ang = (i / petalCount) * Math.PI * 2;
        const petal = new THREE.Mesh(pauldronGeo, i % 2 === 0 ? trimMat : gemMat);
        petal.position.set(Math.cos(ang) * radius, 0.12, Math.sin(ang) * radius);
        petal.rotation.y = -ang + Math.PI / 2;
        petal.rotation.x = -0.38;
        group.add(petal);
    }
}

/**
 * Builds the 3D Pawn mesh group for Tier 0 (Default) or Tiers 1..5 (Progressive High-Polygon 3D Pawn Models).
 */
window.buildCustomHighPolyPawn3D = function (tierOrId, opts = {}) {
    let tier = typeof tierOrId === 'number' ? tierOrId : 0;
    if (typeof tierOrId === 'string') {
        const m = (window.PAWN_3D_MODELS_CATALOG || []).find(x => x.id === tierOrId);
        tier = m ? m.tier : 0;
    }
    tier = Math.max(0, Math.min(5, tier));

    const group = new THREE.Group();
    const animatedNodes = [];
    const { bodyMat, trimMat, gemMat, velvetMat } = _createSculptedPieceMaterials('pawn', tier, opts);

    const registerAnim = (node, role, speed, baseY) => {
        node.userData = node.userData || {};
        node.userData.customPawnAnimRole = role;
        node.userData.baseY = baseY !== undefined ? baseY : node.position.y;
        animatedNodes.push({ node, mode: 'spinY', speed: speed || 2.0, baseY: node.userData.baseY });
    };

    const radialSegs = 80 + tier * 16;
    const fluteCount = tier <= 0 ? 0 : (10 + tier * 2);
    const fluteDepth = tier <= 0 ? 0 : (0.010 + tier * 0.0025);

    const pawnProfile = [
        [0.37, 0.00], [0.38, 0.05], [0.33, 0.11], [0.29, 0.19],
        [0.21, 0.34], [0.16, 0.54], [0.23, 0.67], [0.15, 0.73], [0.18, 0.80]
    ];
    const bodyGeo = _getCachedPawnGeo(`pawn_sculpt_v2_t${tier}_${radialSegs}`, () =>
        _buildSculptedGadroonedLatheGeo(pawnProfile, radialSegs, 72 + tier * 8, fluteCount, fluteDepth, 0.22, 0.64, tier >= 4 ? 2.2 : 0)
    );
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    const baseRing = new THREE.Mesh(_getCachedPawnGeo(`pawn_v2_br_${radialSegs}`, () => new THREE.TorusGeometry(0.375, 0.020, 24, radialSegs)), trimMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.05;
    group.add(baseRing);

    const waistRing = new THREE.Mesh(_getCachedPawnGeo(`pawn_v2_wr_${radialSegs}`, () => new THREE.TorusGeometry(0.285, 0.017, 24, radialSegs)), trimMat);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 0.19;
    group.add(waistRing);

    const collarRing = new THREE.Mesh(_getCachedPawnGeo(`pawn_v2_cr_${radialSegs}`, () => new THREE.TorusGeometry(0.225, 0.020, 24, radialSegs)), trimMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = 0.68;
    group.add(collarRing);

    const helm = new THREE.Mesh(
        _getCachedPawnGeo(`pawn_v2_helm_${radialSegs}`, () => new THREE.SphereGeometry(0.20, 64, 64)),
        bodyMat
    );
    helm.position.y = 0.90;
    helm.castShadow = true;
    group.add(helm);

    if (tier >= 1) {
        const visor = new THREE.Mesh(_getCachedPawnGeo('pawn_v2_visor', () => new THREE.TorusGeometry(0.202, 0.017, 24, 72)), trimMat);
        visor.rotation.x = Math.PI / 2;
        visor.position.y = 0.89;
        group.add(visor);

        const crestArch = new THREE.Mesh(_getCachedPawnGeo('pawn_v2_arch', () => new THREE.TorusGeometry(0.204, 0.018, 24, 64, Math.PI)), trimMat);
        crestArch.position.y = 0.90;
        group.add(crestArch);

        const finial = new THREE.Mesh(_getCachedPawnGeo('pawn_v2_finial', () => new THREE.OctahedronGeometry(0.056, 2)), gemMat);
        finial.scale.set(0.85, 1.35, 0.85);
        finial.position.y = 1.15;
        group.add(finial);
        registerAnim(finial, 'crown', 2.0, 1.15);
    }

    if (tier >= 2) {
        const shGeo = _getSculptedShieldPauldronGeo(0.72);
        for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2;
            const sh = new THREE.Mesh(shGeo, i % 2 === 0 ? trimMat : velvetMat);
            sh.position.set(Math.cos(ang) * 0.21, 0.56, Math.sin(ang) * 0.21);
            sh.rotation.y = -ang + Math.PI / 2;
            sh.rotation.x = -0.18;
            group.add(sh);
        }

        const spikeGeo = _getCachedPawnGeo('pawn_v2_cspike', () => new THREE.ConeGeometry(0.022, 0.11, 20));
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const sp = new THREE.Mesh(spikeGeo, trimMat);
            sp.position.set(Math.cos(ang) * 0.175, 1.05, Math.sin(ang) * 0.175);
            sp.rotation.z = -Math.cos(ang) * 0.22;
            sp.rotation.x = Math.sin(ang) * 0.22;
            group.add(sp);
        }
    }

    if (tier >= 3) {
        _addBilateralRoyalWings(group, tier, 0.20, 0.66, -0.04, 0.82, trimMat, gemMat, velvetMat);
        _addPedestalLotusChalice(group, 8, 0.35, trimMat, gemMat);
    }

    if (tier >= 4) {
        _addCleanBackHaloCrest(group, registerAnim, 0.94, -0.14, 0.25, 12, trimMat, gemMat);

        const swordBlade = new THREE.Mesh(_getSculptedBroadSwordBladeGeo(0.48, 0.036), gemMat);
        swordBlade.position.set(0, 0.42, 0.24);
        const crossGuard = new THREE.Mesh(_getCachedPawnGeo('pawn_v2_sguard', () => new THREE.CylinderGeometry(0.015, 0.018, 0.20, 20)), trimMat);
        crossGuard.rotation.z = Math.PI / 2;
        crossGuard.position.set(0, 0.66, 0.24);
        group.add(swordBlade, crossGuard);
    }

    group.userData.animatedNodes = animatedNodes;
    return group;
};

/**
 * Helper to generate high-polygon lofted 3D Warhorse Destrier geometry for Knight Tiers 0..5.
 * Sculpted with muscular neck arch, defined jawbone, brow ridge, and tapered muzzle.
 */
function _getCustomKnightWarhorseGeo(tier) {
    const t = Math.max(0, Math.min(5, Number(tier) || 0));
    const rings = 72 + t * 12;
    const radSegs = 64 + t * 10;
    return _getCachedPawnGeo(`knight_destrier_v2_t${t}_${rings}_${radSegs}`, () => {
        const spineKeyframes = [
            [0.00, 0.22,  0.00, 0.25, 0.26],
            [0.16, 0.36,  0.05, 0.23, 0.26],
            [0.34, 0.54,  0.03, 0.19, 0.23],
            [0.54, 0.75, -0.03, 0.155, 0.20],
            [0.74, 0.96,  0.00, 0.130, 0.165],
            [0.85, 0.94,  0.11, 0.105, 0.132],
            [0.94, 0.83,  0.23, 0.076, 0.092],
            [1.00, 0.76,  0.29, 0.012, 0.012]
        ];
        function sampleSlice(s) {
            const cl = Math.max(0, Math.min(1, s));
            for (let i = 0; i < spineKeyframes.length - 1; i++) {
                const a = spineKeyframes[i], b = spineKeyframes[i + 1];
                if (cl >= a[0] && cl <= b[0]) {
                    const u = (cl - a[0]) / Math.max(1e-6, b[0] - a[0]);
                    const st = u * u * (3 - 2 * u);
                    return {
                        y: a[1] + (b[1] - a[1]) * st,
                        z: a[2] + (b[2] - a[2]) * st,
                        rx: a[3] + (b[3] - a[3]) * st,
                        rz: a[4] + (b[4] - a[4]) * st
                    };
                }
            }
            const last = spineKeyframes[spineKeyframes.length - 1];
            return { y: last[1], z: last[2], rx: last[3], rz: last[4] };
        }
        const positions = [], indices = [];
        for (let i = 0; i <= rings; i++) {
            const s = i / rings;
            const sl = sampleSlice(s);
            const slN = sampleSlice(Math.min(1, s + 0.01));
            const slP = sampleSlice(Math.max(0, s - 0.01));
            let ty = slN.y - slP.y, tz = slN.z - slP.z;
            const len = Math.hypot(ty, tz) || 1;
            ty /= len; tz /= len;
            const ny = -tz, nz = ty;
            const cheek = Math.exp(-Math.pow((s - 0.76) / 0.08, 2)) * 0.032;
            const chest = Math.exp(-Math.pow((s - 0.26) / 0.14, 2)) * 0.028;
            for (let j = 0; j <= radSegs; j++) {
                const th = (j / radSegs) * Math.PI * 2;
                const sinT = Math.sin(th), cosT = Math.cos(th);
                const rX = (sl.rx + cheek * sinT * sinT + chest * Math.max(0, cosT)) * sinT;
                const rZ = (sl.rz + chest * Math.max(0, cosT)) * cosT;
                positions.push(rX, sl.y + ny * rZ, sl.z + nz * rZ);
            }
        }
        const stride = radSegs + 1;
        for (let i = 0; i < rings; i++) {
            for (let j = 0; j < radSegs; j++) {
                const a = i * stride + j, b = (i + 1) * stride + j;
                const c = (i + 1) * stride + (j + 1), d = i * stride + (j + 1);
                indices.push(a, b, d, b, c, d);
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        g.setIndex(indices);
        g.computeVertexNormals();
        return g;
    });
}

/**
 * Builds custom progressive high-polygon 3D models (Tiers 0..5) for ANY of the 6 chess pieces:
 *   - 'pawn'   (Default Pawn -> Celestial Titan)
 *   - 'knight' (Default Knight -> Astral Sovereign Steed)
 *   - 'bishop' (Default Bishop -> Divinity Pontiff)
 *   - 'rook'   (Default Rook -> Eternal Sky-Citadel)
 *   - 'queen'  (Default Queen -> Sovereign Goddess)
 *   - 'king'   (Default King -> Omnipotent Sovereign)
 */
window.buildCustomHighPolyPiece3D = function (pieceType, tierOrId, opts = {}) {
    const pType = _normalizePieceTypeKey(pieceType);
    let tier = typeof tierOrId === 'number' ? tierOrId : 0;
    if (typeof tierOrId === 'string') {
        const list = window.getPieceModelsCatalogForType(pType);
        const found = (list || []).find(x => x.id === tierOrId);
        if (found && typeof found.tier === 'number') {
            tier = found.tier;
        } else {
            const m = /_model_(\d+)$/.exec(tierOrId);
            tier = m ? Number(m[1]) : 0;
        }
    }
    tier = Math.max(0, Math.min(5, tier));

    if (pType === 'pawn') {
        return window.buildCustomHighPolyPawn3D(tier, opts);
    }

    const color = opts.color || (opts.isWhite === false ? 'b' : 'w');
    const group = new THREE.Group();
    const animatedNodes = [];
    const { bodyMat, trimMat, gemMat, velvetMat } = _createSculptedPieceMaterials(pType, tier, opts);

    const registerAnim = (node, role, speed, baseY) => {
        node.userData = node.userData || {};
        node.userData.customPawnAnimRole = role;
        node.userData.baseY = baseY !== undefined ? baseY : node.position.y;
        animatedNodes.push({ node, mode: 'spinY', speed: speed || 2.0, baseY: node.userData.baseY });
    };

    const radialSegs = 88 + tier * 16;

    // Shared High-Polygon Stepped Imperial Pedestal Base (used by all pieces)
    const baseProfile = [
        [0.39, 0.00], [0.40, 0.05], [0.35, 0.10], [0.36, 0.14],
        [0.30, 0.20], [0.27, 0.24]
    ];
    const basePedGeo = _getCachedPawnGeo(`shared_ped_v2_t${tier}_${radialSegs}`, () =>
        _buildSmoothPawnLathe(baseProfile, radialSegs, 36 + tier * 6)
    );
    const basePedMesh = new THREE.Mesh(basePedGeo, bodyMat);
    basePedMesh.castShadow = true;
    basePedMesh.receiveShadow = true;
    group.add(basePedMesh);

    const baseRing = new THREE.Mesh(
        _getCachedPawnGeo(`shared_v2_basering_t${tier}`, () => new THREE.TorusGeometry(0.39, 0.022, 24, radialSegs)),
        trimMat
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.05;
    group.add(baseRing);

    const waistRing = new THREE.Mesh(
        _getCachedPawnGeo(`shared_v2_waistring_t${tier}`, () => new THREE.TorusGeometry(0.30, 0.018, 24, radialSegs)),
        trimMat
    );
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 0.20;
    group.add(waistRing);

    if (tier >= 3) {
        _addPedestalLotusChalice(group, tier >= 4 ? 12 : 8, 0.365, trimMat, gemMat);
    }

    // ========================================================================
    // 1. KNIGHT (♞) — IMPERIAL DESTRIER WARHORSE & WINGED PEGASUS
    // ========================================================================
    if (pType === 'knight') {
        const steedGroup = new THREE.Group();
        if (opts.mode !== 'preview' && color === 'w') {
            steedGroup.rotation.y = Math.PI;
        }
        group.add(steedGroup);

        const horseGeo = _getCustomKnightWarhorseGeo(tier);
        const horseMesh = new THREE.Mesh(horseGeo, bodyMat);
        horseMesh.castShadow = true;
        horseMesh.receiveShadow = true;
        steedGroup.add(horseMesh);

        // Pointed Stallion Ears
        const earGeo = _getCachedPawnGeo(`knight_v2_ear_t${tier}`, () => new THREE.ConeGeometry(0.038, 0.15, 24));
        for (const s of [-1, 1]) {
            const ear = new THREE.Mesh(earGeo, trimMat);
            ear.position.set(s * 0.068, 1.02, 0.02);
            ear.rotation.x = 0.22;
            ear.rotation.z = -s * 0.16;
            steedGroup.add(ear);
        }

        // Glowing Destrier Eyes
        const eyeGeo = _getCachedPawnGeo('knight_v2_eye', () => new THREE.SphereGeometry(0.024, 24, 24));
        for (const s of [-1, 1]) {
            const eye = new THREE.Mesh(eyeGeo, gemMat);
            eye.position.set(s * 0.088, 0.89, 0.12);
            steedGroup.add(eye);
        }

        // Solid Sculpted 24K Gold Mane Crest Plates along the Arched Neck
        const manePlateGeo = _getSculptedShieldPauldronGeo(0.55);
        const maneCount = 5 + tier;
        for (let i = 0; i < maneCount; i++) {
            const u = i / Math.max(1, maneCount - 1);
            const my = 0.34 + u * 0.60;
            const mz = -0.14 - (1 - u) * 0.04;
            const plate = new THREE.Mesh(manePlateGeo, i % 2 === 0 ? trimMat : (tier >= 3 ? gemMat : trimMat));
            plate.position.set(0, my, mz);
            plate.rotation.y = Math.PI / 2;
            plate.rotation.z = 0.45;
            steedGroup.add(plate);
        }

        if (tier >= 1) {
            // 24K Gold Armored Chamfron Faceplate & Chest Barding Shield
            const chamfron = new THREE.Mesh(_getSculptedShieldPauldronGeo(0.75), trimMat);
            chamfron.position.set(0, 0.89, 0.19);
            chamfron.rotation.x = -0.76;
            steedGroup.add(chamfron);

            const chestShield = new THREE.Mesh(_getSculptedShieldPauldronGeo(0.95), trimMat);
            chestShield.position.set(0, 0.44, 0.22);
            chestShield.rotation.x = 0.22;
            steedGroup.add(chestShield);
        }

        if (tier >= 2) {
            // Rearing Armored Forelegs + Golden Destrier Forehead Horn Spire
            const legGeo = _getCachedPawnGeo('knight_v2_fleg', () => new THREE.CylinderGeometry(0.042, 0.030, 0.26, 24));
            const hoofGeo = _getCachedPawnGeo('knight_v2_fhoof', () => new THREE.CylinderGeometry(0.036, 0.048, 0.06, 24));
            for (const s of [-1, 1]) {
                const lift = s > 0 ? 0.04 : 0.0;
                const leg = new THREE.Mesh(legGeo, bodyMat);
                leg.position.set(s * 0.125, 0.46 + lift, 0.19);
                leg.rotation.x = -0.68;
                steedGroup.add(leg);

                const hoof = new THREE.Mesh(hoofGeo, trimMat);
                hoof.position.set(s * 0.125, 0.34 + lift, 0.28);
                hoof.rotation.x = 0.25;
                steedGroup.add(hoof);
            }

            const horn = new THREE.Mesh(_getCachedPawnGeo('knight_v2_horn', () => new THREE.ConeGeometry(0.028, 0.20, 24)), gemMat);
            horn.position.set(0, 1.00, 0.20);
            horn.rotation.x = 0.65;
            steedGroup.add(horn);
        }

        if (tier >= 3) {
            // Bilateral Sculpted Pegasus Feathered Wings
            _addBilateralRoyalWings(steedGroup, tier, 0.19, 0.62, -0.02, 0.96, trimMat, gemMat, velvetMat);
        }

        if (tier >= 4) {
            // Royal Sunburst Halo Crest Behind Stallion Poll
            _addCleanBackHaloCrest(steedGroup, registerAnim, 0.96, -0.15, 0.25, 12, trimMat, gemMat);
        }

        group.userData.animatedNodes = animatedNodes;
        return group;
    }

    // ========================================================================
    // 2. BISHOP (♝) — SOVEREIGN HIGH-PRELATE & ARCH-PONTIFF
    // ========================================================================
    if (pType === 'bishop') {
        const fluteCount = tier <= 0 ? 0 : (12 + tier * 2);
        const fluteDepth = tier <= 0 ? 0 : (0.011 + tier * 0.0025);
        const bishopProfile = [
            [0.28, 0.20], [0.23, 0.38], [0.17, 0.62], [0.23, 0.78],
            [0.17, 0.85], [0.24, 1.02], [0.20, 1.18], [0.10, 1.28], [0.01, 1.34]
        ];
        const bodyLathe = _getCachedPawnGeo(`bishop_v2_body_t${tier}_${radialSegs}`, () =>
            _buildSculptedGadroonedLatheGeo(bishopProfile, radialSegs, 80 + tier * 8, fluteCount, fluteDepth, 0.24, 0.74, tier >= 4 ? 1.8 : 0)
        );
        const bodyMesh = new THREE.Mesh(bodyLathe, bodyMat);
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        group.add(bodyMesh);

        // Collar Ring & Diagonal Mitre Golden Sash
        const collar = new THREE.Mesh(_getCachedPawnGeo(`bishop_v2_col_${radialSegs}`, () => new THREE.TorusGeometry(0.225, 0.018, 24, radialSegs)), trimMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.79;
        group.add(collar);

        const sash = new THREE.Mesh(_getCachedPawnGeo(`bishop_v2_sash_${radialSegs}`, () => new THREE.TorusGeometry(0.222, 0.020, 24, radialSegs)), trimMat);
        sash.position.y = 1.04;
        sash.rotation.x = Math.PI / 2 + 0.38;
        group.add(sash);

        // Sacred Finial Orb & Sovereign Cross
        const orb = new THREE.Mesh(_getCachedPawnGeo('bishop_v2_orb', () => new THREE.SphereGeometry(0.052, 32, 32)), gemMat);
        orb.position.y = 1.37;
        group.add(orb);

        if (tier >= 1) {
            const crossGroup = new THREE.Group();
            crossGroup.position.y = 1.48;
            const cV = new THREE.Mesh(_getCachedPawnGeo('bishop_v2_cv', () => new THREE.CylinderGeometry(0.016, 0.020, 0.16, 20)), trimMat);
            const cH = new THREE.Mesh(_getCachedPawnGeo('bishop_v2_ch', () => new THREE.CylinderGeometry(0.014, 0.014, 0.12, 20)), trimMat);
            cH.rotation.z = Math.PI / 2;
            cH.position.y = 0.02;
            crossGroup.add(cV, cH);
            group.add(crossGroup);
            registerAnim(crossGroup, 'crown', 2.0, 1.48);
        }

        if (tier >= 2) {
            // Double Papal Tiara Crown Rings + 4 Sculpted Shoulder Shields
            const tiara1 = new THREE.Mesh(_getCachedPawnGeo('bishop_v2_tiara1', () => new THREE.TorusGeometry(0.238, 0.016, 20, 72)), trimMat);
            tiara1.rotation.x = Math.PI / 2;
            tiara1.position.y = 0.96;
            const tiara2 = new THREE.Mesh(_getCachedPawnGeo('bishop_v2_tiara2', () => new THREE.TorusGeometry(0.205, 0.015, 20, 72)), trimMat);
            tiara2.rotation.x = Math.PI / 2;
            tiara2.position.y = 1.15;
            group.add(tiara1, tiara2);

            const shGeo = _getSculptedShieldPauldronGeo(0.76);
            for (let i = 0; i < 4; i++) {
                const ang = (i / 4) * Math.PI * 2;
                const sh = new THREE.Mesh(shGeo, i % 2 === 0 ? trimMat : velvetMat);
                sh.position.set(Math.cos(ang) * 0.22, 0.66, Math.sin(ang) * 0.22);
                sh.rotation.y = -ang + Math.PI / 2;
                sh.rotation.x = -0.16;
                group.add(sh);
            }
        }

        if (tier >= 3) {
            // Bilateral Sculpted Arch-Pontiff Wings
            _addBilateralRoyalWings(group, tier, 0.21, 0.78, -0.05, 0.92, trimMat, gemMat, velvetMat);
        }

        if (tier >= 4) {
            // Radiant 12-Ray Cathedral Sunburst Halo Behind the Mitre
            _addCleanBackHaloCrest(group, registerAnim, 1.08, -0.14, 0.27, 12, trimMat, gemMat);
        }

        group.userData.animatedNodes = animatedNodes;
        return group;
    }

    // ========================================================================
    // 3. ROOK (♜) — IMPERIAL DREADNOUGHT FORTRESS & SKY-CITADEL
    // ========================================================================
    if (pType === 'rook') {
        const fluteCount = tier <= 0 ? 8 : (8 + tier * 2);
        const fluteDepth = 0.012 + tier * 0.002;
        const rookProfile = [
            [0.31, 0.20], [0.28, 0.38], [0.25, 0.68], [0.30, 0.84],
            [0.35, 0.92], [0.35, 1.04], [0.24, 1.04], [0.02, 1.00]
        ];
        const towerLathe = _getCachedPawnGeo(`rook_v2_tower_t${tier}_${radialSegs}`, () =>
            _buildSculptedGadroonedLatheGeo(rookProfile, radialSegs, 72 + tier * 8, fluteCount, fluteDepth, 0.24, 0.80, 0)
        );
        const towerMesh = new THREE.Mesh(towerLathe, bodyMat);
        towerMesh.castShadow = true;
        towerMesh.receiveShadow = true;
        group.add(towerMesh);

        // Heavy Sculpted Crenellated Castle Battlements (Merlons)
        const merlonCount = tier <= 1 ? 6 : (tier <= 3 ? 8 : 10);
        for (let i = 0; i < merlonCount; i++) {
            const ang = (i / merlonCount) * Math.PI * 2;
            const arc = (Math.PI * 2 / merlonCount) * 0.58;
            const merlonGeo = _getCachedPawnGeo(`rook_v2_merlon_t${tier}_${i}`, () =>
                new THREE.CylinderGeometry(0.355, 0.355, 0.18, 24, 1, false, ang, arc)
            );
            const merlon = new THREE.Mesh(merlonGeo, i % 2 === 0 ? bodyMat : trimMat);
            merlon.position.y = 1.10;
            merlon.castShadow = true;
            group.add(merlon);
        }

        const turretRing = new THREE.Mesh(
            _getCachedPawnGeo(`rook_v2_tring_${radialSegs}`, () => new THREE.TorusGeometry(0.35, 0.022, 24, radialSegs)),
            trimMat
        );
        turretRing.rotation.x = Math.PI / 2;
        turretRing.position.y = 0.92;
        group.add(turretRing);

        if (tier >= 1) {
            // 4 Cardinal Golden Fortress Shield Bosses on Keep Wall
            const shGeo = _getSculptedShieldPauldronGeo(0.82);
            for (let i = 0; i < 4; i++) {
                const ang = (i / 4) * Math.PI * 2;
                const sh = new THREE.Mesh(shGeo, trimMat);
                sh.position.set(Math.cos(ang) * 0.275, 0.56, Math.sin(ang) * 0.275);
                sh.rotation.y = -ang + Math.PI / 2;
                group.add(sh);
            }
        }

        if (tier >= 2) {
            // Central Crowned Fortress Keep Spire & Glowing Citadel Jewel
            const keepSpire = new THREE.Mesh(
                _getCachedPawnGeo('rook_v2_keepspire', () => new THREE.ConeGeometry(0.16, 0.32, 8)),
                velvetMat
            );
            keepSpire.position.y = 1.18;
            group.add(keepSpire);

            const beacon = new THREE.Mesh(
                _getCachedPawnGeo('rook_v2_beacon', () => new THREE.OctahedronGeometry(0.075, 2)),
                gemMat
            );
            beacon.position.y = 1.38;
            group.add(beacon);
            registerAnim(beacon, 'crown', 2.2, 1.38);
        }

        if (tier >= 3) {
            // Bilateral Swept Eagle-Bastion Wings on Keep Shoulders
            _addBilateralRoyalWings(group, tier, 0.27, 0.72, -0.04, 0.92, trimMat, gemMat, velvetMat);
        }

        if (tier >= 4) {
            // 4 Corner Crowned Minaret Turrets + Sovereign Halo Behind Keep Spire
            const minGeo = _getCachedPawnGeo('rook_v2_minaret', () => new THREE.CylinderGeometry(0.045, 0.055, 0.68, 16));
            const minRoofGeo = _getCachedPawnGeo('rook_v2_minroof', () => new THREE.ConeGeometry(0.062, 0.16, 16));
            for (let i = 0; i < 4; i++) {
                const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
                const mx = Math.cos(ang) * 0.28;
                const mz = Math.sin(ang) * 0.28;
                const min = new THREE.Mesh(minGeo, trimMat);
                min.position.set(mx, 0.56, mz);
                const roof = new THREE.Mesh(minRoofGeo, gemMat);
                roof.position.set(mx, 0.98, mz);
                group.add(min, roof);
            }
            _addCleanBackHaloCrest(group, registerAnim, 1.16, -0.16, 0.28, 12, trimMat, gemMat);
        }

        group.userData.animatedNodes = animatedNodes;
        return group;
    }

    // ========================================================================
    // 4. QUEEN (♛) — IMPERIAL EMPRESS & SOVEREIGN GODDESS
    // ========================================================================
    if (pType === 'queen') {
        const fluteCount = tier <= 0 ? 0 : (14 + tier * 2);
        const fluteDepth = tier <= 0 ? 0 : (0.012 + tier * 0.0025);
        const queenProfile = [
            [0.29, 0.20], [0.23, 0.42], [0.16, 0.68], [0.22, 0.90],
            [0.18, 1.02], [0.25, 1.18], [0.27, 1.28], [0.18, 1.30], [0.02, 1.24]
        ];
        // Sculpted Hourglass Gadrooned Gown (carved directly into the mesh surface — ZERO floating sticks!)
        const gownLathe = _getCachedPawnGeo(`queen_v2_gown_t${tier}_${radialSegs}`, () =>
            _buildSculptedGadroonedLatheGeo(queenProfile, radialSegs, 88 + tier * 8, fluteCount, fluteDepth, 0.24, 0.86, tier >= 4 ? 2.0 : 0)
        );
        const gownMesh = new THREE.Mesh(gownLathe, bodyMat);
        gownMesh.castShadow = true;
        gownMesh.receiveShadow = true;
        group.add(gownMesh);

        // 24K Gold Waist Corset Ring & Neck Torc Collar
        const corsetRing = new THREE.Mesh(_getCachedPawnGeo(`queen_v2_cring_${radialSegs}`, () => new THREE.TorusGeometry(0.168, 0.018, 24, radialSegs)), trimMat);
        corsetRing.rotation.x = Math.PI / 2;
        corsetRing.position.y = 0.68;
        group.add(corsetRing);

        const neckTorc = new THREE.Mesh(_getCachedPawnGeo(`queen_v2_ntorc_${radialSegs}`, () => new THREE.TorusGeometry(0.222, 0.020, 24, radialSegs)), trimMat);
        neckTorc.rotation.x = Math.PI / 2;
        neckTorc.position.y = 0.92;
        group.add(neckTorc);

        const crownRim = new THREE.Mesh(_getCachedPawnGeo(`queen_v2_crim_${radialSegs}`, () => new THREE.TorusGeometry(0.258, 0.020, 24, radialSegs)), trimMat);
        crownRim.rotation.x = Math.PI / 2;
        crownRim.position.y = 1.24;
        group.add(crownRim);

        // Royal Velvet Crown Cushion Dome
        const velvetDome = new THREE.Mesh(
            _getCachedPawnGeo('queen_v2_dome', () => new THREE.SphereGeometry(0.18, 48, 36)),
            velvetMat
        );
        velvetDome.position.y = 1.27;
        group.add(velvetDome);

        // Flared Imperial Empress Diadem Tiara Spikes & Pearls
        const spikeCount = 10 + tier * 2;
        const spikeGeo = _getCachedPawnGeo(`queen_v2_spike_t${tier}`, () => new THREE.ConeGeometry(0.026, 0.17 + tier * 0.01, 24));
        const pearlGeo = _getCachedPawnGeo('queen_v2_pearl', () => new THREE.SphereGeometry(0.022, 24, 24));
        for (let i = 0; i < spikeCount; i++) {
            const ang = (i / spikeCount) * Math.PI * 2;
            const r = 0.245;
            const sp = new THREE.Mesh(spikeGeo, trimMat);
            sp.position.set(Math.cos(ang) * r, 1.33, Math.sin(ang) * r);
            sp.rotation.z = -Math.cos(ang) * 0.24;
            sp.rotation.x = Math.sin(ang) * 0.24;
            group.add(sp);

            const prl = new THREE.Mesh(pearlGeo, i % 2 === 0 ? gemMat : trimMat);
            prl.position.set(Math.cos(ang) * (r + 0.020), 1.42, Math.sin(ang) * (r + 0.020));
            group.add(prl);
        }

        // Apex Empress Diamond Finial
        const topJewel = new THREE.Mesh(
            _getCachedPawnGeo('queen_v2_topjewel', () => new THREE.OctahedronGeometry(0.068, 2)),
            gemMat
        );
        topJewel.scale.set(0.88, 1.35, 0.88);
        topJewel.position.y = 1.48;
        group.add(topJewel);
        if (tier >= 1) registerAnim(topJewel, 'crown', 2.2, 1.48);

        if (tier >= 2) {
            // 4 Sculpted Golden Lotus Corset Plates hugging the hips
            const shGeo = _getSculptedShieldPauldronGeo(0.78);
            for (let i = 0; i < 4; i++) {
                const ang = (i / 4) * Math.PI * 2;
                const sh = new THREE.Mesh(shGeo, i % 2 === 0 ? trimMat : velvetMat);
                sh.position.set(Math.cos(ang) * 0.21, 0.82, Math.sin(ang) * 0.21);
                sh.rotation.y = -ang + Math.PI / 2;
                sh.rotation.x = -0.15;
                group.add(sh);
            }
        }

        if (tier >= 3) {
            // Bilateral Sculpted Empress Swan/Seraphim Feathered Wings (Left & Right only!)
            _addBilateralRoyalWings(group, tier, 0.21, 0.86, -0.05, 1.02, trimMat, gemMat, velvetMat);
        }

        if (tier >= 4) {
            // Radiant 12-Ray Starlight Halo Crest Behind the Empress Crown
            _addCleanBackHaloCrest(group, registerAnim, 1.24, -0.15, 0.30, 12, trimMat, gemMat);
        }

        group.userData.animatedNodes = animatedNodes;
        return group;
    }

    // ========================================================================
    // 5. KING (♚) — IMPERIAL SOVEREIGN MONARCH & GOD-KING
    // ========================================================================
    if (pType === 'king') {
        const fluteCount = tier <= 0 ? 0 : (14 + tier * 2);
        const fluteDepth = tier <= 0 ? 0 : (0.013 + tier * 0.0025);
        const kingProfile = [
            [0.30, 0.20], [0.25, 0.42], [0.18, 0.72], [0.24, 0.94],
            [0.20, 1.06], [0.27, 1.22], [0.28, 1.32], [0.19, 1.34], [0.02, 1.28]
        ];
        const kingLathe = _getCachedPawnGeo(`king_v2_body_t${tier}_${radialSegs}`, () =>
            _buildSculptedGadroonedLatheGeo(kingProfile, radialSegs, 88 + tier * 8, fluteCount, fluteDepth, 0.24, 0.88, 0)
        );
        const kingMesh = new THREE.Mesh(kingLathe, bodyMat);
        kingMesh.castShadow = true;
        kingMesh.receiveShadow = true;
        group.add(kingMesh);

        // 24K Gold Mantle Collar & Crown Rim
        const collar = new THREE.Mesh(_getCachedPawnGeo(`king_v2_col_${radialSegs}`, () => new THREE.TorusGeometry(0.245, 0.022, 24, radialSegs)), trimMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.94;
        group.add(collar);

        const crownRim = new THREE.Mesh(_getCachedPawnGeo(`king_v2_crim_${radialSegs}`, () => new THREE.TorusGeometry(0.275, 0.022, 24, radialSegs)), trimMat);
        crownRim.rotation.x = Math.PI / 2;
        crownRim.position.y = 1.28;
        group.add(crownRim);

        // Royal Crimson Velvet Cushion Dome
        const cushion = new THREE.Mesh(_getCachedPawnGeo('king_v2_cushion', () => new THREE.SphereGeometry(0.19, 48, 36)), velvetMat);
        cushion.position.y = 1.32;
        group.add(cushion);

        // 8 Closed Imperial Cathedral Crown Arches + Globus Cruciger Sovereign Cross
        const archCount = tier >= 4 ? 12 : 8;
        const archGeo = _getCachedPawnGeo(`king_v2_arch_${archCount}`, () => new THREE.TorusGeometry(0.205, 0.018, 20, 64, Math.PI));
        for (let i = 0; i < archCount; i++) {
            const arch = new THREE.Mesh(archGeo, trimMat);
            arch.position.y = 1.32;
            arch.rotation.y = (i / archCount) * Math.PI * 2;
            group.add(arch);
        }

        const crossGroup = new THREE.Group();
        crossGroup.position.y = 1.58;
        const crossV = new THREE.Mesh(_getCachedPawnGeo('king_v2_cv', () => new THREE.CylinderGeometry(0.024, 0.028, 0.24, 28)), trimMat);
        const crossH = new THREE.Mesh(_getCachedPawnGeo('king_v2_ch', () => new THREE.CylinderGeometry(0.022, 0.022, 0.18, 28)), trimMat);
        crossH.rotation.z = Math.PI / 2;
        crossH.position.y = 0.04;
        const crossGem = new THREE.Mesh(_getCachedPawnGeo('king_v2_cgem', () => new THREE.OctahedronGeometry(0.046, 2)), gemMat);
        crossGem.position.y = 0.04;
        crossGroup.add(crossV, crossH, crossGem);
        group.add(crossGroup);
        if (tier >= 1) registerAnim(crossGroup, 'crown', 1.8, 1.58);

        if (tier >= 2) {
            // Planted Ceremonial Front Greatsword + 4 Sculpted Shoulder Pauldrons
            const swordBlade = new THREE.Mesh(_getSculptedBroadSwordBladeGeo(0.68, 0.044), trimMat);
            swordBlade.position.set(0, 0.56, 0.27);
            const swordGuard = new THREE.Mesh(_getCachedPawnGeo('king_v2_sguard', () => new THREE.CylinderGeometry(0.020, 0.024, 0.28, 24)), trimMat);
            swordGuard.rotation.z = Math.PI / 2;
            swordGuard.position.set(0, 0.90, 0.27);
            const swordPommel = new THREE.Mesh(_getCachedPawnGeo('king_v2_spom', () => new THREE.OctahedronGeometry(0.042, 2)), gemMat);
            swordPommel.position.set(0, 1.02, 0.27);
            group.add(swordBlade, swordGuard, swordPommel);

            const shGeo = _getSculptedShieldPauldronGeo(0.84);
            for (let i = 0; i < 4; i++) {
                const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
                const sh = new THREE.Mesh(shGeo, trimMat);
                sh.position.set(Math.cos(ang) * 0.23, 0.88, Math.sin(ang) * 0.23);
                sh.rotation.y = -ang + Math.PI / 2;
                group.add(sh);
            }
        }

        if (tier >= 3) {
            // Bilateral Sculpted Imperial Eagle Wings
            _addBilateralRoyalWings(group, tier, 0.23, 0.90, -0.05, 1.08, trimMat, gemMat, velvetMat);
        }

        if (tier >= 4) {
            // Radiant 12-Ray Sovereign Sunburst Halo Behind the Imperial Crown
            _addCleanBackHaloCrest(group, registerAnim, 1.32, -0.16, 0.32, 12, trimMat, gemMat);
        }

        group.userData.animatedNodes = animatedNodes;
        return group;
    }

    // ========================================================================
    // 6. GRANDMASTER (⚔️♚) — SUPREME WAR-EMPEROR (VISIBLY SUPERIOR TO KING)
    // ========================================================================
    if (pType === 'grandmaster') {
        const fluteCount = 16 + tier * 2;
        const fluteDepth = 0.015 + tier * 0.0025;
        const gmProfile = [
            [0.32, 0.20], [0.27, 0.42], [0.20, 0.72], [0.27, 0.96],
            [0.22, 1.08], [0.30, 1.24], [0.31, 1.35], [0.22, 1.38], [0.02, 1.32]
        ];
        const gmLathe = _getCachedPawnGeo(`gm_v2_body_t${tier}_${radialSegs}`, () =>
            _buildSculptedGadroonedLatheGeo(gmProfile, radialSegs, 96 + tier * 8, fluteCount, fluteDepth, 0.24, 0.92, 1.6)
        );
        const gmMesh = new THREE.Mesh(gmLathe, bodyMat);
        gmMesh.castShadow = true;
        gmMesh.receiveShadow = true;
        group.add(gmMesh);

        // Heavy 24K Gold War-Gorget & Crown Rim
        const gorget = new THREE.Mesh(_getCachedPawnGeo(`gm_v2_gorget_${radialSegs}`, () => new THREE.TorusGeometry(0.272, 0.024, 24, radialSegs)), trimMat);
        gorget.rotation.x = Math.PI / 2;
        gorget.position.y = 0.96;
        group.add(gorget);

        const crownRim = new THREE.Mesh(_getCachedPawnGeo(`gm_v2_crim_${radialSegs}`, () => new THREE.TorusGeometry(0.302, 0.024, 24, radialSegs)), trimMat);
        crownRim.rotation.x = Math.PI / 2;
        crownRim.position.y = 1.30;
        group.add(crownRim);

        // Twin Crossed 3D Bevelled Imperial War-Halberds Behind the Conqueror Torso
        const shaftGeo = _getCachedPawnGeo('gm_v2_halberd_shaft', () => new THREE.CylinderGeometry(0.018, 0.022, 1.36, 24));
        const tipGeo = _getSculptedBroadSwordBladeGeo(0.28, 0.035);
        const axeGeo = _getSculptedHalberdAxeGeo();
        for (const s of [-1, 1]) {
            const hGroup = new THREE.Group();
            hGroup.position.set(0, 0.86, -0.14);
            hGroup.rotation.z = s * 0.48;

            const shaft = new THREE.Mesh(shaftGeo, trimMat);
            hGroup.add(shaft);

            const spearTip = new THREE.Mesh(tipGeo, gemMat);
            spearTip.position.y = 0.74;
            hGroup.add(spearTip);

            const axeBlade = new THREE.Mesh(axeGeo, trimMat);
            axeBlade.scale.set(s, 1.0, 1.0);
            axeBlade.position.set(s * 0.075, 0.52, 0);
            hGroup.add(axeBlade);

            group.add(hGroup);
        }

        // 10-to-16 Spire Jagged Conqueror War-Crown + Crimson Ruby War-Crest
        const spireCount = 10 + tier * 2;
        const spireGeo = _getCachedPawnGeo(`gm_v2_spire_t${tier}`, () => new THREE.ConeGeometry(0.030, 0.24 + tier * 0.01, 24));
        for (let i = 0; i < spireCount; i++) {
            const ang = (i / spireCount) * Math.PI * 2;
            const r = 0.285;
            const sp = new THREE.Mesh(spireGeo, i % 2 === 0 ? trimMat : velvetMat);
            sp.position.set(Math.cos(ang) * r, 1.40, Math.sin(ang) * r);
            sp.rotation.z = -Math.cos(ang) * 0.22;
            sp.rotation.x = Math.sin(ang) * 0.22;
            group.add(sp);
        }

        // Central Horned Conqueror Ruby Apex Finial
        const apexGroup = new THREE.Group();
        apexGroup.position.y = 1.58;
        const apexRuby = new THREE.Mesh(_getCachedPawnGeo('gm_v2_ruby', () => new THREE.OctahedronGeometry(0.078, 2)), gemMat);
        apexRuby.scale.set(0.88, 1.55, 0.88);
        const apexHorns = new THREE.Mesh(_getCachedPawnGeo('gm_v2_horns', () => new THREE.TorusGeometry(0.12, 0.018, 20, 56, Math.PI * 1.25)), trimMat);
        apexHorns.rotation.z = Math.PI * 0.88;
        apexGroup.add(apexRuby, apexHorns);
        group.add(apexGroup);
        registerAnim(apexGroup, 'crown', 2.2, 1.58);

        // 4 Sculpted Dragon-Shield Pauldrons on Torso
        const shGeo = _getSculptedShieldPauldronGeo(0.92);
        for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2;
            const sh = new THREE.Mesh(shGeo, i % 2 === 0 ? trimMat : velvetMat);
            sh.position.set(Math.cos(ang) * 0.26, 0.84, Math.sin(ang) * 0.26);
            sh.rotation.y = -ang + Math.PI / 2;
            sh.rotation.x = -0.15;
            group.add(sh);
        }

        if (tier >= 2) {
            // Bilateral Sculpted Dragon-Emperor Wings
            _addBilateralRoyalWings(group, Math.max(3, tier), 0.25, 0.92, -0.06, 1.15, trimMat, gemMat, velvetMat);
        }

        if (tier >= 3) {
            // Blazing Crimson-Gold War-Halo Behind the Conqueror Crown
            _addCleanBackHaloCrest(group, registerAnim, 1.36, -0.18, 0.35, 16, trimMat, gemMat);
        }

        group.userData.animatedNodes = animatedNodes;
        return group;
    }

    // ========================================================================
    // 7. LEGEND (👑⚡) — OMNIPOTENT SERAPHIM ARCHON GOD-TIER (PINNACLE MODEL)
    // ========================================================================
    const fluteCount = 18 + tier * 2;
    const fluteDepth = 0.016 + tier * 0.003;
    const legProfile = [
        [0.33, 0.20], [0.28, 0.42], [0.20, 0.70], [0.28, 0.94],
        [0.22, 1.08], [0.31, 1.26], [0.33, 1.38], [0.23, 1.42], [0.02, 1.36]
    ];
    const legLathe = _getCachedPawnGeo(`legend_v2_body_t${tier}_${radialSegs}`, () =>
        _buildSculptedGadroonedLatheGeo(legProfile, radialSegs, 104 + tier * 8, fluteCount, fluteDepth, 0.24, 0.92, 2.4)
    );
    const legMesh = new THREE.Mesh(legLathe, bodyMat);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    group.add(legMesh);

    // 24K Gold Archon Collar & Supernova Crown Rim
    const archonCollar = new THREE.Mesh(_getCachedPawnGeo(`leg_v2_col_${radialSegs}`, () => new THREE.TorusGeometry(0.282, 0.025, 24, radialSegs)), trimMat);
    archonCollar.rotation.x = Math.PI / 2;
    archonCollar.position.y = 0.94;
    group.add(archonCollar);

    const archonRim = new THREE.Mesh(_getCachedPawnGeo(`leg_v2_crim_${radialSegs}`, () => new THREE.TorusGeometry(0.322, 0.025, 24, radialSegs)), trimMat);
    archonRim.rotation.x = Math.PI / 2;
    archonRim.position.y = 1.34;
    group.add(archonRim);

    // Giant Central Bevelled 3D Excalibur God-Sword with Winged Crossguard Anchored Down Front Armor
    const excaliburGroup = new THREE.Group();
    excaliburGroup.position.set(0, 0.78, 0.28);
    const exBlade = new THREE.Mesh(_getSculptedBroadSwordBladeGeo(0.92, 0.052), gemMat);
    exBlade.position.y = -0.10;
    const exGuardWingL = new THREE.Mesh(_getSculptedRoyalWingGeo(0.42), trimMat);
    exGuardWingL.position.set(-0.11, 0.34, 0.01);
    exGuardWingL.rotation.z = 0.35;
    const exGuardWingR = new THREE.Mesh(_getSculptedRoyalWingGeo(0.42), trimMat);
    exGuardWingR.scale.x = -1;
    exGuardWingR.position.set(0.11, 0.34, 0.01);
    exGuardWingR.rotation.z = -0.35;
    const exPommel = new THREE.Mesh(_getCachedPawnGeo('leg_v2_expom', () => new THREE.OctahedronGeometry(0.052, 2)), trimMat);
    exPommel.position.y = 0.50;
    excaliburGroup.add(exBlade, exGuardWingL, exGuardWingR, exPommel);
    group.add(excaliburGroup);

    // Multi-Tiered Bilateral Six-Winged Seraphim Archangel Mantle (`ExtrudeGeometry` with 3D Bevels!)
    const wingTiers = Math.min(3, 1 + Math.floor((tier + 1) / 2));
    const baseWingGeo = _getSculptedRoyalWingGeo(1.18);
    for (const side of [-1, 1]) {
        for (let l = 0; l < wingTiers; l++) {
            const wMesh = new THREE.Mesh(baseWingGeo, l % 2 === 0 ? trimMat : gemMat);
            const scaleMul = 0.88 + l * 0.20;
            wMesh.scale.set(side * scaleMul, scaleMul, 1.0);
            wMesh.position.set(
                side * (0.25 + l * 0.06),
                0.76 + l * 0.18,
                -0.06 - l * 0.04
            );
            wMesh.rotation.y = -side * (0.24 + l * 0.08);
            wMesh.rotation.z = -side * (0.26 - l * 0.22);
            wMesh.castShadow = true;
            group.add(wMesh);
        }
    }

    // 14-to-20 Spire Celestial Supernova Archon Crown
    const crownSpikes = 14 + tier * 2;
    const cSpikeGeo = _getCachedPawnGeo(`leg_v2_spike_t${tier}`, () => new THREE.ConeGeometry(0.030, 0.26 + tier * 0.01, 24));
    for (let i = 0; i < crownSpikes; i++) {
        const ang = (i / crownSpikes) * Math.PI * 2;
        const r = 0.305;
        const sp = new THREE.Mesh(cSpikeGeo, i % 2 === 0 ? trimMat : gemMat);
        sp.position.set(Math.cos(ang) * r, 1.44, Math.sin(ang) * r);
        sp.rotation.z = -Math.cos(ang) * 0.25;
        sp.rotation.x = Math.sin(ang) * 0.25;
        group.add(sp);
    }

    // Apex Supernova Star-Core & Clean Back Celestial Sunburst Halo
    const supernovaApex = new THREE.Mesh(
        _getCachedPawnGeo('leg_v2_supernova', () => new THREE.OctahedronGeometry(0.088, 2)),
        gemMat
    );
    supernovaApex.scale.set(0.90, 1.55, 0.90);
    supernovaApex.position.y = 1.66;
    group.add(supernovaApex);
    registerAnim(supernovaApex, 'crown', 2.4, 1.66);

    _addCleanBackHaloCrest(group, registerAnim, 1.38, -0.18, 0.38, tier >= 3 ? 16 : 12, trimMat, gemMat);

    group.userData.animatedNodes = animatedNodes;
    return group;
};

/**
 * Immediately refreshes all 3D Piece meshes on the active board across:
 *   - 3D & 3D Max (chess_3d.js)
 *   - Visual (wizardChessEngine.js)
 *   - Visual Max (visualMaxChessEngine.js)
 */
window.refreshAll3DBoardPieces = function () {
    try {
        if (typeof syncPiecesWithEngineState === 'function') {
            syncPiecesWithEngineState();
        }
        if (typeof request3DRender === 'function') {
            request3DRender();
        }
        if (window.wizardChess && typeof window.wizardChess.syncFromActiveEngine === 'function' && window.activeEngine) {
            window.wizardChess._forcePawnModelRebuild = true;
            window.wizardChess.syncFromActiveEngine(window.activeEngine, window.myPlayerColor || 'w', false);
        }
        if (window.visualMaxChess && typeof window.visualMaxChess.syncFromActiveEngine === 'function' && window.activeEngine) {
            window.visualMaxChess._forcePawnModelRebuild = true;
            window.visualMaxChess.syncFromActiveEngine(window.activeEngine, window.myPlayerColor || 'w', false);
        }
    } catch (e) {
        console.warn('refreshAll3DBoardPieces error:', e);
    }
};
window.refreshAll3DBoardPawns = window.refreshAll3DBoardPieces;

/**
 * Generates an intricate High-Polygon 3D-Shaded Winged Chess Frame SVG
 * ("rekka irukkura maari design" — Multi-bladed metallic wings, faceted polygon shield,
 * top royal chess crown/emblem, faceted gemstones, and glowing imperial crest).
 * Supports both:
 *   - 10 Normal High-Polygon Chess Crest Frames (500 - 5,000 Coins)
 *   - 10 Advanced Luxury Winged High-Polygon Chess Frames (10,000 - 50,000 Coins)
 */
window.generateChessFrameSVG = function (frameOrId, opts = {}) {
    const framesList = (FtechSystem && FtechSystem.catalog && Array.isArray(FtechSystem.catalog.frames))
        ? FtechSystem.catalog.frames
        : [];
    const item = (typeof frameOrId === 'object' && frameOrId !== null)
        ? frameOrId
        : (framesList.find(f => f.id === frameOrId) || framesList[0] || {
            id: 'frame_none',
            name: 'No Frame',
            frameCategory: 'default',
            tierIndex: 0,
            border: '#F5D77F',
            accent: '#FFF8E1',
            gemColor: '#FFD54F',
            pieceIcon: '♟',
            wingCount: 0
        });

    const uid = `${item.id || 'frm'}_${Math.floor(Math.random() * 99999)}`;
    const isAdvanced = item.frameCategory === 'advanced' || (item.cost && item.cost >= 10000);
    const isDefault = item.id === 'frame_none' || item.frameCategory === 'default';
    const tierIdx = item.tierIndex || (isAdvanced ? 5 : 1);
    const primary = item.border && !item.border.startsWith('rgba') ? item.border : '#F5D77F';
    const accent = item.accent || '#FFF8E1';
    const gemColor = item.gemColor || '#00E5FF';
    const pieceIcon = item.pieceIcon || '♚';
    const wingCount = typeof item.wingCount === 'number' ? item.wingCount : (isAdvanced ? 8 : 3);
    const overlayOnly = !!opts.overlayOnly;

    if (isDefault && overlayOnly) {
        return '';
    }

    // Build Left & Right High-Polygon Multi-Feathered Wings ("rekka")
    let leftWingsSvg = '';
    let rightWingsSvg = '';

    if (!isDefault && wingCount > 0) {
        for (let w = 0; w < wingCount; w++) {
            const t = wingCount > 1 ? w / (wingCount - 1) : 0.5;
            // Spread angle and reach scale progressively with tier & advanced status
            const reach = isAdvanced
                ? (58 + (1 - Math.abs(t - 0.35)) * 28 + tierIdx * 1.4)
                : (38 + (1 - Math.abs(t - 0.4)) * 16 + tierIdx * 1.1);
            const yAnchor = 100 + (t - 0.45) * (isAdvanced ? 50 : 34);
            const yTip = yAnchor - (isAdvanced ? (32 - t * 58) : (18 - t * 32));
            const bladeWidth = isAdvanced ? (11.5 - t * 3.5) : (8.5 - t * 2.5);

            const lx0 = 66;
            const ly0 = yAnchor;
            const lxMid = Math.max(4, lx0 - reach * 0.56);
            const lyMid = yTip - bladeWidth * 0.9;
            const lxTip = Math.max(2, lx0 - reach);
            const lyTip = yTip;
            const lxLow = Math.max(8, lx0 - reach * 0.48);
            const lyLow = yAnchor + bladeWidth * 0.85;

            const rx0 = 134;
            const rxMid = Math.min(196, rx0 + reach * 0.56);
            const rxTip = Math.min(198, rx0 + reach);
            const rxLow = Math.min(192, rx0 + reach * 0.48);

            const fillGrad = (w % 2 === 0) ? `url(#wingGold_${uid})` : `url(#wingPrimary_${uid})`;

            // Left high-poly faceted wing blade (upper + lower facet for 3D polygon bevel look)
            leftWingsSvg += `
                <polygon points="${lx0},${ly0} ${lxMid},${lyMid} ${lxTip},${lyTip} ${lxLow},${lyLow}"
                         fill="${fillGrad}" stroke="${accent}" stroke-width="${isAdvanced ? 1.15 : 0.9}" stroke-linejoin="round" opacity="${0.96 - t * 0.08}"/>
                <polygon points="${lx0},${ly0} ${lxMid},${lyMid} ${lxTip},${lyTip}"
                         fill="rgba(255,255,255,0.26)" />
                <line x1="${lx0}" y1="${ly0}" x2="${lxTip}" y2="${lyTip}" stroke="${accent}" stroke-width="0.85" opacity="0.8"/>
            `;

            // Right high-poly faceted wing blade
            rightWingsSvg += `
                <polygon points="${rx0},${ly0} ${rxMid},${lyMid} ${rxTip},${lyTip} ${rxLow},${lyLow}"
                         fill="${fillGrad}" stroke="${accent}" stroke-width="${isAdvanced ? 1.15 : 0.9}" stroke-linejoin="round" opacity="${0.96 - t * 0.08}"/>
                <polygon points="${rx0},${ly0} ${rxMid},${lyMid} ${rxTip},${lyTip}"
                         fill="rgba(255,255,255,0.26)" />
                <line x1="${rx0}" y1="${ly0}" x2="${rxTip}" y2="${lyTip}" stroke="${accent}" stroke-width="0.85" opacity="0.8"/>
            `;

            // Wingtip faceted diamond crystals on Advanced Luxury frames (and top wing of high Normal frames)
            if ((isAdvanced && w % 2 === 0) || (!isAdvanced && tierIdx >= 6 && w === 0)) {
                leftWingsSvg += `<polygon points="${lxTip},${lyTip - 3.6} ${lxTip + 3.6},${lyTip} ${lxTip},${lyTip + 3.6} ${lxTip - 3.6},${lyTip}" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.7"/>`;
                rightWingsSvg += `<polygon points="${rxTip},${lyTip - 3.6} ${rxTip + 3.6},${lyTip} ${rxTip},${lyTip + 3.6} ${rxTip - 3.6},${lyTip}" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.7"/>`;
            }
        }
    }

    // Secondary Inner Seraphim/Mecha Wing Layer for Advanced Luxury Frames
    let innerSubWingsSvg = '';
    if (isAdvanced) {
        const subSpikes = 4 + Math.floor(tierIdx / 3);
        for (let s = 0; s < subSpikes; s++) {
            const ang = ((s / (subSpikes - 1)) - 0.5) * 1.15;
            const rIn = 44;
            const rOut = 64 + (tierIdx * 0.8);
            for (const dir of [-1, 1]) {
                const baseAng = dir === -1 ? Math.PI + ang : ang;
                const x1 = 100 + Math.cos(baseAng - 0.09) * rIn;
                const y1 = 100 + Math.sin(baseAng - 0.09) * rIn;
                const x2 = 100 + Math.cos(baseAng) * rOut;
                const y2 = 100 + Math.sin(baseAng) * rOut;
                const x3 = 100 + Math.cos(baseAng + 0.09) * rIn;
                const y3 = 100 + Math.sin(baseAng + 0.09) * rIn;
                innerSubWingsSvg += `<polygon points="${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}" fill="url(#wingGold_${uid})" stroke="${accent}" stroke-width="0.8" opacity="0.88"/>`;
            }
        }
    }

    // High-Polygon Faceted Outer & Inner Shield Vertices
    const polySides = isDefault ? 16 : (isAdvanced ? 12 : (8 + (tierIdx % 3) * 2));
    const buildPolygonPoints = (radius, rotOffset = 0) => {
        const pts = [];
        for (let i = 0; i < polySides; i++) {
            const a = (i / polySides) * Math.PI * 2 + rotOffset - Math.PI / 2;
            pts.push(`${(100 + Math.cos(a) * radius).toFixed(1)},${(100 + Math.sin(a) * radius).toFixed(1)}`);
        }
        return pts.join(' ');
    };

    // Faceted Bevel Segments around the Ring for True 3D High-Poly Geometry Look
    let bevelFacetsSvg = '';
    const rOuter = isAdvanced ? 47 : 44;
    const rInner = 35;
    for (let i = 0; i < polySides; i++) {
        const a1 = (i / polySides) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / polySides) * Math.PI * 2 - Math.PI / 2;
        const ox1 = 100 + Math.cos(a1) * rOuter;
        const oy1 = 100 + Math.sin(a1) * rOuter;
        const ox2 = 100 + Math.cos(a2) * rOuter;
        const oy2 = 100 + Math.sin(a2) * rOuter;
        const ix2 = 100 + Math.cos(a2) * rInner;
        const iy2 = 100 + Math.sin(a2) * rInner;
        const ix1 = 100 + Math.cos(a1) * rInner;
        const iy1 = 100 + Math.sin(a1) * rInner;
        const shade = i % 2 === 0 ? `url(#wingPrimary_${uid})` : `url(#wingGold_${uid})`;
        bevelFacetsSvg += `<polygon points="${ox1.toFixed(1)},${oy1.toFixed(1)} ${ox2.toFixed(1)},${oy2.toFixed(1)} ${ix2.toFixed(1)},${iy2.toFixed(1)} ${ix1.toFixed(1)},${iy1.toFixed(1)}" fill="${shade}" stroke="${accent}" stroke-width="0.9"/>`;

        if (!isDefault && (isAdvanced || i % 2 === 0)) {
            bevelFacetsSvg += `<circle cx="${ox1.toFixed(1)}" cy="${oy1.toFixed(1)}" r="${isAdvanced ? 2.4 : 1.7}" fill="${i % 2 === 0 ? gemColor : accent}" stroke="#09080C" stroke-width="0.6"/>`;
        }
    }

    // Top Sovereign Chess Crown & Bottom Pedestal Tail
    let topCrownSvg = '';
    let bottomTailSvg = '';
    if (!isDefault) {
        if (isAdvanced) {
            topCrownSvg = `
                <g class="frame-top-crown">
                    <!-- Imperial 5-Spire Winged Chess Crown -->
                    <polygon points="74,56 66,34 84,45 92,26 100,42 108,26 116,45 134,34 126,56"
                             fill="url(#wingGold_${uid})" stroke="${accent}" stroke-width="1.3" stroke-linejoin="round"/>
                    <polygon points="100,15 106,28 100,36 94,28" fill="${gemColor}" stroke="#FFFFFF" stroke-width="1"/>
                    <circle cx="66" cy="33" r="2.8" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.7"/>
                    <circle cx="134" cy="33" r="2.8" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.7"/>
                    <circle cx="100" cy="48" r="3.4" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.8"/>
                </g>
            `;
            bottomTailSvg = `
                <g class="frame-bottom-crest">
                    <polygon points="74,143 100,156 126,143 116,168 100,184 84,168"
                             fill="url(#wingPrimary_${uid})" stroke="${accent}" stroke-width="1.2" stroke-linejoin="round"/>
                    <polygon points="86,146 100,176 114,146 100,154"
                             fill="url(#wingGold_${uid})" stroke="${accent}" stroke-width="0.9"/>
                    <polygon points="100,152 105,161 100,170 95,161" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.9"/>
                </g>
            `;
        } else {
            topCrownSvg = `
                <g class="frame-top-crown">
                    <polygon points="82,58 78,42 91,49 100,34 109,49 122,42 118,58"
                             fill="url(#wingPrimary_${uid})" stroke="${accent}" stroke-width="1.1" stroke-linejoin="round"/>
                    <polygon points="100,30 104,38 100,44 96,38" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.8"/>
                </g>
            `;
            bottomTailSvg = `
                <g class="frame-bottom-crest">
                    <polygon points="84,142 100,152 116,142 108,160 100,168 92,160"
                             fill="url(#wingPrimary_${uid})" stroke="${accent}" stroke-width="1" stroke-linejoin="round"/>
                    <circle cx="100" cy="154" r="3" fill="${gemColor}" stroke="#FFFFFF" stroke-width="0.7"/>
                </g>
            `;
        }
    }

    // Center preview medallion (hidden when rendered as an overlay around an existing HUD/Profile avatar)
    const royalFiligreeRingSvg = isDefault ? '' : `
        <circle cx="100" cy="100" r="${rOuter + 5.5}" fill="none" stroke="${primary}" stroke-width="${isAdvanced ? 1.15 : 0.75}" stroke-dasharray="${isAdvanced ? '8 3 2 3' : '5 4'}" opacity="${isAdvanced ? 0.85 : 0.6}"/>
        <polygon points="${buildPolygonPoints(rOuter + (isAdvanced ? 4.2 : 2.8), Math.PI / polySides)}" fill="none" stroke="${gemColor}" stroke-width="${isAdvanced ? 0.9 : 0.6}" opacity="0.55"/>
    `;

    const centerPortraitSvg = overlayOnly ? '' : `
        <circle cx="100" cy="100" r="34" fill="url(#centerCore_${uid})" stroke="${primary}" stroke-width="1.2" opacity="0.96"/>
        <circle cx="100" cy="100" r="29.5" fill="none" stroke="${accent}" stroke-width="0.95" stroke-dasharray="3.5 2" opacity="0.78"/>
        <circle cx="100" cy="100" r="24" fill="none" stroke="${gemColor}" stroke-width="0.55" opacity="0.45"/>
        <text x="100" y="109" text-anchor="middle" font-size="${isDefault ? '24' : '27'}" fill="${accent}" style="filter:drop-shadow(0 2px 6px rgba(0,0,0,0.92));">${pieceIcon}</text>
    `;

    const haloAuraSvg = isAdvanced ? `
        <circle cx="100" cy="100" r="69" fill="none" stroke="${primary}" stroke-width="1.2" stroke-dasharray="6 3 2 3" opacity="0.62"/>
        <circle cx="100" cy="100" r="59" fill="none" stroke="${gemColor}" stroke-width="0.95" stroke-dasharray="2 5" opacity="0.58"/>
        <polygon points="100,24 103.5,31 100,35 96.5,31" fill="${accent}" opacity="0.9"/>
        <polygon points="100,176 103.5,169 100,165 96.5,169" fill="${accent}" opacity="0.9"/>
    ` : (!isDefault && tierIdx >= 5 ? `
        <circle cx="100" cy="100" r="56" fill="none" stroke="${primary}" stroke-width="0.85" stroke-dasharray="4 4" opacity="0.48"/>
    ` : '');

    return `
        <svg viewBox="0 0 200 200" class="chess-winged-frame-svg ${isAdvanced ? 'is-advanced-winged-frame' : 'is-normal-crest-frame'}" aria-hidden="true">
            <defs>
                <linearGradient id="wingPrimary_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="${accent}"/>
                    <stop offset="44%" stop-color="${primary}"/>
                    <stop offset="100%" stop-color="#111018"/>
                </linearGradient>
                <linearGradient id="wingGold_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#FFFDF5"/>
                    <stop offset="38%" stop-color="#FFE082"/>
                    <stop offset="76%" stop-color="${primary}"/>
                    <stop offset="100%" stop-color="#3F2D07"/>
                </linearGradient>
                <radialGradient id="centerCore_${uid}" cx="50%" cy="35%" r="68%">
                    <stop offset="0%" stop-color="#272730"/>
                    <stop offset="60%" stop-color="#111116"/>
                    <stop offset="100%" stop-color="#050508"/>
                </radialGradient>
            </defs>
            ${haloAuraSvg}
            <g class="frame-wings-group">
                ${leftWingsSvg}
                ${rightWingsSvg}
                ${innerSubWingsSvg}
            </g>
            ${bottomTailSvg}
            ${royalFiligreeRingSvg}
            <polygon points="${buildPolygonPoints(rOuter + 2)}" fill="none" stroke="${accent}" stroke-width="${isAdvanced ? 1.65 : 1.2}" opacity="0.9"/>
            ${bevelFacetsSvg}
            ${centerPortraitSvg}
            <circle cx="100" cy="100" r="${rInner}" fill="none" stroke="${accent}" stroke-width="1.6"/>
            ${topCrownSvg}
        </svg>
    `;
};

// ====================================================================================
// ROYAL CHESS VISUAL FX TITLE BANNER GENERATOR
// Renders animated heraldic title plaques with metallic foil sweeps, winged crests,
// plasma/lightning arcs, and particle sparks for Store, Profile, and In-Game HUD
// ====================================================================================
window.generateChessTitleBannerHTML = function(titleOrId, opts) {
    const options = opts || {};
    const mode = options.mode || 'store'; // 'store' | 'profile' | 'hud'
    let item = null;
    if (typeof titleOrId === 'object' && titleOrId !== null) {
        item = titleOrId;
    } else if (typeof FtechSystem !== 'undefined' && FtechSystem.catalog && Array.isArray(FtechSystem.catalog.titles)) {
        item = FtechSystem.catalog.titles.find(t => t.id === titleOrId);
    }
    if (!item) {
        item = {
            id: String(titleOrId || 'title_novice'),
            name: 'Novice Duelist',
            subtitle: 'Standard Contender Scroll',
            fxBadge: 'DEFAULT • STANDARD',
            titleCategory: 'default',
            tierIndex: 0,
            cost: 0,
            primary: '#90A4AE',
            accent: '#CFD8DC',
            glow: 'rgba(144,164,174,0.28)',
            emblem: '♟',
            fxType: 'standard',
            rarity: 'Common'
        };
    }

    const isAdv = item.titleCategory === 'advanced' || (item.cost || 0) >= 1500;
    const isDefault = item.id === 'title_novice' || (item.cost || 0) === 0;
    const primary = item.primary || '#FFD54F';
    const accent = item.accent || '#FFFFFF';
    const glow = item.glow || 'rgba(255,213,79,0.5)';
    const emblem = item.emblem || '♚';
    const fxType = item.fxType || (isAdv ? 'omnipotent_supernova' : 'royal_gold');
    const rawName = (item.name || 'Novice Duelist').toUpperCase();

    // Determine a deterministic unique architectural style index (1..9, or 0 for default)
    let archStyle = 0;
    if (!isDefault) {
        if (typeof item.tierIndex === 'number' && item.tierIndex > 0) {
            archStyle = ((item.tierIndex - 1) % 9) + 1;
        } else {
            let hash = 0;
            const idStr = String(item.id || rawName);
            for (let i = 0; i < idStr.length; i++) hash = (hash * 31 + idStr.charCodeAt(i)) % 997;
            archStyle = (hash % 9) + 1;
        }
    }

    // Dynamic single-line font sizing so long titles like "PAWN STORM VANGUARD" NEVER wrap into 2 or 3 lines!
    const charLen = rawName.length;
    const storeFontSize = charLen >= 20 ? '8.2px' : (charLen >= 17 ? '9.0px' : (charLen >= 14 ? '9.8px' : '10.8px'));
    const storeLetterSpacing = charLen >= 18 ? '0.04em' : '0.08em';

    if (mode === 'hud') {
        return `
            <span class="chess-title-fx-hud-pill ${isAdv ? 'is-adv-title-fx' : ''} fx-${fxType}"
                  style="--title-primary:${primary}; --title-accent:${accent}; --title-glow:${glow}; white-space:nowrap;">
                <span class="title-hud-emblem">${emblem}</span>
                <span class="title-hud-label" style="white-space:nowrap;">${rawName}</span>
                <span class="title-hud-shimmer"></span>
            </span>
        `;
    }

    if (mode === 'profile') {
        return `
            <span class="chess-title-fx-profile-badge ${isAdv ? 'is-adv-title-fx' : ''} fx-${fxType}"
                  style="--title-primary:${primary}; --title-accent:${accent}; --title-glow:${glow}; white-space:nowrap;">
                <span class="title-profile-wing left">⚜</span>
                <span class="title-profile-emblem">${emblem}</span>
                <span class="title-profile-text" style="white-space:nowrap;">${rawName}</span>
                <span class="title-profile-wing right">⚜</span>
                <span class="title-foil-sweep"></span>
            </span>
        `;
    }

    const uid = `${String(item.id || 'title').replace(/[^a-zA-Z0-9]/g, '_')}_${Math.floor(Math.random() * 9999)}`;

    // 10 Distinct 3D Heraldic Banner Structures so every title card has a unique silhouette!
    let structureSvg = '';
    if (archStyle === 0) {
        // Style 0: Classic Beveled Contender Scroll
        structureSvg = `
            <rect x="34" y="22" width="212" height="34" rx="7" fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="1.6"/>
            <rect x="39" y="26" width="202" height="26" rx="4" fill="none" stroke="${accent}" stroke-width="0.7" opacity="0.5"/>
            <circle cx="44" cy="39" r="2.2" fill="${accent}"/>
            <circle cx="236" cy="39" r="2.2" fill="${accent}"/>
        `;
    } else if (archStyle === 1) {
        // Style 1: Crossed Rapiers & Winged Heraldic Scroll (Silver Gleam / Tactician)
        structureSvg = `
            <line x1="16" y1="62" x2="72" y2="12" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
            <line x1="264" y1="62" x2="208" y2="12" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
            <polygon points="18,24 42,16 36,39 42,60 18,52 26,39" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1"/>
            <polygon points="262,24 238,16 244,39 238,60 262,52 254,39" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1"/>
            <path d="M36,20 H244 L236,39 L244,58 H36 L44,39 Z" fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2"/>
            <line x1="48" y1="24" x2="232" y2="24" stroke="${accent}" stroke-width="0.8" opacity="0.7"/>
            <line x1="48" y1="54" x2="232" y2="54" stroke="${accent}" stroke-width="0.8" opacity="0.7"/>
        `;
    } else if (archStyle === 2) {
        // Style 2: Spartan Beveled War-Shield & Twin Battle-Spear Plate (Pawn Storm Vanguard)
        structureSvg = `
            <polygon points="6,39 30,27 26,39 30,51" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.1"/>
            <polygon points="274,39 250,27 254,39 250,51" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.1"/>
            <polygon points="122,18 140,6 158,18" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.1"/>
            <polygon points="28,26 48,16 232,16 252,26 260,39 252,52 232,62 48,62 28,52 20,39"
                     fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2.2"/>
            <polygon points="35,29 52,21 228,21 245,29 251,39 245,49 228,57 52,57 35,49 29,39"
                     fill="none" stroke="${accent}" stroke-width="0.85" stroke-dasharray="5 3" opacity="0.75"/>
            <polygon points="140,8 145,15 140,20 135,15" fill="${accent}"/>
        `;
    } else if (archStyle === 3) {
        // Style 3: Dragon-Scale Emerald Crystal Cartouche & Twin Gems (Eminent Expert)
        structureSvg = `
            <polygon points="8,39 24,22 36,39 24,56" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.2"/>
            <polygon points="272,39 256,22 244,39 256,56" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.2"/>
            <path d="M32,19 L140,12 L248,19 L260,39 L248,59 L140,66 L32,59 L20,39 Z"
                  fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2"/>
            <path d="M40,24 L140,18 L240,24 L250,39 L240,54 L140,60 L40,54 L30,39 Z"
                  fill="none" stroke="${accent}" stroke-width="0.8" opacity="0.65"/>
            <polygon points="20,39 27,33 34,39 27,45" fill="${accent}"/>
            <polygon points="260,39 253,33 246,39 253,45" fill="${accent}"/>
        `;
    } else if (archStyle === 4) {
        // Style 4: Swept-Wing Cyber-Lightning Speed Visor (Blitz / Volt)
        structureSvg = `
            <polygon points="4,16 38,22 26,35 2,28" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1"/>
            <polygon points="10,58 38,44 30,35 4,46" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1"/>
            <polygon points="276,16 242,22 254,35 278,28" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1"/>
            <polygon points="270,58 242,44 250,35 276,46" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1"/>
            <polygon points="44,17 252,17 236,61 28,61" fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2.1"/>
            <polyline points="16,14 34,26 24,36 44,48" fill="none" stroke="${accent}" stroke-width="1.6"/>
            <polyline points="264,14 246,26 256,36 236,48" fill="none" stroke="${accent}" stroke-width="1.6"/>
        `;
    } else if (archStyle === 5) {
        // Style 5: Baroque Royal Crowned Cathedral Arch
        structureSvg = `
            <path d="M18,30 L4,14 L28,20 L10,38 L28,48 L8,60 L30,54 Z" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.1"/>
            <path d="M262,30 L276,14 L252,20 L270,38 L252,48 L272,60 L250,54 Z" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.1"/>
            <polygon points="116,17 123,5 132,14 140,2 148,14 157,5 164,17" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.2"/>
            <path d="M30,22 Q140,10 250,22 L258,39 L250,58 Q140,66 30,58 L22,39 Z"
                  fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2.2"/>
            <path d="M38,27 Q140,17 242,27 L248,39 L242,53 Q140,60 38,53 L32,39 Z"
                  fill="none" stroke="${accent}" stroke-width="0.85" opacity="0.7"/>
        `;
    } else if (archStyle === 6) {
        // Style 6: Gothic Spiked Obsidian-Amethyst Dreadplate
        structureSvg = `
            <polygon points="4,39 26,12 22,32 34,20 30,58 22,46 26,66" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.1"/>
            <polygon points="276,39 254,12 258,32 246,20 250,58 258,46 254,66" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.1"/>
            <polygon points="32,16 65,21 140,13 215,21 248,16 258,39 248,62 215,57 140,65 65,57 32,62 22,39"
                     fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2.1"/>
            <polygon points="140,4 146,14 140,19 134,14" fill="${accent}"/>
            <polygon points="140,74 146,64 140,59 134,64" fill="${accent}"/>
        `;
    } else if (archStyle === 7) {
        // Style 7: 24K Celestial Phoenix-Wing Sunburst Sovereign
        structureSvg = `
            <path d="M34,24 L2,6 L14,22 L0,26 L16,36 L4,44 L22,48 L12,60 L36,54 Z" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.2"/>
            <path d="M246,24 L278,6 L266,22 L280,26 L264,36 L276,44 L258,48 L268,60 L244,54 Z" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.2"/>
            <polygon points="110,18 120,6 130,15 140,1 150,15 160,6 170,18" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.2"/>
            <polygon points="34,18 246,18 260,39 246,60 34,60 20,39"
                     fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2.4"/>
            <rect x="42" y="23" width="196" height="32" rx="14" fill="none" stroke="${accent}" stroke-width="0.9" stroke-dasharray="6 3" opacity="0.8"/>
        `;
    } else if (archStyle === 8) {
        // Style 8: Astral Diamond Monument & Twin Orbital Halos
        structureSvg = `
            <ellipse cx="24" cy="39" rx="18" ry="18" fill="none" stroke="${accent}" stroke-width="1.3" stroke-dasharray="4 3"/>
            <ellipse cx="256" cy="39" rx="18" ry="18" fill="none" stroke="${accent}" stroke-width="1.3" stroke-dasharray="4 3"/>
            <polygon points="14,39 24,25 34,39 24,53" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.3"/>
            <polygon points="266,39 256,25 246,39 256,53" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.3"/>
            <polygon points="34,15 246,15 256,27 256,51 246,63 34,63 24,51 24,27"
                     fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2.3"/>
            <polygon points="140,2 148,13 140,18 132,13" fill="${accent}"/>
        `;
    } else {
        // Style 9: Six-Winged Seraphim Imperial Throne Reliquary
        structureSvg = `
            <path d="M38,20 L0,2 L14,18 L0,24 L16,34 L2,44 L18,48 L6,64 L38,56 Z" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.3"/>
            <path d="M242,20 L280,2 L266,18 L280,24 L264,34 L278,44 L262,48 L274,64 L242,56 Z" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.3"/>
            <path d="M106,18 L114,4 L126,15 L140,1 L154,15 L166,4 L174,18 Z" fill="url(#tWing_${uid})" stroke="${accent}" stroke-width="1.4"/>
            <circle cx="114" cy="3.5" r="2" fill="#FFF"/>
            <circle cx="140" cy="1.5" r="2.5" fill="#FFF"/>
            <circle cx="166" cy="3.5" r="2" fill="#FFF"/>
            <path d="M36,16 L140,11 L244,16 L262,39 L244,62 L140,67 L36,62 L18,39 Z"
                  fill="url(#tPlate_${uid})" stroke="url(#tWing_${uid})" stroke-width="2.5"/>
            <path d="M44,22 L140,17 L236,22 L250,39 L236,56 L140,61 L44,56 L30,39 Z"
                  fill="none" stroke="${accent}" stroke-width="1" stroke-dasharray="5 2" opacity="0.85"/>
        `;
    }

    return `
        <div class="chess-title-fx-plaque ${isAdv ? 'is-adv-title-plaque' : 'is-normal-title-plaque'} fx-${fxType} title-arch-${archStyle}"
             style="--title-primary:${primary}; --title-accent:${accent}; --title-glow:${glow};">
            <svg viewBox="0 0 280 78" class="chess-title-fx-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="tWing_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${accent}"/>
                        <stop offset="52%" stop-color="${primary}"/>
                        <stop offset="100%" stop-color="#14101E"/>
                    </linearGradient>
                    <linearGradient id="tPlate_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stop-color="#090812"/>
                        <stop offset="50%" stop-color="#1D172C"/>
                        <stop offset="100%" stop-color="#090812"/>
                    </linearGradient>
                </defs>
                ${structureSvg}
            </svg>
            <div class="chess-title-fx-content" style="white-space:nowrap; flex-wrap:nowrap; gap:5px; padding:0 26px;">
                <span class="chess-title-fx-emblem" style="flex-shrink:0; font-size:11px;">${emblem}</span>
                <span class="chess-title-fx-name" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:${storeFontSize}; letter-spacing:${storeLetterSpacing}; line-height:1.1;">${rawName}</span>
                <span class="chess-title-fx-emblem" style="flex-shrink:0; font-size:11px;">${emblem}</span>
            </div>
            <div class="chess-title-fx-shimmer"></div>
            <div class="chess-title-fx-sparks">
                <span class="t-spark s1"></span>
                <span class="t-spark s2"></span>
                <span class="t-spark s3"></span>
                <span class="t-spark s4"></span>
            </div>
        </div>
    `;
};

// ============================================================================
// MEERASH-CHESS V6: GUEST ACCOUNT UPGRADE, PROVIDER LINKING & CONFLICT MERGE
// ============================================================================
Object.assign(FtechSystem, {
    async startGuestSession() {
        if (typeof navigator !== 'undefined' && navigator.onLine && typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && typeof firebase.auth === 'function') {
            try {
                const cred = await firebase.auth().signInAnonymously();
                if (cred && cred.user) {
                    this.currentUser = cred.user;
                    this.sessionActive = true;
                    this.authSkipped = false;
                    this.account.uid = cred.user.uid;
                    this.account.isGuest = true;
                    this.account.authProviders = ['anonymous'];
                    this.saveData();
                    return { mode: 'online_anonymous', uid: cred.user.uid };
                }
            } catch (e) {
                console.warn('[GuestAuth] signInAnonymously fallback to offline guest:', e.message);
            }
        }
        // Offline Pending Guest Mode
        this.authSkipped = true;
        this.sessionActive = false;
        this.account.isGuest = true;
        this.account.pendingCloudSync = true;
        this.account.authProviders = ['offline_guest'];
        if (!this.account.uid) {
            this.account.uid = 'local_guest_' + Math.random().toString(36).slice(2, 10);
        }
        this.saveData();
        return { mode: 'offline_pending_guest', uid: this.account.uid };
    },

    getLinkedProviders() {
        if (this.currentUser && Array.isArray(this.currentUser.providerData) && this.currentUser.providerData.length > 0) {
            return this.currentUser.providerData.map((p) => p.providerId).filter(Boolean);
        }
        return Array.isArray(this.account.authProviders) ? this.account.authProviders : [];
    },

    isAnonymousGuest() {
        if (this.currentUser && this.currentUser.isAnonymous) return true;
        const providers = this.getLinkedProviders();
        if (providers.includes('google.com') || providers.includes('facebook.com') || providers.includes('password')) {
            return false;
        }
        return Boolean(this.account.isGuest || this.authSkipped);
    },

    async linkGuestWithProvider(providerName) {
        const isFacebook = String(providerName).toLowerCase().includes('facebook');
        if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length || typeof firebase.auth !== 'function') {
            if (typeof showToast === 'function') {
                showToast('Cloud Auth SDK not connected in local preview mode.');
            }
            return { ok: false, reason: 'sdk_unavailable' };
        }

        const provider = isFacebook
            ? new firebase.auth.FacebookAuthProvider()
            : new firebase.auth.GoogleAuthProvider();
        if (isFacebook && provider.addScope) {
            provider.addScope('public_profile');
            provider.addScope('email');
        }

        const auth = firebase.auth();
        let currentUser = auth.currentUser;

        // If user was an Offline Pending Guest, promote to anonymous Firebase session before linking
        if (!currentUser) {
            try {
                const anonRes = await auth.signInAnonymously();
                currentUser = anonRes.user;
            } catch (e) {}
        }

        // Retain Guest Firebase ID Token BEFORE any sign-in switch for dual-token conflict merge
        let retainedGuestIdToken = null;
        let retainedGuestUid = currentUser ? currentUser.uid : this.account.uid;
        if (currentUser && typeof currentUser.getIdToken === 'function') {
            try {
                retainedGuestIdToken = await currentUser.getIdToken();
            } catch (e) {}
        }

        try {
            let linkResult;
            if (currentUser && currentUser.isAnonymous && typeof currentUser.linkWithPopup === 'function') {
                linkResult = await currentUser.linkWithPopup(provider);
            } else {
                linkResult = await auth.signInWithPopup(provider);
            }

            const linkedUser = linkResult.user;
            this.currentUser = linkedUser;
            this.sessionActive = true;
            this.account.uid = linkedUser.uid;
            this.account.isGuest = false;
            this.account.authProviders = (linkedUser.providerData || []).map((p) => p.providerId);
            this.saveData();

            if (typeof showToast === 'function') {
                showToast(`ACCOUNT UPGRADED & LINKED WITH ${isFacebook ? 'FACEBOOK' : 'GOOGLE'}!`);
            }
            if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
            return { ok: true, uid: linkedUser.uid, providers: this.account.authProviders };
        } catch (err) {
            if (err && (err.code === 'auth/credential-already-in-use' || err.code === 'auth/email-already-in-use')) {
                this._pendingConflictState = {
                    guestUid: retainedGuestUid,
                    guestFirebaseIdToken: retainedGuestIdToken || `emulator:${retainedGuestUid}:anonymous`,
                    pendingCredential: err.credential || null,
                    providerName: isFacebook ? 'Facebook' : 'Google'
                };
                if (typeof openAccountConflictModal === 'function') {
                    openAccountConflictModal(this._pendingConflictState);
                }
                return { ok: false, code: 'CONFLICT_DETECTED' };
            }
            if (typeof showToast === 'function') {
                showToast(`Account linking failed: ${err.message || 'Unknown error'}`);
            }
            return { ok: false, error: err.message };
        }
    },

    async resolveAccountConflict(choice) {
        const state = this._pendingConflictState;
        if (!state) return { ok: false, error: 'No pending conflict state' };

        if (choice === 'cancel') {
            this._pendingConflictState = null;
            if (typeof closeAccountConflictModal === 'function') closeAccountConflictModal();
            return { ok: true, action: 'cancelled' };
        }

        let targetIdToken = state.targetFirebaseIdToken || null;
        if (!targetIdToken && state.pendingCredential && typeof firebase !== 'undefined' && firebase.auth) {
            try {
                const signInRes = await firebase.auth().signInWithCredential(state.pendingCredential);
                if (signInRes && signInRes.user) {
                    this.currentUser = signInRes.user;
                    targetIdToken = await signInRes.user.getIdToken();
                }
            } catch (e) {
                return { ok: false, error: e.message };
            }
        }

        if (choice === 'switch_only') {
            this._pendingConflictState = null;
            if (typeof closeAccountConflictModal === 'function') closeAccountConflictModal();
            this.fetchCloudProfile();
            if (typeof showToast === 'function') showToast('Switched to existing linked account.');
            return { ok: true, action: 'switched' };
        }

        // choice === 'merge': Call server-authoritative dual-token conflict merge endpoint
        try {
            const mergeUrl = (typeof window !== 'undefined' && typeof window.resolveMeerashApiUrl === 'function')
                ? window.resolveMeerashApiUrl('/api/account/merge-conflict')
                : '/api/account/merge-conflict';
            const res = await fetch(mergeUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    guestFirebaseIdToken: state.guestFirebaseIdToken,
                    targetFirebaseIdToken: targetIdToken
                })
            });
            const data = await res.json();
            this._pendingConflictState = null;
            if (typeof closeAccountConflictModal === 'function') closeAccountConflictModal();
            if (!res.ok) {
                if (typeof showToast === 'function') showToast(data.error || 'Account merge rejected');
                return { ok: false, error: data.error };
            }
            if (data.targetProfile) {
                this.account = { ...this.account, ...data.targetProfile, isGuest: false };
                this.saveData();
            }
            if (typeof showToast === 'function') {
                showToast('VERIFIED COSMETIC ENTITLEMENTS MERGED INTO YOUR ACCOUNT!');
            }
            return { ok: true, action: 'merged', data };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    }
});

// ============================================================================
// MEERASH-CHESS V6: CENTRALIZED ADAPTIVE 3D GRAPHICS ENGINE & RESOURCE CACHE
// ============================================================================
const FtechResourceCache = {
    _geometries: new Map(), // key -> { asset, holders: Set<string> }
    _materials: new Map(),  // key -> { asset, holders: Set<string> }

    acquireGeometry(key, holderId, factoryFn) {
        const hid = String(holderId || 'default');
        let entry = this._geometries.get(key);
        if (!entry) {
            entry = { asset: factoryFn(), holders: new Set() };
            this._geometries.set(key, entry);
        }
        entry.holders.add(hid);
        return entry.asset;
    },

    releaseGeometry(key, holderId) {
        const entry = this._geometries.get(key);
        if (!entry) return false;
        entry.holders.delete(String(holderId || 'default'));
        if (entry.holders.size === 0) {
            if (entry.asset && typeof entry.asset.dispose === 'function') {
                entry.asset.dispose();
            }
            this._geometries.delete(key);
            return true;
        }
        return false;
    },

    acquireMaterial(key, holderId, factoryFn) {
        const hid = String(holderId || 'default');
        let entry = this._materials.get(key);
        if (!entry) {
            entry = { asset: factoryFn(), holders: new Set() };
            this._materials.set(key, entry);
        }
        entry.holders.add(hid);
        return entry.asset;
    },

    releaseMaterial(key, holderId) {
        const entry = this._materials.get(key);
        if (!entry) return false;
        entry.holders.delete(String(holderId || 'default'));
        if (entry.holders.size === 0) {
            if (entry.asset && typeof entry.asset.dispose === 'function') {
                entry.asset.dispose();
            }
            this._materials.delete(key);
            return true;
        }
        return false;
    },

    getHolderCount(key) {
        const g = this._geometries.get(key);
        if (g) return g.holders.size;
        const m = this._materials.get(key);
        return m ? m.holders.size : 0;
    }
};

const FtechGraphicsEngine = {
    TIER_ORDER: ['Smooth', 'High', 'Max', 'Ultra'],
    QUALITY_ORDER: ['Low', 'Normal', 'High', 'Ultra'],
    FPS_OPTIONS: [30, 45, 60, 120],
    HARDWARE_TIERS: [
        'entry_level',
        'low_mid_range',
        'mid_range',
        'upper_mid_range',
        'high_end',
        'flagship'
    ],

    HARDWARE_TIER_PROFILES: {
        entry_level: {
            id: 'entry_level',
            label: 'Entry-Level Hardware',
            recommendedQuality: 'Low',
            legacyPreset: 'Smooth',
            recommendedFps: 30,
            maxSafeFps: 45,
            dprCap: 1.0,
            shadowMapSize: 0,
            previewCacheMode: 'static_snapshot'
        },
        low_mid_range: {
            id: 'low_mid_range',
            label: 'Low-Mid-Range Hardware',
            recommendedQuality: 'Low',
            legacyPreset: 'Smooth',
            recommendedFps: 45,
            maxSafeFps: 60,
            dprCap: 1.1,
            shadowMapSize: 512,
            previewCacheMode: 'static_snapshot'
        },
        mid_range: {
            id: 'mid_range',
            label: 'Mid-Range Hardware',
            recommendedQuality: 'Normal',
            legacyPreset: 'High',
            recommendedFps: 60,
            maxSafeFps: 60,
            dprCap: 1.25,
            shadowMapSize: 1024,
            previewCacheMode: 'settled_snapshot'
        },
        upper_mid_range: {
            id: 'upper_mid_range',
            label: 'Upper-Mid-Range Hardware',
            recommendedQuality: 'High',
            legacyPreset: 'Max',
            recommendedFps: 60,
            maxSafeFps: 90,
            dprCap: 1.5,
            shadowMapSize: 1536,
            previewCacheMode: 'settled_snapshot'
        },
        high_end: {
            id: 'high_end',
            label: 'High-End Hardware',
            recommendedQuality: 'High',
            legacyPreset: 'Max',
            recommendedFps: 60,
            maxSafeFps: 120,
            dprCap: 1.75,
            shadowMapSize: 1536,
            previewCacheMode: 'live_turntable'
        },
        flagship: {
            id: 'flagship',
            label: 'Flagship / Desktop GPU',
            recommendedQuality: 'Ultra',
            legacyPreset: 'Ultra',
            recommendedFps: 120,
            maxSafeFps: 120,
            dprCap: 2.0,
            shadowMapSize: 2048,
            previewCacheMode: 'live_turntable'
        }
    },

    PRESETS: {
        Low: {
            pixelRatioCap: 1.0,
            shadows: false,
            shadowMapSize: 512,
            antialias: false,
            envMapResolution: 64,
            maxLights: 2,
            previewFpsCap: 20,
            particleMultiplier: 0.25,
            anisotropy: 1,
            snapshotPreviewsAfterMs: 600
        },
        Smooth: {
            pixelRatioCap: 1.0,
            shadows: false,
            shadowMapSize: 512,
            antialias: false,
            envMapResolution: 64,
            maxLights: 2,
            previewFpsCap: 24,
            particleMultiplier: 0.25,
            anisotropy: 1,
            snapshotPreviewsAfterMs: 600
        },
        Normal: {
            pixelRatioCap: 1.25,
            shadows: true,
            shadowMapSize: 1024,
            antialias: true,
            envMapResolution: 128,
            maxLights: 3,
            previewFpsCap: 30,
            particleMultiplier: 0.55,
            anisotropy: 2,
            snapshotPreviewsAfterMs: 1400
        },
        High: {
            pixelRatioCap: 1.5,
            shadows: true,
            shadowMapSize: 1024,
            antialias: true,
            envMapResolution: 128,
            maxLights: 3,
            previewFpsCap: 30,
            particleMultiplier: 0.7,
            anisotropy: 2,
            snapshotPreviewsAfterMs: 1800
        },
        Max: {
            pixelRatioCap: 1.75,
            shadows: true,
            shadowMapSize: 1536,
            antialias: true,
            envMapResolution: 256,
            maxLights: 4,
            previewFpsCap: 45,
            particleMultiplier: 0.85,
            anisotropy: 4,
            snapshotPreviewsAfterMs: 2400
        },
        Ultra: {
            pixelRatioCap: 2.0,
            shadows: true,
            shadowMapSize: 2048,
            antialias: true,
            envMapResolution: 256,
            maxLights: 5,
            previewFpsCap: 60,
            particleMultiplier: 1.0,
            anisotropy: 8,
            snapshotPreviewsAfterMs: 0
        }
    },

    selectedMode: (typeof localStorage !== 'undefined' && localStorage.getItem('meerash_gfx_mode')) || 'Auto',
    currentMode: 'High',
    ceilingMode: 'Ultra',
    hardwareTier: 'mid_range',
    hardwareProfile: null,
    selectedFps: Number((typeof localStorage !== 'undefined' && localStorage.getItem('meerash_target_fps')) || 60),
    detectedRefreshRateHz: 60,
    thermalState: 'nominal', // 'nominal' | 'fair' | 'serious' | 'critical'
    batterySaverHint: false,
    renderers: new Map(),
    contextEnvMaps: typeof WeakMap !== 'undefined' ? new WeakMap() : new Map(),
    _lastRenderedFrameMs: 0,
    _cachedGlProbe: null,

    // 3000ms Wall-Clock Frame-Time Window & Bounded Recovery State Machine
    WINDOW_DURATION_MS: 3000,
    MIN_SAMPLES_PER_WINDOW: 60,
    WARMUP_MS: 5000,
    COOLDOWN_MS: 30000,
    RETRY_WAIT_MS: 120000,
    MAX_RETRIES_PER_MODE: 1,

    _windowStartMs: 0,
    _frameSamples: [],
    _warmupUntilMs: 0,
    _lastTransitionMs: 0,
    _lastDowngradeMs: 0,
    _lowWindowsConsecutive: 0,
    _highWindowsConsecutive: 0,
    _retriesByBoardMode: {},
    _currentBoardModeKey: '3d',

    init() {
        const saved = (typeof localStorage !== 'undefined' && localStorage.getItem('meerash_gfx_mode')) || 'Auto';
        const savedFps = Number((typeof localStorage !== 'undefined' && localStorage.getItem('meerash_target_fps')) || 0);
        this.selectedMode = saved;
        this._probeBatteryHint();
        const hw = this.classifyHardwareCapability();
        this.hardwareTier = hw.tier;
        this.hardwareProfile = hw.profile;

        if (savedFps && this.FPS_OPTIONS.includes(savedFps)) {
            this.selectedFps = savedFps;
        } else {
            this.selectedFps = hw.profile.recommendedFps || 60;
        }

        if (saved === 'Auto') {
            const optimal = this.detectOptimalPreset();
            this.ceilingMode = optimal;
            this.currentMode = optimal;
        } else if (this.PRESETS[saved]) {
            this.ceilingMode = saved;
            this.currentMode = saved;
        }
        return this.currentMode;
    },

    _probeBatteryHint() {
        if (typeof navigator !== 'undefined' && typeof navigator.getBattery === 'function') {
            navigator.getBattery().then((bat) => {
                if (bat) {
                    this.batterySaverHint = (!bat.charging && bat.level <= 0.20);
                }
            }).catch(() => {});
        }
    },

    _probeWebGLCapabilities() {
        if (this._cachedGlProbe) return this._cachedGlProbe;
        const result = {
            webgl2: false,
            maxTextureSize: 4096,
            maxSamples: 4,
            rendererInfo: 'generic-gpu',
            gpuScore: 50
        };
        if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
            this._cachedGlProbe = result;
            return result;
        }
        try {
            const canvas = document.createElement('canvas');
            const gl2 = canvas.getContext('webgl2');
            const gl = gl2 || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            if (gl) {
                result.webgl2 = Boolean(gl2);
                result.maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
                if (gl2 && gl2.MAX_SAMPLES) {
                    result.maxSamples = Number(gl2.getParameter(gl2.MAX_SAMPLES)) || 4;
                }
                const dbgExt = gl.getExtension('WEBGL_debug_renderer_info');
                if (dbgExt) {
                    result.rendererInfo = String(gl.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL) || '');
                }
                const rLower = result.rendererInfo.toLowerCase();
                if (/rtx|radeon rx|apple m[1-9]|apple gpu|adreno \(tm\) 7[3-9]\d|adreno \(tm\) 8\d\d|immortalis|mali-g71[05]|mali-g720|arc\(tm\)/.test(rLower)) {
                    result.gpuScore = 92;
                } else if (/adreno \(tm\) 6[5-9]\d|adreno \(tm\) 7[12]\d|mali-g7[78]|mali-g610|iris|geforce gtx|radeon/.test(rLower)) {
                    result.gpuScore = 74;
                } else if (/adreno \(tm\) 6[1-4]\d|mali-g5[78]|mali-g68|powervr|intel\(r\) uhd|intel\(r\) hd/.test(rLower)) {
                    result.gpuScore = 44;
                } else if (/mali-g52|mali-t|adreno \(tm\) [345]\d\d|vivante|Videocore|swiftshader|llvmpipe/i.test(rLower)) {
                    result.gpuScore = 26;
                } else {
                    result.gpuScore = result.maxTextureSize >= 16384 ? 72 : (result.maxTextureSize >= 8192 ? 54 : 34);
                }
            }
        } catch (e) {}
        this._cachedGlProbe = result;
        return result;
    },

    /**
     * Hardware-Agnostic 6-Tier Device Capability Classifier.
     * Evaluates GPU limits/architecture, CPU logical cores, memory headroom, display refresh rate,
     * platform class, and thermal state—never hardcoding any single device model name.
     */
    classifyHardwareCapability(probeOverrides = null) {
        const nav = (typeof navigator !== 'undefined') ? navigator : {};
        const glProbe = (probeOverrides && probeOverrides.gl) || this._probeWebGLCapabilities();
        const cores = Number((probeOverrides && probeOverrides.cores) ?? nav.hardwareConcurrency ?? 4);
        const memGb = Number((probeOverrides && probeOverrides.memoryGb) ?? nav.deviceMemory ?? 4);
        const ua = String((probeOverrides && probeOverrides.userAgent) ?? nav.userAgent ?? '');
        const isMobile = Boolean((probeOverrides && probeOverrides.isMobile) ?? /Android|iPhone|iPad|iPod/i.test(ua));
        const refreshHz = Number((probeOverrides && probeOverrides.refreshRateHz) ?? this.detectedRefreshRateHz ?? 60);
        const maxTex = Number((probeOverrides && probeOverrides.maxTextureSize) ?? glProbe.maxTextureSize ?? 4096);
        const webgl2 = Boolean((probeOverrides && probeOverrides.webgl2) ?? glProbe.webgl2 ?? true);
        const gpuScore = Number((probeOverrides && probeOverrides.gpuScore) ?? glProbe.gpuScore ?? 55);
        const measuredP95Ms = Number((probeOverrides && probeOverrides.measuredP95Ms) ?? 0);

        // Compute composite hardware capability score (0 .. 100)
        let score = 0;
        score += Math.min(40, gpuScore * 0.42);
        score += Math.min(20, Math.max(2, cores) * 2.1);
        score += Math.min(18, Math.max(1, memGb) * 2.0);
        score += webgl2 ? 8 : 0;
        score += maxTex >= 16384 ? 8 : (maxTex >= 8192 ? 5 : 2);
        score += refreshHz >= 120 ? 6 : (refreshHz >= 90 ? 3 : 0);

        if (isMobile) {
            // Mobile SoCs share memory bandwidth and have tighter thermal envelopes than desktop GPUs
            score -= 6;
        }
        if (measuredP95Ms > 0) {
            if (measuredP95Ms > 34) score -= 24;
            else if (measuredP95Ms > 24) score -= 12;
            else if (measuredP95Ms < 11) score += 8;
        }
        if (this.batterySaverHint || this.thermalState === 'serious') {
            score -= 14;
        } else if (this.thermalState === 'critical') {
            score -= 28;
        }

        let tier = 'mid_range';
        if (!webgl2 || score < 36 || cores <= 2 || memGb <= 2) {
            tier = 'entry_level';
        } else if (score < 48) {
            tier = 'low_mid_range';
        } else if (score < 62) {
            tier = 'mid_range';
        } else if (score < 74) {
            tier = 'upper_mid_range';
        } else if (score < 85) {
            tier = 'high_end';
        } else {
            tier = 'flagship';
        }

        const profile = this.HARDWARE_TIER_PROFILES[tier] || this.HARDWARE_TIER_PROFILES.mid_range;
        return {
            tier,
            score: Math.round(score),
            profile,
            telemetry: {
                cores,
                memoryGb: memGb,
                isMobile,
                webgl2,
                maxTextureSize: maxTex,
                gpuScore,
                refreshRateHz: refreshHz,
                thermalState: this.thermalState
            }
        };
    },

    detectOptimalPreset(probeOverrides = null) {
        const classification = this.classifyHardwareCapability(probeOverrides);
        this.hardwareTier = classification.tier;
        this.hardwareProfile = classification.profile;
        return classification.profile.recommendedQuality || 'Normal';
    },

    setTargetFps(fpsTarget, persist = true) {
        const numeric = Number(fpsTarget) || 60;
        const validFps = this.FPS_OPTIONS.includes(numeric) ? numeric : 60;
        this.selectedFps = validFps;
        if (persist) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('meerash_target_fps', String(validFps));
                }
            } catch (e) {}
        }
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('meerash-fps-target-changed', {
                detail: {
                    selectedFps: this.selectedFps,
                    effectiveFps: this.getEffectiveFps(),
                    frameIntervalMs: this.getFrameIntervalMs()
                }
            }));
        }
        return this.getEffectiveFps();
    },

    setDetectedRefreshRate(hz) {
        const num = Number(hz);
        if (num >= 30 && num <= 240) {
            this.detectedRefreshRateHz = Math.round(num);
        }
        return this.detectedRefreshRateHz;
    },

    getEffectiveFps() {
        let cap = this.selectedFps || 60;
        if (this.thermalState === 'critical') {
            cap = Math.min(cap, 30);
        } else if (this.thermalState === 'serious' || this.batterySaverHint) {
            cap = Math.min(cap, 45);
        }
        if (this.detectedRefreshRateHz > 0) {
            cap = Math.min(cap, Math.max(30, this.detectedRefreshRateHz));
        }
        return cap;
    },

    getFrameIntervalMs() {
        return 1000 / Math.max(15, this.getEffectiveFps());
    },

    shouldRenderFrame(nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
        const interval = this.getFrameIntervalMs();
        if (interval <= 8.5) {
            this._lastRenderedFrameMs = nowMs;
            return true;
        }
        // Allow small 1.2ms jitter tolerance for vsync alignment
        if (nowMs - this._lastRenderedFrameMs >= interval - 1.2) {
            this._lastRenderedFrameMs = nowMs;
            return true;
        }
        return false;
    },

    onThermalStateChanged(newState) {
        const valid = ['nominal', 'fair', 'serious', 'critical'];
        const normalized = String(newState || 'nominal').toLowerCase();
        this.thermalState = valid.includes(normalized) ? normalized : 'nominal';
        if ((this.thermalState === 'serious' || this.thermalState === 'critical') && this.selectedMode === 'Auto') {
            const ladder = this._getActiveLadder();
            const idx = ladder.indexOf(this.currentMode);
            if (idx > 0) {
                this.applyPreset(ladder[idx - 1], true);
            }
        }
        return this.thermalState;
    },

    _getActiveLadder() {
        if (this.QUALITY_ORDER.includes(this.ceilingMode) && !['Smooth', 'Max'].includes(this.currentMode)) {
            return this.QUALITY_ORDER;
        }
        return this.TIER_ORDER;
    },

    getTierIndex(tierName) {
        const ladder = this._getActiveLadder();
        const idx = ladder.indexOf(tierName);
        if (idx !== -1) return idx;
        if (tierName === 'Low') return 0;
        if (tierName === 'Normal') return 1;
        return this.TIER_ORDER.indexOf(tierName);
    },

    setBoardModeContext(boardModeKey) {
        this._currentBoardModeKey = String(boardModeKey || '3d');
        this.notifySceneTransition();
    },

    notifySceneTransition(nowMs = Date.now()) {
        this._warmupUntilMs = nowMs + this.WARMUP_MS;
        this._windowStartMs = 0;
        this._frameSamples = [];
        this._lowWindowsConsecutive = 0;
        this._highWindowsConsecutive = 0;
    },

    registerRenderer(id, renderer, type = 'board') {
        if (!renderer) return;
        this.renderers.set(id, { renderer, type });
        this._applyToSingleRenderer(renderer, type, this.PRESETS[this.currentMode] || this.PRESETS.High);

        const canvas = renderer.domElement;
        if (canvas && !canvas._meerashContextBound) {
            canvas._meerashContextBound = true;
            canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                console.warn(`[FtechGraphicsEngine] WebGL context lost on [${id}]`);
            }, false);
            canvas.addEventListener('webglcontextrestored', () => {
                console.log(`[FtechGraphicsEngine] WebGL context restored on [${id}]`);
                this._applyToSingleRenderer(renderer, type, this.PRESETS[this.currentMode] || this.PRESETS.High);
            }, false);
        }
    },

    _applyToSingleRenderer(renderer, type, cfg) {
        if (!renderer || !cfg) return;
        try {
            const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
            const cap = type === 'preview' ? Math.min(cfg.pixelRatioCap, 1.25) : cfg.pixelRatioCap;
            if (typeof renderer.setPixelRatio === 'function') {
                renderer.setPixelRatio(Math.min(dpr, cap));
            }
            if (renderer.shadowMap) {
                const enableShadows = type === 'preview' ? false : Boolean(cfg.shadows);
                if (renderer.shadowMap.enabled !== enableShadows) {
                    renderer.shadowMap.enabled = enableShadows;
                    renderer.shadowMap.needsUpdate = true;
                }
            }
        } catch (e) {}
    },

    applyPreset(mode, isAutoAdjustment = false) {
        if (!isAutoAdjustment) {
            this.selectedMode = mode;
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('meerash_gfx_mode', mode);
                }
            } catch (e) {}
        }

        const resolved = mode === 'Auto' ? this.detectOptimalPreset() : mode;
        const cfg = this.PRESETS[resolved] || this.PRESETS.High;
        if (!isAutoAdjustment) {
            this.ceilingMode = resolved;
        }
        this.currentMode = resolved;
        this._windowStartMs = 0;
        this._frameSamples = [];

        for (const [, entry] of this.renderers.entries()) {
            this._applyToSingleRenderer(entry.renderer, entry.type, cfg);
        }

        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('meerash-graphics-preset-changed', {
                detail: {
                    selectedMode: this.selectedMode,
                    activeTier: this.currentMode,
                    hardwareTier: this.hardwareTier,
                    effectiveFps: this.getEffectiveFps(),
                    config: cfg
                }
            }));
        }
        return cfg;
    },

    /**
     * Evaluates a 3000ms wall-clock frame-time window (with min 60 frames) in Auto mode.
     * Enforces 5000ms warm-up, 30s transition cooldown, 2-window downgrade (<28 FPS),
     * and bounded 6-window recovery (>58 FPS & P95 < 20ms, max 1 retry per board mode).
     */
    recordFrameDelta(deltaMs, nowMs = Date.now()) {
        if (this.selectedMode !== 'Auto') return this.currentMode;
        if (nowMs < this._warmupUntilMs) return this.currentMode;
        if (deltaMs <= 0 || deltaMs > 1000) return this.currentMode;

        if (!this._windowStartMs) {
            this._windowStartMs = nowMs;
        }
        this._frameSamples.push(deltaMs);

        const elapsed = nowMs - this._windowStartMs;
        if (elapsed < this.WINDOW_DURATION_MS || this._frameSamples.length < this.MIN_SAMPLES_PER_WINDOW) {
            return this.currentMode;
        }

        // Compute average FPS and P95 frame time over the completed 3000ms window
        const samples = this._frameSamples.slice().sort((a, b) => a - b);
        const totalMs = samples.reduce((acc, v) => acc + v, 0);
        const avgFrameMs = totalMs / samples.length;
        const avgFps = 1000 / Math.max(1, avgFrameMs);
        const p95Index = Math.min(samples.length - 1, Math.floor(samples.length * 0.95));
        const p95FrameMs = samples[p95Index];

        // Reset window accumulator for next 3000ms window
        this._windowStartMs = nowMs;
        this._frameSamples = [];

        if (nowMs - this._lastTransitionMs < this.COOLDOWN_MS) {
            return this.currentMode;
        }

        const ladder = this._getActiveLadder();
        const currIdx = ladder.indexOf(this.currentMode);
        const ceilIdx = ladder.indexOf(this.ceilingMode);

        // Downgrade condition: < 28 FPS for 2 consecutive 3000ms windows
        if (avgFps < 28) {
            this._lowWindowsConsecutive += 1;
            this._highWindowsConsecutive = 0;
            if (this._lowWindowsConsecutive >= 2 && currIdx > 0) {
                const nextTier = ladder[currIdx - 1];
                this._lowWindowsConsecutive = 0;
                this._lastTransitionMs = nowMs;
                this._lastDowngradeMs = nowMs;
                this.applyPreset(nextTier, true);
            }
            return this.currentMode;
        }

        // Recovery condition: > 58 FPS and P95 < 20ms for 6 consecutive 3000ms windows
        if (avgFps > 58 && p95FrameMs < 20) {
            this._highWindowsConsecutive += 1;
            this._lowWindowsConsecutive = 0;
            const retriesUsed = this._retriesByBoardMode[this._currentBoardModeKey] || 0;
            const waitSatisfied = !this._lastDowngradeMs || (nowMs - this._lastDowngradeMs >= this.RETRY_WAIT_MS);

            if (
                this._highWindowsConsecutive >= 6 &&
                currIdx >= 0 &&
                currIdx < ceilIdx &&
                retriesUsed < this.MAX_RETRIES_PER_MODE &&
                waitSatisfied
            ) {
                const upgradedTier = ladder[currIdx + 1];
                this._highWindowsConsecutive = 0;
                this._lastTransitionMs = nowMs;
                this._retriesByBoardMode[this._currentBoardModeKey] = retriesUsed + 1;
                this.applyPreset(upgradedTier, true);
            }
            return this.currentMode;
        }

        this._lowWindowsConsecutive = 0;
        this._highWindowsConsecutive = 0;
        return this.currentMode;
    }
};

// ============================================================================
// PHASE D: CROSS-PLATFORM HYBRID NATIVE BRIDGE (Android / iOS / Electron / PWA)
// ============================================================================
const MeerashNativeBridge = {
    platform: 'pwa',

    detectPlatform() {
        if (typeof window === 'undefined') return 'node';
        if (window.AndroidNativeBridge || (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android')) {
            this.platform = 'android';
        } else if ((window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.MeerashBridge) || (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios')) {
            this.platform = 'ios';
        } else if (window.electronAPI || (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent || ''))) {
            this.platform = 'electron';
        } else {
            this.platform = 'pwa';
        }
        return this.platform;
    },

    init() {
        this.detectPlatform();
        if (typeof window !== 'undefined') {
            // Pull initial display refresh rate and thermal state from Android Native Bridge if available
            if (window.AndroidNativeBridge) {
                try {
                    if (typeof window.AndroidNativeBridge.getDisplayRefreshRateHz === 'function') {
                        const hz = Number(window.AndroidNativeBridge.getDisplayRefreshRateHz());
                        if (hz >= 30) FtechGraphicsEngine.setDetectedRefreshRate(hz);
                    }
                    if (typeof window.AndroidNativeBridge.getThermalStatus === 'function') {
                        const tState = String(window.AndroidNativeBridge.getThermalStatus() || 'nominal');
                        FtechGraphicsEngine.onThermalStateChanged(tState);
                    }
                } catch (e) {}
            }
        }
        return this.platform;
    },

    /**
     * Handles hardware Back button presses from Android/iOS/Electron by popping open modals
     * or navigation drawers in priority order before allowing match exit.
     */
    handleHardwareBackButton() {
        if (typeof document === 'undefined') return false;

        // 1. Unified Reward Claim Modal
        const rewardModal = document.getElementById('sovereign-reward-claim-modal');
        if (rewardModal && !rewardModal.classList.contains('hidden-modal')) {
            if (typeof window !== 'undefined' && window.FtechRewardModalController) {
                window.FtechRewardModalController.dismissCurrentModal();
                return true;
            }
        }

        // 2. Dynamic Settings Modal
        const settingsModal = document.getElementById('settings-form-modal');
        if (settingsModal) {
            settingsModal.remove();
            return true;
        }

        // 3. Any open .modal-overlay:not(.hidden-modal)
        const openModals = Array.from(document.querySelectorAll('.modal-overlay:not(.hidden-modal):not(.hidden-info)'));
        if (openModals.length > 0) {
            const topModal = openModals[openModals.length - 1];
            const closeBtn = topModal.querySelector('.modal-close-btn');
            if (closeBtn && typeof closeBtn.click === 'function') {
                closeBtn.click();
            } else {
                topModal.classList.add('hidden-modal');
            }
            return true;
        }

        // 4. Left Hamburger Slide Drawer
        const drawer = document.getElementById('left-slide-drawer');
        if (drawer && drawer.classList.contains('open')) {
            if (typeof window.closeSlideDrawer === 'function') {
                window.closeSlideDrawer();
                return true;
            }
        }

        // 5. If in active game screen, return to lobby via standard exit handler
        const gameScreen = document.getElementById('game-screen');
        if (gameScreen && !gameScreen.classList.contains('hidden-screen')) {
            if (typeof window.returnToLobbyFromGame === 'function') {
                window.returnToLobbyFromGame();
                return true;
            }
        }
        return false;
    },

    triggerHaptic(style = 'light') {
        try {
            if (typeof window !== 'undefined' && window.AndroidNativeBridge && typeof window.AndroidNativeBridge.triggerHaptic === 'function') {
                window.AndroidNativeBridge.triggerHaptic(String(style));
                return true;
            }
            if (typeof window !== 'undefined' && window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.MeerashBridge) {
                window.webkit.messageHandlers.MeerashBridge.postMessage({ action: 'haptic', style });
                return true;
            }
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(style === 'heavy' ? 30 : 12);
                return true;
            }
        } catch (e) {}
        return false;
    },

    onNativeTelemetryUpdate(payload = {}) {
        if (payload.refreshRateHz) {
            FtechGraphicsEngine.setDetectedRefreshRate(payload.refreshRateHz);
        }
        if (payload.thermalState) {
            FtechGraphicsEngine.onThermalStateChanged(payload.thermalState);
        }
        return {
            hardwareTier: FtechGraphicsEngine.hardwareTier,
            activePreset: FtechGraphicsEngine.currentMode,
            effectiveFps: FtechGraphicsEngine.getEffectiveFps()
        };
    }
};

// ============================================================================
// PHASE E: PROCEDURAL-TO-GLB BINARY EXPORTER & 6-TIER BENCHMARK RUNNER
// ============================================================================
const MeerashGLBExporter = {
    /**
     * Serializes a procedural Three.js Object3D / Mesh hierarchy (or a descriptor of meshes)
     * into a standard binary glTF 2.0 (.glb) ArrayBuffer ready for Filament (Android),
     * Metal/RealityKit (iOS), or external 3D asset inspection.
     */
    exportObject3DToGLB(rootObject, metaOptions = {}) {
        const meshes = [];
        const collectMesh = (obj) => {
            if (!obj) return;
            if ((obj.isMesh || obj.geometry) && obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position) {
                meshes.push(obj);
            }
            if (Array.isArray(obj.children)) {
                obj.children.forEach(collectMesh);
            }
        };
        collectMesh(rootObject);

        // Fallback procedural king crown mesh if called in headless/unit-test without a Three.js scene
        if (meshes.length === 0) {
            meshes.push({
                name: metaOptions.name || 'MeerashProceduralPiece',
                geometry: {
                    attributes: {
                        position: {
                            array: new Float32Array([
                                0, 0, 0,   0.4, 0, 0,   0.2, 0.9, 0,
                                -0.4, 0, 0, 0, 0, 0.4,  0, 1.1, 0
                            ]),
                            itemSize: 3,
                            count: 6
                        },
                        normal: {
                            array: new Float32Array([
                                0, 0, 1,   0, 0, 1,   0, 0, 1,
                                0, 1, 0,   0, 1, 0,   0, 1, 0
                            ]),
                            itemSize: 3,
                            count: 6
                        }
                    }
                },
                material: {
                    color: { r: 0.96, g: 0.84, b: 0.50 },
                    metalness: 0.92,
                    roughness: 0.16
                }
            });
        }

        const bufferViews = [];
        const accessors = [];
        const gltfMeshes = [];
        const gltfMaterials = [];
        const gltfNodes = [];
        const binChunks = [];
        let byteOffset = 0;

        const pad4 = (len) => (4 - (len % 4)) % 4;

        meshes.forEach((m, idx) => {
            const posAttr = m.geometry.attributes.position;
            const posArray = posAttr.array instanceof Float32Array ? posAttr.array : new Float32Array(posAttr.array || []);
            const count = posAttr.count || Math.floor(posArray.length / 3);

            let minX = Infinity, minY = Infinity, minZ = Infinity;
            let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
            for (let i = 0; i < count * 3; i += 3) {
                const vx = posArray[i] || 0;
                const vy = posArray[i + 1] || 0;
                const vz = posArray[i + 2] || 0;
                if (vx < minX) minX = vx;
                if (vy < minY) minY = vy;
                if (vz < minZ) minZ = vz;
                if (vx > maxX) maxX = vx;
                if (vy > maxY) maxY = vy;
                if (vz > maxZ) maxZ = vz;
            }
            if (!Number.isFinite(minX)) {
                minX = minY = minZ = -0.5;
                maxX = maxY = maxZ = 0.5;
            }

            const posBytes = new Uint8Array(posArray.buffer, posArray.byteOffset, posArray.byteLength);
            const posViewIdx = bufferViews.length;
            bufferViews.push({
                buffer: 0,
                byteOffset,
                byteLength: posBytes.byteLength,
                target: 34962 // ARRAY_BUFFER
            });
            binChunks.push(posBytes);
            byteOffset += posBytes.byteLength;
            const posPad = pad4(posBytes.byteLength);
            if (posPad > 0) {
                binChunks.push(new Uint8Array(posPad));
                byteOffset += posPad;
            }

            const posAccIdx = accessors.length;
            accessors.push({
                bufferView: posViewIdx,
                byteOffset: 0,
                componentType: 5126, // FLOAT
                count,
                type: 'VEC3',
                min: [Number(minX.toFixed(5)), Number(minY.toFixed(5)), Number(minZ.toFixed(5))],
                max: [Number(maxX.toFixed(5)), Number(maxY.toFixed(5)), Number(maxZ.toFixed(5))]
            });

            const mat = m.material || {};
            const col = mat.color || { r: 0.96, g: 0.84, b: 0.50 };
            const matIdx = gltfMaterials.length;
            gltfMaterials.push({
                name: `RoyalMaterial_${idx}`,
                pbrMetallicRoughness: {
                    baseColorFactor: [
                        Number((col.r ?? 0.96).toFixed(4)),
                        Number((col.g ?? 0.84).toFixed(4)),
                        Number((col.b ?? 0.50).toFixed(4)),
                        1.0
                    ],
                    metallicFactor: Number((mat.metalness ?? 0.88).toFixed(3)),
                    roughnessFactor: Number((mat.roughness ?? 0.18).toFixed(3))
                }
            });

            const meshIdx = gltfMeshes.length;
            gltfMeshes.push({
                name: m.name || `SculptMesh_${idx}`,
                primitives: [{
                    attributes: { POSITION: posAccIdx },
                    material: matIdx,
                    mode: 4 // TRIANGLES
                }]
            });

            gltfNodes.push({
                name: m.name || `SculptNode_${idx}`,
                mesh: meshIdx
            });
        });

        const gltfJson = {
            asset: {
                version: '2.0',
                generator: 'MEERASH-CHESS Procedural-to-GLB Exporter (Filament/Metal Ready)'
            },
            scene: 0,
            scenes: [{
                name: metaOptions.sceneName || 'MeerashRoyalPieceScene',
                nodes: gltfNodes.map((_, i) => i)
            }],
            nodes: gltfNodes,
            meshes: gltfMeshes,
            materials: gltfMaterials,
            accessors,
            bufferViews,
            buffers: [{ byteLength: byteOffset }]
        };

        const jsonStr = JSON.stringify(gltfJson);
        const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
        const jsonRawBytes = encoder ? encoder.encode(jsonStr) : Uint8Array.from(jsonStr.split('').map(c => c.charCodeAt(0)));
        const jsonPad = pad4(jsonRawBytes.byteLength);
        const jsonChunkLength = jsonRawBytes.byteLength + jsonPad;

        const binPad = pad4(byteOffset);
        const binChunkLength = byteOffset + binPad;

        const totalByteLength = 12 + 8 + jsonChunkLength + 8 + binChunkLength;
        const glbBuffer = new ArrayBuffer(totalByteLength);
        const view = new DataView(glbBuffer);
        const outBytes = new Uint8Array(glbBuffer);

        // 12-byte GLB Header: magic 'glTF' (0x46546C67), version 2, totalLength
        view.setUint32(0, 0x46546C67, true);
        view.setUint32(4, 2, true);
        view.setUint32(8, totalByteLength, true);

        // Chunk 0: JSON (type 0x4E4F534A)
        view.setUint32(12, jsonChunkLength, true);
        view.setUint32(16, 0x4E4F534A, true);
        outBytes.set(jsonRawBytes, 20);
        for (let p = 0; p < jsonPad; p++) {
            outBytes[20 + jsonRawBytes.byteLength + p] = 0x20; // space padding per glTF 2.0 spec
        }

        // Chunk 1: BIN (type 0x004E4942)
        const binHeaderOffset = 20 + jsonChunkLength;
        view.setUint32(binHeaderOffset, binChunkLength, true);
        view.setUint32(binHeaderOffset + 4, 0x004E4942, true);

        let writeCursor = binHeaderOffset + 8;
        for (const chunk of binChunks) {
            outBytes.set(chunk, writeCursor);
            writeCursor += chunk.byteLength;
        }

        return glbBuffer;
    },

    downloadPieceGLB(pieceType = 'king', tier = 5) {
        if (typeof window === 'undefined') return null;
        let rootObj = null;
        if (typeof window.buildCustomHighPolyPiece3D === 'function') {
            rootObj = window.buildCustomHighPolyPiece3D(pieceType, tier, { isWhite: true, mode: 'preview' });
        }
        const glbBuffer = this.exportObject3DToGLB(rootObj, {
            sceneName: `Meerash_${pieceType}_tier_${tier}`
        });
        try {
            const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `meerash_${pieceType}_tier${tier}.glb`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
            if (typeof showToast === 'function') {
                showToast(`📦 EXPORTED 3D BINARY GLB: meerash_${pieceType}_tier${tier}.glb (${(glbBuffer.byteLength / 1024).toFixed(1)} KB)`);
            }
        } catch (e) {}
        return glbBuffer;
    }
};

const MeerashBenchmarkRunner = {
    runCompatibilityMatrix() {
        const sampleProfiles = [
            { label: 'Entry-Level Android / Web', cores: 4, memoryGb: 2, isMobile: true, webgl2: true, maxTextureSize: 4096, gpuScore: 26, refreshRateHz: 60 },
            { label: 'Low-Mid-Range Mobile', cores: 6, memoryGb: 4, isMobile: true, webgl2: true, maxTextureSize: 4096, gpuScore: 44, refreshRateHz: 60 },
            { label: 'Mid-Range Android / iOS', cores: 6, memoryGb: 6, isMobile: true, webgl2: true, maxTextureSize: 8192, gpuScore: 54, refreshRateHz: 60 },
            { label: 'Upper-Mid-Range 90Hz', cores: 8, memoryGb: 8, isMobile: true, webgl2: true, maxTextureSize: 8192, gpuScore: 68, refreshRateHz: 90 },
            { label: 'High-End 120Hz Mobile / Laptop', cores: 8, memoryGb: 8, isMobile: true, webgl2: true, maxTextureSize: 16384, gpuScore: 78, refreshRateHz: 120 },
            { label: 'Flagship Desktop / Tablet', cores: 12, memoryGb: 16, isMobile: false, webgl2: true, maxTextureSize: 16384, gpuScore: 95, refreshRateHz: 120 }
        ];

        const savedTier = FtechGraphicsEngine.hardwareTier;
        const savedProfile = FtechGraphicsEngine.hardwareProfile;
        const savedBattery = FtechGraphicsEngine.batterySaverHint;
        const savedThermal = FtechGraphicsEngine.thermalState;

        FtechGraphicsEngine.batterySaverHint = false;
        FtechGraphicsEngine.thermalState = 'nominal';

        const matrix = sampleProfiles.map((p) => {
            const res = FtechGraphicsEngine.classifyHardwareCapability(p);
            const preset = FtechGraphicsEngine.PRESETS[res.profile.recommendedQuality] || FtechGraphicsEngine.PRESETS.Normal;
            return {
                deviceClass: p.label,
                detectedTier: res.tier,
                score: res.score,
                recommendedQuality: res.profile.recommendedQuality,
                recommendedFps: res.profile.recommendedFps,
                dprCap: preset.pixelRatioCap,
                shadows: preset.shadows,
                shadowMapSize: preset.shadowMapSize
            };
        });

        FtechGraphicsEngine.hardwareTier = savedTier;
        FtechGraphicsEngine.hardwareProfile = savedProfile;
        FtechGraphicsEngine.batterySaverHint = savedBattery;
        FtechGraphicsEngine.thermalState = savedThermal;

        return matrix;
    }
};

FtechGraphicsEngine.init();
MeerashNativeBridge.init();

if (typeof window !== 'undefined') {
    window.FtechResourceCache = FtechResourceCache;
    window.FtechGraphicsEngine = FtechGraphicsEngine;
    window.MeerashNativeBridge = MeerashNativeBridge;
    window.MeerashGLBExporter = MeerashGLBExporter;
    window.MeerashBenchmarkRunner = MeerashBenchmarkRunner;
}
if (typeof globalThis !== 'undefined') {
    globalThis.FtechResourceCache = FtechResourceCache;
    globalThis.FtechGraphicsEngine = FtechGraphicsEngine;
    globalThis.MeerashNativeBridge = MeerashNativeBridge;
    globalThis.MeerashGLBExporter = MeerashGLBExporter;
    globalThis.MeerashBenchmarkRunner = MeerashBenchmarkRunner;
    globalThis.FtechSystem = FtechSystem;
}

