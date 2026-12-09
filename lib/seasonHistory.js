// Pure season archive, ranked soft-reset, and board-mode normalization helpers
// Decoupled from DOM/browser APIs so Node's built-in test runner can verify all edge cases deterministically.

const VALID_BOARD_MODES = ['board2d', 'board2dmax', 'visual3d', 'visualmax'];

const BOARD_MODE_LABELS = {
    board2d: '2D',
    board2dmax: '2D MAX',
    visual3d: '3D',
    visualmax: '3D MAX'
};

const HIGH_TIER_RANK_GROUPS = new Set(['Queen', 'King', 'Grandmaster', 'Legend']);

/**
 * Normalizes any legacy or shortcut board view mode into the 4 active modes:
 *   board2d     -> 2D
 *   board2dmax  -> 2D MAX
 *   visual3d    -> 3D (powered by Visual engine)
 *   visualmax   -> 3D MAX (powered by Visual Max engine)
 * Legacy `default3d` / `3d` automatically map to `visual3d`,
 * and legacy `default3dmax` / `3d_max` / `visual_max` map to `visualmax`.
 */
function normalizeBoardMode(rawMode) {
    const key = String(rawMode || '').trim().toLowerCase();
    if (key === 'board2d' || key === '2d') return 'board2d';
    if (key === 'board2dmax' || key === '2dmax' || key === '2d_max') return 'board2dmax';
    if (key === 'visualmax' || key === 'visual_max' || key === 'default3dmax' || key === '3dmax' || key === '3d_max') {
        return 'visualmax';
    }
    if (key === 'visual3d' || key === 'visual' || key === 'default3d' || key === '3d') {
        return 'visual3d';
    }
    return 'visual3d';
}

/**
 * Computes competitive ranked soft-reset RP at season rollover.
 * Beginners (<= 100 RP) keep their RP; higher divisions step down gracefully
 * so grinders start Season N+1 in a competitive bracket rather than back at 0.
 */
function computeSeasonSoftResetRp(currentRp) {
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
}

function isHighTierRankGroup(rankGroup) {
    return HIGH_TIER_RANK_GROUPS.has(String(rankGroup || '').trim());
}

/**
 * Ensures an account object has clean Season 1+ tracking fields without losing existing data.
 */
function ensureSeasonFields(account) {
    if (!account || typeof account !== 'object') return account;
    if (!Number.isInteger(account.currentSeason) || account.currentSeason < 1) {
        account.currentSeason = 1;
    }
    if (!Array.isArray(account.seasonHistory)) {
        account.seasonHistory = [];
    }
    const currentRp = Math.max(0, Number(account.rp) || 0);
    if (typeof account.seasonPeakRp !== 'number' || Number.isNaN(account.seasonPeakRp)) {
        account.seasonPeakRp = currentRp;
    } else if (currentRp > account.seasonPeakRp) {
        account.seasonPeakRp = currentRp;
    }
    if (typeof account.seasonMatches !== 'number' || Number.isNaN(account.seasonMatches)) {
        account.seasonMatches = Math.max(0, Number(account.matches) || 0);
    }
    if (typeof account.seasonWins !== 'number' || Number.isNaN(account.seasonWins)) {
        account.seasonWins = Math.max(0, Number(account.wins) || 0);
    }
    return account;
}

/**
 * Updates active season peak RP and seasonal match counters after a match or RP update.
 */
function trackSeasonMatchProgress(account, newRp, outcomeStatus) {
    ensureSeasonFields(account);
    const rpVal = Math.max(0, Number(newRp) || 0);
    if (rpVal > account.seasonPeakRp) {
        account.seasonPeakRp = rpVal;
    }
    if (outcomeStatus === 'win' || outcomeStatus === 'loss' || outcomeStatus === 'draw') {
        account.seasonMatches = (account.seasonMatches || 0) + 1;
        if (outcomeStatus === 'win') {
            account.seasonWins = (account.seasonWins || 0) + 1;
        }
    }
    return account;
}

/**
 * Archives the finishing season's peak achievement into `account.seasonHistory`,
 * soft-resets RP for the new season, increments `currentSeason`, and clears seasonal reward claims.
 */
