import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import { ChevronDownIcon, ChevronUpIcon, GripVerticalIcon } from '../../../components/Icons';
import type { Category, MenuItem } from '../../../types';

interface Props {
    items: MenuItem[];
    categories: Category[];
}

export default function MenusIndex({ items, categories }: Props) {
    const [ordered, setOrdered] = useState<MenuItem[]>(items);
    const [draggedId, setDraggedId] = useState<number | null>(null);
    const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
    const adminUrl = useAdminUrl();

    useEffect(() => {
        setOrdered(items);
    }, [items]);

    const { data, setData, post, put, reset, processing } = useForm({
        location: 'header',
        label_bn: '',
        label_en: '',
        url: '',
        sort_order: items.length,
        is_active: true,
        open_in_new_tab: false,
    });

    const startEdit = (item: MenuItem) => {
        setEditingItem(item);
        setData({
            location: item.location,
            label_bn: item.label_bn,
            label_en: item.label_en,
            url: item.url,
            sort_order: item.sort_order,
            is_active: item.is_active,
            open_in_new_tab: item.open_in_new_tab,
        });
    };

    const cancelEdit = () => {
        setEditingItem(null);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingItem) {
            put(adminUrl(`/menus/${editingItem.id}`), {
                onSuccess: () => {
                    setEditingItem(null);
                    reset();
                },
            });
        } else {
            post(adminUrl('/menus'), { onSuccess: () => reset() });
        }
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

    const persistOrder = (nextList: MenuItem[]) => {
        setOrdered(nextList);
        router.post(
            adminUrl('/menus/reorder'),
            { ids: nextList.map((i) => i.id) },
            { preserveScroll: true },
        );
    };

    const handleDrop = (targetId: number) => {
        if (draggedId === null || draggedId === targetId) return;
        const fromIdx = ordered.findIndex((i) => i.id === draggedId);
        const toIdx = ordered.findIndex((i) => i.id === targetId);
        if (fromIdx === -1 || toIdx === -1) return;

        const next = [...ordered];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        setDraggedId(null);
        persistOrder(next);
    };

    const moveStep = (idx: number, delta: number) => {
        const nextIdx = idx + delta;
        if (nextIdx < 0 || nextIdx >= ordered.length) return;
        const next = [...ordered];
        const [moved] = next.splice(idx, 1);
        next.splice(nextIdx, 0, moved);
        persistOrder(next);
    };

    const toggleActive = (item: MenuItem) => {
        router.put(adminUrl(`/menus/${item.id}`), {
            location: item.location,
            label_bn: item.label_bn,
            label_en: item.label_en,
            url: item.url,
            sort_order: item.sort_order,
            is_active: !item.is_active,
            open_in_new_tab: item.open_in_new_tab,
        });
    };

    return (
        <AdminLayout title="Menu Builder (Drag & Drop)">
            <Head title="Menu Builder — Bartayan News" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
                        </h2>
                        {editingItem && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                                className="cursor-pointer text-xs font-medium text-zinc-500 hover:text-zinc-900"
                            >
                                Cancel
                            </button>
                        )}
                    </div>

                    {!editingItem && (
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
                    )}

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
                        {editingItem ? 'Update Menu Item' : 'Add to Menu'}
                    </button>
                </form>

                <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white lg:col-span-2">
                    <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs text-zinc-500">
                        Drag rows by the grip handle to reorder navigation items.
                    </div>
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
                            {ordered.map((item, idx) => (
                                <tr
                                    key={item.id}
                                    draggable
                                    onDragStart={() => setDraggedId(item.id)}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={() => handleDrop(item.id)}
                                    className={`transition ${
                                        draggedId === item.id
                                            ? 'bg-red-50/70 opacity-60'
                                            : 'hover:bg-zinc-50'
                                    }`}
                                >
                                    <td className="px-4 py-3">
                                        <div className="inline-flex items-center gap-1.5 font-mono text-xs">
                                            <span
                                                className="cursor-grab text-zinc-400 hover:text-zinc-700"
                                                title="Drag to reorder"
                                            >
                                                <GripVerticalIcon />
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => moveStep(idx, -1)}
                                                className="cursor-pointer rounded border border-zinc-200 p-1 hover:bg-zinc-100"
                                            >
                                                <ChevronUpIcon />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => moveStep(idx, 1)}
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
                                        <div className="inline-flex items-center gap-3 text-xs font-medium">
                                            <button
                                                type="button"
                                                onClick={() => startEdit(item)}
                                                className="cursor-pointer text-zinc-700 hover:text-[#D60000]"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(adminUrl(`/menus/${item.id}`))
                                                }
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
