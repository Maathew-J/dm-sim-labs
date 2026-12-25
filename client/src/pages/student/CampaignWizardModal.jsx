import React, { useState, useEffect } from 'react';
import { Check, ChevronLeft, ChevronRight, Rocket } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { IndiaLocationFields, INDIAN_STATES } from '../../components/ui/IndiaLocationFields';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { validatePositiveNumber, validateRequired } from '../../utils/validators';
import { formatCurrency } from '../../utils/formatters';

const STEPS = [
  'Campaign Name',
  'Objective',
  'Campaign Type',
  'Target Audience',
  'Locations',
  'Keywords',
  'Budget',
  'Bidding Strategy',
  'Review & Launch',
];

const OBJECTIVES = ['Sales', 'Leads', 'Website Traffic', 'Brand Awareness', 'App Promotion'];
const TYPES = ['Search', 'Display', 'Video', 'Shopping', 'App', 'Demand Gen', 'Performance Max'];
const AUDIENCE_OPTIONS = [
  'B2B SaaS Decision Makers',
  'Pricing Page Visitors (30d)',
  'Tech Early Adopters',
  'High-Intent Online Shoppers',
  'Lookalike Converters (Top 5%)',
];
const BIDDING_OPTIONS = [
  'Target CPA (₹24.00)',
  'Maximize Conversions',
  'Maximize Clicks',
  'Target ROAS (400%)',
  'Manual CPC',
  'Target CPM (₹8.50)',
];

const INITIAL_FORM = {
  name: '',
  group: '',
  objective: '',
  type: '',
  targetAudience: '',
  locations: [],
  keywordsText: '',
  dailyBudget: '',
  totalBudget: '',
  biddingStrategy: '',
};

