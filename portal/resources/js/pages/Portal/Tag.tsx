import { Link, usePage } from '@inertiajs/react';
import LazyImage from '../../components/LazyImage';
import PortalLayout from '../../components/PortalLayout';
import { formatRelativeTime } from '../../lib/time';
import type { Article, SharedProps, Tag } from '../../types';

interface Props {
    tag: Tag;
    articles: Article[];
}

export default function TagPage({ tag, articles }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';

    return (
        <PortalLayout>
            <div className="mb-8 border-b-2 border-[#D60000] pb-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D60000]">
                    {isEn ? 'Topic Archive' : 'বিষয় আর্কাইভ'}
                </div>
                <h1 className="mt-1 font-serif text-3xl font-extrabold text-[#111111]">
                    #{tag.name}
                </h1>
                <p className="mt-1 text-xs text-zinc-500">
                    {articles.length} {isEn ? 'stories found' : 'টি প্রকাশিত সংবাদ'}
                </p>
            </div>

            {articles.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-500">
                    {isEn
                        ? 'No published stories for this tag yet.'
                        : 'এই ট্যাগে এখনো কোনো প্রকাশিত সংবাদ নেই।'}
                </p>
            ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
                                {article.category && (
                                    <div className="mb-1 text-xs font-bold text-[#D60000]">
                                        {isEn ? article.category.name : article.category.name_bn}
                                    </div>
                                )}
                                <h2 className="font-serif text-lg font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                    {article.title}
                                </h2>
                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                                    {article.summary}
                                </p>
                                <div className="mt-2 text-[11px] text-zinc-500">
                                    {formatRelativeTime(
                                        article.published_at || article.created_at,
                                        locale,
                                    )}
                                </div>
                            </Link>
                        </article>
                    ))}
                </div>
            )}
        </PortalLayout>
    );
}
