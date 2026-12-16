import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { StatusBadge, usePermission } from '../../../components/AdminLayout';
import type { Article, Category } from '../../../types';

interface Props {
    article: Article | null;
    categories: Category[];
}

export default function ArticleEditor({ article, categories }: Props) {
    const { can } = usePermission();
    const [note, setNote] = useState('');

    const { data, setData, post, put, processing, errors } = useForm({
        title: article?.title ?? '',
        subtitle: article?.subtitle ?? '',
        kicker: article?.kicker ?? '',
        slug: article?.slug ?? '',
        summary: article?.summary ?? '',
        body: article?.body ?? '',
        category_id: article?.category_id ?? categories[0]?.id ?? 1,
        language: article?.language ?? 'bn',
        featured_image: article?.featured_image ?? '',
        image_caption: article?.image_caption ?? '',
        image_credit: article?.image_credit ?? '',
        is_breaking: article?.is_breaking ?? false,
        is_featured: article?.is_featured ?? false,
    });

    const generateSlug = (val: string) =>
        val
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '') || `story-${Date.now()}`;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (article) {
            put(`/admin/articles/${article.slug}`);
        } else {
            post('/admin/articles');
        }
    };

    const transition = (status: string) => {
        if (!article) return;
        router.post(`/admin/articles/${article.slug}/workflow`, { status, note });
    };

    return (
        <AdminLayout
            title={article ? 'Edit Story' : 'Compose New Story'}
            actions={
                <div className="flex items-center gap-2">
                    {article && <StatusBadge status={article.status} />}
                    {article?.status === 'published' && (
                        <Link
                            href={`/news/${article.slug}`}
                            className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                            View Live →
                        </Link>
                    )}
                </div>
            }
        >
            <Head title={article ? `Edit: ${article.title}` : 'New Story — Newsroom CMS'} />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-2"
                >
                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Kicker / Shoulder
                            </label>
                            <input
                                type="text"
                                value={data.kicker}
                                onChange={(e) => setData('kicker', e.target.value)}
                                placeholder="e.g. বিশেষ প্রতিবেদন"
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Category
                            </label>
                            <select
                                value={data.category_id}
                                onChange={(e) => setData('category_id', Number(e.target.value))}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            >
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name_bn} ({cat.name})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Headline *
                        </label>
                        <input
                            type="text"
                            value={data.title}
                            onChange={(e) => {
                                const val = e.target.value;
                                setData('title', val);
                                if (!article && !data.slug) {
                                    setData('slug', generateSlug(val));
                                }
                            }}
                            className="w-full rounded border border-zinc-300 px-3 py-2 font-serif text-lg font-semibold focus:border-[#D60000] focus:outline-none"
                            required
                        />
                        {errors.title && (
                            <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Sub-headline
                        </label>
                        <input
                            type="text"
                            value={data.subtitle}
                            onChange={(e) => setData('subtitle', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                        />
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                URL Slug *
                            </label>
                            <input
                                type="text"
                                value={data.slug}
                                onChange={(e) => setData('slug', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 font-mono text-xs focus:border-[#D60000] focus:outline-none"
                                required
                            />
                            {errors.slug && (
                                <p className="mt-1 text-xs text-rose-600">{errors.slug}</p>
                            )}
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Language
                            </label>
                            <select
                                value={data.language}
                                onChange={(e) => setData('language', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            >
                                <option value="bn">বাংলা (bn)</option>
                                <option value="en">English (en)</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Lead Summary *
                        </label>
                        <textarea
                            rows={2}
                            value={data.summary}
                            onChange={(e) => setData('summary', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Story Body *
                        </label>
                        <textarea
                            rows={12}
                            value={data.body}
                            onChange={(e) => setData('body', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm leading-relaxed focus:border-[#D60000] focus:outline-none"
                            required
                        />
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        <div className="md:col-span-3">
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Featured Image URL
                            </label>
                            <input
                                type="url"
                                value={data.featured_image}
                                onChange={(e) => setData('featured_image', e.target.value)}
                                placeholder="https://..."
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Photo Caption
                            </label>
                            <input
                                type="text"
                                value={data.image_caption}
                                onChange={(e) => setData('image_caption', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Photo Credit
                            </label>
                            <input
                                type="text"
                                value={data.image_credit}
                                onChange={(e) => setData('image_credit', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-6 pt-1 text-sm">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={data.is_featured}
                                onChange={(e) => setData('is_featured', e.target.checked)}
                            />
                            Featured Story
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={data.is_breaking}
                                onChange={(e) => setData('is_breaking', e.target.checked)}
                            />
                            Breaking Flag
                        </label>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
                        <Link
                            href="/admin/articles"
                            className="rounded border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                        >
                            Back
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded bg-zinc-900 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                        >
                            {processing ? 'Saving...' : article ? 'Save Changes' : 'Save Draft'}
                        </button>
                    </div>
                </form>

                <div className="space-y-6">
                    {article && (
                        <section className="rounded-lg border border-zinc-200 bg-white p-5">
                            <h2 className="mb-3 font-serif text-lg font-bold text-zinc-900">
                                Editorial Workflow
                            </h2>
                            <div className="mb-3 text-xs text-zinc-500">
                                Current Status: <StatusBadge status={article.status} />
                            </div>

                            <textarea
                                rows={2}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Editorial note (optional)..."
                                className="mb-3 w-full rounded border border-zinc-300 px-3 py-2 text-xs focus:border-[#D60000] focus:outline-none"
                            />

                            <div className="flex flex-col gap-2">
                                {can('articles.submit') &&
                                    (article.status === 'draft' ||
                                        article.status === 'changes_requested') && (
                                        <button
                                            type="button"
                                            onClick={() => transition('pending_review')}
                                            className="cursor-pointer rounded bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                                        >
                                            Submit for Desk Review
                                        </button>
                                    )}

                                {can('articles.review') &&
                                    article.status === 'pending_review' && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => transition('approved')}
                                                className="cursor-pointer rounded bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                                            >
                                                Approve Story
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => transition('changes_requested')}
                                                className="cursor-pointer rounded border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                            >
                                                Request Changes
                                            </button>
                                        </>
                                    )}

                                {can('articles.publish') &&
                                    article.status !== 'published' && (
                                        <button
                                            type="button"
                                            onClick={() => transition('published')}
                                            className="cursor-pointer rounded bg-[#D60000] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                                        >
                                            Publish Now
                                        </button>
                                    )}

                                {can('articles.publish') &&
                                    article.status === 'published' && (
                                        <button
                                            type="button"
                                            onClick={() => transition('archived')}
                                            className="cursor-pointer rounded border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                                        >
                                            Archive Story
                                        </button>
                                    )}
                            </div>
                        </section>
                    )}

                    {article?.revisions && article.revisions.length > 0 && (
                        <section className="rounded-lg border border-zinc-200 bg-white p-5">
                            <h2 className="mb-3 font-serif text-lg font-bold text-zinc-900">
                                Revision History
                            </h2>
                            <div className="space-y-3">
                                {article.revisions.map((rev) => (
                                    <div
                                        key={rev.id}
                                        className="border-b border-zinc-100 pb-2 text-xs last:border-b-0"
                                    >
                                        <div className="flex items-center justify-between">
                                            <StatusBadge status={rev.status} />
                                        </div>
                                        {rev.note && (
                                            <div className="mt-1 text-zinc-600">{rev.note}</div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
