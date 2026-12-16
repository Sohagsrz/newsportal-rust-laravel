import { Link, router, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import type { SharedProps } from '../types';

export default function PortalLayout({
    children,
    activeCategorySlug,
}: {
    children: ReactNode;
    activeCategorySlug?: string;
}) {
    const { auth, categories, breakingNews } = usePage<SharedProps>().props;
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const today = new Date().toLocaleDateString('bn-BD', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.get('/search', { q: searchQuery.trim() });
            setSearchOpen(false);
        }
    };

    return (
        <div className="min-h-screen bg-white text-[#111111]">
            {/* Top Utility Bar */}
            <div className="border-b border-zinc-200 bg-[#F8F9FA] text-xs text-zinc-600">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2">
                    <div className="flex items-center gap-3">
                        <span className="font-medium text-zinc-800">{today}</span>
                        <span className="hidden text-zinc-400 sm:inline">|</span>
                        <span className="hidden sm:inline">ঢাকা সংস্করণ</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            onClick={() => setSearchOpen((v) => !v)}
                            className="cursor-pointer font-medium text-zinc-700 hover:text-[#D60000]"
                        >
                            অনুসন্ধান
                        </button>
                        {auth.user ? (
                            <Link
                                href="/admin"
                                className="font-semibold text-[#D60000] hover:underline"
                            >
                                Newsroom CMS ({auth.user.name})
                            </Link>
                        ) : (
                            <Link
                                href="/login"
                                className="font-medium text-zinc-700 hover:text-[#D60000]"
                            >
                                Newsroom Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            {/* Masthead */}
            <header className="border-b border-zinc-200 bg-white">
                <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-5">
                    <Link href="/" className="group text-center">
                        <div className="font-serif text-4xl font-extrabold tracking-tight text-[#111111] sm:text-5xl">
                            Bartayan <span className="text-[#D60000]">News</span>
                        </div>
                        <div className="mt-1 text-[11px] font-medium tracking-[0.2em] text-zinc-500 uppercase">
                            বার্তায়ন নিউজ · সত্য ও ন্যায়ের পথে প্রতিদিন
                        </div>
                    </Link>
                </div>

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
                                placeholder="খবর খুঁজুন..."
                                autoFocus
                                className="flex-1 rounded border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            />
                            <button
                                type="submit"
                                className="cursor-pointer rounded bg-[#D60000] px-5 py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                            >
                                খুঁজুন
                            </button>
                        </form>
                    </div>
                )}
            </header>

            {/* Sticky Category Navbar */}
            <nav className="sticky top-0 z-30 border-b-2 border-[#111111] bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2.5 text-sm font-semibold">
                    <Link
                        href="/"
                        className={`shrink-0 rounded px-3 py-1 transition ${
                            !activeCategorySlug
                                ? 'bg-[#D60000] text-white'
                                : 'text-zinc-800 hover:text-[#D60000]'
                        }`}
                    >
                        সর্বশেষ
                    </Link>
                    {categories.map((cat) => (
                        <Link
                            key={cat.id}
                            href={`/category/${cat.slug}`}
                            className={`shrink-0 rounded px-3 py-1 transition ${
                                activeCategorySlug === cat.slug
                                    ? 'bg-[#D60000] text-white'
                                    : 'text-zinc-800 hover:text-[#D60000]'
                            }`}
                        >
                            {cat.name_bn}
                        </Link>
                    ))}
                </div>
            </nav>

            {/* Breaking News Ticker */}
            {breakingNews.length > 0 && (
                <div className="border-b border-zinc-200 bg-[#FFF5F5]">
                    <div className="mx-auto flex max-w-7xl items-center overflow-hidden px-4 py-2">
                        <span className="mr-4 shrink-0 rounded bg-[#D60000] px-2.5 py-0.5 text-xs font-bold tracking-wide text-white">
                            ব্রেকিং
                        </span>
                        <div className="min-w-0 flex-1 overflow-hidden">
                            <div className="animate-ticker gap-10 text-sm font-medium text-zinc-900">
                                {[...breakingNews, ...breakingNews].map((item, i) => (
                                    <span key={`${item.id}-${i}`} className="inline-flex items-center gap-2">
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

            <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>

            {/* Newspaper Footer */}
            <footer className="mt-12 border-t-2 border-zinc-900 bg-[#F8F9FA] py-10 text-sm text-zinc-600">
                <div className="mx-auto max-w-7xl px-4">
                    <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-8 md:flex-row md:items-center">
                        <div>
                            <div className="font-serif text-2xl font-extrabold text-[#111111]">
                                Bartayan <span className="text-[#D60000]">News</span>
                            </div>
                            <p className="mt-1 text-xs text-zinc-500">
                                বার্তায়ন নিউজ · প্রগতিশীল ও নির্ভীক সাংবাদিকতা · Powered by Laravel Rust
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs font-semibold text-zinc-700">
                            {categories.map((cat) => (
                                <Link
                                    key={cat.id}
                                    href={`/category/${cat.slug}`}
                                    className="hover:text-[#D60000]"
                                >
                                    {cat.name_bn}
                                </Link>
                            ))}
                        </div>
                    </div>
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
                        <span>© ২০২৬ Bartayan News (বার্তায়ন নিউজ)। সর্বস্বত্ব সংরক্ষিত।</span>
                        <Link href="/admin" className="font-medium text-zinc-700 hover:text-[#D60000]">
                            Editorial Desk & RBAC Admin →
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
