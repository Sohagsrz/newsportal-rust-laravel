import { Link } from '@inertiajs/react';
import LazyImage from '../../components/LazyImage';
import PortalLayout from '../../components/PortalLayout';
import TimeAgo from '../../components/TimeAgo';
import type { Article, Category } from '../../types';

interface Props {
    category: Category;
    articles: Article[];
    mostReadArticles: Article[];
}

export default function CategoryPage({ category, articles, mostReadArticles }: Props) {
    return (
        <PortalLayout activeCategorySlug={category.slug}>
            <div className="mb-8 border-b-2 border-[#D60000] pb-3">
                <h1 className="font-serif text-3xl font-extrabold text-[#111111]">
                    {category.name_bn}
                    <span className="ml-3 text-base font-normal text-zinc-500">
                        {category.name}
                    </span>
                </h1>
                {category.description && (
                    <p className="mt-1 text-sm text-zinc-600">{category.description}</p>
                )}
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8">
                    {articles.length === 0 ? (
                        <p className="text-sm text-zinc-500">
                            এই বিভাগে এখনো কোনো প্রকাশিত সংবাদ নেই।
                        </p>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2">
                            {articles.map((article) => (
                                <article
                                    key={article.id}
                                    className="group border-b border-zinc-200 pb-5"
                                >
                                    <Link href={`/news/${article.slug}`} className="block">
                                        {article.featured_image && (
                                            <LazyImage
                                                src={article.featured_image}
                                                alt={article.title}
                                                wrapperClassName="mb-3"
                                                className="h-48 w-full object-cover"
                                            />
                                        )}
                                        <h2 className="font-serif text-lg font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                            {article.title}
                                        </h2>
                                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                                            {article.summary}
                                        </p>
                                        <div className="mt-2 text-[11px] text-zinc-500">
                                            <TimeAgo
                                                date={
                                                    article.published_at ||
                                                    article.created_at
                                                }
                                            />
                                        </div>
                                    </Link>
                                </article>
                            ))}
                        </div>
                    )}
                </div>

                <aside className="lg:col-span-4">
                    <div className="border border-zinc-200 bg-[#FAF9F6] p-5">
                        <h2 className="mb-4 border-b-2 border-zinc-900 pb-2 font-serif text-lg font-bold">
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