export function CampaignWizardModal({ isOpen, onClose, editingCampaign = null }) {
  const { addCampaign, updateCampaign, availableBalance } = useSimState();
  const { addToast } = useToast();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [country, setCountry] = useState('India');
  const [stateCode, setStateCode] = useState('');
  const [district, setDistrict] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setError('');
    if (editingCampaign) {
      const locationParts = editingCampaign.locations?.[0]?.split(' > ') || [];
      const matchingState = INDIAN_STATES.find((state) => state.name === locationParts[1]);
      setForm({
        name: editingCampaign.name || '',
        group: editingCampaign.group || '',
        objective: editingCampaign.objective || '',
        type: editingCampaign.type || '',
        targetAudience: editingCampaign.targetAudience || '',
        locations: editingCampaign.locations || [],
        keywordsText: (editingCampaign.keywords || []).join(', '),
        dailyBudget: editingCampaign.dailyBudget ?? '',
        totalBudget: editingCampaign.totalBudget ?? '',
        biddingStrategy: editingCampaign.biddingStrategy || '',
      });
      setCountry('India');
      setStateCode(matchingState?.code || '');
      setDistrict(matchingState ? locationParts[2] || '' : '');
    } else {
      setForm(INITIAL_FORM);
      setCountry('India');
      setStateCode('');
      setDistrict('');
    }
  }, [isOpen, editingCampaign]);

  const validateCurrentStep = () => {
    if (step === 0) {
      const msg = validateRequired(form.name, 'Campaign name');
      if (msg) return msg;
    }
    if (step === 1 && !form.objective) {
      return 'Select a campaign objective.';
    }
    if (step === 2 && !form.type) {
      return 'Select a campaign type.';
    }
    if (step === 3 && !form.targetAudience) {
      return 'Select a target audience.';
    }
    if (step === 4 && form.locations.length === 0) {
      return 'Select at least one target location.';
    }
    if (step === 5) {
      const msg = validateRequired(form.keywordsText, 'At least one keyword or topic');
      if (msg) return msg;
    }
    if (step === 6) {
      const dErr = validatePositiveNumber(form.dailyBudget, 'Daily virtual budget', 1);
      if (dErr) return dErr;
      const tErr = validatePositiveNumber(form.totalBudget, 'Total virtual budget', 1);
      if (tErr) return tErr;
    }
    if (step === 7 && !form.biddingStrategy) {
      return 'Select a bidding strategy.';
    }
    return '';
  };

  const handleNext = () => {
    const err = validateCurrentStep();
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleBack = () => {
    setError('');
    setStep((s) => Math.max(0, s - 1));
  };

  const addLocation = () => {
    const state = INDIAN_STATES.find((item) => item.code === stateCode);
    if (!state || !district) return;
    const location = `${country} > ${state.name} > ${district}`;
    setForm((prev) => ({
      ...prev,
      locations: prev.locations.includes(location) ? prev.locations : [...prev.locations, location],
    }));
    setDistrict('');
  };

  const handleSubmit = async (launchStatus) => {
    if (saving) return;
    setSaving(true);
    const keywords = form.keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      group: form.group,
      objective: form.objective,
      type: form.type,
      targetAudience: form.targetAudience,
      locations: form.locations,
      keywords,
      dailyBudget: Number(form.dailyBudget),
      totalBudget: Number(form.totalBudget),
      biddingStrategy: form.biddingStrategy,
      status: launchStatus,
      startDate: '2026-12-22',
      endDate: '2027-01-31',
    };

    try {
      const saved = editingCampaign
        ? await updateCampaign(editingCampaign.id, payload)
        : await addCampaign(payload);
      if (!saved) return;
      if (editingCampaign) {
        addToast(`Updated campaign "${payload.name}".`);
      } else {
        addToast(
          launchStatus === 'Active'
            ? `Campaign "${payload.name}" launched into simulation!`
            : `Saved "${payload.name}" as Draft.`
        );
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={editingCampaign ? 'Edit Simulated Campaign' : 'Create Simulated Campaign'}
      subtitle={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
      footer={
        <div className="flex w-full items-center justify-between">
          <Button variant="secondary" onClick={step === 0 ? onClose : handleBack} icon={step > 0 ? ChevronLeft : undefined}>
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          <div className="flex items-center gap-2">
            {step === STEPS.length - 1 ? (
              <>
                <Button variant="secondary" onClick={() => handleSubmit('Draft')} disabled={saving}>
                  Save as Draft
                </Button>
                <Button icon={Rocket} onClick={() => handleSubmit('Active')} disabled={saving}>
                  {saving ? 'Saving…' : editingCampaign ? 'Save Changes' : 'Launch Campaign'}
                </Button>
              </>
            ) : (
              <Button onClick={handleNext}>
                Continue
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      }
    >
      {/* Stepper indicator */}
      <div className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-2">
        {STEPS.map((label, idx) => {
          const done = idx < step;
          const active = idx === step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => idx <= step && setStep(idx)}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : done
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {done ? <Check className="h-3 w-3" /> : <span>{idx + 1}.</span>}
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Step Content */}
      {step === 0 && (
        <div className="space-y-4">
          <FormField
            label="Campaign Name"
            required
            hint="Use a descriptive naming convention, e.g., Q1 SaaS — Search Capture"
          >
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClassName}
              placeholder="e.g. Winter Growth — Search Lead Gen"
            />
          </FormField>
          <FormField label="Campaign Group">
            <select
              value={form.group}
              onChange={(e) => setForm({ ...form, group: e.target.value })}
              className={inputClassName}
            >
              <option value="">Select campaign group (optional)</option>
              <option>Core Lead Gen</option>
              <option>Retargeting Funnel</option>
              <option>Brand &amp; Awareness</option>
              <option>E-Commerce Catalog</option>
            </select>
          </FormField>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {OBJECTIVES.map((obj) => (
            <button
              key={obj}
              type="button"
              onClick={() => setForm({ ...form, objective: obj })}
              className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                form.objective === obj
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900">{obj}</p>
              <p className="mt-1 text-xs text-slate-500">
                Optimize simulated auction delivery toward {obj.toLowerCase()} milestones.
              </p>
            </button>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setForm({ ...form, type: t })}
              className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                form.type === t
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900">{t}</p>
              <p className="mt-1 text-[11px] text-slate-500">Simulated {t} inventory</p>
            </button>
          ))}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <p className="text-xs text-slate-600">Select primary simulated audience segment:</p>
          {AUDIENCE_OPTIONS.map((aud) => (
            <label
              key={aud}
              className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer ${
                form.targetAudience === aud ? 'border-blue-600 bg-blue-50/60' : 'border-slate-200'
              }`}
            >
              <span className="text-sm font-medium text-slate-900">{aud}</span>
              <input
                type="radio"
                name="audience"
                checked={form.targetAudience === aud}
                onChange={() => setForm({ ...form, targetAudience: aud })}
                className="text-blue-600"
              />
            </label>
          ))}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600">Choose India, then select a state and district for simulated ad delivery.</p>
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
          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={addLocation} disabled={!stateCode || !district}>
              Add District
            </Button>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Selected locations</p>
            {form.locations.length === 0 ? (
              <p className="text-xs text-slate-500">No districts selected yet.</p>
            ) : (
              form.locations.map((location) => (
                <div key={location} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs">
                  <span className="font-medium text-slate-700">{location}</span>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, locations: prev.locations.filter((item) => item !== location) }))}
                    className="font-semibold text-rose-600 hover:text-rose-700"
                    aria-label={`Remove ${location}`}
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {step === 5 && (
        <FormField
          label="Target Keywords / Topics (comma-separated)"
          required
          hint="Enter commercial search phrases or topic clusters for the auction simulator."
        >
          <textarea
            rows={4}
            value={form.keywordsText}
            onChange={(e) => setForm({ ...form, keywordsText: e.target.value })}
            className={inputClassName}
            placeholder="cloud workflow software, b2b automation tool, ..."
          />
        </FormField>
      )}

      {step === 6 && (
        <div className="space-y-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-blue-900">
            Available Virtual Wallet Balance:{' '}
            <span className="font-bold">{formatCurrency(availableBalance, true)}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Daily Virtual Budget (INR)" required>
              <input
                type="number"
                min="10"
                value={form.dailyBudget}
                onChange={(e) => setForm({ ...form, dailyBudget: e.target.value })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Total Campaign Cap (INR)" required>
              <input
                type="number"
                min="50"
                value={form.totalBudget}
                onChange={(e) => setForm({ ...form, totalBudget: e.target.value })}
                className={inputClassName}
              />
            </FormField>
          </div>
        </div>
      )}

      {step === 7 && (
        <div className="space-y-2.5">
          {BIDDING_OPTIONS.map((bid) => (
            <label
              key={bid}
              className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer ${
                form.biddingStrategy === bid ? 'border-blue-600 bg-blue-50/60' : 'border-slate-200'
              }`}
            >
              <span className="text-sm font-medium text-slate-900">{bid}</span>
              <input
                type="radio"
                name="bidding"
                checked={form.biddingStrategy === bid}
                onChange={() => setForm({ ...form, biddingStrategy: bid })}
                className="text-blue-600"
              />
            </label>
          ))}
        </div>
      )}

      {step === 8 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-sm">
          <h4 className="font-semibold text-slate-900">Campaign Launch Summary</h4>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-slate-500">Campaign Name</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{form.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Objective &amp; Type</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {form.objective} • {form.type}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Target Audience</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{form.targetAudience}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Locations</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{form.locations.join(', ')}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Virtual Budget</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {formatCurrency(form.dailyBudget)}/day • {formatCurrency(form.totalBudget)} total cap
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Bidding Strategy</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{form.biddingStrategy}</dd>
            </div>
          </dl>
        </div>
      )}
    </Modal>
  );
}
