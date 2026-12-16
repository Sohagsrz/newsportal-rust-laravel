import { Link, usePage } from '@inertiajs/react';
import PortalLayout from '../../components/PortalLayout';
import type { Article, Category, PhotoGallery, SharedProps, VideoItem } from '../../types';

interface Props {
    categories: Category[];
    articles: Article[];
    videos: VideoItem[];
    photos: PhotoGallery[];
}

export default function SitemapPage({ categories, articles, videos, photos }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';

    return (
        <PortalLayout>
            <div className="mb-8 border-b-2 border-[#D60000] pb-3">
                <h1 className="font-serif text-3xl font-extrabold text-[#111111]">
                    {isEn ? 'Sitemap' : 'সাইটম্যাপ'}
                </h1>
                <p className="mt-1 text-sm text-zinc-600">
                    {isEn
                        ? 'Complete directory of sections, stories, videos, photo galleries, and feeds.'
                        : 'বার্তায়ন নিউজের সকল বিভাগ, সংবাদ, ভিডিও, ছবির গল্প ও ফিডের পূর্ণাঙ্গ তালিকা।'}
                </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                <section className="rounded border border-zinc-200 bg-white p-5">
                    <h2 className="mb-3 border-b border-zinc-200 pb-2 font-serif text-lg font-bold text-[#111111]">
                        {isEn ? 'News Sections' : 'সংবাদ বিভাগসমূহ'}
                    </h2>
                    <ul className="space-y-2 text-sm">
                        <li>
                            <Link href="/" className="font-medium text-zinc-800 hover:text-[#D60000]">
                                {isEn ? 'Home' : 'হোমপেজ'}
                            </Link>
                        </li>
                        {categories.map((cat) => (
                            <li key={cat.id}>
                                <Link
                                    href={`/category/${cat.slug}`}
                                    className="text-zinc-700 hover:text-[#D60000]"
                                >
                                    {isEn ? cat.name : cat.name_bn}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link
                                href="/videos"
                                className="font-semibold text-[#D60000] hover:underline"
                            >
                                {isEn ? 'Videos' : 'ভিডিও গ্যালারি'}
                            </Link>
                        </li>
                        <li>
                            <Link
                                href="/photos"
                                className="font-semibold text-[#D60000] hover:underline"
                            >
                                {isEn ? 'Photo Gallery' : 'ছবির গল্প'}
                            </Link>
                        </li>
                    </ul>

                    <h3 className="mt-6 mb-2 border-b border-zinc-200 pb-1 text-xs font-bold uppercase tracking-wider text-zinc-500">
                        Feeds & Crawlers
                    </h3>
                    <ul className="space-y-1.5 text-xs">
                        <li>
                            <a href="/sitemap.xml" className="text-zinc-600 hover:text-[#D60000]">
                                XML Sitemap (/sitemap.xml)
                            </a>
                        </li>
                        <li>
                            <a href="/rss.xml" className="text-zinc-600 hover:text-[#D60000]">
                                RSS 2.0 Feed (/rss.xml)
                            </a>
                        </li>
                        <li>
                            <a href="/robots.txt" className="text-zinc-600 hover:text-[#D60000]">
                                Robots.txt (/robots.txt)
                            </a>
                        </li>
                    </ul>
                </section>

                <section className="rounded border border-zinc-200 bg-white p-5">
                    <h2 className="mb-3 border-b border-zinc-200 pb-2 font-serif text-lg font-bold text-[#111111]">
                        {isEn ? 'Latest Stories' : 'সাম্প্রতিক সংবাদ'}
                    </h2>
                    <ul className="space-y-2 text-sm">
                        {articles.map((a) => (
                            <li key={a.id} className="border-b border-zinc-100 pb-1.5 last:border-b-0">
                                <Link
                                    href={`/news/${a.slug}`}
                                    className="text-zinc-800 hover:text-[#D60000]"
                                >
                                    {a.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="space-y-6">
                    <div className="rounded border border-zinc-200 bg-white p-5">
                        <h2 className="mb-3 border-b border-zinc-200 pb-2 font-serif text-lg font-bold text-[#111111]">
                            {isEn ? 'Videos' : 'ভিডিও'}
                        </h2>
                        <ul className="space-y-2 text-sm">
                            {videos.map((v) => (
                                <li key={v.id}>
                                    <Link
                                        href={`/videos/${v.id}`}
                                        className="text-zinc-700 hover:text-[#D60000]"
                                    >
                                        {isEn && v.title_en ? v.title_en : v.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="rounded border border-zinc-200 bg-white p-5">
                        <h2 className="mb-3 border-b border-zinc-200 pb-2 font-serif text-lg font-bold text-[#111111]">
                            {isEn ? 'Photo Stories' : 'ছবির গল্প'}
                        </h2>
                        <ul className="space-y-2 text-sm">
                            {photos.map((p) => (
                                <li key={p.id}>
                                    <Link
                                        href={`/photos/${p.id}`}
                                        className="text-zinc-700 hover:text-[#D60000]"
                                    >
                                        {isEn && p.title_en ? p.title_en : p.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </div>
        </PortalLayout>
    );
}
