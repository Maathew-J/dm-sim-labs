import React, { useState } from 'react';
import { Plus, Ban, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { BarComparisonChart, DonutChart } from '../../components/charts/Charts';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatNumber, formatPercent, formatRoas } from '../../utils/formatters';

export function KeywordsPage() {
  const { keywords, addKeyword, campaigns } = useSimState();
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [kwText, setKwText] = useState('');
  const [matchType, setMatchType] = useState('Exact');
  const [maxCpc, setMaxCpc] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!kwText.trim()) return;
    const created = await addKeyword({
        keyword: kwText.trim(),
        matchType,
        campaign: campaigns[0]?.name || '—',
        maxCpc: Number(maxCpc) || 0,
        status: 'Active',
    });
    if (!created) return;
    addToast(`Added keyword "${kwText.trim()}" (${matchType}).`);
    setKwText('');
    setMaxCpc('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Keywords"
        description="Manage search keywords, match types, Quality Scores, and Max CPC bids."
        actions={<Button icon={Plus} onClick={() => setModalOpen(true)}>Add Keyword</Button>}
      />
      <Card noPadding>
        <DataTable
          rows={keywords}
          columns={[
            { key: 'keyword', label: 'Keyword', render: (r) => <span className="font-semibold text-slate-900">{r.keyword}</span> },
            { key: 'matchType', label: 'Match Type' },
            { key: 'qualityScore', label: 'Quality Score', align: 'right', render: (r) => <span className="font-bold text-blue-700">{typeof r.qualityScore === 'number' ? `${r.qualityScore}/10` : '—'}</span> },
            { key: 'maxCpc', label: 'Max CPC', align: 'right', render: (r) => formatCurrency(r.maxCpc) },
            { key: 'impressions', label: 'Impr.', align: 'right', render: (r) => formatNumber(r.impressions) },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
            { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Keyword" size="sm">
        <form onSubmit={handleAdd} className="space-y-4">
          <FormField label="Keyword Phrase" required>
            <input type="text" value={kwText} onChange={(e) => setKwText(e.target.value)} className={inputClassName} placeholder="e.g. b2b automation tool" />
          </FormField>
          <FormField label="Match Type">
            <select value={matchType} onChange={(e) => setMatchType(e.target.value)} className={inputClassName}>
              <option>Exact</option>
              <option>Phrase</option>
              <option>Broad</option>
            </select>
          </FormField>
          <FormField label="Max CPC Bid (INR)">
            <input type="number" step="0.1" value={maxCpc} onChange={(e) => setMaxCpc(e.target.value)} className={inputClassName} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Keyword</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function NegativeKeywordsPage() {
  const { negativeKeywords, addNegativeKeyword } = useSimState();
  const { addToast } = useToast();
  const [term, setTerm] = useState('');
  const [matchType, setMatchType] = useState('Phrase');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!term.trim()) return;
    const created = await addNegativeKeyword({
        term: term.trim(),
        matchType,
        level: 'Campaign',
        appliedTo: '—',
        addedOn: new Date().toISOString().slice(0, 10),
    });
    if (!created) return;
    addToast(`Excluded negative keyword "${term.trim()}".`);
    setTerm('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Negative Keywords"
        description="Prevent wasted virtual spend by excluding irrelevant search queries."
      />
      <Card title="Add Negative Keyword">
        <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <FormField label="Excluded Term">
              <input type="text" value={term} onChange={(e) => setTerm(e.target.value)} className={inputClassName} placeholder="e.g. free template pdf" />
            </FormField>
          </div>
          <div className="w-40">
            <FormField label="Match Type">
              <select value={matchType} onChange={(e) => setMatchType(e.target.value)} className={inputClassName}>
                <option>Phrase</option>
                <option>Exact</option>
                <option>Broad</option>
              </select>
            </FormField>
          </div>
          <Button type="submit" icon={Ban}>Add Exclusion</Button>
        </form>
      </Card>
      <Card noPadding>
        <DataTable
          rows={negativeKeywords}
          columns={[
            { key: 'term', label: 'Negative Term', render: (r) => <span className="font-semibold text-slate-900">{r.term}</span> },
            { key: 'matchType', label: 'Match Type' },
            { key: 'level', label: 'Level' },
            { key: 'appliedTo', label: 'Applied To' },
            { key: 'addedOn', label: 'Added On' },
          ]}
        />
      </Card>
    </div>
  );
}

export function SearchTermsPage() {
  const { searchTerms, addKeyword, addNegativeKeyword, updateSearchTerm, removeSearchTerm, campaigns } = useSimState();
  const { addToast } = useToast();

  const promoteTerm = async (row) => {
    const keyword = await addKeyword({
        keyword: row.query,
        matchType: 'Exact',
        campaign: campaigns[0]?.name || '—',
        maxCpc: 0,
        status: 'Active',
    });
    if (!keyword) return;
    const updated = await updateSearchTerm(row.id, { status: 'Added' });
    if (!updated) return;
    addToast(`Added "${row.query}" as Exact Match keyword.`);
  };

  const excludeTerm = async (row) => {
    const exclusion = await addNegativeKeyword({
        term: row.query,
        matchType: 'Exact',
        level: 'Campaign',
        appliedTo: campaigns[0]?.name || '—',
        addedOn: new Date().toISOString().slice(0, 10),
    });
    if (!exclusion) return;
    const removed = await removeSearchTerm(row.id);
    if (!removed) return;
    addToast(`Excluded "${row.query}" as Negative Keyword.`, 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Search Terms Report"
        description="Inspect actual simulated user queries that triggered your ads and promote or exclude them."
      />
      <Card noPadding>
        <DataTable
          rows={searchTerms}
          columns={[
            { key: 'query', label: 'Search Query', render: (r) => <span className="font-semibold text-slate-900">{r.query}</span> },
            { key: 'matchedKeyword', label: 'Matched Keyword' },
            { key: 'clicks', label: 'Clicks', align: 'right' },
            { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
            { key: 'conversions', label: 'Conv.', align: 'right' },
            { key: 'cost', label: 'Cost', align: 'right', render: (r) => formatCurrency(r.cost) },
            { key: 'status', label: 'Recommendation', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (r) => (
                <div className="inline-flex gap-1.5">
                  <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => promoteTerm(r)}>
                    Add
                  </Button>
                  <Button size="sm" variant="secondary" icon={Ban} onClick={() => excludeTerm(r)}>
                    Exclude
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}

export function AudiencesPage() {
  const { audiences } = useSimState();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Audiences"
        description="Active remarketing lists, in-market buyers, and custom intent segments."
      />
      <Card noPadding>
        <DataTable
          rows={audiences}
          columns={[
            { key: 'name', label: 'Audience Segment', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'type', label: 'Category' },
            { key: 'size', label: 'Est. Size', align: 'right' },
            { key: 'ctr', label: 'Avg. CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
            { key: 'convRate', label: 'Conv. Rate', align: 'right', render: (r) => formatPercent(r.convRate) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </div>
  );
}

export function DemographicsPage() {
  const { demographics } = useSimState();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Demographics"
        description="Age bracket impression share and simulated conversion efficiency."
      />
      <Card title="Conversions & Clicks by Age Group">
        <BarComparisonChart
          data={demographics}
          xKey="group"
          bars={[
            { key: 'clicks', label: 'Clicks', color: '#2563eb' },
            { key: 'conversions', label: 'Conversions', color: '#10b981' },
          ]}
        />
      </Card>
      <Card noPadding>
        <DataTable
          rows={demographics}
          columns={[
            { key: 'group', label: 'Age Bracket', render: (r) => <span className="font-semibold">{r.group}</span> },
            { key: 'share', label: 'Traffic Share', align: 'right', render: (r) => `${r.share}%` },
            { key: 'impressions', label: 'Impressions', align: 'right', render: (r) => formatNumber(r.impressions) },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
            { key: 'conversions', label: 'Conversions', align: 'right' },
          ]}
        />
      </Card>
    </div>
  );
}

export function LocationsPage() {
  const { locations } = useSimState();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Locations & Geo Bid Adjustments"
        description="Regional simulation performance and bid modifier settings."
      />
      <Card noPadding>
        <DataTable
          rows={locations}
          columns={[
            { key: 'region', label: 'Region', render: (r) => <span className="font-semibold text-slate-900">{r.region}</span> },
            { key: 'bidAdjustment', label: 'Bid Adj.' },
            { key: 'impressions', label: 'Impressions', align: 'right', render: (r) => formatNumber(r.impressions) },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
            { key: 'cost', label: 'Spend (INR)', align: 'right', render: (r) => formatCurrency(r.cost) },
            { key: 'conversions', label: 'Conv.', align: 'right' },
            { key: 'roas', label: 'ROAS', align: 'right', render: (r) => formatRoas(r.roas) },
          ]}
        />
      </Card>
    </div>
  );
}

export function DevicesPage() {
  const { devices } = useSimState();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Devices"
        description="Compare Desktop, Mobile, and Tablet traffic share and CPA performance."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Impression Share by Device">
          <DonutChart
            data={devices.map((d) => ({ name: d.device, value: d.share }))}
          />
        </Card>
        <Card title="Device CPA & Conversions" noPadding>
          <DataTable
            rows={devices}
            columns={[
              { key: 'device', label: 'Device', render: (r) => <span className="font-semibold">{r.device}</span> },
              { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
              { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
              { key: 'conversions', label: 'Conv.', align: 'right' },
              { key: 'cpa', label: 'CPA', align: 'right', render: (r) => formatCurrency(r.cpa) },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
