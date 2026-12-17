import { Link, usePage } from '@inertiajs/react';
import LazyImage from '../../components/LazyImage';
import PortalLayout from '../../components/PortalLayout';
import { formatRelativeTime } from '../../lib/time';
import type { Article, SharedProps, User } from '../../types';

interface Props {
    author: User;
    articles: Article[];
}

export default function AuthorPage({ author, articles }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';

    return (
        <PortalLayout>
            <div className="mb-8 flex flex-col gap-4 border-b-2 border-[#D60000] pb-5 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-zinc-900 font-serif text-2xl font-bold text-white">
                    {author.name.charAt(0).toUpperCase()}
                </div>
                <div>
                    <h1 className="font-serif text-3xl font-extrabold text-[#111111]">
                        {author.name}
                    </h1>
                    {author.designation && (
                        <div className="mt-0.5 text-sm font-medium text-[#D60000]">
                            {author.designation}
                        </div>
                    )}
                    {author.bio && (
                        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600">
                            {author.bio}
                        </p>
                    )}
                    <div className="mt-2 text-xs text-zinc-500">
                        {articles.length}{' '}
                        {isEn ? 'published stories' : 'টি প্রকাশিত প্রতিবেদন'}
                    </div>
                </div>
            </div>

            {articles.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-500">
                    {isEn
                        ? 'No published stories by this journalist yet.'
                        : 'এই প্রতিবেদকের কোনো প্রকাশিত সংবাদ এখনো নেই।'}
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
