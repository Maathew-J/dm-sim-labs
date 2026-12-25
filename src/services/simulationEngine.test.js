import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const nodePath = process.execPath;

async function getOpenPort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(baseUrl, child) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Backend exited before becoming ready (${child.exitCode}).`);
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {
      await delay(250);
    }
  }
  throw new Error('Backend did not become ready within 20 seconds.');
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return;
  child.kill();
  await Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    delay(5000).then(() => { throw new Error('Backend did not stop after SIGTERM.'); }),
  ]);
}

async function callApi(baseUrl, pathName, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${pathName}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  return { response, data };
}

test('register, create campaign and ad, run a persisted simulation tick, and reject paused campaigns', async (t) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-sim-engine-'));
  const dbPath = path.join(tempDir, 'simulation-test.db');
  const port = await getOpenPort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const env = {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: String(port),
    DB_PATH: dbPath,
    JWT_SECRET: 'simulation-integration-test-secret',
    ALLOW_ROLE_SWITCH: 'false',
  };
  let server;
  let serverOutput = '';
  t.after(async () => {
    await stopServer(server);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const startServer = async () => {
    server = spawn(nodePath, ['src/server.js'], { cwd: projectRoot, env, stdio: ['ignore', 'pipe', 'pipe'] });
    server.stdout.setEncoding('utf8').on('data', (chunk) => { serverOutput += chunk; });
    server.stderr.setEncoding('utf8').on('data', (chunk) => { serverOutput += chunk; });
    await waitForServer(baseUrl, server);
  };

  await startServer();

  const email = `sim-test-${Date.now()}@example.test`;
  const password = 'valid-test-password-123';
  const registration = await callApi(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Simulation Test Student',
      email,
      password,
      role: 'student',
    },
  });
  assert.equal(registration.response.status, 201);
  const login = await callApi(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assert.equal(login.response.status, 200);
  const token = login.data.token;
  assert.ok(token);

  const unauthorizedTick = await callApi(baseUrl, '/api/simulation/tick', { method: 'POST', body: {} });
  assert.equal(unauthorizedTick.response.status, 401);

  const campaignResponse = await callApi(baseUrl, '/api/campaigns', {
    token,
    method: 'POST',
    body: {
      name: 'Integration Test Search Campaign',
      campaignGroup: 'Test Campaigns',
      objective: 'Leads',
      type: 'Search',
      targetAudience: 'Test Audience',
      locationsJson: ['India > Tamil Nadu > Chennai'],
      keywordsJson: ['simulation test keyword'],
      dailyBudget: 300,
      totalBudget: 1200,
      biddingStrategy: 'Maximize Clicks',
      status: 'Active',
    },
  });
  assert.equal(campaignResponse.response.status, 201);
  const campaignId = campaignResponse.data.item.id;

  const adGroupResponse = await callApi(baseUrl, '/api/ad-groups', {
    token,
    method: 'POST',
    body: {
      campaignId,
      campaignName: campaignResponse.data.item.name,
      name: 'Integration Test Ad Group',
      defaultBid: 4,
      status: 'Active',
    },
  });
  assert.equal(adGroupResponse.response.status, 201);

  const keywordResponse = await callApi(baseUrl, '/api/keywords', {
    token,
    method: 'POST',
    body: {
      campaignId,
      campaign: campaignResponse.data.item.name,
      keyword: 'simulation test keyword',
      matchType: 'Exact',
      maxCpc: 3.5,
      qualityScore: 8,
      status: 'Active',
    },
  });
  assert.equal(keywordResponse.response.status, 201);

  const adResponse = await callApi(baseUrl, '/api/ads', {
    token,
    method: 'POST',
    body: {
      campaignId,
      campaignName: campaignResponse.data.item.name,
      type: 'Search Ads',
      name: 'Integration Test Ad',
      status: 'Active',
      headline1: 'Learn with simulated search ads',
    },
  });
  assert.equal(adResponse.response.status, 201, serverOutput);

  const conversionAction = await callApi(baseUrl, '/api/conversion-actions', {
    token,
    method: 'POST',
    body: {
      name: 'Integration Test Lead',
      category: 'Lead',
      source: 'Web Tag',
      value: 700,
      counting: 'One',
      window: '30 days',
      status: 'Active',
    },
  });
  assert.equal(conversionAction.response.status, 201);

  const tick = await callApi(baseUrl, '/api/simulation/tick', { token, method: 'POST', body: {} });
  assert.equal(tick.response.status, 200, serverOutput);
  assert.ok(tick.data.run.impressionsSimulated > 0);
  assert.ok(tick.data.run.clicksSimulated > 0);
  assert.ok(tick.data.run.conversionsSimulated > 0);
  assert.ok(tick.data.run.virtualSpend > 0);
  assert.ok(tick.data.run.virtualSpend <= 300);
  assert.equal(tick.data.results.length, 1);
  assert.equal(tick.data.results[0].campaignId, campaignId);
  assert.ok(tick.data.results[0].avgCpc > 0);
  assert.ok(tick.data.results[0].conversionRate > 0);
  assert.ok(tick.data.results[0].roas > 0);
  assert.equal(tick.data.campaigns.find((campaign) => campaign.id === campaignId).impressions, tick.data.run.impressionsSimulated);
  assert.ok(tick.data.ads.find((ad) => ad.id === adResponse.data.item.id).impressions > 0);
  assert.ok(tick.data.adGroups.find((group) => group.id === adGroupResponse.data.item.id).impressions > 0);
  assert.ok(tick.data.keywords.find((keyword) => keyword.id === keywordResponse.data.item.id).impressions > 0);
  assert.ok(tick.data.conversionActions.find((action) => action.id === conversionAction.data.item.id).conversions30d > 0);
  assert.ok(tick.data.wallet.totalExpenditure >= tick.data.run.virtualSpend);
  assert.ok(tick.data.timeSeries.some((row) => row.date === tick.data.run.runAt.slice(0, 10)));
  const dashboard = await callApi(baseUrl, '/api/dashboard', { token });
  assert.equal(dashboard.data.totals.totalImpressions, tick.data.run.impressionsSimulated);

  const runDetails = await callApi(baseUrl, `/api/simulation/runs/${tick.data.run.id}`, { token });
  assert.equal(runDetails.response.status, 200);
  assert.equal(runDetails.data.results.length, 1);

  const pause = await callApi(baseUrl, `/api/campaigns/${campaignId}`, {
    token,
    method: 'PATCH',
    body: { status: 'Paused' },
  });
  assert.equal(pause.response.status, 200);
  const blockedTick = await callApi(baseUrl, '/api/simulation/tick', { token, method: 'POST', body: {} });
  assert.equal(blockedTick.response.status, 409);
  assert.match(blockedTick.data.error, /active campaigns/i);

  await stopServer(server);
  server = null;
  await startServer();
  const persistedCampaigns = await callApi(baseUrl, '/api/campaigns', { token });
  assert.equal(persistedCampaigns.data.items.find((campaign) => campaign.id === campaignId).impressions, tick.data.run.impressionsSimulated);
  const persistedRuns = await callApi(baseUrl, '/api/simulation-runs', { token });
  assert.ok(persistedRuns.data.items.some((run) => run.id === tick.data.run.id));
});
