export const DAY_MS = 24 * 60 * 60 * 1000;

export const DAILY_TRIAL_SPECS = {
    day3: {
        day: 3,
        itemId: 'avatar_knight',
        category: 'avatars',
        name: 'Knight Crest',
        durationDays: 3
    },
    day5: {
        day: 5,
        itemId: 'frame_king',
        category: 'frames',
        name: 'Sovereign King Frame',
        durationDays: 5
    }
};

export const CATEGORY_DEFAULTS = {
    avatars: 'avatar_pawn',
    frames: 'frame_none',
    titles: 'title_novice',
    themes: 'theme_default',
    skins: 'skin_default',
    boards: 'board_default',
    sounds: 'sound_default',
    emotes: 'emote_gg'
};

export function formatTrialRemaining(expiresAt, now = Date.now()) {
    const remainingMs = Number(expiresAt || 0) - Number(now || Date.now());
    if (remainingMs <= 0) return 'Expired';
    const totalMinutes = Math.ceil(remainingMs / (60 * 1000));
    const totalHours = Math.floor(remainingMs / (60 * 60 * 1000));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days >= 1) {
        return hours > 0 ? `${days}d ${hours}h left` : `${days}d left`;
    }
    if (totalHours >= 1) {
        const mins = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
        return mins > 0 ? `${totalHours}h ${mins}m left` : `${totalHours}h left`;
    }
    return totalMinutes <= 1 ? '<1m left' : `${totalMinutes}m left`;
}

export function ensureVaultTrialState(account) {
    if (!account || typeof account !== 'object') return account;
    if (!Array.isArray(account.inventory)) account.inventory = [];
    if (!account.trialItems || typeof account.trialItems !== 'object') {
        account.trialItems = {};
    }
    if (!Array.isArray(account.permanentInventory)) {
        // Any pre-existing inventory items that are NOT active trials are permanent
        account.permanentInventory = account.inventory.filter(id => !account.trialItems[id]);
    }
    return account;
}

export function markPermanentOwnership(account, itemId) {
    if (!account || !itemId) return false;
    ensureVaultTrialState(account);
    if (!account.permanentInventory.includes(itemId)) {
        account.permanentInventory.push(itemId);
    }
    if (!account.inventory.includes(itemId)) {
        account.inventory.push(itemId);
    }
    if (account.trialItems[itemId]) {
        delete account.trialItems[itemId];
    }
    return true;
}

export function grantTrialItem(account, spec, now = Date.now()) {
    if (!account || !spec || !spec.itemId) {
        return { granted: false, reason: 'invalid_spec' };
    }
    ensureVaultTrialState(account);
    const { itemId, category = 'frames', name = itemId, durationDays = 3 } = spec;

    // Never downgrade a permanently owned item into a trial
    if (account.permanentInventory.includes(itemId)) {
        if (!account.inventory.includes(itemId)) account.inventory.push(itemId);
        return { granted: false, alreadyPermanent: true, itemId };
    }

    const durationMs = Math.max(1, Number(durationDays || 1)) * DAY_MS;
    const existing = account.trialItems[itemId];
    const baseTime = existing && existing.expiresAt > now ? existing.expiresAt : now;
    const expiresAt = baseTime + durationMs;

    account.trialItems[itemId] = {
        itemId,
        category,
        name,
        durationDays: Number(durationDays || 1),
        grantedAt: now,
        expiresAt
    };

    if (!account.inventory.includes(itemId)) {
        account.inventory.push(itemId);
    }

    return {
        granted: true,
        alreadyPermanent: false,
        itemId,
        expiresAt,
        remainingLabel: formatTrialRemaining(expiresAt, now)
    };
}

export function getActiveTrialInfo(account, itemId, now = Date.now()) {
    if (!account || !itemId || !account.trialItems) return null;
    if (Array.isArray(account.permanentInventory) && account.permanentInventory.includes(itemId)) {
        return null;
    }
    const entry = account.trialItems[itemId];
    if (!entry) return null;
    const remainingMs = Number(entry.expiresAt || 0) - Number(now || Date.now());
    if (remainingMs <= 0) return null;
    return {
        ...entry,
        remainingMs,
        remainingLabel: formatTrialRemaining(entry.expiresAt, now)
    };
}

