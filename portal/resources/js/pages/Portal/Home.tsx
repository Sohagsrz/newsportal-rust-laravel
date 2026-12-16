import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AdSlot from '../../components/AdSlot';
import PortalLayout from '../../components/PortalLayout';
import type { Article, PhotoGallery, Poll, SharedProps, VideoItem } from '../../types';

interface Props {
    leadArticle: Article | null;
    secondaryArticles: Article[];
    latestArticles: Article[];
    mostReadArticles: Article[];
    opinionArticles: Article[];
    videos: VideoItem[];
    photos: PhotoGallery[];
    activePoll: Poll | null;
    hasVoted: boolean;
}

export default function Home({
    leadArticle,
    secondaryArticles,
    latestArticles,
    mostReadArticles,
    opinionArticles,
    videos,
    photos,
    activePoll,
    hasVoted,
}: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';
    const [sidebarTab, setSidebarTab] = useState<'latest' | 'most_read'>('latest');
    const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
    const [activePhoto, setActivePhoto] = useState<PhotoGallery | null>(null);
    const [selectedChoice, setSelectedChoice] = useState<'a' | 'b' | 'c'>('a');

    const excludedIds = new Set<number>([
        ...(leadArticle ? [leadArticle.id] : []),
        ...secondaryArticles.map((a) => a.id),
    ]);
    const gridArticles = latestArticles.filter((a) => !excludedIds.has(a.id));
    const sidebarList = sidebarTab === 'latest' ? latestArticles.slice(0, 7) : mostReadArticles;

    const totalVotes = activePoll
        ? activePoll.votes_a + activePoll.votes_b + activePoll.votes_c
        : 0;
    const pct = (votes: number) =>
        totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

    const submitVote = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activePoll) return;
        router.post(
            `/polls/${activePoll.id}/vote`,
            { choice: selectedChoice },
            { preserveScroll: true },
        );
    };

    return (
        <PortalLayout>
            {/* Broadsheet Hero Section */}
            <section className="grid gap-8 border-b border-zinc-200 pb-8 lg:grid-cols-12">
                {/* Lead + Secondary Column */}
                <div className="space-y-8 lg:col-span-8 lg:border-r lg:border-zinc-200 lg:pr-8">
                    {leadArticle && (
                        <article className="group border-b border-zinc-200 pb-6">
                            <Link
                                href={`/news/${leadArticle.slug}`}
                                className="grid gap-6 md:grid-cols-12"
                            >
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
                                        {isEn
                                            ? leadArticle.category?.name
                                            : leadArticle.category?.name_bn}{' '}
                                        · {leadArticle.author?.name ?? 'নিজস্ব প্রতিবেদক'}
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

                {/* Tabbed Sidebar: Latest & Most Read + Online Poll */}
                <aside className="space-y-8 lg:col-span-4">
                    <div>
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
                                {isEn ? 'Latest' : 'সর্বশেষ'}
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
                                {isEn ? 'Most Read' : 'সর্বাধিক পঠিত'}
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
                                            {isEn
                                                ? item.category?.name
                                                : item.category?.name_bn}
                                            {sidebarTab === 'most_read' &&
                                                ` · ${item.view_count.toLocaleString()} ${isEn ? 'reads' : 'পঠিত'}`}
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>

                    <AdSlot placement="sidebar_rect" />

                    {/* Prothom Alo Style Online Poll */}
                    {activePoll && (
                        <div className="border border-zinc-200 bg-[#FAF9F6] p-5">
                            <div className="mb-3 flex items-center justify-between border-b-2 border-[#D60000] pb-2">
                                <h2 className="font-serif text-lg font-bold text-zinc-900">
                                    {isEn ? 'Reader Poll' : 'অনলাইন জরিপ'}
                                </h2>
                                <span className="text-[11px] font-semibold text-zinc-500">
                                    {totalVotes.toLocaleString()} {isEn ? 'votes' : 'ভোট'}
                                </span>
                            </div>
                            <p className="mb-4 font-serif text-base font-semibold leading-snug text-zinc-900">
                                {isEn && activePoll.question_en
                                    ? activePoll.question_en
                                    : activePoll.question}
                            </p>

                            {hasVoted ? (
                                <div className="space-y-3 text-xs">
                                    {[
                                        { label: activePoll.option_a, votes: activePoll.votes_a },
                                        { label: activePoll.option_b, votes: activePoll.votes_b },
                                        ...(activePoll.option_c
                                            ? [
                                                  {
                                                      label: activePoll.option_c,
                                                      votes: activePoll.votes_c,
                                                  },
                                              ]
                                            : []),
                                    ].map((opt, idx) => {
                                        const percent = pct(opt.votes);
                                        return (
                                            <div key={idx}>
                                                <div className="mb-1 flex justify-between font-medium text-zinc-800">
                                                    <span>{opt.label}</span>
                                                    <span className="font-bold text-[#D60000]">
                                                        {percent}%
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded bg-zinc-200">
                                                    <div
                                                        className="h-full bg-[#D60000]"
                                                        style={{ width: `${percent}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <form onSubmit={submitVote} className="space-y-2.5 text-sm">
                                    {[
                                        { key: 'a' as const, label: activePoll.option_a },
                                        { key: 'b' as const, label: activePoll.option_b },
                                        ...(activePoll.option_c
                                            ? [{ key: 'c' as const, label: activePoll.option_c }]
                                            : []),
                                    ].map((opt) => (
                                        <label
                                            key={opt.key}
                                            className="flex cursor-pointer items-center gap-2.5 rounded border border-zinc-200 bg-white px-3 py-2 hover:border-[#D60000]"
                                        >
                                            <input
                                                type="radio"
                                                name="poll_choice"
                                                checked={selectedChoice === opt.key}
                                                onChange={() => setSelectedChoice(opt.key)}
                                            />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                    <button
                                        type="submit"
                                        className="mt-2 w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                                    >
                                        {isEn ? 'Submit Vote' : 'ভোট দিন'}
                                    </button>
                                </form>
                            )}
                        </div>
                    )}
                </aside>
            </section>

            {/* Video Section (ভিডিও) */}
            <AdSlot placement="home_mid_banner" className="my-8" />
            {videos.length > 0 && (
                <section className="my-10 -mx-4 bg-[#141414] px-4 py-8 text-white sm:mx-0 sm:px-6">
                    <div className="mb-5 flex items-center justify-between border-b border-zinc-700 pb-3">
                        <h2 className="flex items-center gap-2 font-serif text-2xl font-bold">
                            <span className="inline-block h-3 w-3 rounded-full bg-[#D60000]" />
                            {isEn ? 'Videos' : 'ভিডিও'}
                        </h2>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {videos.map((v) => (
                            <button
                                key={v.id}
                                type="button"
                                onClick={() => setActiveVideo(v)}
                                className="group cursor-pointer text-left"
                            >
                                <div className="relative mb-3 overflow-hidden bg-zinc-900">
                                    <img
                                        src={v.thumbnail_url}
                                        alt={v.title}
                                        className="h-44 w-full object-cover opacity-90 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                                    />
                                    <span className="absolute inset-0 flex items-center justify-center">
                                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D60000]/90 text-white shadow-lg transition group-hover:scale-110">
                                            ▶
                                        </span>
                                    </span>
                                    {v.duration && (
                                        <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] text-white">
                                            {v.duration}
                                        </span>
                                    )}
                                </div>
                                <h3 className="font-serif text-base font-bold leading-snug text-zinc-100 group-hover:text-[#FF4D4D]">
                                    {isEn && v.title_en ? v.title_en : v.title}
                                </h3>
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {/* Opinion / মতামত Strip */}
            {opinionArticles.length > 0 && (
                <section className="my-8 border border-zinc-200 bg-[#FAF9F6] p-6">
                    <div className="mb-4 flex items-center justify-between border-b border-zinc-300 pb-2">
                        <h2 className="font-serif text-xl font-bold text-[#111111]">
                            {isEn ? 'Opinion & Analysis' : 'মতামত ও বিশ্লেষণ'}
                        </h2>
                        <Link
                            href="/category/opinion"
                            className="text-xs font-semibold text-[#D60000] hover:underline"
                        >
                            {isEn ? 'All Opinions →' : 'সব মতামত →'}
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

            {/* Photo Gallery / Image Section (ছবির গল্প) */}
            {photos.length > 0 && (
                <section className="my-10 border-t-2 border-zinc-900 pt-6">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="font-serif text-2xl font-bold text-[#111111]">
                            {isEn ? 'Photo Gallery' : 'ছবির গল্প'}
                        </h2>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {photos.map((photo) => (
                            <button
                                key={photo.id}
                                type="button"
                                onClick={() => setActivePhoto(photo)}
                                className="group cursor-pointer text-left"
                            >
                                <div className="mb-2.5 overflow-hidden bg-zinc-100">
                                    <img
                                        src={photo.image_url}
                                        alt={photo.title}
                                        className="h-48 w-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                </div>
                                <h3 className="font-serif text-base font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                    {isEn && photo.title_en ? photo.title_en : photo.title}
                                </h3>
                                {photo.photographer && (
                                    <div className="mt-1 text-xs text-zinc-500">
                                        {isEn ? 'Photo:' : 'ছবি:'} {photo.photographer}
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {/* More News Grid */}
            {gridArticles.length > 0 && (
                <section className="pt-4">
                    <div className="mb-5 flex items-center justify-between border-b-2 border-zinc-900 pb-2">
                        <h2 className="font-serif text-xl font-bold text-[#111111]">
                            {isEn ? 'More News' : 'আরও সংবাদ'}
                        </h2>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {gridArticles.map((article) => (
                            <article
                                key={article.id}
                                className="group border-b border-zinc-200 pb-5"
                            >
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
                                        {isEn
                                            ? article.category?.name
                                            : article.category?.name_bn}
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

            {/* Video Player Modal */}
            {activeVideo && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                    onClick={() => setActiveVideo(null)}
                >
                    <div
                        className="w-full max-w-3xl overflow-hidden rounded bg-black shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 text-white">
                            <h3 className="font-serif text-base font-bold">
                                {isEn && activeVideo.title_en
                                    ? activeVideo.title_en
                                    : activeVideo.title}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setActiveVideo(null)}
                                className="cursor-pointer text-sm text-zinc-400 hover:text-white"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="aspect-video w-full">
                            <iframe
                                src={activeVideo.video_url}
                                title={activeVideo.title}
                                className="h-full w-full"
                                allowFullScreen
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Photo Lightbox Modal */}
            {activePhoto && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
                    onClick={() => setActivePhoto(null)}
                >
                    <div
                        className="w-full max-w-3xl overflow-hidden rounded bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={activePhoto.image_url}
                            alt={activePhoto.title}
                            className="max-h-[70vh] w-full bg-black object-contain"
                        />
                        <div className="flex items-start justify-between gap-4 p-5">
                            <div>
                                <h3 className="font-serif text-xl font-bold text-zinc-900">
                                    {isEn && activePhoto.title_en
                                        ? activePhoto.title_en
                                        : activePhoto.title}
                                </h3>
                                {activePhoto.caption && (
                                    <p className="mt-1 text-sm text-zinc-600">
                                        {activePhoto.caption}
                                    </p>
                                )}
                                {activePhoto.photographer && (
                                    <p className="mt-1 text-xs font-semibold text-zinc-500">
                                        {isEn ? 'Photographer:' : 'আলোকচিত্রী:'}{' '}
                                        {activePhoto.photographer}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setActivePhoto(null)}
                                className="cursor-pointer rounded border border-zinc-300 px-3 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </PortalLayout>
    );
}
