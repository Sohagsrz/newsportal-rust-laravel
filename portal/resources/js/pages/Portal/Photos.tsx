import { Link, usePage } from '@inertiajs/react';
import PortalLayout from '../../components/PortalLayout';
import type { PhotoGallery, SharedProps } from '../../types';

interface Props {
    photos: PhotoGallery[];
}

export default function PhotosPage({ photos }: Props) {
    const { locale } = usePage<SharedProps>().props;
    const isEn = locale === 'en';

    return (
        <PortalLayout>
            <div className="mb-8 border-b-2 border-[#D60000] pb-3">
                <h1 className="font-serif text-3xl font-extrabold text-[#111111]">
                    {isEn ? 'Photo Gallery' : 'ছবির গল্প'}
                </h1>
                <p className="mt-1 text-sm text-zinc-600">
                    {isEn
                        ? 'Visual journalism and featured photography'
                        : 'আলোচিত আলোকচিত্র ও ছবির গল্প'}
                </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {photos.map((photo) => (
                    <Link
                        key={photo.id}
                        href={`/photos/${photo.id}`}
                        className="group block border-b border-zinc-200 pb-5"
                    >
                        <div className="mb-3 overflow-hidden bg-zinc-100">
                            <img
                                src={photo.image_url}
                                alt={photo.title}
                                className="h-56 w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                        </div>
                        <h2 className="font-serif text-lg font-bold leading-snug text-zinc-900 group-hover:text-[#D60000]">
                            {isEn && photo.title_en ? photo.title_en : photo.title}
                        </h2>
                        {photo.photographer && (
                            <div className="mt-1 text-xs text-zinc-500">
                                {isEn ? 'Photo:' : 'ছবি:'} {photo.photographer}
                            </div>
                        )}
                    </Link>
                ))}
            </div>
        </PortalLayout>
    );
}
