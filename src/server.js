import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { db, initSchema, runInTransaction } from './db/database.js';
import { seedDatabase, seedSampleAds } from './db/seed.js';
import { runSimulationTick } from './services/simulationEngine.js';
import { config } from './config.js';
import { authenticate, errorHandler, requireRole, signToken } from './middleware/auth.js';
import {
  computeCampaignTotals,
  formatCampaignRow,
  formatStamp,
  formatWalletResponse,
  getInitials,
  makeAccountId,
  makeId,
  nowIso,
  safeJsonParse,
  sanitizeUser,
} from './utils/helpers.js';

initSchema();
// A fresh checkout should be runnable with only `npm.cmd start`.
// Seed demo data only when the database has no users; never overwrite existing data.
if (db.prepare('SELECT COUNT(*) AS count FROM users').get().count === 0) {
  seedDatabase();
}
seedSampleAds();
db.prepare("UPDATE users SET currency = 'INR' WHERE currency = 'VUSD'").run();
db.prepare("UPDATE wallets SET currencyLabel = 'Virtual Indian Rupees (INR)' WHERE currencyLabel = 'Virtual USD (VUSD)'").run();
db.prepare("UPDATE wallet_config SET currencySymbol = 'INR' WHERE currencySymbol = 'VUSD'").run();
const demoCampaignLocations = [
  ['cmp-101', 'stu-3001', ['India > Karnataka > Bengaluru Urban', 'India > Maharashtra > Mumbai City']],
  ['cmp-102', 'stu-3001', ['India > Karnataka > Bengaluru Urban', 'India > Maharashtra > Pune']],
  ['cmp-103', 'stu-3001', ['India > Delhi > New Delhi']],
  ['cmp-104', 'stu-3001', ['India > Tamil Nadu > Chennai']],
  ['cmp-201', 'stu-3002', ['India > Maharashtra > Mumbai City']],
  ['cmp-202', 'stu-3002', ['India > Delhi > New Delhi']],
  ['cmp-301', 'stu-3003', ['India > Telangana > Hyderabad']],
  ['cmp-302', 'stu-3003', ['India > Kerala > Ernakulam']],
];
const updateDemoCampaignLocations = db.prepare('UPDATE campaigns SET locationsJson = ? WHERE id = ? AND userId = ?');
for (const [campaignId, userId, locations] of demoCampaignLocations) {
  updateDemoCampaignLocations.run(JSON.stringify(locations), campaignId, userId);
}
db.prepare("UPDATE campaigns SET biddingStrategy = 'Target CPA (₹24.00)' WHERE id = 'cmp-101' AND userId = 'stu-3001'").run();
db.prepare("UPDATE campaigns SET biddingStrategy = 'Target CPM (₹8.50)' WHERE id = 'cmp-103' AND userId = 'stu-3001'").run();
db.prepare("UPDATE campaigns SET biddingStrategy = 'Target CPM (₹8.50)' WHERE id = 'cmp-302' AND userId = 'stu-3003'").run();
const demoLocationMetrics = [
  ['loc-1', 'Bengaluru Urban, Karnataka'],
  ['loc-2', 'Mumbai City, Maharashtra'],
  ['loc-3', 'Chennai, Tamil Nadu'],
  ['loc-4', 'New Delhi, Delhi'],
  ['loc-5', 'Hyderabad, Telangana'],
];
const updateDemoLocationMetric = db.prepare('UPDATE location_metrics SET region = ? WHERE id = ? AND userId = ?');
for (const [metricId, region] of demoLocationMetrics) {
  updateDemoLocationMetric.run(region, metricId, 'stu-3001');
}
db.prepare("UPDATE campaigns SET name = 'Holiday Shopping Feed — India' WHERE id = 'cmp-201' AND userId = 'stu-3002'").run();
db.prepare("UPDATE ads SET price = '₹2,999.00' WHERE id = 'ad-4' AND userId = 'stu-3001'").run();
db.prepare("UPDATE ads SET price = '₹1,499.00' WHERE id = 'ad-demo-shopping-01' AND userId = 'stu-3001'").run();
db.prepare("UPDATE ads SET price = '₹2,499.00' WHERE id = 'ad-demo-shopping-02' AND userId = 'stu-3001'").run();
db.prepare("UPDATE ads SET price = '₹999.00' WHERE id = 'ad-demo-shopping-03' AND userId = 'stu-3001'").run();
db.prepare("UPDATE change_history SET change = 'Increased daily budget from ₹190.00 to ₹220.00' WHERE id = 'chg-1' AND userId = 'stu-3001'").run();