export function purgeExpiredTrialItems(account, now = Date.now()) {
    if (!account || typeof account !== 'object') {
        return { expiredIds: [], unequippedSlots: [] };
    }
    ensureVaultTrialState(account);

    const expiredIds = [];
    const unequippedSlots = [];

    Object.keys(account.trialItems).forEach(itemId => {
        const entry = account.trialItems[itemId];
        if (!entry || Number(now) >= Number(entry.expiresAt || 0)) {
            expiredIds.push(itemId);
            delete account.trialItems[itemId];

            const isPermanent = account.permanentInventory.includes(itemId);
            if (!isPermanent) {
                account.inventory = account.inventory.filter(id => id !== itemId);
                if (Array.isArray(account.unlockedPieceModels)) {
                    account.unlockedPieceModels = account.unlockedPieceModels.filter(id => id !== itemId);
                }
                if (Array.isArray(account.unlockedPawnModels)) {
                    account.unlockedPawnModels = account.unlockedPawnModels.filter(id => id !== itemId);
                }

                // Revert equipped slot if expired item was actively equipped
                if (account.avatar === itemId) {
                    account.avatar = CATEGORY_DEFAULTS.avatars;
                    unequippedSlots.push('avatars');
                }
                if (account.frame === itemId) {
                    account.frame = CATEGORY_DEFAULTS.frames;
                    unequippedSlots.push('frames');
                }
                if (account.title === itemId) {
                    account.title = CATEGORY_DEFAULTS.titles;
                    unequippedSlots.push('titles');
                }
                if (account.theme === itemId) {
                    account.theme = CATEGORY_DEFAULTS.themes;
                    unequippedSlots.push('themes');
                }
                if (account.skin === itemId || account.equippedSkin === itemId) {
                    account.skin = CATEGORY_DEFAULTS.skins;
                    account.equippedSkin = CATEGORY_DEFAULTS.skins;
                    unequippedSlots.push('skins');
                }
                if (account.board === itemId || account.equippedBoard === itemId) {
                    account.board = CATEGORY_DEFAULTS.boards;
                    account.equippedBoard = CATEGORY_DEFAULTS.boards;
                    unequippedSlots.push('boards');
                }
                if (account.sound === itemId) {
                    account.sound = CATEGORY_DEFAULTS.sounds;
                    unequippedSlots.push('sounds');
                }
                if (Array.isArray(account.equippedEmotes) && account.equippedEmotes.includes(itemId)) {
                    account.equippedEmotes = account.equippedEmotes.filter(e => e !== itemId);
                    if (!account.equippedEmotes.length) {
                        account.equippedEmotes = [CATEGORY_DEFAULTS.emotes];
                    }
                    unequippedSlots.push('emotes');
                }
            }
        }
    });

    return { expiredIds, unequippedSlots };
}

export function isItemOwnedOrTrial(account, itemId, cost = 0, now = Date.now()) {
    if (Number(cost || 0) === 0) return true;
    if (!account) return false;
    if (Array.isArray(account.permanentInventory) && account.permanentInventory.includes(itemId)) {
        return true;
    }
    if (account.trialItems && account.trialItems[itemId]) {
        return Number(now) < Number(account.trialItems[itemId].expiresAt || 0);
    }
    return Array.isArray(account.inventory) && account.inventory.includes(itemId);
}

export function buildLockerSections(account, catalog, now = Date.now()) {
    const acc = account || {};
    const cat = catalog || {};
    const sectionDefs = [
        { key: 'avatars', title: '3D Pieces & Crests', storeCategory: 'avatars' },
        { key: 'frames', title: 'Royal Frames', storeCategory: 'frames' },
        { key: 'skins', title: '3D Piece Skins', storeCategory: 'skins' },
        { key: 'boards', title: '3D Boards', storeCategory: 'boards' },
        { key: 'themes', title: 'Prestige Crests', storeCategory: 'themes' },
        { key: 'titles', title: 'Player Titles', storeCategory: 'titles' },
        { key: 'sounds', title: 'Sound Packs', storeCategory: 'sounds' },
        { key: 'emotes', title: 'Match Reactions', storeCategory: 'emotes' }
    ];

    return sectionDefs.map(def => {
        const list = Array.isArray(cat[def.key]) ? cat[def.key] : [];
        const items = [];

        list.forEach(item => {
            if (!item || !item.id) return;
            const trial = getActiveTrialInfo(acc, item.id, now);
            const isDefault = Number(item.cost || 0) === 0;
            const owned = isDefault || !!trial || isItemOwnedOrTrial(acc, item.id, item.cost, now);
            if (!owned) return;

            let isEquipped = false;
            if (def.key === 'avatars') isEquipped = (acc.avatar || 'avatar_pawn') === item.id;
            else if (def.key === 'frames') isEquipped = (acc.frame || 'frame_none') === item.id;
            else if (def.key === 'titles') isEquipped = (acc.title || 'title_novice') === item.id;
            else if (def.key === 'themes') isEquipped = (acc.theme || 'theme_default') === item.id;
            else if (def.key === 'skins') isEquipped = (acc.equippedSkin || acc.skin || 'skin_default') === item.id;
            else if (def.key === 'boards') isEquipped = (acc.equippedBoard || acc.board || 'board_default') === item.id;
            else if (def.key === 'sounds') isEquipped = (acc.sound || 'sound_classic') === item.id;
            else if (def.key === 'emotes') isEquipped = Array.isArray(acc.equippedEmotes) && acc.equippedEmotes.includes(item.id);

            items.push({
                ...item,
                category: def.key,
                isDefault,
                isTrial: !!trial,
                trialRemainingLabel: trial ? trial.remainingLabel : null,
                trialExpiresAt: trial ? trial.expiresAt : null,
                isEquipped
            });
        });

        // Sort: Active Trials first, then Equipped, then Owned, then Default
        items.sort((a, b) => {
            if (a.isTrial !== b.isTrial) return a.isTrial ? -1 : 1;
            if (a.isEquipped !== b.isEquipped) return a.isEquipped ? -1 : 1;
            if (a.isDefault !== b.isDefault) return a.isDefault ? 1 : -1;
            return (b.cost || 0) - (a.cost || 0);
        });

        return {
            key: def.key,
            title: def.title,
            storeCategory: def.storeCategory,
            ownedCount: items.length,
            totalCount: list.length,
            items
        };
    });
}
