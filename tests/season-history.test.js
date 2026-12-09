import test from 'node:test';
import assert from 'node:assert/strict';
import SeasonHistory from '../lib/seasonHistory.js';

const MOCK_TIERS = [
    { label: 'Pawn I', minRp: 0, group: 'Pawn' },
    { label: 'Pawn II', minRp: 50, group: 'Pawn' },
    { label: 'Knight I', minRp: 200, group: 'Knight' },
    { label: 'Knight II', minRp: 270, group: 'Knight' },
    { label: 'Bishop I', minRp: 400, group: 'Bishop' },
    { label: 'Rook I', minRp: 700, group: 'Rook' },
    { label: 'Queen I', minRp: 1100, group: 'Queen' },
    { label: 'King I', minRp: 1400, group: 'King' },
    { label: 'Grandmaster I', minRp: 1700, group: 'Grandmaster' },
    { label: 'Legend', minRp: 2100, group: 'Legend' }
];

function mockGetRankDetails(rpVal) {
    let cur = MOCK_TIERS[0];
    for (const t of MOCK_TIERS) {
        if (rpVal >= t.minRp) cur = t;
    }
    const parts = cur.label.split(' ');
    return {
        rankName: parts[0],
        subTier: parts[1] || '',
        fullLabel: cur.label,
        rankGroup: cur.group,
        rankId: cur.group.toLowerCase()
    };
}

test('normalizeBoardMode removes legacy default3d/default3dmax and maps Visual->3D & Visual Max->3D MAX', () => {
    assert.deepEqual(SeasonHistory.VALID_BOARD_MODES, ['board2d', 'board2dmax', 'visual3d', 'visualmax']);
    assert.equal(SeasonHistory.BOARD_MODE_LABELS.visual3d, '3D');
    assert.equal(SeasonHistory.BOARD_MODE_LABELS.visualmax, '3D MAX');
    assert.equal(SeasonHistory.normalizeBoardMode('default3d'), 'visual3d');
    assert.equal(SeasonHistory.normalizeBoardMode('3d'), 'visual3d');
    assert.equal(SeasonHistory.normalizeBoardMode('visual'), 'visual3d');
    assert.equal(SeasonHistory.normalizeBoardMode('default3dmax'), 'visualmax');
    assert.equal(SeasonHistory.normalizeBoardMode('3d_max'), 'visualmax');
    assert.equal(SeasonHistory.normalizeBoardMode('visual_max'), 'visualmax');
    assert.equal(SeasonHistory.normalizeBoardMode('2d'), 'board2d');
    assert.equal(SeasonHistory.normalizeBoardMode('board2dmax'), 'board2dmax');
});

test('Season 1 -> Season 2 rollover records standard lower-tier rank cleanly and soft-resets RP', () => {
    const account = {
        rp: 280,
        matches: 9,
        wins: 6,
        currentSeason: 1,
        seasonPeakRp: 280,
        seasonMatches: 9,
        seasonWins: 6,
        seasonHistory: [],
        claimedRankRewards: ['knight_1']
    };

    const res = SeasonHistory.archiveAndAdvanceSeason(account, mockGetRankDetails, '2026-06-01');
    assert.equal(res.newSeason, 2);
    assert.equal(res.archivedRecord.seasonCode, 'S1');
    assert.equal(res.archivedRecord.peakRankLabel, 'Knight II');
    assert.equal(res.archivedRecord.isHighTier, false);
    assert.equal(res.archivedRecord.tierBand, 'standard');
    assert.equal(account.rp, 100);
    assert.equal(res.archivedRecord.resetToRp, 100);
    assert.equal(account.claimedRankRewards.length, 0);
    assert.equal(account.seasonHistory.length, 1);
});

test('Season 2 -> Season 3 rollover preserves peak rank even if final RP dipped, and marks Legend as mythic prestige', () => {
    const account = {
        rp: 100,
        currentSeason: 2,
        seasonPeakRp: 100,
        seasonMatches: 0,
        seasonWins: 0,
        seasonHistory: [
            { seasonNumber: 1, seasonCode: 'S1', peakRp: 280, finalRp: 280, resetToRp: 100, peakRankId: 'knight', peakRankGroup: 'Knight', peakRankLabel: 'Knight II', isHighTier: false, tierBand: 'standard', matches: 9, wins: 6 }
        ]
    };

    // Climbs to Legend (2250 RP), then loses one match down to 2060 RP
    SeasonHistory.trackSeasonMatchProgress(account, 2250, 'win');
    account.rp = 2060;
    SeasonHistory.trackSeasonMatchProgress(account, 2060, 'loss');

    const res = SeasonHistory.archiveAndAdvanceSeason(account, mockGetRankDetails, '2026-08-01');
    assert.equal(res.newSeason, 3);
    assert.equal(res.archivedRecord.seasonCode, 'S2');
    assert.equal(res.archivedRecord.peakRp, 2250);
    assert.equal(res.archivedRecord.peakRankLabel, 'Legend');
    assert.equal(res.archivedRecord.isHighTier, true);
    assert.equal(res.archivedRecord.tierBand, 'mythic');
    assert.equal(account.rp, 900); // Soft reset from finalRp=2060 (GM tier) -> 900 RP

    const view = SeasonHistory.buildSeasonLegacyView(account, mockGetRankDetails);
    assert.equal(view.currentSeasonCode, 'S3');
    assert.equal(view.pastBadges.length, 2);
    assert.equal(view.prestigeCount, 1);
    assert.equal(view.allBadges.length, 3);
    assert.equal(view.allBadges[2].isLive, true);
});
