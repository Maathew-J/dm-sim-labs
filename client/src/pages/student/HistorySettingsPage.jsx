import React, { useState } from 'react';
import { Play, Save, Bell, CheckCheck } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { useAuth } from '../../hooks/useAuth';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatNumber } from '../../utils/formatters';

export function SimulationHistoryPage() {
  const { simHistory, runSimulationStep, simulationRunning, dataLoading } = useSimState();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Simulation History"
        description="Chronological log of auction ticks executed for your account."
        actions={
          <Button icon={Play} onClick={runSimulationStep} disabled={simulationRunning || dataLoading}>
            {dataLoading ? 'Loading…' : simulationRunning ? 'Running Simulation…' : 'Run Simulation Tick'}
          </Button>
        }
      />
      <Card noPadding>
        <DataTable
          rows={simHistory}
          columns={[
            { key: 'id', label: 'Run ID', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
            { key: 'runAt', label: 'Executed At' },
            { key: 'engineVersion', label: 'Engine' },
            { key: 'activeCampaigns', label: 'Active Campaigns', align: 'right' },
            { key: 'impressionsSimulated', label: 'Impr.', align: 'right', render: (r) => formatNumber(r.impressionsSimulated) },
            { key: 'clicksSimulated', label: 'Clicks', align: 'right', render: (r) => formatNumber(r.clicksSimulated) },
            { key: 'conversionsSimulated', label: 'Conv.', align: 'right' },
            { key: 'virtualSpend', label: 'Virtual Spend', align: 'right', render: (r) => formatCurrency(r.virtualSpend) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </div>
  );
}

export function ChangeHistoryPage() {
  const { changeHistory } = useSimState();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaign Change History"
        description="Audit trail of all campaign, budget, targeting, and creative modifications."
      />
      <Card noPadding>
        <DataTable
          rows={changeHistory}
          columns={[
            { key: 'timestamp', label: 'Date & Time' },
            { key: 'user', label: 'User' },
            { key: 'category', label: 'Category', render: (r) => <StatusBadge status={r.category} dot={false} /> },
            { key: 'entity', label: 'Entity', render: (r) => <span className="font-semibold text-slate-900">{r.entity}</span> },
            { key: 'change', label: 'Change Description' },
          ]}
        />
      </Card>
    </div>
  );
}

export function AccountSettingsPage() {
  const { user, updateProfile } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [timezone, setTimezone] = useState(user?.timezone || '');

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ name, timezone });
    } catch (error) {
      addToast(`Could not save account settings: ${error.message}`, 'error');
      return;
    }
    addToast('Account settings updated.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account Settings"
        description="Manage your DM Sim Labs student profile and simulation preferences."
      />
      <Card title="Profile Details" className="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Full Name">
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField label="Email Address">
            <input type="email" value={user?.email || ''} disabled className={`${inputClassName} bg-slate-50 text-slate-500`} />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Simulation Account ID">
              <input type="text" value={user?.accountId || ''} disabled className={`${inputClassName} bg-slate-50 font-mono text-xs`} />
            </FormField>
            <FormField label="Reporting Timezone">
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputClassName}>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="UTC">UTC</option>
              </select>
            </FormField>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit" icon={Save}>Save Settings</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useSimState();
  const { addToast } = useToast();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications & Alerts"
        description="Stay informed on simulation engine ticks, budget thresholds, and exercise grades."
        actions={
          <Button
            variant="secondary"
            icon={CheckCheck}
            onClick={() => {
              markAllNotificationsRead();
              addToast('Marked all notifications as read.', 'info');
            }}
          >
            Mark All Read
          </Button>
        }
      />

      <Card>
        {notifications.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">No notifications</p>
            <p className="mt-1 text-xs text-slate-500">
              Simulation alerts, budget warnings, and recommendations will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => markNotificationRead(n.id)}
                className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 rounded-lg p-2 ${n.read ? 'bg-slate-100 text-slate-500' : 'bg-blue-50 text-blue-600'}`}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{n.time}</p>
                  </div>
                </div>
                <StatusBadge status={n.read ? 'Completed' : 'Running'} dot={false} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
