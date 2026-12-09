import test from 'node:test';
import assert from 'node:assert/strict';

const PROJECT_ID = 'demo-meerash-chess';
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const FIRESTORE_BASE = `http://${FIRESTORE_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

/**
 * Helper to create an unsigned Emulator JWT accepted by the Firestore Emulator on localhost:8080
 * for evaluating firestore.rules (request.auth.uid, request.auth.token.email, request.auth.token.admin).
 */
function makeFirestoreEmulatorJwt({ uid, email = null, admin = false, provider = 'google.com' }) {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      iss: `https://securetoken.google.com/${PROJECT_ID}`,
      aud: PROJECT_ID,
      auth_time: nowSec - 10,
      user_id: uid,
      sub: uid,
      iat: nowSec - 10,
      exp: nowSec + 3600,
      email,
      admin,
      firebase: {
        identities: email ? { email: [email] } : {},
        sign_in_provider: provider
      }
    })
  ).toString('base64url');
  return `${header}.${payload}.`;
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null) fields[k] = { nullValue: null };
    else if (typeof v === 'string') fields[k] = { stringValue: v };
    else if (typeof v === 'boolean') fields[k] = { booleanValue: v };
    else if (typeof v === 'number') fields[k] = { integerValue: String(v) };
  }
  return { fields };
}

