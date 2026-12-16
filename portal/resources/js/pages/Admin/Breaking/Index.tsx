import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Article, BreakingNews } from '../../../types';

interface Props {
    items: BreakingNews[];
    articles: Article[];
}

export default function BreakingIndex({ items, articles }: Props) {
    const [editing, setEditing] = useState<BreakingNews | null>(null);
    const adminUrl = useAdminUrl();

    const { data, setData, reset, processing } = useForm({
        headline: '',
        article_id: '' as string | number,
        priority: 10,
        is_active: true,
    });

    const startEdit = (item: BreakingNews) => {
        setEditing(item);
        setData({
            headline: item.headline,
            article_id: item.article_id ?? '',
            priority: item.priority,
            is_active: item.is_active,
        });
    };

    const cancelEdit = () => {
        setEditing(null);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            headline: data.headline,
            article_id: data.article_id ? Number(data.article_id) : null,
            priority: data.priority,
            is_active: data.is_active,
        };

        if (editing) {
            router.put(adminUrl(`/breaking/${editing.id}`), payload, {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            router.post(adminUrl('/breaking'), payload, {
                onSuccess: () => reset(),
            });
        }
    };

    const toggleActive = (item: BreakingNews) => {
        router.put(adminUrl(`/breaking/${item.id}`), {
            headline: item.headline,
            article_id: item.article_id,
            priority: item.priority,
            is_active: !item.is_active,
        });
    };

    return (
        <AdminLayout title="Breaking News Ticker">
            <Head title="Breaking News — Bartayan News" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            {editing ? 'Edit Breaking Alert' : 'Add Breaking Alert'}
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
                            Ticker Headline *
                        </label>
                        <textarea
                            rows={2}
                            value={data.headline}
                            onChange={(e) => setData('headline', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Link to Article (optional)
                        </label>
                        <select
                            value={data.article_id}
                            onChange={(e) => setData('article_id', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            <option value="">No linked article</option>
                            {articles.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.title}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Priority (higher = first)
                        </label>
                        <input
                            type="number"
                            value={data.priority}
                            onChange={(e) => setData('priority', Number(e.target.value))}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        {editing ? 'Update Breaking Alert' : 'Publish Breaking Ticker'}
                    </button>
                </form>

                <div className="space-y-3 lg:col-span-2">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-4"
                        >
                            <div>
                                <div className="font-serif text-base font-semibold text-zinc-900">
                                    {item.headline}
                                </div>
                                <div className="mt-1 text-xs text-zinc-500">
                                    Priority {item.priority} ·{' '}
                                    {item.is_active ? 'Active on ticker' : 'Paused'}
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3 text-xs">
                                <button
                                    type="button"
                                    onClick={() => startEdit(item)}
                                    className="cursor-pointer font-medium text-zinc-700 hover:text-[#D60000]"
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleActive(item)}
                                    className={`cursor-pointer rounded px-3 py-1 font-medium ${
                                        item.is_active
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-zinc-100 text-zinc-600'
                                    }`}
                                >
                                    {item.is_active ? 'Active' : 'Paused'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.delete(adminUrl(`/breaking/${item.id}`))}
                                    className="cursor-pointer text-rose-600 hover:underline"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </AdminLayout>
    );
}
