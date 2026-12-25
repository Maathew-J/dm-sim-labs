import { db, runInTransaction } from '../db/database.js';
import {
  formatCampaignRow,
  formatStamp,
  formatWalletResponse,
  makeId,
  nowIso,
  round2,
  todayDate,
} from '../utils/helpers.js';

function stableFactor(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return 0.9 + ((hash >>> 0) % 201) / 1000;
}

function average(values, fallback = 0) {
  const available = values.filter((value) => Number.isFinite(value) && value > 0);
  return available.length
    ? available.reduce((sum, value) => sum + value, 0) / available.length
    : fallback;
}

function campaignCtrBase(type) {
  if (type === 'Search') return 0.032;
  if (type === 'Shopping') return 0.038;
  if (type === 'Display') return 0.014;
  if (type === 'Video') return 0.009;
  return 0.02;
}

function refreshRunData(userId, run) {
  const { results, ...runSummary } = run;
  return {
    run: runSummary,
    results,
    campaigns: db.prepare('SELECT * FROM campaigns WHERE userId = ? ORDER BY createdAt DESC')
      .all(userId).map(formatCampaignRow),
    wallet: formatWalletResponse(db.prepare('SELECT * FROM wallets WHERE userId = ?').get(userId)),
    transactions: db.prepare('SELECT * FROM transactions WHERE userId = ? ORDER BY date DESC LIMIT 100').all(userId),
    timeSeries: db.prepare('SELECT date, impressions, clicks, ctr, conversions, spend, cpa, roas FROM time_series_metrics WHERE userId = ? ORDER BY date').all(userId),
    ads: db.prepare('SELECT * FROM ads WHERE userId = ? ORDER BY createdAt DESC').all(userId),
    keywords: db.prepare('SELECT * FROM keywords WHERE userId = ? ORDER BY createdAt DESC').all(userId),
    adGroups: db.prepare('SELECT * FROM ad_groups WHERE userId = ? ORDER BY createdAt DESC').all(userId),
    conversionActions: db.prepare('SELECT * FROM conversion_actions WHERE userId = ? ORDER BY createdAt DESC').all(userId),
    changeHistory: db.prepare('SELECT * FROM change_history WHERE userId = ? ORDER BY timestamp DESC LIMIT 100').all(userId),
  };
}

