import { Link, usePage } from '@inertiajs/react';
import AdSlot from '../../components/AdSlot';
import { PlayIcon } from '../../components/Icons';
import PortalLayout from '../../components/PortalLayout';
import type { SharedProps, VideoItem } from '../../types';

interface Props {
    video: VideoItem;
    moreVideos: VideoItem[];
}

export default function VideoDetail({ video, moreVideos }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';
    const title = isEn && video.title_en ? video.title_en : video.title;

    return (
        <PortalLayout>
            <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-8">
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-zinc-500">
                        <Link href="/" className="hover:text-[#D60000]">
                            {isEn ? 'Home' : 'হোম'}
                        </Link>
                        <span>/</span>
                        <Link href="/videos" className="text-[#D60000] hover:underline">
                            {isEn ? 'Videos' : 'ভিডিও'}
                        </Link>
                    </div>

                    <div className="aspect-video w-full overflow-hidden rounded bg-black shadow-lg">
                        <iframe
                            src={video.video_url}
                            title={title}
                            className="h-full w-full"
                            allowFullScreen
                        />
                    </div>

                    <h1 className="mt-5 font-serif text-2xl font-extrabold leading-snug text-[#111111] sm:text-3xl">
                        {title}
                    </h1>

                    {video.duration && (
                        <div className="mt-2 text-xs font-medium text-zinc-500">
                            {isEn ? 'Duration:' : 'ব্যাপ্তিকাল:'} {video.duration}
                        </div>
                    )}

                    <AdSlot placement="article_inline" className="mt-8" />
                </div>

                <aside className="space-y-6 lg:col-span-4">
                    <AdSlot placement="sidebar_rect" />

                    <div className="border border-zinc-200 bg-[#FAF9F6] p-5">
                        <div className="mb-4 flex items-center justify-between border-b-2 border-[#D60000] pb-2">
                            <h2 className="font-serif text-lg font-bold text-zinc-900">
                                {isEn ? 'More Videos' : 'আরও ভিডিও'}
                            </h2>
                            <Link
                                href="/videos"
                                className="text-xs font-semibold text-[#D60000] hover:underline"
                            >
                                {isEn ? 'All →' : 'সব →'}
                            </Link>
                        </div>

                        <div className="space-y-4">
                            {moreVideos.map((v) => (
                                <Link
                                    key={v.id}
                                    href={`/videos/${v.id}`}
                                    className="group flex gap-3 border-b border-zinc-200 pb-3 last:border-b-0 last:pb-0"
                                >
                                    <div className="relative h-16 w-28 shrink-0 overflow-hidden bg-zinc-900">
                                        <img
                                            src={v.thumbnail_url}
                                            alt={v.title}
                                            className="h-full w-full object-cover"
                                        />
                                        <span className="absolute inset-0 flex items-center justify-center text-white">
                                            <PlayIcon className="h-5 w-5 drop-shadow" />
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="font-serif text-sm font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                            {isEn && v.title_en ? v.title_en : v.title}
                                        </h3>
                                        {v.duration && (
                                            <span className="mt-1 block font-mono text-[11px] text-zinc-500">
                                                {v.duration}
                                            </span>
                                        )}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </aside>
            </div>
        </PortalLayout>
    );
}