test('Live Firestore Emulator (localhost:8080) — 3-Way Atomic Username Reservation, Security Rules & Protected Operations', async () => {
  // 1. Verify live TCP/HTTP connectivity to Firestore Emulator on localhost:8080
  let reachable = false;
  try {
    const ping = await fetch(`http://${FIRESTORE_HOST}/`, { signal: AbortSignal.timeout(2500) });
    reachable = ping.status === 200;
  } catch (err) {
    assert.fail(
      `BLOCKED: Firestore Emulator is not listening on ${FIRESTORE_HOST} (${err.message}).`
    );
  }
  assert.equal(reachable, true, `Firestore Emulator must be reachable at http://${FIRESTORE_HOST}/`);

  const uid1 = 'emu_player_alpha';
  const uid2 = 'emu_player_beta';
  const token1 = makeFirestoreEmulatorJwt({ uid: uid1, email: 'alpha@example.com' });
  const token2 = makeFirestoreEmulatorJwt({ uid: uid2, email: 'beta@example.com' });
  const adminToken = makeFirestoreEmulatorJwt({ uid: 'emu_admin_1', email: 'meeracse1@gmail.com', admin: true });

  // 2. Reject isolated username reservation when users/{uid} and public_profiles/{uid} are not updated atomically
  const isolatedClaimRes = await fetch(`${FIRESTORE_BASE}/usernames/lonewolf99`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token1}`
    },
    body: JSON.stringify(
      toFirestoreFields({
        uid: uid1,
        username: 'LoneWolf99',
        username_lowercase: 'lonewolf99'
      })
    )
  });
  assert.equal(
    isolatedClaimRes.status,
    403,
    'Firestore Emulator must reject isolated username creation without matching users/{uid} and public_profiles/{uid}'
  );

  // 3. Succeed on 3-Way Atomic Commit across users/{uid}, public_profiles/{uid}, and usernames/{username_lowercase}
  const docPrefix = `projects/${PROJECT_ID}/databases/(default)/documents`;
  const commitRes = await fetch(`http://${FIRESTORE_HOST}/v1/${docPrefix}:commit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token1}`
    },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: `${docPrefix}/users/${uid1}`,
            ...toFirestoreFields({
              uid: uid1,
              username: 'AlphaKnight',
              username_lowercase: 'alphaknight',
              displayName: 'Alpha Knight',
              avatar: 'king_gold',
              title: 'Novice',
              country: 'US',
              bio: 'Royal tactician',
              coins: 500,
              xp: 0,
              rp: 0,
              level: 1,
              wins: 0,
              losses: 0,
              draws: 0
            })
          },
          updateTransforms: [
            { fieldPath: 'lastUsernameChangeAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
          ]
        },
        {
          update: {
            name: `${docPrefix}/public_profiles/${uid1}`,
            ...toFirestoreFields({
              uid: uid1,
              username: 'AlphaKnight',
              username_lowercase: 'alphaknight',
              displayName: 'Alpha Knight',
              avatar: 'king_gold',
              title: 'Novice',
              country: 'US',
              bio: 'Royal tactician',
              rp: 0,
              xp: 0,
              level: 1,
              wins: 0,
              losses: 0,
              draws: 0
            })
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
          ]
        },
        {
          update: {
            name: `${docPrefix}/usernames/alphaknight`,
            ...toFirestoreFields({
              uid: uid1,
              username: 'AlphaKnight',
              username_lowercase: 'alphaknight'
            })
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
          ]
        }
      ]
    })
  });
  const commitBody = await commitRes.text();
  assert.equal(commitRes.status, 200, `3-Way atomic username reservation commit must succeed on Firestore Emulator: ${commitBody}`);

  // 4. Reject immediate username rename within 7-day request.time cooldown window
  const cooldownRenameRes = await fetch(`http://${FIRESTORE_HOST}/v1/${docPrefix}:commit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token1}`
    },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: `${docPrefix}/users/${uid1}`,
            ...toFirestoreFields({
              uid: uid1,
              username: 'AlphaRenamed',
              username_lowercase: 'alpharenamed',
              displayName: 'Alpha Knight',
              avatar: 'king_gold',
              title: 'Novice',
              country: 'US',
              bio: 'Royal tactician',
              coins: 500,
              xp: 0,
              rp: 0,
              level: 1,
              wins: 0,
              losses: 0,
              draws: 0
            })
          },
          updateTransforms: [
            { fieldPath: 'lastUsernameChangeAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
          ]
        },
        {
          update: {
            name: `${docPrefix}/public_profiles/${uid1}`,
            ...toFirestoreFields({
              uid: uid1,
              username: 'AlphaRenamed',
              username_lowercase: 'alpharenamed',
              displayName: 'Alpha Knight',
              avatar: 'king_gold',
              title: 'Novice',
              country: 'US',
              bio: 'Royal tactician',
              rp: 0,
              xp: 0,
              level: 1,
              wins: 0,
              losses: 0,
              draws: 0
            })
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
          ]
        },
        {
          update: {
            name: `${docPrefix}/usernames/alpharenamed`,
            ...toFirestoreFields({
              uid: uid1,
              username: 'AlphaRenamed',
              username_lowercase: 'alpharenamed'
            })
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
          ]
        },
        {
          delete: `${docPrefix}/usernames/alphaknight`
        }
      ]
    })
  });
  assert.equal(cooldownRenameRes.status, 403, 'Firestore Emulator must block username rename within 7-day cooldown');

  // 5. Reject client economy/role injection on users/{uid} (coins, rp, role)
  const spoofEconomyRes = await fetch(`${FIRESTORE_BASE}/users/${uid2}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token2}`
    },
    body: JSON.stringify(
      toFirestoreFields({
        uid: uid2,
        username: null,
        username_lowercase: null,
        displayName: 'Hacker',
        coins: 999999,
        rp: 5000,
        role: 'admin'
      })
    )
  });
  assert.equal(spoofEconomyRes.status, 403, 'Firestore Emulator must reject client writes to coins, rp, or role');

  // 6. Privacy & Enumeration Checks:
  // - Player 2 CANNOT read Player 1's private users/{uid1} document (403)
  // - Player 2 CAN read Player 1's public_profiles/{uid1} document (200)
  // - Player 2 CANNOT list all usernames (403)
  // - Admin (meeracse1@gmail.com) CAN read users/{uid1} (200)
  const crossPrivateRead = await fetch(`${FIRESTORE_BASE}/users/${uid1}`, {
    headers: { 'Authorization': `Bearer ${token2}` }
  });
  assert.equal(crossPrivateRead.status, 403, 'Non-owner must be denied read access to private users/{uid}');

  const crossPublicRead = await fetch(`${FIRESTORE_BASE}/public_profiles/${uid1}`, {
    headers: { 'Authorization': `Bearer ${token2}` }
  });
  assert.equal(crossPublicRead.status, 200, 'Authenticated user must be allowed to read public_profiles/{uid}');

  const listUsernamesRes = await fetch(`${FIRESTORE_BASE}/usernames`, {
    headers: { 'Authorization': `Bearer ${token2}` }
  });
  assert.equal(listUsernamesRes.status, 403, 'Listing usernames collection must be denied to prevent enumeration');

  const emailOnlyNoClaimToken = makeFirestoreEmulatorJwt({ uid: 'emu_email_only_admin', email: 'meeracse1@gmail.com', admin: false });
  const emailOnlyReadPrivate = await fetch(`${FIRESTORE_BASE}/users/${uid1}`, {
    headers: { 'Authorization': `Bearer ${emailOnlyNoClaimToken}` }
  });
  assert.equal(emailOnlyReadPrivate.status, 403, 'Admin email alone without custom claim (admin: true) must be denied private user read access');

  const adminReadPrivate = await fetch(`${FIRESTORE_BASE}/users/${uid1}`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  assert.equal(adminReadPrivate.status, 200, 'Verified custom-claim admin (admin: true) must be permitted to read users/{uid}');
});
