import { Head, Link } from '@inertiajs/react';
import AdminLayout, { StatusBadge, useAdminUrl } from '../../components/AdminLayout';
import type { Article, AuditLog } from '../../types';

interface Props {
    stats: {
        published: number;
        pending: number;
        drafts: number;
        totalViews: number;
        activeBreaking: number;
    };
    pendingArticles: Article[];
    recentArticles: Article[];
    recentLogs: AuditLog[];
}

export default function Dashboard({
    stats,
    pendingArticles,
    recentArticles,
    recentLogs,
}: Props) {
    const adminUrl = useAdminUrl();
    const cards = [
        { label: 'Published Stories', value: stats.published, accent: 'text-emerald-700' },
        { label: 'Pending Review', value: stats.pending, accent: 'text-amber-700' },
        { label: 'Drafts', value: stats.drafts, accent: 'text-zinc-700' },
        { label: 'Total Reads', value: stats.totalViews.toLocaleString(), accent: 'text-[#D60000]' },
        { label: 'Active Breaking', value: stats.activeBreaking, accent: 'text-rose-700' },
    ];

    return (
        <AdminLayout
            title="Newsroom Dashboard"
            actions={
                <Link
                    href={adminUrl('/articles/create')}
                    className="rounded-md bg-[#D60000] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                >
                    + New Article
                </Link>
            }
        >
            <Head title="Dashboard — Newsroom CMS" />

            <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
                {cards.map((card) => (
                    <div
                        key={card.label}
                        className="rounded-lg border border-zinc-200 bg-white p-4 shadow-2xs"
                    >
                        <div className="text-xs font-medium text-zinc-500">{card.label}</div>
                        <div className={`mt-1 text-2xl font-bold ${card.accent}`}>{card.value}</div>
                    </div>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <section className="rounded-lg border border-zinc-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="font-serif text-lg font-bold text-zinc-900">
                                Pending Desk Review
                            </h2>
                            <Link
                                href={adminUrl('/articles?status=pending_review')}
                                className="text-xs font-medium text-[#D60000] hover:underline"
                            >
                                View queue →
                            </Link>
                        </div>

                        {pendingArticles.length === 0 ? (
                            <p className="text-sm text-zinc-500">
                                No stories waiting in the review queue.
                            </p>
                        ) : (
                            <div className="divide-y divide-zinc-100">
                                {pendingArticles.map((article) => (
                                    <div
                                        key={article.id}
                                        className="flex items-center justify-between gap-4 py-3"
                                    >
                                        <div className="min-w-0">
                                            <Link
                                                href={adminUrl(`/articles/${article.slug}/edit`)}
                                                className="block truncate font-serif text-base font-semibold text-zinc-900 hover:text-[#D60000]"
                                            >
                                                {article.title}
                                            </Link>
                                            <div className="mt-0.5 text-xs text-zinc-500">
                                                {article.category?.name_bn} · By{' '}
                                                {article.author?.name}
                                            </div>
                                        </div>
                                        <Link
                                            href={adminUrl(`/articles/${article.slug}/edit`)}
                                            className="shrink-0 rounded border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 hover:border-[#D60000] hover:text-[#D60000]"
                                        >
                                            Review
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="rounded-lg border border-zinc-200 bg-white p-5">
                        <h2 className="mb-4 font-serif text-lg font-bold text-zinc-900">
                            Recent Stories
                        </h2>
                        <div className="divide-y divide-zinc-100">
                            {recentArticles.map((article) => (
                                <div
                                    key={article.id}
                                    className="flex items-center justify-between gap-4 py-3"
                                >
                                    <div className="min-w-0">
                                        <Link
                                            href={adminUrl(`/articles/${article.slug}/edit`)}
                                            className="block truncate font-medium text-zinc-900 hover:text-[#D60000]"
                                        >
                                            {article.title}
                                        </Link>
                                        <div className="mt-0.5 text-xs text-zinc-500">
                                            {article.category?.name_bn} ·{' '}
                                            {article.view_count.toLocaleString()} reads
                                        </div>
                                    </div>
                                    <StatusBadge status={article.status} />
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <section className="rounded-lg border border-zinc-200 bg-white p-5">
                    <h2 className="mb-4 font-serif text-lg font-bold text-zinc-900">
                        Editorial Audit Trail
                    </h2>
                    <div className="space-y-3">
                        {recentLogs.map((log) => (
                            <div
                                key={log.id}
                                className="border-b border-zinc-100 pb-3 text-xs last:border-b-0"
                            >
                                <div className="font-semibold text-zinc-800">{log.action}</div>
                                <div className="text-zinc-500">
                                    {log.user?.name ?? 'System'} · {log.details ?? log.subject_type}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
