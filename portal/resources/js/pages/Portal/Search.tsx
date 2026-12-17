import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import PortalLayout from '../../components/PortalLayout';
import { formatRelativeTime } from '../../lib/time';
import type { Article, SharedProps } from '../../types';

interface Props {
    query: string;
    articles: Article[];
}

export default function SearchPage({ query, articles }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const [term, setTerm] = useState(query);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/search', { q: term });
    };

    return (
        <PortalLayout>
            <div className="mx-auto max-w-3xl">
                <h1 className="mb-4 font-serif text-2xl font-bold text-zinc-900">
                    সংবাদ অনুসন্ধান
                </h1>
                <form onSubmit={submit} className="mb-8 flex gap-2">
                    <input
                        type="text"
                        value={term}
                        onChange={(e) => setTerm(e.target.value)}
                        placeholder="শিরোনাম বা বিষয় লিখুন..."
                        className="flex-1 rounded border border-zinc-300 px-4 py-2.5 text-sm focus:border-[#D60000] focus:outline-none"
                    />
                    <button
                        type="submit"
                        className="cursor-pointer rounded bg-[#D60000] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#A80000]"
                    >
                        খুঁজুন
                    </button>
                </form>

                {query && (
                    <p className="mb-4 text-xs text-zinc-500">
                        &ldquo;{query}&rdquo; এর জন্য {articles.length} টি ফলাফল পাওয়া গেছে
                    </p>
                )}

                <div className="divide-y divide-zinc-200">
                    {articles.map((article) => (
                        <Link
                            key={article.id}
                            href={`/news/${article.slug}`}
                            className="group block py-4"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#D60000]">
                                    {article.category?.name_bn}
                                </span>
                                <span className="text-[11px] text-zinc-500">
                                    {formatRelativeTime(
                                        article.published_at || article.created_at,
                                        locale,
                                    )}
                                </span>
                            </div>
                            <h2 className="mt-1 font-serif text-xl font-bold text-zinc-900 group-hover:text-[#D60000]">
                                {article.title}
                            </h2>
                            <p className="mt-1 text-sm text-zinc-600">{article.summary}</p>
                        </Link>
                    ))}
                </div>
            </div>
        </PortalLayout>
    );
}
