import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadClassicEngine() {
  const code = fs.readFileSync('./chess_engine.js', 'utf8');
  const sandbox: any = {
    window: {},
    console,
    Math,
    JSON,
    Date,
    setTimeout,
    clearTimeout,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code + '\nthis.ChessEngine = ChessEngine;', sandbox);
  return { ChessEngine: sandbox.ChessEngine };
}

test('ChessEngine initializes 32 pieces and validates legal opening moves and captures', () => {
  const { ChessEngine } = loadClassicEngine();
  const engine = new ChessEngine();

  let count = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (engine.getPieceAt(r, c)) count++;
    }
  }
  assert.equal(count, 32);
  assert.equal(engine.turn, 'w');

  // White e2 -> e4
  const e2Moves = engine.getValidMoves(6, 4);
  assert.equal(e2Moves.some((m: any) => m.row === 4 && m.col === 4), true);

  const move1 = engine.move(6, 4, 4, 4);
  assert.equal(move1.success, true);
  assert.equal(engine.turn, 'b');

  // Black d7 -> d5
  const move2 = engine.move(1, 3, 3, 3);
  assert.equal(move2.success, true);
  assert.equal(engine.turn, 'w');

  // White e4 captures d5
  const move3 = engine.move(4, 4, 3, 3);
  assert.equal(move3.success, true);
  assert.equal(move3.isCapture, true);
  assert.equal(engine.moveHistory.length, 3);
});

test('Visual Chess, Visual Max engine, and 4-way board switcher are properly configured', () => {
  const wizCode = fs.readFileSync('./wizardChessEngine.js', 'utf8');
  const vmaxCode = fs.readFileSync('./visualMaxChessEngine.js', 'utf8');
  const chess3dCode = fs.readFileSync('./chess_3d.js', 'utf8');

  // Calibrated Three.js r128 physicallyCorrectLights and ACESFilmicToneMapping exposure in both Visual & Visual Max
  assert.equal(wizCode.includes('renderer.physicallyCorrectLights = true'), true);
  assert.equal(wizCode.includes('renderer.toneMappingExposure = 0.86'), true);
  assert.equal(wizCode.includes('createCathedralPMREMEnvironment(renderer)'), true);

  assert.equal(vmaxCode.includes('window.initVisualMaxChess = function initVisualMaxChess()'), true);
  assert.equal(vmaxCode.includes('renderer.physicallyCorrectLights = true'), true);
  assert.equal(vmaxCode.includes('createCathedralPMREMEnvironment(renderer)'), true);

  // 4-way board mode switcher supports default3d, board2d, visual3d, and visualmax
  assert.equal(chess3dCode.includes("const validModes = ['default3d', 'board2d', 'visual3d', 'visualmax']"), true);
  assert.equal(chess3dCode.includes('window.syncVisualChessBoard'), true);
  assert.equal(chess3dCode.includes('window.syncVisualMaxChessBoard'), true);

  // High-poly 50k-73k realistic sculpted royal coins & warhorse stallion
  assert.equal(wizCode.includes('HighPoly70kRealisticRoyalCoin_'), true);
  assert.equal(vmaxCode.includes('HighPoly70kRealisticRoyalCoin_'), true);
  assert.equal(chess3dCode.includes('lathe_highpoly_128_'), true);
});


