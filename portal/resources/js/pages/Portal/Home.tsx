import { Link, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AdSlot from '../../components/AdSlot';
import { PlayIcon } from '../../components/Icons';
import PortalLayout from '../../components/PortalLayout';
import { formatRelativeTime } from '../../lib/time';
import type {
    Article,
    Category,
    PhotoGallery,
    Poll,
    SharedProps,
    VideoItem,
} from '../../types';

interface CategorySection {
    category: Category;
    articles: Article[];
}

interface PaginationMeta {
    page: number;
    per_page: number;
    total: number;
    last_page: number;
    more_cat?: string | null;
}

interface Props {
    leadArticle: Article | null;
    secondaryArticles: Article[];
    latestArticles: Article[];
    mostReadArticles: Article[];
    opinionArticles: Article[];
    categorySections: CategorySection[];
    moreArticles: Article[];
    morePagination: PaginationMeta;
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
    categorySections = [],
    moreArticles = [],
    morePagination = { page: 1, per_page: 9, total: 0, last_page: 1 },
    videos,
    photos,
    activePoll,
    hasVoted,
}: Props) {
    const { categories = [], locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';
    const [sidebarTab, setSidebarTab] = useState<'latest' | 'most_read'>('latest');
    const [selectedChoice, setSelectedChoice] = useState<'a' | 'b' | 'c'>('a');

    const moreCat = morePagination.more_cat ?? null;
    const perPage = morePagination.per_page || 6;
    const [feedItems, setFeedItems] = useState<Article[]>(moreArticles);
    const [feedPage, setFeedPage] = useState<number>(morePagination.page);
    const [feedLastPage, setFeedLastPage] = useState<number>(morePagination.last_page);
    const [feedTotal, setFeedTotal] = useState<number>(morePagination.total);
    const [loadingMore, setLoadingMore] = useState(false);
    const loadMoreRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        setFeedItems(moreArticles);
        setFeedPage(morePagination.page);
        setFeedLastPage(morePagination.last_page);
        setFeedTotal(morePagination.total);
    }, [
        moreArticles,
        morePagination.page,
        morePagination.last_page,
        morePagination.total,
        moreCat,
    ]);

    const loadNextPage = useCallback(async () => {
        if (loadingMore || feedPage >= feedLastPage) return;
        const nextPage = feedPage + 1;
        setLoadingMore(true);
        try {
            const params = new URLSearchParams({
                page: String(nextPage),
                per_page: String(perPage),
            });
            if (moreCat) params.set('category', moreCat);
            const res = await fetch(`/api/v1/articles?${params.toString()}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) return;
            const json = (await res.json()) as {
                data?: Article[];
                meta?: { page: number; per_page: number; total: number };
            };
            const incoming = json.data ?? [];
            setFeedItems((prev) => {
                const seen = new Set(prev.map((a) => a.id));
                const fresh = incoming.filter((a) => !seen.has(a.id));
                return [...prev, ...fresh];
            });
            setFeedPage(nextPage);
            if (json.meta) {
                setFeedTotal(json.meta.total);
                setFeedLastPage(
                    Math.max(1, Math.ceil(json.meta.total / (json.meta.per_page || perPage))),
                );
            }
        } catch {
            // ignore transient network errors
        } finally {
            setLoadingMore(false);
        }
    }, [loadingMore, feedPage, feedLastPage, perPage, moreCat]);

    useEffect(() => {
        const el = loadMoreRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting && feedPage < feedLastPage && !loadingMore) {
                    void loadNextPage();
                }
            },
            { rootMargin: '250px' },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [feedPage, feedLastPage, loadingMore, loadNextPage]);

    const moreHref = (pageNum: number, catSlug: string | null = moreCat) => {
        const params = new URLSearchParams();
        if (pageNum > 1) params.set('page', String(pageNum));
        if (catSlug) params.set('more_cat', catSlug);
        const qs = params.toString();
        return qs ? `/?${qs}#more-news` : '/#more-news';
    };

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
                                        {formatRelativeTime(
                                            leadArticle.published_at || leadArticle.created_at,
                                            locale,
                                        ) &&
                                            ` · ${formatRelativeTime(leadArticle.published_at || leadArticle.created_at, locale)}`}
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
                                            {formatRelativeTime(
                                                item.published_at || item.created_at,
                                                locale,
                                            ) &&
                                                ` · ${formatRelativeTime(item.published_at || item.created_at, locale)}`}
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
                        <Link
                            href="/videos"
                            className="text-xs font-semibold text-zinc-300 hover:text-white"
                        >
                            {isEn ? 'All Videos →' : 'সব ভিডিও →'}
                        </Link>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {videos.map((v) => (
                            <Link
                                key={v.id}
                                href={`/videos/${v.id}`}
                                className="group block text-left"
                            >
                                <div className="relative mb-3 overflow-hidden bg-zinc-900">
                                    <img
                                        src={v.thumbnail_url}
                                        alt={v.title}
                                        className="h-44 w-full object-cover opacity-90 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                                    />
                                    <span className="absolute inset-0 flex items-center justify-center">
                                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D60000]/90 text-white shadow-lg transition group-hover:scale-110">
                                            <PlayIcon className="ml-0.5 h-5 w-5" />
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
                            </Link>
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
                                    {formatRelativeTime(
                                        op.published_at || op.created_at,
                                        locale,
                                    ) && (
                                        <span className="ml-2 font-normal text-zinc-500">
                                            ·{' '}
                                            {formatRelativeTime(
                                                op.published_at || op.created_at,
                                                locale,
                                            )}
                                        </span>
                                    )}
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
                        <Link
                            href="/photos"
                            className="text-xs font-semibold text-[#D60000] hover:underline"
                        >
                            {isEn ? 'All Photos →' : 'সব ছবি →'}
                        </Link>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {photos.map((photo) => (
                            <Link
                                key={photo.id}
                                href={`/photos/${photo.id}`}
                                className="group block text-left"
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
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Multiple Category-Based Sections (Prothom Alo Broadsheet Sections) */}
            {categorySections.length > 0 && (
                <div className="my-10 space-y-10">
                    {categorySections.map((section) => {
                        const [first, ...rest] = section.articles;
                        if (!first) return null;
                        return (
                            <section
                                key={section.category.id}
                                className="border-t-2 border-zinc-900 pt-5"
                            >
                                <div className="mb-5 flex items-center justify-between border-b border-zinc-200 pb-2">
                                    <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#111111]">
                                        <span className="inline-block h-4 w-1.5 bg-[#D60000]" />
                                        <Link
                                            href={`/category/${section.category.slug}`}
                                            className="hover:text-[#D60000]"
                                        >
                                            {isEn
                                                ? section.category.name
                                                : section.category.name_bn}
                                        </Link>
                                    </h2>
                                    <Link
                                        href={`/category/${section.category.slug}`}
                                        className="text-xs font-semibold text-[#D60000] hover:underline"
                                    >
                                        {isEn ? 'All Stories →' : 'সব দেখুন →'}
                                    </Link>
                                </div>

                                <div className="grid gap-6 lg:grid-cols-12">
                                    <Link
                                        href={`/news/${first.slug}`}
                                        className={`group block ${
                                            rest.length > 0
                                                ? 'lg:col-span-5 lg:border-r lg:border-zinc-200 lg:pr-6'
                                                : 'lg:col-span-12'
                                        }`}
                                    >
                                        {first.featured_image && (
                                            <div className="mb-3 overflow-hidden bg-zinc-100">
                                                <img
                                                    src={first.featured_image}
                                                    alt={first.title}
                                                    className="h-56 w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                                                />
                                            </div>
                                        )}
                                        <h3 className="font-serif text-xl font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                            {first.title}
                                        </h3>
                                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                                            {first.summary}
                                        </p>
                                        <div className="mt-2 text-[11px] text-zinc-500">
                                            {formatRelativeTime(
                                                first.published_at || first.created_at,
                                                locale,
                                            )}
                                        </div>
                                    </Link>

                                    {rest.length > 0 && (
                                        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                                            {rest.map((item) => (
                                                <Link
                                                    key={item.id}
                                                    href={`/news/${item.slug}`}
                                                    className="group flex flex-col border-b border-zinc-100 pb-4"
                                                >
                                                    {item.featured_image && (
                                                        <div className="mb-2.5 overflow-hidden bg-zinc-100">
                                                            <img
                                                                src={item.featured_image}
                                                                alt={item.title}
                                                                className="h-36 w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                                                            />
                                                        </div>
                                                    )}
                                                    <h4 className="font-serif text-base font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                                        {item.title}
                                                    </h4>
                                                    <p className="mt-1 line-clamp-2 text-xs text-zinc-600">
                                                        {item.summary}
                                                    </p>
                                                    <div className="mt-1.5 text-[11px] text-zinc-500">
                                                        {formatRelativeTime(
                                                            item.published_at || item.created_at,
                                                            locale,
                                                        )}
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}

            {/* More News Grid with Category Filter & Pagination */}
            <section id="more-news" className="border-t-2 border-zinc-900 pt-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
                    <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#111111]">
                        <span className="inline-block h-4 w-1.5 bg-[#D60000]" />
                        {isEn ? 'More News' : 'আরও সংবাদ'}
                    </h2>
                    <span className="text-xs font-medium text-zinc-500">
                        {isEn
                            ? `Showing ${feedItems.length} of ${feedTotal} stories`
                            : `দেখানো হচ্ছে ${feedItems.length} / ${feedTotal}টি সংবাদ`}
                    </span>
                </div>

                {/* Category Filter Tabs for More News */}
                {categories.length > 0 && (
                    <div className="mb-6 flex flex-wrap gap-2">
                        <Link
                            href={moreHref(1, null)}
                            preserveScroll
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                                !moreCat
                                    ? 'border-[#D60000] bg-[#D60000] text-white'
                                    : 'border-zinc-300 bg-white text-zinc-700 hover:border-[#D60000] hover:text-[#D60000]'
                            }`}
                        >
                            {isEn ? 'All' : 'সব'}
                        </Link>
                        {categories.map((cat) => {
                            const active = moreCat === cat.slug;
                            return (
                                <Link
                                    key={cat.id}
                                    href={moreHref(1, cat.slug)}
                                    preserveScroll
                                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                                        active
                                            ? 'border-[#D60000] bg-[#D60000] text-white'
                                            : 'border-zinc-300 bg-white text-zinc-700 hover:border-[#D60000] hover:text-[#D60000]'
                                    }`}
                                >
                                    {isEn ? cat.name : cat.name_bn}
                                </Link>
                            );
                        })}
                    </div>
                )}

                {feedItems.length === 0 ? (
                    <p className="py-8 text-center text-sm text-zinc-500">
                        {isEn
                            ? 'No stories found in this category.'
                            : 'এই বিভাগে এখনো কোনো প্রকাশিত সংবাদ নেই।'}
                    </p>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {feedItems.map((article) => (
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
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-bold text-[#D60000]">
                                            {isEn
                                                ? article.category?.name
                                                : article.category?.name_bn}
                                        </span>
                                        <span className="text-[11px] text-zinc-500">
                                            {formatRelativeTime(
                                                article.published_at || article.created_at,
                                                locale,
                                            )}
                                        </span>
                                    </div>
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
                )}

                {/* Auto-Scroll Infinite Loader */}
                <div
                    ref={loadMoreRef}
                    className="mt-8 flex min-h-12 flex-col items-center justify-center gap-3"
                >
                    {loadingMore ? (
                        <div className="flex items-center gap-2.5 text-xs font-semibold text-zinc-600">
                            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-[#D60000]" />
                            <span>
                                {isEn ? 'Loading more news...' : 'আরও সংবাদ লোড হচ্ছে...'}
                            </span>
                        </div>
                    ) : feedPage < feedLastPage ? (
                        <button
                            type="button"
                            onClick={() => void loadNextPage()}
                            className="cursor-pointer rounded border border-zinc-300 bg-white px-5 py-2 text-xs font-semibold text-zinc-700 transition hover:border-[#D60000] hover:text-[#D60000]"
                        >
                            {isEn ? 'Load More Stories' : 'আরও সংবাদ দেখুন'}
                        </button>
                    ) : (
                        feedItems.length > 0 && (
                            <span className="text-xs text-zinc-400">
                                {isEn ? 'All stories loaded' : 'সব সংবাদ দেখানো হয়েছে'}
                            </span>
                        )
                    )}
                </div>
            </section>

        </PortalLayout>
    );
}
