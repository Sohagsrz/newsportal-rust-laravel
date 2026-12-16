import { Head, Link } from '@inertiajs/react';
import PortalLayout from '../../components/PortalLayout';
import RichBody from '../../components/RichBody';
import type { Article } from '../../types';

interface Props {
    article: Article;
    relatedArticles: Article[];
    mostReadArticles: Article[];
}

export default function ArticleDetail({
    article,
    relatedArticles,
    mostReadArticles,
}: Props) {
    const wordCount = article.body.trim() ? article.body.trim().split(/\s+/).length : 0;
    const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

    return (
        <PortalLayout activeCategorySlug={article.category?.slug}>
            <Head title={`${article.title} — Bartayan News`} />

            <div className="grid gap-10 lg:grid-cols-12">
                <article className="lg:col-span-8">
                    {/* Breadcrumb */}
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-zinc-500">
                        <Link href="/" className="hover:text-[#D60000]">
                            হোম
                        </Link>
                        <span>/</span>
                        {article.category && (
                            <Link
                                href={`/category/${article.category.slug}`}
                                className="text-[#D60000] hover:underline"
                            >
                                {article.category.name_bn}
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
                            <span className="font-bold text-zinc-900">
                                {article.author?.name ?? 'নিজস্ব প্রতিবেদক'}
                            </span>
                            {article.author?.designation && (
                                <span className="ml-1.5 text-zinc-500">
                                    · {article.author.designation}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <span>{readMinutes} মিনিট পাঠ</span>
                            <span>·</span>
                            <span>{article.view_count.toLocaleString()} বার পঠিত</span>
                        </div>
                    </div>

                    {article.featured_image && (
                        <figure className="mb-6">
                            <img
                                src={article.featured_image}
                                alt={article.title}
                                className="w-full bg-zinc-100 object-cover"
                            />
                            {(article.image_caption || article.image_credit) && (
                                <figcaption className="mt-2 border-b border-zinc-200 pb-2 text-xs text-zinc-500">
                                    {article.image_caption}
                                    {article.image_credit && (
                                        <span className="ml-2 font-medium text-zinc-700">
                                            | ছবি: {article.image_credit}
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

                    {article.tags && article.tags.length > 0 && (
                        <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-4">
                            <span className="text-xs font-semibold text-zinc-500">বিষয়:</span>
                            {article.tags.map((tag) => (
                                <Link
                                    key={tag.id}
                                    href={`/search?q=${encodeURIComponent(tag.name)}`}
                                    className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 hover:border-[#D60000] hover:text-[#D60000]"
                                >
                                    #{tag.name}
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Related Articles */}
                    {relatedArticles.length > 0 && (
                        <section className="mt-12 border-t-2 border-zinc-900 pt-6">
                            <h2 className="mb-5 font-serif text-xl font-bold text-[#111111]">
                                আরও পড়ুন
                            </h2>
                            <div className="grid gap-6 sm:grid-cols-2">
                                {relatedArticles.map((rel) => (
                                    <Link
                                        key={rel.id}
                                        href={`/news/${rel.slug}`}
                                        className="group flex gap-3 border-b border-zinc-100 pb-4"
                                    >
                                        {rel.featured_image && (
                                            <img
                                                src={rel.featured_image}
                                                alt={rel.title}
                                                className="h-20 w-28 shrink-0 object-cover"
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

                <aside className="lg:col-span-4">
                    <div className="sticky top-16 border border-zinc-200 bg-[#FAF9F6] p-5">
                        <h2 className="mb-4 border-b-2 border-[#D60000] pb-2 font-serif text-lg font-bold text-zinc-900">
                            সর্বাধিক পঠিত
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