const app = express();
const clientBuildPath = fileURLToPath(new URL('../client/dist/', import.meta.url));
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        upgradeInsecureRequests: null,
      },
    },
  })
);
app.use(cors({ origin: config.corsOrigins, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

const ownedResources = {
  campaigns: { table: 'campaigns', format: formatCampaignRow },
  'campaign-groups': { table: 'campaign_groups' },
  'ad-groups': { table: 'ad_groups' },
  experiments: { table: 'experiments' },
  ads: { table: 'ads' },
  assets: { table: 'assets' },
  keywords: { table: 'keywords' },
  'negative-keywords': { table: 'negative_keywords' },
  'search-terms': { table: 'search_terms' },
  audiences: { table: 'audiences' },
  'conversion-actions': { table: 'conversion_actions' },
  transactions: { table: 'transactions' },
  'simulation-runs': { table: 'simulation_runs', orderBy: 'runAt' },
  'change-history': { table: 'change_history', orderBy: 'timestamp' },
  notifications: { table: 'notifications' },
};

const writableColumns = {
  campaigns: ['name', 'campaignGroup', 'objective', 'type', 'targetAudience', 'locationsJson', 'keywordsJson', 'dailyBudget', 'totalBudget', 'biddingStrategy', 'status', 'startDate', 'endDate'],
  'campaign-groups': ['name', 'monthlyTargetSpend', 'targetConversions', 'status'],
  'ad-groups': ['campaignId', 'campaignName', 'name', 'defaultBid', 'status'],
  experiments: ['campaignId', 'name', 'baseCampaign', 'status', 'trafficSplit', 'confidence', 'lift', 'startDate'],
  ads: ['campaignId', 'campaignName', 'adGroupName', 'type', 'name', 'status', 'headline1', 'headline2', 'headline3', 'description1', 'displayUrl', 'cta', 'price', 'merchant', 'rating', 'reviewsCount', 'appName', 'appRating', 'appCategory', 'videoDuration', 'videoChannel', 'imageUrl', 'imageName'],
  assets: ['name', 'type', 'status'],
  keywords: ['campaignId', 'keyword', 'matchType', 'campaign', 'maxCpc', 'qualityScore', 'status'],
  'negative-keywords': ['term', 'matchType', 'level', 'appliedTo', 'addedOn'],
  'search-terms': ['query', 'matchedKeyword', 'status'],
  audiences: ['name', 'type', 'size', 'status'],
  'conversion-actions': ['name', 'category', 'source', 'value', 'counting', 'window', 'status'],
};

function publicRow(resource, row) {
  if (!row) return row;
  if (resource.format) return resource.format(row);
  return row;
}

function bodyColumns(table, body) {
  return (writableColumns[table] || []).filter((column) => Object.hasOwn(body, column));
}

function jsonField(value) {
  return Array.isArray(value) ? JSON.stringify(value) : value;
}

app.get('/health', (_req, res) => res.json({ ok: true, service: 'dm-sim-labs-backend', time: nowIso() }));

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const row = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email);
  if (!row || !bcrypt.compareSync(password, row.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password. Please check your credentials or create an account.' });
  }
  db.prepare('UPDATE users SET lastActive = ?, updatedAt = ? WHERE id = ?').run(formatStamp(), nowIso(), row.id);
  return res.json({ user: sanitizeUser(row), token: signToken(row) });
});

app.post('/api/auth/register', (req, res, next) => {
  try {
    const { name, email, password, role = 'student' } = req.body || {};
    if (!name || !email || !password || !['student', 'teacher'].includes(role)) {
      return res.status(400).json({ error: 'Name, email, password and a valid role are required.' });
    }
    if (db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email.trim())) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const ts = nowIso();
    const user = {
      id: makeId(role.slice(0, 3)), name: name.trim(), email: email.trim().toLowerCase(),
      passwordHash: bcrypt.hashSync(password, 10), role, cohort: '', department: '',
      avatarInitials: getInitials(name), accountId: makeAccountId(role), timezone: 'UTC',
      currency: 'INR', status: 'Active', joined: formatStamp(), lastActive: formatStamp(), createdAt: ts, updatedAt: ts,
    };
    const walletDefaults = db.prepare('SELECT defaultStartingBalance, maxDailyCampaignCap FROM wallet_config WHERE id = 1').get();
    const startingBalance = Number(walletDefaults?.defaultStartingBalance) || 10000;
    const dailyBurnCap = Number(walletDefaults?.maxDailyCampaignCap) || 2500;
    runInTransaction(() => {
      db.prepare(`INSERT INTO users (id,name,email,passwordHash,role,cohort,department,avatarInitials,accountId,timezone,currency,status,joined,lastActive,createdAt,updatedAt)
        VALUES (@id,@name,@email,@passwordHash,@role,@cohort,@department,@avatarInitials,@accountId,@timezone,@currency,@status,@joined,@lastActive,@createdAt,@updatedAt)`).run(user);
      if (role === 'student') {
        db.prepare(`
          INSERT INTO wallets (userId, totalFundsAdded, totalExpenditure, reservedForActiveCampaigns, dailyBurnCap, updatedAt)
          VALUES (?, ?, 0, 0, ?, ?)
        `).run(user.id, startingBalance, dailyBurnCap, ts);
        db.prepare(`
          INSERT INTO transactions (id, userId, date, type, description, amount, balanceAfter, status, createdAt)
          VALUES (?, ?, ?, 'Starting Grant', 'Initial virtual simulation credits', ?, ?, 'Completed', ?)
        `).run(makeId('tx'), user.id, formatStamp(), startingBalance, startingBalance, ts);
      }
    });
    return res.status(201).json({ user: sanitizeUser(user), token: signToken(user) });
  } catch (err) { return next(err); }
});