function archiveAndAdvanceSeason(account, getRankDetailsFn, endDateStr = '') {
    ensureSeasonFields(account);
    const finishingSeason = account.currentSeason;
    const finalRp = Math.max(0, Number(account.rp) || 0);
    const peakRp = Math.max(finalRp, Number(account.seasonPeakRp) || 0);
    const rankDetails = typeof getRankDetailsFn === 'function'
        ? getRankDetailsFn(peakRp)
        : { rankId: 'pawn', rankGroup: 'Pawn', fullLabel: 'PAWN I', rankName: 'Pawn', subTier: 'I' };

    const rankGroup = rankDetails.rankGroup || rankDetails.rankName || 'Pawn';
    const rankId = (rankDetails.rankId || rankGroup || 'pawn').toLowerCase();
    const peakRankLabel = (rankDetails.fullLabel || `${rankDetails.rankName || 'Pawn'} ${rankDetails.subTier || 'I'}`).trim();
    const highTier = isHighTierRankGroup(rankGroup);
    const tierBand = (rankId === 'legend' || rankId === 'grandmaster')
        ? 'mythic'
        : (highTier ? 'prestige' : 'standard');

    const resetToRp = computeSeasonSoftResetRp(finalRp);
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
        isHighTier: highTier,
        tierBand,
        matches: Math.max(0, Number(account.seasonMatches) || 0),
        wins: Math.max(0, Number(account.seasonWins) || 0),
        endedDate: endDateStr || ''
    };

    // Replace existing entry for the same season if re-archived, else append in chronological order
    const existingIdx = account.seasonHistory.findIndex(entry => entry && entry.seasonNumber === finishingSeason);
    if (existingIdx >= 0) {
        account.seasonHistory[existingIdx] = record;
    } else {
        account.seasonHistory.push(record);
    }
    account.seasonHistory.sort((a, b) => (a.seasonNumber || 0) - (b.seasonNumber || 0));

    account.rp = resetToRp;
    account.currentSeason = finishingSeason + 1;
    account.seasonPeakRp = resetToRp;
    account.seasonMatches = 0;
    account.seasonWins = 0;
    account.claimedRankRewards = [];
    if (endDateStr) {
        account.seasonStartDate = endDateStr;
    }

    return {
        archivedRecord: record,
        newSeason: account.currentSeason,
        oldRp: finalRp,
        newRp: resetToRp
    };
}

/**
 * Builds the Profile Page Season Legacy summary & badge list.
 * Records EVERY completed season (so Bronze/Pawn players still see their progression),
 * while giving Queen / King / Grandmaster / Legend seasons elevated Prestige/Mythic crown styling.
 */
function buildSeasonLegacyView(account, getRankDetailsFn) {
    ensureSeasonFields(account);
    const currentSeason = account.currentSeason || 1;
    const activePeakRp = Math.max(Number(account.rp) || 0, Number(account.seasonPeakRp) || 0);
    const activeDetails = typeof getRankDetailsFn === 'function'
        ? getRankDetailsFn(activePeakRp)
        : { rankId: 'pawn', rankGroup: 'Pawn', fullLabel: 'PAWN I', rankName: 'Pawn', subTier: 'I' };

    const activeGroup = activeDetails.rankGroup || activeDetails.rankName || 'Pawn';
    const activeRankId = (activeDetails.rankId || activeGroup || 'pawn').toLowerCase();
    const activeHighTier = isHighTierRankGroup(activeGroup);

    const activeBadge = {
        seasonNumber: currentSeason,
        seasonCode: `S${currentSeason}`,
        isLive: true,
        peakRp: activePeakRp,
        finalRp: Math.max(0, Number(account.rp) || 0),
        resetToRp: null,
        peakRankId: activeRankId,
        peakRankGroup: activeGroup,
        peakRankLabel: (activeDetails.fullLabel || `${activeDetails.rankName || 'Pawn'} ${activeDetails.subTier || 'I'}`).trim(),
        isHighTier: activeHighTier,
        tierBand: (activeRankId === 'legend' || activeRankId === 'grandmaster')
            ? 'mythic'
            : (activeHighTier ? 'prestige' : 'standard'),
        matches: Math.max(0, Number(account.seasonMatches) || 0),
        wins: Math.max(0, Number(account.seasonWins) || 0),
        endedDate: ''
    };

    const pastBadges = (account.seasonHistory || [])
        .filter(item => item && typeof item.seasonNumber === 'number')
        .slice()
        .sort((a, b) => a.seasonNumber - b.seasonNumber)
        .map(item => ({
            ...item,
            seasonCode: item.seasonCode || `S${item.seasonNumber}`,
            isLive: false,
            isHighTier: typeof item.isHighTier === 'boolean' ? item.isHighTier : isHighTierRankGroup(item.peakRankGroup)
        }));

    const prestigeCount = pastBadges.filter(b => b.isHighTier).length;

    return {
        currentSeason,
        currentSeasonCode: `S${currentSeason}`,
        activeBadge,
        pastBadges,
        allBadges: [...pastBadges, activeBadge],
        prestigeCount,
        totalCompletedSeasons: pastBadges.length
    };
}

export {
    VALID_BOARD_MODES,
    BOARD_MODE_LABELS,
    normalizeBoardMode,
    computeSeasonSoftResetRp,
    isHighTierRankGroup,
    ensureSeasonFields,
    trackSeasonMatchProgress,
    archiveAndAdvanceSeason,
    buildSeasonLegacyView
};

export default {
    VALID_BOARD_MODES,
    BOARD_MODE_LABELS,
    normalizeBoardMode,
    computeSeasonSoftResetRp,
    isHighTierRankGroup,
    ensureSeasonFields,
    trackSeasonMatchProgress,
    archiveAndAdvanceSeason,
    buildSeasonLegacyView
};
