import crypto from 'node:crypto';

export function nowIso() {
  return new Date().toISOString();
}

export function formatStamp(date = new Date()) {
  return date.toISOString().slice(0, 16).replace('T', ' ');
}

export function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

export function makeId(prefix = 'id') {
  const short = crypto.randomBytes(4).toString('hex');
  return `${prefix}-${Date.now().toString(36)}-${short}`;
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts.map((p) => p[0]).join('').toUpperCase().slice(0, 2);
}

export function makeAccountId(role = 'student') {
  const tag = role.slice(0, 3).toUpperCase();
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `SIM-${tag}-${digits}`;
}

export function round2(val) {
  return Number((Number(val) || 0).toFixed(2));
}

export function safeJsonParse(raw, fallback = []) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function sanitizeUser(row) {
  if (!row) return null;
  const { passwordHash, ...safe } = row;
  return safe;
}

export function formatCampaignRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    group: row.campaignGroup || '',
    objective: row.objective,
    type: row.type,
    targetAudience: row.targetAudience || '',
    locations: safeJsonParse(row.locationsJson, []),
    keywords: safeJsonParse(row.keywordsJson, []),
    dailyBudget: Number(row.dailyBudget) || 0,
    totalBudget: Number(row.totalBudget) || 0,
    biddingStrategy: row.biddingStrategy || '',
    status: row.status,
    startDate: row.startDate || '',
    endDate: row.endDate || '',
    spent: round2(row.spent),
    impressions: Number(row.impressions) || 0,
    clicks: Number(row.clicks) || 0,
    ctr: round2(row.ctr),
    conversions: Number(row.conversions) || 0,
    cpa: round2(row.cpa),
    roas: round2(row.roas),
    optimizationScore: row.optimizationScore === null ? null : Number(row.optimizationScore),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function formatWalletResponse(walletRow) {
  const w = walletRow || {
    currencyLabel: 'Virtual Indian Rupees (INR)',
    totalFundsAdded: 0,
    totalExpenditure: 0,
    reservedForActiveCampaigns: 0,
    dailyBurnCap: 500,
  };
  const totalFundsAdded = round2(w.totalFundsAdded);
  const totalExpenditure = round2(w.totalExpenditure);
  const reservedForActiveCampaigns = round2(w.reservedForActiveCampaigns);
  const walletBalance = round2(totalFundsAdded - totalExpenditure);
  const availableBalance = round2(Math.max(0, walletBalance - reservedForActiveCampaigns));

  return {
    currencyLabel: w.currencyLabel,
    totalFundsAdded,
    totalExpenditure,
    reservedForActiveCampaigns,
    dailyBurnCap: round2(w.dailyBurnCap),
    walletBalance,
    availableBalance,
  };
}

export function computeCampaignTotals(campaigns) {
  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter((c) => c.status === 'Active').length;
  const totalImpressions = campaigns.reduce((sum, c) => sum + (Number(c.impressions) || 0), 0);
  const totalClicks = campaigns.reduce((sum, c) => sum + (Number(c.clicks) || 0), 0);
  const totalConversions = campaigns.reduce((sum, c) => sum + (Number(c.conversions) || 0), 0);
  const totalSpent = round2(campaigns.reduce((sum, c) => sum + (Number(c.spent) || 0), 0));
  const ctr = totalImpressions > 0 ? round2((totalClicks / totalImpressions) * 100) : 0;
  const avgCpa = totalConversions > 0 ? round2(totalSpent / totalConversions) : 0;

  return {
    totalCampaigns,
    activeCampaigns,
    totalImpressions,
    totalClicks,
    ctr,
    totalConversions,
    totalSpent,
    avgCpa,
  };
}

export function toCsv(headers, rows) {
  const escape = (val) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
    return s;
  };
  const lines = [headers.map((h) => escape(h.label)).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h.key])).join(','));
  }
  return lines.join('\r\n');
}