app.post('/api/auth/forgot-password', (_req, res) => res.json({ message: 'If the account exists, password reset instructions will be sent.' }));
app.get('/api/auth/me', authenticate, (req, res) => res.json({ user: req.user }));
app.patch('/api/auth/me', authenticate, (req, res) => {
  const allowed = ['name', 'timezone', 'department', 'cohort'];
  const cols = allowed.filter((c) => Object.hasOwn(req.body || {}, c));
  if (!cols.length) return res.json({ user: req.user });
  const set = cols.map((c) => `${c} = ?`).concat('updatedAt = ?').join(', ');
  db.prepare(`UPDATE users SET ${set} WHERE id = ?`).run(...cols.map((c) => req.body[c]), nowIso(), req.user.id);
  return res.json({ user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
});

app.use('/api', authenticate);

app.get('/api/dashboard', (req, res) => {
  const campaigns = db.prepare('SELECT * FROM campaigns WHERE userId = ? ORDER BY createdAt DESC').all(req.user.id).map((r) => formatCampaignRow(r));
  res.json({ campaigns, totals: computeCampaignTotals(campaigns), wallet: formatWalletResponse(db.prepare('SELECT * FROM wallets WHERE userId = ?').get(req.user.id)), notifications: db.prepare('SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC').all(req.user.id) });
});

app.get('/api/analytics', (req, res) => {
  const userId = req.user.id;
  res.json({
    timeSeries: db.prepare('SELECT date, impressions, clicks, ctr, conversions, spend, cpa, roas FROM time_series_metrics WHERE userId = ? ORDER BY date').all(userId),
    demographics: db.prepare('SELECT ageGroup AS "group", share, impressions, clicks, conversions FROM demographics_metrics WHERE userId = ? ORDER BY ageGroup').all(userId),
    locations: db.prepare('SELECT region, bidAdjustment, impressions, clicks, cost, conversions, roas FROM location_metrics WHERE userId = ? ORDER BY region').all(userId),
    devices: db.prepare('SELECT device, share, clicks, ctr, conversions, cpa FROM device_metrics WHERE userId = ? ORDER BY device').all(userId),
    keywordPlannerIdeas: db.prepare('SELECT keyword, avgMonthlySearches, competition, lowBid, highBid, category FROM keyword_planner_ideas ORDER BY id').all(),
  });
});

app.get('/api/wallet', (req, res) => res.json({ wallet: formatWalletResponse(db.prepare('SELECT * FROM wallets WHERE userId = ?').get(req.user.id)), transactions: db.prepare('SELECT * FROM transactions WHERE userId = ? ORDER BY date DESC').all(req.user.id) }));
app.post('/api/wallet/grant', requireRole('student', 'teacher', 'admin'), (req, res) => {
  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Amount must be greater than zero.' });
  const ts = nowIso();
  const wallet = db.prepare('SELECT * FROM wallets WHERE userId = ?').get(req.user.id) || { totalFundsAdded: 0, totalExpenditure: 0 };
  const next = Number(wallet.totalFundsAdded) + amount;
  db.prepare(`INSERT INTO wallets (userId,totalFundsAdded,totalExpenditure,reservedForActiveCampaigns,dailyBurnCap,updatedAt) VALUES (?,?,?,?,?,?)
    ON CONFLICT(userId) DO UPDATE SET totalFundsAdded=excluded.totalFundsAdded, updatedAt=excluded.updatedAt`).run(req.user.id, next, wallet.totalExpenditure || 0, wallet.reservedForActiveCampaigns || 0, wallet.dailyBurnCap || 500, ts);
  const balance = next - Number(wallet.totalExpenditure || 0);
  db.prepare('INSERT INTO transactions (id,userId,date,type,description,amount,balanceAfter,status,createdAt) VALUES (?,?,?,?,?,?,?,?,?)').run(makeId('tx'), req.user.id, formatStamp(), 'Virtual Grant', req.body.note || 'Virtual Credit Allocation', amount, balance, 'Completed', ts);
  res.status(201).json({ wallet: formatWalletResponse(db.prepare('SELECT * FROM wallets WHERE userId = ?').get(req.user.id)) });
});

app.post('/api/simulation/tick', requireRole('student'), (req, res, next) => {
  try {
    return res.json(runSimulationTick(req.user.id));
  } catch (err) {
    return next(err);
  }
});
app.get('/api/simulation/runs/:runId', (req, res) => {
  const run = db.prepare('SELECT * FROM simulation_runs WHERE id = ? AND userId = ?').get(req.params.runId, req.user.id);
  if (!run) return res.status(404).json({ error: 'Simulation run not found.' });
  const results = db.prepare(`
    SELECT result.*, campaign.name AS campaignName
    FROM simulation_campaign_results result
    JOIN campaigns campaign ON campaign.id = result.campaignId
    WHERE result.runId = ? AND result.userId = ?
    ORDER BY campaign.name
  `).all(run.id, req.user.id);
  return res.json({ run, results });
});

for (const [pathName, resource] of Object.entries(ownedResources)) {
  const table = resource.table;
  app.get(`/api/${pathName}`, (req, res) => {
    const rows = db.prepare(`SELECT * FROM ${table} WHERE userId = ? ORDER BY ${resource.orderBy || 'createdAt'} DESC`).all(req.user.id);
    res.json({ items: rows.map((row) => publicRow(resource, row)) });
  });
  app.post(`/api/${pathName}`, (req, res, next) => {
    try {
      const cols = bodyColumns(pathName, req.body || {});
      if (!cols.length) return res.status(400).json({ error: 'No writable fields were provided.' });
      const id = makeId(pathName.replaceAll('-', '').slice(0, 4));
      const now = nowIso();
      const values = { id, userId: req.user.id, createdAt: now };
      if (table === 'campaigns') values.updatedAt = now;
      for (const col of cols) values[col] = jsonField(req.body[col]);
      const all = ['id', 'userId', ...cols, 'createdAt'];
      if (table === 'campaigns') all.push('updatedAt');
      db.prepare(`INSERT INTO ${table} (${all.join(',')}) VALUES (${all.map((c) => `@${c}`).join(',')})`).run(values);
      const row = db.prepare(`SELECT * FROM ${table} WHERE id = ? AND userId = ?`).get(id, req.user.id);
      res.status(201).json({ item: publicRow(resource, row) });
    } catch (err) { next(err); }
  });
  app.patch(`/api/${pathName}/:id`, (req, res) => {
    const cols = bodyColumns(pathName, req.body || {});
    if (!cols.length) return res.status(400).json({ error: 'No writable fields were provided.' });
    const result = db.prepare(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')}${table === 'campaigns' ? ', updatedAt = ?' : ''} WHERE id = ? AND userId = ?`).run(...cols.map((c) => jsonField(req.body[c])), ...(table === 'campaigns' ? [nowIso()] : []), req.params.id, req.user.id);
    if (!result.changes) return res.status(404).json({ error: 'Resource not found.' });
    res.json({ item: publicRow(resource, db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id)) });
  });
  app.delete(`/api/${pathName}/:id`, (req, res) => {
    const result = db.prepare(`DELETE FROM ${table} WHERE id = ? AND userId = ?`).run(req.params.id, req.user.id);
    if (!result.changes) return res.status(404).json({ error: 'Resource not found.' });
    res.status(204).end();
  });
}

app.get('/api/learning', (req, res) => {
  const modules = db.prepare('SELECT * FROM learning_modules ORDER BY sortOrder').all();
  const lessons = db.prepare('SELECT * FROM lessons ORDER BY sortOrder').all();
  const progress = db.prepare('SELECT * FROM lesson_progress WHERE userId = ?').all(req.user.id);
  const submissions = db.prepare(`
    SELECT exerciseId, score, status FROM exercise_submissions
    WHERE userId = ? ORDER BY submittedAt DESC, rowid DESC
  `).all(req.user.id);
  const latestSubmission = new Map();
  for (const submission of submissions) {
    if (!latestSubmission.has(submission.exerciseId)) latestSubmission.set(submission.exerciseId, submission);
  }
  res.json({
    modules: modules.map((module) => ({
      ...module,
      lessons: lessons.filter((lesson) => lesson.moduleId === module.id).map((lesson) => ({
        ...lesson,
        completed: Boolean(progress.find((item) => item.lessonId === lesson.id)?.completed),
      })),
    })),
    exercises: db.prepare('SELECT id,title,module,difficulty,objective,maxScore,questionsJson FROM practical_exercises ORDER BY sortOrder')
      .all()
      .map((exercise) => ({
        ...exercise,
        questions: safeJsonParse(exercise.questionsJson, []),
        score: latestSubmission.get(exercise.id)?.score ?? null,
        status: latestSubmission.get(exercise.id)?.status || 'Pending',
      })),
  });
});
app.patch('/api/learning/lessons/:lessonId', (req, res) => {
  const completed = req.body?.completed ? 1 : 0;
  db.prepare(`INSERT INTO lesson_progress (userId,lessonId,completed,completedAt) VALUES (?,?,?,?) ON CONFLICT(userId,lessonId) DO UPDATE SET completed=excluded.completed, completedAt=excluded.completedAt`).run(req.user.id, req.params.lessonId, completed, completed ? nowIso() : null);
  res.json({ completed: Boolean(completed) });
});
app.post('/api/learning/exercises/:exerciseId/submit', (req, res) => {
  const exercise = db.prepare('SELECT * FROM practical_exercises WHERE id = ?').get(req.params.exerciseId);
  if (!exercise) return res.status(404).json({ error: 'Exercise not found.' });
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const questions = safeJsonParse(exercise.questionsJson, []);
  const score = Math.round((answers.filter((a, i) => a === questions[i]?.answer).length / Math.max(questions.length, 1)) * exercise.maxScore);
  db.prepare('INSERT INTO exercise_submissions (id,exerciseId,userId,answersJson,score,status,submittedAt) VALUES (?,?,?,?,?,?,?)').run(makeId('sub'), exercise.id, req.user.id, JSON.stringify(answers), score, 'Completed', formatStamp());
  res.status(201).json({ score, status: 'Completed' });
});

app.get('/api/admin/users', requireRole('admin', 'teacher'), (req, res) => {
  const where = req.user.role === 'teacher' ? "WHERE role = 'student'" : '';
  res.json({ users: db.prepare(`SELECT id,name,email,role,cohort,department,avatarInitials,accountId,timezone,currency,status,joined,lastActive,createdAt,updatedAt FROM users ${where} ORDER BY name`).all() });
});
app.get('/api/admin/overview', requireRole('admin'), (_req, res) => res.json({ users: db.prepare('SELECT role, COUNT(*) AS count FROM users GROUP BY role').all(), workers: db.prepare('SELECT * FROM system_workers').all(), auditLogs: db.prepare('SELECT * FROM audit_logs ORDER BY timestamp DESC').all(), settings: db.prepare('SELECT * FROM platform_settings WHERE id = 1').get(), simulation: db.prepare('SELECT * FROM simulation_config WHERE id = 1').get() }));

app.use(express.static(clientBuildPath));
app.get('*', (req, res, next) => {
  if (!req.accepts('html') || req.path === '/api' || req.path.startsWith('/api/')) {
    return next();
  }
  return res.sendFile('index.html', { root: clientBuildPath }, (err) => {
    if (err) next(err);
  });
});

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use(errorHandler);

const server = app.listen(config.port, config.host, () => {
  console.log(`DM Sim Labs API listening on http://localhost:${config.port}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} is already in use. Stop the existing backend or change PORT in .env.`);
  } else {
    console.error('Backend failed to start:', err.message);
  }
  process.exitCode = 1;
});
