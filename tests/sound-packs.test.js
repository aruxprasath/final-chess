import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('Store Sound Packs have 12 rate-wise quality tiers synced across v2, v3, and 3D audio engine', () => {
    const v2Src = fs.readFileSync(path.join(__dirname, '..', 'ftech_v2_system.js'), 'utf8');
    const v3Src = fs.readFileSync(path.join(__dirname, '..', 'ftech_v3_ui.js'), 'utf8');
    const audioSrc = fs.readFileSync(path.join(__dirname, '..', 'chess_3d.js'), 'utf8');

    const expectedPacks = [
        { id: 'sound_default', tier: 1 },
        { id: 'sound_marble_glass', tier: 1 },
        { id: 'sound_arcade', tier: 2 },
        { id: 'sound_metal_forge', tier: 2 },
        { id: 'sound_orchestral', tier: 3 },
        { id: 'sound_piano_grand', tier: 3 },
        { id: 'sound_jade_zen', tier: 3 },
        { id: 'sound_obsidian_thunder', tier: 4 },
        { id: 'sound_chrono_clock', tier: 4 },
        { id: 'sound_celestial', tier: 4 },
        { id: 'sound_cathedral_organ', tier: 5 },
        { id: 'sound_sovereign_nova', tier: 5 }
    ];

    for (const pack of expectedPacks) {
        assert.ok(v2Src.includes(`id: '${pack.id}'`), `v2 catalog missing ${pack.id}`);
        assert.ok(v3Src.includes(`id: '${pack.id}'`), `v3 fallback missing ${pack.id}`);
        assert.ok(audioSrc.includes(`${pack.id}: ${pack.tier}`), `chess_3d quality tier missing ${pack.id}: ${pack.tier}`);
        assert.ok(audioSrc.includes(`${pack.id}:`), `chess_3d check profile missing ${pack.id}`);
    }

    assert.ok(audioSrc.includes('window.previewMoveSound = function'), 'previewMoveSound helper must exist');
    assert.ok(audioSrc.includes('window.previewCheckmateSound = function'), 'previewCheckmateSound helper must exist');
    assert.ok(audioSrc.includes('window.generateCustomStudioSoundPreview = function'), 'generateCustomStudioSoundPreview helper must exist');
});
