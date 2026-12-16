import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '../../../components/AdminLayout';
import type { Category } from '../../../types';

interface Props {
    categories: Category[];
}

export default function CategoriesIndex({ categories }: Props) {
    const { data, setData, post, reset, processing } = useForm({
        name: '',
        name_bn: '',
        slug: '',
        description: '',
        sort_order: categories.length + 1,
        is_active: true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/categories', { onSuccess: () => reset() });
    };

    return (
        <AdminLayout title="Categories">
            <Head title="Categories — Newsroom CMS" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <h2 className="font-serif text-lg font-bold text-zinc-900">Add Category</h2>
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
                            Sort Order
                        </label>
                        <input
                            type="number"
                            value={data.sort_order}
                            onChange={(e) => setData('sort_order', Number(e.target.value))}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        Create Category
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
                                <th className="px-4 py-3 text-right">Action</th>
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
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (confirm(`Delete ${cat.name}?`)) {
                                                    router.delete(`/admin/categories/${cat.slug}`);
                                                }
                                            }}
                                            className="cursor-pointer text-xs font-medium text-rose-600 hover:underline"
                                        >
                                            Delete
                                        </button>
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
