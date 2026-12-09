import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const TEST_PORT = 3199;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

async function waitForServer(url, timeoutMs = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error('Test server failed to start in time');
}

async function postJson(path, payload) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Real-time match chat delivery, participant auth, and auto-deletion after match end', async (t) => {
  const proc = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(TEST_PORT), NODE_ENV: 'development' },
    stdio: 'ignore'
  });
  t.after(() => {
    try { proc.kill('SIGTERM'); } catch {}
  });

  await waitForServer(BASE_URL);

  const hostUid = 'test_host_uid_1';
  const guestUid = 'test_guest_uid_2';
  const intruderUid = 'test_intruder_uid_9';

  // 1. Create room & join guest
  const created = await postJson('/api/match/create-room', {
    uid: hostUid,
    username: 'ASHWIN_99',
    mode: 'casual',
    boardViewMode: 'board2d'
  });
  assert.equal(created.status, 200);
  const roomCode = created.data.roomCode;
  assert.ok(roomCode, 'Room code should be generated');

  const joined = await postJson('/api/match/join-room', {
    uid: guestUid,
    username: 'GM_VEX',
    roomCode
  });
  assert.equal(joined.status, 200);
  assert.equal(joined.data.room.status, 'active');

  // 2. Host sends custom typed message
  const msg1 = await postJson('/api/match/chat', {
    uid: hostUid,
    roomCode,
    senderName: 'ASHWIN_99',
    content: 'Good luck, have fun!',
    type: 'text',
    id: 'msg_test_1'
  });
  assert.equal(msg1.status, 200);
  assert.equal(msg1.data.totalMessages, 1);

  // 3. Guest sends emoji reply & reads room state
  const msg2 = await postJson('/api/match/chat', {
    uid: guestUid,
    roomCode,
    senderName: 'GM_VEX',
    content: '🔥',
    type: 'emoji',
    id: 'msg_test_2'
  });
  assert.equal(msg2.status, 200);
  assert.equal(msg2.data.totalMessages, 2);

  const stateRes = await fetch(`${BASE_URL}/api/match/room-state?roomCode=${encodeURIComponent(roomCode)}&uid=${encodeURIComponent(guestUid)}`);
  assert.equal(stateRes.status, 200);
  const stateJson = await stateRes.json();
  assert.equal(stateJson.room.chatMessages.length, 2);
  assert.equal(stateJson.room.chatMessages[0].content, 'Good luck, have fun!');
  assert.equal(stateJson.room.chatMessages[0].senderUid, hostUid);
  assert.equal(stateJson.room.chatMessages[1].content, '🔥');
  assert.equal(stateJson.room.chatMessages[1].senderUid, guestUid);

  // 4. Non-participant is forbidden from chatting
  const blocked = await postJson('/api/match/chat', {
    uid: intruderUid,
    roomCode,
    content: 'Unauthorized message',
    type: 'text'
  });
  assert.equal(blocked.status, 403);

  // 5. Explicit cleanup-chat wipes chat messages
  const cleaned = await postJson('/api/match/cleanup-chat', {
    uid: hostUid,
    roomCode
  });
  assert.equal(cleaned.status, 200);
  assert.equal(cleaned.data.purged, true);
  assert.equal(cleaned.data.remainingMessages, 0);

  // Add one more message, then finish match via broadcast -> must auto-delete chat from DB!
  const msg3 = await postJson('/api/match/chat', {
    uid: hostUid,
    roomCode,
    content: 'GG well played',
    type: 'text',
    id: 'msg_test_3'
  });
  assert.equal(msg3.status, 200);

  const finish = await postJson('/api/match/broadcast', {
    uid: hostUid,
    roomCode,
    status: 'finished',
    gameState: 'checkmate',
    winner: 'w'
  });
  assert.equal(finish.status, 200);
  assert.equal(finish.data.room.chatMessages.length, 0, 'Chat messages must be auto-deleted when match ends');

  // 6. Sending chat after match end is rejected with 409
  const postAfterEnd = await postJson('/api/match/chat', {
    uid: guestUid,
    roomCode,
    content: 'Should not persist',
    type: 'text'
  });
  assert.equal(postAfterEnd.status, 409);
});