export function runSimulationTick(userId) {
  const completedAt = new Date();
  const runAt = formatStamp(completedAt);
  const date = todayDate();

  const run = runInTransaction(() => {
    const wallet = db.prepare('SELECT * FROM wallets WHERE userId = ?').get(userId);
    if (!wallet) {
      const error = new Error('Your virtual wallet is not set up yet. Ask your instructor to provision credits.');
      error.status = 409;
      throw error;
    }

    const config = db.prepare('SELECT * FROM simulation_config WHERE id = 1').get()
      || { marketVolatility: 1, baseConversionRate: 4, qualityScoreWeight: 0.65 };
    const campaigns = db.prepare(`
      SELECT * FROM campaigns
      WHERE userId = ? AND status = 'Active' AND dailyBudget > 0 AND totalBudget > spent
      ORDER BY createdAt, id
    `).all(userId);
    if (!campaigns.length) {
      const error = new Error('No eligible active campaigns. Activate a campaign with a positive daily and total budget first.');
      error.status = 409;
      throw error;
    }

    const tickCount = db.prepare(`
      SELECT COUNT(*) AS count FROM simulation_runs WHERE userId = ?
    `).get(userId).count;
    const runId = makeId('sim');
    const resultRows = [];
    let walletBalance = Number(wallet.totalFundsAdded)
      - Number(wallet.totalExpenditure)
      - Number(wallet.reservedForActiveCampaigns);
    const dailyAccountSpend = db.prepare(`
      SELECT COALESCE(SUM(virtualSpend), 0) AS amount
      FROM simulation_campaign_results WHERE userId = ? AND substr(runAt, 1, 10) = ?
    `).get(userId, date).amount;
    let accountDailyRemaining = Math.max(0, Number(wallet.dailyBurnCap) - Number(dailyAccountSpend));
    let totalSpend = 0;
    let totalImpressions = 0;
    let totalClicks = 0;
    let totalConversions = 0;
    const conversionActions = db.prepare(`
      SELECT id, value FROM conversion_actions
      WHERE userId = ? AND status = 'Active'
      ORDER BY createdAt, id
    `).all(userId);
    const conversionValue = average(conversionActions.map((action) => Number(action.value)));

    for (const campaign of campaigns) {
      const ads = db.prepare(`
        SELECT * FROM ads WHERE userId = ? AND campaignId = ? AND status = 'Active'
        ORDER BY createdAt, id
      `).all(userId, campaign.id);
      if (!ads.length) continue;

      const keywords = db.prepare(`
        SELECT * FROM keywords WHERE userId = ? AND campaignId = ? AND status = 'Active'
        ORDER BY createdAt, id
      `).all(userId, campaign.id);
      const adGroups = db.prepare(`
        SELECT * FROM ad_groups WHERE userId = ? AND campaignId = ? AND status = 'Active'
        ORDER BY createdAt, id
      `).all(userId, campaign.id);
      const campaignDailySpent = db.prepare(`
        SELECT COALESCE(SUM(virtualSpend), 0) AS amount
        FROM simulation_campaign_results WHERE campaignId = ? AND substr(runAt, 1, 10) = ?
      `).get(campaign.id, date).amount;
      const remainingCampaignDaily = Math.max(0, Number(campaign.dailyBudget) - Number(campaignDailySpent));
      const remainingLifetime = Math.max(0, Number(campaign.totalBudget) - Number(campaign.spent));
      const spendLimit = Math.min(
        remainingCampaignDaily,
        remainingLifetime,
        walletBalance,
        accountDailyRemaining,
      );
      if (spendLimit <= 0) continue;

      const qualityScore = average(keywords.map((keyword) => Number(keyword.qualityScore)), 7);
      const maxCpc = average(
        keywords.map((keyword) => Number(keyword.maxCpc)),
        average(adGroups.map((group) => Number(group.defaultBid)), 2.5),
      );
      const variation = stableFactor(`${campaign.id}:${tickCount + 1}`);
      const marketCpc = round2(Math.max(0.5, Math.min(50, maxCpc * Number(config.marketVolatility || 1))));
      const qualityFactor = 1 + ((qualityScore - 7) / 10) * Number(config.qualityScoreWeight || 0.65);
      const ctr = Math.min(0.12, Math.max(0.003, campaignCtrBase(campaign.type) * qualityFactor * variation));
      const conversionRate = Math.min(0.2, Math.max(0, (Number(config.baseConversionRate) / 100) * (0.9 + qualityScore / 70) * variation));
      let impressions = Math.max(250, Math.min(5000, Math.round(Number(campaign.dailyBudget) * 8)));
      let clicks = Math.round(impressions * ctr);
      let spend = round2(clicks * marketCpc);

      if (spend > spendLimit) {
        clicks = Math.min(clicks, Math.floor(spendLimit / marketCpc));
        spend = round2(clicks * marketCpc);
        if (clicks > 0) impressions = Math.max(clicks, Math.round(clicks / ctr));
      }
      if (!impressions && !clicks) continue;

      const conversions = clicks > 0 ? Math.min(clicks, Math.round(clicks * conversionRate)) : 0;
      const campaignRoas = spend > 0 ? round2((conversions * conversionValue) / spend) : 0;
      const ctrPercent = impressions > 0 ? round2((clicks / impressions) * 100) : 0;
      const conversionRatePercent = clicks > 0 ? round2((conversions / clicks) * 100) : 0;

      db.prepare(`
        UPDATE campaigns SET
          spent = spent + ?, impressions = impressions + ?, clicks = clicks + ?,
          conversions = conversions + ?,
          ctr = CASE WHEN impressions + ? > 0 THEN ROUND(((clicks + ?) * 100.0) / (impressions + ?), 2) ELSE 0 END,
          cpa = CASE WHEN conversions + ? > 0 THEN ROUND((spent + ?) / (conversions + ?), 2) ELSE 0 END,
          roas = CASE WHEN spent + ? > 0 THEN ROUND((roas * spent + ?) / (spent + ?), 2) ELSE 0 END,
          updatedAt = ?
        WHERE id = ? AND userId = ?
      `).run(
        spend, impressions, clicks, conversions,
        impressions, clicks, impressions,
        conversions, spend, conversions,
        spend, campaignRoas * spend, spend,
        nowIso(), campaign.id, userId,
      );

      const splitMetrics = (rows, table) => {
        if (!rows.length) return;
        const baseImpressions = Math.floor(impressions / rows.length);
        const baseClicks = Math.floor(clicks / rows.length);
        const baseConversions = Math.floor(conversions / rows.length);
        rows.forEach((row, index) => {
          const rowImpressions = baseImpressions + (index < impressions % rows.length ? 1 : 0);
          const rowClicks = baseClicks + (index < clicks % rows.length ? 1 : 0);
          const rowConversions = baseConversions + (index < conversions % rows.length ? 1 : 0);
          db.prepare(`
            UPDATE ${table} SET impressions = impressions + ?, clicks = clicks + ?,
              conversions = conversions + ?,
              ctr = CASE WHEN impressions + ? > 0 THEN ROUND(((clicks + ?) * 100.0) / (impressions + ?), 2) ELSE 0 END
            WHERE id = ? AND userId = ?
          `).run(rowImpressions, rowClicks, rowConversions, rowImpressions, rowClicks, rowImpressions, row.id, userId);
        });
      };
      splitMetrics(ads, 'ads');
      splitMetrics(keywords, 'keywords');
      splitMetrics(adGroups, 'ad_groups');

      const result = {
        id: makeId('simcamp'),
        runId,
        userId,
        campaignId: campaign.id,
        runAt,
        impressions,
        clicks,
        conversions,
        virtualSpend: spend,
        ctr: ctrPercent,
        avgCpc: clicks > 0 ? round2(spend / clicks) : 0,
        conversionRate: conversionRatePercent,
        roas: campaignRoas,
      };
      resultRows.push({ ...result, campaignName: campaign.name });
      totalSpend += spend;
      totalImpressions += impressions;
      totalClicks += clicks;
      totalConversions += conversions;
      walletBalance -= spend;
      accountDailyRemaining -= spend;
    }

    if (!resultRows.length) {
      const error = new Error('No active campaign has an active ad and available virtual budget. Check campaign, ad, and wallet status.');
      error.status = 409;
      throw error;
    }

    const completedRun = {
      id: runId,
      userId,
      runAt,
      engineVersion: 'DM-Auction v1.0',
      activeCampaigns: resultRows.length,
      impressionsSimulated: totalImpressions,
      clicksSimulated: totalClicks,
      conversionsSimulated: totalConversions,
      virtualSpend: round2(totalSpend),
      status: 'Completed',
    };
    db.prepare(`
      INSERT INTO simulation_runs
        (id, userId, runAt, engineVersion, activeCampaigns, impressionsSimulated, clicksSimulated, conversionsSimulated, virtualSpend, status)
      VALUES (@id, @userId, @runAt, @engineVersion, @activeCampaigns, @impressionsSimulated, @clicksSimulated, @conversionsSimulated, @virtualSpend, @status)
    `).run(completedRun);

    const insertCampaignResult = db.prepare(`
      INSERT INTO simulation_campaign_results
        (id, runId, userId, campaignId, runAt, impressions, clicks, conversions, virtualSpend, ctr, avgCpc, conversionRate, roas)
      VALUES (@id, @runId, @userId, @campaignId, @runAt, @impressions, @clicks, @conversions, @virtualSpend, @ctr, @avgCpc, @conversionRate, @roas)
    `);
    for (const { campaignName: _campaignName, ...result } of resultRows) {
      insertCampaignResult.run(result);
    }

    if (conversionActions.length && totalConversions > 0) {
      const updateConversionAction = db.prepare(`
        UPDATE conversion_actions SET conversions30d = conversions30d + ?
        WHERE id = ? AND userId = ?
      `);
      const baseConversions = Math.floor(totalConversions / conversionActions.length);
      conversionActions.forEach((action, index) => {
        const actionConversions = baseConversions + (index < totalConversions % conversionActions.length ? 1 : 0);
        if (actionConversions > 0) updateConversionAction.run(actionConversions, action.id, userId);
      });
    }

    const refreshedWallet = db.prepare('SELECT * FROM wallets WHERE userId = ?').get(userId);
    const expenditure = round2(Number(refreshedWallet.totalExpenditure) + totalSpend);
    db.prepare('UPDATE wallets SET totalExpenditure = ?, updatedAt = ? WHERE userId = ?')
      .run(expenditure, nowIso(), userId);
    const balanceAfter = round2(Number(refreshedWallet.totalFundsAdded) - expenditure);
    db.prepare(`
      INSERT INTO transactions (id, userId, date, type, description, amount, balanceAfter, status, createdAt)
      VALUES (?, ?, ?, 'Simulation Spend', ?, ?, ?, 'Completed', ?)
    `).run(
      makeId('tx'),
      userId,
      runAt,
      `Simulation tick ${runId}`,
      -round2(totalSpend),
      balanceAfter,
      nowIso(),
    );

    const previousDay = db.prepare(`
      SELECT * FROM time_series_metrics WHERE userId = ? AND date = ?
    `).get(userId, date);
    const combinedImpressions = Number(previousDay?.impressions || 0) + totalImpressions;
    const combinedClicks = Number(previousDay?.clicks || 0) + totalClicks;
    const combinedConversions = Number(previousDay?.conversions || 0) + totalConversions;
    const combinedSpend = round2(Number(previousDay?.spend || 0) + totalSpend);
    const combinedRevenue = Number(previousDay?.roas || 0) * Number(previousDay?.spend || 0)
      + resultRows.reduce((sum, result) => sum + result.roas * result.virtualSpend, 0);
    const seriesValues = {
      impressions: combinedImpressions,
      clicks: combinedClicks,
      ctr: combinedImpressions > 0 ? round2((combinedClicks / combinedImpressions) * 100) : 0,
      conversions: combinedConversions,
      spend: combinedSpend,
      cpa: combinedConversions > 0 ? round2(combinedSpend / combinedConversions) : 0,
      roas: combinedSpend > 0 ? round2(combinedRevenue / combinedSpend) : 0,
    };
    if (previousDay) {
      db.prepare(`
        UPDATE time_series_metrics SET impressions = ?, clicks = ?, ctr = ?, conversions = ?, spend = ?, cpa = ?, roas = ?
        WHERE id = ?
      `).run(...Object.values(seriesValues), previousDay.id);
    } else {
      db.prepare(`
        INSERT INTO time_series_metrics (id, userId, date, impressions, clicks, ctr, conversions, spend, cpa, roas)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(makeId('ts'), userId, date, ...Object.values(seriesValues));
    }

    db.prepare(`
      INSERT INTO change_history (id, userId, timestamp, user, entity, change, category)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      makeId('chg'),
      userId,
      runAt,
      'Simulation Engine',
      'Active Campaigns',
      `Generated ${totalImpressions} impressions, ${totalClicks} clicks, ${totalConversions} conversions, and ₹${round2(totalSpend).toFixed(2)} virtual spend.`,
      'Simulation',
    );

    return {
      ...completedRun,
      results: resultRows,
      conversionValue,
      totalCtr: totalImpressions > 0 ? round2((totalClicks / totalImpressions) * 100) : 0,
      avgCpc: totalClicks > 0 ? round2(totalSpend / totalClicks) : 0,
      conversionRate: totalClicks > 0 ? round2((totalConversions / totalClicks) * 100) : 0,
      totalRoas: totalSpend > 0 ? round2(resultRows.reduce((sum, result) => sum + result.roas * result.virtualSpend, 0) / totalSpend) : 0,
    };
  });

  return refreshRunData(userId, run);
}
