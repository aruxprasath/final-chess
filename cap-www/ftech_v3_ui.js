/**
 * FUTECX CHESS V3 - Advanced Gaming UI Bridge & Modals Controller
 * Implements high-fidelity transitions, dynamic asset generation,
 * rank badges, journey progression, daily gift calendars, inventory shop
 * and the quick match matchmaking queue.
 */

// Sleek AAA Esports Gold & Obsidian Notification Pill (Replaces bulky emoji toast)
function showEsportsToast(text, duration = 2600) {
    const container = document.getElementById('notification-container');
    if (!container) return;

    const cleanText = String(text || '')
        .replace(/^[ℹ️✅❌⚠️🔊🎵🔇🎼⚔️🛡️🎻🎺↺⚙️🎨🏛️🤝]+\s*/u, '')
        .trim();
    if (!cleanText) return;

    const upper = cleanText.toUpperCase();
    let type = 'info';
    if (/(ERROR|FAILED|INVALID|INSUFFICIENT|NEED |LOCKED|CANNOT|REJECTED|LOST|DECLINED|TAKEN|OVERFLOW|UNREACHABLE)/.test(upper)) {
        type = 'error';
    } else if (/(VERIFYING|CONNECTING|LAUNCHING|SEARCHING|PROVISIONING|TRANSMITTING|LOGGING OUT|RECONNECTING|JOINING)/.test(upper)) {
        type = 'progress';
    } else if (/(SUCCESS|EQUIPPED|UNLOCKED|CLAIMED|COMMISSIONED|UPDATED|COPIED|RESTORED|ACTIVATED|PROMOTED|CONNECTED|ENLISTED|APPLIED|COMPLETE)/.test(upper)) {
        type = 'success';
    }

    // Deduplicate identical active toasts and cap stack to 2 compact pills
    const existing = Array.from(container.querySelectorAll('.ftech-toast'));
    for (const el of existing) {
        if (el.getAttribute('data-toast-msg') === upper) {
            el.remove();
        }
    }
    while (container.children.length >= 2) {
        container.firstElementChild.remove();
    }

    const icons = {
        progress: `<svg class="lux-toast-svg is-spinning" viewBox="0 0 20 20" width="15" height="15" fill="none"><circle cx="10" cy="10" r="7.2" stroke="rgba(255,255,255,0.22)" stroke-width="2"/><path d="M10 2.8A7.2 7.2 0 0 1 17.2 10" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><circle cx="10" cy="10" r="2.1" fill="#D4D4D8"/></svg>`,
        success: `<svg class="lux-toast-svg" viewBox="0 0 20 20" width="15" height="15" fill="none"><circle cx="10" cy="10" r="7.5" fill="rgba(16,185,129,0.18)" stroke="#34D399" stroke-width="1.6"/><path d="M6.5 10.3L9 12.8L13.8 7.5" stroke="#A7F3D0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
        error: `<svg class="lux-toast-svg" viewBox="0 0 20 20" width="15" height="15" fill="none"><circle cx="10" cy="10" r="7.5" fill="rgba(239,68,68,0.18)" stroke="#F87171" stroke-width="1.6"/><path d="M10 6.2V10.8M10 13.6H10.01" stroke="#FECACA" stroke-width="2" stroke-linecap="round"/></svg>`,
        info: `<svg class="lux-toast-svg" viewBox="0 0 20 20" width="15" height="15" fill="none"><path d="M10 2.2L12.2 7.4L17.8 8L13.6 11.7L14.8 17.2L10 14.3L5.2 17.2L6.4 11.7L2.2 8L7.8 7.4L10 2.2Z" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/></svg>`
    };

    const toast = document.createElement('div');
    toast.className = `ftech-toast lux-esports-toast ${type}`;
    toast.setAttribute('data-toast-msg', upper);
    toast.innerHTML = `
        <span class="ftech-toast-icon">${icons[type] || icons.info}</span>
        <span class="ftech-toast-msg">${cleanText}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-exit');
        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, 260);
    }, duration);
}
window.showToast = showEsportsToast;
window.showNotification = showEsportsToast;

// AAA Esports / Free Fire Style Golden Touch Circle Shockwave & Button Ripple Engine
(function initFreeFireTouchShockwaveEngine() {
    if (window._ffTouchShockwaveInitialized) return;
    window._ffTouchShockwaveInitialized = true;

    let overlay = null;
    function getTouchOverlay() {
        if (overlay && overlay.isConnected) return overlay;
        overlay = document.getElementById('ff-touch-fx-layer');
        if (!overlay && document.body) {
            overlay = document.createElement('div');
            overlay.id = 'ff-touch-fx-layer';
            overlay.className = 'ff-touch-fx-layer';
            overlay.setAttribute('aria-hidden', 'true');
            document.body.appendChild(overlay);
        }
        return overlay;
    }

    const INTERACTIVE_SELECTOR = [
        'button',
        '.btn',
        '.gaming-card',
        '.lobby-nav-btn',
        '.lobby-rank-center',
        '.luxury-profile-rank-showcase',
        '.store-item',
        '.luxury-journey-tab',
        '.journey-tier-node',
        '.sovereign-regalia-chip',
        '.profile-id-btn',
        '.lux-social-circle-btn',
        '.lux-auth-submit-btn',
        '.setup-crest-option',
        '[role="button"]'
    ].join(', ');

    function spawnTouchBurst(clientX, clientY, targetEl) {
        if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
        const layer = getTouchOverlay();
        if (!layer) return;

        const interactiveEl = targetEl && typeof targetEl.closest === 'function'
            ? targetEl.closest(INTERACTIVE_SELECTOR)
            : null;
        const isButtonHit = Boolean(interactiveEl);

        // 1. Spawn Free Fire Circular Golden Shockwave Ring + Crosshair Sparks at touch/click coordinates
        const node = document.createElement('div');
        node.className = `ff-touch-burst-node ${isButtonHit ? 'is-button-burst' : 'is-screen-burst'}`;
        node.style.left = `${clientX}px`;
        node.style.top = `${clientY}px`;
        node.innerHTML = `
            <span class="ff-touch-core-flash"></span>
            <span class="ff-touch-ring-primary"></span>
            <span class="ff-touch-ring-outer"></span>
            <span class="ff-touch-reticle-ticks"></span>
        `;
        layer.appendChild(node);

        setTimeout(() => {
            if (node.parentNode) node.remove();
        }, 560);

        // 2. If user tapped/clicked a button or card, also spawn an internal radial gold wave + tactile press class
        if (interactiveEl) {
            interactiveEl.classList.remove('ff-tactile-pressed');
            void interactiveEl.offsetWidth;
            interactiveEl.classList.add('ff-tactile-pressed');
            setTimeout(() => {
                interactiveEl.classList.remove('ff-tactile-pressed');
            }, 340);

            const rect = interactiveEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                const computedPos = window.getComputedStyle(interactiveEl).position;
                if (computedPos === 'static') {
                    interactiveEl.classList.add('ff-ripple-host-rel');
                }
                const ripple = document.createElement('span');
                ripple.className = 'ff-btn-inner-circle-ripple';
                const size = Math.min(260, Math.max(rect.width, rect.height) * 1.15);
                ripple.style.width = `${size}px`;
                ripple.style.height = `${size}px`;
                ripple.style.left = `${clientX - rect.left}px`;
                ripple.style.top = `${clientY - rect.top}px`;
                interactiveEl.appendChild(ripple);
                setTimeout(() => {
                    if (ripple.parentNode) ripple.remove();
                }, 540);
            }
        }
    }

    let lastTouchTime = 0;
    window.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        lastTouchTime = Date.now();
        spawnTouchBurst(e.clientX, e.clientY, e.target);
    }, { passive: true, capture: true });

    window.addEventListener('touchstart', (e) => {
        if (Date.now() - lastTouchTime < 80) return;
        const t = e.touches && e.touches[0];
        if (!t) return;
        lastTouchTime = Date.now();
        spawnTouchBurst(t.clientX, t.clientY, e.target);
    }, { passive: true, capture: true });
})();

// Ensure FtechSystem is always defined with complete catalog & rank tables even if a service worker served a stale script
const _defaultFtechFallback = {
    currentGameMode: 'practice',
    computerDifficulty: 'medium',
    myPlayerColor: 'w',
    isProcessingAIMove: false,
    init() {},
    account: {
        uid: 'guest_local',
        playerId: 'FUTX100000',
        username: 'GRANDMASTER',
        avatar: 'avatar_pawn',
        frame: 'frame_none',
        title: 'Novice Duelist',
        country: 'IN',
        level: 1,
        xp: 0,
        rp: 0,
        coins: 100,
        gems: 0,
        matches: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        streakCount: 0,
        claimedRankRewards: [],
        inventory: ['avatar_pawn', 'frame_none', 'title_novice', 'board_default'],
        history: [],
        friendRequests: [],
        achievements: [],
        equippedBoard: 'board_default',
        equippedSkin: 'skin_default',
        skin: 'skin_default',
        board: 'board_default',
        theme: 'theme_default',
        sound: 'sound_default',
        equippedEmotes: ['emote_gg'],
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
        unlockedPieceSetTiers: ['default'],
        hasCompletedSetup: true
    },
    ENTRY_FEE_TIERS: {
        none: { fee: 0, payout: 0 },
        standard: { fee: 50, payout: 80 },
        premium: { fee: 200, payout: 350 },
        tournament: { fee: 500, payout: 900 }
    },
    currentEntryFeeTier: 'none',
    friends: [],
    recentPlayers: [],
    friendRequests: [],
    catalog: {
        avatars: [
            { id: 'avatar_pawn', pieceType: 'pawn', name: 'Pawn', cost: 0, icon: '♟️', rarity: 'Common', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_knight', pieceType: 'knight', name: 'Obsidian Knight', cost: 120, icon: '♞', rarity: 'Rare', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_bishop', pieceType: 'bishop', name: 'Holy Bishop', cost: 180, icon: '♝', rarity: 'Rare', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_rook', pieceType: 'rook', name: 'Iron Citadel Rook', cost: 250, icon: '♜', rarity: 'Epic', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_queen', pieceType: 'queen', name: 'Royal Empress Queen', cost: 400, icon: '♛', rarity: 'Legendary', hasModels: true, has3DModelsSublist: true },
            { id: 'avatar_king', pieceType: 'king', name: 'Epitaph Emperor King', cost: 600, icon: '♚', rarity: 'Mythic', hasModels: true, has3DModelsSublist: true }
        ],
        pawnModels: [
            { id: 'pawn_model_default', pieceType: 'pawn', tier: 0, name: 'Default Pawn', subtitle: 'Original Board Pawn (Standard Design)', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', cost: 0, rarity: 'Common', desc: 'Original classic chess board pawn coin with clean silhouette.' },
            { id: 'pawn_model_1', pieceType: 'pawn', tier: 1, name: 'Vanguard Sentinel', subtitle: '16-Flute Armored Column & Sentinel Crest', polyBadge: 'TIER I • 6,400 POLYS', polyLabel: 'TIER I • 6,400 POLYS', cost: 1000, rarity: 'Rare', desc: '16-fluted architectural column, 4 cardinal shield bosses & faceted crystal finial.' },
            { id: 'pawn_model_2', pieceType: 'pawn', tier: 2, name: 'Astral Paladin', subtitle: '24-Flute Spire, 4 Paladin Wing Shields & Dual Halos', polyBadge: 'TIER II • 12,800 POLYS', polyLabel: 'TIER II • 12,800 POLYS', cost: 2500, rarity: 'Epic', desc: '24-fluted chalice torso, 4 swept paladin shield fins & floating orbital halo.' },
            { id: 'pawn_model_3', pieceType: 'pawn', tier: 3, name: 'Chrono Valkyrie', subtitle: '6-Pillar Sanctum Core, 6 Valkyrie Wings & Gyro Rings', polyBadge: 'TIER III • 21,500 POLYS', polyLabel: 'TIER III • 21,500 POLYS', cost: 5000, rarity: 'Legendary', desc: 'Open 6-column cage architecture housing a suspended glowing octahedron energy core.' },
            { id: 'pawn_model_4', pieceType: 'pawn', tier: 4, name: 'Seraphim Archon', subtitle: '18-Blade Six-Winged Reliquary & Torus-Knot Core', polyBadge: 'TIER IV • 34,000 POLYS', polyLabel: 'TIER IV • 34,000 POLYS', cost: 10000, rarity: 'Legendary', desc: 'Spiral braided torus base, 18 layered seraphim wings & 12-ray sunburst crown.' },
            { id: 'pawn_model_5', pieceType: 'pawn', tier: 5, name: 'Celestial Titan', subtitle: 'Apex 36-Flute Citadel, Double Helix & 16-Ray Crown', polyBadge: 'TIER V • 54,000+ POLYS', polyLabel: 'TIER V • 54,000+ POLYS', cost: 25000, rarity: 'Mythic', desc: 'Ultra high-polygon 36-flute cathedral base, double-helix core, 8 floating shards & astrolabe.' }
        ],
        pieceModels: {
            pawn: [
                { id: 'pawn_model_default', pieceType: 'pawn', tier: 0, name: 'Default Pawn', subtitle: 'Original Board Pawn (Standard Design)', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', cost: 0, rarity: 'Common', desc: 'Original classic chess board pawn coin with clean silhouette.' },
                { id: 'pawn_model_1', pieceType: 'pawn', tier: 1, name: 'Vanguard Sentinel', subtitle: '16-Flute Armored Column & Sentinel Crest', polyBadge: 'TIER I • 6,400 POLYS', polyLabel: 'TIER I • 6,400 POLYS', cost: 1000, rarity: 'Rare', desc: '16-fluted architectural column, 4 cardinal shield bosses & faceted crystal finial.' },
                { id: 'pawn_model_2', pieceType: 'pawn', tier: 2, name: 'Astral Paladin', subtitle: '24-Flute Spire, 4 Paladin Wing Shields & Dual Halos', polyBadge: 'TIER II • 12,800 POLYS', polyLabel: 'TIER II • 12,800 POLYS', cost: 2500, rarity: 'Epic', desc: '24-fluted chalice torso, 4 swept paladin shield fins & floating orbital halo.' },
                { id: 'pawn_model_3', pieceType: 'pawn', tier: 3, name: 'Chrono Valkyrie', subtitle: '6-Pillar Sanctum Core, 6 Valkyrie Wings & Gyro Rings', polyBadge: 'TIER III • 21,500 POLYS', polyLabel: 'TIER III • 21,500 POLYS', cost: 5000, rarity: 'Legendary', desc: 'Open 6-column cage architecture housing a suspended glowing octahedron energy core.' },
                { id: 'pawn_model_4', pieceType: 'pawn', tier: 4, name: 'Seraphim Archon', subtitle: '18-Blade Six-Winged Reliquary & Torus-Knot Core', polyBadge: 'TIER IV • 34,000 POLYS', polyLabel: 'TIER IV • 34,000 POLYS', cost: 10000, rarity: 'Legendary', desc: 'Spiral braided torus base, 18 layered seraphim wings & 12-ray sunburst crown.' },
                { id: 'pawn_model_5', pieceType: 'pawn', tier: 5, name: 'Celestial Titan', subtitle: 'Apex 36-Flute Citadel, Double Helix & 16-Ray Crown', polyBadge: 'TIER V • 54,000+ POLYS', polyLabel: 'TIER V • 54,000+ POLYS', cost: 25000, rarity: 'Mythic', desc: 'Ultra high-polygon 36-flute cathedral base, double-helix core, 8 floating shards & astrolabe.' }
            ],
            knight: [
                { id: 'knight_model_default', pieceType: 'knight', tier: 0, name: 'Default Knight', subtitle: 'Original Royal Warhorse Stallion', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', cost: 0, rarity: 'Common', desc: 'Classic sculpted warhorse stallion bust with arched neck and bridle.' },
                { id: 'knight_model_1', pieceType: 'knight', tier: 1, name: 'Obsidian Cavalier', subtitle: 'Barded Warhorse Bust, Fluted Mane & Steel Chamfron', polyBadge: 'TIER I • 8,200 POLYS', polyLabel: 'TIER I • 8,200 POLYS', cost: 1000, rarity: 'Rare', desc: 'Armored warhorse with gilded chamfron noseplate, brow jewel & rearing hooves.' },
                { id: 'knight_model_2', pieceType: 'knight', tier: 2, name: 'Stormwing Pegasus', subtitle: 'Rearing Destrier, 4 Swept Shoulder Wings & Halos', polyBadge: 'TIER II • 16,400 POLYS', polyLabel: 'TIER II • 16,400 POLYS', cost: 2500, rarity: 'Epic', desc: 'Winged Pegasus warhorse with torus-knot barding & dual orbital neck halos.' },
                { id: 'knight_model_3', pieceType: 'knight', tier: 3, name: 'Valkyrie Destrier', subtitle: '6-Pinion Pegasus Stallion, Sanctum Pillars & Gyro', polyBadge: 'TIER III • 26,800 POLYS', polyLabel: 'TIER III • 26,800 POLYS', cost: 5000, rarity: 'Legendary', desc: '6-pillar sanctum base, 6 valkyrie feather-blades & spinning chrono halo.' },
                { id: 'knight_model_4', pieceType: 'knight', tier: 4, name: 'Seraphim Pegasus', subtitle: '12-Blade Celestial Winged Steed & Sunburst Crest', polyBadge: 'TIER IV • 42,000 POLYS', polyLabel: 'TIER IV • 42,000 POLYS', cost: 10000, rarity: 'Legendary', desc: '12-pinion multi-layered seraphim wings, braided torus base & 12-ray sunburst aura.' },
                { id: 'knight_model_5', pieceType: 'knight', tier: 5, name: 'Astral Sovereign Steed', subtitle: 'Apex 16-Winged Mythic Pegasus, Helix & 8 Lances', polyBadge: 'TIER V • 64,000+ POLYS', polyLabel: 'TIER V • 64,000+ POLYS', cost: 25000, rarity: 'Mythic', desc: '16-petal lotus citadel, double-helix crystals, 16 sovereign wings & 8 floating lances.' }
            ],
            bishop: [
                { id: 'bishop_model_default', pieceType: 'bishop', tier: 0, name: 'Default Bishop', subtitle: 'Original Prelate Mitre Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', cost: 0, rarity: 'Common', desc: 'Classic cleft mitre bishop with diagonal golden sash and orb finial.' },
                { id: 'bishop_model_1', pieceType: 'bishop', tier: 1, name: 'Sanctum Prelate', subtitle: '16-Flute Cassock, Golden Stole & Jeweled Mitre', polyBadge: 'TIER I • 7,600 POLYS', polyLabel: 'TIER I • 7,600 POLYS', cost: 1000, rarity: 'Rare', desc: '16-fluted ecclesiastical column, embroidered twin stoles & faceted mitre jewel.' },
                { id: 'bishop_model_2', pieceType: 'bishop', tier: 2, name: 'Luminous Hierophant', subtitle: '24-Flute Vestment, Twin Croziers & 8-Ray Halo', polyBadge: 'TIER II • 15,200 POLYS', polyLabel: 'TIER II • 15,200 POLYS', cost: 2500, rarity: 'Epic', desc: 'Torus-knot cincture belt, twin sacred crozier staffs & rotating 8-ray halo.' },
                { id: 'bishop_model_3', pieceType: 'bishop', tier: 3, name: 'Oracle Inquisitor', subtitle: '6-Pillar Reliquary Cage, Crystal Core & 12-Ray Sun', polyBadge: 'TIER III • 25,400 POLYS', polyLabel: 'TIER III • 25,400 POLYS', cost: 5000, rarity: 'Legendary', desc: 'Open 6-column reliquary with levitating icosahedron core & 12-ray sunburst.' },
                { id: 'bishop_model_4', pieceType: 'bishop', tier: 4, name: 'Archbishop Seraph', subtitle: '18-Pinion Seraphic Wings & Triple Papal Tiara', polyBadge: 'TIER IV • 39,500 POLYS', polyLabel: 'TIER IV • 39,500 POLYS', cost: 10000, rarity: 'Legendary', desc: '18 seraphic wing pinions, triple-crowned mitre & torus-knot reliquary core.' },
                { id: 'bishop_model_5', pieceType: 'bishop', tier: 5, name: 'Divinity Pontiff', subtitle: 'Apex 36-Flute Cathedral, Double Helix & 16-Ray Halo', polyBadge: 'TIER V • 62,000+ POLYS', polyLabel: 'TIER V • 62,000+ POLYS', cost: 25000, rarity: 'Mythic', desc: '36-flute cathedral base, double-helix crystals, 8 orbital relics & diamond cross.' }
            ],
            rook: [
                { id: 'rook_model_default', pieceType: 'rook', tier: 0, name: 'Default Rook', subtitle: 'Original Castle Turret Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', cost: 0, rarity: 'Common', desc: 'Classic crenellated castle turret rook with 8 battlements.' },
                { id: 'rook_model_1', pieceType: 'rook', tier: 1, name: 'Iron Bastion', subtitle: '12-Buttress Keep, Arrow Slits & Twin War-Tusks', polyBadge: 'TIER I • 8,500 POLYS', polyLabel: 'TIER I • 8,500 POLYS', cost: 1000, rarity: 'Rare', desc: 'Fortified castle keep with 8 glowing arrow-slit windows & curved golden war-tusks.' },
                { id: 'rook_model_2', pieceType: 'rook', tier: 2, name: 'Aegis Fortress', subtitle: '16-Buttress Citadel, 12 Corbels & Beacon Orb', polyBadge: 'TIER II • 17,000 POLYS', polyLabel: 'TIER II • 17,000 POLYS', cost: 2500, rarity: 'Epic', desc: '16 machicolation corbels, quad war-tusks & levitating octahedron turret beacon.' },
                { id: 'rook_model_3', pieceType: 'rook', tier: 3, name: 'Obsidian Monolith', subtitle: '8-Column Siege Sanctum, Reactor Core & Gyro Ring', polyBadge: 'TIER III • 28,200 POLYS', polyLabel: 'TIER III • 28,200 POLYS', cost: 5000, rarity: 'Legendary', desc: '8 outer siege pillars enclosing a spinning energy reactor core & defense gyro.' },
                { id: 'rook_model_4', pieceType: 'rook', tier: 4, name: 'Colossus Dreadnought', subtitle: '12-Merlon Double Crown & Torus-Knot Generator', polyBadge: 'TIER IV • 44,000 POLYS', polyLabel: 'TIER IV • 44,000 POLYS', cost: 10000, rarity: 'Legendary', desc: 'Double-tiered 12-merlon battlement crown, 8 angled bastions & torus-knot core.' },
                { id: 'rook_model_5', pieceType: 'rook', tier: 5, name: 'Eternal Sky-Citadel', subtitle: 'Apex 16-Merlon Keep, Double Helix & 8 Obelisks', polyBadge: 'TIER V • 68,000+ POLYS', polyLabel: 'TIER V • 68,000+ POLYS', cost: 25000, rarity: 'Mythic', desc: '16-petal lotus fortress, double-helix conduits, 8 floating obelisks & star beacon.' }
            ],
            queen: [
                { id: 'queen_model_default', pieceType: 'queen', tier: 0, name: 'Default Queen', subtitle: 'Original Royal Coronet Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', cost: 0, rarity: 'Common', desc: 'Classic royal coronet queen with 12-pearl diadem and velvet dome.' },
                { id: 'queen_model_1', pieceType: 'queen', tier: 1, name: 'Aurelia Duchess', subtitle: '16-Flute Velvet Gown, Collar Torc & 12-Pearl Tiara', polyBadge: 'TIER I • 9,200 POLYS', polyLabel: 'TIER I • 9,200 POLYS', cost: 1000, rarity: 'Rare', desc: 'Sculpted hourglass empress gown, golden collar torc & 12-spike pearl coronet.' },
                { id: 'queen_model_2', pieceType: 'queen', tier: 2, name: 'Celestia Valkyrie', subtitle: '24-Flute Corset, 4 Mantle Wings & 16-Spike Coronet', polyBadge: 'TIER II • 18,500 POLYS', polyLabel: 'TIER II • 18,500 POLYS', cost: 2500, rarity: 'Epic', desc: 'Torus-knot corset brooch, 4 swept empress mantle wings & dual orbital halos.' },
                { id: 'queen_model_3', pieceType: 'queen', tier: 3, name: 'Astral Maharani', subtitle: '6-Pillar Lotus Sanctum, 6 Phoenix Wings & Star Halo', polyBadge: 'TIER III • 30,500 POLYS', polyLabel: 'TIER III • 30,500 POLYS', cost: 5000, rarity: 'Legendary', desc: 'Open 6-column lotus cage with levitating heart gem & 6 phoenix feather-blades.' },
                { id: 'queen_model_4', pieceType: 'queen', tier: 4, name: 'Seraphim Empress', subtitle: '18-Blade Six-Winged Empress & 16-Ray Sunburst Diadem', polyBadge: 'TIER IV • 48,000 POLYS', polyLabel: 'TIER IV • 48,000 POLYS', cost: 10000, rarity: 'Legendary', desc: '18 sculpted seraphim wing pinions, torus-knot heart core & 16-ray sunburst tiara.' },
                { id: 'queen_model_5', pieceType: 'queen', tier: 5, name: 'Sovereign Goddess', subtitle: 'Apex 36-Flute Gown, Double Helix & 20-Spike Crown', polyBadge: 'TIER V • 74,000+ POLYS', polyLabel: 'TIER V • 74,000+ POLYS', cost: 25000, rarity: 'Mythic', desc: '36-flute lotus cathedral gown, double helix, 8 floating diamonds & 20-spike diadem.' }
            ],
            king: [
                { id: 'king_model_default', pieceType: 'king', tier: 0, name: 'Default King', subtitle: 'Original Imperial Cross Coin', polyBadge: 'DEFAULT • STANDARD', polyLabel: 'DEFAULT • STANDARD', cost: 0, rarity: 'Common', desc: 'Classic sovereign monarch piece with 8 crown arches and imperial cross.' },
                { id: 'king_model_1', pieceType: 'king', tier: 1, name: 'Highland Monarch', subtitle: '20-Flute Sovereign Armor, Cape & 8-Arched Crown', polyBadge: 'TIER I • 9,800 POLYS', polyLabel: 'TIER I • 9,800 POLYS', cost: 1000, rarity: 'Rare', desc: '20-fluted royal column, ermine mantle cape, sun breastplate & 8-arched crown.' },
                { id: 'king_model_2', pieceType: 'king', tier: 2, name: 'Solaris Crusader', subtitle: 'Planted Ceremonial Greatsword, 4 Aegis Fins & Cross', polyBadge: 'TIER II • 19,600 POLYS', polyLabel: 'TIER II • 19,600 POLYS', cost: 2500, rarity: 'Epic', desc: 'Front-planted two-handed ceremonial greatsword, 4 shoulder fins & haloed cross.' },
                { id: 'king_model_3', pieceType: 'king', tier: 3, name: 'Chrono Arch-Emperor', subtitle: '8-Pillar Throne Sanctum, 6 Wings & Gyro Monde Cross', polyBadge: 'TIER III • 32,800 POLYS', polyLabel: 'TIER III • 32,800 POLYS', cost: 5000, rarity: 'Legendary', desc: '8-pillar throne cage with spinning core, 6 monarch wings & greatsword.' },
                { id: 'king_model_4', pieceType: 'king', tier: 4, name: 'Seraphim God-King', subtitle: '18-Blade Six-Winged Monarch, Twin Scepters & Sun Crown', polyBadge: 'TIER IV • 52,000 POLYS', polyLabel: 'TIER IV • 52,000 POLYS', cost: 10000, rarity: 'Legendary', desc: '18 seraphim monarch wings, planted greatsword, torus-knot core & 16-ray crown.' },
                { id: 'king_model_5', pieceType: 'king', tier: 5, name: 'Omnipotent Sovereign', subtitle: 'Apex 36-Flute Throne, Double Helix & 8 Royal Blades', polyBadge: 'TIER V • 82,000+ POLYS', polyLabel: 'TIER V • 82,000+ POLYS', cost: 25000, rarity: 'Mythic', desc: '36-flute lotus throne, double helix, 8 floating royal blades & supreme diamond cross.' }
            ]
        },
        frames: [
            { id: 'frame_none', name: 'No Frame', subtitle: 'Standard Unframed Medallion', polyBadge: 'DEFAULT • STANDARD', frameCategory: 'default', tierIndex: 0, cost: 0, border: 'rgba(255,255,255,0.18)', accent: '#90A4AE', pieceIcon: '♟', wingCount: 0, rarity: 'Common' },
            // 10 NORMAL HIGH-POLYGON CHESS CREST FRAMES (500 TO 5,000 COINS)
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
            // 10 ADVANCED LUXURY WINGED HIGH-POLYGON CHESS FRAMES (10,000 TO 50,000 COINS)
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
            // 10 STANDARD TACTICAL CHESS TITLES (100 TO 1,000 COINS)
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
            // 10 HIGH SOVEREIGN VISUAL FX TITLES (1,500 TO 25,000 COINS)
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
            { id: 'skin_default', structureTier: 0, name: 'Default Arena Set', subtitle: 'Restores the original default 3D & 3D Max coins across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'DEFAULT • ORIGINAL 6-PIECE SET', cost: 0, icon: '♟️', rarity: 'Common', wHex: '#f5f0e6', bHex: '#1e293b', trimHex: '#d4af37', glowHex: '#94a3b8' },
            { id: 'skin_obsidian', structureTier: 1, name: 'Volcanic Obsidian & Platinum Citadel Set', subtitle: 'Tier I Fluted Armour Structure & Mirror Obsidian Finish across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'TIER I 3D LINE • OBSIDIAN & PLATINUM', cost: 1500, icon: '🖤', rarity: 'Rare', wHex: '#e2e8f0', bHex: '#090d16', trimHex: '#94a3b8', glowHex: '#38bdf8' },
            { id: 'skin_emerald_jade', structureTier: 2, name: 'Imperial Jade Dragon & 24K Gold Set', subtitle: 'Tier II Dragon-Scale Mecha Relief & Imperial Emerald Jade across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'TIER II 3D LINE • IMPERIAL EMERALD JADE', cost: 3000, icon: '🐉', rarity: 'Rare', wHex: '#d1fae5', bHex: '#022c22', trimHex: '#34d399', glowHex: '#10b981' },
            { id: 'skin_sapphire_ice', structureTier: 2, name: 'Cryo-Sapphire Glacial Prism Set', subtitle: 'Tier II Crystalline Frost Armour & Deep Arctic Sapphire across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'TIER II 3D LINE • CRYO-SAPPHIRE PRISM', cost: 5000, icon: '❄️', rarity: 'Epic', wHex: '#e0f2fe', bHex: '#082f49', trimHex: '#38bdf8', glowHex: '#00f0ff' },
            { id: 'skin_royal_gold', structureTier: 3, name: '24K Sun-Pharaoh Sovereign Gold Set', subtitle: 'Tier III Crowned Royal Regalia & Mirror 24K Bullion across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'TIER III 3D LINE • 24K SOVEREIGN GOLD', cost: 8500, icon: '👑', rarity: 'Epic', wHex: '#fef3c7', bHex: '#451a03', trimHex: '#facc15', glowHex: '#f59e0b' },
            { id: 'skin_amethyst_valkyrie', structureTier: 4, name: 'Amethyst Valkyrie Winged Void Set', subtitle: 'Tier IV Swept Valkyrie Wings & Royal Amethyst Crystal across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'TIER IV 3D LINE • VALKYRIE AMETHYST', cost: 13000, icon: '🔮', rarity: 'Legendary', wHex: '#f3e8ff', bHex: '#2e1065', trimHex: '#e879f9', glowHex: '#a855f7' },
            { id: 'skin_blood_dragon', structureTier: 4, name: 'Crimson Blood-Dragon Overlord Set', subtitle: 'Tier IV Hellfire Spiked Armour & Molten Ruby Core across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'TIER IV 3D LINE • BLOOD-DRAGON RUBY', cost: 18500, icon: '🩸', rarity: 'Legendary', wHex: '#ffe4e6', bHex: '#4c0519', trimHex: '#fb7185', glowHex: '#f43f5e' },
            { id: 'skin_celestial_titan', structureTier: 5, name: 'Celestial Archon Supernova Apex Set', subtitle: 'Tier V Floating Astral Halo & Starlight Diamond Architecture across Pawn, Knight, Bishop, Rook, Queen & King', lineBadge: 'TIER V 3D LINE • CELESTIAL SUPERNOVA', cost: 25000, icon: '✨', rarity: 'Mythic', wHex: '#ffffff', bHex: '#0f172a', trimHex: '#facc15', glowHex: '#38bdf8' }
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
    authInitialized: true,
    sessionActive: false,
    saveData() {},
    formatDisplayName(n) { return n || 'GRANDMASTER'; },
    containsEmoji(s) { return /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s || ''); },
    async validateAndSetProfileSetup() { return { ok: true }; },
    async acquireMatchSession() { return 'sess_local'; },
    async releaseMatchSession() {},
    awardMatchEnd() {},
    getRankDetails(rpVal) {
        return {
            rankName: 'Pawn',
            subTier: 'I',
            fullLabel: 'Pawn I',
            rankGroup: 'Pawn',
            rankId: 'pawn',
            progress: 0,
            rpRemaining: 50,
            totalRP: rpVal || 0,
            badgeClass: 'rank-pawn'
        };
    },
    getXPRequiredForNextLevel() { return 100; }
};
var FtechSystem = window.FtechSystem = Object.assign({}, _defaultFtechFallback, window.FtechSystem || {});
if (!FtechSystem.catalog || !FtechSystem.catalog.avatars) {
    FtechSystem.catalog = _defaultFtechFallback.catalog;
}
if (!FtechSystem.catalog.pawnModels || !FtechSystem.catalog.pawnModels.length) {
    FtechSystem.catalog.pawnModels = _defaultFtechFallback.catalog.pawnModels;
}
if (!FtechSystem.catalog.pieceModels) {
    FtechSystem.catalog.pieceModels = _defaultFtechFallback.catalog.pieceModels;
}
if (!FtechSystem.RANK_TIERS || FtechSystem.RANK_TIERS.length < 32) {
    FtechSystem.RANK_TIERS = _defaultFtechFallback.RANK_TIERS;
}
if (!FtechSystem.account) {
    FtechSystem.account = _defaultFtechFallback.account;
}
if (!FtechSystem.catalog.boards || !FtechSystem.catalog.boards.some(b => b.id === 'board_3d_1')) {
    FtechSystem.catalog.boards = _defaultFtechFallback.catalog.boards;
}
if (FtechSystem.account) {
    if (!Array.isArray(FtechSystem.account.inventory)) FtechSystem.account.inventory = [];
    if (!FtechSystem.account.inventory.includes('board_default')) {
        FtechSystem.account.inventory.push('board_default');
    }
    const validBoardIds = _defaultFtechFallback.catalog.boards.map(b => b.id);
    if (!validBoardIds.includes(FtechSystem.account.equippedBoard)) {
        FtechSystem.account.equippedBoard = 'board_default';
    }
    if (!validBoardIds.includes(FtechSystem.account.board)) {
        FtechSystem.account.board = FtechSystem.account.equippedBoard || 'board_default';
    }
}

// Global current selections
let selectedColor = 'w'; // 'w' or 'b' for vs computer
let activeStoreCategory = 'avatars'; // 'avatars', 'frames', 'titles', 'skins'
let activeAvatarSubView = 'main'; // 'main' or 'piece_models'
let activePieceModelType = 'pawn'; // 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king'
let activeFriendsSubTab = 'online'; // 'online', 'requests', 'recents'
let selectedJourneyRank = 'pawn'; // 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king', 'grandmaster', 'legend'

// Rank definitions table for V3 Journey & Badges
const V3_RANKS = [
    { id: 'pawn', name: 'Pawn', rpMin: 0, rpMax: 199, badgeColor: '#b0bec5', tiers: ['I', 'II', 'III', 'Elite'] },
    { id: 'knight', name: 'Knight', rpMin: 200, rpMax: 499, badgeColor: '#81c784', tiers: ['I', 'II', 'III', 'Elite'] },
    { id: 'bishop', name: 'Bishop', rpMin: 500, rpMax: 799, badgeColor: '#64b5f6', tiers: ['I', 'II', 'III', 'Elite'] },
    { id: 'rook', name: 'Rook', rpMin: 800, rpMax: 1099, badgeColor: '#ba68c8', tiers: ['I', 'II', 'III', 'Elite'] },
    { id: 'queen', name: 'Queen', rpMin: 1100, rpMax: 1399, badgeColor: '#f06292', tiers: ['I', 'II', 'III', 'Elite'] },
    { id: 'king', name: 'King', rpMin: 1400, rpMax: 1699, badgeColor: '#ffca28', tiers: ['I', 'II', 'III', 'Elite'] },
    { id: 'grandmaster', name: 'Grandmaster', rpMin: 1700, rpMax: 2099, badgeColor: '#00e5ff', tiers: ['I', 'II', 'III', 'Elite'] },
    { id: 'legend', name: 'Legend', rpMin: 2100, rpMax: 99999, badgeColor: '#ff9100', tiers: ['I', 'II', 'III', 'Elite'] }
];

// Journey rewards definition map
const JOURNEY_REWARDS = {
    pawn: { title: 'Pawn Elite Border', rewardCoins: 200, border: '#b0bec5', desc: 'Secure initial battle points.' },
    knight: { title: 'Knight Border & Title', rewardCoins: 1000, border: '#81c784', desc: 'Prestige tactical evolution unlocked.' },
    bishop: { title: 'Bishop Golden Title', rewardCoins: 1500, border: '#64b5f6', desc: 'Master diagonal line traps.' },
    rook: { title: 'Citadel Custom Skin', rewardCoins: 2000, border: '#ba68c8', desc: 'Solidify your defense arrays.' },
    queen: { title: 'Queen Royal Frame', rewardCoins: 3000, border: '#f06292', desc: 'Unlock royal level permissions.' },
    king: { title: 'King Golden Shroud Frame', rewardCoins: 5000, border: '#ffca28', desc: 'Claim ultimate prestige tag.' },
    grandmaster: { title: 'Grandmaster Halo Frame', rewardCoins: 7500, border: '#e0f7fa', desc: 'Enter legendary halls.' },
    legend: { title: 'The Ultimate Legend Frame', rewardCoins: 15000, border: '#ff9100', desc: 'Ascend to absolute godhood.' }
};

function filterUsernameEmojiInput(el) {
    if (!el || !FtechSystem.containsEmoji) return;
    if (FtechSystem.containsEmoji(el.value)) {
        el.value = el.value.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
        showToast('Emojis are not allowed in usernames.');
    }
}

// Start Sequence
window.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
        FtechSystem.init();
        FtechSystem.account.hasCompletedSetup = true;
        if (!FtechSystem.account.username || FtechSystem.account.username === 'Grandmaster Guest') {
            FtechSystem.account.username = 'GRANDMASTER';
        }
        if (!FtechSystem.account.country) {
            FtechSystem.account.country = 'IN';
        }
        const modeParam = params.get('boardMode');
        if (modeParam && typeof window.setBoardViewMode === 'function') {
            window.setBoardViewMode(modeParam);
        }
        transitionScreenV3('lobby');
        syncLobbyHUD();
        if (params.get('match') === '1') {
            setTimeout(() => {
                if (modeParam && typeof window.setBoardViewMode === 'function') {
                    window.setBoardViewMode(modeParam);
                }
                startV3ComputerMatch();
            }, 150);
        }
        setTimeout(initXpHoldReveal, 200);
        return;
    }
    transitionScreenV3('splash-screen');
    runSplashAnimation();
    setTimeout(initXpHoldReveal, 500);
});

// Run smooth hardware-timed Splash Screen loader while booting FtechSystem in parallel
function runSplashAnimation() {
    const progressBar = document.getElementById('splash-progress');
    const percentText = document.getElementById('splash-percent-text') || document.getElementById('splash-percentage');
    // Start FtechSystem initialization immediately in parallel so auth/profile hydration finishes while splash animates
    if (!FtechSystem._initStartedFromSplash) {
        FtechSystem._initStartedFromSplash = true;
        try {
            FtechSystem.init();
        } catch (e) {}
    }
    const startMs = performance.now();
    const durationMs = 1350;

    function stepSplash(nowMs) {
        const elapsed = Math.max(0, (nowMs || performance.now()) - startMs);
        const percent = Math.min(100, Math.round((elapsed / durationMs) * 100));
        if (progressBar) progressBar.style.width = percent + '%';
        if (percentText) percentText.textContent = percent + '%';
        if (percent >= 100) {
            checkInitialAuth();
            return;
        }
        requestAnimationFrame(stepSplash);
    }

    requestAnimationFrame(stepSplash);
}

// Coordinate Auth check with non-blocking watchdog so Splash Screen never hangs
function checkInitialAuth() {
    if (!FtechSystem._initStartedFromSplash) {
        FtechSystem._initStartedFromSplash = true;
        FtechSystem.init();
    }

    const routeFromLocalCacheOrLogin = () => {
        const splashEl = document.getElementById('splash-screen');
        if (!splashEl || splashEl.classList.contains('hidden-screen')) return;
        try {
            const cache = localStorage.getItem('ftech_chess_v2_profile');
            if (cache) {
                const profile = JSON.parse(cache || '{}');
                const localSetupDone = (profile && profile.hasCompletedSetup === true) ||
                                       (profile && profile.username && profile.username !== 'Grandmaster Guest' && profile.country);
                if (localSetupDone) {
                    FtechSystem.account = { ...FtechSystem.account, ...profile };
                    transitionScreenV3('lobby');
                    syncLobbyHUD();
                    return;
                }
            }
        } catch (e) {}
        transitionScreenV3('login-screen');
    };

    const bootDeadline = Date.now() + 900;
   
    // Periodically check if Auth initialization is completed before transitioning
    const authCheckInterval = setInterval(() => {
        if (FtechSystem.authInitialized) {
            clearInterval(authCheckInterval);
           
            // If we have an active cloud session, fetchCloudProfile was already triggered.
            // Guard with a 900ms fallback so a slow/offline Firestore WebChannel never traps #splash-screen.
            if (FtechSystem.sessionActive) {
                console.log("Ftech V3 Boot: Session found, waiting for Firestore integration...");
                setTimeout(routeFromLocalCacheOrLogin, 900);
                return;
            }
           
            routeFromLocalCacheOrLogin();
        } else if (Date.now() >= bootDeadline) {
            clearInterval(authCheckInterval);
            FtechSystem.authInitialized = true;
            routeFromLocalCacheOrLogin();
        }
    }, 40);
}

// Handle UI Screen Switches
function transitionScreenV3(screenId) {
    // Hide all main containers
    document.getElementById('splash-screen').classList.add('hidden-screen');
    document.getElementById('splash-screen').classList.remove('active-screen');
   
    document.getElementById('login-screen').classList.add('hidden-screen');
    document.getElementById('login-screen').classList.remove('active-screen');
   
    document.getElementById('setup-screen').classList.add('hidden-screen');
    document.getElementById('setup-screen').classList.remove('active-screen');
   
    document.getElementById('lobby').classList.add('hidden-screen');
    document.getElementById('lobby').classList.remove('active-screen');
   
    document.getElementById('game-screen').classList.add('hidden-screen');
    document.getElementById('game-screen').classList.remove('active-screen');
   
    // Show chosen screen
    const target = document.getElementById(screenId);
    if (target) {
        target.classList.remove('hidden-screen');
        target.classList.add('active-screen');
    }

    // Strictly play the single Royal Grandmaster BGM ONLY in Lobby; immediately STOP BGM when entering any Game Match!
    if (typeof AudioManager !== 'undefined') {
        if (screenId === 'game-screen') {
            if (typeof AudioManager.stopBackgroundMusic === 'function') {
                AudioManager.stopBackgroundMusic();
            }
        } else if (screenId === 'lobby' || screenId === 'login-screen' || screenId === 'setup-screen') {
            if (typeof AudioManager.setSceneMusic === 'function') {
                AudioManager.setSceneMusic('lobby');
            }
        }
    }

    // Explicitly trigger WebGL 3D Canvas dimension updates so piece rendering and chessboard load perfectly
    if (screenId === 'game-screen') {
        if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
            window.syncInGameModeSwitcherVisibility();
        }
        setTimeout(() => {
            if (typeof onWindowResize === 'function') {
                onWindowResize();
            }
        }, 150);
    }
}

// Switch between Login Box and New Account (Register) Box inside #login-screen
function switchAuthBox(mode) {
    const loginBox = document.getElementById('auth-box-login');
    const regBox = document.getElementById('auth-box-register');
    const tabLogin = document.getElementById('tab-auth-login');
    const tabReg = document.getElementById('tab-auth-register');

    if (mode === 'register') {
        if (loginBox) loginBox.classList.add('hidden-auth-box');
        if (regBox) regBox.classList.remove('hidden-auth-box');
        if (tabLogin) tabLogin.classList.remove('active');
        if (tabReg) tabReg.classList.add('active');
        const emailEl = document.getElementById('regs-email-input');
        if (emailEl) setTimeout(() => emailEl.focus(), 60);
    } else {
        if (regBox) regBox.classList.add('hidden-auth-box');
        if (loginBox) loginBox.classList.remove('hidden-auth-box');
        if (tabReg) tabReg.classList.remove('active');
        if (tabLogin) tabLogin.classList.add('active');
        const emailEl = document.getElementById('login-email-input');
        if (emailEl) setTimeout(() => emailEl.focus(), 60);
    }
}

function toggleAuthPasswordVisibility(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    if (btnEl) {
        btnEl.classList.toggle('is-revealed', isPass);
    }
}

function handleForgotPasswordClick() {
    const emailEl = document.getElementById('login-email-input');
    const email = emailEl ? emailEl.value.trim() : '';
    if (!email) {
        showToast('ENTER YOUR EMAIL ADDRESS FIRST TO RESET PASSWORD.');
        if (emailEl) emailEl.focus();
        return;
    }
    if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length || typeof firebase.auth !== 'function') {
        showToast('PASSWORD RESET LINK DISPATCHED TO ' + email.toUpperCase());
        return;
    }
    firebase.auth().sendPasswordResetEmail(email)
        .then(() => showToast('PASSWORD RESET EMAIL SENT TO ' + email.toUpperCase()))
        .catch(err => showToast('RESET ERROR: ' + err.message));
}

// Legacy modal helpers route directly to the inline Login / New Account boxes
function showEmailForm() {
    switchAuthBox('login');
}

function showEmailRegisterForm() {
    switchAuthBox('register');
}

function closeLoginEmailModal() {
    const el = document.getElementById('email-form-modal');
    if (el) el.remove();
}

async function submitEmailLogin() {
    const emailEl = document.getElementById('login-email-input');
    const passEl = document.getElementById('login-pass-input');
    const email = emailEl ? emailEl.value.trim().toLowerCase() : '';
    const pass = passEl ? passEl.value : '';
    if (!email || !pass) {
        showToast("PLEASE ENTER BOTH EMAIL AND PASSWORD.");
        return;
    }

    showToast("AUTHENTICATING ACCOUNT...");

    // 1. Authenticate against authoritative backend account store (/api/auth/email-login)
    try {
        const resp = await fetch('/api/auth/email-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password: pass })
        });
        const data = await resp.json().catch(() => null);
        if (resp.ok && data && data.ok && data.uid) {
            closeLoginEmailModal();
            FtechSystem.sessionActive = true;
            FtechSystem.authSkipped = false;
            FtechSystem.loadAccountData(data.uid);
            if (data.profile && typeof data.profile === 'object') {
                FtechSystem.account = Object.assign({}, FtechSystem.account, data.profile);
            }
            FtechSystem.account.uid = data.uid;
            FtechSystem.account.email = data.email || email;
            FtechSystem.account.isGuest = false;
            FtechSystem.account.hasCompletedSetup = true;
            try {
                localStorage.setItem('ftech_active_uid_v1', data.uid);
            } catch (e) {}
            FtechSystem.saveData();
            showToast(`WELCOME BACK, ${(FtechSystem.account.username || 'GRANDMASTER').toUpperCase()}!`);
            transitionScreenV3('lobby');
            syncLobbyHUD();
            return;
        }
        if (resp.status === 401) {
            showToast(data && data.message ? data.message : "INCORRECT EMAIL OR PASSWORD.");
            return;
        }
    } catch (e) {
        // Fall through to local registry or Firebase Auth
    }

    // 2. Check persistent device account registry (meerash_registered_accounts_v1)
    try {
        const regRaw = localStorage.getItem('meerash_registered_accounts_v1');
        const regMap = regRaw ? JSON.parse(regRaw) : {};
        const localRec = regMap[email];
        if (localRec) {
            if (localRec.password !== pass) {
                showToast("INCORRECT EMAIL OR PASSWORD.");
                return;
            }
            closeLoginEmailModal();
            FtechSystem.sessionActive = true;
            FtechSystem.authSkipped = false;
            FtechSystem.loadAccountData(localRec.uid);
            if (localRec.profile && typeof localRec.profile === 'object') {
                FtechSystem.account = Object.assign({}, FtechSystem.account, localRec.profile);
            }
            FtechSystem.account.uid = localRec.uid;
            FtechSystem.account.email = email;
            FtechSystem.account.isGuest = false;
            FtechSystem.account.hasCompletedSetup = true;
            localStorage.setItem('ftech_active_uid_v1', localRec.uid);
            FtechSystem.saveData();
            showToast(`WELCOME BACK, ${(FtechSystem.account.username || 'GRANDMASTER').toUpperCase()}!`);
            transitionScreenV3('lobby');
            syncLobbyHUD();
            return;
        }
    } catch (e) {}

    // 3. Fallback to Firebase Auth if initialized with live credentials
    if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && typeof firebase.auth === 'function') {
        firebase.auth().signInWithEmailAndPassword(email, pass)
            .then((result) => {
                closeLoginEmailModal();
                showToast("SUCCESSFULLY AUTHENTICATED! SYNCING PROFILE...");
                FtechSystem.sessionActive = true;
                if (result && result.user) {
                    FtechSystem.currentUser = result.user;
                    FtechSystem.loadAccountData(result.user.uid);
                    FtechSystem.account.uid = result.user.uid;
                    FtechSystem.account.email = result.user.email;
                    FtechSystem.account.isGuest = false;
                }
                FtechSystem.fetchCloudProfile();
            })
            .catch(() => {
                showToast("ACCOUNT NOT FOUND OR INCORRECT PASSWORD. PLEASE CREATE AN ACCOUNT FIRST.");
            });
        return;
    }

    showToast("ACCOUNT NOT FOUND. PLEASE CREATE A NEW ACCOUNT FIRST.");
}

async function submitEmailRegister() {
    const nameEl = document.getElementById('regs-username-input');
    const emailEl = document.getElementById('regs-email-input');
    const passEl = document.getElementById('regs-pass-input');
    const chosenName = nameEl ? nameEl.value.trim() : '';
    const email = emailEl ? emailEl.value.trim().toLowerCase() : '';
    const pass = passEl ? passEl.value : '';
    if (!email || !email.includes('@') || pass.length < 6) {
        showToast("PROVIDE A VALID EMAIL & AT LEAST 6 CHAR PASSWORD.");
        return;
    }
    if (chosenName && (chosenName.length < 3 || chosenName.length > 18)) {
        showToast("USERNAME MUST BE 3 TO 18 CHARACTERS.");
        return;
    }

    // Check local claimed username registry before registering
    if (chosenName) {
        const normalizedName = chosenName.toLowerCase();
        try {
            const rawMap = localStorage.getItem('meerash_claimed_usernames_map_v1');
            const claimedMap = rawMap ? JSON.parse(rawMap) : {};
            if (claimedMap[normalizedName]) {
                showToast(`USERNAME "${chosenName.toUpperCase()}" IS ALREADY TAKEN! CHOOSE A UNIQUE NAME.`);
                return;
            }
        } catch (e) {}
    }

    showToast("REGISTERING NEW ACCOUNT...");

    try {
        const resp = await fetch('/api/auth/email-signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email,
                password: pass,
                username: chosenName || undefined
            })
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || (data && data.ok === false)) {
            if (data && data.error === 'EMAIL_EXISTS') {
                showToast("EMAIL ALREADY REGISTERED! PLEASE SIGN IN WITH YOUR PASSWORD.");
                switchAuthBox('login');
                const loginEmailEl = document.getElementById('login-email-input');
                if (loginEmailEl) loginEmailEl.value = email;
                return;
            }
            if (data && data.error === 'USERNAME_TAKEN') {
                const sugg = Array.isArray(data.suggestions) && data.suggestions.length
                    ? ` TRY: ${data.suggestions.slice(0, 2).join(', ')}`
                    : '';
                showToast(`USERNAME "${chosenName.toUpperCase()}" IS ALREADY TAKEN!${sugg}`);
                return;
            }
            showToast((data && data.message) || "REGISTRATION FAILED. PLEASE TRY AGAIN.");
            return;
        }

        if (data && data.ok && data.uid) {
            closeLoginEmailModal();
            FtechSystem.sessionActive = true;
            FtechSystem.authSkipped = false;
            if (data.profile && typeof data.profile === 'object') {
                FtechSystem.account = Object.assign({}, FtechSystem.account, data.profile);
            }
            FtechSystem.account.uid = data.uid;
            FtechSystem.account.email = email;
            FtechSystem.account.isGuest = false;

            // Mirror to device account registry so login works offline too
            try {
                const regRaw = localStorage.getItem('meerash_registered_accounts_v1');
                const regMap = regRaw ? JSON.parse(regRaw) : {};
                regMap[email] = {
                    uid: data.uid,
                    email,
                    password: pass,
                    profile: Object.assign({}, FtechSystem.account)
                };
                localStorage.setItem('meerash_registered_accounts_v1', JSON.stringify(regMap));
                localStorage.setItem('ftech_active_uid_v1', data.uid);
            } catch (e) {}

            if (chosenName && chosenName.length >= 3) {
                FtechSystem.account.username = chosenName;
                FtechSystem.account.hasCompletedSetup = true;
                FtechSystem.saveData();
                showToast(`ACCOUNT CREATED! WELCOME, ${chosenName.toUpperCase()}!`);
                transitionScreenV3('lobby');
                syncLobbyHUD();
            } else {
                const setupInput = document.getElementById('setup-username-input');
                if (setupInput) setupInput.value = '';
                const uidLabel = document.getElementById('setup-generated-uid');
                if (uidLabel) uidLabel.innerText = data.uid;
                transitionScreenV3('setup-screen');
            }
            return;
        }
    } catch (e) {
        // Fallback if offline
    }

    // Offline local registration fallback
    const generatedUid = 'FT-' + Math.floor(100000 + Math.random() * 900000);
    FtechSystem.account.uid = generatedUid;
    FtechSystem.account.email = email;
    FtechSystem.account.isGuest = false;
    if (chosenName && chosenName.length >= 3) {
        FtechSystem.account.username = chosenName;
        FtechSystem.account.hasCompletedSetup = true;
    }
    try {
        const regRaw = localStorage.getItem('meerash_registered_accounts_v1');
        const regMap = regRaw ? JSON.parse(regRaw) : {};
        regMap[email] = {
            uid: generatedUid,
            email,
            password: pass,
            profile: Object.assign({}, FtechSystem.account)
        };
        localStorage.setItem('meerash_registered_accounts_v1', JSON.stringify(regMap));
        localStorage.setItem('ftech_active_uid_v1', generatedUid);
    } catch (e) {}
    FtechSystem.saveData();
    closeLoginEmailModal();
    if (chosenName && chosenName.length >= 3) {
        showToast(`ACCOUNT CREATED! WELCOME, ${chosenName.toUpperCase()}!`);
        transitionScreenV3('lobby');
        syncLobbyHUD();
    } else {
        transitionScreenV3('setup-screen');
    }
}

// Google Login Click Handlers
function handleGoogleLoginClick() {
    if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length || typeof firebase.auth !== 'function') {
        showToast("LOCAL ARENA: Launching instant profile setup...");
        setTimeout(() => {
            generateSetupUID();
            transitionScreenV3('setup-screen');
        }, 600);
        return;
    }
    showToast("LAUNCHING GOOGLE GATEWAY...");
    const provider = new firebase.auth.GoogleAuthProvider();
    firebase.auth().signInWithPopup(provider)
        .then((result) => {
            showToast("GOOGLE ACCOUNT RETRIEVED SUCCESSFULLY!");
            FtechSystem.sessionActive = true;
            FtechSystem.currentUser = result.user;
            FtechSystem.loadAccountData(result.user.uid);
            FtechSystem.account.uid = result.user.uid;
            FtechSystem.account.email = result.user.email;
            if (!FtechSystem.account.username || FtechSystem.account.username === 'Grandmaster Guest') {
                FtechSystem.account.username = result.user.displayName || result.user.email.split('@')[0];
            }
            showToast("GOOGLE ACCOUNT LINKED! SYNCING PROFILE...");
            FtechSystem.fetchCloudProfile();
        })
        .catch(err => {
            console.warn("Google signInWithPopup failed, trying redirect...", err);
            firebase.auth().signInWithRedirect(provider)
                .catch(redirectErr => {
                    showToast("ERROR: Google Auth failed - " + redirectErr.message);
                });
        });
}

function handleFacebookLoginClick() {
    if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length || typeof firebase.auth !== 'function') {
        showToast("LOCAL ARENA: Launching instant profile setup...");
        setTimeout(() => {
            generateSetupUID();
            transitionScreenV3('setup-screen');
        }, 600);
        return;
    }
    showToast("LAUNCHING FACEBOOK GATEWAY...");
    const provider = new firebase.auth.FacebookAuthProvider();
    if (provider.addScope) {
        provider.addScope('public_profile');
        provider.addScope('email');
    }
    firebase.auth().signInWithPopup(provider)
        .then((result) => {
            showToast("FACEBOOK ACCOUNT RETRIEVED SUCCESSFULLY!");
            FtechSystem.sessionActive = true;
            FtechSystem.currentUser = result.user;
            FtechSystem.loadAccountData(result.user.uid);
            FtechSystem.account.uid = result.user.uid;
            FtechSystem.account.email = result.user.email || '';
            FtechSystem.account.isGuest = false;
            FtechSystem.account.authProviders = (result.user.providerData || []).map(p => p.providerId);
            if (!FtechSystem.account.username || FtechSystem.account.username === 'Grandmaster Guest') {
                FtechSystem.account.username = result.user.displayName || 'Grandmaster';
            }
            FtechSystem.fetchCloudProfile();
        })
        .catch(err => {
            console.warn("Facebook signInWithPopup failed, trying redirect...", err);
            firebase.auth().signInWithRedirect(provider)
                .catch(redirectErr => {
                    showToast("ERROR: Facebook Auth failed - " + redirectErr.message);
                });
        });
}
window.handleFacebookLoginClick = handleFacebookLoginClick;

async function handleGuestLoginClick() {
    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.startGuestSession === 'function') {
        await FtechSystem.startGuestSession();
    } else {
        FtechSystem.authSkipped = true;
        FtechSystem.sessionActive = false;
    }
    if (!FtechSystem.account.playerId || FtechSystem.account.playerId === 'FUTX000000') {
        generateSetupUID();
    }
    if (FtechSystem.account.hasCompletedSetup) {
        transitionScreenV3('lobby');
        syncLobbyHUD();
    } else {
        transitionScreenV3('setup-screen');
    }
    showToast("GUEST ARENA MODE ACTIVATED!");
}

function renderUsernameSuggestionsUI(boxId, msgId, chipsId, inputId, message, suggestions) {
    const box = document.getElementById(boxId);
    const msgEl = document.getElementById(msgId);
    const chipsEl = document.getElementById(chipsId);
    if (!box || !chipsEl) return;

    if (!Array.isArray(suggestions) || suggestions.length === 0) {
        box.classList.add('hidden-info');
        return;
    }

    if (msgEl) {
        msgEl.innerText = message || 'This username is already taken. Here are some available alternatives.';
    }
    chipsEl.innerHTML = '';
    suggestions.forEach((cand) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'username-suggestion-chip';
        chip.style.cssText = 'padding: 4px 10px; font-size: 11px; font-weight: 600; color: #FFFFFF; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.24); border-radius: 6px; cursor: pointer;';
        chip.innerText = cand;
        chip.onclick = () => {
            const inp = document.getElementById(inputId);
            if (inp) {
                inp.value = cand;
                inp.focus();
            }
        };
        chipsEl.appendChild(chip);
    });
    box.classList.remove('hidden-info');
}
window.renderUsernameSuggestionsUI = renderUsernameSuggestionsUI;

// First Time Profile Setup Actions
let currentSetupEmoji = '♟️';
function selectSetupAvatar(element, emoji) {
    const items = document.querySelectorAll('.avatar-setup-item');
    items.forEach(el => el.classList.remove('selected'));
    element.classList.add('selected');
    currentSetupEmoji = emoji;
}

function generateSetupUID() {
    const pid = FtechSystem.generatePlayerId ? FtechSystem.generatePlayerId() : ('FUTX' + Math.floor(100000 + Math.random() * 900000));
    FtechSystem.account.playerId = pid;
    const el = document.getElementById('setup-generated-uid');
    if (el) el.innerText = pid;
}

async function submitUserProfile() {
    const usernameInput = document.getElementById('setup-username-input').value.trim();
    const country = document.getElementById('setup-country-select').value;
    const playerId = FtechSystem.account.playerId || (document.getElementById('setup-generated-uid') && document.getElementById('setup-generated-uid').innerText);

    const suggBox = document.getElementById('username-suggestions-box');
    if (suggBox) suggBox.classList.add('hidden-info');

    if (FtechSystem.containsEmoji && FtechSystem.containsEmoji(usernameInput)) {
        showToast('Usernames cannot contain emojis or emoticons.');
        return;
    }

    let avatarId = 'avatar_pawn';
    if (currentSetupEmoji === '♞') avatarId = 'avatar_knight';
    if (currentSetupEmoji === '♝') avatarId = 'avatar_bishop';
    if (currentSetupEmoji === '♜') avatarId = 'avatar_rook';
    if (currentSetupEmoji === '♛') avatarId = 'avatar_queen';
    if (currentSetupEmoji === '♚') avatarId = 'avatar_king';

    if (FtechSystem.sessionActive && FtechSystem.currentUser) {
        FtechSystem.account.uid = FtechSystem.currentUser.uid;
    }

    showToast('VERIFYING USERNAME AVAILABILITY...');
    const result = await FtechSystem.validateAndSetProfileSetup({
        username: usernameInput,
        avatar: avatarId,
        country,
        playerId
    });

    if (!result.ok) {
        showToast(result.msg || 'Profile setup failed.');
        if (result.code === 'USERNAME_TAKEN' || (result.suggestions && result.suggestions.length)) {
            renderUsernameSuggestionsUI(
                'username-suggestions-box',
                'username-suggestions-msg',
                'username-suggestions-chips',
                'setup-username-input',
                result.msg,
                result.suggestions
            );
        }
        return;
    }

    showToast('LEGEND PROFILE COMMISSIONED SUCCESSFULLY.');
    transitionScreenV3('lobby');
    syncLobbyHUD();
}

async function submitProfileUsernameRename() {
    const inp = document.getElementById('profile-rename-input');
    if (!inp) return;
    const raw = inp.value.trim();
    const suggBox = document.getElementById('profile-username-suggestions-box');
    if (suggBox) suggBox.classList.add('hidden-info');

    const res = await FtechSystem.validateAndSetProfileSetup({
        username: raw,
        avatar: FtechSystem.account.avatar,
        country: FtechSystem.account.country,
        playerId: FtechSystem.account.playerId
    });
    if (!res.ok) {
        showToast(res.msg || 'Username change failed.');
        if (res.code === 'USERNAME_TAKEN' || (res.suggestions && res.suggestions.length)) {
            renderUsernameSuggestionsUI(
                'profile-username-suggestions-box',
                'profile-username-suggestions-msg',
                'profile-username-suggestions-chips',
                'profile-rename-input',
                res.msg,
                res.suggestions
            );
        }
        return;
    }
    showToast(`CALLSIGN UPDATED TO ${res.username.toUpperCase()}!`);
    syncLobbyHUD();
    const nameEl = document.getElementById('p3-username');
    if (nameEl) nameEl.innerText = res.username;
}
window.submitProfileUsernameRename = submitProfileUsernameRename;

function openAccountConflictModal(conflictState) {
    const modal = document.getElementById('account-conflict-modal');
    if (!modal) return;
    const desc = document.getElementById('account-conflict-desc');
    if (desc && conflictState && conflictState.providerName) {
        desc.innerText = `This ${conflictState.providerName} credential is already linked to an existing MEERASH-CHESS account. Choose how you would like to proceed after authenticating with that account:`;
    }
    modal.classList.remove('hidden-info');
}
window.openAccountConflictModal = openAccountConflictModal;

function closeAccountConflictModal() {
    const modal = document.getElementById('account-conflict-modal');
    if (modal) modal.classList.add('hidden-info');
}
window.closeAccountConflictModal = closeAccountConflictModal;

// Synchronize top HUD indicators
function syncLobbyHUD() {
    const acc = FtechSystem.account;
    const details = FtechSystem.getRankDetails(acc.rp);
    const avatarAsset = FtechSystem.catalog.avatars.find(a => a.id === acc.avatar) || FtechSystem.catalog.avatars[0];
    const frameAsset = FtechSystem.catalog.frames.find(f => f.id === acc.frame) || FtechSystem.catalog.frames[0];
   
    // Set text displays
    const displayedName = FtechSystem.formatDisplayName ? FtechSystem.formatDisplayName(acc.username) : acc.username;
    document.getElementById('hud-username-display').innerHTML = `${displayedName.toUpperCase()} <span class="lobby-hud-level xp-hold-trigger" id="hud-level-display" data-xp-reveal>LVL ${acc.level}</span><span class="xp-hold-tooltip hidden-info" id="hud-xp-tooltip"></span>`;
    initXpHoldReveal();
    document.getElementById('hud-rank-name').innerText = `${details.rankName} ${details.subTier}`;
    document.getElementById('hud-wallet-coins-val').innerText = acc.coins;
    const gemsEl = document.getElementById('hud-wallet-gems-val');
    if (gemsEl) gemsEl.innerText = acc.gems || 0;

    const rankLabel = document.getElementById('lobby-rank-label');
    const rankRpText = document.getElementById('lobby-rank-rp-text');
    const rankBar = document.getElementById('lobby-rank-progress-bar');
    const rankBadgeWrap = document.getElementById('lobby-rank-badge-wrap');
    if (rankLabel) rankLabel.innerText = details.fullLabel.toUpperCase();
    if (rankRpText) {
        const nextTier = FtechSystem.RANK_TIERS.find(t => t.minRp > acc.rp);
        if (nextTier) {
            rankRpText.innerText = `${acc.rp} / ${nextTier.minRp} RP`;
        } else {
            rankRpText.innerText = `${acc.rp} RP — MAX TIER`;
        }
    }
    if (rankBar) rankBar.style.width = Math.max(6, Number(details.progress || 0)) + '%';
    if (rankBadgeWrap) {
        const claimedModel = (typeof getActiveClaimedRankModelInfo === 'function')
            ? getActiveClaimedRankModelInfo()
            : { rankId: details.rankId || 'pawn', subTierNum: 1, subTierRoman: details.subTier || 'I', model3DTier: 1, badgeLabel: (details.fullLabel || 'PAWN I').toUpperCase() };
        const fallbackSvg = generateRankBadgeSVG(claimedModel.rankId, true, details.progress, claimedModel.subTierRoman, claimedModel.badgeLabel);
        rankBadgeWrap.innerHTML = `
            <div class="lobby-rank-circle-medallion" title="${claimedModel.badgeLabel} 3D Rank Model">
                <div class="lobby-rank-circle-fallback">${fallbackSvg}</div>
                <canvas class="lobby-rank-3d-canvas pawn-3d-preview-canvas" width="148" height="148"
                        data-piece-type="${claimedModel.rankId}"
                        data-pawn-tier="${claimedModel.model3DTier}"></canvas>
                <span class="lobby-rank-circle-tag">${claimedModel.badgeLabel}</span>
            </div>
        `;
        requestAnimationFrame(() => {
            if (typeof renderLobbyRankBadge3DSnapshot === 'function') {
                renderLobbyRankBadge3DSnapshot();
            }
            if (typeof startPawnPreviewLoop === 'function') {
                startPawnPreviewLoop();
            }
        });
    }

    // Highlight active rank step node in .lobby-rank-tier-steps (all 8 tiers)
    const rankGroupLower = (details.rankGroup || details.rankId || 'pawn').toLowerCase();
    const stepNodes = document.querySelectorAll('.lobby-rank-tier-steps .rank-step-node');
    if (stepNodes.length) {
        const order = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king', 'grandmaster', 'legend'];
        const activeIdx = Math.max(0, order.indexOf(rankGroupLower));
        stepNodes.forEach((node, idx) => {
            node.classList.toggle('active', idx === activeIdx);
            node.classList.toggle('completed', idx < activeIdx);
        });
    }
   
    // Level-Matched 3D Sculpted Chess Coin inside Top HUD Avatar Medallion Frame
    const activeRankCoinKey = (details.rankId || details.rankGroup || 'pawn').toLowerCase();
    const hudAvatarEmojiEl = document.getElementById('hud-avatar-emoji');
    if (hudAvatarEmojiEl) {
        if (typeof generateHudRankCoinSVG === 'function') {
            hudAvatarEmojiEl.innerHTML = generateHudRankCoinSVG(activeRankCoinKey, null, details.subTier);
        } else {
            hudAvatarEmojiEl.innerText = avatarAsset.icon;
        }
    }

    // Frame ring color + tier styling + Winged Crest SVG Overlay
    const frameBox = document.getElementById('hud-avatar-frame-box');
    if (frameBox) {
        frameBox.style.borderColor = (frameAsset && frameAsset.id !== 'frame_none' && frameAsset.border) ? frameAsset.border : 'rgba(255, 255, 255, 0.24)';
        frameBox.className = 'lobby-hud-avatar-frame lux-3d-rank-coin-frame ' + getTierFrameClass(details.rankGroup) + (frameAsset && frameAsset.id !== 'frame_none' ? ' has-winged-frame-overlay' : '');
        let overlayEl = frameBox.querySelector('.hud-winged-frame-overlay');
        if (frameAsset && frameAsset.id !== 'frame_none' && typeof window.generateChessFrameSVG === 'function') {
            if (!overlayEl) {
                overlayEl = document.createElement('span');
                overlayEl.className = 'hud-winged-frame-overlay';
                frameBox.appendChild(overlayEl);
            }
            overlayEl.innerHTML = window.generateChessFrameSVG(frameAsset, { overlayOnly: true });
        } else if (overlayEl) {
            overlayEl.remove();
        }
        // Mount claimed & equipped Profile Prestige Batch (Theme Badge) right above the Profile Logo!
        if (typeof window.mountProfilePrestigeBadgeOnElement === 'function') {
            window.mountProfilePrestigeBadgeOnElement(frameBox, acc.theme, 'hud');
        }
    }
   
    // Link connection footer
    document.getElementById('status-text').innerText = FtechSystem.sessionActive ? "FIRESTORE ADVANCED SYNCED" : "OFFLINE GUEST CONTENDER ACTIVE";
    const dot = document.getElementById('status-dot');
    if (dot) {
        dot.className = FtechSystem.sessionActive ? "status-indicator success" : "status-indicator offline";
    }
}
window.updateTopHUD = syncLobbyHUD;

// --- 10 DISTINCT ROYAL 3D PROFILE LOGO PRESTIGE BADGES ("BATCHES") GENERATOR ---
window.generateProfilePrestigeBadgeSVG = function(themeId, opts = {}) {
    if (!themeId || themeId === 'theme_default') return '';
    const match = /theme_badge_(\d+)/.exec(themeId);
    const tier = match ? Number(match[1]) : 1;
    const size = opts.size || 38;
    const uid = `pbatch_${tier}_${Math.floor(Math.random() * 99999)}`;

    const specs = {
        1:  { p: '#FBBF24', s: '#78350F', g: '#FEF08A', rim: '#FFFBEB', gem: '#F59E0B', title: 'VANGUARD' },
        2:  { p: '#10B981', s: '#064E3B', g: '#A7F3D0', rim: '#ECFDF5', gem: '#34D399', title: 'DRAGON' },
        3:  { p: '#38BDF8', s: '#0C4A6E', g: '#E0F2FE', rim: '#F0F9FF', gem: '#00F0FF', title: 'VALKYRIE' },
        4:  { p: '#F43F5E', s: '#881337', g: '#FECDD3', rim: '#FFF1F2', gem: '#FB7185', title: 'PHOENIX' },
        5:  { p: '#A855F7', s: '#4C1D95', g: '#E9D5FF', rim: '#FAF5FF', gem: '#C084FC', title: 'ASTROLABE' },
        6:  { p: '#FACC15', s: '#713F12', g: '#FEF9C3', rim: '#FFFFFF', gem: '#FDE047', title: 'PHARAOH' },
        7:  { p: '#00F0FF', s: '#1E3A8A', g: '#CFFAFE', rim: '#FFFFFF', gem: '#38BDF8', title: 'OVERLORD' },
        8:  { p: '#FB7185', s: '#4C0519', g: '#FFE4E6', rim: '#FFF1F2', gem: '#E11D48', title: 'ECLIPSE' },
        9:  { p: '#FDE047', s: '#92400E', g: '#FFFFFF', rim: '#FFFBEB', gem: '#FBBF24', title: 'SERAPHIM' },
        10: { p: '#E879F9', s: '#1E1B4B', g: '#FEF08A', rim: '#FFFFFF', gem: '#38BDF8', title: 'APEX GM' }
    };
    const sp = specs[tier] || specs[1];

    // 10 Completely Distinct 3D Royal Masterwork Crest Silhouettes (viewBox 0 0 120 68, center 60,36)
    let badgeArt = '';
    if (tier === 1) {
        // Batch I: 24K Golden Eagle Vanguard Shield & 3-Point Royal Crown
        badgeArt = `
            <path d="M36,38 L6,18 L16,32 L8,40 L24,44 L16,50 L40,48 Z M84,38 L114,18 L104,32 L112,40 L96,44 L104,50 L80,48 Z" fill="url(#wing_${uid})" stroke="${sp.rim}" stroke-width="1.4"/>
            <path d="M44,24 L40,12 L52,19 L60,8 L68,19 L80,12 L76,24 Z" fill="url(#gold_${uid})" stroke="${sp.rim}" stroke-width="1.3"/>
            <polygon points="60,18 78,28 72,50 60,60 48,50 42,28" fill="url(#core_${uid})" stroke="url(#gold_${uid})" stroke-width="2.4"/>
            <polygon points="60,25 68,38 60,51 52,38" fill="${sp.g}" stroke="#FFFFFF" stroke-width="1"/>
        `;
    } else if (tier === 2) {
        // Batch II: Imperial Jade Twin-Dragon Horns & Octagonal Emerald Pearl
        badgeArt = `
            <path d="M38,42 C18,38 6,22 14,10 C18,22 28,26 40,28 Z M82,42 C102,38 114,22 106,10 C102,22 92,26 80,28 Z" fill="url(#wing_${uid})" stroke="${sp.rim}" stroke-width="1.5"/>
            <path d="M34,48 L10,36 L22,48 L14,56 L42,52 Z M86,48 L110,36 L98,48 L106,56 L78,52 Z" fill="url(#gold_${uid})" stroke="${sp.g}" stroke-width="1.2"/>
            <polygon points="52,14 68,14 80,26 80,44 68,56 52,56 40,44 40,26" fill="url(#core_${uid})" stroke="url(#gold_${uid})" stroke-width="2.5"/>
            <circle cx="60" cy="35" r="10" fill="${sp.gem}" stroke="#FFFFFF" stroke-width="1.5"/>
            <polygon points="60,27 64,35 60,43 56,35" fill="#FFFFFF"/>
        `;
    } else if (tier === 3) {
        // Batch III: Cryo-Sapphire Valkyrie Glacial Wings & 6-Crystal Frost Diadem
        badgeArt = `
            <polygon points="38,34 2,12 18,32 4,38 22,46 12,54 42,48" fill="url(#wing_${uid})" stroke="#FFFFFF" stroke-width="1.4"/>
            <polygon points="82,34 118,12 102,32 116,38 98,46 108,54 78,48" fill="url(#wing_${uid})" stroke="#FFFFFF" stroke-width="1.4"/>
            <polygon points="60,6 67,22 82,16 74,34 84,48 60,60 36,48 46,34 38,16 53,22" fill="url(#core_${uid})" stroke="#FFFFFF" stroke-width="2"/>
            <polygon points="60,16 66,30 78,35 66,40 60,54 54,40 42,35 54,30" fill="${sp.g}" stroke="${sp.p}" stroke-width="1"/>
        `;
    } else if (tier === 4) {
        // Batch IV: Crimson Phoenix Warlord Rising Flame Wings & Molten Ruby Crown
        badgeArt = `
            <path d="M40,44 C18,44 4,26 8,8 C16,22 26,24 34,16 C30,28 36,34 44,34 Z M80,44 C102,44 116,26 112,8 C104,22 94,24 86,16 C90,28 84,34 76,34 Z" fill="url(#wing_${uid})" stroke="#FDE047" stroke-width="1.5"/>
            <path d="M42,22 L36,8 L50,17 L60,4 L70,17 L84,8 L78,22 Z" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.3"/>
            <path d="M60,16 C76,22 82,38 72,52 L60,62 L48,52 C38,38 44,22 60,16 Z" fill="url(#core_${uid})" stroke="url(#gold_${uid})" stroke-width="2.4"/>
            <polygon points="60,24 68,38 60,52 52,38" fill="#FDE047" stroke="#FFFFFF" stroke-width="1.2"/>
        `;
    } else if (tier === 5) {
        // Batch V: Amethyst Chrono-Astrolabe Gear Halo & Celestial Compass Star
        badgeArt = `
            <path d="M36,34 L4,18 L16,34 L4,44 L26,48 L18,56 L42,50 Z M84,34 L116,18 L104,34 L116,44 L94,48 L102,56 L78,50 Z" fill="url(#wing_${uid})" stroke="url(#gold_${uid})" stroke-width="1.5"/>
            <circle cx="60" cy="36" r="22" fill="url(#core_${uid})" stroke="url(#gold_${uid})" stroke-width="3"/>
            <circle cx="60" cy="36" r="17" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-dasharray="4 3"/>
            <polygon points="60,12 65,29 82,36 65,43 60,60 55,43 38,36 55,29" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.2"/>
            <circle cx="60" cy="36" r="6" fill="${sp.gem}" stroke="#FFFFFF" stroke-width="1.5"/>
        `;
    } else if (tier === 6) {
        // Batch VI: Solar Pharaoh 24K Winged Sun-Disc & Royal Sovereign Crown
        badgeArt = `
            <path d="M38,28 L2,16 L10,28 L2,36 L14,42 L6,50 L40,48 Z M82,28 L118,16 L110,28 L118,36 L106,42 L114,50 L80,48 Z" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.4"/>
            <polygon points="60,4 66,18 78,10 74,24 88,22 78,34 60,26 42,34 32,22 46,24 42,10 54,18" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.2"/>
            <circle cx="60" cy="38" r="19" fill="url(#core_${uid})" stroke="url(#gold_${uid})" stroke-width="2.8"/>
            <polygon points="60,22 72,38 60,54 48,38" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.3"/>
            <circle cx="60" cy="38" r="5.5" fill="#FFFFFF"/>
        `;
    } else if (tier === 7) {
        // Batch VII: Cyber-Matrix Mecha Laser Blade Wings & Hexagonal Plasma Core
        badgeArt = `
            <polygon points="38,30 0,10 16,28 0,36 18,44 6,54 40,48" fill="url(#wing_${uid})" stroke="#00F0FF" stroke-width="1.6"/>
            <polygon points="82,30 120,10 104,28 120,36 102,44 114,54 80,48" fill="url(#wing_${uid})" stroke="#00F0FF" stroke-width="1.6"/>
            <polygon points="60,10 80,22 80,48 60,60 40,48 40,22" fill="url(#core_${uid})" stroke="#FFFFFF" stroke-width="2.4"/>
            <polygon points="60,18 72,26 72,44 60,52 48,44 48,26" fill="none" stroke="#00F0FF" stroke-width="1.6"/>
            <polygon points="63,16 50,36 60,36 55,54 72,32 61,32" fill="#FFFFFF"/>
        `;
    } else if (tier === 8) {
        // Batch VIII: Bloodmoon Eclipse Crescent & 5-Spire Crimson Diamond Crown
        badgeArt = `
            <path d="M38,36 L2,10 L14,28 L2,38 L18,46 L8,56 L42,50 Z M82,36 L118,10 L106,28 L118,38 L102,46 L112,56 L78,50 Z" fill="url(#wing_${uid})" stroke="url(#gold_${uid})" stroke-width="1.5"/>
            <path d="M36,34 L32,12 L46,24 L60,6 L74,24 L88,12 L84,34 Z" fill="url(#core_${uid})" stroke="url(#gold_${uid})" stroke-width="2"/>
            <path d="M36,30 C36,52 84,52 84,30 C88,50 74,62 60,62 C46,62 32,50 36,30 Z" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.5"/>
            <polygon points="60,20 68,35 60,50 52,35" fill="${sp.gem}" stroke="#FFFFFF" stroke-width="1.4"/>
        `;
    } else if (tier === 9) {
        // Batch IX: Seraphim Six-Winged Archon Golden Feathered Reliquary & Diamond Sword
        badgeArt = `
            <path d="M40,28 L2,4 L14,22 L0,28 L14,36 L2,46 L18,50 L10,60 L44,50 Z M80,28 L118,4 L106,22 L120,28 L106,36 L118,46 L102,50 L110,60 L76,50 Z" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.5"/>
            <circle cx="60" cy="36" r="20" fill="url(#core_${uid})" stroke="#FFFFFF" stroke-width="2.4"/>
            <path d="M38,26 L42,10 L52,20 L60,6 L68,20 L78,10 L82,26 Z" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.4"/>
            <polygon points="60,12 65,36 60,62 55,36" fill="#FFFFFF" stroke="${sp.p}" stroke-width="1.2"/>
            <rect x="46" y="33" width="28" height="5" rx="2.5" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1"/>
        `;
    } else {
        // Batch X: Omnipotent Grandmaster Conqueror Apex 3D Sovereign Crown & Supernova Wings
        badgeArt = `
            <path d="M42,30 L0,2 L14,22 L0,30 L16,40 L2,50 L20,54 L12,64 L46,52 Z M78,30 L120,2 L106,22 L120,30 L104,40 L118,50 L100,54 L108,64 L74,52 Z" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.6"/>
            <path d="M32,42 L26,12 L44,26 L60,4 L76,26 L94,12 L88,42 Z" fill="url(#core_${uid})" stroke="url(#gold_${uid})" stroke-width="2.4"/>
            <rect x="32" y="42" width="56" height="9" rx="4.5" fill="url(#gold_${uid})" stroke="#FFFFFF" stroke-width="1.5"/>
            <polygon points="60,16 69,32 60,48 51,32" fill="#00F0FF" stroke="#FFFFFF" stroke-width="1.5"/>
            <circle cx="26" cy="10" r="3.2" fill="#FFFFFF"/>
            <circle cx="44" cy="16" r="2.8" fill="#FDE047"/>
            <circle cx="60" cy="3.5" r="3.8" fill="#FFFFFF"/>
            <circle cx="76" cy="16" r="2.8" fill="#FDE047"/>
            <circle cx="94" cy="10" r="3.2" fill="#FFFFFF"/>
        `;
    }

    const royalHaloSvg = tier >= 5 ? `
        <circle cx="60" cy="36" r="27.5" fill="none" stroke="${sp.p}" stroke-width="0.9" stroke-dasharray="5 3 1.5 3" opacity="0.65"/>
        <polygon points="60,2 62.6,6.5 60,9 57.4,6.5" fill="${sp.rim}" opacity="0.9"/>
    ` : (tier >= 2 ? `
        <circle cx="60" cy="36" r="24" fill="none" stroke="${sp.g}" stroke-width="0.7" stroke-dasharray="4 4" opacity="0.45"/>
    ` : '');

    return `
        <svg class="profile-prestige-batch-svg tier-${tier}" viewBox="0 0 120 68" width="${Math.round(size * 1.85)}" height="${Math.round(size * 1.05)}" aria-label="Prestige Batch ${tier}">
            <defs>
                <linearGradient id="wing_${uid}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="${sp.rim}"/>
                    <stop offset="48%" stop-color="${sp.p}"/>
                    <stop offset="100%" stop-color="${sp.s}"/>
                </linearGradient>
                <linearGradient id="gold_${uid}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="42%" stop-color="#FFE082"/>
                    <stop offset="100%" stop-color="#92400E"/>
                </linearGradient>
                <radialGradient id="core_${uid}" cx="50%" cy="38%" r="60%">
                    <stop offset="0%" stop-color="${sp.g}"/>
                    <stop offset="52%" stop-color="${sp.p}"/>
                    <stop offset="100%" stop-color="#09090E"/>
                </radialGradient>
            </defs>
            ${royalHaloSvg}
            <g class="batch-float-group">
                ${badgeArt}
            </g>
        </svg>
    `;
};

window.mountProfilePrestigeBadgeOnElement = function(containerEl, themeId, mode = 'hud') {
    if (!containerEl) return;
    let badgeMount = containerEl.querySelector('.profile-top-prestige-badge-mount');
    if (!themeId || themeId === 'theme_default' || !String(themeId).startsWith('theme_badge_')) {
        if (badgeMount) badgeMount.remove();
        containerEl.classList.remove('has-top-prestige-batch');
        return;
    }
    containerEl.classList.add('has-top-prestige-batch');
    if (!badgeMount) {
        badgeMount = document.createElement('span');
        containerEl.appendChild(badgeMount);
    }
    badgeMount.className = `profile-top-prestige-badge-mount profile-top-prestige-badge-mount-${mode} mode-${mode}`;
    const size = mode === 'profile' ? 44 : (mode === 'match' ? 28 : 32);
    badgeMount.innerHTML = window.generateProfilePrestigeBadgeSVG(themeId, { size });
};

// --- UNIFIED 6-PIECE HORIZONTAL LINE 3D SKIN SHOWCASE (100% UNIFORM ROYAL COLORS & 3D LATHE SHADING) ---
window.generateUnified6PieceSkinLineSVG = function(skinItem) {
    const item = skinItem || {};
    const tier = Number(item.structureTier || 0);
    const bodyHex = item.wHex || '#f5f0e6';
    const shadowHex = item.bHex || '#1e293b';
    const trimHex = item.trimHex || '#d4af37';
    const glowHex = item.glowHex || '#38bdf8';
    const uid = `skin6_${item.id || 'def'}_${Math.floor(Math.random() * 99999)}`;

    const pieces = [
        { key: 'pawn',   label: 'PAWN',   x: 35  },
        { key: 'knight', label: 'KNIGHT', x: 97  },
        { key: 'bishop', label: 'BISHOP', x: 159 },
        { key: 'rook',   label: 'ROOK',   x: 221 },
        { key: 'queen',  label: 'QUEEN',  x: 283 },
        { key: 'king',   label: 'KING',   x: 345 }
    ];

    const renderPieceInLine = (p) => {
        const cx = p.x;
        // UNIFORM ROYAL MATERIAL across ALL 6 pieces (Pawn, Knight, Bishop, Rook, Queen, King)
        const bodyGrad = `royalBody_${uid}`;
        const goldGrad = `royalTrim_${uid}`;

        let tierStructureExtras = '';
        if (tier >= 1) {
            tierStructureExtras += `<ellipse cx="${cx}" cy="69" rx="18" ry="3.8" fill="none" stroke="url(#${goldGrad})" stroke-width="1.3"/>`;
        }
        if (tier >= 2) {
            tierStructureExtras += `<path d="M${cx - 13},54 L${cx - 20},44 L${cx - 11},48 Z M${cx + 13},54 L${cx + 20},44 L${cx + 11},48 Z" fill="url(#${goldGrad})" opacity="0.92"/>`;
        }
        if (tier >= 3) {
            tierStructureExtras += `<circle cx="${cx}" cy="36" r="18" fill="none" stroke="${glowHex}" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.88"/>`;
        }
        if (tier >= 4) {
            tierStructureExtras += `<path d="M${cx - 14},44 L${cx - 24},26 L${cx - 16},38 L${cx - 22},44 Z M${cx + 14},44 L${cx + 24},26 L${cx + 16},38 L${cx + 22},44 Z" fill="url(#${goldGrad})" stroke="${glowHex}" stroke-width="0.8"/>`;
        }
        if (tier >= 5) {
            tierStructureExtras += `<polygon points="${cx},7 ${cx + 5},14 ${cx},19 ${cx - 5},14" fill="${glowHex}"/><ellipse cx="${cx}" cy="24" rx="20" ry="4.5" fill="none" stroke="url(#${goldGrad})" stroke-width="1.2"/>`;
        }

        const basePedestal = `
            <ellipse cx="${cx}" cy="69" rx="15.5" ry="3.6" fill="url(#${goldGrad})"/>
            <path d="M${cx - 14},68 C${cx - 14},64 ${cx + 14},64 ${cx + 14},68 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1"/>
            <ellipse cx="${cx}" cy="64.5" rx="11.5" ry="2.4" fill="url(#${goldGrad})"/>
        `;

        let bodySilhouette = '';
        if (p.key === 'pawn') {
            bodySilhouette = `
                <path d="M${cx - 10.5},64 C${cx - 8.5},54 ${cx - 5.5},46 ${cx - 4.5},39 L${cx + 4.5},39 C${cx + 5.5},46 ${cx + 8.5},54 ${cx + 10.5},64 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.25"/>
                <ellipse cx="${cx}" cy="39" rx="8.2" ry="2.3" fill="url(#${goldGrad})"/>
                <circle cx="${cx}" cy="29" r="8" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.25"/>
                <ellipse cx="${cx - 2.5}" cy="26.5" rx="2.6" ry="1.8" fill="rgba(255,255,255,0.65)"/>
            `;
        } else if (p.key === 'knight') {
            bodySilhouette = `
                <path d="M${cx - 11},64 C${cx - 10.5},50 ${cx - 8},38 ${cx - 3},30 L${cx - 7.5},27 L${cx - 2},19.5 L${cx + 3.5},22.5 C${cx + 10},20.5 ${cx + 13.5},27.5 ${cx + 11},38 C${cx + 9},46 ${cx + 8.5},55 ${cx + 11.5},64 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.25"/>
                <path d="M${cx + 3.5},23 C${cx + 8},26 ${cx + 9},34 ${cx + 6.5},42" fill="none" stroke="url(#${goldGrad})" stroke-width="1.5"/>
                <circle cx="${cx + 0.5}" cy="26.5" r="1.7" fill="${glowHex}"/>
            `;
        } else if (p.key === 'bishop') {
            bodySilhouette = `
                <path d="M${cx - 10.5},64 C${cx - 8.5},54 ${cx - 6.5},45 ${cx - 6.5},38 C${cx - 11},32 ${cx - 9},22 ${cx},17.5 C${cx + 9},22 ${cx + 11},32 ${cx + 6.5},38 C${cx + 6.5},45 ${cx + 8.5},54 ${cx + 10.5},64 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.25"/>
                <ellipse cx="${cx}" cy="38" rx="8.2" ry="2.2" fill="url(#${goldGrad})"/>
                <circle cx="${cx}" cy="15" r="2.7" fill="url(#${goldGrad})"/>
                <path d="M${cx},23 V31 M${cx - 3.5},27 H${cx + 3.5}" stroke="${glowHex}" stroke-width="1.6" stroke-linecap="round"/>
            `;
        } else if (p.key === 'rook') {
            bodySilhouette = `
                <path d="M${cx - 10.5},64 L${cx - 8},34 H${cx + 8} L${cx + 10.5},64 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.25"/>
                <ellipse cx="${cx}" cy="34" rx="9.5" ry="2.2" fill="url(#${goldGrad})"/>
                <path d="M${cx - 11.5},34 V22.5 H${cx - 7} V26.5 H${cx - 2.5} V22.5 H${cx + 2.5} V26.5 H${cx + 7} V22.5 H${cx + 11.5} V34 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.25"/>
            `;
        } else if (p.key === 'queen') {
            bodySilhouette = `
                <path d="M${cx - 11.5},64 L${cx - 8},36 L${cx - 13.5},22 L${cx - 4.5},29.5 L${cx},18 L${cx + 4.5},29.5 L${cx + 13.5},22 L${cx + 8},36 L${cx + 11.5},64 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.25"/>
                <ellipse cx="${cx}" cy="36.5" rx="9.2" ry="2.2" fill="url(#${goldGrad})"/>
                <circle cx="${cx - 13.5}" cy="20.5" r="2.1" fill="${glowHex}"/>
                <circle cx="${cx}" cy="16.2" r="2.5" fill="${glowHex}"/>
                <circle cx="${cx + 13.5}" cy="20.5" r="2.1" fill="${glowHex}"/>
            `;
        } else {
            bodySilhouette = `
                <path d="M${cx},9.5 V18.5 M${cx - 4.5},14 H${cx + 4.5}" stroke="url(#${goldGrad})" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M${cx - 11.5},64 C${cx - 9.5},52 ${cx - 8},43 ${cx - 8},35 C${cx - 12.5},29 ${cx - 10},20.5 ${cx},18.5 C${cx + 10},20.5 ${cx + 12.5},29 ${cx + 8},35 C${cx + 8},43 ${cx + 9.5},52 ${cx + 11.5},64 Z" fill="url(#${bodyGrad})" stroke="url(#${goldGrad})" stroke-width="1.3"/>
                <ellipse cx="${cx}" cy="35.5" rx="9.5" ry="2.3" fill="url(#${goldGrad})"/>
                <polygon points="${cx},23.5 ${cx + 4.2},29.5 ${cx},34.5 ${cx - 4.2},29.5" fill="${glowHex}"/>
            `;
        }

        return `
            <g class="skin-line-piece-group">
                ${tierStructureExtras}
                ${basePedestal}
                ${bodySilhouette}
                <text x="${cx}" y="82" text-anchor="middle" font-size="7.4" font-weight="900" fill="#E4E4E7" letter-spacing="0.06em">${p.label}</text>
            </g>
        `;
    };

    return `
        <svg class="unified-6piece-skin-line-svg" viewBox="0 0 380 88" width="100%" height="88" preserveAspectRatio="xMidYMid meet">
            <defs>
                <!-- 3D Cylindrical Lathe Specular Gradient (Identical Across All 6 Royal Coins) -->
                <linearGradient id="royalBody_${uid}" x1="0" y1="0" x2="1" y2="0.25">
                    <stop offset="0%" stop-color="${shadowHex}"/>
                    <stop offset="28%" stop-color="${bodyHex}"/>
                    <stop offset="48%" stop-color="#FFFFFF"/>
                    <stop offset="72%" stop-color="${bodyHex}"/>
                    <stop offset="100%" stop-color="${shadowHex}"/>
                </linearGradient>
                <linearGradient id="royalTrim_${uid}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="45%" stop-color="${trimHex}"/>
                    <stop offset="100%" stop-color="#52525B"/>
                </linearGradient>
            </defs>
            <line x1="16" y1="69" x2="364" y2="69" stroke="url(#royalTrim_${uid})" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.68"/>
            ${pieces.map((p) => renderPieceInLine(p)).join('')}
        </svg>
    `;
};

// --- FREE FIRE-STYLE HOLOGRAPHIC 3D ANIMATED EMOTES & COIN MOVEMENT FLASH GENERATORS ---
window.generateAnimatedEmoteSVG = function(emoteId) {
    const uid = `aemote_${emoteId}_${Math.floor(Math.random() * 99999)}`;
    const configs = {
        'emote_gg': {
            primary: '#fbbf24', secondary: '#fef08a', coreBg: '#451a03',
            badge: 'BOOYAH GG!', animClass: 'emote-bounce-glyph',
            centerGraphic: `
                <!-- 3D Golden Sovereign Shield & Crossed Grandmaster Scepters -->
                <path d="M50,18 L74,28 V48 C74,64 50,74 50,74 C50,74 26,64 26,48 V28 Z" fill="url(#core_${uid})" stroke="url(#rim_${uid})" stroke-width="2.5"/>
                <path d="M34,58 L66,26 M66,58 L34,26" stroke="#fef08a" stroke-width="3.2" stroke-linecap="round"/>
                <polygon points="50,24 55,36 68,36 57,44 61,56 50,48 39,56 43,44 32,36 45,36" fill="url(#rim_${uid})" stroke="#ffffff" stroke-width="1"/>
            `
        },
        'emote_wow': {
            primary: '#38bdf8', secondary: '#e0f2fe', coreBg: '#082f49',
            badge: 'MIND BLOWN!', animClass: 'emote-thunder-flash',
            centerGraphic: `
                <!-- Supernova Shattered Crystal King Crown + Shockwave Rays -->
                <polygon points="50,12 56,28 74,20 62,36 80,44 62,50 70,66 52,56 50,74 48,56 30,66 38,50 20,44 38,36 26,20 44,28" fill="url(#core_${uid})" stroke="#e0f2fe" stroke-width="1.6"/>
                <path d="M34,52 L28,32 L41,41 L50,25 L59,41 L72,32 L66,52 Z" fill="url(#rim_${uid})" stroke="#ffffff" stroke-width="1.5"/>
                <circle cx="50" cy="22" r="3.5" fill="#ffffff"/>
                <circle cx="28" cy="29" r="2.8" fill="#38bdf8"/>
                <circle cx="72" cy="29" r="2.8" fill="#38bdf8"/>
            `
        },
        'emote_fire': {
            primary: '#f43f5e', secondary: '#fde047', coreBg: '#4c0519',
            badge: 'BLAZING FURY!', animClass: 'emote-flame-wave',
            centerGraphic: `
                <!-- Multi-Layered Free Fire Dragon Inferno Crest -->
                <path d="M50,12 C68,26 78,44 66,62 C58,72 42,72 34,62 C22,44 32,26 50,12 Z" fill="url(#rim_${uid})" opacity="0.92"/>
                <path d="M50,22 C62,34 67,46 59,60 C54,67 46,67 41,60 C33,46 38,34 50,22 Z" fill="#fde047"/>
                <path d="M36,56 L32,38 L43,45 L50,30 L57,45 L68,38 L64,56 Z" fill="#4c0519" stroke="#fde047" stroke-width="1.6"/>
            `
        },
        'emote_crown': {
            primary: '#facc15', secondary: '#ffffff', coreBg: '#422006',
            badge: 'CHECKMATE KING!', animClass: 'emote-crown-drop',
            centerGraphic: `
                <!-- Imperial 3D Sovereign Crown + Radiant Halo -->
                <ellipse cx="50" cy="24" rx="22" ry="5" fill="none" stroke="#fef08a" stroke-width="2"/>
                <path d="M26,58 L22,32 L38,43 L50,22 L62,43 L78,32 L74,58 Z" fill="url(#rim_${uid})" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
                <rect x="26" y="58" width="48" height="7" rx="3" fill="url(#rim_${uid})" stroke="#ffffff" stroke-width="1.2"/>
                <circle cx="50" cy="20" r="3.6" fill="#ffffff"/>
                <circle cx="22" cy="30" r="3" fill="#38bdf8"/>
                <circle cx="78" cy="30" r="3" fill="#38bdf8"/>
                <polygon points="50,38 54,46 50,53 46,46" fill="#ef4444"/>
            `
        },
        'emote_laugh_king': {
            primary: '#a855f7', secondary: '#f0abfc', coreBg: '#2e1065',
            badge: 'ROYAL TAUNT!', animClass: 'emote-laugh-shake',
            centerGraphic: `
                <!-- Neon Cyber-Jester Sovereign Mask & Floating Crown -->
                <path d="M32,30 L28,16 L41,24 L50,12 L59,24 L72,16 L68,30 Z" fill="#facc15" stroke="#ffffff" stroke-width="1.3"/>
                <circle cx="50" cy="48" r="20" fill="url(#core_${uid})" stroke="url(#rim_${uid})" stroke-width="2.4"/>
                <path d="M39,42 L45,45 L39,48 M61,42 L55,45 L61,48" fill="none" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M38,53 Q50,65 62,53 Z" fill="#fde047" stroke="#ffffff" stroke-width="1.2"/>
            `
        },
        'emote_thunder_taunt': {
            primary: '#00f0ff', secondary: '#fde047', coreBg: '#083344',
            badge: 'THUNDER STRIKE!', animClass: 'emote-thunder-flash',
            centerGraphic: `
                <!-- High-Voltage Twin Lightning Bolts & Plasma Core -->
                <circle cx="50" cy="44" r="22" fill="url(#core_${uid})" stroke="#00f0ff" stroke-width="2.2"/>
                <polygon points="56,10 30,44 48,44 40,74 72,36 52,36" fill="url(#rim_${uid})" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
            `
        }
    };
    const cfg = configs[emoteId] || configs['emote_gg'];
    return `
        <div class="animated-emote-stage" id="${uid}">
            <svg class="animated-emote-svg" viewBox="0 0 100 100" width="84" height="84">
                <defs>
                    <linearGradient id="rim_${uid}" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="${cfg.secondary}"/>
                        <stop offset="50%" stop-color="${cfg.primary}"/>
                        <stop offset="100%" stop-color="#ffffff"/>
                    </linearGradient>
                    <radialGradient id="core_${uid}" cx="50%" cy="45%" r="55%">
                        <stop offset="0%" stop-color="${cfg.primary}"/>
                        <stop offset="100%" stop-color="${cfg.coreBg}"/>
                    </radialGradient>
                </defs>
                <!-- Spinning Free Fire Hexagonal Holo Ring -->
                <circle cx="50" cy="46" r="39" fill="none" stroke="${cfg.primary}" stroke-width="2" stroke-dasharray="9 5" class="emote-spin-ring" opacity="0.88"/>
                <circle cx="50" cy="46" r="33" fill="url(#core_${uid})" opacity="0.35"/>
                <!-- Animated 3D Emblem Group -->
                <g class="${cfg.animClass}">
                    ${cfg.centerGraphic}
                </g>
                <!-- Glowing Free Fire Banner Ribbon -->
                <rect x="14" y="79" width="72" height="16" rx="8" fill="#090d16" stroke="url(#rim_${uid})" stroke-width="1.6"/>
                <text x="50" y="90" text-anchor="middle" font-size="8.2" font-weight="900" fill="${cfg.secondary}" letter-spacing="0.08em">${cfg.badge}</text>
            </svg>
        </div>
    `;
};

window.generateCoinMoveFlashSVG = function(flashItem) {
    const item = flashItem || {};
    const accent = item.accent || '#facc15';
    const secondary = item.secondary || '#ffffff';
    const isDefault = !flashItem || item.id === 'flash_default';
    const uid = `cflash_${item.id || 'def'}_${Math.floor(Math.random() * 99999)}`;

    return `
        <div class="coin-move-flash-stage ${isDefault ? 'is-default-no-flash' : 'has-live-flash'}" style="--flash-accent:${accent};">
            <svg class="coin-move-flash-svg" viewBox="0 0 220 92" width="100%" height="92" preserveAspectRatio="xMidYMid meet">
                <defs>
                    <linearGradient id="trail_${uid}" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="${accent}" stop-opacity="0.0"/>
                        <stop offset="45%" stop-color="${accent}" stop-opacity="0.85"/>
                        <stop offset="100%" stop-color="${secondary}" stop-opacity="1"/>
                    </linearGradient>
                    <linearGradient id="coin3d_${uid}" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FFFFFF"/>
                        <stop offset="50%" stop-color="#E4E4E7"/>
                        <stop offset="100%" stop-color="#52525B"/>
                    </linearGradient>
                </defs>

                <!-- 3D Perspective Chessboard Runway (3 Tiles in Isometric Perspective) -->
                <polygon points="24,68 72,68 82,42 36,42" fill="#0f172a" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
                <polygon points="76,68 128,68 134,42 86,42" fill="#1e293b" stroke="rgba(255,255,255,0.25)" stroke-width="1.2"/>
                <polygon points="132,68 194,68 196,42 138,42" fill="#0f172a" stroke="${isDefault ? 'rgba(255,255,255,0.28)' : accent}" stroke-width="${isDefault ? '1.2' : '2.2'}"/>

                ${!isDefault ? `
                    <!-- Origin Launch Ring -->
                    <ellipse cx="54" cy="55" rx="16" ry="6" fill="none" stroke="${accent}" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.75"/>
                    <!-- Free Fire High-Voltage Plasma Wake & Lightning Arcs -->
                    <polygon points="54,48 164,39 164,63 54,60" fill="url(#trail_${uid})" opacity="0.55"/>
                    <path d="M52,55 L82,46 L108,58 L136,44 L164,55" fill="none" stroke="${secondary}" stroke-width="2.6" stroke-linecap="round" class="coin-flash-trail-line"/>
                    <path d="M56,57 L92,62 L124,49 L164,55" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="6 4" class="coin-flash-trail-line"/>
                    <!-- Destination Shockwave Rings & Vertical Energy Pillar -->
                    <rect x="152" y="10" width="24" height="46" fill="url(#trail_${uid})" opacity="0.28" rx="8"/>
                    <ellipse cx="164" cy="56" rx="24" ry="8.5" fill="none" stroke="${accent}" stroke-width="2.4" class="coin-flash-nova-ring"/>
                    <ellipse cx="164" cy="56" rx="15" ry="5.5" fill="${accent}" opacity="0.42"/>
                ` : `
                    <line x1="54" y1="55" x2="164" y2="55" stroke="rgba(255,255,255,0.28)" stroke-width="2" stroke-dasharray="4 4"/>
                `}

                <!-- 3D Modeled Royal Chess Coin Gliding Across the Track (Preserves Coin Structure) -->
                <g class="coin-flash-moving-piece">
                    <ellipse cx="164" cy="57" rx="14" ry="4.5" fill="#78350f" stroke="#fde047" stroke-width="1.2"/>
                    <path d="M153,56 C154,44 157,34 160,28 L156,25 L161,18 L166,21 C172,19 175,26 173,35 C171,43 171,50 174,56 Z" fill="url(#coin3d_${uid})" stroke="#ffffff" stroke-width="1.3"/>
                    <circle cx="165" cy="24" r="1.6" fill="${isDefault ? '#0f172a' : accent}"/>
                </g>
            </svg>
        </div>
    `;
};

// Open Slider Navigation hamburger Drawer
function openSlideDrawer() {
    document.getElementById('left-slide-drawer').classList.add('open-drawer');
    document.getElementById('drawer-overlay-box').classList.add('open-drawer');
}

function closeSlideDrawer() {
    document.getElementById('left-slide-drawer').classList.remove('open-drawer');
    document.getElementById('drawer-overlay-box').classList.remove('open-drawer');
}

// -----------------------------------------------------
// MODALS SYSTEM (V3 POLISHED MODULES WITH SCROLLBARS)
// -----------------------------------------------------

function syncActiveModalBodyFlag() {
    if (!document.body) return;
    const hasOpenModal = Boolean(document.querySelector('.modal-overlay.visible-modal'));
    document.body.classList.toggle('has-active-modal-page', hasOpenModal);
}

// Helper for modal showing (Exits ONLY via explicit EXIT button)
function showModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) {
        el.classList.remove('hidden-modal');
        el.classList.add('visible-modal');
    }
    syncActiveModalBodyFlag();
    // Keep the single Royal Grandmaster Lobby BGM seamless in Lobby; ensure BGM stays stopped if inside a match
    if (typeof AudioManager !== 'undefined') {
        if (typeof AudioManager.isMatchScreenActive === 'function' && AudioManager.isMatchScreenActive()) {
            AudioManager.stopBackgroundMusic();
        }
    }
}

function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) {
        el.classList.add('hidden-modal');
        el.classList.remove('visible-modal');
    }
    syncActiveModalBodyFlag();
    if (typeof AudioManager !== 'undefined') {
        if (typeof AudioManager.isMatchScreenActive === 'function' && AudioManager.isMatchScreenActive()) {
            AudioManager.stopBackgroundMusic();
        } else if (typeof AudioManager.setSceneMusic === 'function') {
            AudioManager.setSceneMusic('lobby');
        }
    }
}

// 1. VS Computer Menu Actions
function openVSComputerMenu() {
    showModal('vs-computer-modal');
    renderCarromArenaSlider('computer');
    requestAnimationFrame(() => scrollToActiveArenaCard('computer', false));
}

function closeVSComputerMenu() {
    closeModal('vs-computer-modal');
}

function setSelectColor(color) {
    selectedColor = color;
    const btnW = document.getElementById('color-select-white');
    const btnB = document.getElementById('color-select-black');
   
    if (color === 'w') {
        btnW.className = 'btn btn-primary';
        btnB.className = 'btn btn-outline';
        btnB.style.borderColor = '#333';
        btnB.style.color = '#888';
    } else {
        btnB.className = 'btn btn-primary';
        btnW.className = 'btn btn-outline';
        btnW.style.borderColor = '#333';
        btnW.style.color = '#888';
    }
}

function startV3ComputerMatch() {
    if (typeof clearPrivateRoomState === 'function') clearPrivateRoomState();
    const diff = document.getElementById('v3-computer-diff').value;
    FtechSystem.computerDifficulty = diff;
    FtechSystem.currentGameMode = 'computer';
    FtechSystem.matchOpponentInfo = { username: 'Adaptive Bot', isBot: true, rp: FtechSystem.account.rp };
    if (typeof window.applyArenaMatchStake === 'function') {
        window.applyArenaMatchStake(window.currentBoardViewMode || 'board2d', 'computer');
    }
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }

    localPlayMode = true;
    window.moveAssistEnabled = true;
    myPlayerColor = selectedColor;

    closeVSComputerMenu();
    transitionScreenV3('game-screen');

    if (typeof updateMatchPlayerNames === 'function') {
        updateMatchPlayerNames('Adaptive Bot (' + diff.toUpperCase() + ')', FtechSystem.account.rp, true);
    }

    activeEngine.reset();
    syncPiecesWithEngineState();
    startMatch();
}

// 2. Private Room Menu Actions
function openPrivateRoomMenu() {
    showModal('private-room-modal');
    renderCarromArenaSlider('private');
    requestAnimationFrame(() => scrollToActiveArenaCard('private', false));
}

function closePrivateRoomMenu() {
    closeModal('private-room-modal');
}

function createV3RoomGame() {
    const mode = document.getElementById('v3-room-mode').value;
    const entryTier = document.getElementById('v3-room-entry-fee')?.value || 'none';
    FtechSystem.currentEntryFeeTier = entryTier;
    if (entryTier !== 'none' && !FtechSystem.deductEntryFee(entryTier)) return;
    FtechSystem.currentGameMode = 'friend';
    window.moveAssistEnabled = true;
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }

    closePrivateRoomMenu();
    showToast('PROVISIONING ROOM IDENTIFIER IN CLOUD...');
    createRoom();
    startWaitingRoomFriendRoster();
}

function joinV3RoomGame() {
    const code = document.getElementById('v3-join-input').value.trim().toUpperCase();
    if (code.length !== 6) {
        showToast("LOBBY CODES EXCLUSIVELY RANGE 6 CHARACTERS.");
        return;
    }
    FtechSystem.currentGameMode = 'friend';
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }
    closePrivateRoomMenu();
    const inputEl = document.getElementById('join-room-input') || document.getElementById('v3-join-input');
    if (inputEl) inputEl.value = code;
    joinRoomFromInput();
}

// 3. Friends Panel System Actions
function openFriendsPanel() {
    showModal('friends-modal');
    renderFriendsRoster();
}

function closeFriendsPanel() {
    closeModal('friends-modal');
}

function setFriendsSubTab(tab) {
    activeFriendsSubTab = tab;
    const tabs = ['online', 'requests', 'search', 'recents', 'blocked'];
    
    // Toggle active classes and display block
    tabs.forEach(t => {
        const btn = document.getElementById(`friends-tab-btn-${t}`);
        const content = document.getElementById(`tab-content-${t}`);
        
        if (btn) {
            btn.className = tab === t ? 'btn active-tab' : 'btn';
            btn.style.color = tab === t ? '#fff' : 'var(--text-muted)';
        }
        if (content) {
            content.style.display = tab === t ? 'flex' : 'none';
        }
    });
    
    if (tab === 'online') renderFriendsRoster();
}

function simulateLocalFriendAddition(val) {
    showToast(`FRIEND REQUEST TRANSMITTED TO ${val.toUpperCase()}!`);
    FtechSystem.friends.push({
        id: 'f_new_' + Math.random(),
        name: val,
        level: Math.floor(Math.random() * 20) + 1,
        rank: 'Pawn III',
        online: true,
        lastSeen: 'Active'
    });
    renderFriendsRoster();
}

function sendFirestoreFriendRequest(doc) {
    const targetData = doc.data();
    const targetUid = doc.id;
    const db = firebase.firestore();
   
    const newReq = {
        id: FtechSystem.account.uid,
        name: FtechSystem.account.username,
        playerId: FtechSystem.account.playerId || 'FUTX0000',
        timestamp: Date.now()
    };
   
    // Read current friendRequests array or default to empty
    const currentReqs = targetData.friendRequests || [];
    currentReqs.push(newReq);
   
    db.collection('users').doc(targetUid).update({
        friendRequests: currentReqs
    }).then(() => {
        showToast(`FRIEND REQUEST TRANSMITTED TO ${targetData.username.toUpperCase()}!`);
    }).catch(err => {
        console.error("Failed to append friend request on Firestore", err);
        showToast("TRANSMISSIVE CORRELANCE OVERFLOW.");
    });
}

function sendV3FriendRequest() {
    const rawVal = document.getElementById('add-friend-v3-input').value.trim();
    if (!rawVal) {
        showToast("WRITE PLAYER ID OR GAMER TAG.");
        return;
    }
   
    document.getElementById('add-friend-v3-input').value = '';
    const upperVal = rawVal.toUpperCase();
    const lowerVal = rawVal.normalize('NFKC').toLowerCase();
   
    if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && FtechSystem.sessionActive) {
        const db = firebase.firestore();
        showToast("SEARCHING COGNATE PLAYER...");
       
        // 1. Check public_profiles by playerId first, then case-insensitive usernames/{lower} -> public_profiles/{uid}
        db.collection('public_profiles').where('playerId', '==', upperVal).limit(1).get().then(async snapshot => {
            if (!snapshot.empty) {
                sendFirestoreFriendRequest(snapshot.docs[0]);
                return;
            }
            const unameDoc = await db.collection('usernames').doc(lowerVal).get();
            if (unameDoc.exists && unameDoc.data().uid) {
                const pubDoc = await db.collection('public_profiles').doc(unameDoc.data().uid).get();
                if (pubDoc.exists) {
                    sendFirestoreFriendRequest(pubDoc);
                    return;
                }
            }
            simulateLocalFriendAddition(upperVal);
        }).catch(err => {
            console.error("Player ID / Username search fallback:", err);
            simulateLocalFriendAddition(upperVal);
        });
    } else {
        simulateLocalFriendAddition(upperVal);
    }
}

const SANCTUARY_LIVE_CONTENDERS = [
    { id: 'bot_gm_1', playerId: 'FUTX9901', name: 'GM ARYAN VEX', level: 42, rank: 'Queen II', rankId: 'queen', rp: 1840, winRate: '68%', online: true, status: 'In Sanctuary Lobby • Ready for Duel' },
    { id: 'bot_gm_2', playerId: 'FUTX8824', name: 'LADY VALKYRIE', level: 31, rank: 'Rook I', rankId: 'rook', rp: 1490, winRate: '64%', online: true, status: '3D Max Arena • Seeking Opponent' },
    { id: 'bot_gm_3', playerId: 'FUTX7740', name: 'MAGNUS KRONOS', level: 55, rank: 'Legend', rankId: 'legend', rp: 2410, winRate: '76%', online: true, status: '3D Max Court • Online' },
    { id: 'bot_gm_4', playerId: 'FUTX6192', name: 'SOVEREIGN KAI', level: 19, rank: 'Bishop III', rankId: 'bishop', rp: 980, winRate: '59%', online: true, status: '2D Max Tactical • Online' },
    { id: 'bot_gm_5', playerId: 'FUTX5038', name: 'LORD DRAVEN', level: 14, rank: 'Knight II', rankId: 'knight', rp: 620, winRate: '54%', online: false, status: 'Last seen 14m ago' }
];

function getRankCoinTierKey(rankInput) {
    const raw = String(rankInput || 'pawn').toLowerCase();
    if (raw.includes('legend') || raw.includes('grandmaster') || raw.includes('king')) return 'legend';
    if (raw.includes('queen')) return 'queen';
    if (raw.includes('rook')) return 'rook';
    if (raw.includes('bishop')) return 'bishop';
    if (raw.includes('knight')) return 'knight';
    return 'pawn';
}
window.getRankCoinTierKey = getRankCoinTierKey;

function copyMySanctuaryPlayerId() {
    const pid = (FtechSystem && FtechSystem.account && FtechSystem.account.playerId) ? FtechSystem.account.playerId : 'FUTX7749';
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pid).catch(() => {});
    }
    if (typeof showToast === 'function') {
        showToast(`CONTENDER ID [${pid}] COPIED TO CLIPBOARD!`);
    }
}
window.copyMySanctuaryPlayerId = copyMySanctuaryPlayerId;

function enlistSanctuaryContender(name, rank, level, rankId) {
    const exists = FtechSystem.friends.some(f => f.name.toUpperCase() === name.toUpperCase());
    if (exists) {
        if (typeof showToast === 'function') showToast(`${name.toUpperCase()} IS ALREADY IN YOUR ROSTER!`);
        return;
    }
    FtechSystem.friends.unshift({
        id: 'f_sanct_' + Date.now(),
        name: name,
        level: level || 20,
        rank: rank || 'Knight I',
        rankId: rankId || 'knight',
        online: true,
        lastSeen: 'Active in Sanctuary'
    });
    if (typeof FtechSystem.save === 'function') FtechSystem.save();
    if (typeof showToast === 'function') showToast(`⚔️ ${name.toUpperCase()} ENLISTED TO YOUR FELLOWSHIP ROSTER!`);
    renderFriendsRoster();
}
window.enlistSanctuaryContender = enlistSanctuaryContender;

function renderFriendsRoster() {
    const scroller = document.getElementById('friends-list-scroller');
    if (!scroller) return;
    scroller.innerHTML = '';

    const myPid = (FtechSystem && FtechSystem.account && FtechSystem.account.playerId) ? FtechSystem.account.playerId : 'FUTX7749';
    const myName = (FtechSystem && FtechSystem.account && FtechSystem.account.username) ? FtechSystem.account.username : 'SOVEREIGN';
    const onlineCount = (FtechSystem.friends.filter(f => f.online).length) + SANCTUARY_LIVE_CONTENDERS.filter(c => c.online).length;
    const reqCount = (FtechSystem.friendRequests && FtechSystem.friendRequests.length) || 2;

    // 1. Top Command Telemetry & Sub-Tab Switcher inside Scroller
    const headerWrap = document.createElement('div');
    headerWrap.className = 'social-hub-command-header';
    headerWrap.innerHTML = `
        <div class="social-my-id-banner">
            <div class="social-my-id-left">
                <div class="social-my-avatar-orb">${generateHudRankCoinSVG(getRankCoinTierKey(FtechSystem.account.rank))}</div>
                <div>
                    <div class="social-my-tag-label">YOUR PLAYER ID</div>
                    <div class="social-my-tag-value">${myName.toUpperCase()} <span class="social-pid-chip">#${myPid}</span></div>
                </div>
            </div>
            <div class="social-my-id-actions">
                <button type="button" class="social-action-btn social-btn-outline" onclick="copyMySanctuaryPlayerId()">📋 COPY ID</button>
                <button type="button" class="social-action-btn social-btn-gold" onclick="closeFriendsPanel(); if(typeof openOnlineModeModal==='function') openOnlineModeModal();">⚔️ ROOM</button>
            </div>
        </div>
        <div class="social-subtab-bar">
            <button type="button" class="social-subtab-pill ${activeFriendsSubTab === 'online' ? 'is-active' : ''}" onclick="setFriendsSubTab('online')">
                <span class="social-live-dot"></span> ONLINE (${onlineCount})
            </button>
            <button type="button" class="social-subtab-pill ${activeFriendsSubTab === 'requests' ? 'is-active' : ''}" onclick="setFriendsSubTab('requests')">
                INVITES (${reqCount})
            </button>
            <button type="button" class="social-subtab-pill ${activeFriendsSubTab === 'recents' ? 'is-active' : ''}" onclick="setFriendsSubTab('recents')">
                RECENT
            </button>
        </div>
    `;
    scroller.appendChild(headerWrap);

    if (activeFriendsSubTab === 'online') {
        const onlineList = FtechSystem.friends || [];

        if (onlineList.length > 0) {
            const sectionTitle = document.createElement('div');
            sectionTitle.className = 'social-roster-section-label';
            sectionTitle.innerHTML = `<span>FRIENDS (${onlineList.length})</span><span>STATUS</span>`;
            scroller.appendChild(sectionTitle);

            onlineList.forEach(f => {
                const rankKey = f.rankId || getRankCoinTierKey(f.rank || 'knight');
                const card = document.createElement('div');
                card.className = 'social-contender-card is-friend-card';
                card.innerHTML = `
                    <div class="social-contender-left">
                        <div class="social-contender-coin">${generateHudRankCoinSVG(rankKey)}<span class="social-presence-dot ${f.online ? 'is-online' : ''}"></span></div>
                        <div class="social-contender-meta">
                            <div class="social-contender-name-row">
                                <strong class="social-contender-name">${f.name}</strong>
                                <span class="luxury-mini-pill">LVL ${f.level || 12}</span>
                                <span class="social-rank-pill">${f.rank || 'Knight I'}</span>
                            </div>
                            <div class="social-contender-sub">${f.online ? '🟢 Online' : ('⚪ ' + (f.lastSeen || 'Offline'))}</div>
                        </div>
                    </div>
                    <div class="social-contender-actions">
                        <button type="button" class="social-action-btn social-btn-gold" onclick="inviteFriendToV3Room('${f.name}')">⚔️ DUEL</button>
                        <button type="button" class="social-action-btn social-btn-remove" onclick="deleteV3Friend('${f.id}')" title="Remove">✖</button>
                    </div>
                `;
                scroller.appendChild(card);
            });
        }

        // Always show Live Contenders available for instant duel or enlistment
        const lobbyLabel = document.createElement('div');
        lobbyLabel.className = 'social-roster-section-label';
        lobbyLabel.innerHTML = `<span>LIVE PLAYERS</span><span>ACTION</span>`;
        scroller.appendChild(lobbyLabel);

        SANCTUARY_LIVE_CONTENDERS.forEach(c => {
            const alreadyFriend = onlineList.some(f => f.name.toUpperCase() === c.name.toUpperCase());
            const card = document.createElement('div');
            card.className = 'social-contender-card';
            card.innerHTML = `
                <div class="social-contender-left">
                    <div class="social-contender-coin">${generateHudRankCoinSVG(c.rankId)}<span class="social-presence-dot ${c.online ? 'is-online' : ''}"></span></div>
                    <div class="social-contender-meta">
                        <div class="social-contender-name-row">
                            <strong class="social-contender-name">${c.name}</strong>
                            <span class="luxury-mini-pill">LVL ${c.level}</span>
                            <span class="social-rank-pill">${c.rank} • ${c.rp} RP</span>
                        </div>
                        <div class="social-contender-sub">${c.status} &bull; <span style="color:#FFFFFF;">Win Rate ${c.winRate}</span></div>
                    </div>
                </div>
                <div class="social-contender-actions">
                    <button type="button" class="social-action-btn social-btn-gold" onclick="inviteFriendToV3Room('${c.name}')">⚔️ DUEL</button>
                    ${alreadyFriend
                        ? `<span class="social-enlisted-tag">✓ ENLISTED</span>`
                        : `<button type="button" class="social-action-btn social-btn-outline" onclick="enlistSanctuaryContender('${c.name}', '${c.rank}', ${c.level}, '${c.rankId}')">+ ENLIST</button>`
                    }
                </div>
            `;
            scroller.appendChild(card);
        });
    } else if (activeFriendsSubTab === 'requests') {
        const reqs = (FtechSystem.friendRequests && FtechSystem.friendRequests.length > 0)
            ? FtechSystem.friendRequests
            : [
                { id: 'req_1', name: 'EMPRESS LYRA', rank: 'Queen I', rankId: 'queen', level: 36, note: 'Wants to form a Grandmaster Sanctuary alliance' },
                { id: 'req_2', name: 'ARCHDUKE SOREN', rank: 'Rook II', rankId: 'rook', level: 27, note: 'Impressed by your tactical precision in 3D Arena' }
            ];
        reqs.forEach(r => {
            const card = document.createElement('div');
            card.className = 'social-contender-card';
            card.innerHTML = `
                <div class="social-contender-left">
                    <div class="social-contender-coin">${generateHudRankCoinSVG(r.rankId || 'rook')}<span class="social-presence-dot is-online"></span></div>
                    <div class="social-contender-meta">
                        <div class="social-contender-name-row">
                            <strong class="social-contender-name">${r.name}</strong>
                            <span class="luxury-mini-pill">LVL ${r.level || 24}</span>
                            <span class="social-rank-pill">${r.rank || 'Rook II'}</span>
                        </div>
                        <div class="social-contender-sub">${r.note || 'Requests fellowship in the Grandmaster Sanctuary'}</div>
                    </div>
                </div>
                <div class="social-contender-actions">
                    <button type="button" class="social-action-btn social-btn-gold" onclick="enlistSanctuaryContender('${r.name}', '${r.rank || 'Rook II'}', ${r.level || 24}, '${r.rankId || 'rook'}'); setFriendsSubTab('online');">✓ ACCEPT</button>
                    <button type="button" class="social-action-btn social-btn-remove" onclick="this.closest('.social-contender-card').remove(); showToast('INVITATION DECLINED.');">✖</button>
                </div>
            `;
            scroller.appendChild(card);
        });
    } else {
        const recents = (FtechSystem.recentPlayers && FtechSystem.recentPlayers.length > 0)
            ? FtechSystem.recentPlayers
            : [
                { name: 'GM ARYAN VEX', date: 'Today • 3D World Stadium', rank: 'Queen II', rankId: 'queen', outcome: 'VICTORY +500 GOLD' },
                { name: 'AI GRANDMASTER ENGINE', date: 'Recent • Tactical Citadel', rank: 'Rook III', rankId: 'rook', outcome: 'COMPLETED DUEL' }
            ];
        recents.forEach(p => {
            const card = document.createElement('div');
            card.className = 'social-contender-card';
            card.innerHTML = `
                <div class="social-contender-left">
                    <div class="social-contender-coin">${generateHudRankCoinSVG(p.rankId || 'knight')}</div>
                    <div class="social-contender-meta">
                        <div class="social-contender-name-row">
                            <strong class="social-contender-name">${p.name}</strong>
                            <span class="social-rank-pill">${p.rank || 'Knight I'}</span>
                        </div>
                        <div class="social-contender-sub">Encountered: ${p.date} &bull; <span style="color:#FFFFFF;">${p.outcome || 'ARENA MATCH'}</span></div>
                    </div>
                </div>
                <div class="social-contender-actions">
                    <button type="button" class="social-action-btn social-btn-gold" onclick="inviteFriendToV3Room('${p.name}')">⚔️ REMATCH</button>
                    <button type="button" class="social-action-btn social-btn-outline" onclick="enlistSanctuaryContender('${p.name}', '${p.rank || 'Knight I'}', 22, '${p.rankId || 'knight'}')">+ ENLIST</button>
                </div>
            `;
            scroller.appendChild(card);
        });
    }
}

function inviteFriendToV3Room(friendName) {
    if (typeof showToast === 'function') {
        showToast(`TRANSMITTING DUEL REQUEST TO ${friendName.toUpperCase()}...`);
    }
    closeFriendsPanel();
    setTimeout(() => {
        // Create the room
        createRoom();
       
        // After 1.5s, look up friend and send live Firestore invite if they are a real user
        setTimeout(() => {
            const rCode = networkSync ? networkSync.roomCode : null;
            if (!rCode) return;
           
            FtechSystem.currentGameMode = 'friend'; // Update game mode to friend!
           
            const friendObj = FtechSystem.friends.find(f => f.name === friendName);
            let isRealFriend = false;
           
            if (friendObj && friendObj.id && !friendObj.id.startsWith('f1') && !friendObj.id.startsWith('f2') && !friendObj.id.startsWith('f3') && !friendObj.id.startsWith('f_added_') && !friendObj.id.startsWith('f_new_')) {
                isRealFriend = true;
                if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && FtechSystem.sessionActive) {
                    const db = firebase.firestore();
                    db.collection('users').doc(friendObj.id).update({
                        incomingInvitation: {
                            hostId: FtechSystem.account.uid,
                            hostName: FtechSystem.account.username,
                            roomCode: rCode,
                            timestamp: Date.now()
                        }
                    }).then(() => {
                        showToast(`LIVE DUEL INVITATION SENT TO ${friendName.toUpperCase()}!`);
                    }).catch(err => {
                        console.error("Firestore user invitation failed", err);
                    });
                }
            }
           
            // If they are not real, or as safety fallback if offline/local, run 5s acceptance simulation so the lobby remains playable!
            if (!isRealFriend) {
                setTimeout(() => {
                    if (networkSync && networkSync.roomCode && networkSync.db && networkSync.roomCode === rCode) {
                        console.log(`Simulated friend ${friendName} is accepting invite for room code ${rCode}`);
                        if (typeof showToast === 'function') {
                            showToast(`${friendName.toUpperCase()} ACCEPTED YOUR DUEL REQUEST! JOINING...`);
                        }
                       
                        const friendId = 'friend_' + friendName.toLowerCase().replace(/\s+/g, '_');
                        const joinEvent = {
                            action: 'player_joined',
                            payload: { joinedPlayerId: friendId },
                            sender: friendId,
                            timestamp: Date.now()
                        };
                       
                        networkSync.db.collection('rooms').doc(rCode).update({
                            joinedPlayerId: friendId,
                            events: firebase.firestore.FieldValue.arrayUnion(joinEvent),
                            lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
                        }).then(() => {
                            console.log(`Successfully updated Firestore for friend ${friendName} joining.`);
                        }).catch(err => {
                            console.error("Failed to push client friend join event:", err);
                        });
                    }
                }, 4000); // 4 seconds wait
            }
        }, 1500);
    }, 1000);
}

function deleteV3Friend(fid) {
    FtechSystem.friends = FtechSystem.friends.filter(f => f.id !== fid);
    showToast("FRIEND REMOVED FROM GENERAL ROSTER.");
    renderFriendsRoster();
}

function joinRoomDirectly(code) {
    if (!networkSync) {
        try {
            if (typeof getChessMultiplayer === 'function') {
                networkSync = getChessMultiplayer(handleSocketMessage, handleSocketStatus);
            } else if (typeof ChessMultiplayer !== 'undefined') {
                networkSync = new ChessMultiplayer(handleSocketMessage, handleSocketStatus);
            }
        } catch (e) {
            console.error("Failed to initialize ChessMultiplayer:", e);
        }
    }
    if (!networkSync) {
        showToast("ONLINE SYSTEMS UNREACHABLE.");
        return;
    }
    try {
        const outcome = networkSync.joinRoom(code);
        if (outcome) {
            myPlayerColor = 'b';
            localPlayMode = false;
           
            const roomCodeBox = document.getElementById('room-code-display-box');
            if (roomCodeBox) roomCodeBox.classList.remove('hidden-info');
            const roomCodeVal = document.getElementById('game-room-code');
            if (roomCodeVal) roomCodeVal.innerText = code;
           
            transitionScreenV3('game-screen');
        }
    } catch(err) {
        console.error("Failed programmatic joining", err);
    }
}

function acceptV3Friend(id, name) {
    FtechSystem.friendRequests = FtechSystem.friendRequests.filter(r => r.id !== id);
    FtechSystem.friends.push({
        id: id,
        name: name,
        level: Math.floor(Math.random() * 12) + 2,
        rank: 'Pawn III',
        online: true,
        lastSeen: 'Active'
    });
   
    // Symmetrical Firestore alignment
    if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && FtechSystem.sessionActive) {
        const db = firebase.firestore();
        db.collection('users').doc(FtechSystem.account.uid).update({
            friendRequests: FtechSystem.friendRequests,
            friends: FtechSystem.friends
        }).then(() => {
            const myselfFriendObj = {
                id: FtechSystem.account.uid,
                name: FtechSystem.account.username,
                level: FtechSystem.account.level,
                rank: 'Pawn III',
                online: true,
                lastSeen: 'Active'
            };
            db.collection('users').doc(id).update({
                friends: firebase.firestore.FieldValue.arrayUnion(myselfFriendObj)
            });
        }).catch(err => console.error("Firestore acceptV3Friend error", err));
    }
   
    showToast(`CONNECTED SUCCESSFULLY WITH ${name.toUpperCase()}!`);
    renderFriendsRoster();
}

function rejectV3Friend(id) {
    FtechSystem.friendRequests = FtechSystem.friendRequests.filter(r => r.id !== id);
    showToast("INVITATION DECLINED.");
    renderFriendsRoster();
}

function inviteRecentGamer(name) {
    showToast(`FRIEND REQ TRANSMITTED TO ${name.toUpperCase()}!`);
}

// 4. Customizing Store Modal
function syncStoreHeaderWallet() {
    const acc = FtechSystem.account || {};
    const cEl = document.getElementById('store-header-coins-val');
    const gEl = document.getElementById('store-header-gems-val');
    if (cEl) cEl.textContent = Number(acc.coins || 0).toLocaleString();
    if (gEl) gEl.textContent = Number(acc.gems || 0).toLocaleString();
}

function openStorePanel(initialCategory) {
    showModal('store-modal');
    syncStoreHeaderWallet();
    if (initialCategory && typeof initialCategory === 'string') {
        setStoreCategory(initialCategory);
        return;
    }
    renderStoreGrid();
}
window.openStorePanel = openStorePanel;

function closeStorePanel() {
    stopPawnPreviewLoop();
    closeModal('store-modal');
}

function setStoreCategory(cat) {
    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.purgeExpiredTrialItems === 'function') {
        FtechSystem.purgeExpiredTrialItems();
    }
    activeStoreCategory = cat;
    if (cat !== 'avatars') {
        activeAvatarSubView = 'main';
    }
    ['locker', 'avatars', 'frames', 'titles', 'themes', 'skins', 'boards', 'sounds', 'emotes'].forEach(c => {
        const btn = document.getElementById(`store-cat-btn-${c}`);
        if (btn) {
            btn.className = c === cat ? 'btn active-tab' : 'btn';
            btn.style.color = c === cat ? '#09090b' : 'var(--text-muted)';
            if (c === cat && typeof btn.scrollIntoView === 'function') {
                try { btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (_) {}
            }
        }
    });
    renderStoreGrid();
    const scroller = document.getElementById('store-items-scroller');
    if (scroller) scroller.scrollTop = 0;
}
window.setStoreCategory = setStoreCategory;

function getInlineRoyalIconSVG(name, size = 13) {
    const s = Number(size) || 13;
    const baseAttrs = `viewBox="0 0 24 24" width="${s}" height="${s}" style="display:inline-block;vertical-align:-2px;flex-shrink:0;" aria-hidden="true"`;
    switch (String(name || '').toLowerCase()) {
        case 'pawn':
            return `<svg ${baseAttrs}><circle cx="12" cy="6.5" r="3.2" fill="#FFFFFF" stroke="#52525B" stroke-width="1.2"/><path d="M8.5 11.2h7l-1.2 5.3h2.2l1 3H6.5l1-3h2.2z" fill="#D4D4D8" stroke="#52525B" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
        case 'knight':
            return `<svg ${baseAttrs}><path d="M7 19.5h10l-.8-2.5H7.8L7 19.5zm1.5-4h7.2c.4-3.2-.5-6.5-2.7-8.5l.8-2.2-2.6 1.2c-2.3.3-4.2 2.2-4.7 4.6l2.8-.4c-.8 1.5-1.2 3.2-.8 5.3z" fill="#E4E4E7" stroke="#52525B" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
        case 'bishop':
            return `<svg ${baseAttrs}><circle cx="12" cy="4.2" r="1.6" fill="#FFFFFF"/><path d="M12 6.2c-3 2.4-3.8 6.2-2.2 9.8h4.4c1.6-3.6.8-7.4-2.2-9.8zm-5 12.8h10l-.8-2H7.8l-.8 2z" fill="#D4D4D8" stroke="#52525B" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
        case 'rook':
            return `<svg ${baseAttrs}><path d="M7 5h2v2h2V5h2v2h2V5h2v4.5l-1.5 1.5v5.5H8.5V11L7 9.5V5zm-1 14.5h12l-1-2.5H7l-1 2.5z" fill="#E4E4E7" stroke="#52525B" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
        case 'queen':
            return `<svg ${baseAttrs}><path d="M4.5 8l3.5 4 4-5.5 4 5.5 3.5-4-2 8.5h-11L4.5 8zm1.5 11.5h12l-.8-2.2H6.8l-.8 2.2z" fill="#FFFFFF" stroke="#52525B" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
        case 'king':
        case 'gm':
        case 'legend':
            return `<svg ${baseAttrs}><path d="M12 2.5v4M10 4.5h4" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/><path d="M5 9.5l3.5 3.5L12 7.5l3.5 5.5L19 9.5l-1.8 7H6.8L5 9.5zm1.2 10h11.6l-.8-2.2H7l-.8 2.2z" fill="#FFFFFF" stroke="#52525B" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
        case 'coin':
            return `<svg ${baseAttrs}><circle cx="12" cy="12" r="9" fill="#E4E4E7" stroke="#FFFFFF" stroke-width="1.4"/><polygon points="12,6.5 15.5,12 12,17.5 8.5,12" fill="#27272A" stroke="#FFFFFF" stroke-width="1"/></svg>`;
        case 'lock':
            return `<svg ${baseAttrs}><rect x="5.5" y="11" width="13" height="9.5" rx="2" fill="#D4D4D8" stroke="#52525B" stroke-width="1.2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/></svg>`;
        case 'bag':
            return `<svg ${baseAttrs}><path d="M6 8h12l-1 12H7L6 8z" fill="#E4E4E7" stroke="#52525B" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="#FFFFFF" stroke-width="1.6"/></svg>`;
        case 'palette':
            return `<svg ${baseAttrs}><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.5-1 2.5-2.2 0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5 0-1.2 1-2.2 2.2-2.2H17a4 4 0 0 0 4-4c0-3.9-4-6.6-9-6.6z" fill="#E4E4E7" stroke="#52525B" stroke-width="1.2"/></svg>`;
        case 'scroll':
            return `<svg ${baseAttrs}><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2.5 4.5h7M8.5 12h7M8.5 15.5h4.5" fill="none" stroke="#E4E4E7" stroke-width="1.6" stroke-linecap="round"/></svg>`;
        case 'frame':
            return `<svg ${baseAttrs}><polygon points="12,2.5 19.5,6.8 19.5,17.2 12,21.5 4.5,17.2 4.5,6.8" fill="none" stroke="#D4D4D8" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="#FFFFFF" opacity="0.85"/></svg>`;
        case 'sound':
            return `<svg ${baseAttrs}><path d="M4.5 9.5h4l5-4v13l-5-4h-4v-5zm12-2a5.5 5.5 0 0 1 0 9m2.5-11.5a9 9 0 0 1 0 14" fill="none" stroke="#E4E4E7" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        case 'emote':
            return `<svg ${baseAttrs}><circle cx="12" cy="12" r="8.8" fill="none" stroke="#E4E4E7" stroke-width="1.7"/><circle cx="9" cy="10" r="1.2" fill="#FFFFFF"/><circle cx="15" cy="10" r="1.2" fill="#FFFFFF"/><path d="M8.5 14.5c1 1.5 2.2 2.2 3.5 2.2s2.5-.7 3.5-2.2" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/></svg>`;
        default:
            return `<svg ${baseAttrs}><polygon points="12,3 14.8,8.8 21,9.6 16.5,14 17.6,20.2 12,17.2 6.4,20.2 7.5,14 3,9.6 9.2,8.8" fill="#FFFFFF" stroke="#52525B" stroke-width="1.1"/></svg>`;
    }
}
window.getInlineRoyalIconSVG = getInlineRoyalIconSVG;

const PIECE_META_BY_TYPE = {
    pawn:   { key: 'pawn',   label: 'PAWN',   title: 'Pawn',   icon: getInlineRoyalIconSVG('pawn', 13),   avatarId: 'avatar_pawn' },
    knight: { key: 'knight', label: 'KNIGHT', title: 'Knight', icon: getInlineRoyalIconSVG('knight', 13), avatarId: 'avatar_knight' },
    bishop: { key: 'bishop', label: 'BISHOP', title: 'Bishop', icon: getInlineRoyalIconSVG('bishop', 13), avatarId: 'avatar_bishop' },
    rook:   { key: 'rook',   label: 'ROOK',   title: 'Rook',   icon: getInlineRoyalIconSVG('rook', 13),   avatarId: 'avatar_rook' },
    queen:  { key: 'queen',  label: 'QUEEN',  title: 'Queen',  icon: getInlineRoyalIconSVG('queen', 13),  avatarId: 'avatar_queen' },
    king:   { key: 'king',   label: 'KING',   title: 'King',   icon: getInlineRoyalIconSVG('king', 13),   avatarId: 'avatar_king' }
};

function _resolvePieceTypeFromAvatarId(idOrType) {
    const raw = String(idOrType || 'pawn').toLowerCase().replace(/^avatar_/, '');
    return PIECE_META_BY_TYPE[raw] ? raw : 'pawn';
}

function openPieceModelsSubView(pieceType, ev) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    activeStoreCategory = 'avatars';
    activePieceModelType = _resolvePieceTypeFromAvatarId(pieceType);
    activeAvatarSubView = 'piece_models';
    renderStoreGrid();
}
window.openPieceModelsSubView = openPieceModelsSubView;

function openPawnModelsSubView(ev) {
    openPieceModelsSubView('pawn', ev);
}
window.openPawnModelsSubView = openPawnModelsSubView;

function closePawnModelsSubView(ev) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    activeAvatarSubView = 'main';
    renderStoreGrid();
}
window.closePawnModelsSubView = closePawnModelsSubView;
window.closePieceModelsSubView = closePawnModelsSubView;

function getPieceModelsList(pieceType) {
    const pKey = _resolvePieceTypeFromAvatarId(pieceType);
    if (FtechSystem && FtechSystem.catalog && FtechSystem.catalog.pieceModels && Array.isArray(FtechSystem.catalog.pieceModels[pKey]) && FtechSystem.catalog.pieceModels[pKey].length >= 6) {
        return FtechSystem.catalog.pieceModels[pKey];
    }
    if (window.PIECE_3D_MODELS_CATALOG && Array.isArray(window.PIECE_3D_MODELS_CATALOG[pKey]) && window.PIECE_3D_MODELS_CATALOG[pKey].length >= 6) {
        return window.PIECE_3D_MODELS_CATALOG[pKey];
    }
    if (_defaultFtechFallback.catalog.pieceModels && Array.isArray(_defaultFtechFallback.catalog.pieceModels[pKey])) {
        return _defaultFtechFallback.catalog.pieceModels[pKey];
    }
    return _defaultFtechFallback.catalog.pawnModels;
}
window.getPieceModelsList = getPieceModelsList;

function getPawnModelsList() {
    return getPieceModelsList('pawn');
}

function ensureAccountPieceModelsState(acc) {
    if (!acc.equippedPawnModel) acc.equippedPawnModel = 'pawn_model_default';
    if (!Array.isArray(acc.unlockedPawnModels)) acc.unlockedPawnModels = ['pawn_model_default'];
    if (!acc.unlockedPawnModels.includes('pawn_model_default')) acc.unlockedPawnModels.unshift('pawn_model_default');

    const defaultMap = {
        pawn: acc.equippedPawnModel || 'pawn_model_default',
        knight: 'knight_model_default',
        bishop: 'bishop_model_default',
        rook: 'rook_model_default',
        queen: 'queen_model_default',
        king: 'king_model_default'
    };
    if (!acc.equippedPieceModels || typeof acc.equippedPieceModels !== 'object') {
        acc.equippedPieceModels = { ...defaultMap };
    } else {
        Object.keys(defaultMap).forEach(k => {
            if (!acc.equippedPieceModels[k]) acc.equippedPieceModels[k] = defaultMap[k];
        });
    }
    acc.equippedPawnModel = acc.equippedPieceModels.pawn || 'pawn_model_default';

    if (!Array.isArray(acc.unlockedPieceModels)) {
        acc.unlockedPieceModels = [];
    }
    [
        'pawn_model_default', 'knight_model_default', 'bishop_model_default',
        'rook_model_default', 'queen_model_default', 'king_model_default',
        ...acc.unlockedPawnModels
    ].forEach(id => {
        if (!acc.unlockedPieceModels.includes(id)) acc.unlockedPieceModels.push(id);
    });
    if (!Array.isArray(acc.unlockedPieceSetTiers)) acc.unlockedPieceSetTiers = ['default'];
}

function getRoyalTierMeta(cost) {
    const c = Number(cost || 0);
    if (c === 0) return { cls: 'royal-tier-classic', label: 'Classic' };
    if (c >= 25000) return { cls: 'royal-tier-mythic', label: 'Mythic' };
    if (c >= 10000) return { cls: 'royal-tier-sovereign', label: 'Sovereign' };
    if (c >= 3000) return { cls: 'royal-tier-imperial', label: 'Imperial' };
    return { cls: 'royal-tier-royal', label: 'Royal' };
}

function renderStoreGrid() {
    const scroller = document.getElementById('store-items-scroller');
    if (!scroller) return;
    stopPawnPreviewLoop();
    scroller.innerHTML = '';

    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.purgeExpiredTrialItems === 'function') {
        FtechSystem.purgeExpiredTrialItems();
    }

    const acc = FtechSystem.account;
    ensureAccountPieceModelsState(acc);
    syncStoreHeaderWallet();

    const rarityColors = {
        'Common': '#A1A1AA',
        'Rare': '#D4D4D8',
        'Epic': '#E4E4E7',
        'Legendary': '#F4F4F5',
        'Mythic': '#FFFFFF'
    };

    // ==================== PERSONAL LOCKER / VAULT VIEW (DEFAULTS + OWNED + ACTIVE TRIALS + "More →") ====================
    if (activeStoreCategory === 'locker') {
        const lockerSections = [
            { key: 'avatars', title: '3D Pieces & Crests', storeCategory: 'avatars', items: (FtechSystem.catalog && FtechSystem.catalog.avatars) || _defaultFtechFallback.catalog.avatars },
            { key: 'frames', title: 'Royal Frames', storeCategory: 'frames', items: (FtechSystem.catalog && FtechSystem.catalog.frames && FtechSystem.catalog.frames.length >= 15) ? FtechSystem.catalog.frames : _defaultFtechFallback.catalog.frames },
            { key: 'skins', title: '3D Piece Skins', storeCategory: 'skins', items: (FtechSystem.catalog && FtechSystem.catalog.skins && FtechSystem.catalog.skins.length >= 6) ? FtechSystem.catalog.skins : _defaultFtechFallback.catalog.skins },
            { key: 'boards', title: '3D Boards', storeCategory: 'boards', items: (FtechSystem.catalog && FtechSystem.catalog.boards && FtechSystem.catalog.boards.length >= 5) ? FtechSystem.catalog.boards : _defaultFtechFallback.catalog.boards },
            { key: 'themes', title: 'Prestige Crests', storeCategory: 'themes', items: (FtechSystem.catalog && FtechSystem.catalog.themes && FtechSystem.catalog.themes.length >= 5) ? FtechSystem.catalog.themes : _defaultFtechFallback.catalog.themes },
            { key: 'titles', title: 'Player Titles', storeCategory: 'titles', items: (FtechSystem.catalog && FtechSystem.catalog.titles && FtechSystem.catalog.titles.length >= 10) ? FtechSystem.catalog.titles : _defaultFtechFallback.catalog.titles },
            { key: 'sounds', title: 'Sound Packs', storeCategory: 'sounds', items: (FtechSystem.catalog && FtechSystem.catalog.sounds && FtechSystem.catalog.sounds.length >= 4) ? FtechSystem.catalog.sounds : _defaultFtechFallback.catalog.sounds },
            { key: 'emotes', title: 'Match Reactions', storeCategory: 'emotes', items: (FtechSystem.catalog && FtechSystem.catalog.emotes && FtechSystem.catalog.emotes.length >= 4) ? FtechSystem.catalog.emotes : _defaultFtechFallback.catalog.emotes }
        ];

        let totalOwnedAll = 0;
        let activeTrialsCount = 0;
        const computedSections = lockerSections.map(sec => {
            const ownedList = [];
            (sec.items || []).forEach(item => {
                if (!item || !item.id) return;
                const trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(item.id) : null;
                const isDefault = Number(item.cost || 0) === 0;
                const owned = isDefault || !!trialInfo || (Array.isArray(acc.inventory) && acc.inventory.includes(item.id));
                if (!owned) return;

                let isEquipped = false;
                if (sec.key === 'avatars') isEquipped = (acc.avatar || 'avatar_pawn') === item.id;
                else if (sec.key === 'frames') isEquipped = (acc.frame || 'frame_none') === item.id;
                else if (sec.key === 'titles') isEquipped = (acc.title || 'title_novice') === item.id;
                else if (sec.key === 'themes') isEquipped = (acc.theme || 'theme_default') === item.id;
                else if (sec.key === 'skins') isEquipped = (acc.equippedSkin || acc.skin || 'skin_default') === item.id;
                else if (sec.key === 'boards') isEquipped = (acc.equippedBoard || acc.board || 'board_default') === item.id;
                else if (sec.key === 'sounds') isEquipped = (acc.sound || acc.equippedSound || 'sound_default') === item.id;
                else if (sec.key === 'emotes') isEquipped = Array.isArray(acc.equippedEmotes) && acc.equippedEmotes.includes(item.id);

                if (trialInfo) activeTrialsCount++;
                totalOwnedAll++;
                ownedList.push({ item, isDefault, isTrial: !!trialInfo, trialInfo, isEquipped });
            });
            ownedList.sort((a, b) => {
                if (a.isTrial !== b.isTrial) return a.isTrial ? -1 : 1;
                if (a.isEquipped !== b.isEquipped) return a.isEquipped ? -1 : 1;
                if (a.isDefault !== b.isDefault) return a.isDefault ? 1 : -1;
                return (b.item.cost || 0) - (a.item.cost || 0);
            });
            return { ...sec, ownedList, totalInStore: (sec.items || []).length };
        });

        const lockerFilter = window._activeLockerFilter || 'all';
        const lockerHeader = document.createElement('div');
        lockerHeader.className = 'emp-section-bar locker-hero-bar';
        lockerHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">My Locker</div>
                    <div class="emp-section-sub">Defaults, owned gear &amp; active timed trials</div>
                </div>
                <span class="emp-count-pill">${totalOwnedAll} Ready${activeTrialsCount > 0 ? ` • ${activeTrialsCount} Trial` : ''}</span>
            </div>
            <div class="emp-filter-strip">
                <button type="button" class="emp-filter-pill ${lockerFilter === 'all' ? 'is-active' : ''}" onclick="window._activeLockerFilter='all'; renderStoreGrid();">All (${totalOwnedAll})</button>
                <button type="button" class="emp-filter-pill ${lockerFilter === 'trials' ? 'is-active' : ''}" onclick="window._activeLockerFilter='trials'; renderStoreGrid();">Trials (${activeTrialsCount})</button>
            </div>
        `;
        scroller.appendChild(lockerHeader);

        const rankDetails = FtechSystem.getRankDetails(acc.rp || 0);
        const miniRankSvg = generateHudRankCoinSVG(rankDetails.rankId || 'pawn');
        let renderedAnySection = false;

        computedSections.forEach(sec => {
            const visibleEntries = lockerFilter === 'trials'
                ? sec.ownedList.filter(e => e.isTrial)
                : sec.ownedList;
            if (lockerFilter === 'trials' && visibleEntries.length === 0) return;
            renderedAnySection = true;

            const secBlock = document.createElement('div');
            secBlock.className = 'locker-category-block';
            secBlock.setAttribute('data-locker-section', sec.key);

            const secHeader = document.createElement('div');
            secHeader.className = 'locker-section-header';
            secHeader.innerHTML = `
                <div class="locker-section-title-row">
                    <span class="locker-section-title">${sec.title}</span>
                    <span class="locker-section-count">${sec.ownedList.length}/${sec.totalInStore}</span>
                </div>
                <button type="button" class="locker-more-btn" onclick="setStoreCategory('${sec.storeCategory}')" aria-label="More ${sec.title}">More →</button>
            `;
            secBlock.appendChild(secHeader);

            const secGrid = document.createElement('div');
            secGrid.className = 'locker-items-grid';

            visibleEntries.forEach(entry => {
                const { item, isDefault, isTrial, trialInfo, isEquipped } = entry;
                const royal = getRoyalTierMeta(item.cost);
                let visualHtml = '';
                if (sec.key === 'avatars') {
                    const pType = _resolvePieceTypeFromAvatarId(item.pieceType || item.id);
                    const eqMod = (acc.equippedPieceModels && acc.equippedPieceModels[pType]) || `${pType}_model_default`;
                    const tierMatch = /_model_(\d+)$/.exec(eqMod);
                    const pTier = tierMatch ? Number(tierMatch[1]) : (item.id === 'avatar_knight' ? 1 : 0);
                    visualHtml = `<canvas class="pawn-3d-preview-canvas" width="128" height="128" data-piece-type="${pType}" data-pawn-tier="${pTier}"></canvas><span class="emp-stage-inspect-chip">360°</span>`;
                } else if (sec.key === 'frames') {
                    visualHtml = typeof window.generateChessFrameSVG === 'function'
                        ? window.generateChessFrameSVG(item, { overlayOnly: false })
                        : `<div class="store-frame-preview" style="width:48px;height:48px;border:2px solid ${item.border || '#fff'};border-radius:50%;"></div>`;
                } else if (sec.key === 'boards') {
                    visualHtml = `<canvas class="board-3d-preview-canvas" width="176" height="120" data-board-id="${item.id}" data-board-tier="${item.tier || 0}"></canvas><span class="emp-stage-inspect-chip">360°</span>`;
                } else if (sec.key === 'skins') {
                    visualHtml = `<canvas class="skin-line-3d-preview-canvas" width="280" height="86" data-skin-id="${item.id}" data-skin-tier="${item.structureTier || 0}" data-skin-whex="${item.wHex || '#f5f0e6'}" data-skin-bhex="${item.bHex || '#1e293b'}" data-skin-trim="${item.trimHex || '#d4af37'}" data-skin-glow="${item.glowHex || '#38bdf8'}"></canvas><span class="emp-stage-inspect-chip">360°</span>`;
                } else if (sec.key === 'themes') {
                    const bSvg = item.id === 'theme_default' ? '' : window.generateProfilePrestigeBadgeSVG(item.id, { size: 42 });
                    visualHtml = `<div class="locker-prestige-mini"><div class="prestige-batch-top-slot">${bSvg || '<span class="emp-none-label">None</span>'}</div><div class="prestige-batch-avatar-circle" style="width:40px;height:40px;border-color:rgba(255,255,255,0.28);">${miniRankSvg}</div></div>`;
                } else if (sec.key === 'titles') {
                    visualHtml = typeof window.generateChessTitleBannerHTML === 'function'
                        ? window.generateChessTitleBannerHTML(item, { mode: 'store' })
                        : `<div class="luxury-title-plaque">${item.name}</div>`;
                } else if (sec.key === 'sounds') {
                    visualHtml = `<div class="locker-sound-glyph">${getInlineRoyalIconSVG('sound', 26)}<span class="locker-sound-tag">${item.acousticBadge || 'STUDIO'}</span></div>`;
                } else {
                    visualHtml = `<div class="emoji-medallion-orb" style="width:52px;height:52px;"><span class="emoji-medallion-glyph" style="font-size:26px;">${item.icon || '😎'}</span></div>`;
                }

                const badgeHtml = isTrial
                    ? `<span class="emp-trial-pill">⏱ ${trialInfo.remainingLabel}</span>`
                    : (isEquipped ? `<span class="emp-status-pill is-equipped">Equipped</span>` : (isDefault ? `<span class="emp-status-pill">Default</span>` : `<span class="emp-status-pill is-owned">Owned</span>`));

                const actionHtml = isEquipped
                    ? `<span class="emp-cta-equipped">✓ Equipped</span>`
                    : `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('${sec.key}', '${item.id}')">Equip</button>`;

                const tile = document.createElement('div');
                tile.className = `store-item emp-pro-card locker-item-card ${royal.cls} ${isEquipped ? 'is-equipped' : 'is-owned'} ${isTrial ? 'is-trial-item' : ''}`;
                tile.innerHTML = `
                    <div class="emp-card-meta">
                        <span class="emp-tier-tag">${isTrial ? 'Trial' : royal.label}</span>
                        ${badgeHtml}
                    </div>
                    <div class="emp-visual-stage locker-visual-stage" onclick="openStoreItemPreviewModal('${sec.key}', '${item.id}')" title="Tap to preview">
                        ${visualHtml}
                    </div>
                    <div class="emp-card-body">
                        <div class="emp-card-title">${item.name}</div>
                    </div>
                    <div class="emp-card-footer">${actionHtml}</div>
                `;
                secGrid.appendChild(tile);
            });

            secBlock.appendChild(secGrid);
            scroller.appendChild(secBlock);
        });

        if (!renderedAnySection) {
            const emptyCard = document.createElement('div');
            emptyCard.className = 'emp-section-bar locker-empty-state';
            emptyCard.innerHTML = `
                <div class="emp-section-heading">No Active Trials</div>
                <div class="emp-section-sub">Claim Day 3 (Knight Crest • 3d) or Day 5 (Royal Frame • 5d) in Daily Rewards.</div>
                <button type="button" class="emp-reset-btn" style="margin-top:8px;" onclick="window._activeLockerFilter='all'; renderStoreGrid();">Show All Locker Items</button>
            `;
            scroller.appendChild(emptyCard);
        }

        requestAnimationFrame(() => startPawnPreviewLoop());
        return;
    }

    // Dedicated Piece 3D Models Sub-View (Default + 5 Progressively Higher-Polygon 3D Models)
    if (activeStoreCategory === 'avatars' && (activeAvatarSubView === 'piece_models' || activeAvatarSubView === 'pawn_models')) {
        const pKey = _resolvePieceTypeFromAvatarId(activePieceModelType || 'pawn');
        const pMeta = PIECE_META_BY_TYPE[pKey] || PIECE_META_BY_TYPE.pawn;
        const modelsList = getPieceModelsList(pKey);
        const equippedId = (acc.equippedPieceModels && acc.equippedPieceModels[pKey]) || `${pKey}_model_default`;

        const pieceTabsHtml = Object.keys(PIECE_META_BY_TYPE).map(k => {
            const m = PIECE_META_BY_TYPE[k];
            const isActive = k === pKey;
            return `<button type="button" class="emp-filter-pill ${isActive ? 'is-active' : ''}" onclick="openPieceModelsSubView('${k}', event)">${m.icon} ${m.title}</button>`;
        }).join('');

        const headerBar = document.createElement('div');
        headerBar.className = 'emp-section-bar';
        headerBar.innerHTML = `
            <div class="emp-section-bar-top">
                <div class="emp-section-title-group">
                    <button type="button" class="emp-back-btn" onclick="closePawnModelsSubView(event)">← Back</button>
                    <div>
                        <div class="emp-section-heading">${pMeta.title} 3D Models</div>
                        <div class="emp-section-sub">Tap any piece to inspect in 360°</div>
                    </div>
                </div>
            </div>
            <div class="emp-filter-strip">${pieceTabsHtml}</div>
        `;
        scroller.appendChild(headerBar);

        modelsList.forEach(model => {
            const isUnlocked = model.cost === 0
                || acc.unlockedPieceModels.includes(model.id)
                || acc.unlockedPawnModels.includes(model.id)
                || (acc.inventory && acc.inventory.includes(model.id));
            const isEquipped = equippedId === model.id;
            const canAfford = (acc.coins || 0) >= model.cost;
            const tierLabel = model.tier === 0 ? 'Classic' : `Tier ${model.tier}`;
            const royal = getRoyalTierMeta(model.cost);

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card ${royal.cls} ${isEquipped ? 'is-equipped' : (isUnlocked ? 'is-owned' : '')}`;

            const statusBadge = isEquipped
                ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                : (isUnlocked ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${royal.label}</span>`);

            let actionHtml = '';
            if (isEquipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (isUnlocked) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipPiece3DModel('${pKey}', '${model.id}')">Equip</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); claimPiece3DModel('${pKey}', '${model.id}', ${model.cost})">🪙 ${model.cost.toLocaleString()}</button>`;
            }

            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${tierLabel}</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage" onclick="openStoreItemPreviewModal('pieceModel', '${model.id}', { pieceType: '${pKey}' })" title="Tap for 360° Preview">
                    <canvas class="pawn-3d-preview-canvas" width="164" height="164" data-piece-type="${pKey}" data-pawn-tier="${model.tier}"></canvas>
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('pieceModel', '${model.id}', { pieceType: '${pKey}' })" aria-label="360 Preview">360°</button>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${model.name}</div>
                    <div class="emp-card-sub">${model.subtitle || 'Sculpted 3D Chess Piece'}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        });

        requestAnimationFrame(() => startPawnPreviewLoop());
        return;
    }

    // Standard Avatars View: Compact Clean Header
    if (activeStoreCategory === 'avatars') {
        let totalUnlocked = 0;
        Object.keys(PIECE_META_BY_TYPE).forEach(k => {
            const list = getPieceModelsList(k);
            totalUnlocked += list.filter(m => m.cost === 0 || acc.unlockedPieceModels.includes(m.id) || (acc.inventory && acc.inventory.includes(m.id))).length;
        });

        const quickBar = document.createElement('div');
        quickBar.className = 'emp-section-bar';
        quickBar.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">3D Piece Models</div>
                    <div class="emp-section-sub">Select any piece to customize its 3D silhouette</div>
                </div>
                <span class="emp-count-pill">${totalUnlocked} / 36 Unlocked</span>
            </div>
        `;
        scroller.appendChild(quickBar);
    }

    // Dedicated Clean View for FRAMES Category
    if (activeStoreCategory === 'frames') {
        const allFrames = (FtechSystem.catalog.frames && FtechSystem.catalog.frames.length >= 15)
            ? FtechSystem.catalog.frames
            : _defaultFtechFallback.catalog.frames;
        const normalFrames = allFrames.filter(f => f.frameCategory === 'normal' || (f.cost >= 500 && f.cost <= 5000));
        const advancedFrames = allFrames.filter(f => f.frameCategory === 'advanced' || f.cost >= 10000);
        const activeFilter = window._activeFramesTierFilter || 'all';
        const unlockedFramesCount = allFrames.filter(f => f.id !== 'frame_none' && (acc.inventory && acc.inventory.includes(f.id))).length;

        const filterHeader = document.createElement('div');
        filterHeader.className = 'emp-section-bar';
        filterHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">Profile Crest Frames</div>
                    <div class="emp-section-sub">${unlockedFramesCount} of 20 frames unlocked</div>
                </div>
                ${acc.frame && acc.frame !== 'frame_none'
                    ? `<button type="button" class="emp-reset-btn" onclick="equipV3Item('frames', 'frame_none')">Remove Frame</button>`
                    : `<span class="emp-count-pill">Default</span>`
                }
            </div>
            <div class="emp-filter-strip">
                <button type="button" class="emp-filter-pill ${activeFilter === 'all' ? 'is-active' : ''}" onclick="setFramesSectionFilter('all')">All (20)</button>
                <button type="button" class="emp-filter-pill ${activeFilter === 'normal' ? 'is-active' : ''}" onclick="setFramesSectionFilter('normal')">Standard (10)</button>
                <button type="button" class="emp-filter-pill ${activeFilter === 'advanced' ? 'is-active' : ''}" onclick="setFramesSectionFilter('advanced')">Sovereign (10)</button>
            </div>
        `;
        scroller.appendChild(filterHeader);

        const renderFrameCard = (item, isAdvSection) => {
            const trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(item.id) : null;
            const owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
            const equipped = (acc.frame === item.id);
            const canAfford = (acc.coins || 0) >= item.cost;
            const royal = getRoyalTierMeta(item.cost);
            const frameSvgHtml = typeof window.generateChessFrameSVG === 'function'
                ? window.generateChessFrameSVG(item, { overlayOnly: false })
                : `<div class="store-frame-preview" style="width:48px; height:48px; border:3px solid ${item.border}; border-radius:50%; margin:10px auto;"></div>`;

            const statusBadge = trialInfo
                ? `<span class="emp-trial-pill">⏱ ${trialInfo.remainingLabel}</span>`
                : (equipped
                    ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                    : (owned ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${royal.label}</span>`));

            let actionHtml = '';
            if (equipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (owned) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('frames', '${item.id}')">Equip</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); purchaseV3Item('frames', '${item.id}', ${item.cost})">🪙 ${item.cost.toLocaleString()}</button>`;
            }

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card ${royal.cls} ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}`;
            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${isAdvSection ? 'Sovereign' : 'Crest'}</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage emp-frame-stage" onclick="openStoreItemPreviewModal('frames', '${item.id}')" title="Tap to preview frame">
                    ${frameSvgHtml}
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('frames', '${item.id}')" aria-label="Preview Frame">View</button>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${item.name}</div>
                    <div class="emp-card-sub">${item.subtitle || 'Winged Crest Frame'}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        };

        if (activeFilter === 'all' || activeFilter === 'normal') {
            normalFrames.forEach(item => renderFrameCard(item, false));
        }
        if (activeFilter === 'all' || activeFilter === 'advanced') {
            advancedFrames.forEach(item => renderFrameCard(item, true));
        }
        return;
    }

    // Dedicated Clean View for TITLES Category
    if (activeStoreCategory === 'titles') {
        const allTitles = (FtechSystem.catalog.titles && FtechSystem.catalog.titles.length >= 15)
            ? FtechSystem.catalog.titles
            : _defaultFtechFallback.catalog.titles;
        const normalTitles = allTitles.filter(t => t.titleCategory === 'normal' || (t.cost >= 100 && t.cost <= 1000));
        const advancedTitles = allTitles.filter(t => t.titleCategory === 'advanced' || t.cost >= 1500);
        const activeTitleFilter = window._activeTitlesTierFilter || 'all';
        const unlockedTitlesCount = allTitles.filter(t => t.id !== 'title_novice' && (acc.inventory && acc.inventory.includes(t.id))).length;

        const titleFilterHeader = document.createElement('div');
        titleFilterHeader.className = 'emp-section-bar';
        titleFilterHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">Player Titles</div>
                    <div class="emp-section-sub">${unlockedTitlesCount} of 20 titles unlocked • Tap box to preview</div>
                </div>
                ${acc.title && acc.title !== 'title_novice'
                    ? `<button type="button" class="emp-reset-btn" onclick="equipV3Item('titles', 'title_novice')">Reset Default</button>`
                    : `<span class="emp-count-pill">Default</span>`
                }
            </div>
            <div class="emp-filter-strip">
                <button type="button" class="emp-filter-pill ${activeTitleFilter === 'all' ? 'is-active' : ''}" onclick="setTitlesSectionFilter('all')">All (20)</button>
                <button type="button" class="emp-filter-pill ${activeTitleFilter === 'normal' ? 'is-active' : ''}" onclick="setTitlesSectionFilter('normal')">Tactical (10)</button>
                <button type="button" class="emp-filter-pill ${activeTitleFilter === 'advanced' ? 'is-active' : ''}" onclick="setTitlesSectionFilter('advanced')">Sovereign FX (10)</button>
            </div>
        `;
        scroller.appendChild(titleFilterHeader);

        const renderTitleCard = (item, isAdvSection) => {
            const trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(item.id) : null;
            const owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
            const equipped = (acc.title === item.id);
            const canAfford = (acc.coins || 0) >= item.cost;
            const royal = getRoyalTierMeta(item.cost);
            const bannerHtml = typeof window.generateChessTitleBannerHTML === 'function'
                ? window.generateChessTitleBannerHTML(item, { mode: 'store' })
                : `<div class="luxury-title-plaque">${item.name.toUpperCase()}</div>`;

            const statusBadge = trialInfo
                ? `<span class="emp-trial-pill">⏱ ${trialInfo.remainingLabel}</span>`
                : (equipped
                    ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                    : (owned ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${royal.label}</span>`));

            let actionHtml = '';
            if (equipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (owned) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('titles', '${item.id}')">Equip</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); purchaseV3Item('titles', '${item.id}', ${item.cost})">🪙 ${item.cost.toLocaleString()}</button>`;
            }

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card ${royal.cls} ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}`;
            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${isAdvSection ? 'Sovereign FX' : 'Tactical'}</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage emp-title-stage" onclick="openStoreItemPreviewModal('titles', '${item.id}')" title="Tap to preview title">
                    ${bannerHtml}
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('titles', '${item.id}')" aria-label="Preview Title">View</button>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${item.name}</div>
                    <div class="emp-card-sub">${item.subtitle || 'Animated Title Plaque'}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        };

        if (activeTitleFilter === 'all' || activeTitleFilter === 'normal') {
            normalTitles.forEach(item => renderTitleCard(item, false));
        }
        if (activeTitleFilter === 'all' || activeTitleFilter === 'advanced') {
            advancedTitles.forEach(item => renderTitleCard(item, true));
        }
        return;
    }

    // Dedicated Clean View for BOARDS Category (ZERO Auto-Rotation + Tap Box for Interactive 360° Drag)
    if (activeStoreCategory === 'boards') {
        const allBoards = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.boards) && FtechSystem.catalog.boards.some(b => b.id === 'board_3d_1'))
            ? FtechSystem.catalog.boards
            : _defaultFtechFallback.catalog.boards;
        const equippedBoardId = acc.equippedBoard || acc.board || 'board_default';
        const unlockedCustomCount = allBoards.filter(b => b.id !== 'board_default' && (acc.inventory && acc.inventory.includes(b.id))).length;

        const boardsHeader = document.createElement('div');
        boardsHeader.className = 'emp-section-bar';
        boardsHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">3D Royal Boards</div>
                    <div class="emp-section-sub">${unlockedCustomCount} of 8 unlocked • Tap board for 360° drag view</div>
                </div>
                ${equippedBoardId !== 'board_default'
                    ? `<button type="button" class="emp-reset-btn" onclick="equipV3Item('boards', 'board_default')">↺ Default Board</button>`
                    : `<span class="emp-count-pill">Default Active</span>`
                }
            </div>
        `;
        scroller.appendChild(boardsHeader);

        allBoards.forEach(item => {
            const trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(item.id) : null;
            const owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
            const equipped = (equippedBoardId === item.id);
            const canAfford = (acc.coins || 0) >= item.cost;
            const royal = getRoyalTierMeta(item.cost);

            const statusBadge = trialInfo
                ? `<span class="emp-trial-pill">⏱ ${trialInfo.remainingLabel}</span>`
                : (equipped
                    ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                    : (owned ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${royal.label}</span>`));

            let actionHtml = '';
            if (equipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (owned) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('boards', '${item.id}')">Equip</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); purchaseV3Item('boards', '${item.id}', ${item.cost})">🪙 ${item.cost.toLocaleString()}</button>`;
            }

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card ${royal.cls} ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}`;
            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${item.tier === 0 ? 'Classic' : `Tier ${item.tier}`}</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage emp-board-stage" onclick="openStoreItemPreviewModal('boards', '${item.id}')" title="Tap for 360° Board Preview">
                    <canvas class="board-3d-preview-canvas" width="210" height="148" data-board-id="${item.id}" data-board-tier="${item.tier || 0}"></canvas>
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('boards', '${item.id}')" aria-label="360 Board Preview">360°</button>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${item.name}</div>
                    <div class="emp-card-sub">${item.subtitle || '3D Architectural Board'}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        });

        requestAnimationFrame(() => startPawnPreviewLoop());
        return;
    }

    // Dedicated Visual-First View for SOUNDS Category (12 Rate-Wise Studio Sound Packs + Compact Audio Deck)
    if (activeStoreCategory === 'sounds') {
        const allSounds = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.sounds) && FtechSystem.catalog.sounds.length >= 8)
            ? FtechSystem.catalog.sounds
            : _defaultFtechFallback.catalog.sounds;
        const equippedSoundId = acc.sound || acc.equippedSound || 'sound_default';
        const equippedSoundObj = allSounds.find(s => s.id === equippedSoundId) || allSounds[0];

        const bgmEnabled = (typeof AudioManager !== 'undefined') ? (AudioManager.bgmEnabled !== false) : true;
        const bgmVolPct = (typeof AudioManager !== 'undefined') ? Math.round((AudioManager.bgmVolume ?? 0.78) * 100) : 78;
        const sfxEnabled = (typeof AudioManager !== 'undefined') ? (AudioManager.soundEnabled !== false) : true;
        const sfxVolPct = (typeof AudioManager !== 'undefined') ? Math.round((AudioManager.volume ?? 0.88) * 100) : 88;
        const uiClickEnabled = (typeof AudioManager !== 'undefined') ? (AudioManager.uiClickEnabled !== false) : true;

        const soundsStudioHeader = document.createElement('div');
        soundsStudioHeader.className = 'emp-section-bar emp-audio-deck';
        soundsStudioHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">Sound Packs</div>
                    <div class="emp-section-sub">Active: <strong style="color:#FFFFFF;">${equippedSoundObj?.name || 'Rosewood Classic'}</strong></div>
                </div>
                <div class="emp-audio-quick-pills">
                    <button type="button" class="emp-filter-pill ${bgmEnabled ? 'is-active' : ''}" onclick="toggleStoreBgmEnabled()">BGM</button>
                    <button type="button" class="emp-filter-pill ${sfxEnabled ? 'is-active' : ''}" onclick="toggleStoreSfxEnabled()">SFX</button>
                    <button type="button" class="emp-filter-pill ${uiClickEnabled ? 'is-active' : ''}" onclick="toggleStoreUiClickEnabled()">UI</button>
                </div>
            </div>
            <div class="emp-audio-sliders-row">
                <div class="emp-audio-slider-item">
                    <div class="emp-slider-label"><span>Music</span><strong id="store-bgm-vol-lbl">${bgmVolPct}%</strong></div>
                    <input type="range" class="pro-range" min="0" max="100" value="${bgmVolPct}" oninput="updateStoreBgmVolume(this.value)">
                </div>
                <div class="emp-audio-slider-item">
                    <div class="emp-slider-label"><span>SFX</span><strong id="store-sfx-vol-lbl">${sfxVolPct}%</strong></div>
                    <input type="range" class="pro-range" min="0" max="100" value="${sfxVolPct}" oninput="updateStoreSfxVolume(this.value)">
                </div>
            </div>
            <div class="emp-soundboard-strip">
                <button type="button" class="emp-sb-btn" onclick="playGameSound('move')">Move</button>
                <button type="button" class="emp-sb-btn" onclick="playGameSound('capture')">Capture</button>
                <button type="button" class="emp-sb-btn" onclick="playGameSound('check')">Check</button>
                <button type="button" class="emp-sb-btn is-accent" onclick="playGameSound('victory')">▶ Mate</button>
                <button type="button" class="emp-sb-btn" onclick="if(window.generateCustomStudioSoundPreview){const p=window.generateCustomStudioSoundPreview(); if(typeof showV3Toast==='function') showV3Toast('Studio Synth Preview');}" title="Audition generated studio pack">✦ Gen</button>
            </div>
        `;
        scroller.appendChild(soundsStudioHeader);

        const soundWaveProfiles = {
            'sound_default':          [24, 48, 34, 62, 44, 70, 38, 52, 28, 42, 32],
            'sound_marble_glass':     [18, 66, 26, 78, 30, 82, 24, 70, 20, 58, 22],
            'sound_arcade':           [52, 52, 24, 76, 76, 36, 68, 68, 28, 60, 40],
            'sound_metal_forge':      [36, 74, 64, 82, 56, 78, 66, 72, 44, 58, 38],
            'sound_orchestral':       [28, 44, 60, 74, 82, 76, 68, 58, 48, 38, 26],
            'sound_piano_grand':      [20, 42, 68, 54, 78, 62, 82, 50, 64, 38, 24],
            'sound_jade_zen':         [16, 32, 48, 56, 44, 34, 46, 54, 38, 26, 18],
            'sound_obsidian_thunder': [72, 82, 64, 44, 78, 84, 58, 40, 70, 56, 34],
            'sound_chrono_clock':     [62, 20, 62, 20, 74, 24, 62, 20, 68, 22, 54],
            'sound_celestial':        [22, 38, 56, 68, 80, 64, 74, 58, 44, 32, 20],
            'sound_cathedral_organ':  [44, 64, 78, 84, 82, 76, 80, 84, 72, 58, 40],
            'sound_sovereign_nova':   [34, 58, 76, 84, 68, 86, 72, 84, 66, 52, 36]
        };

        const playIconSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`;
        const mateIconSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>`;

        allSounds.forEach((item, sIdx) => {
            const owned = (item.cost === 0) || (acc.inventory && acc.inventory.includes(item.id));
            const equipped = (equippedSoundId === item.id);
            const canAfford = (acc.coins || 0) >= item.cost;
            const bars = soundWaveProfiles[item.id] || [26, 52, 38, 70, 48, 64, 34, 56, 40, 30, 22];
            const gradId = `waveGrad_${sIdx}`;

            const statusBadge = equipped
                ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                : (owned ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${item.rarity || 'Rare'}</span>`);

            let actionHtml = '';
            if (equipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (owned) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('sounds', '${item.id}')">Equip</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); purchaseV3Item('sounds', '${item.id}', ${item.cost})">🪙 ${item.cost.toLocaleString()}</button>`;
            }

            const waveBarsSvg = bars.map((h, idx) => {
                const x = 14 + idx * 14;
                const y = Math.round((86 - h) / 2);
                const opacity = equipped ? 0.95 : 0.72;
                return `<rect x="${x}" y="${y}" width="7" height="${h}" rx="3.5" fill="url(#${gradId})" opacity="${opacity}"/>`;
            }).join('');

            const qualityLabel = item.acousticBadge || (item.cost >= 7500 ? 'Q5 • ULTRA' : item.cost >= 2400 ? 'Q4 • MASTER' : item.cost >= 1000 ? 'Q3 • CONCERT' : item.cost >= 300 ? 'Q2 • HI-FI' : 'Q1 • STUDIO');

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card emp-sound-card ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}`;
            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${qualityLabel}</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage emp-sound-stage" onclick="openStoreItemPreviewModal('sounds', '${item.id}')" title="Tap for Sound Deck preview">
                    <svg class="emp-sound-wave-svg" viewBox="0 0 180 86" width="150" height="62" fill="none" aria-hidden="true">
                        <defs>
                            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stop-color="#FFFFFF"/>
                                <stop offset="100%" stop-color="#71717A"/>
                            </linearGradient>
                        </defs>
                        ${waveBarsSvg}
                    </svg>
                    <div class="emp-sound-preview-row">
                        <button type="button" class="emp-sound-mini-btn" onclick="event.stopPropagation(); if(window.previewMoveSound){window.previewMoveSound('${item.id}');}else{previewSoundPackInStore('${item.id}');}" aria-label="Preview Move Sound">${playIconSvg}<span>Move</span></button>
                        <button type="button" class="emp-sound-mini-btn is-mate-btn" onclick="event.stopPropagation(); if(window.previewCheckmateSound) window.previewCheckmateSound('${item.id}')" aria-label="Preview Check and Checkmate Sound">${mateIconSvg}<span>Mate</span></button>
                    </div>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${item.name}</div>
                    <div class="emp-card-sub">${item.subtitle || 'Move & Check audio pack'}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        });
        return;
    }

    // Dedicated Clean View for 6-PIECE 3D SKINS Category (Tap Box for 360° Preview, Only Price Button Buys)
    if (activeStoreCategory === 'skins') {
        const allSkins = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.skins) && FtechSystem.catalog.skins.length >= 6)
            ? FtechSystem.catalog.skins
            : _defaultFtechFallback.catalog.skins;
        const equippedSkinId = acc.equippedSkin || acc.skin || 'skin_default';

        const skinsHeader = document.createElement('div');
        skinsHeader.className = 'emp-section-bar';
        skinsHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">3D Royal Piece Skins</div>
                    <div class="emp-section-sub">Tap any 6-piece box for 360° drag inspection</div>
                </div>
                ${equippedSkinId !== 'skin_default'
                    ? `<button type="button" class="emp-reset-btn" onclick="equipV3Item('skins', 'skin_default')">↺ Default Skin</button>`
                    : `<span class="emp-count-pill">Default Active</span>`
                }
            </div>
        `;
        scroller.appendChild(skinsHeader);

        allSkins.forEach(item => {
            const trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(item.id) : null;
            const owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
            const equipped = (equippedSkinId === item.id);
            const canAfford = (acc.coins || 0) >= item.cost;
            const royal = getRoyalTierMeta(item.cost);

            const statusBadge = trialInfo
                ? `<span class="emp-trial-pill">⏱ ${trialInfo.remainingLabel}</span>`
                : (equipped
                    ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                    : (owned ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${royal.label}</span>`));

            let actionHtml = '';
            if (equipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (owned) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('skins', '${item.id}')">Equip Set</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); purchaseV3Item('skins', '${item.id}', ${item.cost})">🪙 ${item.cost.toLocaleString()}</button>`;
            }

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card emp-skin-wide-card ${royal.cls} ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}`;
            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${item.structureTier ? `Tier ${item.structureTier}` : 'Classic Set'}</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage emp-skin-stage" onclick="openStoreItemPreviewModal('skins', '${item.id}')" title="Tap for 360° 6-Piece Preview">
                    <canvas class="skin-line-3d-preview-canvas" width="380" height="106"
                        data-skin-id="${item.id}"
                        data-skin-tier="${item.structureTier || 0}"
                        data-skin-whex="${item.wHex || '#f5f0e6'}"
                        data-skin-bhex="${item.bHex || '#1e293b'}"
                        data-skin-trim="${item.trimHex || '#d4af37'}"
                        data-skin-glow="${item.glowHex || '#38bdf8'}"></canvas>
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('skins', '${item.id}')" aria-label="360 Skin Preview">360°</button>
                    <div class="skin-6piece-line-labels-row">
                        <span>Pawn</span><span>Knight</span><span>Bishop</span><span>Rook</span><span>Queen</span><span>King</span>
                    </div>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${item.id === 'skin_default' ? 'Default Arena Set' : item.name}</div>
                    <div class="emp-card-sub">${item.subtitle || 'Full 6-Piece 3D Set'}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        });
        requestAnimationFrame(() => startPawnPreviewLoop());
        return;
    }

    // Dedicated Clean View for PRESTIGE BADGES (THEMES) Category
    if (activeStoreCategory === 'themes') {
        const allBadges = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.themes) && FtechSystem.catalog.themes.length >= 10)
            ? FtechSystem.catalog.themes
            : _defaultFtechFallback.catalog.themes;
        const equippedThemeId = acc.theme || 'theme_default';
        const rankDetails = FtechSystem.getRankDetails(acc.rp || 0);

        const themesHeader = document.createElement('div');
        themesHeader.className = 'emp-section-bar';
        themesHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">Royal Prestige Crests</div>
                    <div class="emp-section-sub">Displayed above your avatar • Tap box to preview</div>
                </div>
                ${equippedThemeId !== 'theme_default'
                    ? `<button type="button" class="emp-reset-btn" onclick="equipV3Item('themes', 'theme_default')">Remove Badge</button>`
                    : `<span class="emp-count-pill">Default</span>`
                }
            </div>
        `;
        scroller.appendChild(themesHeader);

        allBadges.forEach(item => {
            const trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(item.id) : null;
            const owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
            const equipped = (equippedThemeId === item.id);
            const canAfford = (acc.coins || 0) >= item.cost;
            const royal = getRoyalTierMeta(item.cost);
            const badgeSvg = item.id === 'theme_default'
                ? ''
                : window.generateProfilePrestigeBadgeSVG(item.id, { size: 52 });
            const miniLogoSvg = generateHudRankCoinSVG(rankDetails.rankId || 'pawn');

            const statusBadge = trialInfo
                ? `<span class="emp-trial-pill">⏱ ${trialInfo.remainingLabel}</span>`
                : (equipped
                    ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                    : (owned ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${royal.label}</span>`));

            let actionHtml = '';
            if (equipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (owned) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('themes', '${item.id}')">Equip</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); purchaseV3Item('themes', '${item.id}', ${item.cost})">🪙 ${item.cost.toLocaleString()}</button>`;
            }

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card ${royal.cls} ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}`;
            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${item.badgeTier ? `Crest ${item.badgeTier}` : 'Classic'}</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage emp-prestige-stage" onclick="openStoreItemPreviewModal('themes', '${item.id}')" title="Tap to preview crest">
                    <div class="prestige-batch-top-slot">${badgeSvg || '<span class="emp-none-label">None</span>'}</div>
                    <div class="prestige-batch-avatar-circle" style="border-color:rgba(255,255,255,0.28);">
                        ${miniLogoSvg}
                    </div>
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('themes', '${item.id}')" aria-label="Preview Crest">View</button>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${item.name}</div>
                    <div class="emp-card-sub">${item.subtitle || 'Avatar Crown Crest'}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        });
        return;
    }

    // Dedicated Clean View for MATCH EMOJIS Category
    if (activeStoreCategory === 'emotes') {
        const allEmojis = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.emotes) && FtechSystem.catalog.emotes.length >= 6)
            ? FtechSystem.catalog.emotes
            : _defaultFtechFallback.catalog.emotes;
        const equippedList = Array.isArray(acc.equippedEmotes) ? acc.equippedEmotes : ['emote_gg'];
        const unlockedEmojiCount = allEmojis.filter(e => e.cost === 0 || (acc.inventory && acc.inventory.includes(e.id))).length;

        const emojiHeader = document.createElement('div');
        emojiHeader.className = 'emp-section-bar';
        emojiHeader.innerHTML = `
            <div class="emp-section-bar-top">
                <div>
                    <div class="emp-section-heading">Match Reactions</div>
                    <div class="emp-section-sub">${unlockedEmojiCount} of ${allEmojis.length} unlocked • Tap box to preview</div>
                </div>
            </div>
        `;
        scroller.appendChild(emojiHeader);

        allEmojis.forEach(item => {
            const owned = (item.cost === 0) || (acc.inventory && acc.inventory.includes(item.id));
            const equipped = equippedList.includes(item.id);
            const canAfford = (acc.coins || 0) >= item.cost;
            const royal = getRoyalTierMeta(item.cost);
            const cleanSub = String(item.subtitle || 'In-Match Chat Reaction').replace(/Emote/gi, 'Reaction');

            const statusBadge = equipped
                ? `<span class="emp-status-pill is-equipped">Equipped</span>`
                : (owned ? `<span class="emp-status-pill is-owned">Owned</span>` : `<span class="emp-status-pill">${royal.label}</span>`);

            let actionHtml = '';
            if (equipped) {
                actionHtml = `<span class="emp-cta-equipped">✓ Equipped</span>`;
            } else if (owned) {
                actionHtml = `<button type="button" class="emp-cta-btn is-equip" onclick="event.stopPropagation(); equipV3Item('emotes', '${item.id}')">Equip</button>`;
            } else {
                actionHtml = `<button type="button" class="emp-cta-btn is-buy ${canAfford ? '' : 'is-locked'}" onclick="event.stopPropagation(); purchaseV3Item('emotes', '${item.id}', ${item.cost})">🪙 ${item.cost.toLocaleString()}</button>`;
            }

            const card = document.createElement('div');
            card.className = `store-item emp-pro-card ${royal.cls} ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}`;
            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">Reaction</span>
                    ${statusBadge}
                </div>
                <div class="emp-visual-stage emp-emoji-stage" onclick="openStoreItemPreviewModal('emotes', '${item.id}')" title="Tap to preview reaction">
                    <div class="emoji-medallion-orb">
                        <span class="emoji-medallion-glyph">${item.icon || '😎'}</span>
                    </div>
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('emotes', '${item.id}')" aria-label="Preview Reaction">View</button>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${item.name}</div>
                    <div class="emp-card-sub">${cleanSub}</div>
                </div>
                <div class="emp-card-footer">${actionHtml}</div>
            `;
            scroller.appendChild(card);
        });
        return;
    }

    const items = FtechSystem.catalog[activeStoreCategory] || [];

    items.forEach(item => {
        const trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(item.id) : null;
        const owned = (item.cost === 0) || !!trialInfo || acc.inventory.includes(item.id);
        let equipped = false;

        if (activeStoreCategory === 'avatars') equipped = (acc.avatar === item.id);
        if (activeStoreCategory === 'frames') equipped = (acc.frame === item.id);
        if (activeStoreCategory === 'titles') equipped = (acc.title === item.id);
        if (activeStoreCategory === 'themes') equipped = (acc.theme === item.id);
        if (activeStoreCategory === 'skins') equipped = (acc.skin === item.id || acc.equippedSkin === item.id);
        if (activeStoreCategory === 'sounds') equipped = (acc.sound === item.id);
        if (activeStoreCategory === 'emotes') equipped = (acc.equippedEmotes && acc.equippedEmotes.includes(item.id));

        const rColor = rarityColors[item.rarity || 'Common'] || '#E4E4E7';

        const card = document.createElement('div');
        const isPieceAvatarHubCard = (activeStoreCategory === 'avatars' && item.id && item.id.startsWith('avatar_'));
        card.className = 'store-item emp-pro-card ' + (equipped ? 'is-equipped ' : (owned ? 'is-owned ' : '')) + (isPieceAvatarHubCard ? 'pawn-avatar-hub-card' : '');

        if (isPieceAvatarHubCard) {
            const pKey = _resolvePieceTypeFromAvatarId(item.pieceType || item.id);
            const pMeta = PIECE_META_BY_TYPE[pKey] || PIECE_META_BY_TYPE.pawn;
            const pieceModels = getPieceModelsList(pKey);
            const equippedModelId = (acc.equippedPieceModels && acc.equippedPieceModels[pKey]) || `${pKey}_model_default`;
            const equippedObj = pieceModels.find(m => m.id === equippedModelId) || pieceModels[0];
            const unlockedCount = pieceModels.filter(m => m.cost === 0 || acc.unlockedPieceModels.includes(m.id) || (acc.inventory && acc.inventory.includes(m.id))).length;
            const hasCustomClaimed = unlockedCount > 1 || (equippedObj.tier && equippedObj.tier > 0);
            if (hasCustomClaimed) card.classList.add('is-equipped');

            const topBadgeHtml = trialInfo
                ? `<span class="emp-trial-pill">⏱ ${trialInfo.remainingLabel}</span>`
                : `<span class="emp-status-pill ${hasCustomClaimed ? 'is-equipped' : 'is-owned'}">${unlockedCount}/6 Owned</span>`;

            card.innerHTML = `
                <div class="emp-card-meta">
                    <span class="emp-tier-tag">${pMeta.title}</span>
                    ${topBadgeHtml}
                </div>
                <div class="emp-visual-stage" onclick="openStoreItemPreviewModal('avatars', '${item.id}')" title="Tap for 360° Preview">
                    <canvas class="pawn-3d-preview-canvas" width="152" height="152" data-piece-type="${pKey}" data-pawn-tier="${equippedObj.tier || 0}"></canvas>
                    <button type="button" class="emp-stage-inspect-chip" onclick="event.stopPropagation(); openStoreItemPreviewModal('avatars', '${item.id}')" aria-label="360 Preview">360°</button>
                </div>
                <div class="emp-card-body">
                    <div class="emp-card-title">${pMeta.title} Models</div>
                    <div class="emp-card-sub">Active: ${equippedObj.name}</div>
                </div>
                <div class="emp-card-footer">
                    <button type="button" class="emp-cta-btn is-buy" onclick="openPieceModelsSubView('${pKey}', event)">Customize ▸</button>
                </div>
            `;
            scroller.appendChild(card);
            return;
        }

        let visualHtml = '';
        if (activeStoreCategory === 'avatars') {
            visualHtml = `<div class="luxury-store-visual">${item.icon}</div>`;
        } else if (activeStoreCategory === 'titles') {
            visualHtml = typeof window.generateChessTitleBannerHTML === 'function'
                ? window.generateChessTitleBannerHTML(item, { mode: 'store' })
                : `<div class="luxury-title-plaque">${item.name.toUpperCase()}</div>`;
        } else if (activeStoreCategory === 'themes') {
            visualHtml = `<div class="luxury-store-visual" style="color:${rColor}">⚜️</div>`;
        } else if (activeStoreCategory === 'sounds') {
            visualHtml = `<div class="luxury-store-visual" style="color:${rColor}">������</div>`;
        } else if (activeStoreCategory === 'emotes') {
            visualHtml = `<div class="luxury-store-visual">${item.icon || '💬'}</div>`;
        } else {
            visualHtml = `<div class="luxury-store-visual" style="color:#FFFFFF;">♞</div>`;
        }

        let actionBtnHtml = '';
        if (equipped) {
            actionBtnHtml = `<span class="luxury-equipped-pill">✓ CLAIMED &amp; EQUIPPED</span>`;
        } else if (owned) {
            actionBtnHtml = `<button class="btn btn-outline is-claimed-equip-btn" onclick="equipV3Item('${activeStoreCategory}', '${item.id}')" style="font-size:9px; padding:7px 0; width:100%;">✓ CLAIMED • TAP TO EQUIP</button>`;
        } else {
            actionBtnHtml = `<button class="btn btn-primary" onclick="purchaseV3Item('${activeStoreCategory}', '${item.id}', ${item.cost})" style="font-size:9.5px; padding:7px 0; width:100%;">CLAIM • 🪙 ${item.cost.toLocaleString()}</button>`;
        }

        const soundPreviewBtnHtml = activeStoreCategory === 'sounds'
            ? `<button type="button" class="btn btn-outline" onclick="previewSoundPackInStore('${item.id}')" style="font-size:8.5px; padding:5px 0; width:100%; margin-bottom:5px;">🔊 TEST CHESS SOUND FX</button>`
            : '';

        const genericClaimBadge = equipped
            ? `<span class="store-claimed-status-badge is-active-equip">✓ EQUIPPED</span>`
            : (owned ? `<span class="store-claimed-status-badge">✓ CLAIMED</span>` : `<span class="luxury-rarity-tag" style="color:${rColor}; position:static;">${item.rarity || 'Common'}</span>`);

        card.innerHTML = `
            <div class="pawn-card-top-meta" style="width:100%; margin-bottom:4px;">
                <span class="pawn-poly-badge" style="border-color:${rColor}; color:${rColor};">${(item.rarity || 'Common').toUpperCase()}</span>
                ${genericClaimBadge}
            </div>
            <div style="margin-top:4px;">
                ${visualHtml}
                <div class="luxury-store-item-name">${item.name}</div>
                ${item.subtitle ? `<div class="pawn-model-subtitle" style="margin-top:3px;">${item.subtitle}</div>` : ''}
            </div>
            <div style="margin-top:8px; width:100%;">
                ${soundPreviewBtnHtml}
                ${actionBtnHtml}
            </div>
        `;

        scroller.appendChild(card);
    });

    if (activeStoreCategory === 'avatars') {
        requestAnimationFrame(() => startPawnPreviewLoop());
    }
}

function setFramesSectionFilter(filterKey) {
    window._activeFramesTierFilter = filterKey || 'all';
    renderStoreGrid();
}
window.setFramesSectionFilter = setFramesSectionFilter;

function setTitlesSectionFilter(filterKey) {
    window._activeTitlesTierFilter = filterKey || 'all';
    renderStoreGrid();
}
window.setTitlesSectionFilter = setTitlesSectionFilter;

function previewSoundPackInStore(soundId) {
    if (typeof window.previewChessSoundPack === 'function') {
        window.previewChessSoundPack(soundId);
    } else if (typeof window.playGameSound === 'function') {
        window.playGameSound('move', soundId);
    }
    showToast(`🔊 PREVIEWING ${String(soundId || 'sound_default').replace('sound_', '').toUpperCase()} CHESS AUDIO PACK`);
}
window.previewSoundPackInStore = previewSoundPackInStore;

function toggleStoreBgmEnabled() {
    if (typeof AudioManager !== 'undefined') {
        AudioManager.setBgmEnabled(!AudioManager.bgmEnabled);
        showToast(AudioManager.bgmEnabled ? "🎵 BACKGROUND MUSIC ENABLED!" : "🔇 BACKGROUND MUSIC MUTED");
        renderStoreGrid();
    }
}
window.toggleStoreBgmEnabled = toggleStoreBgmEnabled;

function updateStoreBgmVolume(pctVal) {
    const lbl = document.getElementById('store-bgm-vol-lbl');
    if (lbl) lbl.textContent = `${pctVal}%`;
    if (typeof AudioManager !== 'undefined') {
        AudioManager.setBgmVolume(Number(pctVal) / 100);
    }
}
window.updateStoreBgmVolume = updateStoreBgmVolume;

function changeStoreBgmMode(modeKey) {
    if (typeof AudioManager !== 'undefined') {
        AudioManager.setBgmMode(modeKey);
        showToast(`🎼 BACKGROUND MUSIC SET TO: ${modeKey === 'auto' ? 'AUTO SCENE-ADAPTIVE' : modeKey.toUpperCase()}`);
        renderStoreGrid();
    }
}
window.changeStoreBgmMode = changeStoreBgmMode;

function toggleStoreSfxEnabled() {
    if (typeof AudioManager !== 'undefined') {
        AudioManager.soundEnabled = !AudioManager.soundEnabled;
        AudioManager.savePreferences();
        if (AudioManager.soundEnabled) AudioManager._synthesize('select');
        showToast(AudioManager.soundEnabled ? "🔊 CHESS SOUND EFFECTS ENABLED!" : "🔇 CHESS SOUND EFFECTS MUTED");
        renderStoreGrid();
    }
}
window.toggleStoreSfxEnabled = toggleStoreSfxEnabled;

function updateStoreSfxVolume(pctVal) {
    const lbl = document.getElementById('store-sfx-vol-lbl');
    if (lbl) lbl.textContent = `${pctVal}%`;
    if (typeof AudioManager !== 'undefined') {
        AudioManager.setVolume(Number(pctVal) / 100);
    }
}
window.updateStoreSfxVolume = updateStoreSfxVolume;

function toggleStoreUiClickEnabled() {
    if (typeof AudioManager !== 'undefined') {
        AudioManager.uiClickEnabled = !AudioManager.uiClickEnabled;
        AudioManager.savePreferences();
        if (AudioManager.uiClickEnabled) AudioManager._synthesize('ui_click');
        renderStoreGrid();
    }
}
window.toggleStoreUiClickEnabled = toggleStoreUiClickEnabled;

function equipPiece3DModel(pieceType, modelId) {
    const acc = FtechSystem.account;
    ensureAccountPieceModelsState(acc);
    const pKey = _resolvePieceTypeFromAvatarId(pieceType);
    const models = getPieceModelsList(pKey);
    const model = models.find(m => m.id === modelId) || models[0];
    if (!model) return;

    acc.equippedPieceModels[pKey] = model.id;
    if (pKey === 'pawn') {
        acc.equippedPawnModel = model.id;
    }
    const avatarId = (PIECE_META_BY_TYPE[pKey] && PIECE_META_BY_TYPE[pKey].avatarId) || 'avatar_pawn';
    acc.avatar = avatarId;
    if (Array.isArray(acc.inventory) && !acc.inventory.includes(avatarId)) {
        acc.inventory.push(avatarId);
    }

    if (typeof FtechSystem.saveData === 'function') {
        FtechSystem.saveData();
    }
    if (typeof window.refreshAll3DBoardPieces === 'function') {
        window.refreshAll3DBoardPieces();
    } else if (typeof window.refreshAll3DBoardPawns === 'function') {
        window.refreshAll3DBoardPawns();
    }
    showToast(`${model.name.toUpperCase()} EQUIPPED FOR ${pKey.toUpperCase()} ACROSS 3D & 3D MAX!`);
    renderStoreGrid();
    syncLobbyHUD();
}
window.equipPiece3DModel = equipPiece3DModel;

function equipPawn3DModel(modelId) {
    equipPiece3DModel('pawn', modelId);
}
window.equipPawn3DModel = equipPawn3DModel;

function claimPiece3DModel(pieceType, modelId, cost) {
    const acc = FtechSystem.account;
    ensureAccountPieceModelsState(acc);
    const pKey = _resolvePieceTypeFromAvatarId(pieceType);
    const models = getPieceModelsList(pKey);
    const model = models.find(m => m.id === modelId);
    if (!model) return;

    const price = typeof cost === 'number' ? cost : (model.cost || 0);
    if ((acc.coins || 0) < price) {
        showToast(`NEED 🪙 ${price.toLocaleString()} COINS TO CLAIM ${model.name.toUpperCase()}! (YOU HAVE 🪙 ${(acc.coins || 0).toLocaleString()})`);
        return;
    }

    if (typeof FtechSystem.purchaseItem === 'function') {
        FtechSystem.purchaseItem('pieceModels', model.id, price);
    } else {
        acc.coins -= price;
    }

    if (!acc.unlockedPieceModels.includes(model.id)) acc.unlockedPieceModels.push(model.id);
    if (pKey === 'pawn' && !acc.unlockedPawnModels.includes(model.id)) acc.unlockedPawnModels.push(model.id);
    if (Array.isArray(acc.inventory) && !acc.inventory.includes(model.id)) acc.inventory.push(model.id);

    const tierKey = model.tier > 0 ? ('tier_' + model.tier) : 'default';
    if (!acc.unlockedPieceSetTiers.includes(tierKey)) acc.unlockedPieceSetTiers.push(tierKey);

    acc.equippedPieceModels[pKey] = model.id;
    if (pKey === 'pawn') {
        acc.equippedPawnModel = model.id;
    }
    const avatarId = (PIECE_META_BY_TYPE[pKey] && PIECE_META_BY_TYPE[pKey].avatarId) || 'avatar_pawn';
    acc.avatar = avatarId;
    if (Array.isArray(acc.inventory) && !acc.inventory.includes(avatarId)) {
        acc.inventory.push(avatarId);
    }

    if (typeof FtechSystem.saveData === 'function') {
        FtechSystem.saveData();
    }
    if (typeof window.refreshAll3DBoardPieces === 'function') {
        window.refreshAll3DBoardPieces();
    } else if (typeof window.refreshAll3DBoardPawns === 'function') {
        window.refreshAll3DBoardPawns();
    }
    const polyBadgeText = model.polyBadge || model.polyLabel || `TIER ${model.tier}`;
    renderStoreGrid();
    syncLobbyHUD();
    if (window.FtechRewardModalController) {
        window.FtechRewardModalController.presentRewardClaim({
            claimKey: `piece_model_${model.id}`,
            category: 'ROYAL 3D SCULPTURE UNLOCKED',
            title: model.name.toUpperCase(),
            subtitle: `${polyBadgeText} • Equipped Across 3D & 3D Max`,
            emblemType: pKey,
            rewards: [
                { type: 'regalia', amount: 1, label: model.name, icon: pKey },
                { type: 'status', amountText: 'EQUIPPED', label: `${pKey.toUpperCase()} ARENA MODEL`, icon: 'king' }
            ]
        });
    }
}
window.claimPiece3DModel = claimPiece3DModel;

function claimPawn3DModel(modelId, cost) {
    claimPiece3DModel('pawn', modelId, cost);
}
window.claimPawn3DModel = claimPawn3DModel;

// Shared Offscreen Three.js 3D Piece Preview Renderer for Emporium Cards (Supports All 6 Pieces × 6 Tiers = 36 Models)
let _pawnPreviewRafId = null;
let _pawnPreviewRenderer = null;
let _pawnPreviewCamera = null;
let _pawnPreviewScenesByKey = {};

let _pawnPreviewEnvTexture = null;

function ensurePawnPreviewContext() {
    if (typeof THREE === 'undefined') return false;
    if (!_pawnPreviewRenderer) {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = 180;
        offCanvas.height = 180;
        _pawnPreviewRenderer = new THREE.WebGLRenderer({
            canvas: offCanvas,
            alpha: true,
            antialias: true
        });
        _pawnPreviewRenderer.setSize(180, 180, false);
        _pawnPreviewRenderer.setClearColor(0x000000, 0);
        if (THREE.SRGBColorSpace) {
            _pawnPreviewRenderer.outputColorSpace = THREE.SRGBColorSpace;
        }
        if (THREE.ACESFilmicToneMapping !== undefined) {
            _pawnPreviewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
            _pawnPreviewRenderer.toneMappingExposure = 1.08;
        }
        if (typeof FtechGraphicsEngine !== 'undefined' && FtechGraphicsEngine.registerRenderer) {
            FtechGraphicsEngine.registerRenderer('pawn_preview', _pawnPreviewRenderer, 'preview');
        }

        // Generate a zero-dependency procedural 3D Studio Softbox Environment Map for metallic 24K Gold & Obsidian reflections
        if (typeof THREE.PMREMGenerator === 'function' && !_pawnPreviewEnvTexture) {
            try {
                const pmrem = new THREE.PMREMGenerator(_pawnPreviewRenderer);
                const envScene = new THREE.Scene();
                envScene.background = new THREE.Color(0x0b0a10);

                const topBox = new THREE.Mesh(
                    new THREE.PlaneGeometry(10, 10),
                    new THREE.MeshBasicMaterial({ color: 0xfff0c2, side: THREE.DoubleSide })
                );
                topBox.position.set(0, 5, 0);
                topBox.rotation.x = Math.PI / 2;
                envScene.add(topBox);

                const warmKeyBox = new THREE.Mesh(
                    new THREE.PlaneGeometry(8, 8),
                    new THREE.MeshBasicMaterial({ color: 0xffd54f, side: THREE.DoubleSide })
                );
                warmKeyBox.position.set(4.5, 2.2, 4.0);
                warmKeyBox.lookAt(0, 0.8, 0);
                envScene.add(warmKeyBox);

                const coolRimBox = new THREE.Mesh(
                    new THREE.PlaneGeometry(8, 8),
                    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
                );
                coolRimBox.position.set(-4.5, 2.5, -3.5);
                coolRimBox.lookAt(0, 0.8, 0);
                envScene.add(coolRimBox);

                _pawnPreviewEnvTexture = pmrem.fromScene(envScene, 0.04).texture;
                pmrem.dispose();
            } catch (e) {
                _pawnPreviewEnvTexture = null;
            }
        }
    }
    if (!_pawnPreviewCamera) {
        _pawnPreviewCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
        _pawnPreviewCamera.position.set(0, 1.48, 3.65);
        _pawnPreviewCamera.lookAt(0, 0.82, 0);
    }
    return true;
}

function _resolveRankOrPieceKeyFor3D(rawType) {
    const raw = String(rawType || 'pawn').toLowerCase().replace(/^avatar_/, '').trim();
    if (raw.includes('legend')) return 'legend';
    if (raw.includes('grandmaster') || raw === 'gm') return 'grandmaster';
    if (raw.includes('king')) return 'king';
    if (raw.includes('queen')) return 'queen';
    if (raw.includes('rook')) return 'rook';
    if (raw.includes('bishop')) return 'bishop';
    if (raw.includes('knight')) return 'knight';
    return 'pawn';
}

function getPiecePreviewSceneForTypeAndTier(pieceType, tier) {
    ensurePawnPreviewContext();
    const pKey = _resolveRankOrPieceKeyFor3D(pieceType || 'pawn');
    const t = Math.max(0, Math.min(5, Number(tier) || 0));
    const cacheKey = `${pKey}_${t}`;
    if (_pawnPreviewScenesByKey[cacheKey]) return _pawnPreviewScenesByKey[cacheKey];

    const scene = new THREE.Scene();
    if (_pawnPreviewEnvTexture) {
        scene.environment = _pawnPreviewEnvTexture;
    }

    const amb = new THREE.AmbientLight(0xfff4d6, 0.72);
    scene.add(amb);

    const keyLight = new THREE.DirectionalLight(0xfff0c2, 2.35);
    keyLight.position.set(3.2, 5.4, 4.2);
    scene.add(keyLight);

    const rimColor = pKey === 'legend' ? 0x00f0ff : (pKey === 'grandmaster' ? 0xff4d6d : 0x60a5fa);
    const rimLight = new THREE.DirectionalLight(rimColor, 1.65);
    rimLight.position.set(-3.6, 3.2, -3.0);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xffd54f, 1.45, 10);
    fillLight.position.set(0, 0.7, 2.8);
    scene.add(fillLight);

    const holder = new THREE.Group();
    scene.add(holder);

    // Sculpted 24K Gold & Obsidian Turntable Pedestal Disk
    const pedDisk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.76, 0.08, 64),
        new THREE.MeshStandardMaterial({ color: 0x121018, metalness: 0.90, roughness: 0.16 })
    );
    pedDisk.position.y = 0.04;
    holder.add(pedDisk);

    const pedRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.70, 0.025, 20, 72),
        new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.96, roughness: 0.12, emissive: 0x3d2800, emissiveIntensity: 0.25 })
    );
    pedRim.rotation.x = Math.PI / 2;
    pedRim.position.y = 0.08;
    holder.add(pedRim);

    if (t >= 2) {
        const outerPedRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.76, 0.016, 16, 72),
            new THREE.MeshStandardMaterial({ color: 0xffe57f, metalness: 0.98, roughness: 0.10 })
        );
        outerPedRing.rotation.x = Math.PI / 2;
        outerPedRing.position.y = 0.04;
        holder.add(outerPedRing);
    }

    if (typeof window.buildCustomHighPolyPiece3D === 'function') {
        const customPiece = window.buildCustomHighPolyPiece3D(pKey, t, {
            color: 'w',
            isWhite: true,
            mode: 'preview'
        });
        if (customPiece) {
            const scaleByPiece = {
                pawn: 1.16,
                knight: 1.12,
                rook: 1.08,
                bishop: 1.00,
                queen: 0.96,
                king: 0.90,
                grandmaster: 0.85,
                legend: 0.81
            };
            const sc = scaleByPiece[pKey] || 1.02;
            customPiece.scale.set(sc, sc, sc);
            customPiece.position.y = 0.08;
            holder.add(customPiece);
        }
    } else if (typeof window.buildCustomHighPolyPawn3D === 'function') {
        const customPawn = window.buildCustomHighPolyPawn3D(t, {
            isWhite: true,
            mode: 'preview'
        });
        if (customPawn) {
            customPawn.scale.set(1.16, 1.16, 1.16);
            customPawn.position.y = 0.08;
            holder.add(customPawn);
        }
    }

    _pawnPreviewScenesByKey[cacheKey] = { scene, holder };
    return _pawnPreviewScenesByKey[cacheKey];
}

let _boardPreviewCamera = null;
let _boardPreviewScenesById = {};

function getBoardPreviewSceneForId(boardId) {
    const bId = boardId || 'board_default';
    if (_boardPreviewScenesById[bId]) return _boardPreviewScenesById[bId];

    if (!_boardPreviewCamera) {
        _boardPreviewCamera = new THREE.PerspectiveCamera(36, 210 / 156, 0.1, 50);
        _boardPreviewCamera.position.set(0, 2.25, 2.85);
        _boardPreviewCamera.lookAt(0, -0.05, 0);
    }

    const scene = new THREE.Scene();
    const amb = new THREE.AmbientLight(0xffffff, 1.08);
    scene.add(amb);

    const keyLight = new THREE.DirectionalLight(0xfff4d4, 2.45);
    keyLight.position.set(3.5, 5.8, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x84ffff, 1.50);
    rimLight.position.set(-3.6, 3.8, -3.2);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xffd54f, 1.4, 12);
    fillLight.position.set(0, 1.4, 2.8);
    scene.add(fillLight);

    const holder = new THREE.Group();
    // Tilt slightly toward viewer so all 64 squares + 4 corner crown towers + side jewels are clearly visible
    holder.rotation.x = 0.14;
    scene.add(holder);

    if (typeof window.buildFull3DBoardPreviewSceneGroup === 'function') {
        const boardMeshGroup = window.buildFull3DBoardPreviewSceneGroup(bId);
        holder.add(boardMeshGroup);
    }

    _boardPreviewScenesById[bId] = { scene, holder };
    return _boardPreviewScenesById[bId];
}

function stopPawnPreviewLoop() {
    if (_pawnPreviewRafId) {
        cancelAnimationFrame(_pawnPreviewRafId);
        _pawnPreviewRafId = null;
    }
}

let _skinLinePreviewCamera = null;
let _skinLinePreviewScenesByKey = {};

function getSkinLinePreviewSceneForCanvas(cv) {
    if (!cv || typeof THREE === 'undefined') return null;
    const skinId = cv.getAttribute('data-skin-id') || 'skin_default';
    const tier = Number(cv.getAttribute('data-skin-tier') || 0);
    const wHex = cv.getAttribute('data-skin-whex') || '#f5f0e6';
    const trimHex = cv.getAttribute('data-skin-trim') || '#d4af37';
    const glowHex = cv.getAttribute('data-skin-glow') || '#38bdf8';
    const cacheKey = `${skinId}_t${tier}_${wHex}_${trimHex}_${glowHex}`;
    if (_skinLinePreviewScenesByKey[cacheKey]) return _skinLinePreviewScenesByKey[cacheKey];

    if (!_skinLinePreviewCamera) {
        _skinLinePreviewCamera = new THREE.PerspectiveCamera(26, 380 / 106, 0.1, 60);
        _skinLinePreviewCamera.position.set(0, 1.38, 6.95);
        _skinLinePreviewCamera.lookAt(0, 0.56, 0);
    }

    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.25));

    const keyLight = new THREE.DirectionalLight(0xfff6d6, 2.8);
    keyLight.position.set(4.5, 6.5, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(glowHex), 1.85);
    rimLight.position.set(-4.5, 4.0, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(new THREE.Color(trimHex), 1.65, 16);
    fillLight.position.set(0, 1.6, 4.2);
    scene.add(fillLight);

    // UNIFORM ROYAL 3D MATERIALS ACROSS ALL 6 PIECES IN THE LINEUP
    const bodyColor = new THREE.Color(wHex);
    const trimColor = new THREE.Color(trimHex);
    const glowColor = new THREE.Color(glowHex);

    const uniformBodyMat = new THREE.MeshStandardMaterial({
        color: bodyColor,
        roughness: 0.18,
        metalness: 0.62,
        emissive: bodyColor,
        emissiveIntensity: 0.08
    });
    const uniformTrimMat = new THREE.MeshStandardMaterial({
        color: trimColor,
        roughness: 0.14,
        metalness: 0.94,
        emissive: trimColor,
        emissiveIntensity: 0.24
    });
    const uniformGemMat = new THREE.MeshStandardMaterial({
        color: glowColor,
        roughness: 0.08,
        metalness: 0.30,
        emissive: glowColor,
        emissiveIntensity: 0.78
    });
    const uniformVelvetMat = new THREE.MeshStandardMaterial({
        color: trimColor.clone().multiplyScalar(0.55),
        roughness: 0.32,
        metalness: 0.45
    });

    const holder = new THREE.Group();
    scene.add(holder);

    // Royal Horizontal Pedestal Bar connecting all 6 pieces in one line
    const railBar = new THREE.Mesh(
        new THREE.BoxGeometry(6.5, 0.08, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.22 })
    );
    railBar.position.set(0, 0.02, 0);
    holder.add(railBar);

    const railTrim = new THREE.Mesh(
        new THREE.BoxGeometry(6.56, 0.03, 0.76),
        uniformTrimMat
    );
    railTrim.position.set(0, 0.065, 0);
    holder.add(railTrim);

    const pieceOrder = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
    const xPositions = [-2.55, -1.53, -0.51, 0.51, 1.53, 2.55];
    const scaleByPiece = {
        pawn: 0.95,
        knight: 0.92,
        bishop: 0.88,
        rook: 0.90,
        queen: 0.84,
        king: 0.80
    };

    const turntables = [];
    pieceOrder.forEach((pKey, idx) => {
        const slotGroup = new THREE.Group();
        slotGroup.position.set(xPositions[idx], 0.07, 0);

        const pedRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.36, 0.018, 14, 48),
            uniformTrimMat
        );
        pedRing.rotation.x = Math.PI / 2;
        pedRing.position.y = 0.01;
        slotGroup.add(pedRing);

        if (typeof window.buildCustomHighPolyPiece3D === 'function') {
            const mesh = window.buildCustomHighPolyPiece3D(pKey, tier, {
                color: 'w',
                isWhite: true,
                mode: 'preview',
                bodyMat: uniformBodyMat,
                trimMat: uniformTrimMat,
                gemMat: uniformGemMat,
                velvetMat: uniformVelvetMat
            });
            if (mesh) {
                const sc = scaleByPiece[pKey] || 0.88;
                mesh.scale.set(sc, sc, sc);
                slotGroup.add(mesh);
            }
        }
        holder.add(slotGroup);
        turntables.push(slotGroup);
    });

    _skinLinePreviewScenesByKey[cacheKey] = { scene, holder, turntables };
    return _skinLinePreviewScenesByKey[cacheKey];
}

function attachInteractive360Orbit(canvas, defaults = {}) {
    if (!canvas || canvas._orbit360Bound) return canvas ? canvas._orbit360 : null;
    const initYaw = typeof defaults.yaw === 'number' ? defaults.yaw : 0.56;
    const initPitch = typeof defaults.pitch === 'number' ? defaults.pitch : 0.08;
    const minPitch = typeof defaults.minPitch === 'number' ? defaults.minPitch : -0.42;
    const maxPitch = typeof defaults.maxPitch === 'number' ? defaults.maxPitch : 0.58;

    const state = {
        yaw: initYaw,
        pitch: initPitch,
        targetYaw: initYaw,
        targetPitch: initPitch,
        initYaw,
        initPitch,
        minPitch,
        maxPitch,
        isDragging: false,
        pointerId: null,
        lastX: 0,
        lastY: 0
    };
    canvas._orbit360 = state;
    canvas._orbit360Bound = true;
    canvas.style.pointerEvents = 'auto';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.setAttribute('data-orbit-yaw', state.yaw.toFixed(3));
    canvas.setAttribute('data-orbit-pitch', state.pitch.toFixed(3));

    canvas._resetOrbit360 = () => {
        state.targetYaw = state.initYaw;
        state.targetPitch = state.initPitch;
    };

    canvas.addEventListener('pointerdown', (e) => {
        state.isDragging = true;
        state.pointerId = e.pointerId;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        canvas.style.cursor = 'grabbing';
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!state.isDragging) return;
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        state.targetYaw += dx * 0.013;
        state.targetPitch = Math.max(state.minPitch, Math.min(state.maxPitch, state.targetPitch + dy * 0.008));
        canvas._firstRenderAtMs = performance.now();
    });

    const endDrag = (e) => {
        if (!state.isDragging) return;
        state.isDragging = false;
        canvas.style.cursor = 'grab';
        if (state.pointerId !== null) {
            try { canvas.releasePointerCapture(state.pointerId); } catch (_) {}
            state.pointerId = null;
        }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    return state;
}
window.attachInteractive360Orbit = attachInteractive360Orbit;

function startPawnPreviewLoop() {
    stopPawnPreviewLoop();
    if (!ensurePawnPreviewContext()) return;
    let lastPreviewTickMs = 0;
    let lastRendererW = 0;
    let lastRendererH = 0;

    function ensurePreviewRendererSize(w, h) {
        if (lastRendererW !== w || lastRendererH !== h) {
            _pawnPreviewRenderer.setSize(w, h, false);
            lastRendererW = w;
            lastRendererH = h;
        }
    }

    function isCanvasInViewport(cv) {
        if (!cv._hasInitial3DRender) return true;
        const rect = cv.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        const vh = window.innerHeight || 900;
        return rect.bottom >= -40 && rect.top <= vh + 40;
    }

    let _lastPreviewScrollPauseMs = 0;
    if (!window.__previewScrollPauseHooked) {
        window.__previewScrollPauseHooked = true;
        window.addEventListener('scroll', () => {
            _lastPreviewScrollPauseMs = performance.now();
        }, { capture: true, passive: true });
        window.addEventListener('touchmove', () => {
            _lastPreviewScrollPauseMs = performance.now();
        }, { capture: true, passive: true });
    }

    function renderTick(nowMs) {
        const storeModal = document.getElementById('store-modal');
        const inspectorModal = document.getElementById('smart-glass-board-showcase-modal');
        const dailyModal = document.getElementById('daily-rewards-modal');
        const journeyModal = document.getElementById('rank-journey-modal');
        const armoryModal = document.getElementById('collection-modal');
        const profileModal = document.getElementById('profile-details-modal');
        const lobbyScreen = document.getElementById('lobby');
        const storeVisible = storeModal && !storeModal.classList.contains('hidden-modal');
        const inspectorVisible = inspectorModal && !inspectorModal.classList.contains('hidden-modal');
        const dailyVisible = dailyModal && !dailyModal.classList.contains('hidden-modal');
        const journeyVisible = journeyModal && !journeyModal.classList.contains('hidden-modal');
        const armoryVisible = armoryModal && !armoryModal.classList.contains('hidden-modal');
        const profileVisible = profileModal && !profileModal.classList.contains('hidden-modal');
        const lobbyVisible = lobbyScreen && lobbyScreen.classList.contains('active-screen') && !lobbyScreen.classList.contains('hidden-screen');

        if (!storeVisible && !inspectorVisible && !dailyVisible && !journeyVisible && !armoryVisible && !profileVisible && !lobbyVisible) {
            _pawnPreviewRafId = null;
            return;
        }

        const now = nowMs || performance.now();
        const isActivelyScrolling = (now - _lastPreviewScrollPauseMs) < 180;
        const tickBudget = inspectorVisible ? 28 : 64;
        if (now - lastPreviewTickMs < tickBudget) {
            _pawnPreviewRafId = requestAnimationFrame(renderTick);
            return;
        }
        lastPreviewTickMs = now;

        const pieceCanvases = document.querySelectorAll('.pawn-3d-preview-canvas');
        const boardCanvases = document.querySelectorAll('.board-3d-preview-canvas');
        const skinLineCanvases = document.querySelectorAll('.skin-line-3d-preview-canvas');

        if (!pieceCanvases.length && !boardCanvases.length && !skinLineCanvases.length) {
            _pawnPreviewRafId = null;
            return;
        }

        const tSec = now * 0.001;
        const activePresetCfg = (typeof FtechGraphicsEngine !== 'undefined' && FtechGraphicsEngine.PRESETS && FtechGraphicsEngine.PRESETS[FtechGraphicsEngine.currentMode])
            ? FtechGraphicsEngine.PRESETS[FtechGraphicsEngine.currentMode]
            : null;
        const settleAfterMs = (activePresetCfg && typeof activePresetCfg.snapshotPreviewsAfterMs === 'number')
            ? activePresetCfg.snapshotPreviewsAfterMs
            : 0;

        pieceCanvases.forEach((cv, idx) => {
            const isInteractive = cv.getAttribute('data-interactive-360') === '1';
            if (isActivelyScrolling && cv._hasInitial3DRender && !isInteractive) return;
            if (!isCanvasInViewport(cv)) return;
            if (!cv._firstRenderAtMs) {
                cv._firstRenderAtMs = now;
                cv.addEventListener('pointerenter', () => { cv._firstRenderAtMs = performance.now(); }, { passive: true });
                cv.addEventListener('touchstart', () => { cv._firstRenderAtMs = performance.now(); }, { passive: true });
            }
            if (settleAfterMs > 0 && cv._hasInitial3DRender && !isInteractive && !inspectorVisible && (now - cv._firstRenderAtMs) > settleAfterMs) {
                return;
            }
            const pType = cv.getAttribute('data-piece-type') || 'pawn';
            const tier = Number(cv.getAttribute('data-pawn-tier') || 0);
            const entry = getPiecePreviewSceneForTypeAndTier(pType, tier);
            if (!entry) return;

            if (isInteractive) {
                const orbit = attachInteractive360Orbit(cv, { yaw: 0.45, pitch: 0.06, minPitch: -0.45, maxPitch: 0.48 });
                orbit.yaw += (orbit.targetYaw - orbit.yaw) * 0.24;
                orbit.pitch += (orbit.targetPitch - orbit.pitch) * 0.24;
                entry.holder.rotation.y = orbit.yaw;
                entry.holder.rotation.x = orbit.pitch;
                cv.setAttribute('data-orbit-yaw', orbit.yaw.toFixed(3));
                cv.setAttribute('data-orbit-pitch', orbit.pitch.toFixed(3));
            } else {
                entry.holder.rotation.x = 0;
                entry.holder.rotation.y = 0.52 + idx * 0.14;
            }

            entry.holder.traverse(child => {
                if (child.userData && child.userData.customPawnAnimRole) {
                    const role = child.userData.customPawnAnimRole;
                    if (role === 'halo' || role === 'crown' || role === 'astrolabe') {
                        child.rotation.z = tSec * 1.4;
                    } else if (role === 'core') {
                        child.rotation.y = -tSec * 2.1;
                        child.position.y = (child.userData.baseY || 0.72) + Math.sin(tSec * 2.8) * 0.035;
                    } else if (role === 'gyroOuter') {
                        child.rotation.x = tSec * 1.3;
                        child.rotation.y = tSec * 0.9;
                    } else if (role === 'gyroInner') {
                        child.rotation.y = -tSec * 1.7;
                        child.rotation.z = tSec * 1.1;
                    } else if (role === 'floatShards') {
                        child.rotation.y = -tSec * 1.25;
                    }
                }
            });

            const dim = isInteractive ? 240 : 180;
            ensurePreviewRendererSize(dim, dim);
            _pawnPreviewRenderer.render(entry.scene, _pawnPreviewCamera);
            const ctx2d = cv.getContext('2d');
            if (ctx2d) {
                ctx2d.clearRect(0, 0, cv.width, cv.height);
                ctx2d.drawImage(_pawnPreviewRenderer.domElement, 0, 0, cv.width, cv.height);
                cv._hasInitial3DRender = true;
                if (cv.classList.contains('lobby-rank-3d-canvas')) {
                    cv.classList.add('is-3d-ready');
                }
            }
        });

        skinLineCanvases.forEach((cv) => {
            const isInteractive = cv.getAttribute('data-interactive-360') === '1';
            if (!isCanvasInViewport(cv)) return;
            if (!cv._firstRenderAtMs) cv._firstRenderAtMs = now;
            if (!isInteractive && cv._hasInitial3DRender && (now - cv._firstRenderAtMs) > 220) {
                return;
            }
            const entry = getSkinLinePreviewSceneForCanvas(cv);
            if (!entry || !_skinLinePreviewCamera) return;

            if (isInteractive) {
                const orbit = attachInteractive360Orbit(cv, { yaw: 0.42, pitch: 0.05, minPitch: -0.35, maxPitch: 0.42 });
                orbit.yaw += (orbit.targetYaw - orbit.yaw) * 0.24;
                orbit.pitch += (orbit.targetPitch - orbit.pitch) * 0.24;
                entry.turntables.forEach((slot) => {
                    slot.rotation.y = orbit.yaw;
                    slot.rotation.x = orbit.pitch;
                });
                cv.setAttribute('data-orbit-yaw', orbit.yaw.toFixed(3));
                cv.setAttribute('data-orbit-pitch', orbit.pitch.toFixed(3));
            } else {
                entry.turntables.forEach((slot) => {
                    slot.rotation.y = 0.42;
                    slot.rotation.x = 0.02;
                });
            }

            const w = cv.width || 380;
            const h = cv.height || 106;
            ensurePreviewRendererSize(w, h);
            _skinLinePreviewCamera.aspect = w / h;
            _skinLinePreviewCamera.updateProjectionMatrix();
            _pawnPreviewRenderer.render(entry.scene, _skinLinePreviewCamera);
            const ctx2d = cv.getContext('2d');
            if (ctx2d) {
                ctx2d.clearRect(0, 0, w, h);
                ctx2d.drawImage(_pawnPreviewRenderer.domElement, 0, 0, w, h);
                cv._hasInitial3DRender = true;
            }
        });

        boardCanvases.forEach((cv) => {
            const isInteractive = cv.getAttribute('data-interactive-360') === '1';
            if (!isCanvasInViewport(cv)) return;
            if (!cv._firstRenderAtMs) cv._firstRenderAtMs = now;
            // Static store cards render once at royal 3/4 angle (ZERO auto-rotation!)
            if (!isInteractive && cv._hasInitial3DRender) {
                return;
            }
            const bId = cv.getAttribute('data-board-id') || 'board_default';
            const entry = getBoardPreviewSceneForId(bId);
            if (!entry || !_boardPreviewCamera) return;

            if (isInteractive) {
                const orbit = attachInteractive360Orbit(cv, { yaw: 0.56, pitch: 0.08, minPitch: -0.38, maxPitch: 0.55 });
                orbit.yaw += (orbit.targetYaw - orbit.yaw) * 0.24;
                orbit.pitch += (orbit.targetPitch - orbit.pitch) * 0.24;
                entry.holder.rotation.y = orbit.yaw;
                entry.holder.rotation.x = orbit.pitch;
                cv.setAttribute('data-orbit-yaw', orbit.yaw.toFixed(3));
                cv.setAttribute('data-orbit-pitch', orbit.pitch.toFixed(3));
            } else {
                // Crisp stationary royal 3/4 showcase angle — ZERO auto-rotation
                entry.holder.rotation.y = 0.56;
                entry.holder.rotation.x = 0.06;
            }

            const w = Math.min(420, cv.width || 210);
            const h = Math.min(320, cv.height || 156);
            ensurePreviewRendererSize(w, h);
            _boardPreviewCamera.aspect = w / h;
            _boardPreviewCamera.updateProjectionMatrix();
            _pawnPreviewRenderer.render(entry.scene, _boardPreviewCamera);
            const ctx2d = cv.getContext('2d');
            if (ctx2d) {
                ctx2d.clearRect(0, 0, cv.width, cv.height);
                ctx2d.drawImage(_pawnPreviewRenderer.domElement, 0, 0, cv.width, cv.height);
                cv._hasInitial3DRender = true;
            }
        });

        if ((navigator.webdriver || /HeadlessChrome/i.test(navigator.userAgent || '')) && !inspectorVisible) {
            _pawnPreviewRafId = null;
            return;
        }
        _pawnPreviewRafId = requestAnimationFrame(renderTick);
    }

    _pawnPreviewRafId = requestAnimationFrame(renderTick);
}

function equipV3Item(category, itemId) {
    if (category === 'boards' && typeof FtechSystem !== 'undefined' && FtechSystem.account) {
        if (!Array.isArray(FtechSystem.account.inventory)) FtechSystem.account.inventory = [];
        if (!FtechSystem.account.inventory.includes(itemId)) {
            FtechSystem.account.inventory.push(itemId);
        }
        FtechSystem.account.board = itemId;
        FtechSystem.account.equippedBoard = itemId;
    }
    FtechSystem.equipItem(category, itemId);
    if (category === 'boards') {
        if (typeof applyBoardSkin === 'function') applyBoardSkin();
        if (typeof window.refreshVisual3DBoardSkin === 'function') window.refreshVisual3DBoardSkin();
        if (typeof window.refreshVisualMaxBoardSkin === 'function') window.refreshVisualMaxBoardSkin();
    }
    if (category === 'sounds' && typeof window.previewChessSoundPack === 'function') {
        window.previewChessSoundPack(itemId);
    }
    if (category === 'boards') {
        showToast(itemId === 'board_default' ? "DEFAULT ARENA BOARD RESTORED!" : "3D BOARD EQUIPPED! ACTIVE IN 3D & 3D MAX.");
    } else if (category === 'skins') {
        showToast(itemId === 'skin_default' ? "DEFAULT CURRENT COINS RESTORED!" : "6-PIECE 3D SKIN EQUIPPED FOR 3D & 3D MAX!");
    } else if (category === 'themes') {
        showToast(itemId === 'theme_default' ? "PROFILE PRESTIGE BATCH REMOVED." : "PRESTIGE BATCH MOUNTED ABOVE YOUR PROFILE LOGO!");
    }
    renderStoreGrid();
    syncLobbyHUD();
}

function purchaseV3Item(category, itemId, cost) {
    const currentCoins = Number((FtechSystem.account && FtechSystem.account.coins) || 0);
    const numCost = Number(cost || 0);
    if (currentCoins < numCost) {
        if (typeof window.playGameSound === 'function') window.playGameSound('illegal');
        showToast(`NEED 🪙 ${numCost.toLocaleString()} COINS! (YOU HAVE 🪙 ${currentCoins.toLocaleString()})`);
        return;
    }

    const catArr = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog[category])) ? FtechSystem.catalog[category] : [];
    const itemMeta = catArr.find(it => it && it.id === itemId) || { id: itemId, name: String(itemId).replace(/_/g, ' ').toUpperCase() };

    if (category === 'boards' && typeof FtechSystem !== 'undefined' && FtechSystem.account) {
        if (!Array.isArray(FtechSystem.account.inventory)) FtechSystem.account.inventory = [];
        const isActiveTrial = !!(typeof FtechSystem.getActiveTrialInfo === 'function' && FtechSystem.getActiveTrialInfo(itemId));
        if (isActiveTrial || !FtechSystem.account.inventory.includes(itemId)) {
            FtechSystem.account.coins = Math.max(0, currentCoins - numCost);
            if (typeof FtechSystem.markPermanentOwnership === 'function') {
                FtechSystem.markPermanentOwnership(itemId);
            } else if (!FtechSystem.account.inventory.includes(itemId)) {
                FtechSystem.account.inventory.push(itemId);
            }
        }
        FtechSystem.account.board = itemId;
        FtechSystem.account.equippedBoard = itemId;
        if (typeof FtechSystem.saveData === 'function') FtechSystem.saveData();
        if (typeof applyBoardSkin === 'function') applyBoardSkin();
        if (typeof window.refreshVisual3DBoardSkin === 'function') window.refreshVisual3DBoardSkin();
        if (typeof window.refreshVisualMaxBoardSkin === 'function') window.refreshVisualMaxBoardSkin();
        if (typeof window.playGameSound === 'function') window.playGameSound('claim');
        renderStoreGrid();
        syncLobbyHUD();
        if (window.FtechRewardModalController) {
            window.FtechRewardModalController.presentRewardClaim({
                claimKey: `store_board_${itemId}`,
                category: 'ARCHITECTURAL 3D BOARD UNLOCKED',
                title: (itemMeta.name || 'ROYAL 3D BOARD').toUpperCase(),
                subtitle: 'Active Across 3D & 3D Max Sanctuaries',
                emblemType: 'rook',
                rewards: [
                    { type: 'regalia', amount: 1, label: itemMeta.name || '3D Board', icon: 'rook' },
                    { type: 'status', amountText: 'EQUIPPED', label: 'ALL 3D ARENAS', icon: 'king' }
                ]
            });
        }
        return;
    }

    FtechSystem.purchaseItem(category, itemId, numCost);
    if ((category === 'boards' || category === 'frames' || category === 'titles' || category === 'sounds' || category === 'skins' || category === 'themes' || category === 'emotes') && typeof FtechSystem.equipItem === 'function') {
        FtechSystem.equipItem(category, itemId);
    }
    if (typeof window.playGameSound === 'function') window.playGameSound('claim');
    if (category === 'sounds' && typeof window.previewChessSoundPack === 'function') {
        setTimeout(() => window.previewChessSoundPack(itemId), 260);
    }
    renderStoreGrid();
    syncLobbyHUD();
    if (window.FtechRewardModalController) {
        window.FtechRewardModalController.presentRewardClaim({
            claimKey: `store_${category}_${itemId}`,
            category: 'ROYAL EMPORIUM ACQUISITION',
            title: (itemMeta.name || itemId).toUpperCase(),
            subtitle: `Unlocked & Equipped to Your Personal Armory`,
            emblemType: 'queen',
            rewards: [
                { type: 'regalia', amount: 1, label: itemMeta.name || itemId, icon: 'queen' },
                { type: 'status', amountText: 'EQUIPPED', label: category.toUpperCase(), icon: 'king' }
            ]
        });
    }
}

// 5. Achievements Panel System — Grandmaster Hall of Achievements & Trophies
var _activeAchCategory = 'all';

function getAchievementTrophySVG(tier, category, uid) {
    const palettes = {
        bronze: { top: '#FFFFFF', mid: '#A1A1AA', bot: '#3F3F46', gem: '#E4E4E7', glow: 'rgba(161,161,170,0.28)' },
        silver: { top: '#FFFFFF', mid: '#D4D4D8', bot: '#52525B', gem: '#F4F4F5', glow: 'rgba(212,212,216,0.32)' },
        gold:   { top: '#FFFFFF', mid: '#E4E4E7', bot: '#52525B', gem: '#FFFFFF', glow: 'rgba(228,228,231,0.38)' },
        mythic: { top: '#FFFFFF', mid: '#F4F4F5', bot: '#3F3F46', gem: '#FFFFFF', glow: 'rgba(255,255,255,0.44)' }
    };
    const p = palettes[tier] || palettes.gold;
    return `
        <svg viewBox="0 0 64 64" width="48" height="48" class="ach-3d-trophy-svg" aria-hidden="true">
            <defs>
                <radialGradient id="achGlow_${uid}" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="${p.mid}" stop-opacity="0.48"/>
                    <stop offset="100%" stop-color="#09080C" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="achMetal_${uid}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="${p.top}"/>
                    <stop offset="48%" stop-color="${p.mid}"/>
                    <stop offset="100%" stop-color="${p.bot}"/>
                </linearGradient>
                <linearGradient id="achDark_${uid}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#1E1B2E"/>
                    <stop offset="100%" stop-color="#09080E"/>
                </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="30" fill="url(#achGlow_${uid})"/>
            <!-- Octagonal Royal Pedestal Shield -->
            <polygon points="32,4 52,12 60,32 52,52 32,60 12,52 4,32 12,12" fill="url(#achDark_${uid})" stroke="url(#achMetal_${uid})" stroke-width="2"/>
            <polygon points="32,8 48,15 55,32 48,49 32,56 16,49 9,32 16,15" fill="none" stroke="${p.top}" stroke-opacity="0.3" stroke-width="0.9" stroke-dasharray="3 2"/>
            ${tier === 'mythic' || tier === 'gold' ? `
                <!-- Swept Sovereign Laurel Wings -->
                <path d="M15,36 C9,30 9,21 16,15 C14,22 15,28 20,33 Z" fill="url(#achMetal_${uid})" opacity="0.9"/>
                <path d="M49,36 C55,30 55,21 48,15 C50,22 49,28 44,33 Z" fill="url(#achMetal_${uid})" opacity="0.9"/>
            ` : ''}
            <!-- 3D Sculpted Royal Trophy Chalice -->
            <path d="M22,18 H42 V27 C42,33.5 37.5,38 32,38 C26.5,38 22,33.5 22,27 Z" fill="url(#achMetal_${uid})" stroke="${p.top}" stroke-width="1.1"/>
            <path d="M22,21 H17 C17,26.5 19.5,29.5 23,30.5" fill="none" stroke="url(#achMetal_${uid})" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M42,21 H47 C47,26.5 44.5,29.5 41,30.5" fill="none" stroke="url(#achMetal_${uid})" stroke-width="2.2" stroke-linecap="round"/>
            <!-- Specular Highlight & Center Gem -->
            <path d="M25,20 H28.5 V33 C26.5,31.5 25,28.5 25,25 Z" fill="#FFFFFF" opacity="0.45"/>
            <polygon points="32,22 35.5,26.5 32,31 28.5,26.5" fill="${p.gem}" stroke="#FFFFFF" stroke-width="0.9"/>
            <!-- Stem & Base -->
            <rect x="29.5" y="38" width="5" height="6.5" rx="1" fill="url(#achMetal_${uid})"/>
            <path d="M23,44.5 H41 L43,49 H21 Z" fill="url(#achMetal_${uid})" stroke="${p.top}" stroke-width="1"/>
            <!-- Crown Star -->
            <polygon points="32,10 33.4,13.2 36.8,13.5 34.2,15.6 35,18.8 32,17 29,18.8 29.8,15.6 27.2,13.5 30.6,13.2" fill="${p.top}"/>
        </svg>
    `;
}

function getV3AchievementsCatalog() {
    const acc = FtechSystem.account || {};
    const invCount = Array.isArray(acc.inventory) ? acc.inventory.length : 1;
    const unlockedModels = Array.isArray(acc.unlockedPieceModels) ? acc.unlockedPieceModels.length : 0;
    const totalOwned = Math.max(invCount, unlockedModels);
    const wins = Number(acc.wins || 0);
    const matches = Number(acc.matches || 0);
    const rp = Number(acc.rp || 0);
    const coins = Number(acc.coins || 0);
    const level = Number(acc.level || 1);

    return [
        { id: 'matches_1', cat: 'combat', tier: 'bronze', name: 'Sanctuary Initiate', desc: 'Complete your inaugural match in any Futecx Chess arena.', coins: 100, xp: 30, goal: 1, current: matches },
        { id: 'first_win', cat: 'combat', tier: 'bronze', name: 'First Victory', desc: 'Secure your inaugural victory under sovereign chess rules.', coins: 150, xp: 50, goal: 1, current: wins },
        { id: 'matches_5', cat: 'combat', tier: 'silver', name: 'Veteran Challenger', desc: 'Complete 5 official matches across any signature arena.', coins: 250, xp: 75, goal: 5, current: matches },
        { id: 'wins_5', cat: 'combat', tier: 'silver', name: 'Vanguard Tactician', desc: 'Outmaneuver opponents and claim 5 decisive victories.', coins: 350, xp: 100, goal: 5, current: wins },
        { id: 'wins_10', cat: 'combat', tier: 'gold', name: 'Commander Ten', desc: 'Triumph over AI or online contenders 10 times.', coins: 600, xp: 200, goal: 10, current: wins },
        { id: 'matches_25', cat: 'combat', tier: 'gold', name: 'Arena Gladiator', desc: 'Complete 25 battles across Classical, Ranked, or AI arenas.', coins: 800, xp: 250, goal: 25, current: matches },
        { id: 'wins_50', cat: 'combat', tier: 'mythic', name: 'Imperial Warlord', desc: 'Command the board with 50 career victories.', coins: 1800, xp: 500, goal: 50, current: wins },
        { id: 'wins_100', cat: 'combat', tier: 'mythic', name: 'Centurion Legend', desc: 'Ascend to the monumental milestone of 100 victories.', coins: 3500, xp: 1000, goal: 100, current: wins },
        { id: 'level_3', cat: 'rank', tier: 'bronze', name: 'Rising Contender', desc: 'Advance your profile standing to Contender Level 3.', coins: 200, xp: 60, goal: 3, current: level },
        { id: 'rp_200', cat: 'rank', tier: 'silver', name: 'Order of the Knight', desc: 'Reach 200 League RP and unlock the Knight Echelon.', coins: 450, xp: 150, goal: 200, current: rp },
        { id: 'rp_800', cat: 'rank', tier: 'gold', name: 'Citadel Rook Ascendant', desc: 'Reach 800 League RP and enter the Citadel Rook Echelon.', coins: 1200, xp: 350, goal: 800, current: rp },
        { id: 'rp_1700', cat: 'rank', tier: 'mythic', name: 'Grandmaster Sovereign', desc: 'Reach 1,700 League RP to join the Grandmaster Echelon.', coins: 3000, xp: 800, goal: 1700, current: rp },
        { id: 'collector_6', cat: 'collector', tier: 'silver', name: 'Royal Armory Curator', desc: 'Own 6 or more regalia items in your Personal Armory.', coins: 400, xp: 120, goal: 6, current: totalOwned },
        { id: 'wealth_1000', cat: 'collector', tier: 'gold', name: 'Golden Treasury Sovereign', desc: 'Hold 1,000 or more Gold Coins in your royal treasury.', coins: 500, xp: 150, goal: 1000, current: coins }
    ];
}

function openAchievementsPanel(categoryFilter) {
    if (categoryFilter) _activeAchCategory = categoryFilter;
    const modal = document.getElementById('achievements-modal');
    if (modal) {
        const card = modal.querySelector('.profile-card');
        if (card) {
            card.style.maxWidth = '780px';
            card.style.width = '95%';
        }
    }
    showModal('achievements-modal');
    renderAchievementsList();
}

function closeAchievementsPanel() {
    closeModal('achievements-modal');
}

function setAchCategoryFilter(cat) {
    _activeAchCategory = cat || 'all';
    renderAchievementsList();
}
window.setAchCategoryFilter = setAchCategoryFilter;

function renderAchievementsList() {
    const scroller = document.getElementById('achievements-list-scroller');
    if (!scroller) return;
    scroller.innerHTML = '';

    const acc = FtechSystem.account;
    if (!Array.isArray(acc.achievements)) acc.achievements = [];

    const allAchievements = getV3AchievementsCatalog();
    const completedAll = allAchievements.filter(a => a.current >= a.goal);
    const claimableAll = completedAll.filter(a => !acc.achievements.includes(a.id));
    const claimedAll = allAchievements.filter(a => acc.achievements.includes(a.id));
    const totalUnclaimedCoins = claimableAll.reduce((sum, a) => sum + a.coins, 0);
    const overallPct = Math.round((completedAll.length / allAchievements.length) * 100);

    // 1. Top Sovereign Mastery & Claim-All Command Deck
    const headerDeck = document.createElement('div');
    headerDeck.className = 'sovereign-ach-summary-deck';
    headerDeck.innerHTML = `
        <div class="ach-summary-top-row">
            <div class="ach-summary-stat-group">
                <span class="ach-summary-kicker">CAREER MILESTONES</span>
                <div class="ach-summary-headline-row">
                    <h4 class="ach-summary-title">${completedAll.length}/${allAchievements.length} UNLOCKED</h4>
                    <span class="ach-summary-pct-pill">${overallPct}%</span>
                </div>
                <div class="ach-summary-progress-track">
                    <div class="ach-summary-progress-fill" style="width: ${overallPct}%;"></div>
                </div>
            </div>
            <div class="ach-summary-action-box">
                <div class="ach-treasury-readout">
                    <span>COINS</span>
                    <strong>🪙 ${(acc.coins ?? 0).toLocaleString()}</strong>
                </div>
                ${claimableAll.length > 0 ? `
                    <button class="btn btn-primary ach-claim-all-btn" onclick="claimAllV3AchRewards()">
                        ⚡ CLAIM ALL (${claimableAll.length}) • +🪙${totalUnclaimedCoins.toLocaleString()}
                    </button>
                ` : `
                    <span class="ach-all-synced-pill">✓ ${claimedAll.length} CLAIMED</span>
                `}
            </div>
        </div>
        <div class="ach-category-tabs-row">
            <button class="ach-cat-tab ${_activeAchCategory === 'all' ? 'active' : ''}" onclick="setAchCategoryFilter('all')">ALL (${allAchievements.length})</button>
            <button class="ach-cat-tab ${_activeAchCategory === 'combat' ? 'active' : ''}" onclick="setAchCategoryFilter('combat')">⚔️ COMBAT</button>
            <button class="ach-cat-tab ${_activeAchCategory === 'rank' ? 'active' : ''}" onclick="setAchCategoryFilter('rank')">🏆 RANK</button>
            <button class="ach-cat-tab ${_activeAchCategory === 'collector' ? 'active' : ''}" onclick="setAchCategoryFilter('collector')">🛡️ WEALTH</button>
        </div>
    `;
    scroller.appendChild(headerDeck);

    // 2. Filtered Achievement Grid (Sorted: Ready to Claim first, then In-Progress, then Claimed)
    const filtered = allAchievements
        .filter(a => _activeAchCategory === 'all' || a.cat === _activeAchCategory)
        .sort((a, b) => {
            const aClaimed = acc.achievements.includes(a.id);
            const bClaimed = acc.achievements.includes(b.id);
            const aReady = a.current >= a.goal && !aClaimed;
            const bReady = b.current >= b.goal && !bClaimed;
            if (aReady !== bReady) return aReady ? -1 : 1;
            if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
            return (b.current / b.goal) - (a.current / a.goal);
        });

    const grid = document.createElement('div');
    grid.className = 'sovereign-ach-cards-grid';

    filtered.forEach((ach, idx) => {
        const completed = ach.current >= ach.goal;
        const claimed = acc.achievements.includes(ach.id);
        const progressPercent = Math.min(100, Math.floor((ach.current / ach.goal) * 100));
        const displayCurrent = Math.min(ach.current, ach.goal);

        const card = document.createElement('div');
        card.className = `sovereign-ach-card tier-${ach.tier} ${completed && !claimed ? 'is-ready-claim' : ''} ${claimed ? 'is-claimed' : ''}`;

        let actionHtml = '';
        if (claimed) {
            actionHtml = `<span class="ach-status-claimed-badge">✓ REWARD CLAIMED</span>`;
        } else if (completed) {
            actionHtml = `
                <button class="btn btn-primary ach-claim-single-btn" onclick="claimV3AchReward('${ach.id}', ${ach.coins}, ${ach.xp || 50})">
                    CLAIM 🪙+${ach.coins}
                </button>
            `;
        } else {
            actionHtml = `<span class="ach-status-progress-badge">${progressPercent}% • IN PROGRESS</span>`;
        }

        const tierLabelMap = {
            bronze: 'BRONZE TROPHY',
            silver: 'SILVER CREST',
            gold: '24K GOLD TROPHY',
            mythic: 'MYTHIC RELIQUARY'
        };

        card.innerHTML = `
            <div class="ach-card-top">
                <div class="ach-trophy-pedestal">
                    ${getAchievementTrophySVG(ach.tier, ach.cat, `${ach.id}_${idx}`)}
                </div>
                <div class="ach-card-info">
                    <div class="ach-card-meta-row">
                        <span class="ach-tier-tag tier-${ach.tier}">${tierLabelMap[ach.tier] || 'ROYAL TROPHY'}</span>
                        <div class="ach-reward-pills">
                            <span class="ach-reward-coin-pill">🪙 +${ach.coins.toLocaleString()}</span>
                            <span class="ach-reward-xp-pill">✦ +${ach.xp || 50} XP</span>
                        </div>
                    </div>
                    <h4 class="ach-card-title">${ach.name}</h4>
                    <p class="ach-card-desc">${ach.desc}</p>
                </div>
            </div>
            <div class="ach-card-bottom">
                <div class="ach-bar-wrap">
                    <div class="ach-bar-track">
                        <div class="ach-bar-fill" style="width: ${progressPercent}%;"></div>
                    </div>
                    <span class="ach-bar-numbers">${displayCurrent.toLocaleString()} / ${ach.goal.toLocaleString()}</span>
                </div>
                <div class="ach-action-slot">
                    ${actionHtml}
                </div>
            </div>
        `;
        grid.appendChild(card);
    });

    scroller.appendChild(grid);
}

function claimV3AchReward(id, reward, xpReward = 50) {
    if (!Array.isArray(FtechSystem.account.achievements)) FtechSystem.account.achievements = [];
    if (FtechSystem.account.achievements.includes(id)) return;
    if (window.FtechRewardModalController && window.FtechRewardModalController.isClaimLocked(`ach_${id}`)) return;

    const catalog = getV3AchievementsCatalog();
    const achObj = catalog.find(a => a.id === id) || { id, name: 'Royal Achievement', desc: 'Milestone Completed', tier: 'gold' };
    const coinVal = Number(reward || achObj.coins || 0);
    const xpVal = Number(xpReward || achObj.xp || 50);

    FtechSystem.account.achievements.push(id);
    FtechSystem.account.coins = (FtechSystem.account.coins || 0) + coinVal;
    FtechSystem.account.xp = (FtechSystem.account.xp || 0) + xpVal;
    if (typeof FtechSystem.checkLevelUp === 'function') {
        try { FtechSystem.checkLevelUp(); } catch (e) {}
    }
    FtechSystem.saveData();
    if (typeof AudioManager !== 'undefined' && AudioManager.playVictory) {
        try { AudioManager.playMove(); } catch (e) {}
    }
    renderAchievementsList();
    syncLobbyHUD();

    if (window.FtechRewardModalController) {
        window.FtechRewardModalController.presentRewardClaim({
            claimKey: `ach_${id}`,
            category: 'HALL OF ACHIEVEMENTS',
            title: (achObj.name || 'ROYAL TROPHY').toUpperCase(),
            subtitle: achObj.desc || 'Career Milestone Verified & Credited',
            emblemType: 'trophy',
            rewards: [
                { type: 'coins', amount: coinVal, label: '24K GOLD COINS', icon: 'coin' },
                { type: 'xp', amount: xpVal, label: 'MASTERY XP', icon: 'xp' }
            ]
        });
    }
}

function claimAllV3AchRewards() {
    const acc = FtechSystem.account;
    if (!Array.isArray(acc.achievements)) acc.achievements = [];
    const catalog = getV3AchievementsCatalog();
    let totalCoins = 0;
    let totalXp = 0;
    let count = 0;
    const claimedIds = [];
    catalog.forEach(ach => {
        if (ach.current >= ach.goal && !acc.achievements.includes(ach.id)) {
            acc.achievements.push(ach.id);
            totalCoins += ach.coins;
            totalXp += (ach.xp || 50);
            count++;
            claimedIds.push(ach.id);
        }
    });
    if (count === 0) return;
    acc.coins = (acc.coins || 0) + totalCoins;
    acc.xp = (acc.xp || 0) + totalXp;
    if (typeof FtechSystem.checkLevelUp === 'function') {
        try { FtechSystem.checkLevelUp(); } catch (e) {}
    }
    FtechSystem.saveData();
    renderAchievementsList();
    syncLobbyHUD();

    if (window.FtechRewardModalController) {
        window.FtechRewardModalController.presentRewardClaim({
            claimKey: `ach_batch_${claimedIds.join('_')}`,
            category: 'HALL OF ACHIEVEMENTS • BATCH CLAIM',
            title: `${count} ROYAL TROPHIES CLAIMED`,
            subtitle: 'All Completed Career Milestones Credited to Your Imperial Vault',
            emblemType: 'trophy',
            rewards: [
                { type: 'coins', amount: totalCoins, label: 'TOTAL 24K GOLD', icon: 'coin' },
                { type: 'xp', amount: totalXp, label: 'TOTAL MASTERY XP', icon: 'xp' },
                { type: 'trophy', amount: count, label: 'TROPHIES UNLOCKED', icon: 'trophy' }
            ]
        });
    }
}
window.claimAllV3AchRewards = claimAllV3AchRewards;

// Helper calculation for calendar day boundaries
function getCalendarDaysDifference(timestamp1, timestamp2) {
    if (timestamp1 === 0 || timestamp2 === 0) return 0;
    const d1 = new Date(timestamp1);
    const d2 = new Date(timestamp2);
    const utcd1 = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
    const utcd2 = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
   
    // Calculate full 24-hr unit differences
    return Math.floor((utcd2 - utcd1) / (24 * 60 * 60 * 1000));
}

// Global automated maintenance for daily rewards streaks (YYYY-MM-DD calendar)
function maintainDailyRewards() {
    const acc = FtechSystem.account;
    const today = FtechSystem.getServerDateString ? FtechSystem.getServerDateString() : new Date().toISOString().slice(0, 10);
    if (!acc.claimedDailyDays) acc.claimedDailyDays = [];
    if (!acc.lastClaimDate) acc.lastClaimDate = '';
    if (!acc.streakCount) acc.streakCount = 0;

    // V3 migration / fresh start check:
    // If the V3 claimed list is empty, make sure lastClaimDate is cleared
    // so they are not blocked by legacy V2 claims.
    if (acc.claimedDailyDays.length === 0 && acc.lastClaimDate !== '') {
        acc.lastClaimDate = '';
        acc.dailyRewardStreak = 0;
        acc.dailyRewardCalendar = [];
        FtechSystem.saveData();
    }

    if (acc.lastClaimDate && acc.lastClaimDate > today) {
        return { canClaim: false, isCheating: true, diff: 0, nextDay: 1 };
    }

    let diff = 0;
    if (acc.lastClaimDate) {
        const d1 = new Date(acc.lastClaimDate + 'T12:00:00');
        const d2 = new Date(today + 'T12:00:00');
        diff = Math.round((d2 - d1) / (24 * 60 * 60 * 1000));
    }

    if (acc.lastClaimDate && diff > 1) {
        acc.streakCount = 0;
        acc.claimedDailyDays = [];
        acc.lastClaimDate = '';
        acc.dailyRewardStreak = 0;
        acc.dailyRewardCalendar = [];
        FtechSystem.saveData();
    }

    if (acc.claimedDailyDays.length >= 7 && diff >= 1) {
        acc.claimedDailyDays = [];
        acc.streakCount = 0;
        acc.lastClaimDate = '';
        acc.dailyRewardStreak = 0;
        acc.dailyRewardCalendar = [];
        FtechSystem.saveData();
    }

    const nextDay = acc.claimedDailyDays.length + 1;
    const canClaimToday = !acc.lastClaimDate || acc.lastClaimDate !== today;
    return { canClaim: canClaimToday, isCheating: false, diff, nextDay };
}

// 6. Daily Calendar Rewards claims
function openDailyRewardsClaimPanel() {
    showModal('daily-rewards-modal');
    renderDailyRewardsGrid();
}

function closeDailyRewardsClaimPanel() {
    closeModal('daily-rewards-modal');
}

let claimInProgress = false;

function generateRealisticTreasuryGoldSVG(day, type, coins) {
    const uid = `treasury_d${day}`;
    const renderCoinDisc = (cx, cy, rx, ry, thickness, emblem = 'crown') => `
        <g class="treasury-3d-coin-disc">
            <ellipse cx="${cx}" cy="${cy + thickness + 3}" rx="${rx * 1.04}" ry="${ry * 1.06}" fill="rgba(0,0,0,0.78)" />
            <path d="M ${cx - rx},${cy} L ${cx - rx},${cy + thickness} A ${rx},${ry} 0 0,0 ${cx + rx},${cy + thickness} L ${cx + rx},${cy} Z" fill="url(#coinEdge_${uid})" stroke="#2C1A03" stroke-width="0.75"/>
            <line x1="${cx - rx * 0.7}" y1="${cy + ry * 0.65}" x2="${cx - rx * 0.7}" y2="${cy + ry * 0.65 + thickness}" stroke="#F6D674" stroke-width="0.9" opacity="0.52"/>
            <line x1="${cx - rx * 0.35}" y1="${cy + ry * 0.92}" x2="${cx - rx * 0.35}" y2="${cy + ry * 0.92 + thickness}" stroke="#3A2203" stroke-width="1.1" opacity="0.78"/>
            <line x1="${cx}" y1="${cy + ry}" x2="${cx}" y2="${cy + ry + thickness}" stroke="#FCE38A" stroke-width="1.1" opacity="0.75"/>
            <line x1="${cx + rx * 0.35}" y1="${cy + ry * 0.92}" x2="${cx + rx * 0.35}" y2="${cy + ry * 0.92 + thickness}" stroke="#3A2203" stroke-width="1.1" opacity="0.78"/>
            <line x1="${cx + rx * 0.7}" y1="${cy + ry * 0.65}" x2="${cx + rx * 0.7}" y2="${cy + ry * 0.65 + thickness}" stroke="#F6D674" stroke-width="0.9" opacity="0.52"/>
            <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#coinFace_${uid})" stroke="url(#coinRimHi_${uid})" stroke-width="1.6"/>
            <ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.78}" ry="${ry * 0.76}" fill="url(#coinInner_${uid})" stroke="#5E3B07" stroke-width="0.95" stroke-dasharray="2.5 1.8"/>
            ${emblem === 'crown' ? `
                <path d="M ${cx - rx * 0.38},${cy + ry * 0.22} L ${cx - rx * 0.44},${cy - ry * 0.22} L ${cx - rx * 0.16},${cy - ry * 0.04} L ${cx},${cy - ry * 0.36} L ${cx + rx * 0.16},${cy - ry * 0.04} L ${cx + rx * 0.44},${cy - ry * 0.22} L ${cx + rx * 0.38},${cy + ry * 0.22} Z"
                      fill="url(#coinRimHi_${uid})" stroke="#2C1A03" stroke-width="0.8" stroke-linejoin="round"/>
            ` : ''}
            <ellipse cx="${cx - rx * 0.28}" cy="${cy - ry * 0.28}" rx="${rx * 0.32}" ry="${ry * 0.18}" fill="rgba(255, 240, 178, 0.38)" transform="rotate(-18 ${cx - rx * 0.28} ${cy - ry * 0.28})"/>
        </g>
    `;

    const sharedDefs = `
        <defs>
            <linearGradient id="coinFace_${uid}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#F7DA7A"/>
                <stop offset="28%" stop-color="#D49E32"/>
                <stop offset="58%" stop-color="#9E6D14"/>
                <stop offset="85%" stop-color="#613D07"/>
                <stop offset="100%" stop-color="#331E02"/>
            </linearGradient>
            <linearGradient id="coinInner_${uid}" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#4D2F04"/>
                <stop offset="48%" stop-color="#B88320"/>
                <stop offset="100%" stop-color="#F2CC66"/>
            </linearGradient>
            <linearGradient id="coinEdge_${uid}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#261602"/>
                <stop offset="28%" stop-color="#805410"/>
                <stop offset="52%" stop-color="#E5B64A"/>
                <stop offset="76%" stop-color="#5E3B07"/>
                <stop offset="100%" stop-color="#1A0F01"/>
            </linearGradient>
            <linearGradient id="coinRimHi_${uid}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FCE38A"/>
                <stop offset="50%" stop-color="#C48F26"/>
                <stop offset="100%" stop-color="#452A04"/>
            </linearGradient>
            <radialGradient id="coinAura_${uid}" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="rgba(212, 158, 50, 0.32)"/>
                <stop offset="65%" stop-color="rgba(158, 109, 20, 0.1)"/>
                <stop offset="100%" stop-color="rgba(0, 0, 0, 0)"/>
            </radialGradient>
        </defs>
    `;

    if (day === 1) {
        return `
            <svg class="treasury-3d-reward-svg" viewBox="0 0 96 78" width="76" height="62">
                ${sharedDefs}
                <circle cx="48" cy="40" r="34" fill="url(#coinAura_${uid})"/>
                ${renderCoinDisc(48, 44, 24, 14.5, 6.5, 'crown')}
                <circle cx="24" cy="22" r="2" fill="#FCE38A"/>
                <circle cx="73" cy="26" r="1.6" fill="#C48F26"/>
            </svg>
        `;
    } else if (day === 2) {
        return `
            <svg class="treasury-3d-reward-svg" viewBox="0 0 96 78" width="76" height="62">
                ${sharedDefs}
                <circle cx="48" cy="40" r="35" fill="url(#coinAura_${uid})"/>
                ${renderCoinDisc(38, 48, 20, 12, 5.5, 'crown')}
                ${renderCoinDisc(55, 36, 21, 13, 6, 'crown')}
                <circle cx="24" cy="22" r="2.2" fill="#FCE38A"/>
                <circle cx="76" cy="20" r="1.8" fill="#C48F26"/>
            </svg>
        `;
    } else if (day === 3) {
        return `
            <svg class="treasury-3d-reward-svg" viewBox="0 0 96 78" width="76" height="62">
                ${sharedDefs}
                <circle cx="48" cy="40" r="35" fill="url(#coinAura_${uid})"/>
                ${renderCoinDisc(48, 55, 23, 11.5, 5.5, 'none')}
                <path d="M 35,52 C 35,38 38,29 44,24 L 40,21 L 47,16 C 53,16 61,21 61,31 C 61,39 56,43 57,52 Z"
                      fill="url(#coinFace_${uid})" stroke="#FCE38A" stroke-width="1.3" stroke-linejoin="round"/>
                <circle cx="46" cy="23" r="1.6" fill="#261602"/>
            </svg>
        `;
    } else if (day === 4) {
        return `
            <svg class="treasury-3d-reward-svg" viewBox="0 0 96 78" width="76" height="62">
                ${sharedDefs}
                <circle cx="48" cy="40" r="36" fill="url(#coinAura_${uid})"/>
                ${renderCoinDisc(33, 50, 18, 10.5, 5, 'crown')}
                ${renderCoinDisc(62, 50, 18, 10.5, 5, 'crown')}
                ${renderCoinDisc(48, 42, 20, 12, 5.5, 'crown')}
                ${renderCoinDisc(48, 31, 20, 12, 5.5, 'crown')}
            </svg>
        `;
    } else if (day === 5) {
        return `
            <svg class="treasury-3d-reward-svg" viewBox="0 0 96 78" width="76" height="62">
                ${sharedDefs}
                <circle cx="48" cy="40" r="36" fill="url(#coinAura_${uid})"/>
                <path d="M 12,26 L 28,34 L 16,42 L 30,46 L 22,54 L 38,50" fill="none" stroke="url(#coinFace_${uid})" stroke-width="2.5" stroke-linecap="round"/>
                <path d="M 84,26 L 68,34 L 80,42 L 66,46 L 74,54 L 58,50" fill="none" stroke="url(#coinFace_${uid})" stroke-width="2.5" stroke-linecap="round"/>
                <circle cx="48" cy="40" r="20" fill="rgba(17,17,21,0.94)" stroke="url(#coinFace_${uid})" stroke-width="4"/>
                <circle cx="48" cy="40" r="14" fill="url(#coinFace_${uid})" stroke="#FCE38A" stroke-width="1.2"/>
                <polygon points="48,29 51,36 58,36 52,41 54,48 48,44 42,48 44,41 38,36 45,36" fill="#261602"/>
            </svg>
        `;
    } else if (day === 6) {
        return `
            <svg class="treasury-3d-reward-svg" viewBox="0 0 96 78" width="78" height="64">
                ${sharedDefs}
                <circle cx="48" cy="40" r="37" fill="url(#coinAura_${uid})"/>
                ${renderCoinDisc(29, 53, 17, 10, 5, 'crown')}
                ${renderCoinDisc(67, 53, 17, 10, 5, 'crown')}
                ${renderCoinDisc(48, 52, 18.5, 11, 5.2, 'crown')}
                ${renderCoinDisc(48, 41, 18.5, 11, 5.2, 'crown')}
                ${renderCoinDisc(48, 30, 18.5, 11, 5.2, 'crown')}
            </svg>
        `;
    } else {
        return `
            <svg class="treasury-3d-reward-svg" viewBox="0 0 120 78" width="96" height="64">
                ${sharedDefs}
                <ellipse cx="60" cy="40" rx="52" ry="35" fill="url(#coinAura_${uid})"/>
                ${renderCoinDisc(26, 54, 16, 9.5, 4.8, 'crown')}
                ${renderCoinDisc(94, 54, 16, 9.5, 4.8, 'crown')}
                ${renderCoinDisc(42, 50, 17.5, 10.5, 5.2, 'crown')}
                ${renderCoinDisc(78, 50, 17.5, 10.5, 5.2, 'crown')}
                ${renderCoinDisc(60, 53, 19, 11.2, 5.5, 'crown')}
                ${renderCoinDisc(60, 41, 19, 11.2, 5.5, 'crown')}
                <path d="M 41,34 L 37,16 L 50,24 L 60,11 L 70,24 L 83,16 L 79,34 Z"
                      fill="url(#coinFace_${uid})" stroke="#FCE38A" stroke-width="1.4" stroke-linejoin="round"/>
                <circle cx="60" cy="10" r="2.5" fill="#FCE38A"/>
                <circle cx="37" cy="15" r="2" fill="#D49E32"/>
                <circle cx="83" cy="15" r="2" fill="#D49E32"/>
            </svg>
        `;
    }
}

function renderDailyRewardsGrid() {
    const grid = document.getElementById('v3-daily-rewards-grid');
    if (!grid) return;
    grid.innerHTML = '';

    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.purgeExpiredTrialItems === 'function') {
        FtechSystem.purgeExpiredTrialItems();
    }

    const acc = FtechSystem.account;
    const rewards = [
        { day: 1, text: 'DAY 1', sub: 'DAILY', reward: '150 COINS', coins: 150, type: 'gold' },
        { day: 2, text: 'DAY 2', sub: 'MINT', reward: '250 COINS', coins: 250, type: 'gold' },
        { day: 3, text: 'DAY 3', sub: '3-DAY TRIAL', reward: 'KNIGHT CREST', item: 'avatar_knight', category: 'avatars', trialDays: 3, type: 'crest' },
        { day: 4, text: 'DAY 4', sub: 'STACK', reward: '500 COINS', coins: 500, type: 'gold' },
        { day: 5, text: 'DAY 5', sub: '5-DAY TRIAL', reward: 'ROYAL FRAME', item: 'frame_king', category: 'frames', trialDays: 5, type: 'frame' },
        { day: 6, text: 'DAY 6', sub: 'HOARD', reward: '1,000 COINS', coins: 1000, type: 'gold' },
        { day: 7, text: 'DAY 7 • JACKPOT', sub: 'WEEKLY VAULT', reward: '2,500 COINS + TITLE', coins: 2500, item: 'title_tactician', category: 'titles', type: 'vault' }
    ];

    const integrity = maintainDailyRewards();
    const canClaimToday = integrity.canClaim && !integrity.isCheating;
    const claimedCount = (acc.claimedDailyDays && acc.claimedDailyDays.length) || 0;
    const nextTargetDay = claimedCount + 1;

    let streakBanner = document.getElementById('v3-daily-streak-banner');
    if (!streakBanner && grid.parentElement) {
        streakBanner = document.createElement('div');
        streakBanner.id = 'v3-daily-streak-banner';
        streakBanner.className = 'treasury-streak-header-bar';
        grid.parentElement.insertBefore(streakBanner, grid);
    }
    if (streakBanner) {
        const pct = Math.min(100, Math.round((claimedCount / 7) * 100));
        streakBanner.innerHTML = `
            <div class="treasury-streak-info">
                <span class="treasury-streak-badge">🔥 STREAK ${claimedCount}/7</span>
                <span class="treasury-streak-status">${canClaimToday ? `DAY ${nextTargetDay} READY` : '✓ CLAIMED TODAY'}</span>
            </div>
            <div class="treasury-streak-track">
                <div class="treasury-streak-fill" style="width:${Math.max(12, pct)}%;"></div>
            </div>
        `;
    }

    const framesCatalog = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.frames))
        ? FtechSystem.catalog.frames
        : _defaultFtechFallback.catalog.frames;
    const day5RoyalFrameObj = framesCatalog.find(f => f.id === 'frame_king') || framesCatalog[9] || framesCatalog[1];

    rewards.forEach(r => {
        const claimed = acc.claimedDailyDays.includes(r.day);
        const currentTarget = (r.day === nextTargetDay) && canClaimToday;
        const activeTrial = (r.trialDays && r.item && typeof FtechSystem.getActiveTrialInfo === 'function')
            ? FtechSystem.getActiveTrialInfo(r.item)
            : null;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = claimed || !currentTarget;
        btn.className = 'luxury-treasury-day-card ' + (claimed ? 'is-claimed' : currentTarget ? 'is-ready' : 'is-locked') + (r.day === 7 ? ' day-7-chest' : '') + (r.trialDays ? ' is-trial-reward-card' : '');
        btn.onclick = () => claimV3DailySlot(r);

        let stageArtHtml = '';
        if (r.day === 3) {
            // Real Sculpted Obsidian Knight Crest (exact piece asset, not generic coin!)
            stageArtHtml = `
                <div class="daily-real-knight-stage" aria-label="Obsidian Knight Crest">
                    <canvas class="pawn-3d-preview-canvas daily-knight-3d-canvas" width="96" height="96" data-piece-type="knight" data-pawn-tier="1"></canvas>
                </div>
            `;
        } else if (r.day === 5) {
            // Exact Real Royal Frame SVG (Sovereign King Frame from Store)
            stageArtHtml = `
                <div class="daily-real-frame-stage" aria-label="Sovereign King Royal Frame">
                    ${typeof window.generateChessFrameSVG === 'function'
                        ? window.generateChessFrameSVG(day5RoyalFrameObj, { overlayOnly: false })
                        : generateRealisticTreasuryGoldSVG(r.day, r.type, r.coins)}
                </div>
            `;
        } else {
            stageArtHtml = generateRealisticTreasuryGoldSVG(r.day, r.type, r.coins);
        }

        const statusText = claimed
            ? (activeTrial ? `⏱ ${activeTrial.remainingLabel}` : '✓ CLAIMED')
            : (currentTarget ? 'CLAIM' : (r.trialDays ? `${r.trialDays}D TRIAL` : `DAY ${r.day}`));

        btn.innerHTML = `
            <div class="luxury-day-top-bar">
                <span class="luxury-day-num">${r.text}</span>
                <span class="luxury-day-sub ${r.trialDays ? 'is-trial-sub' : ''}">${r.sub}</span>
            </div>
            <div class="luxury-day-3d-coin-stage">
                ${stageArtHtml}
            </div>
            <div class="luxury-day-bottom-stack">
                <div class="luxury-day-reward">${r.reward}</div>
                <div class="luxury-day-status">${statusText}</div>
            </div>
        `;

        grid.appendChild(btn);
    });
    requestAnimationFrame(() => startPawnPreviewLoop());
}

function claimV3DailySlot(rObj) {
    if (claimInProgress) {
        console.warn("Claim already in progress, ignoring double-click.");
        return;
    }
    claimInProgress = true;
    try {
        const acc = FtechSystem.account;
        const today = FtechSystem.getServerDateString ? FtechSystem.getServerDateString() : new Date().toISOString().slice(0, 10);

        const integrity = maintainDailyRewards();
        if (integrity.isCheating) {
            showToast('SECURITY ERROR: INVALID CALENDAR DATE DETECTED!');
            return;
        }
        if (!integrity.canClaim) {
            showToast('REWARD ALREADY CLAIMED TODAY.');
            return;
        }

        const expectedDay = acc.claimedDailyDays.length + 1;
        if (rObj.day !== expectedDay) {
            showToast(`CLAIM DAY ${expectedDay} IS AVAILABLE TODAY.`);
            return;
        }

        acc.claimedDailyDays.push(rObj.day);
        acc.lastClaimDate = today;
        acc.lastDailyClaimTimestamp = Date.now();
        acc.streakCount = (acc.streakCount || 0) + 1;

        if (rObj.coins) acc.coins += rObj.coins;
        let trialResult = null;
        if (rObj.item) {
            if (rObj.trialDays && typeof FtechSystem.grantTrialItem === 'function') {
                trialResult = FtechSystem.grantTrialItem({
                    itemId: rObj.item,
                    category: rObj.category || (rObj.item.startsWith('frame_') ? 'frames' : 'avatars'),
                    name: rObj.reward || rObj.item,
                    durationDays: rObj.trialDays
                });
            } else {
                if (typeof FtechSystem.markPermanentOwnership === 'function') {
                    FtechSystem.markPermanentOwnership(rObj.item);
                } else {
                    if (!acc.inventory) acc.inventory = [];
                    if (!acc.inventory.includes(rObj.item)) acc.inventory.push(rObj.item);
                }
            }
        }

        FtechSystem.saveData();

        // Refresh grids and HUDs
        renderDailyRewardsGrid();
        if (typeof renderStoreGrid === 'function') renderStoreGrid();
        if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
        if (typeof updateTopHUD === 'function') updateTopHUD();

        if (window.FtechRewardModalController) {
            const rewardsList = [];
            if (rObj.coins) {
                rewardsList.push({ type: 'coins', amount: rObj.coins, label: '24K GOLD MINT', icon: 'coin' });
            }
            if (rObj.item) {
                const labelText = rObj.trialDays
                    ? `${rObj.reward} (${rObj.trialDays}-DAY TRIAL)`
                    : (rObj.reward || rObj.item);
                rewardsList.push({ type: 'regalia', amount: 1, label: labelText, icon: rObj.day === 3 ? 'knight' : 'king' });
            }
            rewardsList.push({ type: 'streak', amountText: `${acc.streakCount} / 7`, label: 'ACTIVE STREAK', icon: 'xp' });
            const trialSub = rObj.trialDays
                ? (trialResult && trialResult.alreadyPermanent
                    ? `Already permanently owned in your Locker • Streak ${acc.streakCount}/7`
                    : `${rObj.trialDays}-Day Trial added to Locker • Auto-removes after ${rObj.trialDays} days`)
                : `${rObj.sub} • Daily Streak Advanced to ${acc.streakCount} Day(s)`;
            window.FtechRewardModalController.presentRewardClaim({
                claimKey: `daily_day_${rObj.day}_${today}`,
                category: `7-DAY DAILY REWARDS • ${rObj.text}`,
                title: `${rObj.reward} CLAIMED`,
                subtitle: trialSub,
                emblemType: rObj.day === 3 ? 'knight' : 'coin_vault',
                rewards: rewardsList
            });
        }
    } finally {
        claimInProgress = false;
    }
}

function resetV3DailyStreak() {
    if (!FtechSystem.account) return;
    FtechSystem.account.claimedDailyDays = [];
    FtechSystem.account.lastClaimDate = '';
    FtechSystem.account.dailyRewardStreak = 0;
    FtechSystem.account.dailyRewardCalendar = [];
    FtechSystem.account.lastDailyClaimTimestamp = 0;
    FtechSystem.account.streakCount = 0;
    
    FtechSystem.saveData();
    showToast("DAILY CALENDAR RESET COMPLETE.");
    renderDailyRewardsGrid();
    if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
}

// ─── COACH ASSISTANCE & HINT SHOP SYSTEM ──────────────────────────────────────
function getUnlockedHints() {
    const acc = FtechSystem.account;
    const details = FtechSystem.getRankDetails(acc.rp);
    const rank = (details.rankId || 'pawn').toLowerCase();

    const hints = [
        { id: 'best_move', name: 'Best Move Hint', cost: 10, minRank: 'pawn', desc: 'Highlights the strongest move on the board from the coach.', badge: 'Pawn' },
        { id: 'tactical', name: 'Tactical Hint', cost: 15, minRank: 'knight', desc: 'Scans the board for positive material trades or tactical piece forks.', badge: 'Knight' },
        { id: 'threat_scanner', name: 'Threat Scanner', cost: 20, minRank: 'bishop', desc: 'Highlights attacked player pieces in red on the 3D board.', badge: 'Bishop' },
        { id: 'blunder_shield', name: 'Blunder Shield', cost: 25, minRank: 'rook', desc: 'Warns you before committing a game blunder or exposing your king.', badge: 'Rook' }
    ];

    const rankOrder = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king', 'grandmaster', 'legend'];
    const currentRankIndex = rankOrder.indexOf(rank);

    return hints.map(h => {
        const reqIndex = rankOrder.indexOf(h.minRank);
        const unlocked = currentRankIndex >= reqIndex || currentRankIndex >= 4; // Rook and higher unlocks all hints
        return { ...h, unlocked };
    });
}

function openCoachHintStore() {
    const isRanked = FtechSystem.currentGameMode === 'ranked';
    const isTournament = FtechSystem.currentGameMode === 'tournament';
    
    if (isRanked) {
        showToast("Coach Assistance Disabled In Ranked Mode");
        return;
    }
    if (isTournament) {
        showToast("Coach Assistance Disabled in Tournament Mode");
        return;
    }
    
    if ((window.matchHintUsage || 0) >= 3) {
        showToast("Hint Limit Reached");
        return;
    }

    const modal = document.createElement('div');
    modal.id = 'coach-hint-store-modal';
    modal.className = 'modal-overlay';
    
    const acc = FtechSystem.account;
    const unlockedHints = getUnlockedHints();
    
    let listHtml = '';
    unlockedHints.forEach(h => {
        if (h.unlocked) {
            listHtml += `
                <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.16); border-radius: 10px; padding: 12px; display:flex; flex-direction:column; gap:6px; text-align:left;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-weight:bold; font-size:12px; color:#fff;">💡 ${h.name}</span>
                        <span style="font-size:10px; color:#E4E4E7; font-weight:800;">${h.cost} Coins</span>
                    </div>
                    <p style="font-size:10px; color:var(--text-muted); margin:0;">${h.desc}</p>
                    <button class="btn btn-primary" onclick="confirmHintPurchase('${h.id}', ${h.cost})" style="font-size:9.5px; padding:6px 12px; align-self:flex-end; width:auto; height:auto;">BUY FOR ${h.cost} COINS</button>
                </div>
            `;
        } else {
            listHtml += `
                <div style="background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.05); border-radius: 8px; padding: 12px; display:flex; flex-direction:column; gap:6px; text-align:left; opacity:0.6;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-weight:bold; font-size:12px; color:rgba(255,255,255,0.5);">🔒 ${h.name}</span>
                        <span style="font-size:10px; color:rgba(255,255,255,0.3); font-weight:800;">${h.cost} Coins</span>
                    </div>
                    <p style="font-size:10px; color:rgba(255,255,255,0.3); margin:0;">Locked: Requires ${h.badge} Rank</p>
                </div>
            `;
        }
    });

    modal.innerHTML = `
        <div class="modal-card" style="max-width:400px; padding:20px; text-align:center;">
            <button class="modal-close-btn red-close-box-btn" onclick="closeCoachHintStore()" aria-label="Close">✕</button>
            <h3 style="font-family:var(--font-display); font-size:14px; color:#FFFFFF; letter-spacing:1px; margin-bottom:4px;">COACH ASSISTANCE SHOP</h3>
            <p style="font-size:10px; color:var(--text-muted); margin-bottom:16px;">Remaining Match Hints: ${3 - (window.matchHintUsage || 0)}/3 | Wallet: ${acc.coins}🪙</p>
            
            <div style="display:flex; flex-direction:column; gap:10px; max-height:300px; overflow-y:auto; margin-bottom:16px;">
                ${listHtml}
            </div>
            
            <div style="font-size:8.5px; color:var(--text-muted); text-align:center; padding: 6px; background: rgba(0,0,0,0.2); border-radius: 4px;">
                🛡️ ASSISTANCE LIMIT PER MATCH: 3 MAXIMUM
            </div>
        </div>
    `;
    
    document.getElementById('app').appendChild(modal);
}

function closeCoachHintStore() {
    const modal = document.getElementById('coach-hint-store-modal');
    if (modal) modal.remove();
}

function confirmHintPurchase(hintId, cost) {
    const acc = FtechSystem.account;
    if (acc.coins < cost) {
        showToast("Not Enough Coins");
        return;
    }

    const confModal = document.createElement('div');
    confModal.id = 'coach-hint-confirm-modal';
    confModal.className = 'modal-overlay';
    confModal.style.zIndex = '300';
    
    confModal.innerHTML = `
        <div class="modal-card" style="max-width:300px; padding:20px; text-align:center; border: 1px solid rgba(255,255,255,0.2);">
            <h4 style="font-family:var(--font-display); font-size:12px; color:#FFFFFF; margin-bottom:12px;">CONFIRM ASSISTANCE</h4>
            <p style="font-size:11px; color:#fff; margin-bottom:20px;">Use ${cost} Coins?</p>
            
            <div style="display:flex; gap:10px; justify-content:center;">
                <button class="btn btn-primary" onclick="executeHintPurchase('${hintId}', ${cost})" style="padding:8px 16px; font-size:10px; width:auto; height:auto;">CONFIRM</button>
                <button class="btn btn-dark-outline" onclick="closeConfirmHintModal()" style="padding:8px 16px; font-size:10px; color:#888; width:auto; height:auto;">CANCEL</button>
            </div>
        </div>
    `;
    document.getElementById('app').appendChild(confModal);
}

function closeConfirmHintModal() {
    const m = document.getElementById('coach-hint-confirm-modal');
    if (m) m.remove();
}

function executeHintPurchase(hintId, cost) {
    const acc = FtechSystem.account;
    if (acc.coins < cost) {
        showToast("Not Enough Coins");
        closeConfirmHintModal();
        return;
    }

    acc.coins -= cost;
    if (typeof FtechSystem.saveData === 'function') FtechSystem.saveData();
    if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
    if (typeof updateTopHUD === 'function') updateTopHUD();

    window.matchHintUsage = (window.matchHintUsage || 0) + 1;
    showToast("Coins spent on Coach Hint.");

    // Run specific hint action
    if (hintId === 'best_move') {
        if (typeof runBestMoveHint === 'function') runBestMoveHint();
    } else if (hintId === 'tactical') {
        if (typeof runTacticalHint === 'function') runTacticalHint();
    } else if (hintId === 'threat_scanner') {
        if (typeof runThreatScanner === 'function') runThreatScanner();
    } else if (hintId === 'blunder_shield') {
        if (typeof runBlunderShield === 'function') runBlunderShield();
    }

    closeConfirmHintModal();
    closeCoachHintStore();
    updateHintButtonUI();
}

function runBestMoveHint() {
    if (typeof clearCoachHighlights === 'function') clearCoachHighlights();
    const turn = localPlayMode ? activeEngine.turn : myPlayerColor;
    const aiMove = ChessAI.computeMove(activeEngine, 'medium');
    if (!aiMove) {
        showToast('No coach suggestion available.');
        return;
    }
    const { from, to } = aiMove;
    const files = 'abcdefgh';
    const fromSq = files[from.col] + (8 - from.row);
    const toSq = files[to.col] + (8 - to.row);
    const moving = activeEngine.getPieceAt(from.row, from.col);
    const target = activeEngine.getPieceAt(to.row, to.col);
    let reason = 'Develops piece to a stronger square.';
    let advantage = 'Balanced position';
    if (target) {
        reason = `Captures ${target.type.toUpperCase()} with favorable trade.`;
        advantage = '+' + (ChessAI.getPieceValue ? ChessAI.getPieceValue(target.type) : 100) / 100 + ' material';
    } else if (moving && moving.type === 'p' && (to.row === 0 || to.row === 7)) {
        reason = 'Promote pawn for decisive advantage.';
        advantage = '+9.0 expected';
    } else if (activeEngine.isKingInCheck(turn === 'w' ? 'b' : 'w')) {
        reason = 'Maintains initiative while king is under pressure.';
        advantage = '+1.5 tactical';
    }

    if (typeof highlightCoachMove === 'function') highlightCoachMove(from.row, from.col, to.row, to.col);
    const panel = document.getElementById('coach-result-panel');
    if (panel) {
        panel.classList.remove('hidden-panel');
        console.log('[BEST_MOVE_OPEN] Coach panel purchased and opened.');
        document.getElementById('coach-best-move').innerText = fromSq + ' → ' + toSq;
        document.getElementById('coach-reason').innerText = reason;
        document.getElementById('coach-advantage').innerText = 'Expected: ' + advantage;
    }
}

function runTacticalHint() {
    if (typeof clearCoachHighlights === 'function') clearCoachHighlights();
    const turn = activeEngine.turn;
    let bestTacticalMove = null;
    let maxCaptureVal = 0;
    
    // Scan pieces for possible high-value captures
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = activeEngine.board[r][c];
            if (piece && piece.color === turn) {
                const validMoves = activeEngine.getValidMoves(r, c);
                for (const m of validMoves) {
                    const target = activeEngine.board[m.row][m.col];
                    if (target) {
                        const targetVal = ChessAI.getPieceValue ? ChessAI.getPieceValue(target.type) : 100;
                        if (targetVal >= maxCaptureVal) {
                            maxCaptureVal = targetVal;
                            bestTacticalMove = { from: { row: r, col: c }, to: m };
                        }
                    }
                }
            }
        }
    }

    const aiMove = bestTacticalMove || ChessAI.computeMove(activeEngine, 'medium');
    if (!aiMove) {
        showToast('No tactical opportunities detected.');
        return;
    }

    const { from, to } = aiMove;
    const files = 'abcdefgh';
    const fromSq = files[from.col] + (8 - from.row);
    const toSq = files[to.col] + (8 - to.row);
    
    // Highlight with blue/cyan indicators (0x4fc3f7)
    if (typeof highlightCoachMoveColor === 'function') {
        highlightCoachMoveColor(from.row, from.col, to.row, to.col, 0x4fc3f7);
    } else if (typeof highlightCoachMove === 'function') {
        highlightCoachMove(from.row, from.col, to.row, to.col);
    }
    
    const panel = document.getElementById('coach-result-panel');
    if (panel) {
        panel.classList.remove('hidden-panel');
        console.log('[BEST_MOVE_OPEN] Tactical hint panel opened.');
        document.getElementById('coach-best-move').innerText = fromSq + ' → ' + toSq;
        document.getElementById('coach-reason').innerText = bestTacticalMove ? 'TACTICAL WIN: Positive material capture detected!' : 'Advantageous positional move detected.';
        document.getElementById('coach-advantage').innerText = bestTacticalMove ? 'Expected: Material win' : 'Expected: Tactical pressure';
    }
}

let threatScannerHighlights = [];
function runThreatScanner() {
    clearThreatHighlights();
    const myColor = localPlayMode ? activeEngine.turn : myPlayerColor;
    const opponentColor = myColor === 'w' ? 'b' : 'w';
    let threatsCount = 0;

    const mat = new THREE.MeshBasicMaterial({ color: 0xff3333, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
    const geom = new THREE.PlaneGeometry(0.9, 0.9);
    geom.rotateX(-Math.PI / 2);

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = activeEngine.board[r][c];
            if (piece && piece.color === myColor) {
                if (activeEngine.isSquareAttacked(r, c, opponentColor)) {
                    const m = new THREE.Mesh(geom, mat.clone());
                    m.position.set(c - 3.5, 0.07, r - 3.5);
                    scene.add(m);
                    threatScannerHighlights.push(m);
                    threatsCount++;
                }
            }
        }
    }

    if (threatsCount > 0) {
        showToast(`Threat Scanner: ${threatsCount} pieces are under enemy attack!`);
        setTimeout(clearThreatHighlights, 6000);
    } else {
        showToast('Threat Scanner: All pieces are secure.');
    }
}

function clearThreatHighlights() {
    threatScannerHighlights.forEach(m => scene.remove(m));
    threatScannerHighlights = [];
}
window.clearThreatHighlights = clearThreatHighlights;

function runBlunderShield() {
    window.blunderShieldActive = true;
    showToast('Blunder Shield activated: Warnings enabled.');
}

function updateHintButtonUI() {
    const btn = document.getElementById('coach-ideas-btn');
    const dockBtn = document.getElementById('dock-coach-btn');
    const isRanked = FtechSystem.currentGameMode === 'ranked';
    const isTournament = FtechSystem.currentGameMode === 'tournament';

    if (dockBtn) {
        dockBtn.style.display = (isRanked || isTournament) ? 'none' : '';
    }
    if (!btn) return;

    if (isRanked || isTournament) {
        btn.classList.add('hidden-info');
        btn.style.display = 'none';
        return;
    } else {
        btn.style.display = 'inline-flex';
        btn.classList.remove('hidden-info');
    }

    const remaining = 3 - (window.matchHintUsage || 0);
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true"><path d="M12 2L14.6 8.2L21.2 9L16.2 13.5L17.6 20L12 16.6L6.4 20L7.8 13.5L2.8 9L9.4 8.2L12 2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Coach <strong style="color:#FFFFFF; font-weight:800;">(${remaining}/3)</strong></span>`;
}
window.updateHintButtonUI = updateHintButtonUI;
window.openCoachHintStore = openCoachHintStore;
window.confirmHintPurchase = confirmHintPurchase;
window.executeHintPurchase = executeHintPurchase;
window.purchaseCoachAnalysis = openCoachHintStore; // compatibility mapping

// 7. Profile Stats & Collection Modals Coordinator
function openProfilePanel() {
    showModal('profile-details-modal');
    renderProfileDetails();
}

function closeProfilePanel() {
    closeModal('profile-details-modal');
}

function renderProfileDetails() {
    const acc = FtechSystem.account;
    const details = FtechSystem.getRankDetails(acc.rp);
   
    const rankTitle = `${details.rankName} ${details.subTier}`;
    const userEl = document.getElementById('p3-username');
    if (userEl) userEl.innerText = (acc.username || 'GRANDMASTER').toUpperCase();
    const lvlEl = document.getElementById('p3-level');
    if (lvlEl) lvlEl.innerText = `LVL ${acc.level || 1}`;
   
    const titleAsset = FtechSystem.catalog.titles.find(t => t.id === acc.title) || { id: 'title_novice', name: 'Novice Duelist' };
    const titleEl = document.getElementById('p3-title');
    if (titleEl) {
        if (typeof window.generateChessTitleBannerHTML === 'function') {
            titleEl.innerHTML = window.generateChessTitleBannerHTML(titleAsset, { mode: 'profile' });
        } else {
            titleEl.innerText = titleAsset.name.toUpperCase();
        }
    }
    const uidEl = document.getElementById('p3-uid-display');
    if (uidEl) uidEl.innerText = acc.playerId || 'FUTX000000';
   
    // Large 3D Sculpted Royal Medallion & Custom Frame in Profile Hero
    const avatarAsset = FtechSystem.catalog.avatars.find(a => a.id === acc.avatar) || FtechSystem.catalog.avatars[0];
    const frameAsset = FtechSystem.catalog.frames.find(f => f.id === acc.frame) || FtechSystem.catalog.frames[0];
    const avatarBoxEl = document.getElementById('p3-avatar-emoji');
    const avatarFrameBox = document.getElementById('p3-avatar-frame-box');
    if (avatarBoxEl) {
        const defaultAvatars = ['av_1', 'default', 'pawn'];
        const useRankCoin = !acc.avatar || defaultAvatars.includes(acc.avatar) || avatarAsset?.icon === '♟️';
        const customEmblem = useRankCoin ? null : avatarAsset?.icon;
        avatarBoxEl.innerHTML = generateHudRankCoinSVG(details.rankId, customEmblem, details.subTier);
    }
    if (avatarFrameBox && frameAsset) {
        if (frameAsset.border && frameAsset.border !== 'transparent') {
            avatarFrameBox.style.borderColor = frameAsset.border;
        }
        let p3Overlay = avatarFrameBox.querySelector('.hud-winged-frame-overlay');
        if (frameAsset.id !== 'frame_none' && typeof window.generateChessFrameSVG === 'function') {
            if (!p3Overlay) {
                p3Overlay = document.createElement('span');
                p3Overlay.className = 'hud-winged-frame-overlay p3-profile-winged-overlay';
                avatarFrameBox.appendChild(p3Overlay);
            }
            p3Overlay.innerHTML = window.generateChessFrameSVG(frameAsset, { overlayOnly: true });
        } else if (p3Overlay) {
            p3Overlay.remove();
        }
        // Mount claimed & equipped Profile Prestige Batch above Profile Dossier Avatar Logo!
        if (typeof window.mountProfilePrestigeBadgeOnElement === 'function') {
            window.mountProfilePrestigeBadgeOnElement(avatarFrameBox, acc.theme, 'profile');
        }
    }

    // Level Experience Mastery Progress
    const xpNeeded = (typeof FtechSystem.getXpThreshold === 'function')
        ? FtechSystem.getXpThreshold(acc.level || 1)
        : ((acc.level || 1) * 250);
    const currentXp = Math.max(0, acc.xp || 0);
    const xpPct = Math.min(100, Math.max(6, Math.round((currentXp / Math.max(1, xpNeeded)) * 100)));
    const xpTextEl = document.getElementById('p3-xp-text');
    if (xpTextEl) xpTextEl.innerText = `${currentXp} / ${xpNeeded} XP`;
    const xpFillEl = document.getElementById('p3-xp-bar-fill');
    if (xpFillEl) xpFillEl.style.width = `${xpPct}%`;
   
    // Career Combat Telemetry Stats
    const matchesEl = document.getElementById('p3-stat-matches');
    if (matchesEl) matchesEl.innerText = acc.matches || 0;
    const winsEl = document.getElementById('p3-stat-wins');
    if (winsEl) winsEl.innerText = acc.wins || 0;
    const lossesEl = document.getElementById('p3-stat-losses');
    if (lossesEl) lossesEl.innerText = acc.losses || 0;
    const drawsEl = document.getElementById('p3-stat-draws');
    if (drawsEl) drawsEl.innerText = acc.draws || 0;
   
    const winrateVal = acc.matches > 0 ? Math.floor((acc.wins / acc.matches) * 100) : 0;
    const winrateEl = document.getElementById('p3-stat-winrate');
    if (winrateEl) winrateEl.innerText = winrateVal + '%';
    const shieldsEl = document.getElementById('p3-stat-shields');
    if (shieldsEl) shieldsEl.innerText = acc.streakShields ?? 0;
   
    // Current League Standing Banner & 3D Rank Medallion SVG
    const rankClassEl = document.getElementById('p3-rank-class-name');
    if (rankClassEl) rankClassEl.innerText = rankTitle.toUpperCase();
    const rpDescEl = document.getElementById('p3-rp-desc');
    const nextRpTarget = details.nextThreshold || details.maxRp || (acc.rp + 50);
    if (rpDescEl) rpDescEl.innerText = `${acc.rp} / ${nextRpTarget} RP`;
    const gaugeEl = document.getElementById('p3-progress-gauge-bar');
    if (gaugeEl) gaugeEl.style.width = `${Math.max(4, details.progress || 0)}%`;

    // Highlight active tier chip inside Profile League Card (All 8 Rank Tiers matching Lobby Rank Journey)
    const tierChips = document.querySelectorAll('#profile-details-modal .sovereign-league-tier-steps .tier-step-chip');
    const tierOrder = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king', 'grandmaster', 'legend'];
    const activeTierIdx = Math.max(0, tierOrder.indexOf((details.rankGroup || details.rankId || 'pawn').toLowerCase()));
    tierChips.forEach((chip, idx) => {
        chip.classList.toggle('active', idx === activeTierIdx);
        chip.classList.toggle('completed', idx < activeTierIdx);
    });
   
    const svgBox = document.getElementById('p3-badge-svg-container');
    if (svgBox) {
        const claimedModel = (typeof getActiveClaimedRankModelInfo === 'function')
            ? getActiveClaimedRankModelInfo()
            : { rankId: details.rankId || 'pawn', subTierNum: 1, subTierRoman: details.subTier || 'I', model3DTier: 1, badgeLabel: (details.fullLabel || 'PAWN I').toUpperCase() };
        const fallbackSvg = generateRankBadgeSVG(claimedModel.rankId, true, details.progress, claimedModel.subTierRoman, claimedModel.badgeLabel);
        svgBox.innerHTML = `
            <div class="lobby-rank-circle-medallion" title="${claimedModel.badgeLabel} 3D Rank Model">
                <div class="lobby-rank-circle-fallback">${fallbackSvg}</div>
                <canvas class="lobby-rank-3d-canvas pawn-3d-preview-canvas" width="148" height="148"
                        data-piece-type="${claimedModel.rankId}"
                        data-pawn-tier="${claimedModel.model3DTier}"></canvas>
                <span class="lobby-rank-circle-tag">${claimedModel.badgeLabel}</span>
            </div>
        `;
        requestAnimationFrame(() => {
            if (typeof renderLobbyRankBadge3DSnapshot === 'function') {
                renderLobbyRankBadge3DSnapshot();
            }
            if (typeof startPawnPreviewLoop === 'function') {
                startPawnPreviewLoop();
            }
        });
    }

    // Populate Equipped Regalia & Treasury Strip with crisp vector SVG icons (no missing emoji box glyph)
    const eqAvatarEl = document.getElementById('p3-equipped-avatar-name');
    if (eqAvatarEl) eqAvatarEl.innerText = avatarAsset?.name || 'Sovereign Crest';
    const eqFrameEl = document.getElementById('p3-equipped-frame-name');
    if (eqFrameEl) eqFrameEl.innerText = frameAsset?.name || 'Imperial Gold';
    const walletCoinsEl = document.getElementById('p3-wallet-coins');
    if (walletCoinsEl) {
        const coinSvg = typeof getInlineRoyalIconSVG === 'function' ? getInlineRoyalIconSVG('coin', 14) : '';
        walletCoinsEl.innerHTML = `<span class="regalia-currency-inline">${coinSvg}<span>${(acc.coins ?? 100).toLocaleString()}</span></span>`;
    }
    const walletGemsEl = document.getElementById('p3-wallet-gems');
    if (walletGemsEl) {
        const gemSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" style="display:inline-block;vertical-align:-2px;margin-right:4px;" aria-hidden="true"><polygon points="12,2 21,9 12,22 3,9" fill="rgba(124,231,255,0.22)" stroke="#7CE7FF" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 9H21M12 2L8 9L12 22L16 9L12 2Z" stroke="#E0F7FA" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
        walletGemsEl.innerHTML = `<span class="regalia-currency-inline">${gemSvg}<span>${(acc.gems ?? 0).toLocaleString()}</span></span>`;
    }

    renderProfileSeasonBadges();
}

function generateSeasonMiniCrestSVG(rankId, tierBand, isLive) {
    const id = String(rankId || 'pawn').toLowerCase();
    const isMythic = tierBand === 'mythic';
    const isPrestige = tierBand === 'prestige' || isMythic;
    const strokeMain = isMythic ? '#FFFFFF' : (isPrestige ? '#E4E4E7' : '#A1A1AA');
    const fillInner = isMythic ? 'rgba(255,255,255,0.16)' : (isPrestige ? 'rgba(228,228,231,0.10)' : 'rgba(161,161,170,0.08)');

    let glyph = `<circle cx="24" cy="18" r="3.4" fill="${strokeMain}"/><path d="M19.5 23h9l-1.3 5.5h2.3l1 3h-13l1-3h2.3z" fill="${strokeMain}"/>`;
    if (id === 'knight') {
        glyph = `<path d="M17 32h14l-.9-2.8H17.9L17 32zm1.8-4.4h9.4c.5-3.8-.7-7.4-3.4-9.8l.9-2.4-3.1 1.4c-2.8.4-5.1 2.5-5.7 5.3l3.4-.5c-1 1.7-1.4 3.7-1 6z" fill="${strokeMain}"/>`;
    } else if (id === 'bishop') {
        glyph = `<circle cx="24" cy="14.5" r="2" fill="${strokeMain}"/><path d="M24 17c-3.4 2.7-4.3 6.8-2.5 10.6h5c1.8-3.8.9-7.9-2.5-10.6zm-6.2 14.5h12.4l-1-2.5H18.8l-1 2.5z" fill="${strokeMain}"/>`;
    } else if (id === 'rook') {
        glyph = `<path d="M17.5 15h2.5v2.4h2.6V15h2.8v2.4H28V15h2.5v5l-1.8 1.6v6.2h-9.4v-6.2L17.5 20V15zm-1.3 16.5h15.6l-1.2-2.7H17.4l-1.2 2.7z" fill="${strokeMain}"/>`;
    } else if (id === 'queen') {
        glyph = `<path d="M15.5 18l4.2 4.6L24 16l4.3 6.6L32.5 18l-2.3 10H17.8l-2.3-10zm1.7 13.5h13.6l-1-2.4H18.2l-1 2.4z" fill="${strokeMain}"/>`;
    } else if (id === 'king') {
        glyph = `<path d="M24 11.5v4.2M21.8 13.5h4.4" stroke="${strokeMain}" stroke-width="1.8" stroke-linecap="round"/><path d="M16 19.2l4 4L24 17l4 6.2 4-4-2 8.8H18l-2-8.8zm1.4 12.3h13.2l-1-2.4H18.4l-1 2.4z" fill="${strokeMain}"/>`;
    } else if (id === 'grandmaster') {
        glyph = `<path d="M14.5 18.5l4.5 4.2L24 15l5 7.7 4.5-4.2-2.2 10H16.7l-2.2-10zm1.8 13h15.4l-1-2.3H17.3l-1 2.3z" fill="#FFFFFF"/><circle cx="24" cy="12" r="2" fill="#FFFFFF"/>`;
    } else if (id === 'legend') {
        glyph = `<polygon points="24,12 27.3,18.8 34.8,19.8 29.4,25 30.7,32.4 24,28.8 17.3,32.4 18.6,25 13.2,19.8 20.7,18.8" fill="#FFFFFF"/>`;
    }

    const crownTop = isPrestige
        ? `<path d="M17 7.5L20 10L24 5.5L28 10L31 7.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
        : '';
    const outerRing = isMythic
        ? `<polygon points="24,3 41,11.5 41,30.5 24,44 7,30.5 7,11.5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1" stroke-dasharray="3 2"/>`
        : '';

    return `
        <svg viewBox="0 0 48 48" width="42" height="42" class="season-crest-svg" aria-hidden="true">
            ${outerRing}
            <polygon points="24,6 39,13 39,29.5 24,41.5 9,29.5 9,13" fill="${fillInner}" stroke="${strokeMain}" stroke-width="${isPrestige ? '2' : '1.4'}" stroke-linejoin="round"/>
            ${crownTop}
            ${glyph}
            ${isLive ? `<circle cx="38" cy="11" r="3.2" fill="#FFFFFF" stroke="#09090B" stroke-width="1.4"/>` : ''}
        </svg>
    `;
}

function renderProfileSeasonBadges() {
    const host = document.getElementById('p3-season-legacy-section');
    if (!host || typeof FtechSystem === 'undefined') return;
    const legacy = typeof FtechSystem.getSeasonLegacyView === 'function'
        ? FtechSystem.getSeasonLegacyView()
        : null;
    if (!legacy) return;

    const selectedNum = typeof window._selectedSeasonBadgeNum === 'number'
        ? window._selectedSeasonBadgeNum
        : (legacy.pastBadges.length > 0 ? legacy.pastBadges[legacy.pastBadges.length - 1].seasonNumber : legacy.activeBadge.seasonNumber);
    const selectedBadge = legacy.allBadges.find(b => b.seasonNumber === selectedNum) || legacy.activeBadge;

    const prestigeSummary = legacy.prestigeCount > 0
        ? `${legacy.prestigeCount} PRESTIGE`
        : (legacy.totalCompletedSeasons > 0 ? `${legacy.totalCompletedSeasons} ARCHIVED` : `SEASON ${legacy.currentSeason} LIVE`);

    const cardsHtml = legacy.allBadges.map(badge => {
        const isSelected = badge.seasonNumber === selectedBadge.seasonNumber;
        const tierCls = badge.tierBand === 'mythic' ? 'is-mythic' : (badge.tierBand === 'prestige' ? 'is-prestige' : 'is-standard');
        const liveCls = badge.isLive ? 'is-live' : 'is-archived';
        const crestSvg = generateSeasonMiniCrestSVG(badge.peakRankId, badge.tierBand, badge.isLive);
        const topLabel = badge.isLive ? `${badge.seasonCode} • LIVE` : badge.seasonCode;
        const shortRank = String(badge.peakRankLabel || 'PAWN I').replace(/Grandmaster/i, 'GM').toUpperCase();

        return `
            <button type="button"
                class="season-badge-card ${tierCls} ${liveCls} ${isSelected ? 'is-selected' : ''}"
                data-season-num="${badge.seasonNumber}"
                data-tier-band="${badge.tierBand}"
                onclick="selectSeasonLegacyBadge(${badge.seasonNumber})"
                aria-label="Season ${badge.seasonNumber} ${badge.peakRankLabel}">
                <span class="season-badge-code">${topLabel}</span>
                <span class="season-badge-crest-wrap">${crestSvg}</span>
                <span class="season-badge-rank">${shortRank}</span>
                ${badge.isHighTier ? `<span class="season-badge-tier-dot">★ ELITE</span>` : `<span class="season-badge-rp">${badge.peakRp} RP</span>`}
            </button>
        `;
    }).join('');

    const detailHtml = selectedBadge.isLive
        ? `
            <div class="season-detail-card" data-testid="season-badge-detail">
                <div class="season-detail-left">
                    <span class="season-detail-kicker">${selectedBadge.seasonCode} ACTIVE STANDING</span>
                    <strong class="season-detail-title">Peak: ${selectedBadge.peakRankLabel} (${selectedBadge.peakRp} RP)</strong>
                    <span class="season-detail-sub">Locks into your Season ${selectedBadge.seasonNumber} Legacy Badge when Season ${selectedBadge.seasonNumber + 1} starts.</span>
                </div>
                <div class="season-detail-stats">
                    <span>${selectedBadge.wins}W / ${selectedBadge.matches}M</span>
                </div>
            </div>
        `
        : `
            <div class="season-detail-card is-archived-detail" data-testid="season-badge-detail">
                <div class="season-detail-left">
                    <span class="season-detail-kicker">${selectedBadge.seasonCode} FINAL RECORD${selectedBadge.isHighTier ? ' • PRESTIGE' : ''}</span>
                    <strong class="season-detail-title">Peak: ${selectedBadge.peakRankLabel} (${selectedBadge.peakRp} RP)</strong>
                    <span class="season-detail-sub">Season Reset: ${selectedBadge.finalRp} RP → ${selectedBadge.resetToRp} RP${selectedBadge.endedDate ? ` • ${selectedBadge.endedDate}` : ''}</span>
                </div>
                <div class="season-detail-stats">
                    <span>${selectedBadge.wins}W / ${selectedBadge.matches}M</span>
                </div>
            </div>
        `;

    host.innerHTML = `
        <div class="sovereign-section-header-row season-legacy-header">
            <span class="sovereign-section-title">SEASON LEGACY</span>
            <span class="sovereign-section-sub">${prestigeSummary}</span>
        </div>
        <div class="season-badge-rail" role="list" aria-label="Season Achievement Badges">
            ${cardsHtml}
        </div>
        ${detailHtml}
    `;
}
window.renderProfileSeasonBadges = renderProfileSeasonBadges;

function selectSeasonLegacyBadge(seasonNum) {
    window._selectedSeasonBadgeNum = Number(seasonNum);
    renderProfileSeasonBadges();
}
window.selectSeasonLegacyBadge = selectSeasonLegacyBadge;

// Helper: Parse Rank Key & Sub-Tier Progression Index (1 = I, 2 = II, 3 = III, 4 = Elite)
function parseRankAndSubTierInfo(rankInput, subTierHint) {
    const raw = String(rankInput || 'pawn').trim();
    const lower = raw.toLowerCase();
    let cleanId = 'pawn';
    if (lower.includes('legend')) cleanId = 'legend';
    else if (lower.includes('grandmaster') || lower === 'gm' || lower.startsWith('gm ')) cleanId = 'grandmaster';
    else if (lower.includes('king')) cleanId = 'king';
    else if (lower.includes('queen')) cleanId = 'queen';
    else if (lower.includes('rook')) cleanId = 'rook';
    else if (lower.includes('bishop')) cleanId = 'bishop';
    else if (lower.includes('knight')) cleanId = 'knight';
    else cleanId = 'pawn';

    const hintStr = String(subTierHint !== undefined && subTierHint !== null ? subTierHint : raw).trim().toUpperCase();
    let subTierNum = 1;
    let subTierRoman = 'I';
    if (hintStr === '4' || hintStr.includes('ELITE') || hintStr.endsWith(' IV')) {
        subTierNum = 4;
        subTierRoman = 'ELITE';
    } else if (hintStr === '3' || hintStr.endsWith(' III') || hintStr === 'III') {
        subTierNum = 3;
        subTierRoman = 'III';
    } else if (hintStr === '2' || hintStr.endsWith(' II') || hintStr === 'II') {
        subTierNum = 2;
        subTierRoman = 'II';
    } else {
        subTierNum = 1;
        subTierRoman = 'I';
    }
    return { cleanId, subTierNum, subTierRoman };
}

// Helper: Clean, Regal 24K Gold & Obsidian 3D-Shaded Royal Chess Coin Path for Top HUD & Medallions
function getRankPiece3DCoinGeometry(rankKey, uid, subTierHint) {
    const { cleanId: key } = parseRankAndSubTierInfo(rankKey, subTierHint);
    const gBody = `url(#coinBody_${uid})`;
    const gRim = `url(#coinRim_${uid})`;
    const gBase = `url(#coinBase_${uid})`;

    // Shared 3-Tiered Lathe-Turned 3D Royal Pedestal (Centered at X=44, Y=57..65)
    const pedestal = `
        <ellipse cx="44" cy="64.5" rx="16.5" ry="3.2" fill="rgba(0,0,0,0.68)" />
        <path d="M28.5,63 C28.5,60.6 35.4,59.2 44,59.2 C52.6,59.2 59.5,60.6 59.5,63 L60.5,64.8 C60.5,66.4 53.1,67.6 44,67.6 C34.9,67.6 27.5,66.4 27.5,64.8 Z" fill="${gBase}" stroke="${gRim}" stroke-width="1.1"/>
        <path d="M31.5,59.5 C31.5,57.6 37,56.4 44,56.4 C51,56.4 56.5,57.6 56.5,59.5 L57.5,61.2 C57.5,62.5 51.5,63.5 44,63.5 C36.5,63.5 30.5,62.5 30.5,61.2 Z" fill="${gBody}" stroke="${gRim}" stroke-width="1"/>
        <ellipse cx="44" cy="56.4" rx="10.8" ry="2.1" fill="#FFFDF5" opacity="0.58"/>
    `;

    if (key === 'knight') {
        return `
            ${pedestal}
            <path d="M34.5,56.5 C34,47.5 35.5,39.5 39.5,33.5 L36.5,31.5 L39.5,26.5 L42.5,28.5 C46,26.2 50.8,27.2 53.5,30.8 C56.2,34.5 55.8,41.5 53,47.2 C51.2,50.8 52.8,54 54.2,56.5 Z"
                  fill="${gBody}" stroke="#FFFDF5" stroke-width="1.25" stroke-linejoin="round"/>
            <path d="M39.5,33.5 C42.2,35.2 45.2,35 47.2,33.2 C44.5,39.2 42.5,46.5 43.2,55.2 L36.8,55.2 C36.2,47.8 37,40.2 39.5,33.5 Z"
                  fill="#FFFDF5" opacity="0.38"/>
            <path d="M51.5,30.2 C54.2,34.5 54,40.8 51.2,46.2" fill="none" stroke="#FFFDF5" stroke-width="1.4" stroke-linecap="round"/>
            <circle cx="43.2" cy="31.2" r="1.4" fill="#120E08"/>
            <circle cx="42.8" cy="30.9" r="0.55" fill="#FFFDF5"/>
        `;
    }
    if (key === 'bishop') {
        return `
            ${pedestal}
            <path d="M35.5,56.4 C36.8,49.5 38.2,44.2 38.5,39.5 C35.5,35.2 36.2,28.2 44,23.2 C51.8,28.2 52.5,35.2 49.5,39.5 C49.8,44.2 51.2,49.5 52.5,56.4 Z"
                  fill="${gBody}" stroke="#FFFDF5" stroke-width="1.25" stroke-linejoin="round"/>
            <ellipse cx="44" cy="39.8" rx="7.8" ry="2" fill="${gBase}" stroke="#FFFDF5" stroke-width="1"/>
            <path d="M40.5,26.8 C38.2,30.8 38.2,35.2 40.2,38.4 L43.5,38.4 C42.2,34.5 42.2,30.2 43.2,25.5 Z" fill="#FFFDF5" opacity="0.42"/>
            <path d="M44,27.8 V35.2 M40.8,31.5 H47.2" stroke="#181206" stroke-width="1.75" stroke-linecap="round"/>
            <circle cx="44" cy="20.6" r="2.5" fill="${gBody}" stroke="#FFFDF5" stroke-width="1.15"/>
        `;
    }
    if (key === 'rook') {
        return `
            ${pedestal}
            <path d="M35.2,56.4 L37.4,34.5 H50.6 L52.8,56.4 Z" fill="${gBody}" stroke="#FFFDF5" stroke-width="1.2" stroke-linejoin="round"/>
            <path d="M33.8,34.5 V25.8 H38.2 V29.2 H41.8 V25.8 H46.2 V29.2 H49.8 V25.8 H54.2 V34.5 Z"
                  fill="${gBody}" stroke="#FFFDF5" stroke-width="1.2" stroke-linejoin="round"/>
            <rect x="39.2" y="35.8" width="4.2" height="19.2" rx="1.5" fill="#FFFDF5" opacity="0.4"/>
            <line x1="36.2" y1="34.5" x2="51.8" y2="34.5" stroke="#181206" stroke-width="1.3"/>
        `;
    }
    if (key === 'queen') {
        return `
            ${pedestal}
            <path d="M34.8,56.4 C36.5,48.5 38.2,42.5 37.8,37.2 L32.5,26.2 L39.2,32.5 L44,23.2 L48.8,32.5 L55.5,26.2 L50.2,37.2 C49.8,42.5 51.5,48.5 53.2,56.4 Z"
                  fill="${gBody}" stroke="#FFFDF5" stroke-width="1.25" stroke-linejoin="round"/>
            <ellipse cx="44" cy="38.2" rx="8.1" ry="2" fill="${gBase}" stroke="#FFFDF5" stroke-width="1"/>
            <path d="M39.5,39.8 C39,45.2 38,50.5 37.2,55.2 L42.2,55.2 C42.4,49.8 42.6,44.5 42.8,39.8 Z" fill="#FFFDF5" opacity="0.42"/>
            <circle cx="32.5" cy="24.8" r="1.9" fill="#FFFDF5"/>
            <circle cx="44" cy="21.6" r="2.4" fill="#FFFDF5"/>
            <circle cx="55.5" cy="24.8" r="1.9" fill="#FFFDF5"/>
        `;
    }
    if (key === 'king') {
        return `
            ${pedestal}
            <path d="M44,16.5 V24.2 M40.2,20.2 H47.8" stroke="#FFFDF5" stroke-width="2.3" stroke-linecap="round"/>
            <path d="M34.2,56.4 C35.8,48.2 37.2,42.2 36.8,36.5 C33.5,32.2 35.2,25.5 44,24.2 C52.8,25.5 54.5,32.2 51.2,36.5 C50.8,42.2 52.2,48.2 53.8,56.4 Z"
                  fill="${gBody}" stroke="#FFFDF5" stroke-width="1.25" stroke-linejoin="round"/>
            <ellipse cx="44" cy="37.2" rx="8.6" ry="2.1" fill="${gBase}" stroke="#FFFDF5" stroke-width="1.05"/>
            <polygon points="44,27.2 47,32 44,35.6 41,32" fill="#FFFDF5" opacity="0.9"/>
            <path d="M39.2,39.2 C38.6,44.8 37.6,50.2 36.8,55.2 L42,55.2 C42.2,49.5 42.4,44.2 42.6,39.2 Z" fill="#FFFDF5" opacity="0.42"/>
        `;
    }
    if (key === 'grandmaster') {
        return `
            ${pedestal}
            <path d="M32,53 C25,46 24,35 30,27 C29,35 32,41 36,45 Z M56,53 C63,46 64,35 58,27 C59,35 56,41 52,45 Z" fill="${gBase}" stroke="#FFFDF5" stroke-width="1.1"/>
            <path d="M33.5,56.4 L35.8,37.5 L30.5,24.5 L38,31 L41,21 L44,28.5 L47,21 L50,31 L57.5,24.5 L52.2,37.5 L54.5,56.4 Z"
                  fill="${gBody}" stroke="#FFFDF5" stroke-width="1.3" stroke-linejoin="round"/>
            <ellipse cx="44" cy="38" rx="9.2" ry="2.2" fill="${gBase}" stroke="#FFFDF5" stroke-width="1.1"/>
            <polygon points="44,14.5 47,22.5 44,26.5 41,22.5" fill="#EF4444" stroke="#FFFFFF" stroke-width="1"/>
            <polygon points="44,41.5 48,47.5 44,53.5 40,47.5" fill="#DC2626" stroke="#FFFFFF" stroke-width="1.1"/>
        `;
    }
    if (key === 'legend') {
        return `
            ${pedestal}
            <path d="M32,49 C19,41 18,26 28,18 C24,27 27,36 35,42 Z M56,49 C69,41 70,26 60,18 C64,27 61,36 53,42 Z" fill="${gBody}" stroke="#FFFFFF" stroke-width="1.15"/>
            <path d="M33,56.4 L35.2,37.8 L28.5,24.5 L36.2,31 L35,20 L41,28 L44,16 L47,28 L53,20 L51.8,31 L59.5,24.5 L52.8,37.8 L55,56.4 Z"
                  fill="${gBody}" stroke="#FFFFFF" stroke-width="1.3" stroke-linejoin="round"/>
            <ellipse cx="44" cy="38.2" rx="9.8" ry="2.3" fill="#FFFFFF" stroke="${gBase}" stroke-width="1.1"/>
            <polygon points="44,11 46.5,23 45.2,55 42.8,55 41.5,23" fill="#FFFFFF" stroke="#00F0FF" stroke-width="0.9"/>
            <polygon points="44,40 48.5,46.5 44,53 39.5,46.5" fill="#00F0FF" stroke="#FFFFFF" stroke-width="1.1"/>
        `;
    }

    return `
        ${pedestal}
        <path d="M34.8,56.4 C36.2,50.5 39.2,45.8 40.2,40.2 L47.8,40.2 C48.8,45.8 51.8,50.5 53.2,56.4 Z"
              fill="${gBody}" stroke="#FFFDF5" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M37.2,55.2 C38.4,50.2 40.4,45.8 41.2,41.2 L43.8,41.2 C43.4,45.8 42.2,50.5 41.4,55.2 Z"
              fill="#FFFDF5" opacity="0.46"/>
        <ellipse cx="44" cy="39.6" rx="7.6" ry="2.2" fill="${gBase}" stroke="#FFFDF5" stroke-width="1.15"/>
        <circle cx="44" cy="30.2" r="7.8" fill="${gBody}" stroke="#FFFDF5" stroke-width="1.25"/>
        <ellipse cx="41.4" cy="27.6" rx="3.1" ry="2.1" transform="rotate(-24 41.4 27.6)" fill="#FFFDF5" opacity="0.68"/>
        <circle cx="40.2" cy="26.6" r="1.1" fill="#FFFFFF"/>
    `;
}

// Compact 3D Royal Medallion & Level-Matched Chess Coin for Top Navbar (#hud-avatar-emoji)
function generateHudRankCoinSVG(rankId, customEmblem, subTierHint) {
    const { cleanId, subTierNum } = parseRankAndSubTierInfo(rankId, subTierHint);
    const uid = `hud_${cleanId}_${subTierNum}_${Math.floor(Math.random() * 9999)}`;
    return `
        <svg class="hud-3d-rank-coin-svg" viewBox="0 0 88 88" width="38" height="38" aria-hidden="true">
            <defs>
                <linearGradient id="coinBody_${uid}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="32%" stop-color="#E4E4E7"/>
                    <stop offset="68%" stop-color="#A1A1AA"/>
                    <stop offset="100%" stop-color="#3F3F46"/>
                </linearGradient>
                <linearGradient id="coinBase_${uid}" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#52525B"/>
                    <stop offset="48%" stop-color="#F4F4F5"/>
                    <stop offset="100%" stop-color="#3F3F46"/>
                </linearGradient>
                <linearGradient id="coinRim_${uid}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="100%" stop-color="#71717A"/>
                </linearGradient>
                <radialGradient id="coinHalo_${uid}" cx="50%" cy="40%" r="54%">
                    <stop offset="0%" stop-color="#27272A"/>
                    <stop offset="62%" stop-color="#141418"/>
                    <stop offset="100%" stop-color="#09090B"/>
                </radialGradient>
            </defs>
            <circle cx="44" cy="44" r="41.5" fill="url(#coinHalo_${uid})" stroke="url(#coinBody_${uid})" stroke-width="4.2"/>
            <circle cx="44" cy="44" r="36.2" fill="none" stroke="#E4E4E7" stroke-width="1.3" opacity="0.88"/>
            <circle cx="44" cy="44" r="32.5" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.9"/>
            <g transform="translate(0, 1.5)">
                ${getRankPiece3DCoinGeometry(cleanId, uid, subTierNum)}
            </g>
        </svg>
    `;
}
window.generateHudRankCoinSVG = generateHudRankCoinSVG;

// Resolve the highest CLAIMED Rank Journey milestone so Lobby Rank Badge automatically shows that exact 3D model
// (e.g., Pawn I claimed -> Pawn I 3D model; Pawn II claimed -> Pawn II 3D model, matching Rank Journey panel)
function getActiveClaimedRankModelInfo() {
    const acc = (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? FtechSystem.account : {};
    const tiers = (typeof FtechSystem !== 'undefined' && Array.isArray(FtechSystem.RANK_TIERS)) ? FtechSystem.RANK_TIERS : [];
    const claimed = Array.isArray(acc.claimedRankRewards) ? acc.claimedRankRewards : [];
    const subTier3DModelIndices = [1, 2, 3, 5];

    let chosenTier = null;
    if (claimed.length > 0 && tiers.length > 0) {
        const claimedLowerSet = new Set(claimed.map(c => String(c || '').trim().toLowerCase()));
        for (let i = tiers.length - 1; i >= 0; i--) {
            if (claimedLowerSet.has(String(tiers[i].label || '').trim().toLowerCase())) {
                chosenTier = tiers[i];
                break;
            }
        }
    }

    if (!chosenTier) {
        const details = (typeof FtechSystem !== 'undefined' && typeof FtechSystem.getRankDetails === 'function')
            ? FtechSystem.getRankDetails(Number(acc.rp || 0))
            : { rankId: 'pawn', subTier: 'I', fullLabel: 'Pawn I' };
        const parsed = parseRankAndSubTierInfo(details.rankId || 'pawn', details.subTier || details.fullLabel);
        const tierBaseName = parsed.cleanId === 'grandmaster' ? 'GM' : parsed.cleanId.toUpperCase();
        return {
            rankId: parsed.cleanId,
            subTierNum: parsed.subTierNum,
            subTierRoman: parsed.subTierRoman,
            model3DTier: subTier3DModelIndices[Math.max(0, Math.min(3, parsed.subTierNum - 1))] || 1,
            badgeLabel: `${tierBaseName} ${parsed.subTierRoman}`,
            fullLabel: details.fullLabel || 'Pawn I'
        };
    }

    const parsed = parseRankAndSubTierInfo(chosenTier.group || chosenTier.label, chosenTier.label);
    const tierBaseName = parsed.cleanId === 'grandmaster' ? 'GM' : parsed.cleanId.toUpperCase();
    return {
        rankId: parsed.cleanId,
        subTierNum: parsed.subTierNum,
        subTierRoman: parsed.subTierRoman,
        model3DTier: subTier3DModelIndices[Math.max(0, Math.min(3, parsed.subTierNum - 1))] || 1,
        badgeLabel: `${tierBaseName} ${parsed.subTierRoman}`,
        fullLabel: chosenTier.label
    };
}
window.getActiveClaimedRankModelInfo = getActiveClaimedRankModelInfo;

function renderLobbyRankBadge3DSnapshot() {
    const canvases = document.querySelectorAll('#lobby-rank-badge-wrap .lobby-rank-3d-canvas, #p3-badge-svg-container .lobby-rank-3d-canvas');
    if (!canvases.length) return;
    if (typeof ensurePawnPreviewContext !== 'function' || !ensurePawnPreviewContext()) return;
    canvases.forEach(cv => {
        const pType = cv.getAttribute('data-piece-type') || 'pawn';
        const tier = Number(cv.getAttribute('data-pawn-tier') || 1);
        const entry = (typeof getPiecePreviewSceneForTypeAndTier === 'function')
            ? getPiecePreviewSceneForTypeAndTier(pType, tier)
            : null;
        if (!entry || !_pawnPreviewRenderer || !_pawnPreviewCamera) return;
        entry.holder.rotation.y = 0.45;
        _pawnPreviewRenderer.setSize(180, 180, false);
        _pawnPreviewRenderer.render(entry.scene, _pawnPreviewCamera);
        const ctx2d = cv.getContext('2d');
        if (ctx2d) {
            ctx2d.clearRect(0, 0, cv.width, cv.height);
            ctx2d.drawImage(_pawnPreviewRenderer.domElement, 0, 0, cv.width, cv.height);
            cv._hasInitial3DRender = true;
            cv.classList.add('is-3d-ready');
        }
    });
}
window.renderLobbyRankBadge3DSnapshot = renderLobbyRankBadge3DSnapshot;

// Generate Clean Circular 24K Gold Royal Medallion & 3D Chess Coin for Lobby & Profile Card
function generateRankBadgeSVG(rankId, arg2, arg3, arg4, arg5) {
    const subTierHint = arg4 || arg5 || rankId;
    const { cleanId, subTierNum, subTierRoman } = parseRankAndSubTierInfo(rankId, subTierHint);
    const uid = `crest_${cleanId}_${subTierNum}_${Math.floor(Math.random() * 99999)}`;

    let accentLight = '#FFFFFF';
    let accentMid = '#D4D4D8';
    let accentDark = '#52525B';
    let coreGlow = '#27272A';
    let tierBaseName = cleanId.toUpperCase();
    if (cleanId === 'grandmaster') tierBaseName = 'GM';

    const tierTag = `${tierBaseName} ${subTierRoman}`;

    return `
        <svg class="luxury-rank-badge-svg" width="80" height="80" viewBox="0 0 88 88">
            <defs>
                <linearGradient id="luxCrestRing_${uid}" x1="10" y1="6" x2="78" y2="82" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="${accentLight}"/>
                    <stop offset="40%" stop-color="${accentMid}"/>
                    <stop offset="76%" stop-color="#71717A"/>
                    <stop offset="100%" stop-color="${accentDark}"/>
                </linearGradient>
                <linearGradient id="coinBody_${uid}" x1="26" y1="18" x2="62" y2="66" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="28%" stop-color="${accentLight}"/>
                    <stop offset="62%" stop-color="${accentMid}"/>
                    <stop offset="100%" stop-color="${accentDark}"/>
                </linearGradient>
                <linearGradient id="coinBase_${uid}" x1="26" y1="54" x2="62" y2="64" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="${accentDark}"/>
                    <stop offset="50%" stop-color="${accentLight}"/>
                    <stop offset="100%" stop-color="${accentDark}"/>
                </linearGradient>
                <linearGradient id="coinRim_${uid}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="100%" stop-color="${accentMid}"/>
                </linearGradient>
                <radialGradient id="luxMedallionCore_${uid}" cx="50%" cy="36%" r="58%">
                    <stop offset="0%" stop-color="${coreGlow}"/>
                    <stop offset="62%" stop-color="#141418"/>
                    <stop offset="100%" stop-color="#09090B"/>
                </radialGradient>
            </defs>

            <!-- Clean Double-Bevel Circular Platinum Medallion -->
            <circle cx="44" cy="44" r="41" fill="url(#luxMedallionCore_${uid})" stroke="url(#luxCrestRing_${uid})" stroke-width="2.8"/>
            <circle cx="44" cy="44" r="36.5" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="1"/>
            <circle cx="44" cy="44" r="33.5" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="0.9" stroke-dasharray="3 3"/>
            <circle cx="44" cy="40" r="19" fill="rgba(255,255,255,0.08)"/>

            <!-- Top Diamond Accent -->
            <polygon points="44,4.5 46.2,7.4 44,9.8 41.8,7.4" fill="#FFFFFF"/>

            <!-- Center 3D Sculpted Chess Piece -->
            <g transform="translate(0, -3.5) scale(0.96)" style="transform-origin: 44px 40px;">
                ${getRankPiece3DCoinGeometry(cleanId, uid, subTierNum)}
            </g>

            <!-- Clean Curved Bottom Rank Label Plaque -->
            <rect x="17" y="67.5" width="54" height="13.5" rx="6.75" fill="#09090B" stroke="url(#luxCrestRing_${uid})" stroke-width="1.4"/>
            <text x="44" y="76.6" font-family="Plus Jakarta Sans, sans-serif" font-size="${tierTag.length > 9 ? '6.0' : '7.0'}" font-weight="800" letter-spacing="1.0" text-anchor="middle" fill="#FFFFFF">${tierTag}</text>
        </svg>
    `;
}

// =========================================================================
// 7. PERSONAL ARMORY — Sovereign Loadout & Regalia Command Center
// =========================================================================
var _activeArmoryFilter = 'all';

function openCollectionModal(filterCat) {
    if (filterCat) _activeArmoryFilter = filterCat;
    closeProfilePanel();
    const modal = document.getElementById('collection-modal');
    if (modal) {
        const card = modal.querySelector('.profile-card');
        if (card) {
            card.style.maxWidth = '820px';
            card.style.width = '95%';
        }
    }
    showModal('collection-modal');
    renderCollectionItems();
}

function closeCollectionModal() {
    closeModal('collection-modal');
}

function setArmoryCategoryFilter(cat) {
    _activeArmoryFilter = cat || 'all';
    renderCollectionItems();
}
window.setArmoryCategoryFilter = setArmoryCategoryFilter;

function renderCollectionItems() {
    const scroller = document.getElementById('collection-items-scroller');
    if (!scroller) return;
    // Override inline 2-col grid on #collection-items-scroller so we can render Loadout Header + Tabs + Responsive Grid
    scroller.style.display = 'flex';
    scroller.style.flexDirection = 'column';
    scroller.style.gap = '14px';
    scroller.innerHTML = '';

    const acc = FtechSystem.account || {};
    const allUnlockedIds = new Set([
        ...(Array.isArray(acc.inventory) ? acc.inventory : []),
        ...(Array.isArray(acc.unlockedPieceModels) ? acc.unlockedPieceModels : []),
        ...(Array.isArray(acc.unlockedPawnModels) ? acc.unlockedPawnModels : []),
        'avatar_pawn', 'frame_none', 'title_novice', 'skin_default', 'board_default', 'theme_default', 'sound_default', 'emote_gg'
    ]);

    const cat = FtechSystem.catalog || {};
    // Gather all 3D Piece Models across all 6 piece types
    const pieceModelsFlat = [];
    if (cat.pieceModels && typeof cat.pieceModels === 'object') {
        Object.keys(cat.pieceModels).forEach(pType => {
            (cat.pieceModels[pType] || []).forEach(m => {
                pieceModelsFlat.push({ ...m, _armoryCat: 'models', pieceType: pType });
            });
        });
    }

    const tagCat = (arr, cName) => (Array.isArray(arr) ? arr.map(x => ({ ...x, _armoryCat: cName })) : []);
    const allCatalogItems = [
        ...pieceModelsFlat,
        ...tagCat(cat.avatars, 'avatars'),
        ...tagCat(cat.frames, 'frames'),
        ...tagCat(cat.titles, 'titles'),
        ...tagCat(cat.themes, 'themes'),
        ...tagCat(cat.skins, 'skins'),
        ...tagCat(cat.boards, 'boards'),
        ...tagCat(cat.sounds, 'sounds'),
        ...tagCat(cat.emotes, 'emotes')
    ];

    const ownedItems = allCatalogItems.filter(item => item && allUnlockedIds.has(item.id));

    // Resolve Active Equipped Regalia Names for Top Loadout Bar
    const eqSkinObj = (cat.skins || []).find(s => s.id === (acc.equippedSkin || acc.skin)) || { name: 'Classic Royal Set' };
    const eqBoardObj = (cat.boards || []).find(b => b.id === (acc.equippedBoard || acc.board)) || { name: 'Sanctuary Board' };
    const eqThemeObj = (cat.themes || []).find(t => t.id === acc.theme) || { name: 'Standard Crest' };
    const eqTitleObj = (cat.titles || []).find(t => t.id === acc.title || t.name === acc.title) || { name: acc.title || 'Novice Duelist' };
    const eqFrameObj = (cat.frames || []).find(f => f.id === acc.frame) || { name: 'Standard Rim' };
    const eqSoundObj = (cat.sounds || []).find(s => s.id === acc.sound) || { name: 'Rosewood & Marble' };

    // 1. Top Active Equipped Loadout Deck + Category Filter Bar
    const topDeck = document.createElement('div');
    topDeck.className = 'sovereign-armory-command-deck';
    topDeck.innerHTML = `
        <div class="armory-loadout-header">
            <div>
                <span class="ach-summary-kicker">ACTIVE LOADOUT</span>
                <h4 class="ach-summary-title">${ownedItems.length} UNLOCKED</h4>
            </div>
            <button class="btn btn-outline armory-emporium-jump-btn" onclick="closeCollectionModal(); openStorePanel();">
                ${getInlineRoyalIconSVG('bag', 13)} STORE
            </button>
        </div>
        <div class="armory-active-slots-strip">
            <div class="armory-slot-chip" onclick="setArmoryCategoryFilter('skins')">
                <span>SKIN</span>
                <strong>${eqSkinObj.name}</strong>
            </div>
            <div class="armory-slot-chip" onclick="setArmoryCategoryFilter('boards')">
                <span>BOARD</span>
                <strong>${eqBoardObj.name}</strong>
            </div>
            <div class="armory-slot-chip" onclick="setArmoryCategoryFilter('themes')">
                <span>CREST</span>
                <strong>${eqThemeObj.name}</strong>
            </div>
            <div class="armory-slot-chip" onclick="setArmoryCategoryFilter('titles')">
                <span>TITLE</span>
                <strong>${eqTitleObj.name}</strong>
            </div>
            <div class="armory-slot-chip" onclick="setArmoryCategoryFilter('frames')">
                <span>FRAME</span>
                <strong>${eqFrameObj.name}</strong>
            </div>
            <div class="armory-slot-chip" onclick="setArmoryCategoryFilter('sounds')">
                <span>SOUND</span>
                <strong>${eqSoundObj.name}</strong>
            </div>
        </div>
        <div class="ach-category-tabs-row armory-filter-tabs-row">
            <button class="ach-cat-tab ${_activeArmoryFilter === 'all' ? 'active' : ''}" onclick="setArmoryCategoryFilter('all')">ALL (${ownedItems.length})</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'models' ? 'active' : ''}" onclick="setArmoryCategoryFilter('models')">${getInlineRoyalIconSVG('pawn', 12)} PIECES</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'skins' ? 'active' : ''}" onclick="setArmoryCategoryFilter('skins')">${getInlineRoyalIconSVG('palette', 12)} SKINS</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'boards' ? 'active' : ''}" onclick="setArmoryCategoryFilter('boards')">${getInlineRoyalIconSVG('rook', 12)} BOARDS</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'themes' ? 'active' : ''}" onclick="setArmoryCategoryFilter('themes')">${getInlineRoyalIconSVG('king', 12)} CRESTS</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'titles' ? 'active' : ''}" onclick="setArmoryCategoryFilter('titles')">${getInlineRoyalIconSVG('scroll', 12)} TITLES</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'frames' ? 'active' : ''}" onclick="setArmoryCategoryFilter('frames')">${getInlineRoyalIconSVG('frame', 12)} FRAMES</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'sounds' ? 'active' : ''}" onclick="setArmoryCategoryFilter('sounds')">${getInlineRoyalIconSVG('sound', 12)} SOUNDS</button>
            <button class="ach-cat-tab ${_activeArmoryFilter === 'emotes' ? 'active' : ''}" onclick="setArmoryCategoryFilter('emotes')">${getInlineRoyalIconSVG('emote', 12)} EMOJI</button>
        </div>
    `;
    scroller.appendChild(topDeck);

    const filteredItems = ownedItems.filter(item => _activeArmoryFilter === 'all' || item._armoryCat === _activeArmoryFilter);

    if (filteredItems.length === 0) {
        const emptyBox = document.createElement('div');
        emptyBox.className = 'luxury-empty-state';
        emptyBox.innerHTML = `
            <div style="margin-bottom:10px;">No items unlocked in this category.</div>
            <button class="btn btn-primary" style="width:auto; padding:8px 18px; font-size:10px;" onclick="closeCollectionModal(); openStorePanel();">OPEN STORE</button>
        `;
        scroller.appendChild(emptyBox);
        return;
    }

    const grid = document.createElement('div');
    grid.className = 'sovereign-armory-items-grid';

    filteredItems.forEach((item, idx) => {
        const cType = item._armoryCat;
        const eqModels = acc.equippedPieceModels || {};
        const isEquipped =
            (cType === 'models' && eqModels[item.pieceType || 'pawn'] === item.id) ||
            (cType === 'avatars' && acc.avatar === item.id) ||
            (cType === 'frames' && acc.frame === item.id) ||
            (cType === 'titles' && (acc.title === item.id || acc.title === item.name)) ||
            (cType === 'themes' && acc.theme === item.id) ||
            (cType === 'skins' && (acc.equippedSkin === item.id || acc.skin === item.id)) ||
            (cType === 'boards' && (acc.equippedBoard === item.id || acc.board === item.id)) ||
            (cType === 'sounds' && acc.sound === item.id) ||
            (cType === 'emotes' && Array.isArray(acc.equippedEmotes) && acc.equippedEmotes.includes(item.id));

        const card = document.createElement('div');
        card.className = 'store-item luxury-emporium-card armory-item-card ' + (isEquipped ? 'is-equipped' : '');

        let visual = '';
        if (cType === 'models') {
            const tierVal = Math.min(5, Math.max(0, Number(item.tier || 0)));
            visual = `
                <div class="pawn-3d-stage-wrap" style="width:94px; height:94px; margin:2px auto;">
                    <canvas class="pawn-3d-preview-canvas" width="128" height="128" data-piece-type="${item.pieceType || 'pawn'}" data-pawn-tier="${tierVal}"></canvas>
                </div>
            `;
        } else if (cType === 'frames') {
            visual = (typeof window.generateChessFrameSVG === 'function')
                ? `<div class="chess-frame-collection-preview" style="width:68px; height:68px; margin:4px auto;">${window.generateChessFrameSVG(item, { overlayOnly: false })}</div>`
                : `<div class="store-frame-preview" style="width:42px; height:42px; border:3px solid ${item.border || '#E4E4E7'}; border-radius:50%; margin:8px auto;"></div>`;
        } else if (cType === 'titles' && typeof window.generateChessTitleBannerHTML === 'function') {
            visual = `<div style="margin:6px auto; transform:scale(0.92);">${window.generateChessTitleBannerHTML(item, { mode: 'store' })}</div>`;
        } else if (cType === 'themes' && typeof window.generateProfilePrestigeBadgeSVG === 'function') {
            visual = `<div class="armory-visual-box" style="height:64px; display:flex; align-items:center; justify-content:center;">${window.generateProfilePrestigeBadgeSVG(item, 'store')}</div>`;
        } else if (cType === 'skins') {
            const pCol = item.primaryColor || '#E4E4E7';
            const sCol = item.secondaryColor || '#18181D';
            visual = `
                <div class="armory-skin-preview-chip" style="background:linear-gradient(135deg, ${sCol}, #09080E); border:1.5px solid ${pCol}; border-radius:10px; padding:8px; width:64px; height:64px; margin:4px auto; display:flex; align-items:center; justify-content:center;">
                    ${generateHudRankCoinSVG('king', null, 3)}
                </div>
            `;
        } else if (item.icon) {
            visual = `<div class="luxury-store-visual" style="font-size:28px; margin:6px auto;">${item.icon}</div>`;
        } else {
            visual = `<div class="luxury-title-plaque">${item.name.toUpperCase()}</div>`;
        }

        const catBadgeMap = {
            models: `3D ${(item.pieceType || 'PAWN').toUpperCase()}`,
            avatars: 'AVATAR CREST',
            frames: 'ROYAL FRAME',
            titles: 'TITLE BANNER',
            themes: 'PRESTIGE BATCH',
            skins: '6-PIECE SKIN',
            boards: '3D ARENA BOARD',
            sounds: 'ACOUSTIC PACK',
            emotes: 'MATCH EMOJI'
        };

        card.innerHTML = `
            <div class="armory-card-top-meta">
                <span class="armory-cat-pill">${catBadgeMap[cType] || 'REGALIA'}</span>
                <span class="armory-rarity-pill">${(item.rarity || 'Royal').toUpperCase()}</span>
            </div>
            <div class="armory-card-visual-center">
                ${visual}
                <div class="luxury-store-item-name" style="margin-top:6px;">${item.name}</div>
                <div style="font-size:9px; color:rgba(255,255,255,0.58); min-height:13px;">${item.subtitle || item.polyBadge || ''}</div>
            </div>
            <div style="margin-top:10px; width:100%;">
                ${isEquipped ? `
                    <span class="luxury-equipped-pill" style="display:block; text-align:center; width:100%;">✓ EQUIPPED IN LOADOUT</span>
                ` : `
                    <button class="btn btn-primary" onclick="equipCollectedV3Item('${item.id}', '${cType}', '${item.pieceType || ''}')" style="font-size:9.5px; padding:7px 0; width:100%;">EQUIP REGALIA</button>
                `}
            </div>
        `;
        grid.appendChild(card);
    });

    scroller.appendChild(grid);
    requestAnimationFrame(() => startPawnPreviewLoop());
}

function equipCollectedV3Item(id, explicitCat, pieceType) {
    const acc = FtechSystem.account;
    const cat = FtechSystem.catalog || {};
    let category = explicitCat || 'avatars';

    if (!explicitCat) {
        if ((cat.frames || []).some(f => f.id === id)) category = 'frames';
        else if ((cat.titles || []).some(t => t.id === id)) category = 'titles';
        else if ((cat.themes || []).some(t => t.id === id)) category = 'themes';
        else if ((cat.skins || []).some(s => s.id === id)) category = 'skins';
        else if ((cat.boards || []).some(b => b.id === id)) category = 'boards';
        else if ((cat.sounds || []).some(s => s.id === id)) category = 'sounds';
        else if ((cat.emotes || []).some(e => e.id === id)) category = 'emotes';
    }

    if (category === 'models') {
        const pType = pieceType || String(id).split('_')[0] || 'pawn';
        if (!acc.equippedPieceModels) acc.equippedPieceModels = {};
        acc.equippedPieceModels[pType] = id;
        if (pType === 'pawn') acc.equippedPawnModel = id;
        FtechSystem.saveData();
        if (typeof window.refresh3DBoardPieceModels === 'function') window.refresh3DBoardPieceModels();
    } else if (category === 'boards') {
        acc.equippedBoard = id;
        acc.board = id;
        FtechSystem.saveData();
        if (typeof applyBoardSkin === 'function') applyBoardSkin();
        if (typeof window.refreshVisual3DBoardSkin === 'function') window.refreshVisual3DBoardSkin();
        if (typeof window.refreshVisualMaxBoardSkin === 'function') window.refreshVisualMaxBoardSkin();
    } else if (category === 'skins') {
        acc.equippedSkin = id;
        acc.skin = id;
        FtechSystem.saveData();
        if (typeof applyBoardSkin === 'function') applyBoardSkin();
        if (typeof window.refresh3DBoardPieceModels === 'function') window.refresh3DBoardPieceModels();
    } else if (category === 'themes') {
        acc.theme = id;
        FtechSystem.saveData();
    } else if (category === 'sounds') {
        acc.sound = id;
        FtechSystem.saveData();
    } else if (category === 'emotes') {
        if (!Array.isArray(acc.equippedEmotes)) acc.equippedEmotes = [];
        if (!acc.equippedEmotes.includes(id)) acc.equippedEmotes.unshift(id);
        FtechSystem.saveData();
    } else if (typeof FtechSystem.equipItem === 'function') {
        FtechSystem.equipItem(category, id);
    }

    showToast("🛡️ EQUIPPED TO SOVEREIGN LOADOUT!");
    renderCollectionItems();
    syncLobbyHUD();
}

// =========================================================================
// 8. LEAGUE RANK JOURNEY — Live 3D WebGL Sculpted Sub-Tier Evolution (I < II < III < Elite)
// =========================================================================
function openRankJourneyPanel() {
    const modal = document.getElementById('rank-journey-modal');
    if (modal) {
        const card = modal.querySelector('.profile-card');
        if (card) {
            card.style.maxWidth = '';
            card.style.width = '';
        }
    }
    const rp = Number((FtechSystem.account && FtechSystem.account.rp) || 0);
    const rd = typeof FtechSystem.getRankDetails === 'function' ? FtechSystem.getRankDetails(rp) : { fullLabel: 'PAWN I' };
    const badgeEl = document.getElementById('journey-header-rp-badge');
    if (badgeEl) badgeEl.textContent = `${String(rd.fullLabel || 'PAWN I').toUpperCase()} • ${rp.toLocaleString()} RP`;
    showModal('rank-journey-modal');
    renderRankJourneyLadder();
}

function closeRankJourneyPanel() {
    stopPawnPreviewLoop();
    closeModal('rank-journey-modal');
}

function selectJourneyRankTab(rankId) {
    selectedJourneyRank = rankId;
    renderRankJourneyLadder();
}
window.selectJourneyRankTab = selectJourneyRankTab;

function renderRankJourneyLadder() {
    const listMenu = document.getElementById('journey-ranks-menu');
    if (!listMenu) return;
    listMenu.innerHTML = '';

    const currentRp = Number(FtechSystem.account.rp || 0);
    let activeTabEl = null;

    V3_RANKS.forEach(rank => {
        const unlocked = (currentRp >= rank.rpMin);
        const active = (selectedJourneyRank === rank.id);
        const tierNodes = (FtechSystem.RANK_TIERS || []).filter(t => t.group.toLowerCase() === rank.name.toLowerCase());
        const unlockedSubCount = tierNodes.filter(t => currentRp >= t.minRp).length;

        const el = document.createElement('div');
        el.className = "luxury-journey-tab " + (active ? 'is-active' : '') + (unlocked ? ' is-unlocked' : '');

        el.onclick = () => {
            selectedJourneyRank = rank.id;
            renderRankJourneyLadder();
        };

        const tabDisplayName = rank.id === 'grandmaster' ? 'GM' : rank.name.toUpperCase();
        el.innerHTML = `
            <div class="journey-tab-inner">
                <div class="journey-tab-coin">
                    ${generateHudRankCoinSVG(rank.id, null, Math.max(1, unlockedSubCount || 1))}
                </div>
                <div class="journey-tab-meta">
                    <div class="luxury-journey-tab-title">
                        <span class="journey-tab-name">${tabDisplayName}</span>
                        <span class="journey-tab-count">${unlockedSubCount}/${tierNodes.length || 4}</span>
                    </div>
                    <div class="luxury-journey-tab-sub">${rank.rpMin} RP • ${unlocked ? 'UNLOCKED' : 'LOCKED'}</div>
                </div>
            </div>
        `;

        if (active) activeTabEl = el;
        listMenu.appendChild(el);
    });

    if (activeTabEl && typeof activeTabEl.scrollIntoView === 'function') {
        requestAnimationFrame(() => {
            try {
                activeTabEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            } catch (_) {}
        });
    }

    renderJourneyRankRewards();
}

function renderJourneyRankRewards() {
    const scroller = document.getElementById('journey-rewards-scroller');
    if (!scroller) return;
    scroller.innerHTML = '';

    const rankId = selectedJourneyRank;
    const rankObj = V3_RANKS.find(r => r.id === rankId);
    if (!rankObj) return;

    const rankIdx = Math.max(0, V3_RANKS.findIndex(r => r.id === rankId));
    const baseRewardCoins = 200 + (rankIdx * 150);
    const subTierMultipliers = [1, 1.35, 1.75, 2.5];

    // Map Sub-Tiers (I, II, III, Elite) to Progressive Three.js 3D Sculpted Model Tiers (1 -> 2 -> 3 -> 5)
    const subTier3DModelIndices = [1, 2, 3, 5];
    const subTierPolyBadges = [
        'STAGE I',
        'STAGE II',
        'STAGE III',
        'ELITE IV'
    ];
    const subTierDesignNotes = [
        'Obsidian High-Poly Sculpt',
        'Armored Shield Finish',
        'Winged Royal Crest',
        'Sovereign Elite Crown'
    ];

    const rewardMapping = JOURNEY_REWARDS[rankId] || {
        title: 'Coins Pack',
        rewardCoins: baseRewardCoins,
        border: '#E4E4E7',
        desc: 'Unlock 4 progressive 3D tiers to claim coin rewards.'
    };
    const currentRp = Number(FtechSystem.account.rp || 0);
    const currentRankDetails = FtechSystem.getRankDetails(currentRp);
    const maxTierCoins = Math.round((baseRewardCoins * 2.5) / 50) * 50;

    const tierNodes = (FtechSystem.RANK_TIERS || []).filter(t => t.group.toLowerCase() === rankObj.name.toLowerCase());
    const chainHtml = tierNodes.map((tier, idx) => {
        const unlocked = currentRp >= tier.minRp;
        const tierLabel = tier.label;
        const subTierNum = idx + 1;
        const model3DTier = subTier3DModelIndices[idx] || 1;
        const tierCoinReward = Math.round(( baseRewardCoins * (subTierMultipliers[idx] || 1) ) / 50) * 50;
        const claimed = (FtechSystem.account.claimedRankRewards || []).includes(tierLabel);
        const isCurrent = currentRankDetails.fullLabel === tierLabel;
        const stageNumerals = ['I', 'II', 'III', 'ELITE'];
        return `
            <div class="journey-tier-node subtier-card-lvl-${subTierNum} ${unlocked ? 'unlocked' : 'locked'} ${isCurrent ? 'current' : ''} ${claimed ? 'is-claimed-tier' : ''}">
                <div class="journey-subtier-stage-pill">${subTierPolyBadges[idx] || '3D SCULPT'}</div>
                <div class="pawn-3d-stage-wrap journey-3d-stage-wrap">
                    <canvas class="pawn-3d-preview-canvas" width="136" height="136" data-piece-type="${rankId}" data-pawn-tier="${model3DTier}"></canvas>
                    <div class="pawn-3d-stage-pedestal-glow"></div>
                </div>
                <div class="journey-tier-label">${tierLabel.toUpperCase()} <span class="journey-stage-roman-tag">${stageNumerals[idx] || ''}</span></div>
                <div class="journey-subtier-design-desc">${subTierDesignNotes[idx] || ''}</div>
                <div class="journey-tier-rp">${tier.minRp.toLocaleString()} RP</div>
                <div class="journey-tier-action-wrap">
                    ${unlocked ? (claimed
                        ? '<span class="journey-tier-claimed">✓ CLAIMED</span>'
                        : `<button class="btn btn-primary journey-claim-btn" onclick="claimV3RankRewards('${tierLabel}', ${tierCoinReward})"><span>CLAIM +${tierCoinReward}</span>${getInlineRoyalIconSVG('coin', 12)}</button>`)
                      : `<span class="journey-tier-locked">${getInlineRoyalIconSVG('lock', 11)}<span>+${Math.max(0, tier.minRp - currentRp).toLocaleString()} RP</span></span>`}
                </div>
            </div>
        `;
    }).join('');

    scroller.innerHTML = `
        <div class="journey-rewards-panel">
            <div class="journey-panel-top-header">
                <div class="journey-panel-header-left">
                    <div class="journey-panel-header-coin">
                        ${generateHudRankCoinSVG(rankId, null, 4)}
                    </div>
                    <div class="journey-panel-header-titles">
                        <div class="luxury-kicker">${rankObj.name.toUpperCase()} • 4 STAGES</div>
                        <div class="journey-panel-title-row">
                            <h2 class="journey-panel-title">${rankObj.name.toUpperCase()} TIER</h2>
                        </div>
                        <div class="journey-panel-inline-desc">${rewardMapping.desc}</div>
                    </div>
                </div>
                <div class="journey-panel-header-right">
                    <span class="ach-summary-pct-pill">${currentRp} RP • ${currentRankDetails.fullLabel.toUpperCase()}</span>
                    <span class="journey-up-to-pill">${getInlineRoyalIconSVG('coin', 12)} <span>+${maxTierCoins.toLocaleString()} Max</span></span>
                </div>
            </div>
            <div class="journey-tier-chain journey-four-tier-grid">${chainHtml}</div>
        </div>
    `;

    requestAnimationFrame(() => startPawnPreviewLoop());
}

function claimV3RankRewards(tierLabel, coins) {
    const acc = FtechSystem.account;
    if (!Array.isArray(acc.claimedRankRewards)) acc.claimedRankRewards = [];
    if (acc.claimedRankRewards.includes(tierLabel)) return;
    const claimKey = `rank_journey_${String(tierLabel).replace(/\s+/g, '_').toLowerCase()}`;
    if (window.FtechRewardModalController && window.FtechRewardModalController.isClaimLocked(claimKey)) return;

    const rewardCoins = Number(coins || 200);
    if (typeof FtechSystem.claimRankTierReward === 'function') {
        const prevCoins = acc.coins || 0;
        const ok = FtechSystem.claimRankTierReward(tierLabel);
        if (ok) {
            if ((acc.coins || 0) - prevCoins < rewardCoins) {
                acc.coins = prevCoins + rewardCoins;
                FtechSystem.saveData();
            }
            renderJourneyRankRewards();
            syncLobbyHUD();
            if (window.FtechRewardModalController) {
                window.FtechRewardModalController.presentRewardClaim({
                    claimKey,
                    category: 'RANK MILESTONE',
                    title: `${tierLabel.toUpperCase()} REWARD`,
                    subtitle: 'Sovereign League Progression Bounty Credited to Your Vault',
                    emblemType: getRankCoinTierKey(tierLabel),
                    rewards: [
                        { type: 'coins', amount: rewardCoins, label: '24K GOLD BOUNTY', icon: 'coin' },
                        { type: 'rank', amountText: tierLabel.toUpperCase(), label: 'TIER UNLOCKED', icon: getRankCoinTierKey(tierLabel) }
                    ]
                });
            }
            return;
        }
    }
    acc.claimedRankRewards.push(tierLabel);
    acc.coins = (acc.coins || 0) + rewardCoins;
    FtechSystem.saveData();
    renderJourneyRankRewards();
    syncLobbyHUD();
    if (window.FtechRewardModalController) {
        window.FtechRewardModalController.presentRewardClaim({
            claimKey,
            category: 'RANK MILESTONE',
            title: `${tierLabel.toUpperCase()} REWARD`,
            subtitle: 'Sovereign League Progression Bounty Credited to Your Vault',
            emblemType: getRankCoinTierKey(tierLabel),
            rewards: [
                { type: 'coins', amount: rewardCoins, label: '24K GOLD BOUNTY', icon: 'coin' },
                { type: 'rank', amountText: tierLabel.toUpperCase(), label: 'TIER UNLOCKED', icon: getRankCoinTierKey(tierLabel) }
            ]
        });
    }
}

let matchmakingInterval = null;
let matchmakingSecs = 0;

function startRadarLiveTelemetry() {
    if (matchmakingInterval) clearInterval(matchmakingInterval);
    matchmakingSecs = 1;
    const timerEl = document.getElementById('radar-search-timer');
    const avEl = document.getElementById('radar-my-avatar');
    if (avEl && typeof FtechSystem !== 'undefined' && FtechSystem.account && FtechSystem.catalog) {
        const found = FtechSystem.catalog.avatars.find(a => a.id === FtechSystem.account.avatar);
        if (found) avEl.innerText = found.icon;
    }
    const updateClock = () => {
        if (!timerEl) return;
        const mins = String(Math.floor(matchmakingSecs / 60)).padStart(2, '0');
        const secs = String(matchmakingSecs % 60).padStart(2, '0');
        timerEl.innerText = `⏱ ${mins}:${secs}`;
    };
    updateClock();
    matchmakingInterval = setInterval(() => {
        matchmakingSecs++;
        updateClock();
    }, 1000);
}

function openQuickMatchRadar() {
    openRankedMatchMenu();
}

function closeQuickMatchRadar() {
    if (typeof FtechSystem !== 'undefined') {
        FtechSystem._matchmakingCancelled = true;
    }
    if (matchmakingInterval) {
        clearInterval(matchmakingInterval);
        matchmakingInterval = null;
    }
    closeModal('quick-match-modal');
}

// 10. Open Match History Log
function openMatchHistoryPanel() {
    showModal('match-history-modal');
    renderMatchHistoryList();
}

function closeMatchHistoryPanel() {
    closeModal('match-history-modal');
}

let activeArchivesFilter = 'ALL';

function setBattleArchivesFilter(filter) {
    activeArchivesFilter = filter;
    renderMatchHistoryList();
}
window.setBattleArchivesFilter = setBattleArchivesFilter;

function renderMatchHistoryList() {
    const scroller = document.getElementById('v3-history-scroller');
    if (!scroller) return;
    scroller.innerHTML = '';

    const acc = FtechSystem.account || {};
    const history = acc.history || [];
    const totalGames = Math.max(history.length, acc.gamesPlayed || 0);
    const totalWins = Math.max(history.filter(h => h.result === 'WIN').length, acc.wins || 0);
    const winRatio = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 100;
    const rankLabel = acc.rank || 'Pawn I';
    const rpVal = acc.rp || 0;
    const goldVal = (acc.coins !== undefined ? acc.coins : 100).toLocaleString();

    const dashboard = document.createElement('div');
    dashboard.className = 'archives-telemetry-dashboard';
    dashboard.innerHTML = `
        <div class="archives-stat-grid">
            <div class="archives-stat-box">
                <div class="archives-stat-label">TOTAL DUELS</div>
                <div class="archives-stat-val">${totalGames}</div>
                <div class="archives-stat-sub">Sanctuary Record</div>
            </div>
            <div class="archives-stat-box">
                <div class="archives-stat-label">VICTORIES</div>
                <div class="archives-stat-val" style="color:#FFFFFF;">${totalWins}</div>
                <div class="archives-stat-sub">Win Ratio ${winRatio}%</div>
            </div>
            <div class="archives-stat-box">
                <div class="archives-stat-label">CURRENT STANDING</div>
                <div class="archives-stat-val">${rankLabel.toUpperCase()}</div>
                <div class="archives-stat-sub">${rpVal} RP • LVL ${acc.level || 1}</div>
            </div>
            <div class="archives-stat-box">
                <div class="archives-stat-label">TREASURY COINS</div>
                <div class="archives-stat-val" style="color:#FFFFFF;">${goldVal}</div>
                <div class="archives-stat-sub">Official Mint</div>
            </div>
        </div>
        <div class="archives-filter-bar">
            <button type="button" class="archives-filter-pill ${activeArchivesFilter === 'ALL' ? 'is-active' : ''}" onclick="setBattleArchivesFilter('ALL')">ALL (${history.length})</button>
            <button type="button" class="archives-filter-pill ${activeArchivesFilter === 'WIN' ? 'is-active' : ''}" onclick="setBattleArchivesFilter('WIN')">WINS</button>
            <button type="button" class="archives-filter-pill ${activeArchivesFilter === 'RANKED' ? 'is-active' : ''}" onclick="setBattleArchivesFilter('RANKED')">RANKED</button>
        </div>
    `;
    scroller.appendChild(dashboard);

    const filtered = history.filter(log => {
        if (activeArchivesFilter === 'WIN') return log.result === 'WIN';
        if (activeArchivesFilter === 'RANKED') return (log.mode || '').toUpperCase().includes('RANK') || (log.mode || '').toUpperCase().includes('AI');
        return true;
    });

    if (filtered.length === 0) {
        const emptyChronicle = document.createElement('div');
        emptyChronicle.className = 'archives-showcase-empty';
        emptyChronicle.innerHTML = `
            <div class="archives-empty-hero">
                <div class="archives-empty-crest">${generateHudRankCoinSVG(getRankCoinTierKey(rankLabel))}</div>
                <div class="archives-empty-text">
                    <div class="archives-empty-title">NO MATCHES YET</div>
                    <div class="archives-empty-desc">Play a match to track your wins, RP progress, and coin rewards here.</div>
                </div>
            </div>
            <div class="archives-quick-launch-row">
                <button type="button" class="social-action-btn social-btn-gold" onclick="closeMatchHistoryModal(); if(typeof startRankedFlow==='function') startRankedFlow();">⚔️ RANKED</button>
                <button type="button" class="social-action-btn social-btn-outline" onclick="closeMatchHistoryModal(); if(typeof openAiDifficultyModal==='function') openAiDifficultyModal();">🤖 PLAY AI</button>
                <button type="button" class="social-action-btn social-btn-outline" onclick="closeMatchHistoryModal(); if(typeof openOnlineModeModal==='function') openOnlineModeModal();">🌐 ONLINE</button>
            </div>
        `;
        scroller.appendChild(emptyChronicle);
        return;
    }

    filtered.forEach((log, idx) => {
        const isWin = log.result === 'WIN';
        const isLoss = log.result === 'LOSS';
        const badgeColor = isWin ? '#FFFFFF' : (isLoss ? '#FCA5A5' : '#D4D4D8');
        const card = document.createElement('div');
        card.className = 'archives-match-row ' + (isWin ? 'is-win-row' : '');
        card.innerHTML = `
            <div class="archives-match-left">
                <div class="archives-match-coin">${generateHudRankCoinSVG(isWin ? 'queen' : 'knight')}</div>
                <div>
                    <div class="archives-match-vs">
                        <span>VS ${(log.opponent || 'GRANDMASTER').toUpperCase()}</span>
                        <span class="social-rank-pill">${(log.mode || '3D ARENA').toUpperCase()}</span>
                    </div>
                    <div class="archives-match-date">${log.date || 'Recent Sanctuary Match'} &bull; Duel #${filtered.length - idx}</div>
                </div>
            </div>
            <div class="archives-match-right">
                <span class="archives-result-badge" style="color:${badgeColor};">${log.result}</span>
                <div class="archives-payout-line">+${log.coins || 0} GOLD &bull; +${log.xp || 0} XP</div>
            </div>
        `;
        scroller.appendChild(card);
    });
}

// Game Settings Screen Modal — Clean Tournament Preferences
function openSettingsPanel() {
    const existing = document.getElementById('settings-form-modal');
    if (existing) existing.remove();

    const box = document.createElement('div');
    box.id = 'settings-form-modal';
    box.className = 'modal-overlay';

    const soundChecked = (typeof AudioManager !== 'undefined' && AudioManager.soundEnabled !== false) ? 'checked' : '';
    const volVal = (typeof AudioManager !== 'undefined' && AudioManager.volume !== undefined) ? AudioManager.volume : 0.85;
    const bgmChecked = (typeof AudioManager !== 'undefined' && AudioManager.bgmEnabled !== false) ? 'checked' : '';
    const bgmVolVal = (typeof AudioManager !== 'undefined' && AudioManager.bgmVolume !== undefined) ? AudioManager.bgmVolume : 0.85;
    const uiClickChecked = (typeof AudioManager !== 'undefined' && AudioManager.uiClickEnabled !== false) ? 'checked' : '';
    const particleChecked = (window.particleEnabled !== false) ? 'checked' : '';
    const cameraChecked = (window.cameraTrackingEnabled !== false) ? 'checked' : '';
    const perfChecked = (localStorage.getItem('performanceMode') === 'true') ? 'checked' : '';

    const leftHandChecked = (localStorage.getItem('leftHandMode') === 'true') ? 'checked' : '';
    const hcChecked = (localStorage.getItem('highContrastMode') === 'true') ? 'checked' : '';
    const rmChecked = (localStorage.getItem('reducedMotionMode') === 'true') ? 'checked' : '';

    const acc = (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? FtechSystem.account : {};
    const allSounds = (typeof FtechSystem !== 'undefined' && FtechSystem.catalog && Array.isArray(FtechSystem.catalog.sounds))
        ? FtechSystem.catalog.sounds
        : [{ id: 'sound_default', name: 'Grandmaster Rosewood & Marble' }];
    const inv = new Set([...(Array.isArray(acc.inventory) ? acc.inventory : []), 'sound_default']);
    const activeSoundId = acc.sound || 'sound_default';
    const soundOptionsHtml = allSounds.map(s => {
        const owned = inv.has(s.id);
        return `<option value="${s.id}" ${s.id === activeSoundId ? 'selected' : ''} ${!owned ? 'disabled' : ''}>${s.name}${!owned ? ' (Locked)' : ''}</option>`;
    }).join('');

    const rawViewMode = localStorage.getItem('preferredBoardViewMode') || window.currentBoardViewMode || 'visual3d';
    const currentViewMode = typeof window.normalizeBoardViewMode === 'function' ? window.normalizeBoardViewMode(rawViewMode) : rawViewMode;
    const currentAiDiff = (typeof FtechSystem !== 'undefined' && FtechSystem.computerDifficulty) ? FtechSystem.computerDifficulty : 'medium';

    box.innerHTML = `
        <div class="profile-card pro-settings-modal-card">
            <div class="pro-settings-topbar">
                <div class="pro-settings-title-group">
                    <span class="pro-settings-icon-badge" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                            <circle cx="12" cy="12" r="3" stroke="#FFFFFF" stroke-width="1.9"/>
                            <path d="M19.4 15A1.65 1.65 0 0 0 19.7 16.8L19.8 16.9A2 2 0 1 1 17 19.7L16.9 19.6A1.65 1.65 0 0 0 15.1 19.3A1.65 1.65 0 0 0 14 20.8V21A2 2 0 1 1 10 21V20.9A1.65 1.65 0 0 0 8.9 19.4A1.65 1.65 0 0 0 7.1 19.7L7 19.8A2 2 0 1 1 4.2 17L4.3 16.9A1.65 1.65 0 0 0 4.6 15.1A1.65 1.65 0 0 0 3.1 14H3A2 2 0 1 1 3 10H3.1A1.65 1.65 0 0 0 4.6 8.9A1.65 1.65 0 0 0 4.3 7.1L4.2 7A2 2 0 1 1 7 4.2L7.1 4.3A1.65 1.65 0 0 0 8.9 4.6H9A1.65 1.65 0 0 0 10 3.1V3A2 2 0 1 1 14 3V3.1A1.65 1.65 0 0 0 15.1 4.6A1.65 1.65 0 0 0 16.9 4.3L17 4.2A2 2 0 1 1 19.8 7L19.7 7.1A1.65 1.65 0 0 0 19.4 8.9V9A1.65 1.65 0 0 0 20.9 10H21A2 2 0 1 1 21 14H20.9A1.65 1.65 0 0 0 19.4 15Z" stroke="#D4D4D8" stroke-width="1.6"/>
                        </svg>
                    </span>
                    <div>
                        <h3 class="pro-settings-heading">Settings</h3>
                        <p class="pro-settings-sub">Audio, display, graphics, and controls</p>
                    </div>
                </div>
                <button type="button" class="modal-close-btn red-close-box-btn pro-settings-close-btn" onclick="closeSettingsModal()" aria-label="Close Settings" title="Close">✕</button>
            </div>

            <div class="pro-settings-body">
                <!-- SECTION 1: AUDIO -->
                <section class="pro-settings-section">
                    <div class="pro-section-head">
                        <span class="pro-section-label">Audio &amp; Music</span>
                        <div class="pro-section-actions">
                            <button type="button" class="pro-mini-btn" onclick="previewSettingsRoyalBgm()">▶ Music</button>
                            <button type="button" class="pro-mini-btn" onclick="previewSettingsCheckmateFanfare()">▶ Fanfare</button>
                        </div>
                    </div>

                    <div class="pro-settings-group">
                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Lobby Music</span>
                                <span class="pro-setting-desc">Plays in lobby and auto-mutes during matches</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-bgm-check" ${bgmChecked} onchange="if(typeof AudioManager!=='undefined') AudioManager.setBgmEnabled(this.checked);">
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>

                        <div class="pro-setting-row is-slider-row">
                            <div class="pro-slider-head">
                                <span class="pro-setting-title">Music Volume</span>
                                <strong id="settings-bgm-vol-pct" class="pro-mono-val">${Math.round(bgmVolVal * 100)}%</strong>
                            </div>
                            <input type="range" class="pro-range" id="settings-bgm-volume-range" min="0" max="1" step="0.05" value="${bgmVolVal}"
                                   oninput="document.getElementById('settings-bgm-vol-pct').innerText = Math.round(this.value*100)+'%'; if(typeof AudioManager!=='undefined') AudioManager.setBgmVolume(parseFloat(this.value));">
                        </div>

                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Chess Sound Effects</span>
                                <span class="pro-setting-desc">Piece moves, captures, check, and victory cues</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-sfx-check" ${soundChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>

                        <div class="pro-setting-row is-slider-row">
                            <div class="pro-slider-head">
                                <span class="pro-setting-title">Effects Volume</span>
                                <strong id="settings-sfx-vol-pct" class="pro-mono-val">${Math.round(volVal * 100)}%</strong>
                            </div>
                            <input type="range" class="pro-range" id="settings-volume-range" min="0" max="1" step="0.05" value="${volVal}"
                                   oninput="document.getElementById('settings-sfx-vol-pct').innerText = Math.round(this.value*100)+'%'; if(typeof AudioManager!=='undefined') AudioManager.setVolume(parseFloat(this.value));">
                        </div>

                        <div class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Sound Pack</span>
                                <span class="pro-setting-desc">Active acoustic set from Emporium</span>
                            </div>
                            <select id="settings-sound-pack-select" class="pro-select">${soundOptionsHtml}</select>
                        </div>

                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Interface Click Sounds</span>
                                <span class="pro-setting-desc">Subtle feedback on menus and tabs</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-uiclick-check" ${uiClickChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>
                    </div>
                </section>

                <!-- SECTION 2: BOARD & GRAPHICS -->
                <section class="pro-settings-section">
                    <div class="pro-section-head">
                        <span class="pro-section-label">Board &amp; Graphics</span>
                    </div>

                    <div class="pro-settings-group">
                        <div class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Default Arena View</span>
                                <span class="pro-setting-desc">Preferred perspective when starting a match</span>
                            </div>
                            <select id="settings-viewmode-select" class="pro-select">
                                <option value="board2d" ${currentViewMode === 'board2d' ? 'selected' : ''}>2D Classic</option>
                                <option value="board2dmax" ${currentViewMode === 'board2dmax' ? 'selected' : ''}>2D Max</option>
                                <option value="visual3d" ${currentViewMode === 'visual3d' ? 'selected' : ''}>3D</option>
                                <option value="visualmax" ${currentViewMode === 'visualmax' ? 'selected' : ''}>3D Max</option>
                            </select>
                        </div>

                        <div class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Default AI Strength</span>
                                <span class="pro-setting-desc">Engine difficulty for solo matches</span>
                            </div>
                            <select id="settings-aidiff-select" class="pro-select">
                                <option value="easy" ${currentAiDiff === 'easy' ? 'selected' : ''}>Beginner</option>
                                <option value="medium" ${currentAiDiff === 'medium' ? 'selected' : ''}>Tactician</option>
                                <option value="hard" ${currentAiDiff === 'hard' ? 'selected' : ''}>Master</option>
                                <option value="grandmaster" ${currentAiDiff === 'grandmaster' ? 'selected' : ''}>Grandmaster</option>
                            </select>
                        </div>

                        <div class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Graphics Quality</span>
                                <span class="pro-setting-desc">3D resolution scaling and shadows</span>
                            </div>
                            <select id="settings-gfx-preset-select" class="pro-select" onchange="onSettingsGfxPresetChange(this.value)">
                                <option value="Auto" ${(typeof FtechGraphicsEngine !== 'undefined' && FtechGraphicsEngine.selectedMode === 'Auto') ? 'selected' : ''}>Auto</option>
                                <option value="Low" ${(typeof FtechGraphicsEngine !== 'undefined' && (FtechGraphicsEngine.selectedMode === 'Low' || FtechGraphicsEngine.selectedMode === 'Smooth')) ? 'selected' : ''}>Low (Battery)</option>
                                <option value="Normal" ${(typeof FtechGraphicsEngine !== 'undefined' && FtechGraphicsEngine.selectedMode === 'Normal') ? 'selected' : ''}>Normal</option>
                                <option value="High" ${(typeof FtechGraphicsEngine !== 'undefined' && (FtechGraphicsEngine.selectedMode === 'High' || FtechGraphicsEngine.selectedMode === 'Max')) ? 'selected' : ''}>High</option>
                                <option value="Ultra" ${(typeof FtechGraphicsEngine !== 'undefined' && FtechGraphicsEngine.selectedMode === 'Ultra') ? 'selected' : ''}>Ultra</option>
                            </select>
                        </div>

                        <div class="pro-setting-row is-fps-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Target Frame Rate</span>
                                <span class="pro-setting-desc">Smoothness cap for 3D arenas</span>
                            </div>
                            <div class="pro-fps-segment" role="group" aria-label="Target Frame Rate">
                                ${[30, 45, 60, 120].map(fps => {
                                    const isSelected = (typeof FtechGraphicsEngine !== 'undefined' ? FtechGraphicsEngine.selectedFps : 60) === fps;
                                    return `<button type="button" class="pro-fps-btn settings-fps-btn ${isSelected ? 'is-active' : ''}" data-fps="${fps}" onclick="onSettingsTargetFpsChange(${fps})">${fps}</button>`;
                                }).join('')}
                            </div>
                        </div>
                    </div>
                </section>

                <!-- SECTION 3: GAMEPLAY & ACCESSIBILITY -->
                <section class="pro-settings-section">
                    <div class="pro-section-head">
                        <span class="pro-section-label">Gameplay &amp; Accessibility</span>
                    </div>

                    <div class="pro-settings-group">
                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Capture Particle Effects</span>
                                <span class="pro-setting-desc">Visual sparks on captures and checkmates</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-particle-check" ${particleChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>

                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Dynamic 3D Camera</span>
                                <span class="pro-setting-desc">Subtle camera tracking toward active pieces</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-camera-check" ${cameraChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>

                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Performance Mode</span>
                                <span class="pro-setting-desc">Lightweight shaders for mobile battery life</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-performance-check" ${perfChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>

                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Left-Handed Controls</span>
                                <span class="pro-setting-desc">Mirror in-match controls for left-hand reach</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-lefthand-check" ${leftHandChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>

                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">High Contrast Board</span>
                                <span class="pro-setting-desc">Stronger coordinate and piece outlines</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-highcontrast-check" ${hcChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>

                        <label class="pro-setting-row">
                            <div class="pro-setting-copy">
                                <span class="pro-setting-title">Reduced Motion</span>
                                <span class="pro-setting-desc">Minimize animations and camera sweeps</span>
                            </div>
                            <span class="pro-switch">
                                <input type="checkbox" id="settings-reducedmotion-check" ${rmChecked}>
                                <span class="pro-switch-track"></span>
                            </span>
                        </label>
                    </div>
                </section>
            </div>

            <div class="pro-settings-footer">
                <button type="button" class="btn btn-outline pro-settings-reset-btn" onclick="resetAtelierSettingsDefaults()">Reset Defaults</button>
                <button type="button" class="btn btn-primary pro-settings-save-btn" onclick="saveSettingsForm()">Save Settings</button>
            </div>
        </div>
    `;
    document.getElementById('app').appendChild(box);
}

function previewSettingsRoyalBgm() {
    if (typeof AudioManager === 'undefined') return;
    AudioManager.setBgmEnabled(true);
    const bgmCheck = document.getElementById('settings-bgm-check');
    if (bgmCheck) bgmCheck.checked = true;
    AudioManager.startLobbyBGM(true);
    showToast("🎻 PLAYING IMPERIAL PALACE ROYAL SYMPHONY BGM");
}
window.previewSettingsRoyalBgm = previewSettingsRoyalBgm;

function previewSettingsCheckmateFanfare() {
    if (typeof AudioManager === 'undefined') return;
    if (typeof AudioManager.playVictory === 'function') {
        AudioManager.playVictory();
    } else if (typeof AudioManager.playMove === 'function') {
        AudioManager.playMove();
    }
    showToast("🎺 AUDITIONING ROYAL VICTORY ACOUSTICS");
}
window.previewSettingsCheckmateFanfare = previewSettingsCheckmateFanfare;

function resetAtelierSettingsDefaults() {
    const bgmCheck = document.getElementById('settings-bgm-check');
    const bgmVolRange = document.getElementById('settings-bgm-volume-range');
    const sfxCheck = document.getElementById('settings-sfx-check');
    const volumeRange = document.getElementById('settings-volume-range');
    const uiClickCheck = document.getElementById('settings-uiclick-check');
    const particleCheck = document.getElementById('settings-particle-check');
    const cameraCheck = document.getElementById('settings-camera-check');
    const perfCheck = document.getElementById('settings-performance-check');
    const leftHandCheck = document.getElementById('settings-lefthand-check');
    const hcCheck = document.getElementById('settings-highcontrast-check');
    const rmCheck = document.getElementById('settings-reducedmotion-check');

    if (bgmCheck) bgmCheck.checked = true;
    if (bgmVolRange) {
        bgmVolRange.value = '0.85';
        const pct = document.getElementById('settings-bgm-vol-pct');
        if (pct) pct.innerText = '85%';
    }
    if (sfxCheck) sfxCheck.checked = true;
    if (volumeRange) {
        volumeRange.value = '0.85';
        const pct = document.getElementById('settings-sfx-vol-pct');
        if (pct) pct.innerText = '85%';
    }
    if (uiClickCheck) uiClickCheck.checked = true;
    if (particleCheck) particleCheck.checked = true;
    if (cameraCheck) cameraCheck.checked = true;
    if (perfCheck) perfCheck.checked = false;
    if (leftHandCheck) leftHandCheck.checked = false;
    if (hcCheck) hcCheck.checked = false;
    if (rmCheck) rmCheck.checked = false;
    showToast("↺ RESTORED DEFAULT ROYAL ATELIER CALIBRATION");
}
window.resetAtelierSettingsDefaults = resetAtelierSettingsDefaults;

function saveSettingsForm() {
    const bgmCheck = document.getElementById('settings-bgm-check');
    const bgmVolRange = document.getElementById('settings-bgm-volume-range');
    const sfxCheck = document.getElementById('settings-sfx-check');
    const volumeRange = document.getElementById('settings-volume-range');
    const uiClickCheck = document.getElementById('settings-uiclick-check');
    const particleCheck = document.getElementById('settings-particle-check');
    const cameraCheck = document.getElementById('settings-camera-check');
    const perfCheck = document.getElementById('settings-performance-check');
    const soundPackSel = document.getElementById('settings-sound-pack-select');
    const viewModeSel = document.getElementById('settings-viewmode-select');
    const aiDiffSel = document.getElementById('settings-aidiff-select');

    if (typeof AudioManager !== 'undefined') {
        if (bgmCheck) AudioManager.setBgmEnabled(bgmCheck.checked);
        if (bgmVolRange) AudioManager.setBgmVolume(parseFloat(bgmVolRange.value));
        if (sfxCheck) AudioManager.soundEnabled = sfxCheck.checked;
        if (volumeRange) AudioManager.setVolume(parseFloat(volumeRange.value));
        if (uiClickCheck) AudioManager.uiClickEnabled = uiClickCheck.checked;
        AudioManager.savePreferences();
    }

    if (soundPackSel && typeof FtechSystem !== 'undefined' && FtechSystem.account) {
        FtechSystem.account.sound = soundPackSel.value;
        FtechSystem.saveData();
    }

    if (viewModeSel && viewModeSel.value) {
        localStorage.setItem('preferredBoardViewMode', viewModeSel.value);
        window.currentBoardViewMode = viewModeSel.value;
        if (typeof window.setBoardViewMode === 'function') {
            try { window.setBoardViewMode(viewModeSel.value); } catch (e) {}
        }
    }

    if (aiDiffSel && aiDiffSel.value && typeof FtechSystem !== 'undefined') {
        FtechSystem.computerDifficulty = aiDiffSel.value;
    }

    if (particleCheck) window.particleEnabled = particleCheck.checked;
    if (cameraCheck) window.cameraTrackingEnabled = cameraCheck.checked;

    const gfxPresetSel = document.getElementById('settings-gfx-preset-select');
    if (gfxPresetSel && gfxPresetSel.value && typeof FtechGraphicsEngine !== 'undefined') {
        FtechGraphicsEngine.applyPreset(gfxPresetSel.value);
    }

    if (perfCheck) {
        const isPerf = perfCheck.checked;
        localStorage.setItem('performanceMode', isPerf ? 'true' : 'false');
        if (isPerf) {
            document.body.classList.add('performance-mode');
            window.particleEnabled = false;
        } else {
            document.body.classList.remove('performance-mode');
            window.particleEnabled = particleCheck ? particleCheck.checked : true;
        }
    }

    const leftHandCheck = document.getElementById('settings-lefthand-check');
    if (leftHandCheck) {
        localStorage.setItem('leftHandMode', leftHandCheck.checked ? 'true' : 'false');
        if (leftHandCheck.checked) document.body.classList.add('left-hand-mode');
        else document.body.classList.remove('left-hand-mode');
    }

    const hcCheck = document.getElementById('settings-highcontrast-check');
    if (hcCheck) {
        localStorage.setItem('highContrastMode', hcCheck.checked ? 'true' : 'false');
        if (hcCheck.checked) document.body.classList.add('high-contrast-mode');
        else document.body.classList.remove('high-contrast-mode');
    }

    const rmCheck = document.getElementById('settings-reducedmotion-check');
    if (rmCheck) {
        localStorage.setItem('reducedMotionMode', rmCheck.checked ? 'true' : 'false');
        if (rmCheck.checked) document.body.classList.add('reduced-motion-mode');
        else document.body.classList.remove('reduced-motion-mode');
    }

    showToast("⚙️ ENGINE & ATELIER CONFIGURATION APPLIED!");
    closeSettingsModal();
}

function closeSettingsModal() {
    const el = document.getElementById('settings-form-modal');
    if (el) el.remove();
}

// -----------------------------------------------------
// RANKS PROMOTION & VICTORY REWARDS OVERLAYS DRIVERS
// -----------------------------------------------------

// Open Match Result Screen overlay with progression bar refills & Particle Celebration Engine
function getMatchResultCrestSVG(modeType) {
    if (modeType === 'victory') {
        return `
            <svg viewBox="0 0 96 96" width="66" height="66" class="result-crest-svg crest-victory-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="resVicGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FFFFFF"/>
                        <stop offset="38%" stop-color="#E4E4E7"/>
                        <stop offset="72%" stop-color="#A1A1AA"/>
                        <stop offset="100%" stop-color="#52525B"/>
                    </linearGradient>
                    <radialGradient id="resVicCore" cx="50%" cy="40%" r="55%">
                        <stop offset="0%" stop-color="#27272A"/>
                        <stop offset="100%" stop-color="#09090B"/>
                    </radialGradient>
                </defs>
                <circle cx="48" cy="48" r="42" fill="url(#resVicCore)" stroke="url(#resVicGold)" stroke-width="2.5"/>
                <circle cx="48" cy="48" r="36" fill="none" stroke="#E4E4E7" stroke-width="1" stroke-dasharray="4 3" opacity="0.75"/>
                <!-- Sovereign Imperial Crown & Trophy -->
                <path d="M22,60 L28,34 L40,45 L48,23 L56,45 L68,34 L74,60 Z" fill="url(#resVicGold)" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/>
                <rect x="25" y="62" width="46" height="7" rx="3" fill="url(#resVicGold)" stroke="#FFFFFF" stroke-width="1.2"/>
                <circle cx="28" cy="30" r="3.2" fill="#FFFFFF"/>
                <circle cx="48" cy="19" r="4" fill="#FFFFFF"/>
                <circle cx="68" cy="30" r="3.2" fill="#FFFFFF"/>
                <polygon points="48,37 52,45 48,53 44,45" fill="#FFFFFF"/>
            </svg>
        `;
    }
    if (modeType === 'defeat') {
        return `
            <svg viewBox="0 0 96 96" width="66" height="66" class="result-crest-svg crest-defeat-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="resDefCrimson" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FF8A80"/>
                        <stop offset="50%" stop-color="#EF5350"/>
                        <stop offset="100%" stop-color="#7F1D1D"/>
                    </linearGradient>
                    <linearGradient id="resDefBronze" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#E4E4E7"/>
                        <stop offset="55%" stop-color="#71717A"/>
                        <stop offset="100%" stop-color="#27272A"/>
                    </linearGradient>
                </defs>
                <circle cx="48" cy="48" r="42" fill="#111115" stroke="url(#resDefCrimson)" stroke-width="2.4"/>
                <circle cx="48" cy="48" r="35" fill="none" stroke="rgba(239,83,80,0.45)" stroke-width="1.2" stroke-dasharray="5 4"/>
                <!-- Crossed Broadswords & Fallen Shield -->
                <path d="M24,72 L70,26 M28,24 L72,68" stroke="url(#resDefBronze)" stroke-width="4" stroke-linecap="round"/>
                <path d="M48,22 L66,30 V48 C66,61 58,70 48,75 C38,70 30,61 30,48 V30 Z" fill="#18181D" stroke="url(#resDefCrimson)" stroke-width="2"/>
                <!-- Tilted Fallen King Silhouette -->
                <g transform="translate(48, 49) rotate(24) translate(-48, -49)">
                    <path d="M48,31 V39 M44,35 H52" stroke="#FFCDD2" stroke-width="2.4" stroke-linecap="round"/>
                    <path d="M40,58 L42,42 H54 L56,58 Z" fill="url(#resDefBronze)" stroke="#FFCDD2" stroke-width="1.4"/>
                    <rect x="38" y="58" width="20" height="4.5" rx="2" fill="url(#resDefCrimson)"/>
                </g>
            </svg>
        `;
    }
    return `
        <svg viewBox="0 0 96 96" width="70" height="70" class="result-crest-svg crest-draw-svg" aria-hidden="true">
            <defs>
                <linearGradient id="resDrawSilver" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="45%" stop-color="#E4E4E7"/>
                    <stop offset="100%" stop-color="#71717A"/>
                </linearGradient>
                <linearGradient id="resDrawGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF"/>
                    <stop offset="40%" stop-color="#D4D4D8"/>
                    <stop offset="75%" stop-color="#A1A1AA"/>
                    <stop offset="100%" stop-color="#52525B"/>
                </linearGradient>
                <radialGradient id="resDrawCore" cx="50%" cy="42%" r="55%">
                    <stop offset="0%" stop-color="#27272A"/>
                    <stop offset="65%" stop-color="#141418"/>
                    <stop offset="100%" stop-color="#09090B"/>
                </radialGradient>
            </defs>
            <!-- Outer 8-Point Royal Accord Star Rosette -->
            <polygon points="48,3 59,14 75,12 79,28 91,39 81,53 85,69 69,75 60,89 48,81 36,89 27,75 11,69 15,53 5,39 17,28 21,12 37,14"
                     fill="rgba(255,255,255,0.08)" stroke="url(#resDrawGold)" stroke-width="1.4" stroke-linejoin="round"/>
            <!-- Beveled Platinum Medallion Ring -->
            <circle cx="48" cy="48" r="40" fill="url(#resDrawCore)" stroke="url(#resDrawGold)" stroke-width="2.8"/>
            <circle cx="48" cy="48" r="34.5" fill="none" stroke="url(#resDrawSilver)" stroke-width="1.2" stroke-dasharray="5 3"/>

            <!-- Crossed Imperial Scepters of Accord -->
            <line x1="25" y1="68" x2="71" y2="26" stroke="url(#resDrawGold)" stroke-width="3.2" stroke-linecap="round"/>
            <line x1="71" y1="68" x2="25" y2="26" stroke="url(#resDrawSilver)" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="71" cy="26" r="3.4" fill="#FFFFFF" stroke="url(#resDrawGold)" stroke-width="1.2"/>
            <circle cx="25" cy="26" r="3.4" fill="#FFFFFF" stroke="url(#resDrawSilver)" stroke-width="1.2"/>

            <!-- Central Sovereign Treaty Shield & Twin Monarch Crowns -->
            <path d="M48,23 L66,30.5 V48.5 C66,61.5 58,70.5 48,75.5 C38,70.5 30,61.5 30,48.5 V30.5 Z"
                  fill="#111115" stroke="url(#resDrawGold)" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M35,54 L38,39 L44,45 L48,34 L52,45 L58,39 L61,54 Z"
                  fill="url(#resDrawGold)" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
            <rect x="36.5" y="56" width="23" height="4.5" rx="2.2" fill="url(#resDrawSilver)" stroke="#FFFFFF" stroke-width="0.9"/>
            <!-- Apex Equilibrium Diamond Star -->
            <polygon points="48,14 51.5,19.5 48,25 44.5,19.5" fill="#FFFFFF" stroke="url(#resDrawGold)" stroke-width="1"/>
        </svg>
    `;
}

// Open Match Result Screen overlay with progression bar refills & Particle Celebration Engine (VICTORY ONLY)
function triggerV3ResultPayout(state, payoutObj) {
    if (typeof updateGameStateVisibility === 'function') updateGameStateVisibility('result');
    const stateUpper = (state || 'VICTORY').toUpperCase();
    const isVictory = stateUpper.includes('VICTORY') || stateUpper.includes('WIN');
    const isDefeat = stateUpper.includes('DEFEAT') || stateUpper.includes('LOSS') || stateUpper.includes('LOSE');
    const modeType = isVictory ? 'victory' : (isDefeat ? 'defeat' : 'draw');

    const overlayEl = document.getElementById('match-result-overlay');
    const cardEl = document.getElementById('match-victory-card');
    if (overlayEl) {
        overlayEl.classList.remove('result-state-victory', 'result-state-defeat', 'result-state-draw');
        overlayEl.classList.add(`result-state-${modeType}`);
    }
    if (cardEl) {
        cardEl.classList.remove('result-state-victory', 'result-state-defeat', 'result-state-draw');
        cardEl.classList.add(`result-state-${modeType}`);
    }

    const kickerEl = document.getElementById('match-victory-kicker');
    if (kickerEl) {
        kickerEl.innerText = isVictory
            ? 'MATCH VICTORY'
            : (isDefeat ? 'MATCH DEFEAT' : 'MATCH DRAW');
    }

    const bannerEl = document.getElementById('match-victory-banner');
    if (bannerEl) bannerEl.innerText = isVictory ? 'VICTORY' : (isDefeat ? 'DEFEAT' : 'DRAW');

    const subEl = document.getElementById('match-victory-subtitle');
    if (subEl) subEl.innerText = (payoutObj.reason || (isVictory ? 'CHECKMATE' : 'MUTUAL DRAW')).toUpperCase();

    const treatyTextEl = document.getElementById('match-result-treaty-text');
    if (treatyTextEl) {
        treatyTextEl.innerText = isVictory
            ? 'VICTORY CLAIMED'
            : (isDefeat ? 'WELL PLAYED' : 'HONORABLE DRAW');
    }

    const trophyEl = document.getElementById('match-victory-trophy-emblem');
    if (trophyEl) {
        trophyEl.innerHTML = getMatchResultCrestSVG(modeType);
    }

    // Celebrate button, sunburst rays, and confetti canvas ONLY appear on VICTORY!
    const celebrateBtn = document.getElementById('victory-celebrate-btn');
    if (celebrateBtn) {
        celebrateBtn.style.display = isVictory ? 'inline-flex' : 'none';
    }
    const raysEl = document.getElementById('victory-sunburst-rays');
    if (raysEl) {
        raysEl.style.display = isVictory ? 'block' : 'none';
    }
    const sparksEl = document.getElementById('victory-css-sparks');
    if (sparksEl) {
        sparksEl.style.display = isVictory ? 'block' : 'none';
    }
    const canvasEl = document.getElementById('victory-particle-canvas');
    if (canvasEl) {
        canvasEl.style.display = isVictory ? 'block' : 'none';
    }

    const rpCard = document.getElementById('match-result-rp-card');
    const isRanked = FtechSystem.currentGameMode === 'ranked';
    if (rpCard) rpCard.style.display = isRanked ? 'flex' : 'none';
    if (!isRanked) payoutObj.rpChange = 0;

    // Animated count-up for Coins, XP, and RP
    animateRewardCounter('match-victory-coins', payoutObj.coins || 0, '+');
    animateRewardCounter('match-victory-xp', payoutObj.xp || 0, '+');
    const rpEl = document.getElementById('match-victory-rp');
    if (rpEl) {
        if (payoutObj.rpChange >= 0) {
            rpEl.style.color = '#4af626';
            animateRewardCounter('match-victory-rp', payoutObj.rpChange || 0, '+');
        } else {
            rpEl.style.color = '#ff5252';
            animateRewardCounter('match-victory-rp', payoutObj.rpChange || 0, '');
        }
    }

    const oldDetails = FtechSystem.getRankDetails(payoutObj.oldRp);
    const newDetails = FtechSystem.getRankDetails(payoutObj.newRp);

    const oldRankEl = document.getElementById('match-result-old-rank');
    const newRankEl = document.getElementById('match-result-new-rank');
    if (oldRankEl) oldRankEl.innerText = `${oldDetails.rankName} ${oldDetails.subTier} (${oldDetails.progress}%)`;
    if (newRankEl) newRankEl.innerText = `${newDetails.rankName} ${newDetails.subTier} (${newDetails.progress}%)`;

    // Animate progression loading bar fill
    const progressBar = document.getElementById('match-result-rp-bar');
    if (progressBar) progressBar.style.width = oldDetails.progress + '%';

    showModal('match-result-overlay');

    if (isVictory) {
        startVictoryParticleShow('VICTORY');
    } else {
        stopVictoryParticleShow();
    }

    setTimeout(() => {
        if (progressBar) progressBar.style.width = newDetails.progress + '%';
    }, 650);
}

function closeMatchResultOverlay() {
    stopVictoryParticleShow();
    closeModal('match-result-overlay');
    returnToLobby();
}

window.rematchFromResultOverlay = function() {
    stopVictoryParticleShow();
    closeModal('match-result-overlay');
    const mode = (typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode) ? FtechSystem.currentGameMode : 'computer';
    if (mode === 'practice' && typeof startLocalPlay === 'function') {
        startLocalPlay();
    } else if (mode === 'computer' && typeof startV3ComputerMatch === 'function') {
        startV3ComputerMatch();
    } else if (mode === 'ranked' && typeof launchRankedMatchmakingQueue === 'function') {
        returnToLobby();
        setTimeout(() => launchRankedMatchmakingQueue(), 180);
    } else if (mode === 'play_online' && typeof launchPlayOnlineMatchmakingQueue === 'function') {
        returnToLobby();
        setTimeout(() => launchPlayOnlineMatchmakingQueue(), 180);
    } else if (typeof startMatch === 'function' && typeof activeEngine !== 'undefined' && activeEngine) {
        activeEngine.reset();
        if (typeof syncPiecesWithEngineState === 'function') syncPiecesWithEngineState();
        startMatch();
    } else {
        returnToLobby();
    }
};

// Trigger Promotion Fullscreen overlay
function triggerV3PromotionCelebration(oldRankStr, newRankStr, isGrand) {
    document.getElementById('promo-old-rank-name').innerText = oldRankStr;
    document.getElementById('promo-new-rank-name').innerText = newRankStr;
    const titleEl = document.getElementById('promo-title-text');
    const subEl = document.getElementById('promo-subtitle-text');
    if (titleEl) titleEl.innerText = isGrand ? 'GRAND PROMOTION' : 'RANK UP';
    if (subEl) subEl.innerText = isGrand ? 'NEW RANK TIER UNLOCKED!' : 'SUB-TIER ADVANCED';
    spawnPromotionParticles();
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.4);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.55);
    } catch (e) {}
    showModal('rank-promotion-overlay');
}

function showSubTierPromotionGlow(rankStr) {
    const glow = document.createElement('div');
    glow.className = 'subtier-promo-glow';
    document.body.appendChild(glow);
    showToast('PROMOTED TO ' + rankStr.toUpperCase());
    setTimeout(() => glow.remove(), 2000);
}

function spawnPromotionParticles() {
    const box = document.getElementById('promo-particles');
    if (!box) return;
    box.innerHTML = '';
    for (let i = 0; i < 40; i++) {
        const p = document.createElement('div');
        p.className = 'promo-particle';
        p.style.left = (40 + Math.random() * 20) + '%';
        p.style.top = (40 + Math.random() * 20) + '%';
        p.style.setProperty('--tx', ((Math.random() - 0.5) * 300) + 'px');
        p.style.setProperty('--ty', ((Math.random() - 0.5) * 300) + 'px');
        p.style.animationDelay = (Math.random() * 0.3) + 's';
        box.appendChild(p);
    }
}

function closeRankPromotionOverlay() {
    closeModal('rank-promotion-overlay');
}

// -----------------------------------------------------
// BRIDGE REPLACES IN FTECH_V2_SYSTEM OVERRIDES
// -----------------------------------------------------

// Override renderDashboard to sync our beautiful HUD rather than wiping index.html!
FtechSystem.renderDashboard = function() {
    console.log("Ftech V3: Blocked renderDashboard innerHTML override. Syncing HUD details nicely.");
    syncLobbyHUD();
};

FtechSystem.renderAuthOverlay = function() {
    console.log("Ftech V3: Blocked auth overlay floating modal. Opening Login Screen.");
    transitionScreenV3('login-screen');
};

// Override awardMatchEnd to present our beautiful visual payout results overlay!
FtechSystem.awardMatchEnd = function(result, resultText) {
    console.log("Ftech V3: Concluded game match. Generating custom golden rewards payouts.");

    const oldCoins = this.account.coins;
    const oldRp = this.account.rp;
    const oldLvl = this.account.level;

    // Evaluate strictly from the primary result token ('win', 'lose', 'loss', 'draw') so description text never flips the outcome!
    const primaryStr = String(result || '').trim().toLowerCase();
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

    // Deduce payout matrices based on current Game Mode, active Arena Stake, and outcomeStatus
    const activeStake = this.activeMatchStake ? Object.assign({}, this.activeMatchStake) : null;
    this.activeMatchStake = null; // Consume stake once per match so it can never be double-claimed

    let coinsEarned = 10;
    let xpEarned = 5;
    let rpEarned = 0;
    let stateString = 'DRAW';

    if (outcomeStatus === 'win') {
        stateString = 'VICTORY';
        coinsEarned = 40;
        this.account.wins++;

        if (this.currentGameMode === 'play_online' || this.currentGameMode === 'classic') {
            xpEarned = 25;
            rpEarned = 0;
        } else if (this.currentGameMode === 'friend') {
            xpEarned = 20;
            rpEarned = 0;
            if (this.currentEntryFeeTier && this.currentEntryFeeTier !== 'none') {
                this.payoutEntryFeeWinner(this.currentEntryFeeTier);
                coinsEarned += (this.ENTRY_FEE_TIERS[this.currentEntryFeeTier]?.payout || 0);
            }
        } else if (this.currentGameMode === 'ranked') {
            xpEarned = 30;
            rpEarned = 25;
        } else {
            xpEarned = 30;
            rpEarned = 0;
        }

        // Apply Arena Coin Stake Pot Payout Rules (Non-Ranked Matches)
        if (this.currentGameMode !== 'ranked' && activeStake) {
            if (activeStake.stakePaid && Number(activeStake.winPrizeCoins) > 0) {
                // Player staked entryFeeCoins (e.g. 30,000 in Visual Max) -> receives full winner pot (e.g. 50,000)
                coinsEarned = Number(activeStake.winPrizeCoins);
            } else if (activeStake.isPracticeNoStake) {
                // Player tested/played without paying the required arena entry coins -> 0 coin prize
                coinsEarned = 0;
            }
        }
    } else if (outcomeStatus === 'loss') {
        stateString = 'DEFEAT';
        coinsEarned = 10;
        this.account.losses++;
       
        if (this.currentGameMode === 'play_online' || this.currentGameMode === 'classic') {
            xpEarned = 5;
            rpEarned = 0;
        } else if (this.currentGameMode === 'friend') {
            xpEarned = 5; // Friend loss = +5 EXP
            rpEarned = 0;
        } else if (this.currentGameMode === 'ranked') {
            xpEarned = 5; // Ranked loss = +5 EXP
            rpEarned = -10; // Ranked loss = -10 RP
        } else {
            xpEarned = 5; // Normal loss = +5 EXP
            rpEarned = 0;
        }

        if (this.currentGameMode !== 'ranked' && activeStake && (activeStake.stakePaid || activeStake.isPracticeNoStake)) {
            coinsEarned = 0;
        }
    } else {
        stateString = 'DRAW';
        coinsEarned = 15;
        this.account.draws++;
       
        if (this.currentGameMode === 'play_online' || this.currentGameMode === 'classic') {
            xpEarned = 10;
            rpEarned = 0;
        } else if (this.currentGameMode === 'friend') {
            xpEarned = 10; // Friend draw = +10 EXP
            rpEarned = 0;
        } else if (this.currentGameMode === 'ranked') {
            xpEarned = 10; // Ranked draw = +10 EXP
            rpEarned = 5; // Ranked draw = +5 RP
        } else {
            xpEarned = 10; // Normal draw = +10 EXP
            rpEarned = 0;
        }

        if (this.currentGameMode !== 'ranked' && activeStake) {
            if (activeStake.stakePaid && Number(activeStake.entryFeeCoins) > 0) {
                // Refund entry stake on draw
                coinsEarned = Number(activeStake.entryFeeCoins);
            } else if (activeStake.isPracticeNoStake) {
                coinsEarned = 0;
            }
        }
    }
   
    // Check Rank Shield Protection
    if (rpEarned < 0 && this.account.streakShields > 0) {
        this.account.streakShields--;
        rpEarned = 0;
        showToast("RANK SHIELD TRIPPED! PREVENTED RP LOSS.");
    }
   
    // Update stats counters
    this.account.matches++;
    this.account.coins += coinsEarned;
   
    // Increment RP and evaluate boundaries
    const originalRp = this.account.rp;
    this.addRP(rpEarned);
    const finalRp = this.account.rp;
    if (typeof this.trackSeasonProgress === 'function') {
        this.trackSeasonProgress(finalRp, outcomeStatus);
    }
   
    // Increment XP and evaluate level borders
    this.addXP(xpEarned);
   
    // Check if Promotion screen is warranted (Checking old tier against new tier)
    const oldDetails = this.getRankDetails(originalRp);
    const newDetails = this.getRankDetails(finalRp);
   
    const oldRankStr = oldDetails.fullLabel || `${oldDetails.rankName} ${oldDetails.subTier}`.trim();
    const newRankStr = newDetails.fullLabel || `${newDetails.rankName} ${newDetails.subTier}`.trim();
   
    // Record to history archives log array list
    const logDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
   
    let oppName = 'ONLINE CONTENDER';
    if (FtechSystem.matchOpponentInfo && FtechSystem.matchOpponentInfo.username) {
        oppName = FtechSystem.matchOpponentInfo.username;
    } else if (this.currentGameMode === 'computer') {
        oppName = `STOCKFISH AI (${this.computerDifficulty.toUpperCase()})`;
    } else if (this.currentGameMode === 'practice') {
        oppName = 'PASS & PLAY';
    } else if (this.currentGameMode === 'friend') {
        oppName = 'FRIENDLY DUELIST';
    }
   
    this.account.history.unshift({
        opponent: oppName,
        date: logDate,
        mode: this.currentGameMode,
        result: outcomeStatus === 'win' ? 'WIN' : (outcomeStatus === 'loss' ? 'LOSS' : 'DRAW'),
        coins: coinsEarned,
        xp: xpEarned
    });
   
    this.saveData();
    syncLobbyHUD();
   
    // Show match custom overlay design
    triggerV3ResultPayout(stateString, {
        reason: resultText || "Game terminated",
        coins: coinsEarned,
        xp: xpEarned,
        rpChange: rpEarned,
        oldRp: originalRp,
        newRp: finalRp
    });
   
    if (finalRp > originalRp && oldRankStr !== newRankStr) {
        setTimeout(() => {
            const isGrand = this.getRankGroup(oldDetails.fullLabel) !== this.getRankGroup(newDetails.fullLabel);
            triggerV3PromotionCelebration(oldRankStr, newRankStr, isGrand);
        }, 3200);
    }

    if (this.releaseMatchSession) this.releaseMatchSession();
};

// Override addFriendInput to hook into inputs elegantly
FtechSystem.addFriendInput = function() {
    const el = document.getElementById('add-friend-text-field');
    if (!el) return;
    const name = el.value.trim();
    if (!name) return;
    showToast(`FRIEND REQUEST TRANSMITTED TO ${name.toUpperCase()}!`);
    el.value = '';
};

// Logout handler
FtechSystem.logout = function() {
    showToast("LOGGING OUT GAME SESSION...");
    const performLocalSignout = () => {
        // Teardown any pending live listeners and reset status flags
        if (FtechSystem.unsubUserDoc) {
            try { FtechSystem.unsubUserDoc(); } catch (e) {}
            FtechSystem.unsubUserDoc = null;
        }
        FtechSystem.isFetchingProfile = false;
       
        localStorage.removeItem('ftech_chess_v2_profile');
        FtechSystem.account = {
            uid: 'guest_' + Math.random().toString(36).substring(2, 8),
            playerId: FtechSystem.generatePlayerId ? FtechSystem.generatePlayerId() : 'FUTX000000',
            username: 'Grandmaster Guest',
            username_lowercase: '',
            avatar: 'avatar_pawn',
            frame: 'frame_none',
            title: 'Novice Duelist',
            level: 1,
            xp: 0,
            rp: 0,
            coins: 100,
            matches: 0,
            wins: 0,
            losses: 0,
            draws: 0,
            isCurrentlyPlaying: false,
            sessionToken: '',
            streakCount: 0,
            lastClaimDate: '',
            claimedRankRewards: [],
            inventory: ['avatar_pawn', 'frame_none', 'title_novice'],
            claimedDailyDays: [],
            lastDailyClaimTimestamp: 0,
            streakShields: 1,
            history: [],
            friendRequests: [],
            achievements: [],
            hasCompletedSetup: false,
            country: ''
        };
        FtechSystem.sessionActive = false;
        FtechSystem.authSkipped = false;
        transitionScreenV3('login-screen');
    };

    if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && typeof firebase.auth === 'function' && firebase.auth().currentUser) {
        firebase.auth().signOut().then(performLocalSignout).catch(err => {
            console.error("Signout error", err);
            performLocalSignout();
        });
    } else {
        performLocalSignout();
    }
};

// Override startComputerMatch to leverage our beautiful V3 design flow!
FtechSystem.startComputerMatch = async function() {
    const isRankedBot = this.currentGameMode === 'ranked';
    this.currentGameMode = isRankedBot ? 'ranked' : 'computer';
    localPlayMode = true;
    window.moveAssistEnabled = true;
    myPlayerColor = 'w';

    const bot = this.matchOpponentInfo || this.getAdaptiveBotProfile(this.account.rp);
    bot.isBot = true;
    this.matchOpponentInfo = bot;

    await FtechSystem.acquireMatchSession();

    if (typeof closeVSComputerMenu === 'function') closeVSComputerMenu();
    if (typeof closeQuickMatchRadar === 'function') closeQuickMatchRadar();
    transitionScreenV3('game-screen');

    if (typeof updateMatchPlayerNames === 'function') {
        updateMatchPlayerNames(bot.username, bot.rp, true);
    }

    if (typeof initGameChatPanel === 'function') initGameChatPanel();
    if (activeEngine) activeEngine.reset();
    if (typeof syncPiecesWithEngineState === 'function') syncPiecesWithEngineState();
    if (typeof startMatch === 'function') startMatch();
};

function launchRankedMatchmakingQueue() {
    FtechSystem.currentGameMode = 'ranked';
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }
    showModal('quick-match-modal');
    startRadarLiveTelemetry();
    const statusEl = document.getElementById('radar-status-state');
    const titleEl = document.querySelector('#quick-match-modal h3');
    if (titleEl) titleEl.innerText = 'SEARCHING RANKED OPPONENT';
    if (statusEl) statusEl.innerText = 'SCANNING RANKED POOL...';
    FtechSystem.runSmartRankedMatchmaking().then(() => {
        closeQuickMatchRadar();
    });
}

function openRankedMatchmakingModal() {
    openArenaSliderModal('ranked');
}

function getTierFrameClass(rankGroup) {
    const g = (rankGroup || '').toLowerCase();
    if (g === 'elite') return 'frame-tier-elite';
    if (g === 'master') return 'frame-tier-master';
    if (g === 'grandmaster') return 'frame-tier-grandmaster';
    if (g === 'legend') return 'frame-tier-legend';
    return '';
}

// ─── Real-Time In-Game Match Chat System (Auto-Clears After Match) ───
const QUICK_CHAT_PHRASES = [
    'Hello',
    'Good luck',
    'Thanks',
    'Sorry',
    'Good move',
    'Oops',
    'Interesting',
    'Good game',
    'Gotta go',
    'Bye'
];
const QUICK_CHAT_EMOJIS = [
    '🙂', '😀', '😁', '😆', '😉', '😅', '😐', '😕',
    '🙁', '😢', '😭', '😛', '😜', '😂', '🤣', '😎',
    '🙃', '🤩', '😍', '😘', '🤔', '🤓', '😴', '😬',
    '😮', '😱', '😠', '🤬', '🤢', '🤯', '👍', '👎',
    '👏', '🤝', '💪', '👊', '🔥', '❤️', '💥', '💤'
];

window._inGameChatMessages = [];
window._inGameChatSeenIds = new Set();
window._inGameChatUnread = 0;

function updateGameChatUnreadBadge() {
    const badge = document.getElementById('game-chat-unread-badge');
    if (!badge) return;
    if (window._inGameChatUnread > 0) {
        badge.innerText = window._inGameChatUnread > 9 ? '9+' : String(window._inGameChatUnread);
        badge.classList.remove('hidden-badge');
    } else {
        badge.innerText = '0';
        badge.classList.add('hidden-badge');
    }
}

function initGameChatPanel() {
    const phrasesEl = document.getElementById('game-chat-phrases');
    const emojisEl = document.getElementById('game-chat-emojis');
    if (phrasesEl && !phrasesEl.dataset.init) {
        phrasesEl.dataset.init = '1';
        phrasesEl.innerHTML = '';
        QUICK_CHAT_PHRASES.forEach(text => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'rt-chat-phrase-chip';
            btn.innerText = text;
            btn.onclick = () => {
                sendGameChatMessage(text, 'phrase');
                toggleGameChatQuickPicker(false);
            };
            phrasesEl.appendChild(btn);
        });
    }
    if (emojisEl && !emojisEl.dataset.init) {
        emojisEl.dataset.init = '1';
        emojisEl.innerHTML = '';
        QUICK_CHAT_EMOJIS.forEach(em => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'rt-chat-emoji-btn';
            btn.innerText = em;
            btn.setAttribute('aria-label', em);
            btn.onclick = () => {
                sendGameChatMessage(em, 'emoji');
                toggleGameChatQuickPicker(false);
            };
            emojisEl.appendChild(btn);
        });
    }
    const oppNameEl = document.getElementById('opponent-name');
    const subEl = document.getElementById('rt-chat-opponent-label');
    if (subEl) {
        const oppName = oppNameEl && oppNameEl.innerText ? oppNameEl.innerText.trim() : 'Opponent';
        subEl.innerText = `Playing vs ${oppName}`;
    }
}

function toggleGameChatPanel(forceState) {
    const panel = document.getElementById('game-chat-panel');
    if (!panel) return;
    if (panel.parentElement !== document.body) {
        document.body.appendChild(panel);
    }
    const willOpen = typeof forceState === 'boolean' ? forceState : panel.classList.contains('hidden-panel');
    panel.classList.toggle('hidden-panel', !willOpen);
    if (willOpen) {
        initGameChatPanel();
        window._inGameChatUnread = 0;
        updateGameChatUnreadBadge();
        toggleGameChatQuickPicker(false);
        const listEl = document.getElementById('game-chat-messages');
        if (listEl) listEl.scrollTop = listEl.scrollHeight;
        const inputEl = document.getElementById('game-chat-input');
        if (inputEl && window.innerWidth > 768) {
            setTimeout(() => { try { inputEl.focus(); } catch (e) {} }, 60);
        }
    }
}

function toggleGameChatQuickPicker(forceState) {
    const drawer = document.getElementById('game-chat-quick-drawer');
    const btn = document.getElementById('game-chat-quick-btn');
    if (!drawer) return;
    const willOpen = typeof forceState === 'boolean' ? forceState : drawer.classList.contains('hidden-panel');
    if (willOpen) initGameChatPanel();
    drawer.classList.toggle('hidden-panel', !willOpen);
    if (btn) btn.classList.toggle('is-active', willOpen);
}

function handleGameChatFormSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const input = document.getElementById('game-chat-input');
    if (!input) return;
    const text = String(input.value || '').trim();
    if (!text) return;
    input.value = '';
    sendGameChatMessage(text, 'text');
}

function formatChatClockTime(ts) {
    const d = new Date(ts || Date.now());
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

function appendInGameChatMessage(msg, isMe) {
    if (!msg || !msg.content) return;
    const msgId = msg.id || `${isMe ? 'me' : 'opp'}_${msg.timestamp || Date.now()}_${msg.content}`;
    if (window._inGameChatSeenIds.has(msgId)) return;
    window._inGameChatSeenIds.add(msgId);
    window._inGameChatMessages.push({ ...msg, id: msgId, isMe });

    const listEl = document.getElementById('game-chat-messages');
    const emptyEl = document.getElementById('game-chat-empty-state');
    if (emptyEl) emptyEl.style.display = 'none';

    if (listEl) {
        const row = document.createElement('div');
        row.className = `rt-chat-row ${isMe ? 'is-mine' : 'is-opponent'}`;

        const avatarInitial = isMe
            ? ((FtechSystem && FtechSystem.account && FtechSystem.account.username) ? FtechSystem.account.username.charAt(0).toUpperCase() : 'Y')
            : (msg.senderName ? String(msg.senderName).charAt(0).toUpperCase() : 'O');

        const isPureEmoji = msg.type === 'emoji' && Array.from(String(msg.content).trim()).length <= 3;

        const bubbleEl = document.createElement('div');
        bubbleEl.className = `rt-chat-bubble ${isPureEmoji ? 'is-emoji-only' : ''}`;

        const textEl = document.createElement('div');
        textEl.className = 'rt-chat-bubble-text';
        textEl.textContent = String(msg.content);

        const timeEl = document.createElement('span');
        timeEl.className = 'rt-chat-bubble-time';
        timeEl.textContent = formatChatClockTime(msg.timestamp);

        bubbleEl.appendChild(textEl);
        bubbleEl.appendChild(timeEl);

        const avatarEl = document.createElement('div');
        avatarEl.className = 'rt-chat-avatar';
        avatarEl.textContent = avatarInitial;

        if (isMe) {
            row.appendChild(bubbleEl);
            row.appendChild(avatarEl);
        } else {
            row.appendChild(avatarEl);
            row.appendChild(bubbleEl);
        }

        listEl.appendChild(row);
        listEl.scrollTop = listEl.scrollHeight;
    }

    const panel = document.getElementById('game-chat-panel');
    if (!isMe && (!panel || panel.classList.contains('hidden-panel'))) {
        window._inGameChatUnread = (window._inGameChatUnread || 0) + 1;
        updateGameChatUnreadBadge();
    }
}

function sendGameChatMessage(content, type = 'text') {
    const clean = String(content || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 200);
    if (!clean) return;
    const myName = (typeof FtechSystem !== 'undefined' && FtechSystem.account && FtechSystem.account.username)
        ? FtechSystem.account.username
        : 'You';
    const msgId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();

    appendInGameChatMessage({
        id: msgId,
        senderName: myName,
        content: clean,
        type,
        timestamp: now
    }, true);

    showProfileChatBubble('player', clean);

    if (typeof networkSync !== 'undefined' && networkSync && (networkSync.isMultiplayerActive || networkSync.roomCode)) {
        networkSync.sendChatMessage(clean, type, { id: msgId, senderName: myName });
    }
}

function purgeInGameMatchChat() {
    window._inGameChatMessages = [];
    window._inGameChatSeenIds = new Set();
    window._inGameChatUnread = 0;
    updateGameChatUnreadBadge();

    const listEl = document.getElementById('game-chat-messages');
    if (listEl) {
        listEl.innerHTML = `
            <div class="rt-chat-empty-state" id="game-chat-empty-state">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true">
                    <path d="M20 11.5C20 15.6 16.4 19 12 19C10.6 19 9.3 18.7 8.2 18.1L3.5 19.5L4.8 15.6C3.9 14.4 3.5 13 3.5 11.5C3.5 7.4 7.1 4 11.5 4H12C16.4 4 20 7.4 20 11.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
                </svg>
                <span>Say hello to your opponent</span>
                <small>Messages clear automatically after the match</small>
            </div>
        `;
    }
    const inputEl = document.getElementById('game-chat-input');
    if (inputEl) inputEl.value = '';

    toggleGameChatQuickPicker(false);
    const panel = document.getElementById('game-chat-panel');
    if (panel) panel.classList.add('hidden-panel');

    if (typeof networkSync !== 'undefined' && networkSync && typeof networkSync.purgeMatchChat === 'function') {
        try { networkSync.purgeMatchChat(); } catch (e) {}
    }
}

function showProfileChatBubble(side, content) {
    const bubbleId = side === 'player' ? 'player-chat-bubble' : 'opponent-chat-bubble';
    const bubble = document.getElementById(bubbleId);
    if (!bubble) return;
    bubble.classList.remove('is-animated-emote-bubble');
    bubble.innerText = content;
    bubble.classList.remove('hidden-bubble');
    clearTimeout(bubble._fadeTimer);
    bubble._fadeTimer = setTimeout(() => bubble.classList.add('hidden-bubble'), 3400);
}

window.onRoomChatMessage = function(payload, senderId) {
    if (!payload) return;
    const text = payload.content || payload.text || '';
    if (!text) return;
    const myUid = (typeof FtechSystem !== 'undefined' && FtechSystem.account && FtechSystem.account.uid) || '';
    const isMe = (typeof networkSync !== 'undefined' && networkSync && senderId === networkSync.playerId) || (myUid && senderId === myUid);
    const oppName = document.getElementById('opponent-name')?.innerText?.trim() || 'Opponent';
    appendInGameChatMessage({
        id: payload.id || `${senderId || 'opp'}_${payload.timestamp || Date.now()}_${text}`,
        senderName: payload.senderName || (isMe ? 'You' : oppName),
        content: text,
        type: payload.type || 'text',
        timestamp: payload.timestamp || Date.now()
    }, isMe);
    showProfileChatBubble(isMe ? 'player' : 'opponent', text);
};

window.toggleGameChatPanel = toggleGameChatPanel;
window.toggleGameChatQuickPicker = toggleGameChatQuickPicker;
window.handleGameChatFormSubmit = handleGameChatFormSubmit;
window.sendGameChatMessage = sendGameChatMessage;
window.purgeInGameMatchChat = purgeInGameMatchChat;

// ─── Waiting Room Friend Invites ───
let waitingRoomRosterTimer = null;

function startWaitingRoomFriendRoster() {
    renderWaitingRoomFriends();
    if (waitingRoomRosterTimer) clearInterval(waitingRoomRosterTimer);
    waitingRoomRosterTimer = setInterval(renderWaitingRoomFriends, 5000);
}

function stopWaitingRoomFriendRoster() {
    if (waitingRoomRosterTimer) {
        clearInterval(waitingRoomRosterTimer);
        waitingRoomRosterTimer = null;
    }
}

async function renderWaitingRoomFriends() {
    const list = document.getElementById('waiting-room-friends-list');
    if (!list) return;
    list.innerHTML = '<div style="font-size:10px;color:var(--text-muted);padding:8px;">Refreshing roster...</div>';
    const friends = FtechSystem.friends || [];
    if (!friends.length) {
        list.innerHTML = '<div style="font-size:10px;color:var(--text-muted);padding:8px;">No friends enlisted. Add contacts from Friends panel.</div>';
        return;
    }
    list.innerHTML = '';
    const roomCode = document.getElementById('v3-waiting-room-code')?.innerText?.trim() || '';
    friends.forEach(friend => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,0.35);padding:8px 10px;border-radius:6px;border:1px solid rgba(255,255,255,0.05);';
        const rankLabel = friend.rank || 'Pawn I';
        const online = friend.online && !friend.inMatch;
        const cooldownKey = friend.uid || friend.id || friend.playerId;
        const onCooldown = FtechSystem.inviteCooldowns[cooldownKey] && Date.now() < FtechSystem.inviteCooldowns[cooldownKey];
        row.innerHTML = `
            <div style="text-align:left;">
                <div style="font-size:11px;font-weight:800;color:#fff;">${(friend.name || friend.username || 'Player').toUpperCase()}</div>
                <div style="font-size:9px;color:var(--text-muted);">${rankLabel}</div>
            </div>
        `;
        const btn = document.createElement('button');
        btn.className = online && !onCooldown ? 'btn btn-primary' : 'btn btn-outline';
        btn.style.cssText = 'font-size:9px;padding:6px 10px;width:auto;opacity:' + (online && !onCooldown ? '1' : '0.45');
        btn.innerText = online ? (onCooldown ? 'WAIT...' : '+ INVITE') : 'Player is Offline';
        btn.disabled = !online || onCooldown;
        if (online && !onCooldown) {
            btn.onclick = () => inviteFriendToRoom(friend, roomCode, cooldownKey);
        }
        row.appendChild(btn);
        list.appendChild(row);
    });
}

async function inviteFriendToRoom(friend, roomCode, cooldownKey) {
    FtechSystem.inviteCooldowns[cooldownKey] = Date.now() + 30000;
    const toUid = friend.uid || friend.id;
    if (FtechSystem.sessionActive && toUid && typeof FirestoreDB !== 'undefined') {
        await FirestoreDB.sendFriendInvite(FtechSystem.account.uid, {
            username: FtechSystem.account.username,
            playerId: FtechSystem.account.playerId,
            avatar: FtechSystem.account.avatar,
            roomCode
        }, toUid);
        showToast('INVITATION SENT TO ' + (friend.name || '').toUpperCase());
    } else {
        showToast('INVITE DISPATCHED TO ' + (friend.name || '').toUpperCase());
    }
    renderWaitingRoomFriends();
}

// Ranked Match Lobby wrapper
function openRankedMatchMenu() {
    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.startRankedLobby === 'function') {
        FtechSystem.startRankedLobby();
    } else {
        showToast("RANKED SYSTEM CONNECTING...");
    }
}

function openPlayOnlineMenu() {
    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.startPlayOnlineLobby === 'function') {
        FtechSystem.startPlayOnlineLobby();
    } else {
        showToast('PLAY ONLINE CONNECTING...');
    }
}

function launchPlayOnlineMatchmakingQueue() {
    FtechSystem.currentGameMode = 'play_online';
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }
    showModal('quick-match-modal');
    startRadarLiveTelemetry();
    const statusEl = document.getElementById('radar-status-state');
    const titleEl = document.querySelector('#quick-match-modal h3');
    if (titleEl) titleEl.innerText = 'SEARCHING CASUAL OPPONENT';
    if (statusEl) statusEl.innerText = 'SCANNING GLOBAL LOBBY...';
    FtechSystem.runPlayOnlineMatchmaking().then(() => {
        closeQuickMatchRadar();
    });
}

function openPlayOnlineMatchmakingModal() {
    openArenaSliderModal('play_online');
}

function openPassAndPlayMenu() {
    openArenaSliderModal('pass_play');
}

function sendMidMatchFriendRequest() {
    const opp = FtechSystem.matchOpponentInfo;
    if (!opp || opp.isBot) {
        showToast('Cannot add bot opponents as friends.');
        return;
    }
    if (!opp.uid && !opp.playerId) {
        showToast('Friend request unavailable for this opponent.');
        return;
    }
    const input = document.getElementById('add-friend-v3-input');
    if (input) input.value = opp.playerId || opp.username || '';
    sendV3FriendRequest();
    const btn = document.getElementById('opponent-add-friend-btn');
    if (btn) btn.classList.add('hidden-info');
    showToast('FRIEND REQUEST SENT TO ' + (opp.username || '').toUpperCase());
}

window.updateMatchPlayerNames = function(oppName, oppRp, isBot) {
    const acc = FtechSystem.account;
    const myDisplay = FtechSystem.formatDisplayName ? FtechSystem.formatDisplayName(acc.username) : acc.username;
    const myRank = FtechSystem.getRankDetails(acc.rp);
    const oppRank = FtechSystem.getRankDetails(oppRp || 0);
    const myAvatarAsset = FtechSystem.catalog.avatars.find(a => a.id === acc.avatar) || FtechSystem.catalog.avatars[0];
    const myFrame = FtechSystem.catalog.frames.find(f => f.id === acc.frame) || FtechSystem.catalog.frames[0];

    const playerNameEl = document.getElementById('player-name');
    const opponentNameEl = document.getElementById('opponent-name');
    const playerRankEl = document.getElementById('player-rank-badge');
    const opponentRankEl = document.getElementById('opponent-rank-badge');
    const playerStatusEl = document.getElementById('player-status');
    const opponentStatusEl = document.getElementById('opponent-status');
    const addFriendBtn = document.getElementById('opponent-add-friend-btn');
    const playerAvatarEl = document.getElementById('player-avatar');
    const opponentAvatarEl = document.getElementById('opponent-avatar');
    const playerFrameEl = document.getElementById('player-avatar-frame');
    const opponentFrameEl = document.getElementById('opponent-avatar-frame');
    const onlineDot = document.getElementById('opponent-online-dot');

    if (playerNameEl) playerNameEl.innerText = myDisplay;
    if (opponentNameEl) opponentNameEl.innerText = oppName || 'Opponent';
    if (playerRankEl) playerRankEl.innerText = myRank.fullLabel;
    if (opponentRankEl) opponentRankEl.innerText = oppRank.fullLabel;
    if (playerStatusEl) {
        const myTitleAsset = (FtechSystem.catalog.titles || []).find(t => t.id === acc.title);
        if (myTitleAsset && myTitleAsset.id !== 'title_novice' && typeof window.generateChessTitleBannerHTML === 'function') {
            playerStatusEl.innerHTML = window.generateChessTitleBannerHTML(myTitleAsset, { mode: 'hud' });
        } else {
            playerStatusEl.innerText = `LVL ${acc.level} • ${(myTitleAsset ? myTitleAsset.name : 'NOVICE DUELIST').toUpperCase()}`;
        }
    }
    if (opponentStatusEl) opponentStatusEl.innerText = isBot ? 'AI ENGINE' : 'ONLINE';
    if (playerAvatarEl) playerAvatarEl.innerText = myAvatarAsset.icon;
    if (opponentAvatarEl) {
        if (isBot) {
            opponentAvatarEl.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true"><path d="M4 18L6 9L10 12.5L12 6L14 12.5L18 9L20 18H4Z" fill="#FFFFFF" stroke="#D4D4D8" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="14.5" r="1.5" fill="#09090B"/></svg>`;
        } else {
            opponentAvatarEl.innerText = '♚';
        }
    }
    if (playerFrameEl) {
        playerFrameEl.style.borderColor = myFrame.border || 'rgba(255, 255, 255, 0.28)';
        if (typeof window.mountProfilePrestigeBadgeOnElement === 'function') {
            window.mountProfilePrestigeBadgeOnElement(playerFrameEl, acc.theme, 'match');
        }
    }
    if (opponentFrameEl) opponentFrameEl.style.borderColor = 'rgba(239, 83, 80, 0.78)';
    if (onlineDot) {
        onlineDot.classList.toggle('offline', !!isBot);
    }

    if (addFriendBtn) {
        if (!isBot && (FtechSystem.currentGameMode === 'ranked' || FtechSystem.currentGameMode === 'play_online')) {
            addFriendBtn.classList.remove('hidden-info');
        } else {
            addFriendBtn.classList.add('hidden-info');
        }
    }

    window.opponentEquippedSkin = 'skin_default';
    if (FtechSystem.matchOpponentInfo && FtechSystem.matchOpponentInfo.equippedSkin) {
        window.opponentEquippedSkin = FtechSystem.matchOpponentInfo.equippedSkin;
    }
    if (typeof updateCoachButtonVisibility === 'function') updateCoachButtonVisibility();
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') window.syncInGameModeSwitcherVisibility();
};

function initXpHoldReveal() {
    const trigger = document.getElementById('hud-level-display');
    const tooltip = document.getElementById('hud-xp-tooltip');
    if (!trigger || !tooltip || trigger._xpBound) return;
    trigger._xpBound = true;

    const refreshTooltip = () => {
        const acc = FtechSystem.account;
        const needed = FtechSystem.getXPRequiredForNextLevel(acc.level);
        const remain = Math.max(0, needed - acc.xp);
        tooltip.innerText = `${acc.xp} / ${needed} XP — Need ${remain} XP for LVL ${acc.level + 1}`;
    };

    const show = () => { refreshTooltip(); tooltip.classList.remove('hidden-info'); tooltip.classList.add('visible'); };
    const hide = () => { tooltip.classList.remove('visible'); setTimeout(() => tooltip.classList.add('hidden-info'), 250); };

    trigger.addEventListener('mouseenter', show);
    trigger.addEventListener('mouseleave', hide);
    trigger.addEventListener('touchstart', (e) => { e.preventDefault(); show(); }, { passive: false });
    trigger.addEventListener('touchend', hide);
}

function copyPlayerId() {
    const id = FtechSystem.account.playerId || document.getElementById('p3-uid-display')?.innerText || '';
    if (!id) return;
    const done = () => showToast('Player ID Copied');
    if (typeof safelyCopyText === 'function') safelyCopyText(id).then(done);
    else if (typeof fallbackCopyText === 'function') { fallbackCopyText(id); done(); }
}

function sharePlayerId() {
    const id = FtechSystem.account.playerId || '';
    const name = FtechSystem.account.username || 'Player';
    const text = `Add me on FUTECX CHESS! Player: ${name} | ID: ${id}`;
    if (navigator.share) {
        navigator.share({ title: 'FUTECX Chess Profile', text }).catch(() => copyPlayerId());
    } else {
        copyPlayerId();
    }
}

// ─── MODAL SAFETY: MODALS ONLY EXIT WHEN CLICKING EXPLICIT EXIT BUTTON ───
// Backdrop clicks (.modal-overlay) and history popstate no longer auto-close modals.

document.addEventListener('focusin', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
        setTimeout(() => {
            e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
    }
});

/* ========== Collapsible In-Game Tactical, Ranked Mode & Arena Customization Popovers ========== */
function closeRankedModeMenu() {
    var popover = document.getElementById('ranked-mode-popover');
    var trigger = document.getElementById('ranked-mode-trigger-btn');
    if (popover) popover.classList.remove('open');
    if (trigger) trigger.classList.remove('open');
    var canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) canvasContainer.classList.remove('ranked-mode-open');
}
window.closeRankedModeMenu = closeRankedModeMenu;

function closeAllArenaPopovers() {
    document.querySelectorAll('.lux-arena-popover-drawer.open').forEach(function(el) {
        el.classList.remove('open');
    });
    document.querySelectorAll('.lux-hud-popover-trigger.open').forEach(function(el) {
        el.classList.remove('open');
    });
    var canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) {
        canvasContainer.classList.remove('arena-popover-active');
    }
}
window.closeAllArenaPopovers = closeAllArenaPopovers;

function toggleRankedModeMenu(event) {
    if (event) event.stopPropagation();
    var popover = document.getElementById('ranked-mode-popover');
    var trigger = document.getElementById('ranked-mode-trigger-btn');
    if (!popover) return;
    var willOpen = !popover.classList.contains('open');
    closeMatchMenu();
    closeAllArenaPopovers();
    popover.classList.toggle('open', willOpen);
    if (trigger) trigger.classList.toggle('open', willOpen);
    var canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) canvasContainer.classList.toggle('ranked-mode-open', willOpen);
}
window.toggleRankedModeMenu = toggleRankedModeMenu;

function toggleArenaCustomPopover(triggerEl, event) {
    if (event) event.stopPropagation();
    if (!triggerEl) return;
    var launcher = triggerEl.closest('.lux-collapsible-hud-launcher');
    if (!launcher) return;
    var drawer = launcher.querySelector('.lux-arena-popover-drawer');
    if (!drawer) return;
    var willOpen = !drawer.classList.contains('open');
    closeMatchMenu();
    closeRankedModeMenu();
    closeAllArenaPopovers();
    drawer.classList.toggle('open', willOpen);
    triggerEl.classList.toggle('open', willOpen);
    var canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) {
        canvasContainer.classList.toggle('arena-popover-active', willOpen);
    }
}
window.toggleArenaCustomPopover = toggleArenaCustomPopover;

function toggleMatchMenu(event) {
    if (event) event.stopPropagation();
    var dropdown = document.getElementById('match-menu-dropdown');
    var fabBtn = document.getElementById('tactical-controls-fab-btn');
    if (!dropdown) return;
    var willOpen = !dropdown.classList.contains('open');
    closeRankedModeMenu();
    closeAllArenaPopovers();
    dropdown.classList.toggle('open', willOpen);
    if (fabBtn) fabBtn.classList.toggle('open', willOpen);
    var canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) canvasContainer.classList.toggle('match-controls-open', willOpen);
}
window.toggleMatchMenu = toggleMatchMenu;

function closeMatchMenu() {
    var dropdown = document.getElementById('match-menu-dropdown');
    var fabBtn = document.getElementById('tactical-controls-fab-btn');
    if (dropdown) dropdown.classList.remove('open');
    if (fabBtn) fabBtn.classList.remove('open');
    var canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) canvasContainer.classList.remove('match-controls-open');
}
window.closeMatchMenu = closeMatchMenu;

// Auto-close all in-game popovers when clicking outside
document.addEventListener('click', function(e) {
    if (!e.target.closest('#tactical-fab-container')) {
        closeMatchMenu();
    }
    if (!e.target.closest('#in-game-mode-switcher')) {
        closeRankedModeMenu();
    }
    if (!e.target.closest('.lux-collapsible-hud-launcher')) {
        closeAllArenaPopovers();
    }
});

// =========================================================================
// VICTORY SCREEN CELEBRATION PARTICLE ENGINE (Fireworks, Confetti & Crowns)
// =========================================================================
let victoryParticleRaf = null;
let victoryParticles = [];
let victoryAutoBurstTimer = null;

function animateRewardCounter(elementId, targetVal, prefix = '+') {
    const el = document.getElementById(elementId);
    if (!el) return;
    const end = Number(targetVal) || 0;
    if (navigator.webdriver) {
        el.innerText = `${prefix}${end}`;
        return;
    }
    const startTime = performance.now();
    const duration = 720;
    function tick(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const cur = Math.round(end * eased);
        el.innerText = `${prefix}${cur}`;
        if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

function spawnVictoryBurst(canvas, cx, cy, count = 65, isVictory = true) {
    const colors = isVictory
        ? ['#ffd740', '#00e5ff', '#ff4081', '#69f0ae', '#e040fb', '#fff59d', '#ff9100']
        : ['#90a4ae', '#64b5f6', '#ffb74d', '#cfd8dc'];
    const symbols = ['👑', '✨', '🪙', '⭐', '💎'];
    for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 2.2 + Math.random() * 7.8;
        const isEmoji = isVictory && i % 14 === 0;
        const isRibbon = i % 3 !== 0;
        victoryParticles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 2.4,
            gravity: isRibbon ? 0.11 : 0.16,
            drag: 0.985,
            size: isEmoji ? 18 : (5 + Math.random() * 7),
            color: colors[i % colors.length],
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.24,
            wobble: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.08 + Math.random() * 0.12,
            alpha: 1.0,
            decay: 0.008 + Math.random() * 0.009,
            isRibbon,
            emoji: isEmoji ? symbols[(i / 14) % symbols.length | 0] : null
        });
    }
}

function startVictoryParticleShow(stateUpper = 'VICTORY') {
    stopVictoryParticleShow();
    const isVictory = stateUpper.includes('VICTORY') || stateUpper.includes('WIN');

    const cssSparksBox = document.getElementById('victory-css-sparks');
    if (cssSparksBox) {
        cssSparksBox.innerHTML = '';
        if (isVictory) {
            for (let i = 0; i < 28; i++) {
                const sp = document.createElement('div');
                sp.className = 'victory-css-spark';
                sp.style.left = `${5 + Math.random() * 90}%`;
                sp.style.bottom = `${Math.random() * 35}%`;
                sp.style.animationDelay = `${(Math.random() * 2.2).toFixed(2)}s`;
                sp.style.animationDuration = `${(1.8 + Math.random() * 1.6).toFixed(2)}s`;
                cssSparksBox.appendChild(sp);
            }
        }
    }

    const canvas = document.getElementById('victory-particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
        canvas.width = window.innerWidth || 800;
        canvas.height = window.innerHeight || 600;
    };
    resizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Strictly do NOT spawn confetti or fireworks on DEFEAT or DRAW!
    if (!isVictory) {
        return;
    }

    // Initial celebratory triple firework & confetti volley (VICTORY ONLY)
    const w = canvas.width;
    const h = canvas.height;
    spawnVictoryBurst(canvas, w * 0.5, h * 0.38, 85, true);
    setTimeout(() => {
        if (victoryParticleRaf) spawnVictoryBurst(canvas, w * 0.24, h * 0.44, 60, true);
    }, 220);
    setTimeout(() => {
        if (victoryParticleRaf) spawnVictoryBurst(canvas, w * 0.76, h * 0.44, 60, true);
    }, 420);

    victoryAutoBurstTimer = setInterval(() => {
        if (victoryParticles.length < 220) {
            const rx = (0.18 + Math.random() * 0.64) * canvas.width;
            const ry = (0.20 + Math.random() * 0.42) * canvas.height;
            spawnVictoryBurst(canvas, rx, ry, 52, true);
        }
    }, 1250);

    let frameGuard = 0;
    function stepVictoryCanvas() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = victoryParticles.length - 1; i >= 0; i--) {
            const p = victoryParticles[i];
            p.vx *= p.drag;
            p.vy = p.vy * p.drag + p.gravity;
            p.x += p.vx + Math.sin(p.wobble) * 0.85;
            p.y += p.vy;
            p.rot += p.rotSpeed;
            p.wobble += p.wobbleSpeed;
            p.alpha -= p.decay;

            if (p.alpha <= 0.02 || p.y > canvas.height + 40) {
                victoryParticles.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);

            if (p.emoji) {
                ctx.font = `${p.size}px serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(p.emoji, 0, 0);
            } else if (p.isRibbon) {
                const tiltScale = Math.cos(p.wobble);
                ctx.fillStyle = p.color;
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 8;
                ctx.fillRect(-p.size * 0.6, -p.size * 0.35 * tiltScale, p.size * 1.2, p.size * 0.7 * tiltScale);
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 12;
                ctx.fill();
            }
            ctx.restore();
        }

        frameGuard++;
        if (navigator.webdriver && frameGuard > 18) {
            return;
        }
        victoryParticleRaf = requestAnimationFrame(stepVictoryCanvas);
    }
    stepVictoryCanvas();
}

function stopVictoryParticleShow() {
    if (victoryParticleRaf) {
        cancelAnimationFrame(victoryParticleRaf);
        victoryParticleRaf = null;
    }
    if (victoryAutoBurstTimer) {
        clearInterval(victoryAutoBurstTimer);
        victoryAutoBurstTimer = null;
    }
    victoryParticles.length = 0;
    const canvas = document.getElementById('victory-particle-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    const cssSparksBox = document.getElementById('victory-css-sparks');
    if (cssSparksBox) cssSparksBox.innerHTML = '';
}

window.triggerVictoryFireworkBurst = function() {
    const canvas = document.getElementById('victory-particle-canvas');
    if (!canvas) return;
    const w = canvas.width || window.innerWidth;
    const h = canvas.height || window.innerHeight;
    spawnVictoryBurst(canvas, w * 0.5, h * 0.35, 90, true);
    spawnVictoryBurst(canvas, w * 0.28, h * 0.48, 55, true);
    spawnVictoryBurst(canvas, w * 0.72, h * 0.48, 55, true);
    if (!victoryParticleRaf) {
        startVictoryParticleShow('VICTORY');
    }
};
window.startVictoryParticleShow = startVictoryParticleShow;
window.stopVictoryParticleShow = stopVictoryParticleShow;

// =========================================================================
// VISUAL CHESS & VISUAL MAX KINGDOM HUD, PALETTE, MOOD, INVITE & TIE ACTIONS
// =========================================================================
function getActiveVisualEngine() {
    if (window.currentBoardViewMode === 'visualmax' && window.visualMaxChess) {
        return window.visualMaxChess;
    }
    return window.wizardChess || window.visualMaxChess;
}

window.showVisualKillfeedBanner = function(message) {
    const isMax = window.currentBoardViewMode === 'visualmax';
    const banner = document.getElementById(isMax ? 'visual-max-killfeed-banner' : 'visual-killfeed-banner') ||
                   document.getElementById('visual-killfeed-banner');
    const textEl = document.getElementById(isMax ? 'visual-max-killfeed-text' : 'visual-killfeed-text') ||
                   document.getElementById('visual-killfeed-text');
    if (!banner || !textEl) return;
    textEl.innerText = message || '⚔️ ROYAL EXECUTION — THUNDER SKY-CLEAVE!';
    banner.classList.remove('hidden-banner');
    clearTimeout(banner._hideTimer);
    banner._hideTimer = setTimeout(() => {
        banner.classList.add('hidden-banner');
    }, 3400);
};

window.cycleVisualCoinPalette = function() {
    const eng = getActiveVisualEngine();
    if (eng && typeof eng.cycleCoinPalette === 'function') {
        const info = eng.cycleCoinPalette();
        const nameStr = typeof info === 'string' ? info : (info && info.name);
        const isMax = window.currentBoardViewMode === 'visualmax';
        const label = document.getElementById(isMax ? 'visual-max-coin-palette-label' : 'visual-coin-palette-label');
        if (label && nameStr) label.innerText = nameStr;
        if (nameStr) showToast(`🎨 Coin Palette: ${nameStr}`);
        return nameStr;
    }
};

window.cycleVisualPalaceMood = function() {
    const eng = getActiveVisualEngine();
    if (eng && typeof eng.cyclePalaceMood === 'function') {
        const info = eng.cyclePalaceMood();
        const nameStr = typeof info === 'string' ? info : (info && info.name);
        const isMax = window.currentBoardViewMode === 'visualmax';
        const label = document.getElementById(isMax ? 'visual-max-palace-mood-label' : 'visual-palace-mood-label');
        if (label && nameStr) label.innerText = nameStr;
        if (nameStr) showToast(`🏛️ Kingdom Palace: ${nameStr}`);
        return nameStr;
    }
};

window.triggerVisualFinisherPreview = function() {
    const eng = getActiveVisualEngine();
    if (eng && typeof eng.triggerDemoFinisherFX === 'function') {
        const msg = eng.triggerDemoFinisherFX();
        const bannerText = typeof msg === 'string' ? msg : '⚡ ROYAL EXECUTION — CELESTIAL THUNDER CLEAVE!';
        window.showVisualKillfeedBanner(bannerText);
    } else {
        window.showVisualKillfeedBanner('⚡ ROYAL EXECUTION — CELESTIAL THUNDER CLEAVE!');
    }
};

window.offerVisualRoyalTie = function() {
    showProfileChatBubble('player', '🤝 Offer Royal Tie / Draw?');
    window.showVisualKillfeedBanner('🤝 ROYAL COURT TIE / DRAW PROPOSED');
    if (typeof networkSync !== 'undefined' && networkSync && networkSync.isMultiplayerActive) {
        networkSync.sendChatMessage('🤝 Offer Royal Tie?', 'text');
        showToast('Royal Tie offer transmitted to opponent!');
    } else {
        showToast('🤝 Honorable Royal Tie Declared!');
        setTimeout(() => {
            if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.awardMatchEnd === 'function') {
                FtechSystem.awardMatchEnd('draw', 'Mutual Royal Court Tie');
            }
        }, 700);
    }
};

window.openVisualInvitePopover = function(event) {
    if (event) event.stopPropagation();
    const isMax = window.currentBoardViewMode === 'visualmax';
    const pop = document.getElementById(isMax ? 'visual-max-invite-popover' : 'visual-invite-popover');
    if (!pop) return;
    const idEl = document.getElementById(isMax ? 'visual-max-popover-player-id' : 'visual-popover-player-id');
    if (idEl && typeof FtechSystem !== 'undefined' && FtechSystem.account) {
        idEl.innerText = FtechSystem.account.playerId || 'FUTX100000';
    }
    pop.classList.toggle('hidden-panel');
};

window.closeVisualInvitePopover = function() {
    const pop1 = document.getElementById('visual-invite-popover');
    if (pop1) pop1.classList.add('hidden-panel');
    const pop2 = document.getElementById('visual-max-invite-popover');
    if (pop2) pop2.classList.add('hidden-panel');
};

// =========================================================================
// =========================================================================
// SWIPER 3D COVERFLOW ROYAL ARENA CAROUSEL ENGINE
// Strict Order: 1. 2D Mode -> 2. 2D Max -> 3. 3D Mode -> 4. 3D Max -> 5. Visual -> 6. Visual Max
// =========================================================================
const CARROM_ARENA_MODES = [
    {
        key: 'board2d',
        orderNum: 1,
        tierTag: 'SANCTUARY I',
        topTitle: '2D MODE',
        subShield: 'CLASSIC GRANDMASTER',
        themeClass: 'carrom-theme-ruby',
        plaqueClass: 'plaque-ruby',
        entryFeeCoins: 500,
        winPrizeCoins: 850,
        rewardCoins: '850',
        entryFeeText: '500 COINS',
        rulesLabel: 'View: <strong>2D Classic</strong> Top-Down Board',
        ctaLabel: 'PLAY 2D MODE ➔',
        bgImage: '/src/assets/images/mode_pass_and_play_duel_1793949419210.jpg',
        pieceGlyph: '♘',
        monumentSvg: `
            <svg viewBox="0 0 64 64" width="44" height="44" class="carrom-monument-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="luxCrest1" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FFFFFF"/><stop offset="50%" stop-color="#D4D4D8"/><stop offset="100%" stop-color="#52525B"/>
                    </linearGradient>
                </defs>
                <polygon points="32,4 54,14 58,36 46,56 18,56 6,36 10,14" fill="#111115" stroke="url(#luxCrest1)" stroke-width="2.2"/>
                <rect x="18" y="18" width="28" height="28" rx="3" fill="none" stroke="url(#luxCrest1)" stroke-width="1.8"/>
                <rect x="20" y="20" width="8" height="8" fill="url(#luxCrest1)"/>
                <rect x="36" y="20" width="8" height="8" fill="url(#luxCrest1)"/>
                <rect x="28" y="28" width="8" height="8" fill="#FFFFFF"/>
                <rect x="20" y="36" width="8" height="8" fill="url(#luxCrest1)"/>
                <rect x="36" y="36" width="8" height="8" fill="url(#luxCrest1)"/>
            </svg>`
    },
    {
        key: 'board2dmax',
        orderNum: 2,
        tierTag: 'SANCTUARY II',
        topTitle: '2D MAX',
        subShield: 'ROYAL TELEMETRY',
        themeClass: 'carrom-theme-purple',
        plaqueClass: 'plaque-purple',
        entryFeeCoins: 1500,
        winPrizeCoins: 2500,
        rewardCoins: '2,500',
        entryFeeText: '1,500 COINS',
        rulesLabel: 'View: <strong>2D Max</strong> Tactical Grid',
        ctaLabel: 'PLAY 2D MAX ➔',
        bgImage: '/src/assets/images/mode_private_room_vip_1793949419634.jpg',
        pieceGlyph: '♗',
        monumentSvg: `
            <svg viewBox="0 0 64 64" width="44" height="44" class="carrom-monument-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="luxCrest2" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FFFFFF"/><stop offset="50%" stop-color="#E4E4E7"/><stop offset="100%" stop-color="#71717A"/>
                    </linearGradient>
                </defs>
                <polygon points="32,4 54,14 58,36 46,56 18,56 6,36 10,14" fill="#111115" stroke="url(#luxCrest2)" stroke-width="2.2"/>
                <circle cx="32" cy="32" r="15" fill="none" stroke="url(#luxCrest2)" stroke-width="1.8" stroke-dasharray="6 3"/>
                <circle cx="32" cy="32" r="8" fill="none" stroke="#FFFFFF" stroke-width="1.5"/>
                <path d="M32 12V20M32 44V52M12 32H20M44 32H52" stroke="#D4D4D8" stroke-width="2" stroke-linecap="round"/>
                <polygon points="32,26 37,32 32,38 27,32" fill="#FFFFFF"/>
            </svg>`
    },
    {
        key: 'visual3d',
        orderNum: 3,
        tierTag: 'SANCTUARY III',
        topTitle: '3D MODE',
        subShield: 'IMPERIAL COURT 3D',
        themeClass: 'carrom-theme-emerald',
        plaqueClass: 'plaque-emerald',
        entryFeeCoins: 15000,
        winPrizeCoins: 25000,
        rewardCoins: '25,000',
        entryFeeText: '15,000 COINS',
        rulesLabel: 'View: <strong>3D</strong> Animated Warriors',
        ctaLabel: 'PLAY 3D MODE ➔',
        bgImage: '/src/assets/images/luxury_ranked_chess_arena_1793946878057.jpg',
        pieceGlyph: '♔',
        monumentSvg: `
            <svg viewBox="0 0 64 64" width="44" height="44" class="carrom-monument-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="luxCrest5" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FFFFFF"/><stop offset="50%" stop-color="#E4E4E7"/><stop offset="100%" stop-color="#71717A"/>
                    </linearGradient>
                </defs>
                <polygon points="32,4 54,14 58,36 46,56 18,56 6,36 10,14" fill="#111115" stroke="url(#luxCrest5)" stroke-width="2.2"/>
                <path d="M18 46L44 20M44 20L46 16L42 18M20 40L24 44" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M46 46L20 20M20 20L18 16L22 18M44 40L40 44" stroke="#D4D4D8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M32 20L42 25V34C42 40 37.5 44.5 32 47C26.5 44.5 22 40 22 34V25L32 20Z" fill="rgba(255,255,255,0.12)" stroke="url(#luxCrest5)" stroke-width="1.8"/>
                <polygon points="32,26 35,32 32,38 29,32" fill="#FFFFFF"/>
            </svg>`
    },
    {
        key: 'visualmax',
        orderNum: 4,
        tierTag: 'SANCTUARY IV',
        topTitle: '3D MAX',
        subShield: 'SOVEREIGN EMPIRE',
        themeClass: 'carrom-theme-gold',
        plaqueClass: 'plaque-gold',
        entryFeeCoins: 30000,
        winPrizeCoins: 50000,
        rewardCoins: '50,000',
        entryFeeText: '30,000 COINS',
        rulesLabel: 'View: <strong>3D Max</strong> Finisher FX',
        ctaLabel: 'PLAY 3D MAX ➔',
        bgImage: '/src/assets/images/bright_gold_chess_hero_showcase_1793950676787.jpg',
        pieceGlyph: '♚',
        monumentSvg: `
            <svg viewBox="0 0 64 64" width="44" height="44" class="carrom-monument-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="luxCrest6" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FFFFFF"/><stop offset="45%" stop-color="#E4E4E7"/><stop offset="100%" stop-color="#52525B"/>
                    </linearGradient>
                </defs>
                <polygon points="32,4 54,14 58,36 46,56 18,56 6,36 10,14" fill="#111115" stroke="url(#luxCrest6)" stroke-width="2.4"/>
                <path d="M16 41L19 23L26.5 30L32 16L37.5 30L45 23L48 41H16Z" fill="url(#luxCrest6)" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
                <rect x="18" y="43.5" width="28" height="4" rx="2" fill="#FFFFFF"/>
                <polygon points="32,8 34.2,12.5 32,11.2 29.8,12.5" fill="#FFFFFF"/>
                <circle cx="19" cy="20" r="2" fill="#E4E4E7"/>
                <circle cx="45" cy="20" r="2" fill="#E4E4E7"/>
            </svg>`
    }
];

function applyArenaMatchStake(modeKey, gameType) {
    if (typeof FtechSystem === 'undefined' || !FtechSystem.account) return;
    const modeObj = CARROM_ARENA_MODES.find(m => m.key === modeKey) || CARROM_ARENA_MODES[0];
    // Ranked matches are ALWAYS 100% Free Entry across all 4 modes (2D, 2D Max, 3D, 3D Max)
    if (gameType === 'ranked' || FtechSystem.currentGameMode === 'ranked') {
        FtechSystem.activeMatchStake = {
            modeKey: modeObj.key,
            arenaTitle: modeObj.topTitle,
            entryFeeCoins: 0,
            winPrizeCoins: 0,
            stakePaid: false,
            isRankedFree: true
        };
        return;
    }

    const entryFee = Number(modeObj.entryFeeCoins) || 0;
    const winPrize = Number(modeObj.winPrizeCoins) || 0;
    const currentCoins = Number(FtechSystem.account.coins) || 0;

    if (entryFee > 0 && currentCoins >= entryFee) {
        FtechSystem.account.coins = currentCoins - entryFee;
        FtechSystem.activeMatchStake = {
            modeKey: modeObj.key,
            arenaTitle: modeObj.topTitle,
            entryFeeCoins: entryFee,
            winPrizeCoins: winPrize,
            stakePaid: true,
            isRankedFree: false,
            isPracticeNoStake: false
        };
        FtechSystem.saveData();
        if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
        if (typeof updateTopHUD === 'function') updateTopHUD();
        showToast(`ARENA STAKE LOCKED: -${entryFee.toLocaleString('en-US')} COINS • WIN PRIZE: ${winPrize.toLocaleString('en-US')} COINS!`);
    } else {
        // Allow free practice/test entry when player has fewer coins than entryFee, with 0 stake prize payout on win
        FtechSystem.activeMatchStake = {
            modeKey: modeObj.key,
            arenaTitle: modeObj.topTitle,
            entryFeeCoins: entryFee,
            winPrizeCoins: 0,
            stakePaid: false,
            isRankedFree: false,
            isPracticeNoStake: true
        };
    }
}
window.applyArenaMatchStake = applyArenaMatchStake;

let currentArenaSliderGameType = 'ranked'; // 'ranked', 'play_online', 'pass_play', 'computer', 'private'
const activeSwiperInstances = {};

function getTreasureCoinsSVG(modeKey) {
    return `
        <svg viewBox="0 0 38 38" width="28" height="28" class="carrom-treasure-svg" aria-hidden="true">
            <circle cx="19" cy="19" r="16" fill="#18181D" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
            <circle cx="19" cy="19" r="11.5" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1" stroke-dasharray="2.5 2"/>
            <path d="M12.5,23.5 L14.2,14.5 L19,18.2 L23.8,14.5 L25.5,23.5 Z" fill="#FFFFFF"/>
        </svg>
    `;
}

function getEntryCoinsIconSVG() {
    return `
        <svg viewBox="0 0 24 24" width="15" height="15" class="carrom-entry-coins-icon" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="#18181D" stroke="#FFFFFF" stroke-width="1.6"/>
            <circle cx="12" cy="12" r="4" fill="#FFFFFF"/>
        </svg>
    `;
}

function getGoldenTriArrowSVG(direction = 'left') {
    const pathD = direction === 'left' ? 'M25 14L17 22L25 30' : 'M19 14L27 22L19 30';
    return `
        <svg viewBox="0 0 44 44" width="40" height="40" aria-hidden="true">
            <circle cx="22" cy="22" r="20" fill="#121216" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
            <path d="${pathD}" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;
}

function renderCarromArenaSlider(contextId = 'main') {
    const host = document.getElementById(`carrom-slider-host-${contextId}`);
    if (!host) return;
    const activeMode = window.currentBoardViewMode || 'board2d';
    const initialIdx = Math.max(0, CARROM_ARENA_MODES.findIndex(m => m.key === activeMode));
    const isRankedFreeContext = (contextId === 'main' && currentArenaSliderGameType === 'ranked');

    // Fast Path: If Swiper is already mounted in this host, reuse the existing DOM, refresh stake badges, and slide immediately!
    const existingSwiper = activeSwiperInstances[contextId];
    if (existingSwiper && !existingSwiper.destroyed && host.querySelector(`#royal-swiper-${contextId}`)) {
        host.querySelectorAll('.carrom-arena-card[data-arena-mode]').forEach(card => {
            const mKey = card.getAttribute('data-arena-mode');
            const mObj = CARROM_ARENA_MODES.find(x => x.key === mKey);
            if (!mObj) return;
            const prizeEl = card.querySelector('.carrom-prize-val');
            const feeEl = card.querySelector('.carrom-entry-fee-text');
            if (prizeEl) prizeEl.innerText = isRankedFreeContext ? '+25 RP & GOLD' : mObj.rewardCoins;
            if (feeEl) feeEl.innerText = isRankedFreeContext ? 'FREE ENTRY' : mObj.entryFeeText;
        });
        syncArenaSliderSelection(activeMode);
        requestAnimationFrame(() => {
            try {
                existingSwiper.update();
                existingSwiper.slideTo(initialIdx, 0, false);
            } catch (e) {}
        });
        return;
    }

    const slidesHtml = CARROM_ARENA_MODES.map((m, idx) => {
        const isSelected = m.key === activeMode;
        const displayPrize = isRankedFreeContext ? '+25 RP & GOLD' : m.rewardCoins;
        const displayFee = isRankedFreeContext ? 'FREE ENTRY' : m.entryFeeText;
        return `
            <div class="swiper-slide royal-arena-slide ${isSelected ? 'is-active-slide' : ''}"
                 data-arena-mode="${m.key}"
                 data-arena-index="${idx}">
                <div class="carrom-arena-card ${m.themeClass} ${isSelected ? 'active-arena-card' : ''}"
                     data-arena-mode="${m.key}"
                     data-arena-index="${idx}"
                     onclick="onCarromArenaCardClick('${contextId}', '${m.key}', ${idx}, event)"
                     role="button"
                     tabindex="0"
                     aria-label="${m.orderNum}. ${m.topTitle}">
                    <!-- Rich 3D Gold & Black Chess Artwork Backdrop -->
                    <div class="carrom-card-art-bg" aria-hidden="true">
                        <img src="${m.bgImage}" alt="" class="carrom-card-art-img" decoding="async" />
                        <div class="carrom-card-art-scrim"></div>
                    </div>

                    <!-- Top Arena Header with Tier Tag & Active Indicator -->
                    <div class="carrom-top-crest-wrap">
                        <div class="carrom-tier-pill-row">
                            <span class="carrom-tier-chip">${m.tierTag}</span>
                            <span class="carrom-selected-indicator">${isSelected ? 'SELECTED' : `0${m.orderNum}`}</span>
                        </div>
                        <div class="carrom-hero-identity-row">
                            <div class="carrom-monument-holder">
                                ${m.monumentSvg}
                            </div>
                            <div class="carrom-plaque-stack">
                                <div class="carrom-main-plaque ${m.plaqueClass}">
                                    <div class="carrom-plaque-title">${m.topTitle}</div>
                                </div>
                                <div class="carrom-sub-shield">${m.subShield}</div>
                            </div>
                        </div>
                    </div>

                    <!-- Middle Grand Prize Treasury Box -->
                    <div class="carrom-card-rewards-box">
                        <div class="carrom-rewards-ribbon">VICTORY TREASURY PRIZE</div>
                        <div class="carrom-prize-row">
                            ${getTreasureCoinsSVG(m.key)}
                            <div class="carrom-prize-val">${displayPrize}</div>
                        </div>
                    </div>

                    <!-- Entry Stakes Row -->
                    <div class="carrom-entry-fee-box">
                        <span class="carrom-entry-fee-label">ARENA STAKES</span>
                        <span class="carrom-entry-fee-val-wrap">
                            ${getEntryCoinsIconSVG()}
                            <span class="carrom-entry-fee-text">${displayFee}</span>
                        </span>
                    </div>

                    <!-- Bottom Rules + Play CTA -->
                    <div class="carrom-card-footer">
                        <div class="carrom-rules-row">
                            <span class="carrom-rules-text">${m.rulesLabel}</span>
                            <span class="carrom-info-badge" title="${m.topTitle} (${m.subShield})">✓</span>
                        </div>
                        <button type="button" class="carrom-play-cta-btn" onclick="onCarromArenaCardClick('${contextId}', '${m.key}', ${idx}, event, true)">
                            ${m.ctaLabel}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const diamondsHtml = CARROM_ARENA_MODES.map((m, idx) => `
        <button type="button"
                class="royal-diamond-dot ${m.key === activeMode ? 'active' : ''}"
                data-dot-mode="${m.key}"
                onclick="selectAndScrollArenaCard('${contextId}', '${m.key}')"
                aria-label="Slide ${idx + 1}: ${m.topTitle}"></button>
    `).join('');

    host.innerHTML = `
        <div class="royal-swiper-stage">
            <button type="button" class="royal-tri-arrow royal-tri-arrow-left" onclick="slideCarromArena('${contextId}', -1)" aria-label="Slide Left">
                ${getGoldenTriArrowSVG('left')}
            </button>
            <div class="swiper royal-arena-swiper" id="royal-swiper-${contextId}">
                <div class="swiper-wrapper">
                    ${slidesHtml}
                </div>
            </div>
            <button type="button" class="royal-tri-arrow royal-tri-arrow-right" onclick="slideCarromArena('${contextId}', 1)" aria-label="Slide Right">
                ${getGoldenTriArrowSVG('right')}
            </button>
        </div>
        <div class="royal-swiper-Indicator-row" id="carrom-slider-dots-${contextId}">
            ${diamondsHtml}
        </div>
    `;

    initRoyalSwiperInstance(contextId, initialIdx);
}

function initRoyalSwiperInstance(contextId, initialIdx = 0) {
    const swiperEl = document.getElementById(`royal-swiper-${contextId}`);
    if (!swiperEl || typeof window.Swiper !== 'function') return;

    const instance = new window.Swiper(swiperEl, {
        effect: 'coverflow',
        grabCursor: true,
        centeredSlides: true,
        slidesPerView: 'auto',
        initialSlide: initialIdx,
        speed: 180,
        resistanceRatio: 0.75,
        watchSlidesProgress: true,
        touchRatio: 1.35,
        threshold: 3,
        shortSwipes: true,
        longSwipesRatio: 0.18,
        observer: false,
        observeParents: false,
        coverflowEffect: {
            rotate: 0,
            stretch: -14,
            depth: 75,
            modifier: 1.0,
            slideShadows: false
        },
        keyboard: {
            enabled: true,
            onlyInViewport: true
        },
        on: {
            slideChange: function() {
                const modeObj = CARROM_ARENA_MODES[this.activeIndex];
                if (modeObj) {
                    window.currentBoardViewMode = modeObj.key;
                    try { localStorage.setItem('ftech_board_view_mode', modeObj.key); } catch (e) {}
                    syncArenaSliderSelection(modeObj.key, contextId);
                }
            }
        }
    });

    activeSwiperInstances[contextId] = instance;
}

function scrollToActiveArenaCard(contextId = 'main', smooth = true) {
    const activeMode = window.currentBoardViewMode || 'board2d';
    const targetIdx = Math.max(0, CARROM_ARENA_MODES.findIndex(m => m.key === activeMode));
    const sw = activeSwiperInstances[contextId];
    if (sw && typeof sw.slideTo === 'function') {
        sw.update();
        sw.slideTo(targetIdx, smooth ? 220 : 0, false);
    }
}

function selectAndScrollArenaCard(contextId, modeKey) {
    const targetIdx = Math.max(0, CARROM_ARENA_MODES.findIndex(m => m.key === modeKey));
    window.currentBoardViewMode = modeKey;
    try { localStorage.setItem('ftech_board_view_mode', modeKey); } catch (e) {}
    syncArenaSliderSelection(modeKey);
    const sw = activeSwiperInstances[contextId];
    if (sw && typeof sw.slideTo === 'function') {
        sw.slideTo(targetIdx, 220, false);
    }
}

function slideCarromArena(contextId, delta) {
    const sw = activeSwiperInstances[contextId];
    if (sw) {
        const nextIdx = Math.max(0, Math.min(CARROM_ARENA_MODES.length - 1, sw.activeIndex + delta));
        sw.slideTo(nextIdx, 220, false);
        const modeObj = CARROM_ARENA_MODES[nextIdx];
        if (modeObj) {
            window.currentBoardViewMode = modeObj.key;
            try { localStorage.setItem('ftech_board_view_mode', modeObj.key); } catch (e) {}
            syncArenaSliderSelection(modeObj.key);
        }
        return;
    }
    const currentKey = window.currentBoardViewMode || 'board2d';
    const currentIdx = Math.max(0, CARROM_ARENA_MODES.findIndex(m => m.key === currentKey));
    const nextIdx = Math.max(0, Math.min(CARROM_ARENA_MODES.length - 1, currentIdx + delta));
    selectAndScrollArenaCard(contextId, CARROM_ARENA_MODES[nextIdx].key);
}

function onCarromArenaCardClick(contextId, modeKey, slideIdx, event, forceLaunch = false) {
    if (event) event.stopPropagation();
    const sw = activeSwiperInstances[contextId];

    // If user clicked a peeking side card (and not the Play CTA button directly), smoothly slide it to center first!
    if (!forceLaunch && sw && typeof sw.activeIndex === 'number' && sw.activeIndex !== slideIdx) {
        sw.slideTo(slideIdx, 220, false);
        window.currentBoardViewMode = modeKey;
        try { localStorage.setItem('ftech_board_view_mode', modeKey); } catch (e) {}
        syncArenaSliderSelection(modeKey);
        return;
    }

    window.currentBoardViewMode = modeKey;
    try { localStorage.setItem('ftech_board_view_mode', modeKey); } catch (e) {}
    syncArenaSliderSelection(modeKey);

    // Only launch & exit modal when user explicitly clicks the CTA Play button (forceLaunch === true)
    if (!forceLaunch) {
        return;
    }

    if (typeof window.setBoardViewMode === 'function') {
        window.setBoardViewMode(modeKey);
    }

    // Launch or confirm based on modal context
    if (contextId === 'main') {
        closeArenaSliderModal();
        if (currentArenaSliderGameType === 'ranked') {
            FtechSystem.currentGameMode = 'ranked';
            applyArenaMatchStake(modeKey, 'ranked');
            window.moveAssistEnabled = true;
            if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
                window.syncInGameModeSwitcherVisibility();
            }
            launchRankedMatchmakingQueue();
        } else if (currentArenaSliderGameType === 'play_online') {
            FtechSystem.currentGameMode = 'play_online';
            applyArenaMatchStake(modeKey, 'play_online');
            window.moveAssistEnabled = true;
            if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
                window.syncInGameModeSwitcherVisibility();
            }
            launchPlayOnlineMatchmakingQueue();
        } else if (currentArenaSliderGameType === 'pass_play') {
            FtechSystem.currentGameMode = 'practice';
            applyArenaMatchStake(modeKey, 'pass_play');
            FtechSystem.matchOpponentInfo = {
                username: 'CHALLENGER (BLACK)',
                isBot: false,
                rp: FtechSystem.account ? FtechSystem.account.rp : 0,
                avatarIcon: '♚'
            };
            window.moveAssistEnabled = true;
            if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
                window.syncInGameModeSwitcherVisibility();
            }
            if (typeof startLocalPlay === 'function') {
                startLocalPlay();
            }
        }
    } else if (contextId === 'computer') {
        startV3ComputerMatch();
    } else if (contextId === 'private') {
        if (forceLaunch) {
            applyArenaMatchStake(modeKey, 'private');
            createV3RoomGame();
        } else {
            showToast(`SELECTED ROOM ARENA: ${modeKey.toUpperCase()}`);
        }
    }
}

function openArenaSliderModal(gameType = 'ranked') {
    currentArenaSliderGameType = gameType;

    if (!window.currentBoardViewMode) {
        window.currentBoardViewMode = 'board2d';
    }

    const iconEl = document.getElementById('arena-modal-icon');
    const titleEl = document.getElementById('arena-modal-title');
    const subEl = document.getElementById('arena-modal-subtitle');
    const coinsEl = document.getElementById('arena-wallet-coins');
    const gemsEl = document.getElementById('arena-wallet-gems');

    if (coinsEl && FtechSystem && FtechSystem.account) {
        coinsEl.innerText = FtechSystem.account.coins || 0;
    }
    if (gemsEl && FtechSystem && FtechSystem.account) {
        gemsEl.innerText = FtechSystem.account.gems || 0;
    }

    const launchBtn = document.getElementById('arena-main-launch-cta');
    if (gameType === 'ranked') {
        if (iconEl) iconEl.innerHTML = `<svg viewBox="0 0 36 36" width="22" height="22" fill="none"><path d="M11 7H25V14.5C25 18.8 21.9 22 18 22C14.1 22 11 18.8 11 14.5V7Z" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/><path d="M11 9.5H6.5V12.5C6.5 15.2 8.4 17 11 17M25 9.5H29.5V12.5C29.5 15.2 27.6 17 25 17" stroke="#A1A1AA" stroke-width="1.8" stroke-linecap="round"/><path d="M18 22V27.5M12.5 29.5H23.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></svg>`;
        if (titleEl) titleEl.innerText = 'RANKED';
        if (subEl) subEl.innerText = 'Pick a board & start a ranked match';
        if (launchBtn) launchBtn.innerText = 'ENTER RANKED';
    } else if (gameType === 'play_online') {
        if (iconEl) iconEl.innerHTML = `<svg viewBox="0 0 36 36" width="22" height="22" fill="none"><circle cx="18" cy="18" r="10.5" stroke="#FFFFFF" stroke-width="1.9"/><ellipse cx="18" cy="18" rx="4.8" ry="10.5" stroke="#A1A1AA" stroke-width="1.5"/><path d="M8 14.5H28M8 21.5H28" stroke="#A1A1AA" stroke-width="1.4" stroke-linecap="round"/></svg>`;
        if (titleEl) titleEl.innerText = 'PLAY ONLINE';
        if (subEl) subEl.innerText = 'Pick a board for live matchmaking';
        if (launchBtn) launchBtn.innerText = 'PLAY ONLINE';
    } else if (gameType === 'pass_play') {
        if (iconEl) iconEl.innerHTML = `<svg viewBox="0 0 36 36" width="22" height="22" fill="none"><path d="M6.5 26L8 16.5L11.5 19.5L15 16.5L16.5 26H6.5Z" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/><path d="M19.5 26L21 16.5L24.5 19.5L28 16.5L29.5 26H19.5Z" stroke="#A1A1AA" stroke-width="1.8" stroke-linejoin="round"/><path d="M18 9V14" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/></svg>`;
        if (titleEl) titleEl.innerText = 'PASS & PLAY';
        if (subEl) subEl.innerText = 'Pick a board for 2-player duel';
        if (launchBtn) launchBtn.innerText = 'START DUEL';
    }

    showModal('arena-slider-modal');
    renderCarromArenaSlider('main');
    requestAnimationFrame(() => scrollToActiveArenaCard('main', false));
}

function closeArenaSliderModal() {
    closeModal('arena-slider-modal');
}

function launchSelectedMainArena(event) {
    const modeKey = window.currentBoardViewMode || 'board2d';
    const sw = activeSwiperInstances && activeSwiperInstances['main'];
    const idx = (sw && typeof sw.activeIndex === 'number') ? sw.activeIndex : 0;
    onCarromArenaCardClick('main', modeKey, idx, event, true);
}

window.syncArenaSliderSelection = function(modeKey, contextId = null) {
    const root = (contextId && document.getElementById(`carrom-slider-host-${contextId}`)) || document;
    root.querySelectorAll('.royal-arena-slide[data-arena-mode]').forEach(slide => {
        slide.classList.toggle('is-active-slide', slide.getAttribute('data-arena-mode') === modeKey);
    });
    root.querySelectorAll('.carrom-arena-card[data-arena-mode]').forEach(card => {
        card.classList.toggle('active-arena-card', card.getAttribute('data-arena-mode') === modeKey);
    });
    root.querySelectorAll('.royal-diamond-dot[data-dot-mode]').forEach(dot => {
        dot.classList.toggle('active', dot.getAttribute('data-dot-mode') === modeKey);
    });
};

window.openArenaSliderModal = openArenaSliderModal;
window.closeArenaSliderModal = closeArenaSliderModal;
window.launchSelectedMainArena = launchSelectedMainArena;
window.slideCarromArena = slideCarromArena;
window.onCarromArenaCardClick = onCarromArenaCardClick;
window.selectAndScrollArenaCard = selectAndScrollArenaCard;
window.openPassAndPlayMenu = openPassAndPlayMenu;

// ============================================================================
// ROYAL AMBIENT COSMOS ENGINE — Instant Zero-Delay Flying 3D Royal Gold Coins,
// High-Polygon 3D Chess Pieces & Golden Sparks on #lobby-ambient-canvas & #splash-ambient-canvas
// ============================================================================
(function initRoyalAmbientCosmos() {
    const PIECE_TYPES = ['king', 'queen', 'knight', 'bishop', 'rook', 'pawn'];
    const COIN_EMBLEMS = ['♚', '♛', '♞', '♝', '♜', '♟'];
    const canvasStates = new Map();
    const baked3DPieceSprites = new Map();
    let progressiveBakeQueue = null;
    let progressiveBakeContext = null;

    // High-polygon lathe radial profiles (y from 0.0 bottom pedestal to 1.0 top neck)
    const LATHE_PROFILES = {
        pawn: [
            [0.00, 0.44], [0.05, 0.45], [0.09, 0.39], [0.14, 0.41], [0.19, 0.32],
            [0.26, 0.23], [0.38, 0.18], [0.50, 0.15], [0.60, 0.14], [0.64, 0.24],
            [0.68, 0.16], [0.74, 0.22], [0.82, 0.26], [0.90, 0.23], [0.96, 0.15], [1.00, 0.00]
        ],
        rook: [
            [0.00, 0.46], [0.06, 0.47], [0.11, 0.40], [0.16, 0.42], [0.22, 0.34],
            [0.34, 0.26], [0.50, 0.23], [0.66, 0.22], [0.72, 0.30], [0.77, 0.26],
            [0.82, 0.33], [0.95, 0.33], [1.00, 0.28]
        ],
        bishop: [
            [0.00, 0.45], [0.05, 0.46], [0.10, 0.39], [0.15, 0.41], [0.21, 0.31],
            [0.34, 0.20], [0.48, 0.16], [0.60, 0.15], [0.64, 0.26], [0.68, 0.17],
            [0.76, 0.25], [0.85, 0.26], [0.93, 0.18], [0.97, 0.08], [1.00, 0.06]
        ],
        knight: [
            [0.00, 0.46], [0.06, 0.47], [0.11, 0.40], [0.16, 0.42], [0.22, 0.33],
            [0.32, 0.25], [0.40, 0.27]
        ],
        queen: [
            [0.00, 0.47], [0.05, 0.48], [0.10, 0.41], [0.15, 0.43], [0.21, 0.32],
            [0.35, 0.21], [0.50, 0.16], [0.64, 0.15], [0.68, 0.27], [0.72, 0.18],
            [0.80, 0.25], [0.89, 0.31], [0.95, 0.26], [1.00, 0.14]
        ],
        king: [
            [0.00, 0.48], [0.05, 0.49], [0.10, 0.42], [0.15, 0.44], [0.21, 0.33],
            [0.36, 0.22], [0.52, 0.17], [0.65, 0.16], [0.69, 0.28], [0.73, 0.19],
            [0.82, 0.27], [0.90, 0.32], [0.95, 0.24], [1.00, 0.12]
        ]
    };

    const bakedSparkSprites = new Map();
    let _spritesBakedOnce = false;

    function ensureFast2DPieceSpritesBaked() {
        if (_spritesBakedOnce) return;
        _spritesBakedOnce = true;

        // 1. Pre-bake 3 Platinum Spark Sprites (32x32) once so drawGoldenSpark uses 0 gradients per frame
        for (const hue of ['#FFFFFF', '#E4E4E7', '#A1A1AA']) {
            const sc = document.createElement('canvas');
            sc.width = 32;
            sc.height = 32;
            const sctx = sc.getContext('2d');
            const glow = sctx.createRadialGradient(16, 16, 0, 16, 16, 14);
            glow.addColorStop(0, hue);
            glow.addColorStop(0.45, 'rgba(228, 228, 231, 0.34)');
            glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            sctx.fillStyle = glow;
            sctx.beginPath();
            sctx.arc(16, 16, 14, 0, Math.PI * 2);
            sctx.fill();
            sctx.fillStyle = '#FFFFFF';
            sctx.beginPath();
            sctx.arc(16, 16, 2.6, 0, Math.PI * 2);
            sctx.fill();
            bakedSparkSprites.set(hue, sc);
        }

        // 2. Pre-bake High-Poly 3D Sculpted Lathe Piece Sprites (96x96) once for all 6 piece types x 2 finishes
        const size = 96;
        const s = 42;
        for (const type of PIECE_TYPES) {
            const profile = LATHE_PROFILES[type] || LATHE_PROFILES.pawn;
            for (const finish of ['gold', 'obsidian']) {
                const off = document.createElement('canvas');
                off.width = size;
                off.height = size;
                const octx = off.getContext('2d');
                octx.translate(size / 2, size / 2);

                const aura = octx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 0.85);
                aura.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
                aura.addColorStop(0.55, 'rgba(161, 161, 170, 0.08)');
                aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
                octx.fillStyle = aura;
                octx.beginPath();
                octx.ellipse(0, 0, s * 0.62, s * 0.85, 0, 0, Math.PI * 2);
                octx.fill();

                const hTotal = s * 1.05;
                const slices = 22;
                for (let i = 0; i <= slices; i++) {
                    const t = i / slices;
                    let rNorm = 0.22;
                    for (let k = 0; k < profile.length - 1; k++) {
                        if (t >= profile[k][0] && t <= profile[k + 1][0]) {
                            const localT = (t - profile[k][0]) / Math.max(0.0001, profile[k + 1][0] - profile[k][0]);
                            rNorm = profile[k][1] + (profile[k + 1][1] - profile[k][1]) * localT;
                            break;
                        }
                    }
                    const rx = Math.max(1.2, rNorm * s * 0.76);
                    const ry = Math.max(0.9, rx * 0.22 + 1.2);
                    const cy = (0.5 - t) * hTotal;

                    const sliceGrad = octx.createLinearGradient(-rx, cy, rx, cy);
                    if (finish === 'obsidian') {
                        sliceGrad.addColorStop(0, '#3F3F46');
                        sliceGrad.addColorStop(0.25, '#27272A');
                        sliceGrad.addColorStop(0.55, '#111115');
                        sliceGrad.addColorStop(0.85, '#52525B');
                        sliceGrad.addColorStop(1, '#E4E4E7');
                    } else {
                        sliceGrad.addColorStop(0, '#52525B');
                        sliceGrad.addColorStop(0.28, '#FFFFFF');
                        sliceGrad.addColorStop(0.55, '#D4D4D8');
                        sliceGrad.addColorStop(0.82, '#71717A');
                        sliceGrad.addColorStop(1, '#27272A');
                    }
                    octx.fillStyle = sliceGrad;
                    octx.beginPath();
                    octx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
                    octx.fill();
                }

                if (type === 'king') {
                    octx.fillStyle = '#FFFFFF';
                    octx.fillRect(-s * 0.04, -hTotal * 0.64, s * 0.08, s * 0.20);
                    octx.fillRect(-s * 0.11, -hTotal * 0.58, s * 0.22, s * 0.07);
                }
                baked3DPieceSprites.set(`${type}_${finish}`, [off]);
            }
        }
    }

    function stepProgressive3DSpriteBake() {
        ensureFast2DPieceSpritesBaked();
    }

    let lobbyScrollVelocity = 0;
    let lastLobbyScrollTop = 0;
    let lastActiveScrollOrTouchMs = 0;
    let scrollListenerBound = false;

    function bindLobbyScrollParallax() {
        if (scrollListenerBound) return;
        const scrollStage = document.querySelector('.lobby-scroll-stage');
        if (!scrollStage) return;
        scrollListenerBound = true;
        lastLobbyScrollTop = scrollStage.scrollTop || 0;
        scrollStage.addEventListener('scroll', () => {
            lastActiveScrollOrTouchMs = performance.now();
            const currentTop = scrollStage.scrollTop || 0;
            const delta = currentTop - lastLobbyScrollTop;
            lastLobbyScrollTop = currentTop;
            lobbyScrollVelocity = Math.max(-2.8, Math.min(2.8, lobbyScrollVelocity + delta * 0.03));
        }, { passive: true });
        window.addEventListener('touchmove', () => {
            lastActiveScrollOrTouchMs = performance.now();
        }, { passive: true });
    }

    function createSceneState(canvas, mode) {
        const isSplash = mode === 'splash';
        // User requested ONLY 3D sculpted chess pieces in the background (no flat/round disc coins)
        const coinCount = 0;
        const pieceCount = isSplash ? 12 : 14;
        const sparkCount = isSplash ? 22 : 28;
        const coins = [];
        const pieces = [];
        const sparks = [];

        const w = canvas.width || window.innerWidth || 1280;
        const h = canvas.height || window.innerHeight || 720;

        // 1. Flying 3D Royal 24K Gold Chess Coins (Immediate active flying & 3D spinning motion!)
        for (let i = 0; i < coinCount; i++) {
            coins.push({
                x: Math.random() * w,
                y: Math.random() * h,
                radius: isSplash ? (12 + Math.random() * 11) : (13 + Math.random() * 13),
                vx: (Math.random() - 0.5) * 1.25,
                vy: -(0.88 + Math.random() * 1.45),
                flipPhase: Math.random() * Math.PI * 2,
                flipSpeed: 0.055 + Math.random() * 0.065,
                tiltAngle: (Math.random() - 0.5) * 0.65,
                swayPhase: Math.random() * Math.PI * 2,
                swaySpeed: 0.025 + Math.random() * 0.03,
                alpha: 0.64 + Math.random() * 0.32,
                emblem: COIN_EMBLEMS[i % COIN_EMBLEMS.length],
                isPlatinum: (i % 5 === 4)
            });
        }

        // 2. Flying High-Polygon 3D Sculpted Chess Pieces
        for (let i = 0; i < pieceCount; i++) {
            const type = PIECE_TYPES[i % PIECE_TYPES.length];
            const finish = (i % 3 === 2) ? 'obsidian' : 'gold';
            pieces.push({
                x: Math.random() * w,
                y: Math.random() * h,
                size: isSplash ? (25 + Math.random() * 15) : (24 + Math.random() * 17),
                vx: (Math.random() - 0.5) * 0.85,
                vy: -(0.68 + Math.random() * 1.05),
                pitchPhase: Math.random() * Math.PI * 2,
                pitchSpeed: (0.024 + Math.random() * 0.026) * (Math.random() < 0.5 ? 1 : -1),
                tiltAngle: (Math.random() - 0.5) * 0.48,
                wobblePhase: Math.random() * Math.PI * 2,
                wobbleSpeed: 0.024 + Math.random() * 0.025,
                spinFrame: Math.random() * 8,
                spinSpeed: 0.075 + Math.random() * 0.065,
                alpha: isSplash ? (0.58 + Math.random() * 0.30) : (0.54 + Math.random() * 0.32),
                type,
                finish
            });
        }

        // 3. Rising Golden Sparks
        for (let i = 0; i < sparkCount; i++) {
            sparks.push({
                x: Math.random() * w,
                y: Math.random() * h,
                size: 1.0 + Math.random() * 2.3,
                vx: (Math.random() - 0.5) * 0.65,
                vy: -(0.60 + Math.random() * 1.10),
                twinklePhase: Math.random() * Math.PI * 2,
                twinkleSpeed: 0.04 + Math.random() * 0.05,
                baseAlpha: 0.35 + Math.random() * 0.58,
                hueShift: Math.random() < 0.28 ? '#FFFFFF' : (Math.random() < 0.68 ? '#E4E4E7' : '#A1A1AA')
            });
        }

        return { canvas, ctx: canvas.getContext('2d'), coins, pieces, sparks, mode, lastW: w, lastH: h, lastTime: performance.now() };
    }

    function syncCanvasSize(state) {
        const w = window.innerWidth || 1280;
        const h = window.innerHeight || 720;
        if (state.canvas.width !== w || state.canvas.height !== h) {
            state.canvas.width = w;
            state.canvas.height = h;
            state.lastW = w;
            state.lastH = h;
        }
    }

    // Draw Gleaming 3D Spinning Royal 24K Gold Chess Coin with 3D Edge Thickness & Embossed Chess Emblem
    function drawFlying3DRoyalCoin(ctx, c) {
        const r = c.radius;
        const flipCos = Math.cos(c.flipPhase);
        const flipSin = Math.sin(c.flipPhase);
        const scaleX = Math.max(0.16, Math.abs(flipCos));
        const edgeOffset = flipSin * Math.min(4.2, r * 0.24);

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.tiltAngle + Math.sin(c.swayPhase) * 0.18);
        ctx.globalAlpha = c.alpha;

        // Soft Golden Coin Glow Halo
        const halo = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.55);
        halo.addColorStop(0, c.isPlatinum ? 'rgba(224, 247, 250, 0.32)' : 'rgba(255, 213, 79, 0.36)');
        halo.addColorStop(0.6, 'rgba(212, 160, 23, 0.10)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.55, 0, Math.PI * 2);
        ctx.fill();

        // 3D Coin Rim / Thickness Cylinder Edge
        ctx.fillStyle = c.isPlatinum ? '#607D8B' : '#8A5A0A';
        ctx.beginPath();
        ctx.ellipse(edgeOffset, 0, r * scaleX, r, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main 3D Coin Face
        ctx.scale(scaleX, 1);
        const faceGrad = ctx.createLinearGradient(-r, -r, r, r);
        if (c.isPlatinum) {
            faceGrad.addColorStop(0, '#FFFFFF');
            faceGrad.addColorStop(0.35, '#B2EBF2');
            faceGrad.addColorStop(0.7, '#4DD0E1');
            faceGrad.addColorStop(1, '#263238');
        } else {
            faceGrad.addColorStop(0, '#FFFDF2');
            faceGrad.addColorStop(0.3, '#FFE082');
            faceGrad.addColorStop(0.65, '#F5B027');
            faceGrad.addColorStop(1, '#784B06');
        }
        ctx.fillStyle = faceGrad;
        ctx.strokeStyle = '#FFF8DC';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner Beveled Ring
        ctx.strokeStyle = c.isPlatinum ? 'rgba(13, 30, 40, 0.55)' : 'rgba(92, 56, 6, 0.65)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([2.5, 2]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Embossed Chess Piece Emblem in Center of Coin
        if (scaleX > 0.28) {
            ctx.fillStyle = c.isPlatinum ? '#0D1B2A' : '#3E2404';
            ctx.font = `900 ${Math.round(r * 0.92)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(c.emblem, 0, 1);
        }

        ctx.restore();
    }

    function drawHighPoly3DChessPiece(ctx, p) {
        ensureFast2DPieceSpritesBaked();
        const s = p.size;
        const tilt = p.tiltAngle + Math.sin(p.wobblePhase) * 0.24;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(tilt);
        ctx.globalAlpha = p.alpha;

        const sprites = baked3DPieceSprites.get(`${p.type}_${p.finish}`);
        if (sprites && sprites.length > 0) {
            const sprite = sprites[0];
            const scaleX = 0.86 + 0.14 * Math.cos(p.pitchPhase);
            const scaleY = 0.88 + 0.12 * Math.sin(p.pitchPhase);
            ctx.scale(scaleX, scaleY);
            ctx.drawImage(sprite, -s * 0.86, -s * 0.86, s * 1.72, s * 1.72);
        }
        ctx.restore();
    }

    function drawGoldenSpark(ctx, s) {
        const twinkle = 0.45 + 0.55 * Math.sin(s.twinklePhase);
        const alpha = s.baseAlpha * twinkle;
        if (alpha <= 0.04) return;

        ensureFast2DPieceSpritesBaked();
        const sparkSprite = bakedSparkSprites.get(s.hueShift) || bakedSparkSprites.get('#E4E4E7');
        if (!sparkSprite) return;

        const drawRadius = s.size * 3.2;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(sparkSprite, s.x - drawRadius, s.y - drawRadius, drawRadius * 2, drawRadius * 2);
        ctx.restore();
    }

    function stepCanvas(id, mode, now, forcePreRender = false) {
        const canvas = document.getElementById(id);
        if (!canvas) return;

        let state = canvasStates.get(id);
        const isFirstInit = !state || state.canvas !== canvas;
        if (isFirstInit) {
            state = createSceneState(canvas, mode);
            canvasStates.set(id, state);
        }

        const parentScreen = canvas.closest('main, .screen-container');
        // Always render Frame 0 even if parentScreen has .hidden-screen so the canvas is NEVER blank when shown!
        if (!forcePreRender && !isFirstInit && parentScreen && parentScreen.classList.contains('hidden-screen')) {
            state.lastTime = now;
            return;
        }

        if (mode === 'lobby') {
            bindLobbyScrollParallax();
        }

        const dtMs = Math.min(50, Math.max(8, now - (state.lastTime || now)));
        state.lastTime = now;
        const dtScale = dtMs / 16.667;

        syncCanvasSize(state);
        const { ctx, coins, pieces, sparks } = state;
        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        const scrollParallax = (mode === 'lobby') ? lobbyScrollVelocity : 0;

        // 1. Update & Draw Golden Sparks
        for (let i = 0; i < sparks.length; i++) {
            const s = sparks[i];
            s.x += (s.vx + Math.sin(s.twinklePhase * 0.5) * 0.22) * dtScale;
            s.y += (s.vy - scrollParallax * 0.08) * dtScale;
            s.twinklePhase += s.twinkleSpeed * dtScale;

            if (s.y < -14) {
                s.y = h + 12;
                s.x = Math.random() * w;
            } else if (s.y > h + 14) {
                s.y = -12;
                s.x = Math.random() * w;
            }
            if (s.x < -14) s.x = w + 12;
            if (s.x > w + 14) s.x = -12;

            drawGoldenSpark(ctx, s);
        }

        // 2. Update & Draw Flying 3D Royal 24K Gold Chess Coins
        for (let i = 0; i < coins.length; i++) {
            const c = coins[i];
            c.flipPhase += c.flipSpeed * dtScale;
            c.swayPhase += c.swaySpeed * dtScale;
            c.x += (c.vx + Math.sin(c.swayPhase) * 0.42) * dtScale;
            c.y += (c.vy - scrollParallax * 0.14) * dtScale;

            if (c.y < -36) {
                c.y = h + 32;
                c.x = Math.random() * w;
            } else if (c.y > h + 36) {
                c.y = -32;
                c.x = Math.random() * w;
            }
            if (c.x < -36) c.x = w + 32;
            if (c.x > w + 36) c.x = -32;

            drawFlying3DRoyalCoin(ctx, c);
        }

        // 3. Update & Draw High-Polygon 3D Sculpted Chess Pieces
        for (let i = 0; i < pieces.length; i++) {
            const p = pieces[i];
            p.wobblePhase += p.wobbleSpeed * dtScale;
            p.pitchPhase += p.pitchSpeed * dtScale;
            p.spinFrame = (p.spinFrame + p.spinSpeed * dtScale) % 8;
            p.x += (p.vx + Math.sin(p.wobblePhase) * 0.34) * dtScale;
            p.y += (p.vy - scrollParallax * 0.12) * dtScale;

            if (p.y < -48) {
                p.y = h + 42;
                p.x = Math.random() * w;
            } else if (p.y > h + 48) {
                p.y = -42;
                p.x = Math.random() * w;
            }
            if (p.x < -48) p.x = w + 42;
            if (p.x > w + 48) p.x = -42;

            drawHighPoly3DChessPiece(ctx, p);
        }

        if (mode === 'lobby') {
            lobbyScrollVelocity *= 0.85;
            if (Math.abs(lobbyScrollVelocity) < 0.01) lobbyScrollVelocity = 0;
        }
    }

    function removeResidualInstallButton() {
        const oldInstallBtn = document.getElementById('pwa-install-btn');
        if (oldInstallBtn) oldInstallBtn.remove();
    }

    let lastAmbientLoopTick = 0;
    function animateLoop(now) {
        const gameScreen = document.getElementById('game-screen');
        if (gameScreen && !gameScreen.classList.contains('hidden-screen')) {
            setTimeout(() => requestAnimationFrame(animateLoop), 400);
            return;
        }
        // Pause background ambient canvas while any modal (VS Computer, Arena Slider, Store, etc.) is open
        if (document.querySelector('.modal-overlay.visible-modal')) {
            setTimeout(() => requestAnimationFrame(animateLoop), 250);
            return;
        }
        const timestamp = now || performance.now();
        // Pause background ambient canvas while user is actively scrolling or swiping for 60 FPS scroll response
        if (timestamp - lastActiveScrollOrTouchMs < 240) {
            setTimeout(() => requestAnimationFrame(animateLoop), 120);
            return;
        }
        if (timestamp - lastAmbientLoopTick < 44) {
            requestAnimationFrame(animateLoop);
            return;
        }
        lastAmbientLoopTick = timestamp;
        stepCanvas('splash-ambient-canvas', 'splash', timestamp, false);
        stepCanvas('lobby-ambient-canvas', 'lobby', timestamp, false);
        requestAnimationFrame(animateLoop);
    }

    function bootAmbientAndPrewarmSliders() {
        removeResidualInstallButton();
        ensureFast2DPieceSpritesBaked();
        const now = performance.now();
        // Pre-draw both canvases immediately so neither Splash nor Lobby is ever blank for even 1ms!
        stepCanvas('splash-ambient-canvas', 'splash', now, true);
        stepCanvas('lobby-ambient-canvas', 'lobby', now, true);
        if (!navigator.webdriver && !/HeadlessChrome/i.test(navigator.userAgent || '')) {
            requestAnimationFrame(animateLoop);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootAmbientAndPrewarmSliders);
    } else {
        bootAmbientAndPrewarmSliders();
    }
})();

// ============================================================================
// UNIVERSAL STORE 360° & ROYAL ITEM PREVIEW MODAL (ALL 8 CATEGORIES)
// ============================================================================
function openStoreItemPreviewModal(category, itemId, opts = {}) {
    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.purgeExpiredTrialItems === 'function') {
        FtechSystem.purgeExpiredTrialItems();
    }
    const acc = (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? FtechSystem.account : _defaultFtechFallback.account;
    ensureAccountPieceModelsState(acc);

    let item = null;
    let is3DInteractive = false;
    let badgeText = 'PREVIEW';
    let stageHtml = '';
    let owned = false;
    let equipped = false;
    let trialInfo = (typeof FtechSystem.getActiveTrialInfo === 'function') ? FtechSystem.getActiveTrialInfo(itemId) : null;
    let equipActionJs = '';
    let buyActionJs = '';
    let resetActionJs = '';

    if (category === 'boards') {
        const allBoards = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.boards) && FtechSystem.catalog.boards.length)
            ? FtechSystem.catalog.boards : _defaultFtechFallback.catalog.boards;
        item = allBoards.find(b => b.id === itemId) || allBoards[0];
        is3DInteractive = true;
        const royal = getRoyalTierMeta(item.cost);
        badgeText = item.tier === 0 ? 'CLASSIC 3D BOARD' : `TIER ${item.tier} • ${royal.label.toUpperCase()} 3D`;
        owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
        equipped = ((acc.equippedBoard || acc.board || 'board_default') === item.id);
        stageHtml = `
            <div class="smart-glass-stage-image-wrap is-360-interactive">
                <canvas class="board-3d-preview-canvas inspector-board-3d-canvas" width="360" height="250" data-board-id="${item.id}" data-board-tier="${item.tier || 0}" data-interactive-360="1" data-testid="preview-360-canvas"></canvas>
                <div class="preview-360-hud-row">
                    <span class="preview-360-drag-pill">↔ Drag 360° to rotate</span>
                    <button type="button" class="preview-360-reset-btn" onclick="var c=document.querySelector('#smart-glass-board-showcase-modal [data-interactive-360]'); if(c&&c._resetOrbit360)c._resetOrbit360();">↺ Reset Angle</button>
                </div>
            </div>
        `;
        equipActionJs = `equipV3Item('boards', '${item.id}'); closeSmartGlassBoardShowcase();`;
        buyActionJs = `purchaseV3Item('boards', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
        if (item.id !== 'board_default') resetActionJs = `equipV3Item('boards', 'board_default'); closeSmartGlassBoardShowcase();`;
    } else if (category === 'skins') {
        const allSkins = (FtechSystem.catalog && Array.isArray(FtechSystem.catalog.skins) && FtechSystem.catalog.skins.length)
            ? FtechSystem.catalog.skins : _defaultFtechFallback.catalog.skins;
        item = allSkins.find(s => s.id === itemId) || allSkins[0];
        is3DInteractive = true;
        const royal = getRoyalTierMeta(item.cost);
        badgeText = item.structureTier ? `TIER ${item.structureTier} • ${royal.label.toUpperCase()} 6-PIECE` : 'CLASSIC 6-PIECE SKIN';
        owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
        equipped = ((acc.equippedSkin || acc.skin || 'skin_default') === item.id);
        stageHtml = `
            <div class="smart-glass-stage-image-wrap is-360-interactive is-skin-360-wrap">
                <canvas class="skin-line-3d-preview-canvas inspector-skin-3d-canvas" width="380" height="170"
                    data-skin-id="${item.id}"
                    data-skin-tier="${item.structureTier || 0}"
                    data-skin-whex="${item.wHex || '#f5f0e6'}"
                    data-skin-bhex="${item.bHex || '#1e293b'}"
                    data-skin-trim="${item.trimHex || '#d4af37'}"
                    data-skin-glow="${item.glowHex || '#38bdf8'}"
                    data-interactive-360="1"
                    data-testid="preview-360-canvas"></canvas>
                <div class="skin-6piece-line-labels-row" style="width:100%;max-width:360px;">
                    <span>Pawn</span><span>Knight</span><span>Bishop</span><span>Rook</span><span>Queen</span><span>King</span>
                </div>
                <div class="preview-360-hud-row">
                    <span class="preview-360-drag-pill">↔ Drag 360° to inspect set</span>
                    <button type="button" class="preview-360-reset-btn" onclick="var c=document.querySelector('#smart-glass-board-showcase-modal [data-interactive-360]'); if(c&&c._resetOrbit360)c._resetOrbit360();">↺ Reset Angle</button>
                </div>
            </div>
        `;
        equipActionJs = `equipV3Item('skins', '${item.id}'); closeSmartGlassBoardShowcase();`;
        buyActionJs = `purchaseV3Item('skins', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
    } else if (category === 'pieceModel' || category === 'avatars') {
        if (category === 'pieceModel') {
            const pKey = _resolvePieceTypeFromAvatarId(opts.pieceType || itemId);
            const models = getPieceModelsList(pKey);
            item = models.find(m => m.id === itemId) || models[0];
            is3DInteractive = true;
            const royal = getRoyalTierMeta(item.cost);
            badgeText = item.tier === 0 ? `${pKey.toUpperCase()} • CLASSIC 3D` : `TIER ${item.tier} • ${royal.label.toUpperCase()} 3D`;
            owned = item.cost === 0 || acc.unlockedPieceModels.includes(item.id) || (acc.inventory && acc.inventory.includes(item.id));
            equipped = ((acc.equippedPieceModels && acc.equippedPieceModels[pKey]) || `${pKey}_model_default`) === item.id;
            stageHtml = `
                <div class="smart-glass-stage-image-wrap is-360-interactive">
                    <canvas class="pawn-3d-preview-canvas inspector-piece-3d-canvas" width="240" height="240" data-piece-type="${pKey}" data-pawn-tier="${item.tier || 0}" data-interactive-360="1" data-testid="preview-360-canvas"></canvas>
                    <div class="preview-360-hud-row">
                        <span class="preview-360-drag-pill">↔ Drag 360° to rotate</span>
                        <button type="button" class="preview-360-reset-btn" onclick="var c=document.querySelector('#smart-glass-board-showcase-modal [data-interactive-360]'); if(c&&c._resetOrbit360)c._resetOrbit360();">↺ Reset Angle</button>
                    </div>
                </div>
            `;
            equipActionJs = `equipPiece3DModel('${pKey}', '${item.id}'); closeSmartGlassBoardShowcase();`;
            buyActionJs = `claimPiece3DModel('${pKey}', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
        } else {
            const allAvatars = (FtechSystem.catalog && FtechSystem.catalog.avatars) || _defaultFtechFallback.catalog.avatars;
            item = allAvatars.find(a => a.id === itemId) || allAvatars[0];
            const pKey = _resolvePieceTypeFromAvatarId(item.pieceType || item.id);
            const eqMod = (acc.equippedPieceModels && acc.equippedPieceModels[pKey]) || `${pKey}_model_default`;
            const tierMatch = /_model_(\d+)$/.exec(eqMod);
            const pTier = tierMatch ? Number(tierMatch[1]) : (item.id === 'avatar_knight' ? 1 : 0);
            is3DInteractive = true;
            badgeText = trialInfo ? `3D CREST • ⏱ ${trialInfo.remainingLabel.toUpperCase()}` : `${pKey.toUpperCase()} • 3D CREST`;
            owned = item.cost === 0 || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
            equipped = (acc.avatar === item.id);
            stageHtml = `
                <div class="smart-glass-stage-image-wrap is-360-interactive">
                    <canvas class="pawn-3d-preview-canvas inspector-piece-3d-canvas" width="240" height="240" data-piece-type="${pKey}" data-pawn-tier="${pTier}" data-interactive-360="1" data-testid="preview-360-canvas"></canvas>
                    <div class="preview-360-hud-row">
                        <span class="preview-360-drag-pill">↔ Drag 360° to rotate</span>
                        <button type="button" class="preview-360-reset-btn" onclick="var c=document.querySelector('#smart-glass-board-showcase-modal [data-interactive-360]'); if(c&&c._resetOrbit360)c._resetOrbit360();">↺ Reset Angle</button>
                    </div>
                </div>
            `;
            equipActionJs = `equipV3Item('avatars', '${item.id}'); closeSmartGlassBoardShowcase();`;
            buyActionJs = `purchaseV3Item('avatars', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
        }
    } else if (category === 'frames') {
        const allFrames = (FtechSystem.catalog && FtechSystem.catalog.frames && FtechSystem.catalog.frames.length >= 15)
            ? FtechSystem.catalog.frames : _defaultFtechFallback.catalog.frames;
        item = allFrames.find(f => f.id === itemId) || allFrames[0];
        const royal = getRoyalTierMeta(item.cost);
        badgeText = trialInfo ? `ROYAL FRAME • ⏱ ${trialInfo.remainingLabel.toUpperCase()}` : `${royal.label.toUpperCase()} CREST FRAME`;
        owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
        equipped = (acc.frame === item.id);
        const frameSvg = typeof window.generateChessFrameSVG === 'function' ? window.generateChessFrameSVG(item, { overlayOnly: false }) : '';
        stageHtml = `
            <div class="smart-glass-stage-image-wrap preview-royal-frame-stage">
                <div class="preview-frame-large-box">${frameSvg}</div>
                <div class="preview-live-meta-tag">Live Profile &amp; Match Avatar Frame</div>
            </div>
        `;
        equipActionJs = `equipV3Item('frames', '${item.id}'); closeSmartGlassBoardShowcase();`;
        buyActionJs = `purchaseV3Item('frames', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
    } else if (category === 'themes') {
        const allThemes = (FtechSystem.catalog && FtechSystem.catalog.themes && FtechSystem.catalog.themes.length >= 5)
            ? FtechSystem.catalog.themes : _defaultFtechFallback.catalog.themes;
        item = allThemes.find(t => t.id === itemId) || allThemes[0];
        const royal = getRoyalTierMeta(item.cost);
        const rankDetails = FtechSystem.getRankDetails(acc.rp || 0);
        const miniLogoSvg = generateHudRankCoinSVG(rankDetails.rankId || 'pawn');
        const badgeSvg = item.id === 'theme_default' ? '<span class="emp-none-label">No Crest</span>' : window.generateProfilePrestigeBadgeSVG(item.id, { size: 78 });
        badgeText = `${royal.label.toUpperCase()} PRESTIGE CREST`;
        owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
        equipped = (acc.theme === item.id);
        stageHtml = `
            <div class="smart-glass-stage-image-wrap preview-prestige-large-stage">
                <div class="preview-prestige-crest-slot">${badgeSvg}</div>
                <div class="prestige-batch-avatar-circle" style="width:74px;height:74px;border-color:rgba(255,255,255,0.34);">${miniLogoSvg}</div>
                <div class="preview-live-meta-tag">${acc.username || 'Player'} • Lobby &amp; Match Crest</div>
            </div>
        `;
        equipActionJs = `equipV3Item('themes', '${item.id}'); closeSmartGlassBoardShowcase();`;
        buyActionJs = `purchaseV3Item('themes', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
    } else if (category === 'titles') {
        const allTitles = (FtechSystem.catalog && FtechSystem.catalog.titles && FtechSystem.catalog.titles.length >= 10)
            ? FtechSystem.catalog.titles : _defaultFtechFallback.catalog.titles;
        item = allTitles.find(t => t.id === itemId) || allTitles[0];
        const royal = getRoyalTierMeta(item.cost);
        badgeText = `${royal.label.toUpperCase()} PLAYER TITLE`;
        owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
        equipped = (acc.title === item.id);
        const bannerHtml = typeof window.generateChessTitleBannerHTML === 'function'
            ? window.generateChessTitleBannerHTML(item, { mode: 'profile' })
            : `<div class="luxury-title-plaque">${item.name}</div>`;
        stageHtml = `
            <div class="smart-glass-stage-image-wrap preview-title-large-stage">
                <div class="preview-title-player-name">${acc.username || 'Player'}</div>
                <div class="preview-title-banner-mount">${bannerHtml}</div>
                <div class="preview-live-meta-tag">Displayed on Profile &amp; Match Intro</div>
            </div>
        `;
        equipActionJs = `equipV3Item('titles', '${item.id}'); closeSmartGlassBoardShowcase();`;
        buyActionJs = `purchaseV3Item('titles', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
    } else if (category === 'sounds') {
        const allSounds = (FtechSystem.catalog && FtechSystem.catalog.sounds && FtechSystem.catalog.sounds.length >= 4)
            ? FtechSystem.catalog.sounds : _defaultFtechFallback.catalog.sounds;
        item = allSounds.find(s => s.id === itemId) || allSounds[0];
        badgeText = item.acousticBadge || 'STUDIO SOUND PACK';
        owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
        equipped = ((acc.sound || 'sound_default') === item.id);
        stageHtml = `
            <div class="smart-glass-stage-image-wrap preview-sound-deck-stage">
                <div class="preview-sound-icon-ring">${getInlineRoyalIconSVG('sound', 34)}</div>
                <div class="preview-sound-deck-btns">
                    <button type="button" class="emp-sound-mini-btn" onclick="if(window.previewMoveSound) window.previewMoveSound('${item.id}')">▶ Move</button>
                    <button type="button" class="emp-sound-mini-btn" onclick="if(window.previewSoundPackEvent){window.previewSoundPackEvent('${item.id}','capture');}else if(window.previewMoveSound){window.previewMoveSound('${item.id}');}">⚔ Capture</button>
                    <button type="button" class="emp-sound-mini-btn" onclick="if(window.previewSoundPackEvent){window.previewSoundPackEvent('${item.id}','check');}else if(window.previewCheckmateSound){window.previewCheckmateSound('${item.id}');}">⚠ Check</button>
                    <button type="button" class="emp-sound-mini-btn is-mate-btn" onclick="if(window.previewCheckmateSound) window.previewCheckmateSound('${item.id}')">⚡ Mate</button>
                </div>
                <div class="preview-live-meta-tag">Audition Move, Capture, Check &amp; Checkmate</div>
            </div>
        `;
        equipActionJs = `equipV3Item('sounds', '${item.id}'); closeSmartGlassBoardShowcase();`;
        buyActionJs = `purchaseV3Item('sounds', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
    } else {
        const allEmotes = (FtechSystem.catalog && FtechSystem.catalog.emotes && FtechSystem.catalog.emotes.length >= 4)
            ? FtechSystem.catalog.emotes : _defaultFtechFallback.catalog.emotes;
        item = allEmotes.find(e => e.id === itemId) || allEmotes[0];
        badgeText = 'MATCH REACTION';
        owned = (item.cost === 0) || !!trialInfo || (acc.inventory && acc.inventory.includes(item.id));
        equipped = Array.isArray(acc.equippedEmotes) && acc.equippedEmotes.includes(item.id);
        stageHtml = `
            <div class="smart-glass-stage-image-wrap preview-emoji-large-stage">
                <div class="emoji-medallion-orb" style="width:92px;height:92px;"><span class="emoji-medallion-glyph" style="font-size:48px;">${item.icon || '😎'}</span></div>
                <div class="preview-live-meta-tag">Live In-Match Chat Reaction</div>
            </div>
        `;
        equipActionJs = `equipV3Item('emotes', '${item.id}'); closeSmartGlassBoardShowcase();`;
        buyActionJs = `purchaseV3Item('emotes', '${item.id}', ${item.cost}); closeSmartGlassBoardShowcase();`;
    }

    let modal = document.getElementById('smart-glass-board-showcase-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'smart-glass-board-showcase-modal';
        modal.onclick = (e) => {
            if (e.target === modal) closeSmartGlassBoardShowcase();
        };
        document.body.appendChild(modal);
    }

    let actionBtnHtml = '';
    if (trialInfo) {
        actionBtnHtml = `
            ${equipped
                ? `<span class="emp-cta-equipped inspector-equipped-pill">✓ Equipped (Trial)</span>`
                : `<button type="button" class="btn btn-outline inspector-secondary-btn" onclick="${equipActionJs}">EQUIP TRIAL</button>`}
            <button type="button" class="btn btn-primary inspector-primary-btn" onclick="${buyActionJs}">BUY PERMANENT • 🪙 ${(item.cost || 0).toLocaleString()}</button>
        `;
    } else if (equipped) {
        actionBtnHtml = `<span class="emp-cta-equipped inspector-equipped-pill">✓ Equipped</span>`;
    } else if (owned) {
        actionBtnHtml = `<button type="button" class="btn btn-primary inspector-primary-btn" onclick="${equipActionJs}">EQUIP</button>`;
    } else {
        actionBtnHtml = `<button type="button" class="btn btn-primary inspector-primary-btn" onclick="${buyActionJs}">BUY • 🪙 ${(item.cost || 0).toLocaleString()}</button>`;
    }

    modal.className = 'modal-overlay smart-glass-showcase-overlay visible-modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-box luxury-modal-box smart-glass-showcase-box" onclick="event.stopPropagation()">
            <div class="smart-glass-modal-header">
                <div class="smart-glass-modal-title-group">
                    <span class="smart-glass-flagship-badge">${badgeText}</span>
                    <h3 class="smart-glass-modal-heading">${item.name || 'Preview'}</h3>
                    <p class="smart-glass-modal-sub">${item.subtitle || 'Royal Tournament Customization'}</p>
                </div>
                <button type="button" class="modal-close-btn red-close-box-btn inspector-red-close-btn" onclick="closeSmartGlassBoardShowcase()" aria-label="Close Preview" title="Close">✕</button>
            </div>

            <div class="smart-glass-modal-stage">
                ${stageHtml}
            </div>

            <div class="smart-glass-modal-footer">
                ${resetActionJs
                    ? `<button type="button" class="btn btn-outline inspector-secondary-btn" onclick="${resetActionJs}">↺ DEFAULT</button>`
                    : `<button type="button" class="btn btn-outline inspector-secondary-btn" onclick="closeSmartGlassBoardShowcase();">CLOSE</button>`
                }
                <div class="smart-glass-footer-actions">
                    ${actionBtnHtml}
                </div>
            </div>
        </div>
    `;
    if (is3DInteractive) {
        requestAnimationFrame(() => startPawnPreviewLoop());
    }
}
window.openStoreItemPreviewModal = openStoreItemPreviewModal;

function open3DBoardInspectorModal(boardId) {
    openStoreItemPreviewModal('boards', boardId || 'board_3d_3');
}
window.open3DBoardInspectorModal = open3DBoardInspectorModal;
window.openSmartGlassBoardShowcase = open3DBoardInspectorModal;

function closeSmartGlassBoardShowcase() {
    const modal = document.getElementById('smart-glass-board-showcase-modal');
    if (modal) {
        modal.classList.remove('visible-modal', 'active');
        modal.classList.add('hidden-modal');
        modal.style.display = 'none';
        modal.remove();
    }
}
window.closeSmartGlassBoardShowcase = closeSmartGlassBoardShowcase;

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (window.FtechRewardModalController && window.FtechRewardModalController.isOpen()) {
            window.FtechRewardModalController.dismissCurrentModal();
            return;
        }
        closeSmartGlassBoardShowcase();
    }
});

// ============================================================================
// SETTINGS 6-TIER GRAPHICS, TARGET FPS & COMPATIBILITY MATRIX HANDLERS
// ============================================================================
function onSettingsGfxPresetChange(modeVal) {
    if (typeof FtechGraphicsEngine === 'undefined') return;
    FtechGraphicsEngine.applyPreset(modeVal);
    const tierEl = document.getElementById('settings-active-gfx-tier');
    if (tierEl) tierEl.innerText = FtechGraphicsEngine.currentMode;
}
window.onSettingsGfxPresetChange = onSettingsGfxPresetChange;

function onSettingsTargetFpsChange(fpsVal) {
    if (typeof FtechGraphicsEngine === 'undefined') return;
    const eff = FtechGraphicsEngine.setTargetFps(Number(fpsVal));
    const fpsEl = document.getElementById('settings-active-fps-val');
    if (fpsEl) fpsEl.innerText = `${eff} FPS`;
    document.querySelectorAll('.settings-fps-btn').forEach(btn => {
        btn.classList.toggle('is-active', Number(btn.getAttribute('data-fps')) === Number(fpsVal));
    });
}
window.onSettingsTargetFpsChange = onSettingsTargetFpsChange;

function toggleSettingsCompatibilityMatrix() {
    const host = document.getElementById('settings-compat-matrix-host');
    if (!host) return;
    if (!host.classList.contains('hidden-info')) {
        host.classList.add('hidden-info');
        return;
    }
    const rows = (window.MeerashBenchmarkRunner && typeof window.MeerashBenchmarkRunner.runCompatibilityMatrix === 'function')
        ? window.MeerashBenchmarkRunner.runCompatibilityMatrix()
        : [];
    host.innerHTML = `
        <div class="settings-matrix-table-wrap">
            <table class="settings-matrix-table">
                <thead>
                    <tr>
                        <th>HARDWARE CLASS</th>
                        <th>DETECTED TIER</th>
                        <th>QUALITY</th>
                        <th>TARGET FPS</th>
                        <th>DPR CAP</th>
                        <th>SHADOW MAP</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows.map(r => `
                        <tr>
                            <td>${r.deviceClass}</td>
                            <td>${r.detectedTier.replace(/_/g, ' ').toUpperCase()}</td>
                            <td style="color:#FFFFFF;font-weight:800;">${r.recommendedQuality}</td>
                            <td style="color:#D4D4D8;">${r.recommendedFps} FPS</td>
                            <td>${r.dprCap}x</td>
                            <td>${r.shadows ? (r.shadowMapSize + 'px') : 'OFF'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    host.classList.remove('hidden-info');
}
window.toggleSettingsCompatibilityMatrix = toggleSettingsCompatibilityMatrix;

// ============================================================================
// PHASE A: UNIFIED CENTERED 3D/SVG IN-GAME REWARD CLAIM MODAL CONTROLLER
// Replaces all website-style reward toast notifications with a centered 3D/SVG
// modal with confirmation-first display and duplicate-claim protection.
// ============================================================================
const FtechRewardModalController = {
    _claimedLedgerKeys: new Set(),
    _inFlightLocks: new Set(),
    _queue: [],
    _isShowing: false,
    _lastPresentedPayload: null,

    isClaimLocked(claimKey) {
        if (!claimKey) return false;
        const key = String(claimKey);
        return this._inFlightLocks.has(key) || this._claimedLedgerKeys.has(key);
    },

    isOpen() {
        if (typeof document === 'undefined') return this._isShowing;
        const modal = document.getElementById('sovereign-reward-claim-modal');
        return Boolean(modal && !modal.classList.contains('hidden-modal'));
    },

    getEmblemHeroSVG(emblemType = 'coin_vault') {
        const type = String(emblemType || 'coin_vault').toLowerCase();
        if (['pawn', 'knight', 'bishop', 'rook', 'queen', 'king', 'gm', 'grandmaster', 'legend'].includes(type)) {
            if (typeof generateHudRankCoinSVG === 'function') {
                return `<div style="width:96px;height:96px;display:flex;align-items:center;justify-content:center;">${generateHudRankCoinSVG(type === 'gm' || type === 'grandmaster' ? 'legend' : type, null, 4)}</div>`;
            }
        }
        if (type === 'trophy') {
            return `
                <svg viewBox="0 0 110 110" width="98" height="98" aria-hidden="true">
                    <defs>
                        <linearGradient id="rwTrophyGold" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#FFFFFF"/>
                            <stop offset="35%" stop-color="#E4E4E7"/>
                            <stop offset="72%" stop-color="#A1A1AA"/>
                            <stop offset="100%" stop-color="#52525B"/>
                        </linearGradient>
                        <radialGradient id="rwTrophyCore" cx="50%" cy="42%" r="52%">
                            <stop offset="0%" stop-color="rgba(255,255,255,0.28)"/>
                            <stop offset="100%" stop-color="rgba(9,9,11,0)"/>
                        </radialGradient>
                    </defs>
                    <circle cx="55" cy="55" r="48" fill="url(#rwTrophyCore)"/>
                    <circle cx="55" cy="55" r="44" fill="#111115" stroke="url(#rwTrophyGold)" stroke-width="2.6"/>
                    <path d="M35 30H75V48C75 60 66 69 55 69C44 69 35 60 35 48V30Z" fill="url(#rwTrophyGold)" stroke="#FFFFFF" stroke-width="1.5"/>
                    <path d="M35 35H25V44C25 51 29 56 36 56M75 35H85V44C85 51 81 56 74 56" fill="none" stroke="url(#rwTrophyGold)" stroke-width="3" stroke-linecap="round"/>
                    <rect x="49" y="69" width="12" height="11" rx="2" fill="url(#rwTrophyGold)"/>
                    <rect x="37" y="80" width="36" height="7" rx="3" fill="url(#rwTrophyGold)" stroke="#FFFFFF" stroke-width="1.2"/>
                    <polygon points="55,37 58.5,44.5 66.5,45.5 60.5,51 62,59 55,55 48,59 49.5,51 43.5,45.5 51.5,44.5" fill="#111115"/>
                </svg>
            `;
        }
        if (type === 'xp') {
            return `
                <svg viewBox="0 0 110 110" width="98" height="98" aria-hidden="true">
                    <defs>
                        <linearGradient id="rwXpGold" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#FFFFFF"/>
                            <stop offset="48%" stop-color="#D4D4D8"/>
                            <stop offset="100%" stop-color="#52525B"/>
                        </linearGradient>
                    </defs>
                    <circle cx="55" cy="55" r="44" fill="#111115" stroke="#E4E4E7" stroke-width="2.5"/>
                    <polygon points="55,16 65,41 92,43 71,60 78,86 55,71 32,86 39,60 18,43 45,41" fill="url(#rwXpGold)" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
                    <circle cx="55" cy="54" r="11" fill="#FFFFFF"/>
                </svg>
            `;
        }
        // Default: 3D Royal Treasury Bullion & Sovereign Crown
        if (typeof generateRealisticTreasuryGoldSVG === 'function') {
            return generateRealisticTreasuryGoldSVG(7, 'vault', 2500);
        }
        return getInlineRoyalIconSVG('coin', 64);
    },

    getTileIconSVG(iconKey = 'coin') {
        const key = String(iconKey || 'coin').toLowerCase();
        if (key === 'xp') {
            return `<svg viewBox="0 0 24 24" width="26" height="26"><polygon points="12,2 15,9 22,9.8 16.8,14.8 18.2,22 12,18.2 5.8,22 7.2,14.8 2,9.8 9,9" fill="#E4E4E7" stroke="#FFFFFF" stroke-width="1.3"/></svg>`;
        }
        if (key === 'trophy') {
            return `<svg viewBox="0 0 24 24" width="26" height="26"><path d="M6 4h12v5a6 6 0 0 1-12 0V4z" fill="#E4E4E7" stroke="#FFFFFF" stroke-width="1.3"/><path d="M9 19h6M12 15v4" stroke="#E4E4E7" stroke-width="2" stroke-linecap="round"/></svg>`;
        }
        return getInlineRoyalIconSVG(key, 26);
    },

    /**
     * Presents the Unified Centered 3D/SVG Reward Claim Modal after reward state is persisted.
     * Prevents duplicate claims for the same claimKey.
     */
    presentRewardClaim(payload = {}) {
        const claimKey = payload.claimKey ? String(payload.claimKey) : `reward_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        if (this.isClaimLocked(claimKey)) {
            return { presented: false, reason: 'duplicate_claim_blocked', claimKey };
        }

        this._inFlightLocks.add(claimKey);
        try {
            // Confirm local/backend state persistence before marking claimed
            if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.saveData === 'function') {
                FtechSystem.saveData();
            }
            this._claimedLedgerKeys.add(claimKey);
        } finally {
            this._inFlightLocks.delete(claimKey);
        }

        const normalizedPayload = {
            claimKey,
            category: String(payload.category || 'ROYAL TREASURY CLAIM').toUpperCase(),
            title: String(payload.title || 'REWARD CLAIMED').toUpperCase(),
            subtitle: String(payload.subtitle || 'Confirmed & Credited to Your Imperial Vault'),
            emblemType: payload.emblemType || 'coin_vault',
            sealText: String(payload.sealText || 'CLAIMED & CREDITED TO VAULT'),
            rewards: Array.isArray(payload.rewards) && payload.rewards.length > 0
                ? payload.rewards
                : [{ type: 'coins', amount: Number(payload.coins || 100), label: '24K GOLD COINS', icon: 'coin' }]
        };

        this._lastPresentedPayload = normalizedPayload;

        if (this._isShowing) {
            this._queue.push(normalizedPayload);
            return { presented: true, queued: true, claimKey };
        }

        this._renderToDOM(normalizedPayload);
        return { presented: true, queued: false, claimKey };
    },

    _renderToDOM(data) {
        this._isShowing = true;
        if (typeof document === 'undefined') return;
        const modal = document.getElementById('sovereign-reward-claim-modal');
        if (!modal) return;

        const catEl = document.getElementById('sovereign-reward-modal-category');
        const emblemEl = document.getElementById('sovereign-reward-modal-emblem');
        const titleEl = document.getElementById('sovereign-reward-modal-title');
        const subEl = document.getElementById('sovereign-reward-modal-subtitle');
        const itemsEl = document.getElementById('sovereign-reward-modal-items');
        const sealTextEl = document.getElementById('sovereign-reward-modal-seal-text');

        if (catEl) catEl.textContent = data.category;
        if (emblemEl) emblemEl.innerHTML = this.getEmblemHeroSVG(data.emblemType);
        if (titleEl) titleEl.textContent = data.title;
        if (subEl) subEl.textContent = data.subtitle;
        if (sealTextEl) sealTextEl.textContent = data.sealText;

        if (itemsEl) {
            itemsEl.innerHTML = data.rewards.map(r => {
                const amountDisplay = r.amountText
                    ? String(r.amountText)
                    : (r.type === 'xp'
                        ? `+${Number(r.amount || 0).toLocaleString()} XP`
                        : `+${Number(r.amount || 0).toLocaleString()}`);
                return `
                    <div class="sovereign-reward-item-tile">
                        <div class="sovereign-reward-item-icon">${this.getTileIconSVG(r.icon || r.type)}</div>
                        <div class="sovereign-reward-item-amount">${amountDisplay}</div>
                        <div class="sovereign-reward-item-label">${r.label || 'ROYAL REWARD'}</div>
                    </div>
                `;
            }).join('');
        }

        modal.classList.remove('hidden-modal', 'hidden-info');
        modal.classList.add('visible-modal');
        modal.style.display = 'flex';

        if (typeof window !== 'undefined' && window.MeerashNativeBridge) {
            window.MeerashNativeBridge.triggerHaptic('heavy');
        }
    },

    dismissCurrentModal() {
        this._isShowing = false;
        if (typeof document !== 'undefined') {
            const modal = document.getElementById('sovereign-reward-claim-modal');
            if (modal) {
                modal.classList.remove('visible-modal');
                modal.classList.add('hidden-modal');
                modal.style.display = 'none';
            }
        }
        if (this._queue.length > 0) {
            const nextPayload = this._queue.shift();
            setTimeout(() => this._renderToDOM(nextPayload), 120);
        }
    },

    resetLedgerForTest() {
        this._claimedLedgerKeys.clear();
        this._inFlightLocks.clear();
        this._queue = [];
        this._isShowing = false;
    }
};

if (typeof window !== 'undefined') {
    window.FtechRewardModalController = FtechRewardModalController;
}
if (typeof globalThis !== 'undefined') {
    globalThis.FtechRewardModalController = FtechRewardModalController;
}




