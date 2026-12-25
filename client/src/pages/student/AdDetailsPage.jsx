import React from 'react';
import { ArrowLeft, ExternalLink, Image as ImageIcon } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, StatCard } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/FormControls';
import { useSimState } from '../../hooks/useSimState';
import { formatNumber, formatPercent } from '../../utils/formatters';

export function AdDetailsPage() {
  const { adId } = useParams();
  const navigate = useNavigate();
  const { ads, dataLoading } = useSimState();
  const ad = ads.find((item) => item.id === adId);

  if (dataLoading && !ad) {
    return <p className="p-6 text-sm text-slate-500">Loading ad details…</p>;
  }

  if (!ad) {
    return (
      <div className="space-y-5">
        <PageHeader title="Ad not found" description="This ad may have been removed or belongs to another account." />
        <Button variant="secondary" onClick={() => navigate('/student/campaigns/ads')}>
          Back to Ads
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={ad.name}
        description="Ad creative details and simulated performance."
        badge={<StatusBadge status={ad.status} />}
        actions={
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/student/campaigns/ads')}>
            Back to Ads
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Impressions" value={formatNumber(ad.impressions)} accent="blue" />
        <StatCard label="Clicks" value={formatNumber(ad.clicks)} accent="indigo" />
        <StatCard label="Click-through rate" value={formatPercent(ad.ctr)} accent="emerald" />
        <StatCard label="Conversions" value={formatNumber(ad.conversions)} accent="amber" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <Card title="Ad preview" subtitle={ad.type} className="xl:col-span-3">
          {ad.type === 'Search Ads' ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs text-slate-500">Sponsored · {ad.displayUrl || 'Display URL not set'}</p>
              <h2 className="mt-2 text-lg font-semibold text-blue-700">
                {[ad.headline1, ad.headline2, ad.headline3].filter(Boolean).join(' | ')}
              </h2>
              <p className="mt-2 text-sm text-slate-600">{ad.description1 || 'No description provided.'}</p>
              <span className="mt-4 inline-flex rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                {ad.cta}
              </span>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="flex min-h-48 items-center justify-center bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 p-6 text-center text-white">
                {ad.imageUrl ? (
                  <img src={ad.imageUrl} alt={ad.imageName || ad.name} className="max-h-64 w-full object-contain" />
                ) : (
                  <div>
                    <ImageIcon className="mx-auto h-8 w-8 text-blue-200" />
                    <p className="mt-2 text-xs font-medium text-blue-100">{ad.imageName || `${ad.type} creative`}</p>
                    <p className="mt-2 text-lg font-bold">{ad.headline1}</p>
                  </div>
                )}
              </div>
              <div className="space-y-2 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900">{ad.headline2 || ad.headline1}</h2>
                <p className="text-sm text-slate-600">{ad.description1 || 'No description provided.'}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{ad.displayUrl || ad.campaignName}</span>
                  <span className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white">{ad.cta}</span>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card title="Ad details" className="xl:col-span-2">
          <dl className="divide-y divide-slate-100">
            {[
              ['Format', ad.type],
              ['Campaign', ad.campaignName],
              ['Ad group', ad.adGroupName],
              ['Call to action', ad.cta],
              ['Asset strength', ad.assetStrength],
              ...(ad.price ? [['Price', ad.price]] : []),
              ...(ad.merchant ? [['Merchant', ad.merchant]] : []),
              ...(ad.appName ? [['App', ad.appName]] : []),
              ...(ad.videoDuration ? [['Video duration', ad.videoDuration]] : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
              </div>
            ))}
          </dl>
          {ad.displayUrl && (
            <p className="mt-5 flex items-center gap-1.5 break-all border-t border-slate-100 pt-4 text-xs text-blue-700">
              {ad.displayUrl} <ExternalLink className="h-3 w-3 shrink-0" />
            </p>
          )}
        </Card>
      </div>

      <Card title="Creative copy">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[ad.headline1, ad.headline2, ad.headline3].map((headline, index) => (
            <div key={`headline-${index}`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Headline {index + 1}</p>
              <p className="mt-1 text-sm text-slate-900">{headline || '—'}</p>
            </div>
          ))}
          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</p>
            <p className="mt-1 text-sm text-slate-900">{ad.description1 || '—'}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
