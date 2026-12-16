import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import ImageUploader from '../../../components/ImageUploader';
import type { PhotoGallery } from '../../../types';

interface Props {
    photos: PhotoGallery[];
}

export default function PhotosIndex({ photos }: Props) {
    const [editing, setEditing] = useState<PhotoGallery | null>(null);
    const adminUrl = useAdminUrl();

    const { data, setData, post, put, reset, processing } = useForm({
        title: '',
        title_en: '',
        image_url: '',
        caption: '',
        photographer: '',
        sort_order: photos.length + 1,
        is_active: true,
    });

    const startEdit = (p: PhotoGallery) => {
        setEditing(p);
        setData({
            title: p.title,
            title_en: p.title_en ?? '',
            image_url: p.image_url,
            caption: p.caption ?? '',
            photographer: p.photographer ?? '',
            sort_order: p.sort_order,
            is_active: p.is_active,
        });
    };

    const cancelEdit = () => {
        setEditing(null);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(adminUrl(`/photos/${editing.id}`), {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            post(adminUrl('/photos'), { onSuccess: () => reset() });
        }
    };

    const toggleActive = (p: PhotoGallery) => {
        router.put(adminUrl(`/photos/${p.id}`), {
            title: p.title,
            title_en: p.title_en ?? '',
            image_url: p.image_url,
            caption: p.caption ?? '',
            photographer: p.photographer ?? '',
            sort_order: p.sort_order,
            is_active: !p.is_active,
        });
    };

    return (
        <AdminLayout title="Photo Gallery Manager">
            <Head title="Photo Gallery — Bartayan News" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            {editing ? 'Edit Photo Story' : 'Add Photo Story'}
                        </h2>
                        {editing && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                                className="cursor-pointer text-xs font-medium text-zinc-500 hover:text-zinc-900"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Title (Bangla) *
                        </label>
                        <input
                            type="text"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Title (English)
                        </label>
                        <input
                            type="text"
                            value={data.title_en}
                            onChange={(e) => setData('title_en', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Photo (Upload from Device or Paste URL) *
                        </label>
                        <div className="flex flex-wrap items-start gap-2">
                            <input
                                type="text"
                                value={data.image_url}
                                onChange={(e) => setData('image_url', e.target.value)}
                                placeholder="https://... or /uploads/..."
                                className="flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
                                required
                            />
                            <ImageUploader
                                label="Upload Photo"
                                onUploaded={(url) => setData('image_url', url)}
                            />
                        </div>
                        {data.image_url && (
                            <img
                                src={data.image_url}
                                alt="Preview"
                                className="mt-2 h-32 w-full rounded border border-zinc-200 object-cover"
                            />
                        )}
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Caption
                        </label>
                        <textarea
                            rows={2}
                            value={data.caption}
                            onChange={(e) => setData('caption', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Photographer
                            </label>
                            <input
                                type="text"
                                value={data.photographer}
                                onChange={(e) => setData('photographer', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Order
                            </label>
                            <input
                                type="number"
                                value={data.sort_order}
                                onChange={(e) => setData('sort_order', Number(e.target.value))}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        {editing ? 'Update Photo Story' : 'Add to Photo Gallery'}
                    </button>
                </form>

                <div className="space-y-3 lg:col-span-2">
                    {photos.map((p) => (
                        <div
                            key={p.id}
                            className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-4"
                        >
                            <div className="flex items-center gap-4">
                                <img
                                    src={p.image_url}
                                    alt={p.title}
                                    className="h-16 w-28 rounded object-cover"
                                />
                                <div>
                                    <div className="font-serif font-bold text-zinc-900">
                                        {p.title}
                                    </div>
                                    <div className="text-xs text-zinc-500">
                                        {p.photographer ?? 'Staff Photographer'} · Order{' '}
                                        {p.sort_order}
                                    </div>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3 text-xs">
                                <button
                                    type="button"
                                    onClick={() => startEdit(p)}
                                    className="cursor-pointer font-medium text-zinc-700 hover:text-[#D60000]"
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleActive(p)}
                                    className={`cursor-pointer rounded px-2.5 py-1 font-medium ${
                                        p.is_active
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-zinc-100 text-zinc-600'
                                    }`}
                                >
                                    {p.is_active ? 'Active' : 'Hidden'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.delete(adminUrl(`/photos/${p.id}`))}
                                    className="cursor-pointer text-rose-600 hover:underline"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </AdminLayout>
    );
}
