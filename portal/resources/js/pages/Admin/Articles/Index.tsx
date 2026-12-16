import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { StatusBadge, useAdminUrl, usePermission } from '../../../components/AdminLayout';
import type { Article } from '../../../types';

interface Props {
    articles: Article[];
    filters: {
        status: string;
        q: string;
    };
}

const STATUS_TABS = [
    { key: 'all', label: 'All' },
    { key: 'draft', label: 'Drafts' },
    { key: 'pending_review', label: 'Pending Review' },
    { key: 'changes_requested', label: 'Changes Requested' },
    { key: 'approved', label: 'Approved' },
    { key: 'published', label: 'Published' },
    { key: 'archived', label: 'Archived' },
];

export default function ArticlesIndex({ articles, filters }: Props) {
    const [q, setQ] = useState(filters.q);
    const { can } = usePermission();
    const adminUrl = useAdminUrl();

    const applyFilter = (status: string, search: string) => {
        router.get(adminUrl('/articles'), { status, q: search }, { preserveState: true });
    };

    const handleDelete = (slug: string, title: string) => {
        if (confirm(`Delete "${title}"?`)) {
            router.delete(adminUrl(`/articles/${slug}`));
        }
    };

    return (
        <AdminLayout
            title="Articles"
            actions={
                can('articles.create') && (
                    <Link
                        href={adminUrl('/articles/create')}
                        className="rounded-md bg-[#D60000] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        + Compose Story
                    </Link>
                )
            }
        >
            <Head title="Articles — Newsroom CMS" />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-1.5">
                    {STATUS_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => applyFilter(tab.key, q)}
                            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition ${
                                filters.status === tab.key
                                    ? 'bg-zinc-900 text-white'
                                    : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilter(filters.status, q);
                    }}
                    className="flex gap-2"
                >
                    <input
                        type="text"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search headlines..."
                        className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-[#D60000] focus:outline-none"
                    />
                    <button
                        type="submit"
                        className="cursor-pointer rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                        Search
                    </button>
                </form>
            </div>

            <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                <table className="min-w-full divide-y divide-zinc-200 text-sm">
                    <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        <tr>
                            <th className="px-4 py-3">Headline</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Author</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Reads</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                        {articles.map((article) => (
                            <tr key={article.id} className="hover:bg-zinc-50/70">
                                <td className="px-4 py-3">
                                    <Link
                                        href={adminUrl(`/articles/${article.slug}/edit`)}
                                        className="font-serif font-semibold text-zinc-900 hover:text-[#D60000]"
                                    >
                                        {article.title}
                                    </Link>
                                    <div className="mt-0.5 text-xs text-zinc-400">
                                        /{article.slug}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-zinc-600">
                                    {article.category?.name_bn}
                                </td>
                                <td className="px-4 py-3 text-zinc-600">{article.author?.name}</td>
                                <td className="px-4 py-3">
                                    <StatusBadge status={article.status} />
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-xs text-zinc-600">
                                    {article.view_count.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <div className="inline-flex items-center gap-3 text-xs font-medium">
                                        <Link
                                            href={adminUrl(`/articles/${article.slug}/edit`)}
                                            className="text-zinc-700 hover:text-[#D60000]"
                                        >
                                            Edit
                                        </Link>
                                        {article.status === 'published' && (
                                            <Link
                                                href={`/news/${article.slug}`}
                                                className="text-emerald-700 hover:underline"
                                            >
                                                View
                                            </Link>
                                        )}
                                        {can('articles.delete') && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDelete(article.slug, article.title)
                                                }
                                                className="cursor-pointer text-rose-600 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AdminLayout>
    );
}
