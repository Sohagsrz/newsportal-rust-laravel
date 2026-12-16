import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '../../../components/AdminLayout';
import { ChevronDownIcon, ChevronUpIcon } from '../../../components/Icons';
import type { Category, MenuItem } from '../../../types';

interface Props {
    items: MenuItem[];
    categories: Category[];
}

export default function MenusIndex({ items, categories }: Props) {
    const { data, setData, post, reset, processing } = useForm({
        location: 'header',
        label_bn: '',
        label_en: '',
        url: '',
        sort_order: items.length,
        is_active: true,
        open_in_new_tab: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/menus', { onSuccess: () => reset() });
    };

    const fillFromCategory = (catId: string) => {
        const cat = categories.find((c) => String(c.id) === catId);
        if (cat) {
            setData({
                ...data,
                label_bn: cat.name_bn,
                label_en: cat.name,
                url: `/category/${cat.slug}`,
            });
        }
    };

    const toggleActive = (item: MenuItem) => {
        router.put(`/admin/menus/${item.id}`, {
            location: item.location,
            label_bn: item.label_bn,
            label_en: item.label_en,
            url: item.url,
            sort_order: item.sort_order,
            is_active: !item.is_active,
            open_in_new_tab: item.open_in_new_tab,
        });
    };

    const moveOrder = (item: MenuItem, delta: number) => {
        router.put(`/admin/menus/${item.id}`, {
            location: item.location,
            label_bn: item.label_bn,
            label_en: item.label_en,
            url: item.url,
            sort_order: Math.max(0, item.sort_order + delta),
            is_active: item.is_active,
            open_in_new_tab: item.open_in_new_tab,
        });
    };

    return (
        <AdminLayout title="Menu Builder">
            <Head title="Menu Builder — Bartayan News" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <h2 className="font-serif text-lg font-bold text-zinc-900">Add Menu Item</h2>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Quick Fill from Category (optional)
                        </label>
                        <select
                            onChange={(e) => fillFromCategory(e.target.value)}
                            defaultValue=""
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            <option value="">Choose a category...</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name_bn} ({c.name})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Location
                        </label>
                        <select
                            value={data.location}
                            onChange={(e) => setData('location', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            <option value="header">Header Navbar</option>
                            <option value="footer">Footer Links</option>
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Bangla Label *
                        </label>
                        <input
                            type="text"
                            value={data.label_bn}
                            onChange={(e) => setData('label_bn', e.target.value)}
                            placeholder="বাংলাদেশ"
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            English Label *
                        </label>
                        <input
                            type="text"
                            value={data.label_en}
                            onChange={(e) => setData('label_en', e.target.value)}
                            placeholder="Bangladesh"
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            URL / Path *
                        </label>
                        <input
                            type="text"
                            value={data.url}
                            onChange={(e) => setData('url', e.target.value)}
                            placeholder="/category/bangladesh"
                            className="w-full rounded border border-zinc-300 px-3 py-2 font-mono text-xs"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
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
                        <label className="mt-6 flex items-center gap-2 text-xs font-medium">
                            <input
                                type="checkbox"
                                checked={data.open_in_new_tab}
                                onChange={(e) => setData('open_in_new_tab', e.target.checked)}
                            />
                            New Tab
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        Add to Menu
                    </button>
                </form>

                <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white lg:col-span-2">
                    <table className="min-w-full divide-y divide-zinc-200 text-sm">
                        <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase text-zinc-500">
                            <tr>
                                <th className="px-4 py-3">Order</th>
                                <th className="px-4 py-3">Bangla / English</th>
                                <th className="px-4 py-3">URL</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {items.map((item) => (
                                <tr key={item.id}>
                                    <td className="px-4 py-3">
                                        <div className="inline-flex items-center gap-1 font-mono text-xs">
                                            <button
                                                type="button"
                                                onClick={() => moveOrder(item, -1)}
                                                className="cursor-pointer rounded border border-zinc-200 p-1 hover:bg-zinc-100"
                                            >
                                                <ChevronUpIcon />
                                            </button>
                                            <span className="w-5 text-center">{item.sort_order}</span>
                                            <button
                                                type="button"
                                                onClick={() => moveOrder(item, 1)}
                                                className="cursor-pointer rounded border border-zinc-200 p-1 hover:bg-zinc-100"
                                            >
                                                <ChevronDownIcon />
                                            </button>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="font-semibold text-zinc-900">
                                            {item.label_bn}
                                        </div>
                                        <div className="text-xs text-zinc-500">
                                            {item.label_en} · {item.location}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs text-zinc-600">
                                        {item.url}
                                    </td>
                                    <td className="px-4 py-3">
                                        <button
                                            type="button"
                                            onClick={() => toggleActive(item)}
                                            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                item.is_active
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-zinc-100 text-zinc-600'
                                            }`}
                                        >
                                            {item.is_active ? 'Active' : 'Hidden'}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => router.delete(`/admin/menus/${item.id}`)}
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
