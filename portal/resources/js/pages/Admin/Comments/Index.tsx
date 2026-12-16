import { Head, Link, router } from '@inertiajs/react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Comment } from '../../../types';

interface Props {
    comments: Comment[];
}

export default function CommentsIndex({ comments }: Props) {
    const adminUrl = useAdminUrl();
    const moderate = (id: number, status: string) => {
        router.put(adminUrl(`/comments/${id}`), { status });
    };

    return (
        <AdminLayout title="Reader Comments Moderation">
            <Head title="Comments — Bartayan News" />

            <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                {comments.length === 0 ? (
                    <div className="p-8 text-center text-sm text-zinc-500">
                        No reader comments submitted yet.
                    </div>
                ) : (
                    <table className="min-w-full divide-y divide-zinc-200 text-sm">
                        <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase text-zinc-500">
                            <tr>
                                <th className="px-4 py-3">Reader</th>
                                <th className="px-4 py-3">Comment & Story</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Moderation</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {comments.map((c) => (
                                <tr key={c.id}>
                                    <td className="px-4 py-3 font-medium text-zinc-900">
                                        {c.user?.name ?? 'Reader'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="text-zinc-800">{c.body}</p>
                                        {c.article && (
                                            <Link
                                                href={`/news/${c.article.slug}`}
                                                className="mt-1 inline-block text-xs text-[#D60000] hover:underline"
                                            >
                                                {c.article.title}
                                            </Link>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                c.status === 'approved'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : c.status === 'pending'
                                                      ? 'bg-amber-50 text-amber-700'
                                                      : 'bg-zinc-100 text-zinc-600'
                                            }`}
                                        >
                                            {c.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex gap-2 text-xs font-medium">
                                            {c.status !== 'approved' && (
                                                <button
                                                    type="button"
                                                    onClick={() => moderate(c.id, 'approved')}
                                                    className="cursor-pointer text-emerald-700 hover:underline"
                                                >
                                                    Approve
                                                </button>
                                            )}
                                            {c.status !== 'hidden' && (
                                                <button
                                                    type="button"
                                                    onClick={() => moderate(c.id, 'hidden')}
                                                    className="cursor-pointer text-amber-700 hover:underline"
                                                >
                                                    Hide
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(adminUrl(`/comments/${c.id}`))
                                                }
                                                className="cursor-pointer text-rose-600 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </AdminLayout>
    );
}
