import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Poll } from '../../../types';

interface Props {
    polls: Poll[];
}

export default function PollsIndex({ polls }: Props) {
    const [editing, setEditing] = useState<Poll | null>(null);
    const adminUrl = useAdminUrl();

    const { data, setData, post, put, reset, processing } = useForm({
        question: '',
        question_en: '',
        option_a: 'হ্যাঁ',
        option_b: 'না',
        option_c: 'মতামত নেই',
        is_active: true,
    });

    const startEdit = (p: Poll) => {
        setEditing(p);
        setData({
            question: p.question,
            question_en: p.question_en ?? '',
            option_a: p.option_a,
            option_b: p.option_b,
            option_c: p.option_c ?? '',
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
            put(adminUrl(`/polls/${editing.id}`), {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            post(adminUrl('/polls'), { onSuccess: () => reset() });
        }
    };

    const toggleActive = (p: Poll) => {
        router.put(adminUrl(`/polls/${p.id}`), {
            question: p.question,
            question_en: p.question_en ?? '',
            option_a: p.option_a,
            option_b: p.option_b,
            option_c: p.option_c ?? '',
            is_active: !p.is_active,
        });
    };

    return (
        <AdminLayout title="Reader Polls Manager">
            <Head title="Reader Polls — Bartayan News" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-bold text-zinc-900">
                            {editing ? 'Edit Poll' : 'Create Poll'}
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
                            Question (Bangla) *
                        </label>
                        <textarea
                            rows={2}
                            value={data.question}
                            onChange={(e) => setData('question', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Question (English)
                        </label>
                        <textarea
                            rows={2}
                            value={data.question_en}
                            onChange={(e) => setData('question_en', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Option A *
                        </label>
                        <input
                            type="text"
                            value={data.option_a}
                            onChange={(e) => setData('option_a', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Option B *
                        </label>
                        <input
                            type="text"
                            value={data.option_b}
                            onChange={(e) => setData('option_b', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Option C (optional)
                        </label>
                        <input
                            type="text"
                            value={data.option_c}
                            onChange={(e) => setData('option_c', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        {editing ? 'Update Poll' : 'Publish Poll'}
                    </button>
                </form>

                <div className="space-y-4 lg:col-span-2">
                    {polls.map((p) => {
                        const total = p.votes_a + p.votes_b + p.votes_c;
                        return (
                            <div
                                key={p.id}
                                className="rounded-lg border border-zinc-200 bg-white p-5"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h3 className="font-serif text-base font-bold text-zinc-900">
                                            {p.question}
                                        </h3>
                                        <div className="mt-2 space-y-1 text-xs text-zinc-600">
                                            <div>
                                                {p.option_a}: <strong>{p.votes_a}</strong>
                                            </div>
                                            <div>
                                                {p.option_b}: <strong>{p.votes_b}</strong>
                                            </div>
                                            {p.option_c && (
                                                <div>
                                                    {p.option_c}: <strong>{p.votes_c}</strong>
                                                </div>
                                            )}
                                            <div className="pt-1 font-semibold text-zinc-800">
                                                Total votes: {total}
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
                                            {p.is_active ? 'Active' : 'Closed'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => router.delete(adminUrl(`/polls/${p.id}`))}
                                            className="cursor-pointer text-rose-600 hover:underline"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </AdminLayout>
    );
}
