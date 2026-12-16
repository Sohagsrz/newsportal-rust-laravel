import { Link, usePage } from '@inertiajs/react';
import AdSlot from '../../components/AdSlot';
import PortalLayout from '../../components/PortalLayout';
import type { PhotoGallery, SharedProps } from '../../types';

interface Props {
    photo: PhotoGallery;
    morePhotos: PhotoGallery[];
}

export default function PhotoDetail({ photo, morePhotos }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';
    const title = isEn && photo.title_en ? photo.title_en : photo.title;

    return (
        <PortalLayout>
            <div className="grid gap-10 lg:grid-cols-12">
                <article className="lg:col-span-8">
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-zinc-500">
                        <Link href="/" className="hover:text-[#D60000]">
                            {isEn ? 'Home' : 'হোম'}
                        </Link>
                        <span>/</span>
                        <Link href="/photos" className="text-[#D60000] hover:underline">
                            {isEn ? 'Photo Gallery' : 'ছবির গল্প'}
                        </Link>
                    </div>

                    <h1 className="mb-4 font-serif text-3xl font-extrabold leading-tight text-[#111111]">
                        {title}
                    </h1>

                    {photo.photographer && (
                        <div className="mb-5 border-y border-zinc-200 py-2.5 text-xs font-semibold text-zinc-600">
                            {isEn ? 'Photographer:' : 'আলোকচিত্রী:'}{' '}
                            <span className="text-zinc-900">{photo.photographer}</span>
                        </div>
                    )}

                    <figure className="overflow-hidden bg-zinc-100">
                        <img
                            src={photo.image_url}
                            alt={title}
                            className="w-full object-contain"
                        />
                        {photo.caption && (
                            <figcaption className="border-t border-zinc-200 bg-zinc-50 p-4 text-sm leading-relaxed text-zinc-700">
                                {photo.caption}
                            </figcaption>
                        )}
                    </figure>

                    <AdSlot placement="article_inline" className="mt-8" />
                </article>

                <aside className="space-y-6 lg:col-span-4">
                    <AdSlot placement="sidebar_rect" />

                    <div className="border border-zinc-200 bg-[#FAF9F6] p-5">
                        <div className="mb-4 flex items-center justify-between border-b-2 border-[#D60000] pb-2">
                            <h2 className="font-serif text-lg font-bold text-zinc-900">
                                {isEn ? 'More Photo Stories' : 'আরও ছবির গল্প'}
                            </h2>
                            <Link
                                href="/photos"
                                className="text-xs font-semibold text-[#D60000] hover:underline"
                            >
                                {isEn ? 'All →' : 'সব →'}
                            </Link>
                        </div>

                        <div className="space-y-4">
                            {morePhotos.map((p) => (
                                <Link
                                    key={p.id}
                                    href={`/photos/${p.id}`}
                                    className="group flex gap-3 border-b border-zinc-200 pb-3 last:border-b-0 last:pb-0"
                                >
                                    <img
                                        src={p.image_url}
                                        alt={p.title}
                                        className="h-16 w-28 shrink-0 object-cover"
                                    />
                                    <div>
                                        <h3 className="font-serif text-sm font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                                            {isEn && p.title_en ? p.title_en : p.title}
                                        </h3>
                                        {p.photographer && (
                                            <span className="mt-1 block text-[11px] text-zinc-500">
                                                {p.photographer}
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
