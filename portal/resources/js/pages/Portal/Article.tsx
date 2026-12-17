import { Link, router, useForm, usePage } from '@inertiajs/react';
import AdSlot from '../../components/AdSlot';
import LazyImage from '../../components/LazyImage';
import PortalLayout from '../../components/PortalLayout';
import RichBody from '../../components/RichBody';
import type { Article, Comment, SharedProps } from '../../types';

interface Props {
    article: Article;
    relatedArticles: Article[];
    mostReadArticles: Article[];
    comments: Comment[];
}

export default function ArticleDetail({
    article,
    relatedArticles,
    mostReadArticles,
    comments,
}: Props) {
    const { auth, locale, status } = usePage<SharedProps>().props;
    const isEn = locale === 'en';
    const wordCount = article.body.trim() ? article.body.trim().split(/\s+/).length : 0;
    const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

    const { data, setData, post, reset, processing, errors } = useForm({
        body: '',
    });

    const submitComment = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/news/${article.slug}/comments`, {
            preserveScroll: true,
            onSuccess: () => reset('body'),
        });
    };

    const canModerate =
        auth.roles.includes('super_admin') ||
        auth.permissions.includes('articles.review') ||
        auth.permissions.includes('articles.publish');

    return (
        <PortalLayout activeCategorySlug={article.category?.slug}>
            <div className="grid gap-10 lg:grid-cols-12">
                <article className="lg:col-span-8">
                    {/* Breadcrumb */}
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-zinc-500">
                        <Link href="/" className="hover:text-[#D60000]">
                            {isEn ? 'Home' : 'হোম'}
                        </Link>
                        <span>/</span>
                        {article.category && (
                            <Link
                                href={`/category/${article.category.slug}`}
                                className="text-[#D60000] hover:underline"
                            >
                                {isEn ? article.category.name : article.category.name_bn}
                            </Link>
                        )}
                    </div>

                    {article.kicker && (
                        <div className="mb-2 text-sm font-bold text-[#D60000]">
                            {article.kicker}
                        </div>
                    )}

                    <h1 className="font-serif text-3xl font-extrabold leading-tight text-[#111111] sm:text-4xl">
                        {article.title}
                    </h1>

                    {article.subtitle && (
                        <p className="mt-3 text-lg leading-relaxed text-zinc-600">
                            {article.subtitle}
                        </p>
                    )}

                    <div className="my-5 flex flex-wrap items-center justify-between gap-3 border-y border-zinc-200 py-3 text-xs text-zinc-600">
                        <div>
                            {article.author ? (
                                <Link
                                    href={`/author/${article.author.id}`}
                                    className="font-bold text-zinc-900 hover:text-[#D60000] hover:underline"
                                >
                                    {article.author.name}
                                </Link>
                            ) : (
                                <span className="font-bold text-zinc-900">
                                    {isEn ? 'Staff Reporter' : 'নিজস্ব প্রতিবেদক'}
                                </span>
                            )}
                            {article.author?.designation && (
                                <span className="ml-1.5 text-zinc-500">
                                    · {article.author.designation}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <span>
                                {readMinutes} {isEn ? 'min read' : 'মিনিট পাঠ'}
                            </span>
                            <span>·</span>
                            <span>
                                {article.view_count.toLocaleString()} {isEn ? 'reads' : 'বার পঠিত'}
                            </span>
                        </div>
                    </div>

                    {article.featured_image && (
                        <figure className="mb-6">
                            <LazyImage
                                src={article.featured_image}
                                alt={article.title}
                                className="w-full object-cover"
                            />
                            {(article.image_caption || article.image_credit) && (
                                <figcaption className="mt-2 border-b border-zinc-200 pb-2 text-xs text-zinc-500">
                                    {article.image_caption}
                                    {article.image_credit && (
                                        <span className="ml-2 font-medium text-zinc-700">
                                            | {isEn ? 'Photo:' : 'ছবি:'} {article.image_credit}
                                        </span>
                                    )}
                                </figcaption>
                            )}
                        </figure>
                    )}

                    <div className="mb-6 border-l-4 border-[#D60000] bg-zinc-50 px-4 py-3 text-base font-medium leading-relaxed text-zinc-800">
                        {article.summary}
                    </div>

                    <RichBody content={article.body} />

                    <AdSlot placement="article_inline" className="my-8" />

                    {article.tags && article.tags.length > 0 && (
                        <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-4">
                            <span className="text-xs font-semibold text-zinc-500">
                                {isEn ? 'Topics:' : 'বিষয়:'}
                            </span>
                            {article.tags.map((tag) => (
                                <Link
                                    key={tag.id}
                                    href={`/tag/${tag.slug}`}
                                    className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 hover:border-[#D60000] hover:text-[#D60000]"
                                >
                                    #{tag.name}
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Reader Comments Section */}
                    <section className="mt-10 border-t-2 border-zinc-900 pt-6">
                        <h2 className="mb-4 font-serif text-xl font-bold text-[#111111]">
                            {isEn ? `Comments (${comments.length})` : `পাঠকের মন্তব্য (${comments.length})`}
                        </h2>

                        {status && (
                            <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                                {status}
                            </div>
                        )}

                        {auth.user ? (
                            <form onSubmit={submitComment} className="mb-6 space-y-3">
                                <textarea
                                    rows={3}
                                    value={data.body}
                                    onChange={(e) => setData('body', e.target.value)}
                                    placeholder={
                                        isEn
                                            ? 'Share your thoughts on this story...'
                                            : 'এই প্রতিবেদন সম্পর্কে আপনার মতামত লিখুন...'
                                    }
                                    className="w-full rounded border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#D60000] focus:outline-none"
                                    required
                                />
                                {errors.body && (
                                    <p className="text-xs text-rose-600">{errors.body}</p>
                                )}
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-zinc-500">
                                        {isEn ? 'Commenting as' : 'মন্তব্য করছেন:'}{' '}
                                        <strong className="text-zinc-800">{auth.user.name}</strong>
                                    </span>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="cursor-pointer rounded bg-[#D60000] px-5 py-2 text-xs font-semibold text-white hover:bg-[#A80000] disabled:opacity-50"
                                    >
                                        {processing
                                            ? isEn
                                                ? 'Posting...'
                                                : 'জমা হচ্ছে...'
                                            : isEn
                                              ? 'Post Comment'
                                              : 'মন্তব্য জমা দিন'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="mb-6 rounded border border-zinc-200 bg-[#FAF9F6] p-4 text-sm text-zinc-700">
                                <p className="mb-2 font-medium">
                                    {isEn
                                        ? 'Sign in or create a free reader account to join the discussion.'
                                        : 'মন্তব্য করতে অনুগ্রহ করে লগইন অথবা নতুন পাঠক হিসেবে নিবন্ধন করুন।'}
                                </p>
                                <div className="flex gap-3 text-xs font-semibold">
                                    <Link
                                        href="/login"
                                        className="rounded bg-[#D60000] px-4 py-1.5 text-white hover:bg-[#A80000]"
                                    >
                                        {isEn ? 'Sign In' : 'লগইন'}
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="rounded border border-zinc-300 bg-white px-4 py-1.5 text-zinc-800 hover:bg-zinc-50"
                                    >
                                        {isEn ? 'Register' : 'নিবন্ধন করুন'}
                                    </Link>
                                </div>
                            </div>
                        )}

                        {comments.length === 0 ? (
                            <p className="text-sm text-zinc-500">
                                {isEn
                                    ? 'No comments yet. Be the first to share your thoughts.'
                                    : 'এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি করুন।'}
                            </p>
                        ) : (
                            <div className="divide-y divide-zinc-200">
                                {comments.map((c) => (
                                    <div key={c.id} className="py-4">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-zinc-900">
                                                {c.user?.name ?? 'Reader'}
                                            </span>
                                            {(auth.user?.id === c.user_id || canModerate) && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.delete(`/comments/${c.id}`, {
                                                            preserveScroll: true,
                                                        })
                                                    }
                                                    className="cursor-pointer text-xs text-rose-600 hover:underline"
                                                >
                                                    {isEn ? 'Delete' : 'মুছে ফেলুন'}
                                                </button>
                                            )}
                                        </div>
                                        <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                                            {c.body}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Related Articles */}
                    {relatedArticles.length > 0 && (
                        <section className="mt-12 border-t-2 border-zinc-900 pt-6">
                            <h2 className="mb-5 font-serif text-xl font-bold text-[#111111]">
                                {isEn ? 'Related Stories' : 'আরও পড়ুন'}
                            </h2>
                            <div className="grid gap-6 sm:grid-cols-2">
                                {relatedArticles.map((rel) => (
                                    <Link
                                        key={rel.id}
                                        href={`/news/${rel.slug}`}
                                        className="group flex gap-3 border-b border-zinc-100 pb-4"
                                    >
                                        {rel.featured_image && (
                                            <LazyImage
                                                src={rel.featured_image}
                                                alt={rel.title}
                                                wrapperClassName="shrink-0"
                                                className="h-20 w-28 object-cover"
                                            />
                                        )}
                                        <h3 className="font-serif text-sm font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                            {rel.title}
                                        </h3>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}
                </article>

                <aside className="space-y-6 lg:col-span-4">
                    <AdSlot placement="sidebar_rect" />
                    <div className="sticky top-16 border border-zinc-200 bg-[#FAF9F6] p-5">
                        <h2 className="mb-4 border-b-2 border-[#D60000] pb-2 font-serif text-lg font-bold text-zinc-900">
                            {isEn ? 'Most Read' : 'সর্বাধিক পঠিত'}
                        </h2>
                        <div className="divide-y divide-zinc-200">
                            {mostReadArticles.map((item, idx) => (
                                <Link
                                    key={item.id}
                                    href={`/news/${item.slug}`}
                                    className="group flex items-start gap-3 py-3"
                                >
                                    <span className="font-serif text-lg font-bold text-zinc-400 group-hover:text-[#D60000]">
                                        {idx + 1}
                                    </span>
                                    <h3 className="font-serif text-sm font-semibold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                        {item.title}
                                    </h3>
                                </Link>
                            ))}
                        </div>
                    </div>
                </aside>
            </div>
        </PortalLayout>
    );
}
