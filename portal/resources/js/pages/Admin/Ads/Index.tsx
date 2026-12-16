import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import ImageUploader from '../../../components/ImageUploader';
import type { Ad } from '../../../types';

interface Props {
    ads: Ad[];
}

const PLACEMENTS = [
    { key: 'header_leaderboard', label: 'Header Leaderboard (728×90)' },
    { key: 'home_mid_banner', label: 'Homepage Mid Banner (970×90)' },
    { key: 'sidebar_rect', label: 'Sidebar Rectangle (300×250)' },
    { key: 'article_inline', label: 'Article Inline Banner (728×90)' },
    { key: 'footer_banner', label: 'Footer Banner (970×90)' },
];

export default function AdsIndex({ ads }: Props) {
    const [editing, setEditing] = useState<Ad | null>(null);
    const adminUrl = useAdminUrl();

    const { data, setData, post, put, reset, processing } = useForm({
        title: '',
        advertiser: '',
        placement: 'sidebar_rect',
        ad_type: 'image',
        image_url: '',
        target_url: '',
        html_code: '',
        starts_at: '',
        ends_at: '',
        priority: 10,
        is_active: true,
    });

    const startEdit = (ad: Ad) => {
        setEditing(ad);
        setData({
            title: ad.title,
            advertiser: ad.advertiser ?? '',
            placement: ad.placement,
            ad_type: ad.ad_type,
            image_url: ad.image_url ?? '',
            target_url: ad.target_url ?? '',
            html_code: ad.html_code ?? '',
            starts_at: ad.starts_at ? ad.starts_at.slice(0, 16) : '',
            ends_at: ad.ends_at ? ad.ends_at.slice(0, 16) : '',
            priority: ad.priority,
            is_active: ad.is_active,
        });
    };

    const cancelEdit = () => {
        setEditing(null);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(adminUrl(`/ads/${editing.id}`), {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            post(adminUrl('/ads'), { onSuccess: () => reset() });
        }
    };

    const toggleActive = (ad: Ad) => {
        router.put(adminUrl(`/ads/${ad.id}`), {
            title: ad.title,
            advertiser: ad.advertiser ?? '',
            placement: ad.placement,
            ad_type: ad.ad_type,
            image_url: ad.image_url ?? '',
            target_url: ad.target_url ?? '',
            html_code: ad.html_code ?? '',
            starts_at: ad.starts_at ?? '',
            ends_at: ad.ends_at ?? '',
            priority: ad.priority,
            is_active: !ad.is_active,
        });
    };

    const placementLabel = (key: string) =>
        PLACEMENTS.find((p) => p.key === key)?.label ?? key;

    return (
        <AdminLayout title="Ads Manager & Placements">
            <Head title="Ads Manager — Bartayan News" />

            <div className="grid gap-6 xl:grid-cols-12">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5 xl:col-span-4"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            {editing ? 'Edit Ad Campaign' : 'Create Ad Campaign'}
                        </h2>
                        {editing && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                                className="cursor-pointer text-xs font-medium text-zinc-500 hover:text-zinc-900"
                            >
                                Cancel
                            </button>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Campaign Title *
                        </label>
                        <input
                            type="text"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Advertiser / Brand
                            </label>
                            <input
                                type="text"
                                value={data.advertiser}
                                onChange={(e) => setData('advertiser', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Priority
                            </label>
                            <input
                                type="number"
                                value={data.priority}
                                onChange={(e) => setData('priority', Number(e.target.value))}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Ad Placement Slot (Space) *
                        </label>
                        <select
                            value={data.placement}
                            onChange={(e) => setData('placement', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            {PLACEMENTS.map((p) => (
                                <option key={p.key} value={p.key}>
                                    {p.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Creative Type
                        </label>
                        <select
                            value={data.ad_type}
                            onChange={(e) => setData('ad_type', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            <option value="image">Banner Image + Target URL</option>
                            <option value="html">Custom HTML / CSS / JS Code</option>
                        </select>
                    </div>

                    {data.ad_type === 'image' ? (
                        <>
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                    Banner Image (Upload or Paste URL) *
                                </label>
                                <div className="flex flex-wrap items-start gap-2">
                                    <input
                                        type="text"
                                        value={data.image_url}
                                        onChange={(e) => setData('image_url', e.target.value)}
                                        className="flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
                                        required
                                    />
                                    <ImageUploader
                                        label="Upload"
                                        onUploaded={(url) => setData('image_url', url)}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                    Target Click URL
                                </label>
                                <input
                                    type="url"
                                    value={data.target_url}
                                    onChange={(e) => setData('target_url', e.target.value)}
                                    placeholder="https://..."
                                    className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                                />
                            </div>
                        </>
                    ) : (
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Custom HTML / CSS / JS Ad Code *
                            </label>
                            <textarea
                                rows={6}
                                value={data.html_code}
                                onChange={(e) => setData('html_code', e.target.value)}
                                placeholder={'<style>...</style>\n<div>...</div>\n<script>...</script>'}
                                className="w-full rounded border border-zinc-300 px-3 py-2 font-mono text-xs"
                                required
                            />
                            <p className="mt-1 text-[11px] text-zinc-500">
                                Supports HTML markup, &lt;style&gt; CSS blocks, and &lt;script&gt; JS tags (inline or external src).
                            </p>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Start Time (Duration)
                            </label>
                            <input
                                type="datetime-local"
                                value={data.starts_at}
                                onChange={(e) => setData('starts_at', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                End Time (Duration)
                            </label>
                            <input
                                type="datetime-local"
                                value={data.ends_at}
                                onChange={(e) => setData('ends_at', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        {editing ? 'Update Ad Campaign' : 'Launch Ad Campaign'}
                    </button>
                </form>

                <div className="space-y-4 xl:col-span-8">
                    {ads.map((ad) => {
                        const ctr =
                            ad.impressions > 0
                                ? ((ad.clicks / ad.impressions) * 100).toFixed(2)
                                : '0.00';
                        return (
                            <div
                                key={ad.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-4"
                            >
                                <div className="flex items-center gap-4">
                                    {ad.image_url ? (
                                        <img
                                            src={ad.image_url}
                                            alt={ad.title}
                                            className="h-16 w-28 rounded border border-zinc-200 object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-16 w-28 items-center justify-center rounded border border-zinc-200 bg-zinc-50 font-mono text-xs text-zinc-500">
                                            HTML Ad
                                        </div>
                                    )}
                                    <div>
                                        <div className="font-serif text-base font-bold text-zinc-900">
                                            {ad.title}
                                            {ad.advertiser && (
                                                <span className="ml-2 text-xs font-normal text-zinc-500">
                                                    by {ad.advertiser}
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-0.5 text-xs font-medium text-[#D60000]">
                                            {placementLabel(ad.placement)} · Priority {ad.priority}
                                        </div>
                                        <div className="mt-1 flex flex-wrap gap-3 text-xs text-zinc-500">
                                            <span>
                                                Impressions:{' '}
                                                <strong className="text-zinc-800">
                                                    {ad.impressions.toLocaleString()}
                                                </strong>
                                            </span>
                                            <span>
                                                Clicks:{' '}
                                                <strong className="text-zinc-800">
                                                    {ad.clicks.toLocaleString()}
                                                </strong>
                                            </span>
                                            <span>
                                                CTR: <strong className="text-zinc-800">{ctr}%</strong>
                                            </span>
                                        </div>
                                        {(ad.starts_at || ad.ends_at) && (
                                            <div className="mt-1 font-mono text-[11px] text-zinc-400">
                                                Schedule: {ad.starts_at ?? 'Immediate'} →{' '}
                                                {ad.ends_at ?? 'No End'}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-3 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => startEdit(ad)}
                                        className="cursor-pointer font-medium text-zinc-700 hover:text-[#D60000]"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleActive(ad)}
                                        className={`cursor-pointer rounded px-2.5 py-1 font-medium ${
                                            ad.is_active
                                                ? 'bg-emerald-50 text-emerald-700'
                                                : 'bg-zinc-100 text-zinc-600'
                                        }`}
                                    >
                                        {ad.is_active ? 'Active' : 'Paused'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => router.delete(adminUrl(`/ads/${ad.id}`))}
                                        className="cursor-pointer text-rose-600 hover:underline"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </AdminLayout>
    );
}
