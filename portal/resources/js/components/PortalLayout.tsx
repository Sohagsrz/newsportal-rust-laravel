import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import type { SharedProps } from '../types';
import AdSlot from './AdSlot';
import { CloseIcon, MenuIcon, SearchIcon } from './Icons';

export default function PortalLayout({
    children,
    activeCategorySlug,
}: {
    children: ReactNode;
    activeCategorySlug?: string;
}) {
    const { auth, categories, breakingNews, menuItems, siteSettings, locale } =
        usePage<SharedProps>().props;
    const [searchOpen, setSearchOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const isEn = locale === 'en';
    const enabledLocales = (siteSettings.enabled_locales ?? 'bn,en')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const [today, setToday] = useState('');

    useEffect(() => {
        setToday(
            new Date().toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                timeZone: 'Asia/Dhaka',
            }),
        );
    }, [isEn]);

    const headerMenus = menuItems.filter((m) => m.location === 'header');
    const siteNameEn = siteSettings.site_name_en?.trim() || 'Bartayan News';
    const siteNameBn = siteSettings.site_name_bn?.trim() || 'বার্তায়ন নিউজ';
    const siteName = isEn ? siteNameEn : siteNameBn;
    const tagline = isEn
        ? (siteSettings.tagline_en?.trim() || 'Truth & Integrity Every Day')
        : (siteSettings.tagline_bn?.trim() || 'সত্য ও ন্যায়ের পথে প্রতিদিন');
    const siteDescription = isEn
        ? (siteSettings.site_description_en?.trim() || tagline)
        : (siteSettings.site_description_bn?.trim() || `${siteNameBn} · ${tagline}`);
    const siteLogo = siteSettings.site_logo?.trim() || '';
    const siteFavicon = siteSettings.site_favicon?.trim() || '';
    const contactEmail = siteSettings.contact_email?.trim() || '';
    const copyrightText = siteSettings.copyright_text?.trim() || '';

    const switchLocale = (nextLocale: string) => {
        router.post('/locale', { locale: nextLocale }, { preserveScroll: true });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.get('/search', { q: searchQuery.trim() });
            setSearchOpen(false);
        }
    };

    return (
        <div className="min-h-screen bg-white text-[#111111]">
            <Head>
                <meta name="description" content={siteDescription} />
                <link rel="icon" type="image/svg+xml" href={siteFavicon || '/favicon.svg'} />
            </Head>
            {/* Top Utility Bar */}
            <div className="border-b border-zinc-200 bg-[#F8F9FA] text-xs text-zinc-600">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
                    <div className="flex items-center gap-3">
                        <span className="font-medium text-zinc-800">{today}</span>
                        <span className="hidden text-zinc-400 sm:inline">|</span>
                        <span className="hidden sm:inline">
                            {isEn ? 'Dhaka Edition' : 'ঢাকা সংস্করণ'}
                        </span>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                        {enabledLocales.length > 1 && (
                            <div className="inline-flex overflow-hidden rounded border border-zinc-300 bg-white text-[11px] font-semibold">
                                {enabledLocales.includes('bn') && (
                                    <button
                                        type="button"
                                        onClick={() => switchLocale('bn')}
                                        className={`cursor-pointer px-2 py-0.5 transition ${
                                            locale === 'bn'
                                                ? 'bg-[#D60000] text-white'
                                                : 'text-zinc-700 hover:bg-zinc-100'
                                        }`}
                                    >
                                        বাংলা
                                    </button>
                                )}
                                {enabledLocales.includes('en') && (
                                    <button
                                        type="button"
                                        onClick={() => switchLocale('en')}
                                        className={`cursor-pointer px-2 py-0.5 transition ${
                                            locale === 'en'
                                                ? 'bg-[#D60000] text-white'
                                                : 'text-zinc-700 hover:bg-zinc-100'
                                        }`}
                                    >
                                        EN
                                    </button>
                                )}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => setSearchOpen((v) => !v)}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-zinc-700 hover:text-[#D60000]"
                        >
                            <SearchIcon className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Search' : 'অনুসন্ধান'}</span>
                        </button>

                        {auth.user ? (
                            <div className="flex items-center gap-2.5">
                                <span className="font-semibold text-zinc-800">
                                    {auth.user.name}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => router.post('/logout')}
                                    className="cursor-pointer text-zinc-500 hover:text-[#D60000]"
                                >
                                    {isEn ? 'Sign Out' : 'লগআউট'}
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2.5">
                                <Link
                                    href="/login"
                                    className="font-medium text-zinc-700 hover:text-[#D60000]"
                                >
                                    {isEn ? 'Sign In' : 'লগইন'}
                                </Link>
                                <span className="text-zinc-300">|</span>
                                <Link
                                    href="/register"
                                    className="font-semibold text-[#D60000] hover:underline"
                                >
                                    {isEn ? 'Register' : 'নিবন্ধন'}
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Masthead */}
            <header className="border-b border-zinc-200 bg-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:justify-center sm:py-5">
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label="Open Navigation"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-zinc-300 text-zinc-800 hover:border-[#D60000] hover:text-[#D60000] sm:hidden"
                    >
                        <MenuIcon className="h-5 w-5" />
                    </button>
                    <Link href="/" className="group text-center">
                        {siteLogo ? (
                            <img
                                src={siteLogo}
                                alt={siteName}
                                className="mx-auto h-10 w-auto object-contain sm:h-14"
                            />
                        ) : (
                            <div className="font-serif text-3xl font-extrabold tracking-tight text-[#111111] sm:text-5xl">
                                {siteName}
                            </div>
                        )}
                        <div className="mt-1 text-[10px] font-medium tracking-[0.16em] text-zinc-500 uppercase sm:text-[11px] sm:tracking-[0.2em]">
                            {siteNameBn} · {tagline}
                        </div>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setSearchOpen((v) => !v)}
                        aria-label="Toggle Search"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-zinc-300 text-zinc-800 hover:border-[#D60000] hover:text-[#D60000] sm:hidden"
                    >
                        <SearchIcon className="h-4 w-4" />
                    </button>
                </div>

                {/* Mobile Slide-Over Sidenav Drawer */}
                {mobileMenuOpen && (
                    <div
                        className="fixed inset-0 z-50 flex sm:hidden"
                        onClick={() => setMobileMenuOpen(false)}
                    >
                        <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" />
                        <aside
                            className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-white shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-4">
                                {siteLogo ? (
                                    <img
                                        src={siteLogo}
                                        alt={siteName}
                                        className="h-8 w-auto object-contain"
                                    />
                                ) : (
                                    <span className="font-serif text-xl font-extrabold text-[#111111]">
                                        {siteName}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    aria-label="Close Navigation"
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-zinc-200 text-zinc-700 hover:border-[#D60000] hover:text-[#D60000]"
                                >
                                    <CloseIcon className="h-4 w-4" />
                                </button>
                            </div>

                            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
                                {headerMenus.map((item) => {
                                    const isHome = item.url === '/' && !activeCategorySlug;
                                    const isCat =
                                        activeCategorySlug &&
                                        item.url === `/category/${activeCategorySlug}`;
                                    const active = isHome || isCat;
                                    const label = isEn ? item.label_en : item.label_bn;

                                    return item.open_in_new_tab ? (
                                        <a
                                            key={item.id}
                                            href={item.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="block rounded-md px-3 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100"
                                        >
                                            {label}
                                        </a>
                                    ) : (
                                        <Link
                                            key={item.id}
                                            href={item.url}
                                            onClick={() => setMobileMenuOpen(false)}
                                            className={`block rounded-md px-3 py-2.5 text-sm font-semibold ${
                                                active
                                                    ? 'bg-[#D60000] text-white'
                                                    : 'text-zinc-800 hover:bg-zinc-100'
                                            }`}
                                        >
                                            {label}
                                        </Link>
                                    );
                                })}

                                <div className="my-3 border-t border-zinc-200 pt-3">
                                    <Link
                                        href="/videos"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="block rounded-md px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                                    >
                                        {isEn ? 'Videos' : 'ভিডিও'}
                                    </Link>
                                    <Link
                                        href="/photos"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="block rounded-md px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                                    >
                                        {isEn ? 'Photo Gallery' : 'ছবির গল্প'}
                                    </Link>
                                    <Link
                                        href="/sitemap"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="block rounded-md px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                                    >
                                        {isEn ? 'Sitemap' : 'সাইটম্যাপ'}
                                    </Link>
                                </div>
                            </nav>

                            <div className="border-t border-zinc-200 p-4 text-xs">
                                {auth.user ? (
                                    <div className="flex items-center justify-between">
                                        <span className="font-semibold text-zinc-900">
                                            {auth.user.name}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => router.post('/logout')}
                                            className="cursor-pointer font-semibold text-[#D60000]"
                                        >
                                            {isEn ? 'Sign Out' : 'লগআউট'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex gap-2">
                                        <Link
                                            href="/login"
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="flex-1 rounded bg-[#D60000] py-2 text-center font-semibold text-white"
                                        >
                                            {isEn ? 'Sign In' : 'লগইন'}
                                        </Link>
                                        <Link
                                            href="/register"
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="flex-1 rounded border border-zinc-300 py-2 text-center font-semibold text-zinc-800"
                                        >
                                            {isEn ? 'Register' : 'নিবন্ধন'}
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </aside>
                    </div>
                )}

                {searchOpen && (
                    <div className="border-t border-zinc-200 bg-zinc-50 px-4 py-3">
                        <form
                            onSubmit={handleSearch}
                            className="mx-auto flex max-w-2xl items-center gap-2"
                        >
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={isEn ? 'Search news...' : 'খবর খুঁজুন...'}
                                autoFocus
                                className="flex-1 rounded border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            />
                            <button
                                type="submit"
                                className="cursor-pointer rounded bg-[#D60000] px-5 py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                            >
                                {isEn ? 'Search' : 'খুঁজুন'}
                            </button>
                        </form>
                    </div>
                )}
            </header>

            {/* Dynamic Menu Builder Navbar */}
            <nav className="sticky top-0 z-30 border-b-2 border-[#111111] bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2.5 text-sm font-semibold">
                    {headerMenus.map((item) => {
                        const isHome = item.url === '/' && !activeCategorySlug;
                        const isCat =
                            activeCategorySlug && item.url === `/category/${activeCategorySlug}`;
                        const active = isHome || isCat;
                        const label = isEn ? item.label_en : item.label_bn;

                        return item.open_in_new_tab ? (
                            <a
                                key={item.id}
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                className="shrink-0 rounded px-3 py-1 text-zinc-800 transition hover:text-[#D60000]"
                            >
                                {label}
                            </a>
                        ) : (
                            <Link
                                key={item.id}
                                href={item.url}
                                className={`shrink-0 rounded px-3 py-1 transition ${
                                    active
                                        ? 'bg-[#D60000] text-white'
                                        : 'text-zinc-800 hover:text-[#D60000]'
                                }`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* Breaking News Ticker */}
            {breakingNews.length > 0 && (
                <div className="border-b border-zinc-200 bg-[#FFF5F5]">
                    <div className="mx-auto flex max-w-7xl items-center overflow-hidden px-4 py-2">
                        <span className="mr-4 shrink-0 rounded bg-[#D60000] px-2.5 py-0.5 text-xs font-bold tracking-wide text-white">
                            {isEn ? 'BREAKING' : 'ব্রেকিং'}
                        </span>
                        <div className="min-w-0 flex-1 overflow-hidden">
                            <div className="animate-ticker gap-10 text-sm font-medium text-zinc-900">
                                {[...breakingNews, ...breakingNews].map((item, i) => (
                                    <span
                                        key={`${item.id}-${i}`}
                                        className="inline-flex items-center gap-2"
                                    >
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#D60000]" />
                                        {item.article ? (
                                            <Link
                                                href={`/news/${item.article.slug}`}
                                                className="hover:text-[#D60000] hover:underline"
                                            >
                                                {item.headline}
                                            </Link>
                                        ) : (
                                            <span>{item.headline}</span>
                                        )}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <main className="mx-auto max-w-7xl px-4 py-8">
                <AdSlot placement="header_leaderboard" className="mb-6" />
                {children}
                <AdSlot placement="footer_banner" className="mt-10" />
            </main>

            {/* Newspaper Footer */}
            <footer className="mt-12 border-t-2 border-zinc-900 bg-[#F8F9FA] py-10 text-sm text-zinc-600">
                <div className="mx-auto max-w-7xl px-4">
                    <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-8 md:flex-row md:items-center">
                        <div>
                            {siteLogo ? (
                                <img
                                    src={siteLogo}
                                    alt={siteName}
                                    className="h-10 w-auto object-contain"
                                />
                            ) : (
                                <div className="font-serif text-2xl font-extrabold text-[#111111]">
                                    {siteName}
                                </div>
                            )}
                            <p className="mt-1.5 max-w-md text-xs text-zinc-500">
                                {siteDescription}
                            </p>
                            {contactEmail && (
                                <p className="mt-1 text-xs text-zinc-500">
                                    {isEn ? 'Contact:' : 'যোগাযোগ:'}{' '}
                                    <a
                                        href={`mailto:${contactEmail}`}
                                        className="hover:text-[#D60000] hover:underline"
                                    >
                                        {contactEmail}
                                    </a>
                                </p>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs font-semibold text-zinc-700">
                            {categories.map((cat) => (
                                <Link
                                    key={cat.id}
                                    href={`/category/${cat.slug}`}
                                    className="hover:text-[#D60000]"
                                >
                                    {isEn ? cat.name : cat.name_bn}
                                </Link>
                            ))}
                        </div>
                    </div>
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
                        <span>
                            {copyrightText ||
                                (isEn
                                    ? `© ${new Date().getFullYear()} ${siteNameEn}. All rights reserved.`
                                    : `© ${new Date().getFullYear()} ${siteNameBn} (${siteNameEn})। সর্বস্বত্ব সংরক্ষিত।`)}
                        </span>
                        <div className="flex items-center gap-4">
                            <Link href="/videos" className="hover:text-[#D60000]">
                                {isEn ? 'Videos' : 'ভিডিও'}
                            </Link>
                            <Link href="/photos" className="hover:text-[#D60000]">
                                {isEn ? 'Photos' : 'ছবি'}
                            </Link>
                            <Link href="/sitemap" className="hover:text-[#D60000]">
                                {isEn ? 'Sitemap' : 'সাইটম্যাপ'}
                            </Link>
                            <a href="/rss.xml" className="hover:text-[#D60000]">
                                RSS
                            </a>
                            <a href="/sitemap.xml" className="hover:text-[#D60000]">
                                XML
                            </a>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
