import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import PortalLayout from '../../components/PortalLayout';
import type { Article } from '../../types';

interface Props {
    leadArticle: Article | null;
    secondaryArticles: Article[];
    latestArticles: Article[];
    mostReadArticles: Article[];
    opinionArticles: Article[];
}

export default function Home({
    leadArticle,
    secondaryArticles,
    latestArticles,
    mostReadArticles,
    opinionArticles,
}: Props) {
    const [sidebarTab, setSidebarTab] = useState<'latest' | 'most_read'>('latest');

    const excludedIds = new Set<number>([
        ...(leadArticle ? [leadArticle.id] : []),
        ...secondaryArticles.map((a) => a.id),
    ]);
    const gridArticles = latestArticles.filter((a) => !excludedIds.has(a.id));
    const sidebarList = sidebarTab === 'latest' ? latestArticles.slice(0, 7) : mostReadArticles;

    return (
        <PortalLayout>
            <Head title="Bartayan News — বার্তায়ন নিউজ | সত্য ও ন্যায়ের পথে প্রতিদিন" />

            {/* Broadsheet Hero Section */}
            <section className="grid gap-8 border-b border-zinc-200 pb-8 lg:grid-cols-12">
                {/* Lead + Secondary Column */}
                <div className="space-y-8 lg:col-span-8 lg:border-r lg:border-zinc-200 lg:pr-8">
                    {leadArticle && (
                        <article className="group border-b border-zinc-200 pb-6">
                            <Link href={`/news/${leadArticle.slug}`} className="grid gap-6 md:grid-cols-12">
                                <div className="order-2 flex flex-col justify-center md:order-1 md:col-span-5">
                                    {leadArticle.kicker && (
                                        <span className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#D60000]">
                                            {leadArticle.kicker}
                                        </span>
                                    )}
                                    <h1 className="font-serif text-2xl font-extrabold leading-snug text-[#111111] transition group-hover:text-[#D60000] sm:text-3xl">
                                        {leadArticle.title}
                                    </h1>
                                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-600">
                                        {leadArticle.summary}
                                    </p>
                                    <div className="mt-4 text-xs text-zinc-500">
                                        {leadArticle.category?.name_bn} ·{' '}
                                        {leadArticle.author?.name ?? 'নিজস্ব প্রতিবেদক'}
                                    </div>
                                </div>
                                {leadArticle.featured_image && (
                                    <div className="order-1 overflow-hidden bg-zinc-100 md:order-2 md:col-span-7">
                                        <img
                                            src={leadArticle.featured_image}
                                            alt={leadArticle.title}
                                            className="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.02] sm:h-80"
                                        />
                                    </div>
                                )}
                            </Link>
                        </article>
                    )}

                    {/* 2x2 Secondary Lead Grid */}
                    <div className="grid gap-6 sm:grid-cols-2">
                        {secondaryArticles.map((article) => (
                            <article
                                key={article.id}
                                className="group border-b border-zinc-100 pb-4 sm:border-b-0 sm:pb-0"
                            >
                                <Link href={`/news/${article.slug}`} className="block">
                                    {article.featured_image && (
                                        <div className="mb-3 overflow-hidden bg-zinc-100">
                                            <img
                                                src={article.featured_image}
                                                alt={article.title}
                                                className="h-44 w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                                            />
                                        </div>
                                    )}
                                    {article.kicker && (
                                        <span className="text-[11px] font-bold text-[#D60000]">
                                            {article.kicker}
                                        </span>
                                    )}
                                    <h2 className="mt-1 font-serif text-lg font-bold leading-snug text-[#111111] group-hover:text-[#D60000]">
                                        {article.title}
                                    </h2>
                                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                                        {article.summary}
                                    </p>
                                </Link>
                            </article>
                        ))}
                    </div>
                </div>

                {/* Tabbed Sidebar: Latest & Most Read */}
                <aside className="lg:col-span-4">
                    <div className="mb-4 grid grid-cols-2 border-b-2 border-zinc-900 text-sm font-bold">
                        <button
                            type="button"
                            onClick={() => setSidebarTab('latest')}
                            className={`cursor-pointer py-2.5 text-center transition ${
                                sidebarTab === 'latest'
                                    ? 'bg-zinc-900 text-white'
                                    : 'bg-zinc-50 text-zinc-700 hover:text-[#D60000]'
                            }`}
                        >
                            সর্বশেষ
                        </button>
                        <button
                            type="button"
                            onClick={() => setSidebarTab('most_read')}
                            className={`cursor-pointer py-2.5 text-center transition ${
                                sidebarTab === 'most_read'
                                    ? 'bg-zinc-900 text-white'
                                    : 'bg-zinc-50 text-zinc-700 hover:text-[#D60000]'
                            }`}
                        >
                            সর্বাধিক পঠিত
                        </button>
                    </div>

                    <div className="divide-y divide-zinc-200">
                        {sidebarList.map((item, idx) => (
                            <Link
                                key={item.id}
                                href={`/news/${item.slug}`}
                                className="group flex items-start gap-3 py-3"
                            >
                                <span className="mt-0.5 font-serif text-xl font-bold text-zinc-300 group-hover:text-[#D60000]">
                                    {idx + 1}
                                </span>
                                <div>
                                    <h3 className="font-serif text-[15px] font-semibold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                        {item.title}
                                    </h3>
                                    <div className="mt-1 text-[11px] text-zinc-500">
                                        {item.category?.name_bn}
                                        {sidebarTab === 'most_read' &&
                                            ` · ${item.view_count.toLocaleString()} পঠিত`}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </aside>
            </section>

            {/* Opinion / মতামত Strip */}
            {opinionArticles.length > 0 && (
                <section className="my-8 border border-zinc-200 bg-[#FAF9F6] p-6">
                    <div className="mb-4 flex items-center justify-between border-b border-zinc-300 pb-2">
                        <h2 className="font-serif text-xl font-bold text-[#111111]">
                            মতামত ও বিশ্লেষণ
                        </h2>
                        <Link
                            href="/category/opinion"
                            className="text-xs font-semibold text-[#D60000] hover:underline"
                        >
                            সব মতামত →
                        </Link>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {opinionArticles.map((op) => (
                            <Link
                                key={op.id}
                                href={`/news/${op.slug}`}
                                className="group block border-l-2 border-[#D60000] pl-4"
                            >
                                <h3 className="font-serif text-base font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                    {op.title}
                                </h3>
                                <p className="mt-2 line-clamp-2 text-xs text-zinc-600">
                                    {op.summary}
                                </p>
                                <div className="mt-2 text-xs font-semibold text-zinc-700">
                                    — {op.author?.name}
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* More News Grid */}
            {gridArticles.length > 0 && (
                <section className="pt-4">
                    <div className="mb-5 flex items-center justify-between border-b-2 border-zinc-900 pb-2">
                        <h2 className="font-serif text-xl font-bold text-[#111111]">আরও সংবাদ</h2>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {gridArticles.map((article) => (
                            <article key={article.id} className="group border-b border-zinc-200 pb-5">
                                <Link href={`/news/${article.slug}`} className="block">
                                    {article.featured_image && (
                                        <div className="mb-3 overflow-hidden bg-zinc-100">
                                            <img
                                                src={article.featured_image}
                                                alt={article.title}
                                                className="h-48 w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                                            />
                                        </div>
                                    )}
                                    <span className="text-[11px] font-bold text-[#D60000]">
                                        {article.category?.name_bn}
                                    </span>
                                    <h3 className="mt-1 font-serif text-lg font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                        {article.title}
                                    </h3>
                                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                                        {article.summary}
                                    </p>
                                </Link>
                            </article>
                        ))}
                    </div>
                </section>
            )}
        </PortalLayout>
    );
}
