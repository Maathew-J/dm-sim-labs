import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Upload,
  Search,
  Image as ImageIcon,
  Video,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Layers,
  Star,
  ExternalLink,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { AD_TYPES } from '../../data/mockAds';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';
import { formatNumber, formatPercent } from '../../utils/formatters';

const TYPE_ICONS = {
  'Search Ads': Search,
  'Display Ads': ImageIcon,
  'Video Ads': Video,
  'Shopping Ads': ShoppingBag,
  'App Ads': Smartphone,
  'Demand Gen Ads': Sparkles,
  'Performance Max Assets': Layers,
};

export function AdStudioPage() {
  const { ads, addAd, campaigns } = useSimState();
  const { addToast } = useToast();

  const [activeType, setActiveType] = useState('Search Ads');
  const [form, setForm] = useState({
    name: '',
    campaignName: campaigns[0]?.name || '',
    headline1: '',
    headline2: '',
    headline3: '',
    description1: '',
    displayUrl: '',
    cta: 'Learn More',
    price: '',
    appName: '',
    videoDuration: '0:30',
    uploadedImageUrl: '',
    uploadedImageName: '',
  });

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      uploadedImageUrl: previewUrl,
      uploadedImageName: file.name,
    }));
    addToast(`Loaded creative preview: ${file.name}`, 'info');
  };

  const handleCreateAd = async (e) => {
    e.preventDefault();
    if (!form.headline1.trim()) {
      addToast('Primary headline is required.', 'error');
      return;
    }
    const campaign = campaigns.find((item) => item.name === form.campaignName);
    const created = await addAd({
      campaignId: campaign?.id,
      type: activeType,
      name: form.name.trim() || `${activeType} — ${form.headline1.slice(0, 26)}`,
      campaignName: form.campaignName,
      adGroupName: 'Custom Studio Ad Group',
      status: 'Active',
      headline1: form.headline1,
      headline2: form.headline2,
      headline3: form.headline3,
      description1: form.description1,
      displayUrl: form.displayUrl,
      cta: form.cta,
      price: form.price,
      merchant: 'DM Sim Storefront',
      rating: 4.8,
      reviewsCount: 215,
      appName: form.appName,
      appRating: 4.7,
      appCategory: 'Business • Free',
      videoDuration: form.videoDuration,
      videoChannel: 'DM Sim Labs Channel',
      imageUrl: form.uploadedImageUrl,
      imageName: form.uploadedImageName || 'banner-creative.png',
      assetStrength: 'Strong (88/100)',
    });
    if (!created) return;
    addToast(`Created ${created.type} creative "${created.name}".`);
    setForm((prev) => ({ ...prev, name: '' }));
  };

  const filteredAds = ads.filter((a) => a.type === activeType);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Advertisement Studio"
        description="Design, preview, and publish simulated creatives across all 7 advertising formats."
      />

      {/* Format Tabs */}
      <div className="flex flex-wrap gap-2">
        {AD_TYPES.map((type) => {
          const Icon = TYPE_ICONS[type] || Sparkles;
          const active = activeType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setActiveType(type)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {type}
            </button>
          );
        })}
      </div>

      {/* Studio Builder + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card
          className="xl:col-span-7"
          title={`Create ${activeType}`}
          subtitle="Configure copy, destination, call-to-action, and media assets"
        >
          <form onSubmit={handleCreateAd} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Ad Internal Name">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClassName}
                  placeholder={`e.g. Q1 ${activeType} Variant A`}
                />
              </FormField>
              <FormField label="Assign to Campaign">
                <select
                  value={form.campaignName}
                  onChange={(e) => setForm({ ...form, campaignName: e.target.value })}
                  className={inputClassName}
                >
                  {campaigns.length === 0 ? (
                    <option value="">No campaigns created yet</option>
                  ) : (
                    campaigns.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Primary Headline" required>
                <input
                  type="text"
                  maxLength={50}
                  value={form.headline1}
                  onChange={(e) => setForm({ ...form, headline1: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Secondary Headline">
                <input
                  type="text"
                  maxLength={50}
                  value={form.headline2}
                  onChange={(e) => setForm({ ...form, headline2: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>

            <FormField label="Ad Description">
              <textarea
                rows={2}
                maxLength={140}
                value={form.description1}
                onChange={(e) => setForm({ ...form, description1: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Display URL">
                <input
                  type="text"
                  value={form.displayUrl}
                  onChange={(e) => setForm({ ...form, displayUrl: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Call to Action (CTA)">
                <select
                  value={form.cta}
                  onChange={(e) => setForm({ ...form, cta: e.target.value })}
                  className={inputClassName}
                >
                  <option>Start Free Trial</option>
                  <option>Learn More</option>
                  <option>Shop Now</option>
                  <option>Install App</option>
                  <option>Watch Full Demo</option>
                  <option>Download Guide</option>
                </select>
              </FormField>
            </div>

            {activeType === 'Shopping Ads' && (
              <FormField label="Product Price (Simulated)">
                <input
                  type="text"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            )}

            {activeType === 'App Ads' && (
              <FormField label="Mobile App Name">
                <input
                  type="text"
                  value={form.appName}
                  onChange={(e) => setForm({ ...form, appName: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            )}

            {activeType === 'Video Ads' && (
              <FormField label="Simulated Video Duration">
                <select
                  value={form.videoDuration}
                  onChange={(e) => setForm({ ...form, videoDuration: e.target.value })}
                  className={inputClassName}
                >
                  <option value="0:15">0:15 Bumper / Short</option>
                  <option value="0:30">0:30 In-Stream</option>
                  <option value="0:45">0:45 Product Walkthrough</option>
                </select>
              </FormField>
            )}

            {activeType !== 'Search Ads' && (
              <FormField label="Creative Image / Thumbnail Upload">
                <label className="flex items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 cursor-pointer hover:border-blue-400 hover:bg-blue-50/40 transition-colors">
                  <div className="flex items-center gap-3">
                    <Upload className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-medium text-slate-700">
                      {form.uploadedImageName || 'Upload PNG/JPG creative for live preview'}
                    </span>
                  </div>
                  <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                    Browse
                  </span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </FormField>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" icon={Plus}>
                Save &amp; Publish {activeType}
              </Button>
            </div>
          </form>
        </Card>

        {/* Live Ad Preview Card */}
        <Card
          className="xl:col-span-5"
          title="Live Ad Preview"
          subtitle={`Simulated rendering for ${activeType}`}
        >
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            {activeType === 'Search Ads' && (
              <div className="rounded-xl bg-white p-4 border border-slate-200 shadow-2xs space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-bold text-slate-900">Sponsored</span>
                  <span>•</span>
                  <span className="truncate">{form.displayUrl || 'your-domain.example.com'}</span>
                </div>
                <p className="text-base font-semibold text-blue-700 hover:underline leading-snug">
                  {form.headline1 || 'Primary Ad Headline'} | {form.headline2 || 'Secondary Headline'}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {form.description1 || 'Your ad description copy will preview here as you type.'}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <span className="rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700">
                    {form.cta}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-600">
                    Compare Plans
                  </span>
                </div>
              </div>
            )}

            {(activeType === 'Display Ads' ||
              activeType === 'Demand Gen Ads' ||
              activeType === 'Performance Max Assets') && (
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
                <div className="h-40 bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 relative flex items-center justify-center overflow-hidden">
                  {form.uploadedImageUrl ? (
                    <img
                      src={form.uploadedImageUrl}
                      alt="Uploaded creative"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-white px-4">
                      <span className="text-[10px] uppercase tracking-widest text-blue-200 font-semibold">
                        {activeType} Visual Slot
                      </span>
                      <p className="mt-1 text-base font-bold">{form.headline1}</p>
                    </div>
                  )}
                  <span className="absolute top-2 left-2 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Ad
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-sm font-bold text-slate-900">{form.headline2 || form.headline1}</p>
                  <p className="text-xs text-slate-600">{form.description1}</p>
                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 truncate">{form.displayUrl}</span>
                    <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">
                      {form.cta}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeType === 'Video Ads' && (
              <div className="rounded-xl bg-slate-900 text-white overflow-hidden shadow-2xs">
                <div className="h-44 relative flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-blue-950 p-4">
                  {form.uploadedImageUrl && (
                    <img
                      src={form.uploadedImageUrl}
                      alt="Video thumbnail"
                      className="absolute inset-0 h-full w-full object-cover opacity-40"
                    />
                  )}
                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur border border-white/30">
                    <Video className="h-5 w-5 text-white" />
                  </div>
                  <p className="relative z-10 mt-2 text-xs font-semibold">{form.headline1}</p>
                  <span className="absolute bottom-2 right-2 rounded bg-black/75 px-2 py-0.5 text-[10px]">
                    Skip Ad • {form.videoDuration}
                  </span>
                </div>
                <div className="p-3.5 bg-white text-slate-900 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{form.headline2 || form.headline1}</p>
                    <p className="text-[11px] text-slate-500 truncate">{form.displayUrl}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">
                    {form.cta}
                  </span>
                </div>
              </div>
            )}

            {activeType === 'Shopping Ads' && (
              <div className="max-w-[240px] mx-auto rounded-xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
                <div className="h-36 bg-slate-100 flex items-center justify-center overflow-hidden">
                  {form.uploadedImageUrl ? (
                    <img src={form.uploadedImageUrl} alt="Product" className="h-full w-full object-cover" />
                  ) : (
                    <ShoppingBag className="h-10 w-10 text-slate-400" />
                  )}
                </div>
                <div className="p-3.5 space-y-1">
                  <p className="text-xs font-semibold text-slate-900 line-clamp-2">{form.headline1}</p>
                  <p className="text-sm font-bold text-slate-900">{form.price}</p>
                  <div className="flex items-center gap-1 text-[11px] text-amber-500">
                    <Star className="h-3 w-3 fill-current" />
                    <span className="font-semibold text-slate-700">4.8</span>
                    <span className="text-slate-400">(215)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">DM Sim Storefront</p>
                </div>
              </div>
            )}

            {activeType === 'App Ads' && (
              <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white font-bold">
                    CS
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{form.appName}</p>
                    <p className="text-[11px] text-slate-500">Business • 4.7 ★ • Free</p>
                  </div>
                  <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">
                    {form.cta}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-900">{form.headline1}</p>
                <p className="text-xs text-slate-600">{form.description1}</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Saved Ads List for Active Format */}
      <Card
        title={`${activeType} Library (${filteredAds.length})`}
        subtitle="Active and draft creatives for the selected format"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAds.map((ad) => (
            <Link
              key={ad.id}
              to={`/student/campaigns/ads/${encodeURIComponent(ad.id)}`}
              aria-label={`View details for ${ad.name}`}
              className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 text-left hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                    {ad.type}
                  </span>
                  <StatusBadge status={ad.status} />
                </div>
                <h4 className="mt-2 text-sm font-bold text-slate-900">{ad.name}</h4>
                <p className="mt-1 text-xs font-medium text-blue-700">{ad.headline1}</p>
                {ad.description1 && (
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">{ad.description1}</p>
                )}
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>{formatNumber(ad.clicks)} clicks</span>
                <span>CTR {formatPercent(ad.ctr)}</span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  View details <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
