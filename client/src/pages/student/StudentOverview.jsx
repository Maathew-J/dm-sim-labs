import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Megaphone,
  Activity,
  Eye,
  MousePointerClick,
  Percent,
  Target,
  Wallet,
  Play,
  Plus,
  Sparkles,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { Card, StatCard } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/FormControls';
import { PerformanceAreaChart } from '../../components/charts/Charts';
import { CampaignWizardModal } from './CampaignWizardModal';
import { useAuth } from '../../hooks/useAuth';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatCompactNumber, formatCurrency, formatPercent } from '../../utils/formatters';

export function StudentOverview() {
  const { user } = useAuth();
  const {
    campaigns,
    campaignTotals,
    wallet,
    walletBalance,
    transactions,
    notifications,
    markNotificationRead,
    changeHistory,
    timeSeriesPerformance,
    runSimulationStep,
    simulationRunning,
    dataLoading,
  } = useSimState();
  const navigate = useNavigate();

  const [wizardOpen, setWizardOpen] = useState(false);

  const hasCampaigns = campaignTotals.totalCampaigns > 0;
  const hasSimMetrics =
    campaignTotals.totalImpressions > 0 ||
    campaignTotals.totalClicks > 0 ||
    campaignTotals.totalConversions > 0;
  const hasWalletData = wallet.totalFundsAdded > 0 || transactions.length > 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 border border-blue-400/30 px-3 py-1 text-xs font-semibold text-blue-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              {user?.cohort ? `Simulation Workspace • ${user.cohort}` : 'Simulation Workspace'}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight">
              Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </h1>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Monitor your simulated ad auctions, optimize active keyword bids, and track your
              virtual wallet ROAS across all learning labs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              icon={Play}
              onClick={runSimulationStep}
              disabled={simulationRunning || dataLoading}
              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
            >
              {dataLoading ? 'Loading…' : simulationRunning ? 'Running Simulation…' : 'Run Simulation Tick'}
            </Button>
            <Button icon={Plus} onClick={() => setWizardOpen(true)}>
              Create Campaign
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Grid (All required metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Campaigns"
          value={hasCampaigns ? campaignTotals.totalCampaigns : '—'}
          subtext={hasCampaigns ? `${campaignTotals.activeCampaigns} currently active` : 'No campaigns yet'}
          icon={Megaphone}
          accent="blue"
          onClick={() => navigate('/student/campaigns')}
        />
        <StatCard
          label="Active Campaigns"
          value={hasCampaigns ? campaignTotals.activeCampaigns : '—'}
          subtext={hasCampaigns ? 'Participating in auctions' : 'No active campaigns'}
          icon={Activity}
          accent="emerald"
          onClick={() => navigate('/student/campaigns')}
        />
        <StatCard
          label="Total Impressions"
          value={hasSimMetrics ? formatCompactNumber(campaignTotals.totalImpressions) : '—'}
          subtext={hasSimMetrics ? 'Simulated ad views' : 'No simulation data'}
          icon={Eye}
          accent="indigo"
        />
        <StatCard
          label="Total Clicks"
          value={hasSimMetrics ? formatCompactNumber(campaignTotals.totalClicks) : '—'}
          subtext={hasSimMetrics ? 'Simulated ad interactions' : 'No simulation data'}
          icon={MousePointerClick}
          accent="blue"
        />
        <StatCard
          label="Average CTR"
          value={hasSimMetrics ? formatPercent(campaignTotals.ctr) : '—'}
          subtext={hasSimMetrics ? 'Across active channels' : 'No simulation data'}
          icon={Percent}
          accent="slate"
        />
        <StatCard
          label="Conversions"
          value={hasSimMetrics ? campaignTotals.totalConversions.toLocaleString() : '—'}
          subtext={hasSimMetrics ? `Avg CPA ${formatCurrency(campaignTotals.avgCpa)}` : 'No conversion data'}
          icon={Target}
          accent="emerald"
          onClick={() => navigate('/student/goals/conversions')}
        />
        <StatCard
          label="Virtual Wallet Balance"
          value={hasWalletData ? formatCurrency(walletBalance) : '—'}
          subtext="Virtual credits (no real money)"
          icon={Wallet}
          accent="amber"
          onClick={() => navigate('/student/billing/wallet')}
        />
        <StatCard
          label="Simulation Status"
          value={campaignTotals.activeCampaigns > 0 ? 'Active' : '—'}
          subtext={
            campaignTotals.activeCampaigns > 0
              ? 'Ready for simulation'
              : 'No active simulations'
          }
          icon={Clock}
          accent="blue"
          onClick={() => navigate('/student/history/simulations')}
        />
      </div>

      {/* Main Performance Chart + Simulation Status / Recommendations */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card
          className="xl:col-span-2"
          title="Campaign Performance Overview"
          subtitle="Simulated impressions, clicks, and conversion momentum over time"
          action={
            <Button
              size="sm"
              variant="secondary"
              icon={ArrowUpRight}
              onClick={() => navigate('/student/analytics/campaigns')}
            >
              Full Analytics
            </Button>
          }
        >
          <PerformanceAreaChart
            data={timeSeriesPerformance}
            xKey="date"
            height={300}
            series={[
              { key: 'clicks', label: 'Clicks', color: '#2563eb' },
              { key: 'conversions', label: 'Conversions', color: '#10b981' },
            ]}
          />
        </Card>

        <Card
          title="Notifications & Recommendations"
          subtitle="Actionable insights from your simulation"
          action={
            <button
              type="button"
              onClick={() => navigate('/student/settings/notifications')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
            >
              View all
            </button>
          }
        >
          <div className="space-y-3">
            {notifications.slice(0, 4).map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  markNotificationRead(item.id);
                  if (item.actionPath) navigate(item.actionPath);
                }}
                className={`rounded-xl border p-3 transition-colors cursor-pointer ${item.read
                  ? 'border-slate-100 bg-slate-50/60 hover:bg-slate-100/80'
                  : 'border-blue-100 bg-blue-50/50 hover:bg-blue-50'
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                    <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                  </div>
                  {!item.read && <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0 mt-1" />}
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.message}</p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{item.time}</span>
                  <span className="font-semibold text-blue-600">{item.actionLabel} →</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Top Campaigns + Recent Campaign Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card
          className="xl:col-span-2"
          title="Active & Recent Campaigns"
          subtitle="Quick snapshot of your simulation portfolio"
          noPadding
          action={
            <Button size="sm" variant="secondary" onClick={() => navigate('/student/campaigns')}>
              Manage Campaigns
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Clicks</th>
                  <th className="px-4 py-3 text-right">CTR</th>
                  <th className="px-4 py-3 text-right">Spent (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {campaigns.slice(0, 5).map((cmp) => (
                  <tr
                    key={cmp.id}
                    onClick={() => navigate('/student/campaigns')}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">{cmp.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{cmp.type}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={cmp.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">
                      {cmp.clicks.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatPercent(cmp.ctr)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(cmp.spent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card
          title="Recent Campaign Activity"
          subtitle="Latest edits and auction adjustments"
          action={
            <button
              type="button"
              onClick={() => navigate('/student/history/changes')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
            >
              Change log
            </button>
          }
        >
          <div className="space-y-3.5">
            {changeHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 px-4 text-center">
                <p className="text-xs font-semibold text-slate-700">No recent activity</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Campaign edits and status changes will appear here.
                </p>
              </div>
            ) : (
              changeHistory.slice(0, 5).map((entry) => (
                <div key={entry.id} className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{entry.entity}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{entry.change}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{entry.timestamp}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <CampaignWizardModal isOpen={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
}
