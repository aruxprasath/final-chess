/**
 * Pure Imperial Royal 4K 3D Chess Specifications & Invariants.
 * Decoupled from WebGL/DOM so unit tests can verify palette contrast,
 * original 6-piece silhouette hierarchy, raised pedestal & board contrast,
 * and ceremonial fire brazier & Grand Imperial Throne Hall coordinates.
 */

export const IMPERIAL_ROYAL_PALETTE = Object.freeze({
  id: 'imperial_royal_4k',
  name: 'Imperial Obsidian & Pearl-Ivory Gold',
  // Core 3D piece colors
  whitePiece: {
    bodyHex: 0xf8f1e0,       // Luminous Polished Pearl-Ivory
    trimHex: 0xdfa93a,       // Burnished Antique 24K Gold
    secondaryTrimHex: 0xf4ca64, // High-lustre Royal Gold
    gemHex: 0x059669,        // Subtle Royal Emerald Gemstone Accent
    gemEmissiveHex: 0x10b981,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.88
  },
  blackPiece: {
    bodyHex: 0x111622,       // Deep Mirror-Polished Obsidian
    trimHex: 0xd8a032,       // Burnished Antique Gold
    secondaryTrimHex: 0xb87b24, // Brushed Imperial Bronze-Gold
    gemHex: 0xb91c1c,        // Subtle Royal Crimson Ruby Gemstone Accent
    gemEmissiveHex: 0xe11d48,
    roughness: 0.12,
    metalness: 0.24,
    clearcoat: 0.94,
    rimSpecularity: 0.92     // High specular rim catch so dark pieces never disappear into shadows
  },
  // Masterpiece Chessboard tiles & raised stone-and-gold pedestal
  board: {
    lightTileHex: 0xf7efe0,  // Warm Veined Pearl-Ivory / Champagne Stone
    lightVeinHex: 0xd7c39c,
    darkTileHex: 0x0e131d,   // Polished Dark Obsidian Marble
    darkVeinHex: 0x2b3548,
    darkGoldVeinHex: 0x8f6b29,
    tileBevelTrimHex: 0xc99632,
    frameStoneHex: 0x121722,
    frameGoldHex: 0xdfa93a,
    pedestalBaseY: 0.0,
    pedestalTopY: 0.775,
    pedestalTiers: 4
  },
  // Tactical gameplay highlights
  highlights: {
    selectedHex: 0xf5c84c,   // Burnished Imperial Gold ring
    validMoveHex: 0x10b981,  // Royal Emerald tactical indicator
    captureHex: 0xe11d48,    // Royal Crimson target ring
    checkHex: 0xff2a4b
  },
  // Grand Imperial Throne Hall & Blazing Fire Braziers
  sanctum: {
    hallStoneHex: 0x0d111a,
    columnObsidianHex: 0x141a26,
    archGoldHex: 0xdca535,
    fireCoreHex: 0xfff6cc,
    fireMidHex: 0xff9d1a,
    fireOuterHex: 0xd9380a,
    emberHex: 0xff6b1a
  }
});

/**
 * 100% Original, Advanced & Instantly Recognizable Chess Piece Specifications.
 * Strictly zero copyrighted silhouettes, zero stick-arm side weapons, and zero messy wire spikes.
 */
export const IMPERIAL_PIECE_SPECS = Object.freeze({
  king: {
    type: 'king',
    roleTitle: 'Imperial Sovereign King',
    totalHeight: 1.74,
    baseRadius: 0.365,
    baseTiers: 3,
    hasSculptedMantle: true,
    hasMultiTieredCrown: true,
    crownArches: 8,
    finialType: 'sovereign_starburst_diamond_crest',
    hasSideStickArms: false,
    hasWireframeTorusKnots: false
  },
  queen: {
    type: 'queen',
    roleTitle: 'Imperial Empress Queen',
    totalHeight: 1.56,
    baseRadius: 0.35,
    baseTiers: 3,
    hasFlaredGownDrapery: true,
    draperyFlutes: 16,
    hasImperialTiaraCoronet: true,
    coronetSpikes: 12,
    finialType: 'lotus_pearl_coronet_jewel',
    hasSideStickArms: false,
    hasWireframeTorusKnots: false
  },
  bishop: {
    type: 'bishop',
    roleTitle: 'Imperial Grand Minister / Strategist',
    totalHeight: 1.44,
    baseRadius: 0.33,
    baseTiers: 3,
    hasCeremonialHeaddress: true,
    headdressRibs: 8,
    hasRoyalEmblemPlaque: true,
    finialType: 'imperial_advisor_orb_crescent',
    hasSideStickArms: false,
    hasWireframeTorusKnots: false
  },
  knight: {
    type: 'knight',
    roleTitle: 'Armored Imperial Warhorse',
    totalHeight: 1.46,
    baseRadius: 0.34,
    baseTiers: 3,
    isArmoredWarhorseBust: true,
    hasLayeredNeckBarding: true,
    hasChamfronFaceArmor: true,
    sculptedManeLocks: 14,
    hasDanglingStickLegs: false,
    hasSideStickArms: false,
    hasWireframeTorusKnots: false
  },
  rook: {
    type: 'rook',
    roleTitle: 'Fortified Imperial Citadel Tower',
    totalHeight: 1.28,
    baseRadius: 0.345,
    baseTiers: 3,
    isFortifiedCitadelTower: true,
    fortificationButtresses: 8,
    crenellationMerlons: 8,
    hasOverhangingMachicolations: true,
    hasElephantTusks: false,
    hasSideStickArms: false,
    hasWireframeTorusKnots: false
  },
  pawn: {
    type: 'pawn',
    roleTitle: 'Noble Imperial Royal Guard',
    totalHeight: 1.08,
    baseRadius: 0.295,
    baseTiers: 3,
    hasDomedSentinelHelmet: true,
    hasLayeredShoulderPauldrons: true,
    hasFrontRoyalShieldMotif: true,
    hasSideStickArms: false,
    hasWireframeTorusKnots: false
  }
});

