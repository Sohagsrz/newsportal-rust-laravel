import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Category } from '../../../types';

interface Props {
    categories: Category[];
}

export default function CategoriesIndex({ categories }: Props) {
    const [editing, setEditing] = useState<Category | null>(null);
    const adminUrl = useAdminUrl();

    const { data, setData, post, put, reset, processing } = useForm({
        name: '',
        name_bn: '',
        slug: '',
        description: '',
        sort_order: categories.length + 1,
        is_active: true,
    });

    const startEdit = (cat: Category) => {
        setEditing(cat);
        setData({
            name: cat.name,
            name_bn: cat.name_bn,
            slug: cat.slug,
            description: cat.description ?? '',
            sort_order: cat.sort_order,
            is_active: cat.is_active,
        });
    };

    const cancelEdit = () => {
        setEditing(null);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(adminUrl(`/categories/${editing.slug}`), {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            post(adminUrl('/categories'), { onSuccess: () => reset() });
        }
    };

    return (
        <AdminLayout title="Categories">
            <Head title="Categories — Bartayan News" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            {editing ? 'Edit Category' : 'Add Category'}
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
                            English Name *
                        </label>
                        <input
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Bangla Name (বাংলা) *
                        </label>
                        <input
                            type="text"
                            value={data.name_bn}
                            onChange={(e) => setData('name_bn', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Slug *
                        </label>
                        <input
                            type="text"
                            value={data.slug}
                            onChange={(e) => setData('slug', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 font-mono text-xs"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Description
                        </label>
                        <input
                            type="text"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Sort Order
                            </label>
                            <input
                                type="number"
                                value={data.sort_order}
                                onChange={(e) => setData('sort_order', Number(e.target.value))}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <label className="mt-6 flex items-center gap-2 text-xs font-medium">
                            <input
                                type="checkbox"
                                checked={data.is_active}
                                onChange={(e) => setData('is_active', e.target.checked)}
                            />
                            Active
                        </label>
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        {editing ? 'Update Category' : 'Create Category'}
                    </button>
                </form>

                <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white lg:col-span-2">
                    <table className="min-w-full divide-y divide-zinc-200 text-sm">
                        <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase text-zinc-500">
                            <tr>
                                <th className="px-4 py-3">Order</th>
                                <th className="px-4 py-3">Bangla</th>
                                <th className="px-4 py-3">English</th>
                                <th className="px-4 py-3">Slug</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {categories.map((cat) => (
                                <tr key={cat.id}>
                                    <td className="px-4 py-3 font-mono text-xs">{cat.sort_order}</td>
                                    <td className="px-4 py-3 font-semibold">{cat.name_bn}</td>
                                    <td className="px-4 py-3 text-zinc-600">{cat.name}</td>
                                    <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                                        {cat.slug}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex items-center gap-3 text-xs font-medium">
                                            <button
                                                type="button"
                                                onClick={() => startEdit(cat)}
                                                className="cursor-pointer text-zinc-700 hover:text-[#D60000]"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (confirm(`Delete ${cat.name}?`)) {
                                                        router.delete(adminUrl(`/categories/${cat.slug}`));
                                                    }
                                                }}
                                                className="cursor-pointer text-rose-600 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}
