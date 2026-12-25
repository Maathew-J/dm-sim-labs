import React, { useState } from 'react';
import { Plus, Target } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, StatCard } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { BarComparisonChart } from '../../components/charts/Charts';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatNumber } from '../../utils/formatters';

export function ConversionActionsPage() {
  const { conversionActions, addConversionAction } = useSimState();
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Lead', value: '', counting: 'One' });

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const created = await addConversionAction({
        name: form.name.trim(),
        category: form.category,
        source: 'Web Tag',
        value: Number(form.value) || 0,
        counting: form.counting,
        window: '30 days',
        status: 'Active',
    });
    if (!created) return;
    addToast(`Created conversion action "${form.name.trim()}".`);
    setForm({ name: '', category: 'Lead', value: '', counting: 'One' });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Conversion Actions"
        description="Define simulated conversion goals and attribution values for your campaigns."
        actions={<Button icon={Plus} onClick={() => setModalOpen(true)}>New Conversion Action</Button>}
      />

      <Card noPadding>
        <DataTable
          rows={conversionActions}
          columns={[
            { key: 'name', label: 'Goal Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'category', label: 'Category' },
            { key: 'source', label: 'Tracking Source' },
            { key: 'value', label: 'Assigned Value', align: 'right', render: (r) => formatCurrency(r.value) },
            { key: 'counting', label: 'Counting' },
            { key: 'window', label: 'Window' },
            { key: 'conversions30d', label: '30d Conv.', align: 'right', render: (r) => formatNumber(r.conversions30d) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Conversion Action" size="sm">
        <form onSubmit={handleAdd} className="space-y-4">
          <FormField label="Conversion Name" required>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClassName} placeholder="e.g. Newsletter Sign-Up" />
          </FormField>
          <FormField label="Category">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClassName}>
              <option>Lead</option>
              <option>Purchase</option>
              <option>Submit Lead Form</option>
              <option>App Install</option>
            </select>
          </FormField>
          <FormField label="Simulated Conversion Value (INR)">
            <input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={inputClassName} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ConversionReportsPage() {
  const { conversionActions, campaigns } = useSimState();
  const hasGoals = conversionActions.length > 0;
  const totalConv = conversionActions.reduce((s, a) => s + a.conversions30d, 0);
  const totalVal = conversionActions.reduce((s, a) => s + a.conversions30d * a.value, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Conversion Reports"
        description="Analyze attributed conversion volume and simulated conversion value by goal and campaign."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="30-Day Conversions" value={hasGoals ? formatNumber(totalConv) : '—'} icon={Target} accent="emerald" />
        <StatCard label="Simulated Conversion Value" value={hasGoals ? formatCurrency(totalVal) : '—'} accent="blue" />
        <StatCard label="Active Tracking Goals" value={hasGoals ? conversionActions.length : '—'} accent="indigo" />
      </div>

      <Card title="Conversions by Goal Action">
        <BarComparisonChart
          data={conversionActions.map((a) => ({ name: a.name, conversions: a.conversions30d }))}
          xKey="name"
          bars={[{ key: 'conversions', label: '30d Conversions', color: '#10b981' }]}
        />
      </Card>

      <Card title="Campaign Conversion Breakdown" noPadding>
        <DataTable
          rows={campaigns}
          columns={[
            { key: 'name', label: 'Campaign', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'conversions', label: 'Conversions', align: 'right' },
            { key: 'cpa', label: 'Cost / Conv.', align: 'right', render: (r) => formatCurrency(r.cpa) },
            { key: 'roas', label: 'ROAS', align: 'right', render: (r) => `${r.roas.toFixed(2)}x` },
          ]}
        />
      </Card>
    </div>
  );
}
