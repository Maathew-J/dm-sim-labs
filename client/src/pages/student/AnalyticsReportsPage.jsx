import React, { useState, useMemo } from 'react';
import { Download } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, StatCard } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/FormControls';
import {
  PerformanceAreaChart,
  BarComparisonChart,
  MultiLineChart,
} from '../../components/charts/Charts';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import {
  formatCompactNumber,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRoas,
} from '../../utils/formatters';

export function AnalyticsReportsPage({ mode = 'campaigns' }) {
  const { campaigns, ads, keywords, audiences, timeSeriesPerformance, locations } = useSimState();
  const { addToast } = useToast();

  const [dateRange, setDateRange] = useState('30d');
  const [selectedCampaign, setSelectedCampaign] = useState('All');

  const seriesSlice = useMemo(() => {
    if (dateRange === '7d') return timeSeriesPerformance.slice(-4);
    if (dateRange === '14d') return timeSeriesPerformance.slice(-6);
    return timeSeriesPerformance;
  }, [dateRange, timeSeriesPerformance]);

  const scaleFactor = useMemo(() => {
    if (selectedCampaign === 'All') return 1;
    return 0.42;
  }, [selectedCampaign]);

  const chartData = useMemo(() => {
    return seriesSlice.map((d) => ({
      ...d,
      impressions: Math.round(d.impressions * scaleFactor),
      clicks: Math.round(d.clicks * scaleFactor),
      conversions: Math.round(d.conversions * scaleFactor),
      spend: Number((d.spend * scaleFactor).toFixed(2)),
    }));
  }, [seriesSlice, scaleFactor]);

  const totals = useMemo(() => {
    const impressions = chartData.reduce((s, d) => s + d.impressions, 0);
    const clicks = chartData.reduce((s, d) => s + d.clicks, 0);
    const conversions = chartData.reduce((s, d) => s + d.conversions, 0);
    const spend = chartData.reduce((s, d) => s + d.spend, 0);
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
    const cpa = conversions > 0 ? spend / conversions : 0;
    const avgRoas = chartData.reduce((s, d) => s + d.roas, 0) / Math.max(1, chartData.length);
    return { impressions, clicks, conversions, spend, ctr, cpa, avgRoas };
  }, [chartData]);

  const titles = {
    campaigns: 'Campaign Performance Analytics',
    ads: 'Ad Creative Performance',
    keywords: 'Keyword Performance Analytics',
    audiences: 'Audience Performance Analytics',
    geographic: 'Geographic Performance Analytics',
    custom: 'Custom Report Builder',
  };

  const handleExport = () => {
    addToast(`Exported ${titles[mode]} (${dateRange}) as simulated CSV report.`, 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={titles[mode] || 'Analytics & Reports'}
        description="Interactive simulation metrics across Impressions, Clicks, CTR, Conversions, Spending, CPA, and ROAS."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="7d">Last 7 Days</option>
              <option value="14d">Last 14 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            <select
              value={selectedCampaign}
              onChange={(e) => setSelectedCampaign(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 max-w-[210px]"
            >
              <option value="All">All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <Button size="sm" variant="secondary" icon={Download} onClick={handleExport}>
              Export CSV
            </Button>
          </div>
        }
      />

      {/* 7 Required Analytics KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        <StatCard label="Impressions" value={chartData.length ? formatCompactNumber(totals.impressions) : '—'} accent="indigo" />
        <StatCard label="Clicks" value={chartData.length ? formatCompactNumber(totals.clicks) : '—'} accent="blue" />
        <StatCard label="CTR" value={chartData.length ? formatPercent(totals.ctr) : '—'} accent="slate" />
        <StatCard label="Conversions" value={chartData.length ? formatNumber(totals.conversions) : '—'} accent="emerald" />
        <StatCard label="Spending" value={chartData.length ? formatCurrency(totals.spend) : '—'} accent="amber" />
        <StatCard label="Avg. CPA" value={chartData.length ? formatCurrency(totals.cpa) : '—'} accent="slate" />
        <StatCard label="Avg. ROAS" value={chartData.length ? formatRoas(totals.avgRoas) : '—'} accent="emerald" />
      </div>

      {/* Interactive Recharts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Impressions & Clicks Trend" subtitle={`Filtered range: ${dateRange}`}>
          <PerformanceAreaChart
            data={chartData}
            xKey="date"
            series={[
              { key: 'impressions', label: 'Impressions', color: '#6366f1' },
              { key: 'clicks', label: 'Clicks', color: '#2563eb' },
            ]}
          />
        </Card>

        <Card title="Spending (INR) & Conversions" subtitle="Efficiency over time">
          <BarComparisonChart
            data={chartData}
            xKey="date"
            bars={[
              { key: 'spend', label: 'Spend (INR)', color: '#0f172a' },
              { key: 'conversions', label: 'Conversions', color: '#10b981' },
            ]}
          />
        </Card>
      </div>

      <Card title="CTR (%), CPA (INR), & ROAS (x) Trajectory">
        <MultiLineChart
          data={chartData}
          xKey="date"
          lines={[
            { key: 'ctr', label: 'CTR (%)', color: '#2563eb' },
            { key: 'cpa', label: 'CPA (INR)', color: '#f59e0b' },
            { key: 'roas', label: 'ROAS (x)', color: '#10b981' },
          ]}
        />
      </Card>

      {/* Mode-specific Detailed Breakdown Table */}
      <Card
        title={
          mode === 'ads'
            ? 'Ad Performance Breakdown'
            : mode === 'keywords'
            ? 'Keyword Performance Breakdown'
            : mode === 'audiences'
            ? 'Audience Performance Breakdown'
            : mode === 'geographic'
            ? 'Geographic Performance Breakdown'
            : 'Campaign Performance Table'
        }
        noPadding
      >
        {mode === 'ads' && (
          <DataTable
            rows={ads}
            columns={[
              { key: 'name', label: 'Ad Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
              { key: 'type', label: 'Format' },
              { key: 'impressions', label: 'Impr.', align: 'right', render: (r) => formatNumber(r.impressions) },
              { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
              { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
              { key: 'conversions', label: 'Conv.', align: 'right' },
            ]}
          />
        )}

        {mode === 'keywords' && (
          <DataTable
            rows={keywords}
            columns={[
              { key: 'keyword', label: 'Keyword', render: (r) => <span className="font-semibold text-slate-900">{r.keyword}</span> },
              { key: 'matchType', label: 'Match' },
              { key: 'qualityScore', label: 'QS', align: 'right' },
              { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
              { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
              { key: 'conversions', label: 'Conv.', align: 'right' },
            ]}
          />
        )}

        {mode === 'audiences' && (
          <DataTable
            rows={audiences}
            columns={[
              { key: 'name', label: 'Audience', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
              { key: 'type', label: 'Type' },
              { key: 'size', label: 'Reach', align: 'right' },
              { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
              { key: 'convRate', label: 'Conv. Rate', align: 'right', render: (r) => formatPercent(r.convRate) },
            ]}
          />
        )}

        {mode === 'geographic' && (
          <DataTable
            rows={locations}
            columns={[
              { key: 'region', label: 'Region', render: (r) => <span className="font-semibold text-slate-900">{r.region}</span> },
              { key: 'impressions', label: 'Impr.', align: 'right', render: (r) => formatNumber(r.impressions) },
              { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
              { key: 'cost', label: 'Spend', align: 'right', render: (r) => formatCurrency(r.cost) },
              { key: 'conversions', label: 'Conv.', align: 'right' },
              { key: 'roas', label: 'ROAS', align: 'right', render: (r) => formatRoas(r.roas) },
            ]}
          />
        )}

        {(mode === 'campaigns' || mode === 'custom') && (
          <DataTable
            rows={
              selectedCampaign === 'All'
                ? campaigns
                : campaigns.filter((c) => c.name === selectedCampaign)
            }
            columns={[
              { key: 'name', label: 'Campaign', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
              { key: 'type', label: 'Type' },
              { key: 'impressions', label: 'Impr.', align: 'right', render: (r) => formatNumber(r.impressions) },
              { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
              { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
              { key: 'spent', label: 'Spend', align: 'right', render: (r) => formatCurrency(r.spent) },
              { key: 'cpa', label: 'CPA', align: 'right', render: (r) => formatCurrency(r.cpa) },
              { key: 'roas', label: 'ROAS', align: 'right', render: (r) => formatRoas(r.roas) },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
