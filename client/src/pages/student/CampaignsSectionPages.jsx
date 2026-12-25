import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Play, Pause, Pencil, FlaskConical, Rocket } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { CampaignWizardModal } from './CampaignWizardModal';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatNumber, formatPercent, formatRoas } from '../../utils/formatters';

export function AllCampaignsPage({ draftsOnly = false }) {
  const { campaigns, toggleCampaignStatus, updateCampaign } = useSimState();
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState(draftsOnly ? 'Draft' : 'All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (draftsOnly && c.status !== 'Draft') return false;
      if (!draftsOnly && statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (typeFilter !== 'All' && c.type !== typeFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q) ||
          c.objective.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, draftsOnly, statusFilter, typeFilter, query]);

  const handleToggle = async (cmp) => {
    const next = cmp.status === 'Draft'
      ? (await updateCampaign(cmp.id, { status: 'Active' }))?.status
      : await toggleCampaignStatus(cmp.id);
    if (!next) return;
    if (cmp.status === 'Draft') {
      addToast(`Draft "${cmp.name}" is now Active in simulation!`);
      return;
    }
    addToast(`Campaign "${cmp.name}" is now ${next}.`, 'info');
  };

  const columns = [
    {
      key: 'name',
      label: 'Campaign',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-500">
            {r.objective} • {r.biddingStrategy}
          </p>
        </div>
      ),
    },
    { key: 'type', label: 'Type' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'dailyBudget',
      label: 'Daily Budget',
      align: 'right',
      render: (r) => <span className="font-medium">{formatCurrency(r.dailyBudget)}</span>,
    },
    {
      key: 'impressions',
      label: 'Impr.',
      align: 'right',
      render: (r) => formatNumber(r.impressions),
    },
    {
      key: 'clicks',
      label: 'Clicks',
      align: 'right',
      render: (r) => formatNumber(r.clicks),
    },
    {
      key: 'ctr',
      label: 'CTR',
      align: 'right',
      render: (r) => formatPercent(r.ctr),
    },
    {
      key: 'conversions',
      label: 'Conv.',
      align: 'right',
      render: (r) => formatNumber(r.conversions),
    },
    {
      key: 'roas',
      label: 'ROAS',
      align: 'right',
      render: (r) => <span className="font-semibold text-slate-900">{formatRoas(r.roas)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setEditing(r);
              setWizardOpen(true);
            }}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            title="Edit campaign"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleToggle(r)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              r.status === 'Active'
                ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            {r.status === 'Active' ? (
              <>
                <Pause className="h-3 w-3" /> Pause
              </>
            ) : r.status === 'Draft' ? (
              <>
                <Rocket className="h-3 w-3" /> Launch
              </>
            ) : (
              <>
                <Play className="h-3 w-3" /> Resume
              </>
            )}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={draftsOnly ? 'Campaign Drafts' : 'All Campaigns'}
        description={
          draftsOnly
            ? 'Review unpublished drafts and launch them into the auction simulator.'
            : 'Manage, filter, pause, resume, and create simulated advertising campaigns.'
        }
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null);
              setWizardOpen(true);
            }}
          >
            Create Campaign
          </Button>
        }
      />

      <Card noPadding>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search campaigns by name or objective..."
              className={`${inputClassName} pl-9`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!draftsOnly && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
                <option value="Draft">Draft</option>
              </select>
            )}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="All">All Types</option>
              <option value="Search">Search</option>
              <option value="Display">Display</option>
              <option value="Video">Video</option>
              <option value="Shopping">Shopping</option>
              <option value="App">App</option>
              <option value="Performance Max">Performance Max</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} rows={filtered} />
      </Card>

      <CampaignWizardModal
        isOpen={wizardOpen}
        onClose={() => {
          setWizardOpen(false);
          setEditing(null);
        }}
        editingCampaign={editing}
      />
    </div>
  );
}

