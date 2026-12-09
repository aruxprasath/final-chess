import test from 'node:test';
import assert from 'node:assert/strict';

const AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const AUTH_BASE_URL = `http://${AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1`;
const API_KEY = 'emulator-demo-key';

async function emulatorSignUpAnonymous() {
  const res = await fetch(`${AUTH_BASE_URL}/accounts:signUp?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ returnSecureToken: true })
  });
  assert.equal(res.status, 200, 'Firebase Auth Emulator anonymous signUp must return 200');
  return res.json();
}

async function emulatorSignUpEmailPassword(email, password, displayName) {
  const res = await fetch(`${AUTH_BASE_URL}/accounts:signUp?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      password,
      displayName,
      returnSecureToken: true
    })
  });
  assert.equal(res.status, 200, 'Firebase Auth Emulator email signUp must return 200');
  return res.json();
}

test('Phase 1 Real Firebase Auth Emulator Integration — Guest JWT, Session Bootstrap & Dual-Token Account Merge', async () => {
  process.env.NODE_ENV = 'test';
  const { server, ServerState } = await import('../server.js');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const serverUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Verify /api/config exposes the active Firebase Auth Emulator host
    const cfgRes = await fetch(`${serverUrl}/api/config`).then(r => r.json());
    assert.equal(cfgRes.firebase.authEmulatorHost, AUTH_EMULATOR_HOST);
    assert.equal(cfgRes.firebase.apiKey, 'emulator-demo-key');

    // 2. Mint a REAL Anonymous Guest JWT from the running Firebase Auth Emulator
    const guestAuth = await emulatorSignUpAnonymous();
    assert.ok(guestAuth.idToken, 'Emulator must return a real JWT idToken for anonymous guest');
    assert.ok(guestAuth.localId, 'Emulator must return a localId (uid) for anonymous guest');

    // 3. Bootstrap guest session on server using the real Emulator JWT
    const guestBootstrapRes = await fetch(`${serverUrl}/api/auth/session-bootstrap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${guestAuth.idToken}`
      },
      body: JSON.stringify({})
    });
    assert.equal(guestBootstrapRes.status, 200);
    const guestBootstrap = await guestBootstrapRes.json();
    assert.equal(guestBootstrap.success, true);
    assert.equal(guestBootstrap.user.uid, guestAuth.localId);
    assert.equal(guestBootstrap.user.isGuest, true);
    assert.equal(guestBootstrap.user.coins, 500);

    // 4. Guest purchases an item with starter coins (tagged GUEST_STARTER_COIN_ITEM)
    const guestBuyRes = await fetch(`${serverUrl}/api/economy/purchase-item`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${guestAuth.idToken}`
      },
      body: JSON.stringify({ itemId: 'skin_emerald_imperial' })
    });
    assert.equal(guestBuyRes.status, 200);
    const guestBuyJson = await guestBuyRes.json();
    assert.equal(guestBuyJson.entitlement.acquisitionType, 'GUEST_STARTER_COIN_ITEM');

    // 5. Guest claims a server-verified level milestone cosmetic (tagged SERVER_VERIFIED_EARNED_COSMETIC)
    const guestUserRecord = ServerState.users.get(guestAuth.localId);
    guestUserRecord.level = 5;
    const guestRewardRes = await fetch(`${serverUrl}/api/economy/claim-reward`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${guestAuth.idToken}`
      },
      body: JSON.stringify({ rewardId: 'level_5_cosmetic' })
    });
    assert.equal(guestRewardRes.status, 200);

    // 6. Mint a REAL Permanent Account JWT from the running Firebase Auth Emulator
    const permAuth = await emulatorSignUpEmailPassword(
      'grandmaster@meerash.test',
      'SafePass!234',
      'MeerashGM'
    );
    assert.ok(permAuth.idToken, 'Emulator must return a real JWT idToken for permanent user');
    assert.notEqual(permAuth.localId, guestAuth.localId);

    // Seed permanent account with existing ranked progress on the server
    await fetch(`${serverUrl}/api/auth/session-bootstrap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${permAuth.idToken}`
      },
      body: JSON.stringify({})
    });
    const permUserRecord = ServerState.users.get(permAuth.localId);
    permUserRecord.coins = 2400;
    permUserRecord.rp = 1350;

    // 7. Execute Dual-Token Account Conflict Merge using both real Firebase Auth Emulator JWTs
    const mergeRes = await fetch(`${serverUrl}/api/account/merge-conflict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        guestFirebaseIdToken: guestAuth.idToken,
        targetFirebaseIdToken: permAuth.idToken
      })
    });
    assert.equal(mergeRes.status, 200);
    const mergeJson = await mergeRes.json();
    assert.equal(mergeJson.success, true);
    assert.equal(mergeJson.targetUid, permAuth.localId);
    assert.equal(mergeJson.guestUid, guestAuth.localId);

    // Anti-inflation verification: permanent account keeps 2400 coins and 1350 RP
    assert.equal(mergeJson.targetProfile.coins, 2400);
    assert.equal(mergeJson.targetProfile.rp, 1350);

    // 5-Category Entitlement Filter verification:
    // - SERVER_VERIFIED_EARNED_COSMETIC ('avatar_grandmaster_5') IS transferred
    // - GUEST_STARTER_COIN_ITEM ('skin_emerald_imperial') is DISCARDED to prevent starter-coin farming
    assert.ok(mergeJson.transferredItems.includes('avatar_grandmaster_5'));
    assert.ok(!mergeJson.transferredItems.includes('skin_emerald_imperial'));
    assert.ok(mergeJson.discardedItems.some(d => d.itemId === 'skin_emerald_imperial' && d.acquisitionType === 'GUEST_STARTER_COIN_ITEM'));

    // Guest account is tombstoned (merged_and_disabled) and cannot bootstrap a new session
    const disabledGuestRes = await fetch(`${serverUrl}/api/auth/session-bootstrap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${guestAuth.idToken}`
      },
      body: JSON.stringify({})
    });
    assert.equal(disabledGuestRes.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
