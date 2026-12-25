// Pure calculation helpers for campaign totals (no random or synthetic metric generation)

export function computeCampaignTotals(campaigns) {
  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter((c) => c.status === 'Active').length;
  const totalImpressions = campaigns.reduce((sum, c) => sum + (c.impressions || 0), 0);
  const totalClicks = campaigns.reduce((sum, c) => sum + (c.clicks || 0), 0);
  const totalConversions = campaigns.reduce((sum, c) => sum + (c.conversions || 0), 0);
  const totalSpent = campaigns.reduce((sum, c) => sum + (c.spent || 0), 0);
  const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
  const avgCpa = totalConversions > 0 ? totalSpent / totalConversions : 0;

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
