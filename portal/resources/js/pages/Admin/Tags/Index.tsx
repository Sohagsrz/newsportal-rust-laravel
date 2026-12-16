import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Tag } from '../../../types';

interface Props {
    tags: Tag[];
}

export default function TagsIndex({ tags }: Props) {
    const adminUrl = useAdminUrl();
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editName, setEditName] = useState('');
    const [editSlug, setEditSlug] = useState('');

    const { data, setData, post, processing, reset, errors } = useForm({
        name: '',
        slug: '',
    });

    const createTag = (e: React.FormEvent) => {
        e.preventDefault();
        post(adminUrl('/tags'), {
            onSuccess: () => reset(),
        });
    };

    const startEdit = (tag: Tag) => {
        setEditingId(tag.id);
        setEditName(tag.name);
        setEditSlug(tag.slug);
    };

    const saveEdit = (id: number) => {
        router.put(
            adminUrl(`/tags/${id}`),
            { name: editName, slug: editSlug },
            {
                onSuccess: () => setEditingId(null),
            },
        );
    };

    const removeTag = (tag: Tag) => {
        if (!confirm(`Delete tag "#${tag.name}"?`)) return;
        router.delete(adminUrl(`/tags/${tag.id}`));
    };

    return (
        <AdminLayout title="Story Tags">
            <Head title="Tags" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Create Tag */}
                <form
                    onSubmit={createTag}
                    className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-4"
                >
                    <h2 className="mb-4 font-serif text-lg font-bold text-zinc-900">
                        Add New Tag
                    </h2>

                    <div className="space-y-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Tag Name *
                            </label>
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="e.g. নির্বাচন ২০২৬"
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                required
                            />
                            {errors.name && (
                                <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Slug (optional)
                            </label>
                            <input
                                type="text"
                                value={data.slug}
                                onChange={(e) => setData('slug', e.target.value)}
                                placeholder="auto-generated-if-empty"
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full cursor-pointer rounded bg-[#D60000] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A80000] disabled:opacity-60"
                        >
                            {processing ? 'Saving...' : 'Create Tag'}
                        </button>
                    </div>
                </form>

                {/* Tag List */}
                <div className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-8">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            All Tags ({tags.length})
                        </h2>
                    </div>

                    {tags.length === 0 ? (
                        <p className="py-8 text-center text-sm text-zinc-500">
                            No tags yet. Create your first tag on the left.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-zinc-200 text-xs uppercase tracking-wider text-zinc-500">
                                        <th className="py-2 pr-3">Name</th>
                                        <th className="py-2 pr-3">Slug</th>
                                        <th className="py-2 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100">
                                    {tags.map((tag) => {
                                        const isEditing = editingId === tag.id;
                                        return (
                                            <tr key={tag.id}>
                                                <td className="py-2.5 pr-3">
                                                    {isEditing ? (
                                                        <input
                                                            type="text"
                                                            value={editName}
                                                            onChange={(e) =>
                                                                setEditName(e.target.value)
                                                            }
                                                            className="w-full rounded border border-zinc-300 px-2 py-1 text-sm"
                                                        />
                                                    ) : (
                                                        <span className="font-medium text-zinc-900">
                                                            #{tag.name}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-2.5 pr-3 font-mono text-xs text-zinc-500">
                                                    {isEditing ? (
                                                        <input
                                                            type="text"
                                                            value={editSlug}
                                                            onChange={(e) =>
                                                                setEditSlug(e.target.value)
                                                            }
                                                            className="w-full rounded border border-zinc-300 px-2 py-1 text-xs"
                                                        />
                                                    ) : (
                                                        <a
                                                            href={`/tag/${tag.slug}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="hover:text-[#D60000] hover:underline"
                                                        >
                                                            /tag/{tag.slug}
                                                        </a>
                                                    )}
                                                </td>
                                                <td className="py-2.5 text-right">
                                                    {isEditing ? (
                                                        <div className="inline-flex gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => saveEdit(tag.id)}
                                                                className="cursor-pointer rounded bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-700"
                                                            >
                                                                Save
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingId(null)}
                                                                className="cursor-pointer rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="inline-flex gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => startEdit(tag)}
                                                                className="cursor-pointer rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeTag(tag)}
                                                                className="cursor-pointer rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
