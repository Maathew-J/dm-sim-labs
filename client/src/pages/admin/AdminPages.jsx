import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Megaphone,
  Activity,
  Wallet,
  HardDrive,
  Server,
  Plus,
  Save,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, StatCard } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { PerformanceAreaChart } from '../../components/charts/Charts';
import {
  INITIAL_TEACHERS_ADMIN,
  TEACHER_STUDENTS,
  SYSTEM_WORKERS,
  INITIAL_AUDIT_LOGS,
  ADMIN_SYSTEM_SERIES,
} from '../../data/mockTeacherAdmin';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatters';

export function AdminOverview() {
  const totalTeachers = INITIAL_TEACHERS_ADMIN.length;
  const totalStudents = TEACHER_STUDENTS.length;
  const totalCampaigns = TEACHER_STUDENTS.reduce((s, st) => s + (st.campaignsCount || 0), 0);
  const activeSimulations = TEACHER_STUDENTS.reduce((s, st) => s + (st.activeCampaigns || 0), 0);
  const virtualIssued = TEACHER_STUDENTS.reduce(
    (s, st) => s + (st.walletBalance || 0) + (st.walletSpent || 0),
    0
  );
  const simExpenditure = TEACHER_STUDENTS.reduce((s, st) => s + (st.walletSpent || 0), 0);
  const healthyWorkers = SYSTEM_WORKERS.filter((w) => w.status === 'Healthy').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Operations Overview"
        description="Global telemetry across all educators, student cohorts, virtual wallets, and simulation workers."
      />

      {/* All 8 Required Admin KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Teachers" value={totalTeachers > 0 ? totalTeachers : '—'} subtext="Provisioned educators" icon={ShieldCheck} accent="indigo" />
        <StatCard label="Total Students" value={totalStudents > 0 ? totalStudents : '—'} subtext="Enrolled learners" icon={Users} accent="blue" />
        <StatCard label="Total Campaigns" value={totalCampaigns > 0 ? totalCampaigns : '—'} subtext="All simulated formats" icon={Megaphone} accent="slate" />
        <StatCard label="Active Simulations" value={activeSimulations > 0 ? activeSimulations : '—'} subtext="Participating in auction" icon={Activity} accent="emerald" />
        <StatCard label="Virtual Money Issued" value={virtualIssued > 0 ? formatCurrency(virtualIssued) : '—'} subtext="INR Simulation Credits" icon={Wallet} accent="blue" />
        <StatCard label="Simulated Expenditure" value={simExpenditure > 0 ? formatCurrency(simExpenditure) : '—'} subtext="Virtual auction spend" icon={Wallet} accent="amber" />
        <StatCard label="Storage Usage" value="—" subtext="No storage telemetry connected" icon={HardDrive} accent="slate" />
        <StatCard label="Worker Status" value={SYSTEM_WORKERS.length > 0 ? `${healthyWorkers} / ${SYSTEM_WORKERS.length} Healthy` : '—'} subtext="Simulation cluster" icon={Server} accent="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Simulation Throughput & CPU Load (24h)">
          <PerformanceAreaChart
            data={ADMIN_SYSTEM_SERIES}
            xKey="time"
            series={[
              { key: 'simulations', label: 'Auction Ticks / hr', color: '#2563eb' },
              { key: 'cpu', label: 'Cluster CPU %', color: '#0f172a' },
            ]}
          />
        </Card>

        <Card title="Background Worker Fleet" noPadding>
          <DataTable
            rows={SYSTEM_WORKERS}
            columns={[
              { key: 'name', label: 'Worker Node', render: (r) => <span className="font-mono text-xs font-semibold text-slate-900">{r.name}</span> },
              { key: 'queue', label: 'Queue' },
              { key: 'cpu', label: 'CPU', align: 'right' },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

export function AdminTeachersPage() {
  const { addToast } = useToast();
  const [teachers, setTeachers] = useState(INITIAL_TEACHERS_ADMIN);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', department: '' });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    setTeachers((prev) => [
      {
        id: `tea-${Date.now()}`,
        name: form.name.trim(),
        email: form.email.trim(),
        department: form.department,
        cohorts: 1,
        studentsCount: 0,
        status: 'Active',
        joined: '2026-12-22',
      },
      ...prev,
    ]);
    addToast(`Provisioned teacher account for ${form.name.trim()}.`);
    setForm({ name: '', email: '', department: 'Digital Marketing' });
    setModalOpen(false);
  };

  const toggleStatus = (id) => {
    setTeachers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: t.status === 'Active' ? 'Paused' : 'Active' } : t))
    );
    addToast('Updated teacher account status.', 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teacher Management"
        description="Provision educator accounts, assign departments, and manage access status."
        actions={<Button icon={Plus} onClick={() => setModalOpen(true)}>Add Teacher</Button>}
      />
      <Card noPadding>
        <DataTable
          rows={teachers}
          columns={[
            {
              key: 'name',
              label: 'Educator',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">{r.email}</p>
                </div>
              ),
            },
            { key: 'department', label: 'Department' },
            { key: 'cohorts', label: 'Cohorts', align: 'right' },
            { key: 'studentsCount', label: 'Students', align: 'right' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'action',
              label: 'Action',
              align: 'right',
              render: (r) => (
                <Button size="sm" variant="secondary" onClick={() => toggleStatus(r.id)}>
                  {r.status === 'Active' ? 'Suspend' : 'Activate'}
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Provision Teacher Account" size="sm">
        <form onSubmit={handleAdd} className="space-y-4">
          <FormField label="Full Name" required>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClassName} placeholder="Dr. Maya Lin" />
          </FormField>
          <FormField label="Academic Email" required>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClassName} placeholder="m.lin@university.edu" />
          </FormField>
          <FormField label="Department">
            <input type="text" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClassName} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Teacher</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminStudentsPage() {
  const { addToast } = useToast();
  const [students, setStudents] = useState(TEACHER_STUDENTS);

  const grantBonus = (id, name) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, walletBalance: s.walletBalance + 1000 } : s))
    );
    addToast(`Issued +${formatCurrency(1000)} virtual grant to ${name}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Account Management"
        description="Manage student enrollments across cohorts and issue virtual wallet adjustments."
      />
      <Card noPadding>
        <DataTable
          rows={students}
          columns={[
            {
              key: 'name',
              label: 'Student',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">{r.email}</p>
                </div>
              ),
            },
            { key: 'cohort', label: 'Cohort' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'campaignsCount', label: 'Campaigns', align: 'right' },
            { key: 'walletBalance', label: 'Virtual Balance', align: 'right', render: (r) => formatCurrency(r.walletBalance) },
            {
              key: 'grant',
              label: 'Admin Action',
              align: 'right',
              render: (r) => (
                <Button size="sm" variant="secondary" onClick={() => grantBonus(r.id, r.name)}>
                  + ₹1,000 INR
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}

export function AdminWalletConfigPage() {
  const { addToast } = useToast();
  const [cfg, setCfg] = useState({
    defaultStartingBalance: '',
    maxDailyCampaignCap: '',
    maxSelfServiceTopUp: '',
    currencySymbol: '',
  });

  const handleSave = (e) => {
    e.preventDefault();
    addToast('Saved global virtual wallet configuration.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Virtual Wallet Configuration"
        description="Define global virtual currency limits and starting credit allocations for new cohorts."
      />
      <Card title="Virtual Currency Rules" className="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Default Starting Balance (INR)">
              <input
                type="number"
                value={cfg.defaultStartingBalance}
                onChange={(e) => setCfg({ ...cfg, defaultStartingBalance: Number(e.target.value) })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Max Daily Campaign Spend Cap (INR)">
              <input
                type="number"
                value={cfg.maxDailyCampaignCap}
                onChange={(e) => setCfg({ ...cfg, maxDailyCampaignCap: Number(e.target.value) })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Max Self-Service Practice Top-Up">
              <input
                type="number"
                value={cfg.maxSelfServiceTopUp}
                onChange={(e) => setCfg({ ...cfg, maxSelfServiceTopUp: Number(e.target.value) })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Virtual Currency Label">
              <input
                type="text"
                value={cfg.currencySymbol}
                onChange={(e) => setCfg({ ...cfg, currencySymbol: e.target.value })}
                className={inputClassName}
              />
            </FormField>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit" icon={Save}>Save Wallet Rules</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function AdminSimulationConfigPage() {
  const { addToast } = useToast();
  const [cfg, setCfg] = useState({
    tickIntervalMinutes: '',
    marketVolatility: '',
    baseConversionRate: '',
    qualityScoreWeight: '',
  });

  const handleSave = (e) => {
    e.preventDefault();
    addToast('Updated simulation engine parameters.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Simulation Engine Configuration"
        description="Tune auction pacing, market volatility, and Quality Score weighting across all sandboxes."
      />
      <Card title="Auction Simulator Parameters" className="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Auction Tick Interval (Minutes)">
              <input
                type="number"
                value={cfg.tickIntervalMinutes}
                onChange={(e) => setCfg({ ...cfg, tickIntervalMinutes: Number(e.target.value) })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Market Volatility Multiplier">
              <input
                type="number"
                step="0.05"
                value={cfg.marketVolatility}
                onChange={(e) => setCfg({ ...cfg, marketVolatility: Number(e.target.value) })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Baseline Conversion Rate (%)">
              <input
                type="number"
                step="0.1"
                value={cfg.baseConversionRate}
                onChange={(e) => setCfg({ ...cfg, baseConversionRate: Number(e.target.value) })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Quality Score Ad Rank Weight">
              <input
                type="number"
                step="0.05"
                value={cfg.qualityScoreWeight}
                onChange={(e) => setCfg({ ...cfg, qualityScoreWeight: Number(e.target.value) })}
                className={inputClassName}
              />
            </FormField>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit" icon={Save}>Apply Simulation Config</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function AdminSystemMonitoringPage() {
  const { addToast } = useToast();
  return (
    <div className="space-y-6">
      <PageHeader
        title="System Monitoring"
        description="Real-time health metrics for simulation workers, storage, and queue throughput."
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={() => addToast('Refreshed worker telemetry.', 'info')}
          >
            Refresh Metrics
          </Button>
        }
      />
      <Card title="Storage & Cluster CPU Utilization">
        <PerformanceAreaChart
          data={ADMIN_SYSTEM_SERIES}
          xKey="time"
          series={[
            { key: 'cpu', label: 'CPU %', color: '#2563eb' },
            { key: 'storageGb', label: 'Storage (GB)', color: '#10b981' },
          ]}
        />
      </Card>
      <Card title="Worker Nodes" noPadding>
        <DataTable
          rows={SYSTEM_WORKERS}
          columns={[
            { key: 'name', label: 'Worker', render: (r) => <span className="font-mono text-xs font-semibold">{r.name}</span> },
            { key: 'queue', label: 'Queue' },
            { key: 'cpu', label: 'CPU', align: 'right' },
            { key: 'memory', label: 'Memory', align: 'right' },
            { key: 'uptime', label: 'Uptime', align: 'right' },
            { key: 'lastHeartbeat', label: 'Heartbeat', align: 'right' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </div>
  );
}

export function AdminAuditLogsPage() {
  const [severity, setSeverity] = useState('All');
  const filtered = INITIAL_AUDIT_LOGS.filter((l) => severity === 'All' || l.severity === severity);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Audit Logs"
        description="Immutable security and configuration trail across administrators, educators, and automated jobs."
        actions={
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="All">All Severities</option>
            <option value="Info">Info</option>
            <option value="Warning">Warning</option>
          </select>
        }
      />
      <Card noPadding>
        <DataTable
          rows={filtered}
          columns={[
            { key: 'timestamp', label: 'Timestamp' },
            { key: 'actor', label: 'Actor', render: (r) => <span className="font-semibold text-slate-900">{r.actor}</span> },
            { key: 'action', label: 'Action' },
            { key: 'target', label: 'Target' },
            { key: 'severity', label: 'Severity', render: (r) => <StatusBadge status={r.severity} /> },
          ]}
        />
      </Card>
    </div>
  );
}

export function AdminPlatformSettingsPage() {
  const { addToast } = useToast();
  const [settings, setSettings] = useState({
    platformName: '',
    activeTerm: '',
    allowSelfRegistration: true,
    maintenanceBanner: false,
  });

  const handleSave = (e) => {
    e.preventDefault();
    addToast('Platform settings saved.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings"
        description="Configure global branding, academic term labels, and sandbox registration policies."
      />
      <Card title="General Settings" className="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Platform Display Name">
            <input
              type="text"
              value={settings.platformName}
              onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
              className={inputClassName}
            />
          </FormField>
          <FormField label="Active Academic Term">
            <input
              type="text"
              value={settings.activeTerm}
              onChange={(e) => setSettings({ ...settings, activeTerm: e.target.value })}
              className={inputClassName}
            />
          </FormField>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">Allow Demo Self-Registration</p>
              <p className="text-xs text-slate-500">Permit new users to register via the frontend signup screen.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.allowSelfRegistration}
              onChange={(e) => setSettings({ ...settings, allowSelfRegistration: e.target.checked })}
              className="h-4 w-4 accent-blue-600"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">Maintenance Notice Banner</p>
              <p className="text-xs text-slate-500">Display a scheduled downtime alert across all workspaces.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.maintenanceBanner}
              onChange={(e) => setSettings({ ...settings, maintenanceBanner: e.target.checked })}
              className="h-4 w-4 accent-blue-600"
            />
          </label>
          <div className="flex justify-end pt-2">
            <Button type="submit" icon={Save}>Save Platform Settings</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
