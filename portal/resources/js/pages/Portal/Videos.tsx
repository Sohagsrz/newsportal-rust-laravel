import { Link, usePage } from '@inertiajs/react';
import { PlayIcon } from '../../components/Icons';
import PortalLayout from '../../components/PortalLayout';
import type { SharedProps, VideoItem } from '../../types';

interface Props {
    videos: VideoItem[];
}

export default function VideosPage({ videos }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';

    return (
        <PortalLayout>
            <div className="mb-8 border-b-2 border-[#D60000] pb-3">
                <h1 className="font-serif text-3xl font-extrabold text-[#111111]">
                    {isEn ? 'Videos' : 'ভিডিও গ্যালারি'}
                </h1>
                <p className="mt-1 text-sm text-zinc-600">
                    {isEn
                        ? 'Video reports, interviews, and special coverage'
                        : 'ভিডিও প্রতিবেদন, সাক্ষাৎকার ও বিশেষ আয়োজন'}
                </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {videos.map((v) => (
                    <Link
                        key={v.id}
                        href={`/videos/${v.id}`}
                        className="group block border-b border-zinc-200 pb-5"
                    >
                        <div className="relative mb-3 overflow-hidden bg-zinc-900">
                            <img
                                src={v.thumbnail_url}
                                alt={v.title}
                                className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                            <span className="absolute inset-0 flex items-center justify-center">
                                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D60000]/90 text-white shadow-lg">
                                    <PlayIcon className="ml-0.5 h-5 w-5" />
                                </span>
                            </span>
                            {v.duration && (
                                <span className="absolute right-2 bottom-2 rounded bg-black/80 px-2 py-0.5 font-mono text-xs text-white">
                                    {v.duration}
                                </span>
                            )}
                        </div>
                        <h2 className="font-serif text-lg font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                            {isEn && v.title_en ? v.title_en : v.title}
                        </h2>
                    </Link>
                ))}
            </div>
        </PortalLayout>
    );
}
