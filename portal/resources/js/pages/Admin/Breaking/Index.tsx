import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '../../../components/AdminLayout';
import type { Article, BreakingNews } from '../../../types';

interface Props {
    items: BreakingNews[];
    articles: Article[];
}

export default function BreakingIndex({ items, articles }: Props) {
    const { data, setData, post, reset, processing } = useForm({
        headline: '',
        article_id: '' as string | number,
        priority: 10,
        is_active: true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            '/admin/breaking',
            {
                headline: data.headline,
                article_id: data.article_id ? Number(data.article_id) : null,
                priority: data.priority,
                is_active: data.is_active,
            },
            { onSuccess: () => reset() },
        );
    };

    const toggleActive = (item: BreakingNews) => {
        router.put(`/admin/breaking/${item.id}`, {
            headline: item.headline,
            article_id: item.article_id,
            priority: item.priority,
            is_active: !item.is_active,
        });
    };

    return (
        <AdminLayout title="Breaking News Ticker">
            <Head title="Breaking News — Newsroom CMS" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <h2 className="font-serif text-lg font-bold text-zinc-900">
                        Add Breaking Alert
                    </h2>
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
                        Publish Breaking Ticker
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
                            <div className="flex shrink-0 items-center gap-2 text-xs">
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
                                    onClick={() => router.delete(`/admin/breaking/${item.id}`)}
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