/**
 * Ceremonial Fire Braziers, Tall Flaming Torches, and Sovereign Thrones layout
 * inside the Grand Imperial Throne Hall.
 */
export const IMPERIAL_SANCTUM_LAYOUT = Object.freeze({
  thrones: [
    { id: 'north_black_sovereign_throne', x: 0, y: 0, z: -7.6, facingRad: 0, faction: 'black' },
    { id: 'south_white_sovereign_throne', x: 0, y: 0, z: 7.6, facingRad: Math.PI, faction: 'white' }
  ],
  boardCeremonialBraziers: [
    { id: 'brazier_nw', x: -2.75, y: 0.0, z: -2.35, scale: 0.72 },
    { id: 'brazier_ne', x: 2.75, y: 0.0, z: -2.35, scale: 0.72 },
    { id: 'brazier_sw', x: -2.75, y: 0.0, z: 2.35, scale: 0.72 },
    { id: 'brazier_se', x: 2.75, y: 0.0, z: 2.35, scale: 0.72 }
  ],
  hallGrandBraziers: [
    { id: 'hall_brazier_nw', x: -5.4, y: 0.0, z: -5.2, scale: 1.15 },
    { id: 'hall_brazier_ne', x: 5.4, y: 0.0, z: -5.2, scale: 1.15 },
    { id: 'hall_brazier_sw', x: -5.4, y: 0.0, z: 5.2, scale: 1.15 },
    { id: 'hall_brazier_se', x: 5.4, y: 0.0, z: 5.2, scale: 1.15 }
  ],
  flamingTorches: [
    { id: 'torch_throne_nw', x: -2.2, y: 0.0, z: -6.9 },
    { id: 'torch_throne_ne', x: 2.2, y: 0.0, z: -6.9 },
    { id: 'torch_throne_sw', x: -2.2, y: 0.0, z: 6.9 },
    { id: 'torch_throne_se', x: 2.2, y: 0.0, z: 6.9 },
    { id: 'torch_pillar_w1', x: -6.2, y: 0.0, z: -2.4 },
    { id: 'torch_pillar_e1', x: 6.2, y: 0.0, z: -2.4 },
    { id: 'torch_pillar_w2', x: -6.2, y: 0.0, z: 2.4 },
    { id: 'torch_pillar_e2', x: 6.2, y: 0.0, z: 2.4 }
  ]
});

/**
 * Compute relative luminance (WCAG 2.1 formula) from a 24-bit RGB integer.
 */
export function computeHexLuminance(hexInt) {
  const r = ((hexInt >> 16) & 0xff) / 255;
  const g = ((hexInt >> 8) & 0xff) / 255;
  const b = (hexInt & 0xff) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Compute WCAG contrast ratio between two 24-bit RGB hex colors.
 */
export function computeHexContrastRatio(hexA, hexB) {
  const lumA = computeHexLuminance(hexA);
  const lumB = computeHexLuminance(hexB);
  const brightest = Math.max(lumA, lumB);
  const darkest = Math.min(lumA, lumB);
  return (brightest + 0.05) / (darkest + 0.05);
}

/**
 * Compute dynamic firelight flicker intensity & subtle warm shift at time t (seconds)
 * for ceremonial fire braziers and torches.
 */
export function evaluateBrazierFireFlicker(timeSec, seedIndex = 0) {
  const t = Number(timeSec) || 0;
  const phase = seedIndex * 1.73;
  const primary = Math.sin(t * 7.4 + phase) * 0.14;
  const secondary = Math.sin(t * 13.9 + phase * 2.1) * 0.08;
  const micro = Math.cos(t * 23.3 + phase * 0.7) * 0.04;
  const normalized = Math.max(0.72, Math.min(1.28, 1.0 + primary + secondary + micro));
  return {
    intensityMultiplier: normalized,
    flameScaleY: Math.max(0.84, Math.min(1.22, 1.0 + primary * 0.75 + secondary * 0.6)),
    emberLiftOffset: ((t * 0.65 + seedIndex * 0.21) % 1.0)
  };
}
