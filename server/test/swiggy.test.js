import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { MockMcpTransport } from '../swiggy/MockMcpTransport.js';
import { SwiggyMcpClient } from '../swiggy/mcpClient.js';
import { redactValue, createSwiggyLogger } from '../swiggy/logger.js';

let server;
let tempDir;
let dbFile;
let base;
let userToken;

async function freePort() {
  const socket = net.createServer();
  await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  return port;
}

before(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'campusbite-swiggy-test-'));
  dbFile = path.join(tempDir, 'db.json');
  await writeFile(dbFile, JSON.stringify({
    students: [], groups: [], orders: [], individualOrders: [], groupOrders: [],
    sessions: [], authSessions: [], favorites: [], connections: []
  }));
  const port = await freePort();
  base = `http://127.0.0.1:${port}/api`;
  server = spawn(process.execPath, ['index.js'], {
    cwd: path.resolve(process.cwd()),
    env: {
      ...process.env,
      PORT: String(port),
      CAMPUSBITE_DATA_FILE: dbFile,
      SWIGGY_MCP_MODE: 'mock'
    },
    stdio: 'ignore'
  });

  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch(`${base}/health`)).ok) break;
    } catch {}
    await delay(100);
  }

  const register = await fetch(`${base}/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Swiggy Test Student',
      email: 'swiggy-test@example.edu',
      password: 'correct horse battery staple'
    })
  });
  assert.equal(register.status, 201);
  userToken = (await register.json()).token;
});

after(async () => {
  server?.kill();
  if (tempDir) await rm(tempDir, { recursive: true });
});

test('mock MCP transport discovers tools at runtime', async () => {
  const client = new SwiggyMcpClient({
    mode: 'mock',
    transportFactory: () => new MockMcpTransport(),
    logger: createSwiggyLogger(),
    maxArgumentsBytes: 32 * 1024
  });
  const catalogue = await client.listTools();
  assert.ok(Array.isArray(catalogue.tools));
  assert.ok(catalogue.tools.length > 0);
  assert.ok(catalogue.tools.every(tool => typeof tool.name === 'string'));
  await client.disconnect();
});

test('mock MCP tools/call only uses a tool from the runtime catalogue', async () => {
  const client = new SwiggyMcpClient({
    mode: 'mock',
    transportFactory: () => new MockMcpTransport(),
    logger: createSwiggyLogger()
  });
  const result = await client.callTool({
    name: 'mock_status',
    arguments: { query: 'safe' }
  });
  assert.equal(result.mode, 'mock');
  await assert.rejects(
    client.callTool({ name: 'tool_not_advertised', arguments: {} }),
    error => error.status === 404
  );
  await client.disconnect();
});

test('live MCP calls are blocked and live transport is not enabled', async () => {
  const client = new SwiggyMcpClient({
    mode: 'live',
    liveUrl: 'https://mcp.swiggy.com/food',
    accessToken: 'test-only-token',
    logger: createSwiggyLogger()
  });
  await assert.rejects(
    client.callTool({ name: 'anything', arguments: {} }),
    error => error.status === 503 && error.code === 'LIVE_MCP_NOT_ENABLED'
  );
});

test('tool arguments are validated and size-bounded', async () => {
  const client = new SwiggyMcpClient({
    mode: 'mock',
    transportFactory: () => new MockMcpTransport(),
    logger: createSwiggyLogger(),
    maxArgumentsBytes: 32
  });
  assert.throws(
    () => client.validateArguments(['not', 'an', 'object']),
    error => error.status === 400
  );
  assert.throws(
    () => client.validateArguments({ text: 'this payload is much larger than thirty-two bytes' }),
    error => error.status === 413
  );
});

test('logging redacts credentials and access patterns', () => {
  const redacted = redactValue({
    authorization: 'Bearer secret',
    access_token: 'secret',
    refresh_token: 'secret',
    swiggySessionId: 'opaque-session',
    nested: { password: 'secret', name: 'visible-name' }
  });
  assert.equal(redacted.authorization, '[REDACTED]');
  assert.equal(redacted.access_token, '[REDACTED]');
  assert.equal(redacted.refresh_token, '[REDACTED]');
  assert.equal(redacted.nested.password, '[REDACTED]');
  assert.equal(redacted.nested.name, 'visible-name');
});

test('Swiggy status and runtime tool routes require CampusBite auth', async () => {
  const unauthenticatedStatus = await fetch(`${base}/swiggy/status`);
  assert.equal(unauthenticatedStatus.status, 401);

  const status = await fetch(`${base}/swiggy/status`, {
    headers: { authorization: `Bearer ${userToken}` }
  });
  assert.equal(status.status, 200);
  const statusBody = await status.json();
  assert.equal(statusBody.mode, 'mock');
  assert.equal(statusBody.liveOrderingEnabled, false);

  const unauthenticatedOAuthStatus = await fetch(`${base}/swiggy/oauth/status`);
  assert.equal(unauthenticatedOAuthStatus.status, 401);

  const oauthStatus = await fetch(`${base}/swiggy/oauth/status`, {
    headers: { authorization: `Bearer ${userToken}` }
  });
  assert.equal(oauthStatus.status, 200);
  assert.deepEqual(await oauthStatus.json(), { available: false, connected: false });

  const unavailableConnect = await fetch(`${base}/swiggy/oauth/connect`, {
    method: 'POST',
    headers: { authorization: `Bearer ${userToken}` }
  });
  assert.equal(unavailableConnect.status, 503);
  assert.equal(JSON.stringify(await unavailableConnect.json()).includes('token'), false);

  const tools = await fetch(`${base}/swiggy/tools`, {
    headers: { authorization: `Bearer ${userToken}` }
  });
  assert.equal(tools.status, 200);
  const toolsBody = await tools.json();
  assert.equal(toolsBody.mode, 'mock');
  assert.ok(toolsBody.tools.length > 0);

  const call = await fetch(`${base}/swiggy/tools/call`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${userToken}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({ name: 'mock_status', arguments: { query: 'safe' } })
  });
  assert.equal(call.status, 200);
  const callBody = await call.json();
  assert.equal(callBody.success, true);
  assert.equal(callBody.data.mode, 'mock');
});
