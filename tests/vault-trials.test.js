import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DAY_MS,
    DAILY_TRIAL_SPECS,
    grantTrialItem,
    purgeExpiredTrialItems,
    getActiveTrialInfo,
    markPermanentOwnership,
    isItemOwnedOrTrial,
    formatTrialRemaining,
    buildLockerSections
} from '../lib/vaultTrials.js';

const MOCK_CATALOG = {
    avatars: [
        { id: 'avatar_pawn', name: 'Pawn', cost: 0 },
        { id: 'avatar_knight', name: 'Obsidian Knight', cost: 120 },
        { id: 'avatar_queen', name: 'Royal Empress Queen', cost: 400 }
    ],
    frames: [
        { id: 'frame_none', name: 'No Frame', cost: 0 },
        { id: 'frame_king', name: 'Sovereign King Frame', cost: 4500 },
        { id: 'frame_legend', name: 'Omnipotent God-King Wings', cost: 50000 }
    ],
    skins: [
        { id: 'skin_default', name: 'Default Arena Coins', cost: 0 },
        { id: 'skin_royal_gold', name: '24K Sun-Pharaoh Set', cost: 8500 }
    ],
    boards: [
        { id: 'board_default', name: 'Default Arena Board', cost: 0 },
        { id: 'board_3d_1', name: 'Carrara & Nero Marble', cost: 100 }
    ],
    themes: [{ id: 'theme_default', name: 'Default', cost: 0 }],
    titles: [{ id: 'title_novice', name: 'Novice Duelist', cost: 0 }],
    sounds: [{ id: 'sound_default', name: 'Classic Wood', cost: 0 }],
    emotes: [{ id: 'emote_gg', name: 'Good Game', cost: 0 }]
};

test('Day 3 Knight Crest grants 3-day trial, equips, and auto-removes + reverts after 3 days', () => {
    const t0 = 1_700_000_000_000;
    const acc = {
        avatar: 'avatar_pawn',
        frame: 'frame_none',
        inventory: ['avatar_pawn', 'frame_none']
    };

    const res = grantTrialItem(acc, DAILY_TRIAL_SPECS.day3, t0);
    assert.equal(res.granted, true);
    assert.equal(acc.inventory.includes('avatar_knight'), true);
    assert.equal(isItemOwnedOrTrial(acc, 'avatar_knight', 120, t0 + DAY_MS * 2), true);

    const activeMid = getActiveTrialInfo(acc, 'avatar_knight', t0 + DAY_MS * 1.5);
    assert.ok(activeMid);
    assert.match(activeMid.remainingLabel, /^1d 12h left$/);

    // Player equips Knight Crest during the 3-day trial
    acc.avatar = 'avatar_knight';

    // Still active just before 3 days
    const beforeExpiry = purgeExpiredTrialItems(acc, t0 + DAY_MS * 3 - 1000);
    assert.deepEqual(beforeExpiry.expiredIds, []);
    assert.equal(acc.avatar, 'avatar_knight');

    // Automatically removed and reverted back to avatar_pawn after 3 days
    const afterExpiry = purgeExpiredTrialItems(acc, t0 + DAY_MS * 3 + 1000);
    assert.deepEqual(afterExpiry.expiredIds, ['avatar_knight']);
    assert.deepEqual(afterExpiry.unequippedSlots, ['avatars']);
    assert.equal(acc.inventory.includes('avatar_knight'), false);
    assert.equal(acc.avatar, 'avatar_pawn');
    assert.equal(isItemOwnedOrTrial(acc, 'avatar_knight', 120, t0 + DAY_MS * 3 + 1000), false);
});

test('Day 5 Royal Frame grants 5-day trial and auto-removes + reverts after 5 days', () => {
    const t0 = 1_700_000_000_000;
    const acc = {
        avatar: 'avatar_pawn',
        frame: 'frame_none',
        inventory: ['avatar_pawn', 'frame_none']
    };

    const res = grantTrialItem(acc, DAILY_TRIAL_SPECS.day5, t0);
    assert.equal(res.granted, true);
    assert.equal(res.remainingLabel, '5d left');
    acc.frame = 'frame_king';

    // Active at Day 4.9
    const mid = purgeExpiredTrialItems(acc, t0 + DAY_MS * 4.9);
    assert.equal(mid.expiredIds.length, 0);
    assert.equal(acc.frame, 'frame_king');

    // Removed at Day 5 + 1ms
    const expired = purgeExpiredTrialItems(acc, t0 + DAY_MS * 5 + 1);
    assert.deepEqual(expired.expiredIds, ['frame_king']);
    assert.deepEqual(expired.unequippedSlots, ['frames']);
    assert.equal(acc.inventory.includes('frame_king'), false);
    assert.equal(acc.frame, 'frame_none');
});

test('Buying an item during its trial converts it to permanent ownership and prevents expiry', () => {
    const t0 = 1_700_000_000_000;
    const acc = { frame: 'frame_none', inventory: ['frame_none'] };

    grantTrialItem(acc, DAILY_TRIAL_SPECS.day5, t0);
    markPermanentOwnership(acc, 'frame_king');
    acc.frame = 'frame_king';

    const after10Days = purgeExpiredTrialItems(acc, t0 + DAY_MS * 10);
    assert.deepEqual(after10Days.expiredIds, []);
    assert.equal(acc.inventory.includes('frame_king'), true);
    assert.equal(acc.frame, 'frame_king');
    assert.equal(getActiveTrialInfo(acc, 'frame_king', t0 + DAY_MS), null);
});

test('buildLockerSections always includes defaults, owned items, active trials, and exact storeCategory links', () => {
    const t0 = 1_700_000_000_000;
    const acc = {
        avatar: 'avatar_pawn',
        frame: 'frame_king',
        board: 'board_3d_1',
        inventory: ['avatar_pawn', 'frame_none', 'board_3d_1'],
        permanentInventory: ['avatar_pawn', 'frame_none', 'board_3d_1']
    };

    grantTrialItem(acc, DAILY_TRIAL_SPECS.day3, t0);
    grantTrialItem(acc, DAILY_TRIAL_SPECS.day5, t0);

    const sections = buildLockerSections(acc, MOCK_CATALOG, t0 + DAY_MS);
    assert.equal(sections.length, 8);

    const avatarsSec = sections.find(s => s.key === 'avatars');
    assert.equal(avatarsSec.storeCategory, 'avatars');
    assert.equal(avatarsSec.items.length, 2); // Knight trial + Default pawn
    assert.equal(avatarsSec.items[0].id, 'avatar_knight');
    assert.equal(avatarsSec.items[0].isTrial, true);
    assert.equal(avatarsSec.items[0].trialRemainingLabel, '2d left');

    const framesSec = sections.find(s => s.key === 'frames');
    assert.equal(framesSec.storeCategory, 'frames');
    assert.equal(framesSec.items[0].id, 'frame_king');
    assert.equal(framesSec.items[0].isTrial, true);
    assert.equal(framesSec.items[0].isEquipped, true);
    assert.equal(framesSec.items[0].trialRemainingLabel, '4d left');

    const boardsSec = sections.find(s => s.key === 'boards');
    assert.equal(boardsSec.storeCategory, 'boards');
    assert.equal(boardsSec.items.length, 2);
    assert.equal(boardsSec.items[0].id, 'board_3d_1');
    assert.equal(boardsSec.items[0].isTrial, false);
    assert.equal(boardsSec.items[0].isEquipped, true);

    assert.equal(formatTrialRemaining(t0 + 5000, t0), '<1m left');
    assert.equal(formatTrialRemaining(t0 - 1, t0), 'Expired');
});
