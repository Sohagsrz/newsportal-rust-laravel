import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import ImageUploader from '../../../components/ImageUploader';
import type { VideoItem } from '../../../types';

interface Props {
    videos: VideoItem[];
}

export default function VideosIndex({ videos }: Props) {
    const [editing, setEditing] = useState<VideoItem | null>(null);
    const adminUrl = useAdminUrl();

    const { data, setData, post, put, reset, processing } = useForm({
        title: '',
        title_en: '',
        video_url: '',
        thumbnail_url: '',
        duration: '',
        sort_order: videos.length + 1,
        is_active: true,
    });

    const startEdit = (v: VideoItem) => {
        setEditing(v);
        setData({
            title: v.title,
            title_en: v.title_en ?? '',
            video_url: v.video_url,
            thumbnail_url: v.thumbnail_url,
            duration: v.duration ?? '',
            sort_order: v.sort_order,
            is_active: v.is_active,
        });
    };

    const cancelEdit = () => {
        setEditing(null);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(adminUrl(`/videos/${editing.id}`), {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            post(adminUrl('/videos'), { onSuccess: () => reset() });
        }
    };

    const toggleActive = (v: VideoItem) => {
        router.put(adminUrl(`/videos/${v.id}`), {
            title: v.title,
            title_en: v.title_en ?? '',
            video_url: v.video_url,
            thumbnail_url: v.thumbnail_url,
            duration: v.duration ?? '',
            sort_order: v.sort_order,
            is_active: !v.is_active,
        });
    };

    return (
        <AdminLayout title="Video Section Manager">
            <Head title="Videos — Bartayan News" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            {editing ? 'Edit Video' : 'Add Video'}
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
                            Video Embed URL *
                        </label>
                        <input
                            type="url"
                            value={data.video_url}
                            onChange={(e) => setData('video_url', e.target.value)}
                            placeholder="https://www.youtube.com/embed/..."
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Thumbnail (Upload or Paste URL) *
                        </label>
                        <div className="flex flex-wrap items-start gap-2">
                            <input
                                type="text"
                                value={data.thumbnail_url}
                                onChange={(e) => setData('thumbnail_url', e.target.value)}
                                className="flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
                                required
                            />
                            <ImageUploader
                                label="Upload"
                                onUploaded={(url) => setData('thumbnail_url', url)}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Duration
                            </label>
                            <input
                                type="text"
                                value={data.duration}
                                onChange={(e) => setData('duration', e.target.value)}
                                placeholder="04:15"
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
                        {editing ? 'Update Video' : 'Publish Video'}
                    </button>
                </form>

                <div className="space-y-3 lg:col-span-2">
                    {videos.map((v) => (
                        <div
                            key={v.id}
                            className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-4"
                        >
                            <div className="flex items-center gap-4">
                                <img
                                    src={v.thumbnail_url}
                                    alt={v.title}
                                    className="h-16 w-28 rounded object-cover"
                                />
                                <div>
                                    <div className="font-serif font-bold text-zinc-900">
                                        {v.title}
                                    </div>
                                    <div className="text-xs text-zinc-500">
                                        {v.duration ?? '—'} · Order {v.sort_order}
                                    </div>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3 text-xs">
                                <button
                                    type="button"
                                    onClick={() => startEdit(v)}
                                    className="cursor-pointer font-medium text-zinc-700 hover:text-[#D60000]"
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleActive(v)}
                                    className={`cursor-pointer rounded px-2.5 py-1 font-medium ${
                                        v.is_active
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-zinc-100 text-zinc-600'
                                    }`}
                                >
                                    {v.is_active ? 'Active' : 'Hidden'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.delete(adminUrl(`/videos/${v.id}`))}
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
