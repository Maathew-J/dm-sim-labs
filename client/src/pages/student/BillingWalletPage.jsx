import React, { useState } from 'react';
import { Wallet, PlusCircle, ArrowDownRight, ArrowUpRight, Info } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, StatCard } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { PerformanceAreaChart } from '../../components/charts/Charts';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatters';

export function BillingWalletPage({ section = 'wallet' }) {
  const {
    wallet,
    walletBalance,
    availableBalance,
    transactions,
    campaigns,
    updateCampaign,
    addVirtualFunds,
    timeSeriesPerformance,
  } = useSimState();
  const { addToast } = useToast();

  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [grantAmount, setGrantAmount] = useState('');
  const [grantNote, setGrantNote] = useState('');

  const [editingBudget, setEditingBudget] = useState(null);
  const [newDaily, setNewDaily] = useState('');

  const hasWalletData = wallet.totalFundsAdded > 0 || transactions.length > 0;

  const handleRequestGrant = async (e) => {
    e.preventDefault();
    const val = Number(grantAmount);
    if (val <= 0) return;
    const granted = await addVirtualFunds(val, grantNote);
    if (!granted) return;
    addToast(`Added ${formatCurrency(val, true)} to your simulation wallet.`);
    setGrantAmount('');
    setGrantNote('');
    setGrantModalOpen(false);
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!editingBudget) return;
    const updated = await updateCampaign(editingBudget.id, { dailyBudget: Number(newDaily) });
    if (!updated) return;
    addToast(`Updated daily budget for "${editingBudget.name}" to ${formatCurrency(newDaily)}.`);
    setEditingBudget(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          section === 'budget'
            ? 'Campaign Budget Allocation'
            : section === 'transactions'
            ? 'Virtual Transaction History'
            : section === 'spending'
            ? 'Simulated Spending History'
            : 'Virtual Wallet & Billing'
        }
        description="Manage simulated advertising credits (INR). All balances are strictly virtual for educational simulations."
        badge={
          <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-0.5 text-xs font-semibold text-amber-800">
            Simulation Currency Only — Not Real Money
          </span>
        }
        actions={
          <Button icon={PlusCircle} onClick={() => setGrantModalOpen(true)}>
            Add Virtual Credits
          </Button>
        }
      />

      {/* Simulation Currency Disclaimer Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-950">
        <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Educational Virtual Currency Notice</p>
          <p className="mt-0.5 text-blue-800">
            DM Sim Labs operates exclusively with <strong>Virtual Indian Rupees (INR)</strong>. No real
            payment cards, bank accounts, or live ad billing are connected to this platform.
          </p>
        </div>
      </div>

      {/* Wallet KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Current Virtual Balance"
          value={hasWalletData ? formatCurrency(walletBalance) : '—'}
          subtext="INR Simulation Credits"
          icon={Wallet}
          accent="blue"
        />
        <StatCard
          label="Total Virtual Funds Added"
          value={hasWalletData ? formatCurrency(wallet.totalFundsAdded) : '—'}
          subtext="Grants & starting credits"
          icon={ArrowUpRight}
          accent="emerald"
        />
        <StatCard
          label="Total Campaign Expenditure"
          value={hasWalletData ? formatCurrency(wallet.totalExpenditure) : '—'}
          subtext="Simulated auction spend"
          icon={ArrowDownRight}
          accent="amber"
        />
        <StatCard
          label="Available Balance"
          value={hasWalletData ? formatCurrency(availableBalance) : '—'}
          subtext={
            hasWalletData
              ? `${formatCurrency(wallet.reservedForActiveCampaigns)} reserved for pacing`
              : 'No virtual funds allocated yet'
          }
          accent="indigo"
        />
      </div>

      {/* Spending History Chart */}
      {(section === 'wallet' || section === 'spending') && (
        <Card title="Daily Simulated Expenditure (INR)" subtitle="Virtual auction spend across recent days">
          <PerformanceAreaChart
            data={timeSeriesPerformance}
            xKey="date"
            series={[{ key: 'spend', label: 'Virtual Spend (INR)', color: '#2563eb' }]}
          />
        </Card>
      )}

      {/* Budget Allocation Table */}
      {(section === 'wallet' || section === 'budget') && (
        <Card title="Campaign Budget Allocation" subtitle="Adjust daily virtual spend caps per campaign" noPadding>
          <DataTable
            rows={campaigns}
            columns={[
              { key: 'name', label: 'Campaign', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'dailyBudget', label: 'Daily Cap (INR)', align: 'right', render: (r) => formatCurrency(r.dailyBudget) },
              { key: 'totalBudget', label: 'Total Cap (INR)', align: 'right', render: (r) => formatCurrency(r.totalBudget) },
              { key: 'spent', label: 'Spent to Date', align: 'right', render: (r) => formatCurrency(r.spent) },
              {
                key: 'utilization',
                label: 'Utilization',
                align: 'right',
                render: (r) => {
                  const pct = r.totalBudget > 0 ? Math.min(100, Math.round((r.spent / r.totalBudget) * 100)) : 0;
                  return (
                    <div className="inline-flex items-center gap-2">
                      <div className="w-20 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-medium text-slate-700 w-9 text-right">{pct}%</span>
                    </div>
                  );
                },
              },
              {
                key: 'edit',
                label: 'Adjust',
                align: 'right',
                render: (r) => (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingBudget(r);
                      setNewDaily(r.dailyBudget);
                    }}
                  >
                    Edit Cap
                  </Button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {/* Transaction History */}
      {(section === 'wallet' || section === 'transactions') && (
        <Card title="Virtual Transaction Ledger" subtitle="Complete log of virtual grants and simulated spend" noPadding>
          <DataTable
            rows={transactions}
            columns={[
              { key: 'date', label: 'Date & Time' },
              { key: 'type', label: 'Type', render: (r) => <span className="font-semibold text-slate-900">{r.type}</span> },
              { key: 'description', label: 'Description' },
              {
                key: 'amount',
                label: 'Amount (INR)',
                align: 'right',
                render: (r) => (
                  <span className={`font-bold ${r.amount >= 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                    {r.amount >= 0 ? `+${formatCurrency(r.amount)}` : formatCurrency(r.amount)}
                  </span>
                ),
              },
              { key: 'balanceAfter', label: 'Balance After', align: 'right', render: (r) => formatCurrency(r.balanceAfter) },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        </Card>
      )}

      {/* Top-Up Modal */}
      <Modal
        isOpen={grantModalOpen}
        onClose={() => setGrantModalOpen(false)}
        title="Add Virtual Simulation Credits"
        subtitle="Virtual credits are for practice campaigns only (no real payment)."
        size="sm"
      >
        <form onSubmit={handleRequestGrant} className="space-y-4">
          <FormField label="Virtual Amount (INR)" required>
            <input
              type="number"
              min="100"
              max="10000"
              step="100"
              value={grantAmount}
              onChange={(e) => setGrantAmount(e.target.value)}
              className={inputClassName}
            />
          </FormField>
          <FormField label="Allocation Note">
            <input
              type="text"
              value={grantNote}
              onChange={(e) => setGrantNote(e.target.value)}
              className={inputClassName}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setGrantModalOpen(false)}>Cancel</Button>
            <Button type="submit">Credit Virtual Wallet</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Daily Budget Modal */}
      <Modal
        isOpen={!!editingBudget}
        onClose={() => setEditingBudget(null)}
        title={`Edit Daily Budget — ${editingBudget?.name || ''}`}
        size="sm"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <FormField label="New Daily Budget Cap (INR)" required>
            <input
              type="number"
              min="10"
              value={newDaily}
              onChange={(e) => setNewDaily(e.target.value)}
              className={inputClassName}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingBudget(null)}>Cancel</Button>
            <Button type="submit">Update Budget</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