export function CampaignGroupsPage() {
  const { campaignGroups, addCampaignGroup } = useSimState();
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetSpend, setTargetSpend] = useState('');
  const [targetConv, setTargetConv] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = await addCampaignGroup({
        name: name.trim(),
        monthlyTargetSpend: Number(targetSpend) || 0,
        targetConversions: Number(targetConv) || 0,
        status: 'On Track',
    });
    if (!created) return;
    addToast(`Created campaign group "${name.trim()}".`);
    setName('');
    setTargetSpend('');
    setTargetConv('');
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Campaign Groups"
        description="Organize campaigns under shared monthly virtual spend and conversion targets."
        actions={
          <Button icon={Plus} onClick={() => setModalOpen(true)}>
            New Campaign Group
          </Button>
        }
      />

      <Card noPadding>
        <DataTable
          rows={campaignGroups}
          columns={[
            { key: 'name', label: 'Group Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'campaignsCount', label: 'Campaigns', align: 'right' },
            { key: 'monthlyTargetSpend', label: 'Target Spend', align: 'right', render: (r) => formatCurrency(r.monthlyTargetSpend) },
            { key: 'actualSpend', label: 'Actual Spend', align: 'right', render: (r) => formatCurrency(r.actualSpend) },
            { key: 'actualConversions', label: 'Conv. / Target', align: 'right', render: (r) => `${r.actualConversions} / ${r.targetConversions}` },
            { key: 'status', label: 'Pacing', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Campaign Group" size="sm">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Group Name" required>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} placeholder="e.g. Q1 Enterprise Pipeline" />
          </FormField>
          <FormField label="Monthly Target Spend (INR)" required>
            <input type="number" value={targetSpend} onChange={(e) => setTargetSpend(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField label="Target Conversions" required>
            <input type="number" value={targetConv} onChange={(e) => setTargetConv(e.target.value)} className={inputClassName} />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Group</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdGroupsPage() {
  const { adGroups, addAdGroup, updateAdGroup, campaigns } = useSimState();
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [campaignId, setCampaignId] = useState(campaigns[0]?.id || '');
  const [defaultBid, setDefaultBid] = useState('');

  const toggleStatus = async (id) => {
    const target = adGroups.find((group) => group.id === id);
    if (!target) return;
    const updated = await updateAdGroup(id, { status: target.status === 'Active' ? 'Paused' : 'Active' });
    if (!updated) return;
    addToast('Updated ad group status.', 'info');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cmp = campaigns.find((c) => c.id === campaignId) || campaigns[0];
    if (!cmp) {
      addToast('Create a campaign before adding an ad group.', 'error');
      return;
    }
    const created = await addAdGroup({
        name: name.trim(),
        campaignId: cmp?.id || '',
        campaignName: cmp?.name || '—',
        defaultBid: Number(defaultBid) || 0,
        status: 'Active',
    });
    if (!created) return;
    addToast(`Added ad group "${name.trim()}".`);
    setName('');
    setDefaultBid('');
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Ad Groups"
        description="Structure themed keyword clusters and default Max CPC bids inside campaigns."
        actions={<Button icon={Plus} onClick={() => setModalOpen(true)}>Create Ad Group</Button>}
      />
      <Card noPadding>
        <DataTable
          rows={adGroups}
          columns={[
            {
              key: 'name',
              label: 'Ad Group',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">{r.campaignName}</p>
                </div>
              ),
            },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'defaultBid', label: 'Default Bid', align: 'right', render: (r) => formatCurrency(r.defaultBid) },
            { key: 'impressions', label: 'Impr.', align: 'right', render: (r) => formatNumber(r.impressions) },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
            { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
            { key: 'conversions', label: 'Conv.', align: 'right' },
            {
              key: 'action',
              label: 'Action',
              align: 'right',
              render: (r) => (
                <Button size="sm" variant="secondary" onClick={() => toggleStatus(r.id)}>
                  {r.status === 'Active' ? 'Pause' : 'Resume'}
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Ad Group" size="sm">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Ad Group Name" required>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} placeholder="e.g. Branded Search Exact" />
          </FormField>
          <FormField label="Parent Campaign">
            <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className={inputClassName}>
              {campaigns.length === 0 ? (
                <option value="">No campaigns available</option>
              ) : (
                campaigns.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))
              )}
            </select>
          </FormField>
          <FormField label="Default Max CPC (INR)" required>
            <input type="number" step="0.05" value={defaultBid} onChange={(e) => setDefaultBid(e.target.value)} className={inputClassName} />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={campaigns.length === 0}>Create Ad Group</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AssetsPage() {
  const { assets, addAsset } = useSimState();
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('Sitelink');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = await addAsset({ name: name.trim(), type, status: 'Approved' });
    if (!created) return;
    addToast(`Added ${type} asset "${name.trim()}".`);
    setName('');
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Creative Assets & Extensions"
        description="Manage sitelinks, callouts, images, videos, and lead form extensions."
        actions={<Button icon={Plus} onClick={() => setModalOpen(true)}>Add Asset</Button>}
      />
      <Card noPadding>
        <DataTable
          rows={assets}
          columns={[
            { key: 'name', label: 'Asset Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'type', label: 'Asset Type' },
            { key: 'status', label: 'Policy Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicks) },
            { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
          ]}
        />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Campaign Asset" size="sm">
        <form onSubmit={handleAdd} className="space-y-4">
          <FormField label="Asset Label / Headline" required>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} placeholder="e.g. Book a Live Demo" />
          </FormField>
          <FormField label="Asset Type">
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputClassName}>
              <option>Sitelink</option>
              <option>Callout</option>
              <option>Image</option>
              <option>Video</option>
              <option>Lead Form</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Asset</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ExperimentsPage() {
  const { experiments, addExperiment, campaigns } = useSimState();
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [baseCampaign, setBaseCampaign] = useState(campaigns[0]?.name || '');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = await addExperiment({
        name: name.trim(),
        baseCampaign: baseCampaign || '—',
        status: 'Draft',
        trafficSplit: '50% / 50%',
        confidence: 0,
        lift: '—',
        startDate: new Date().toISOString().slice(0, 10),
    });
    if (!created) return;
    addToast(`Created A/B experiment "${name.trim()}".`);
    setName('');
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Campaign Experiments (A/B Split Tests)"
        description="Test bidding strategies, landing pages, and ad copy with controlled traffic splits."
        actions={<Button icon={FlaskConical} onClick={() => setModalOpen(true)}>New Experiment</Button>}
      />
      <Card noPadding>
        <DataTable
          rows={experiments}
          columns={[
            {
              key: 'name',
              label: 'Experiment',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">Base: {r.baseCampaign}</p>
                </div>
              ),
            },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'trafficSplit', label: 'Split' },
            { key: 'confidence', label: 'Confidence', align: 'right', render: (r) => `${r.confidence}%` },
            { key: 'lift', label: 'Observed Lift', render: (r) => <span className="font-semibold text-emerald-700">{r.lift}</span> },
          ]}
        />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Launch Split Experiment" size="sm">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Experiment Name" required>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} placeholder="e.g. Broad vs Phrase Match Test" />
          </FormField>
          <FormField label="Base Campaign">
            <select value={baseCampaign} onChange={(e) => setBaseCampaign(e.target.value)} className={inputClassName}>
              {campaigns.length === 0 ? (
                <option value="">No campaigns available</option>
              ) : (
                campaigns.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))
              )}
            </select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Start Experiment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
