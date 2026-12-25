import React, { useState, useMemo } from 'react';
import { Search, Plus, Sliders, TrendingUp, Eye, Users } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, StatCard } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { IndiaLocationFields, getIndianStateName } from '../../components/ui/IndiaLocationFields';
import { PerformanceAreaChart, BarComparisonChart } from '../../components/charts/Charts';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatNumber } from '../../utils/formatters';

export function KeywordPlannerPage() {
  const { addKeyword, campaigns, keywordPlannerIdeas } = useSimState();
  const { addToast } = useToast();
  const [seed, setSeed] = useState('');

  const filtered = useMemo(() => {
    if (!seed.trim()) return keywordPlannerIdeas;
    return keywordPlannerIdeas.filter((k) =>
      k.keyword.toLowerCase().includes(seed.toLowerCase())
    );
  }, [seed, keywordPlannerIdeas]);

  const addIdeaToCampaign = async (idea) => {
    const created = await addKeyword({
        keyword: idea.keyword,
        matchType: 'Phrase',
        campaign: campaigns[0]?.name || 'Q4 Cloud Suite — Search Capture',
        maxCpc: idea.highBid,
        qualityScore: 8,
        status: 'Active',
    });
    if (!created) return;
    addToast(`Added "${idea.keyword}" to your active Keywords list.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Keyword Planner"
        description="Discover high-intent keyword ideas, search volume ranges, and simulated CPC estimates."
      />
      <Card>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder="Filter keyword ideas (e.g. analytics, saas, ppc)..."
            className={`${inputClassName} pl-9`}
          />
        </div>
      </Card>
      <Card noPadding>
        <DataTable
          rows={filtered}
          columns={[
            { key: 'keyword', label: 'Keyword Idea', render: (r) => <span className="font-semibold text-slate-900">{r.keyword}</span> },
            { key: 'avgMonthlySearches', label: 'Avg. Monthly Searches', align: 'right' },
            { key: 'competition', label: 'Competition' },
            { key: 'lowBid', label: 'Top of Page Bid (Low)', align: 'right', render: (r) => formatCurrency(r.lowBid) },
            { key: 'highBid', label: 'Top of Page Bid (High)', align: 'right', render: (r) => formatCurrency(r.highBid) },
            {
              key: 'add',
              label: 'Action',
              align: 'right',
              render: (r) => (
                <Button size="sm" variant="secondary" icon={Plus} onClick={() => addIdeaToCampaign(r)}>
                  Add to Plan
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}

export function AudiencePlannerPage() {
  const { audiences, addAudience } = useSimState();
  const { addToast } = useToast();
  const [name, setName] = useState('');
  const [type, setType] = useState('In-Market');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = await addAudience({
        name: name.trim(),
        type,
        size: '—',
        status: 'Active',
    });
    if (!created) return;
    addToast(`Audience segment "${name.trim()}" created.`);
    setName('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audience Planner"
        description="Explore simulated audience reach and compose custom targeting segments."
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Create Audience Segment">
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Segment Name" required>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} placeholder="e.g. SaaS Founders (US/UK)" />
            </FormField>
            <FormField label="Segment Type">
              <select value={type} onChange={(e) => setType(e.target.value)} className={inputClassName}>
                <option>In-Market</option>
                <option>Affinity</option>
                <option>Remarketing</option>
                <option>Custom Segment</option>
              </select>
            </FormField>
            <Button type="submit" icon={Users} className="w-full">Build Segment</Button>
          </form>
        </Card>
        <Card className="lg:col-span-2" title="Estimated Segment Reach & Engagement">
          <BarComparisonChart
            data={audiences.map((a) => ({ name: a.name.slice(0, 18), ctr: a.ctr, convRate: a.convRate }))}
            xKey="name"
            bars={[
              { key: 'ctr', label: 'Est. CTR (%)', color: '#2563eb' },
              { key: 'convRate', label: 'Est. Conv Rate (%)', color: '#10b981' },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

export function BidSimulatorPage() {
  const [cpcBid, setCpcBid] = useState(0);
  const simData = [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bid Simulator"
        description="Model how different Max CPC bids impact weekly simulated clicks, conversions, and virtual cost."
      />
      <Card title="Adjust Max CPC Bid">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Sliders className="h-5 w-5 text-blue-600 shrink-0" />
          <input
            type="range"
            min="0"
            max="10"
            step="0.25"
            value={cpcBid}
            onChange={(e) => setCpcBid(Number(e.target.value))}
            className="flex-1 accent-blue-600"
          />
          <span className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-sm font-bold text-blue-700">
            {cpcBid > 0 ? `${formatCurrency(cpcBid)} Max CPC` : '—'}
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Est. Weekly Clicks" value="—" accent="blue" />
        <StatCard label="Est. Weekly Conversions" value="—" accent="emerald" />
        <StatCard label="Est. Weekly Virtual Spend" value="—" accent="amber" />
      </div>

      <Card title="Bid Elasticity Curve">
        <PerformanceAreaChart
          data={simData}
          xKey="bid"
          series={[
            { key: 'clicks', label: 'Projected Clicks', color: '#2563eb' },
            { key: 'conversions', label: 'Projected Conversions', color: '#10b981' },
          ]}
        />
      </Card>
    </div>
  );
}

export function ForecastingPage() {
  const [monthlyBudget, setMonthlyBudget] = useState(0);
  const forecastSeries = [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Forecasting"
        description="Project 6-month virtual spend efficiency and conversion volume before launching campaigns."
      />
      <Card title="Monthly Virtual Budget Scenario">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <TrendingUp className="h-5 w-5 text-blue-600 shrink-0" />
          <input
            type="range"
            min="0"
            max="10000"
            step="250"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(Number(e.target.value))}
            className="flex-1 accent-blue-600"
          />
          <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-bold text-white">
            {monthlyBudget > 0 ? `${formatCurrency(monthlyBudget)} / mo` : '—'}
          </span>
        </div>
      </Card>

      <Card title="6-Month Forecast">
        <PerformanceAreaChart
          data={forecastSeries}
          xKey="month"
          series={[
            { key: 'projectedRevenue', label: 'Projected Revenue (INR)', color: '#2563eb' },
            { key: 'projectedConversions', label: 'Projected Conversions', color: '#10b981' },
          ]}
        />
      </Card>
    </div>
  );
}

export function AdPreviewPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [country, setCountry] = useState('India');
  const [stateCode, setStateCode] = useState('TN');
  const [district, setDistrict] = useState('Chennai');
  const [device, setDevice] = useState('Desktop');
  const location = [country, getIndianStateName(stateCode), district].filter(Boolean).join(' • ');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ad Preview & Diagnosis"
        description="Test how your simulated search ads appear across locations and devices without generating impressions."
      />

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Test Search Query">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter a test search query..."
              className={inputClassName}
            />
          </FormField>
          <FormField label="Device Format">
            <select value={device} onChange={(e) => setDevice(e.target.value)} className={inputClassName}>
              <option>Desktop</option>
              <option>Mobile</option>
            </select>
          </FormField>
        </div>
        <div className="mt-4">
          <IndiaLocationFields
            country={country}
            onCountryChange={(value) => {
              setCountry(value);
              setStateCode('');
              setDistrict('');
            }}
            stateCode={stateCode}
            onStateChange={(value) => {
              setStateCode(value);
              setDistrict('');
            }}
            district={district}
            onDistrictChange={setDistrict}
          />
        </div>
      </Card>

      <Card title={`Simulated SERP Preview (${device} • ${location})`}>
        <div className={`mx-auto rounded-xl border border-slate-200 bg-slate-50 p-5 ${device === 'Mobile' ? 'max-w-sm' : 'max-w-2xl'}`}>
          <div className="mb-4 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700">
            <Eye className="h-4 w-4 text-blue-600" />
            <span>{searchTerm || 'Type a search query above to preview'}</span>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500">
              Sponsored • your-domain.example.com
            </p>
            <p className="text-base font-semibold text-blue-700">
              Your Primary Ad Headline | Secondary Headline
            </p>
            <p className="text-xs text-slate-600">
              Enter ad copy in the Advertisement Studio and test how search queries match here.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
