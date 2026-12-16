import { Head, router } from '@inertiajs/react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Article, HomepageSlot } from '../../../types';

interface Props {
    slots: HomepageSlot[];
    publishedArticles: Article[];
}

const SLOT_DEFINITIONS = [
    { section_key: 'lead', slot_position: 1, label: 'Lead Hero Story (Main Broadsheet)' },
    { section_key: 'secondary', slot_position: 1, label: 'Secondary Lead #1' },
    { section_key: 'secondary', slot_position: 2, label: 'Secondary Lead #2' },
    { section_key: 'secondary', slot_position: 3, label: 'Secondary Lead #3' },
    { section_key: 'secondary', slot_position: 4, label: 'Secondary Lead #4' },
];

export default function CurationIndex({ slots, publishedArticles }: Props) {
    const adminUrl = useAdminUrl();
    const getSlotArticleId = (section: string, pos: number) => {
        const found = slots.find((s) => s.section_key === section && s.slot_position === pos);
        return found?.article_id ?? publishedArticles[0]?.id ?? 0;
    };

    const updateSlot = (section_key: string, slot_position: number, article_id: number) => {
        router.post(adminUrl('/curation'), { section_key, slot_position, article_id });
    };

    return (
        <AdminLayout title="Homepage Curation">
            <Head title="Homepage Curation — Newsroom CMS" />

            <div className="max-w-3xl space-y-4">
                {SLOT_DEFINITIONS.map((def) => {
                    const currentId = getSlotArticleId(def.section_key, def.slot_position);
                    return (
                        <div
                            key={`${def.section_key}-${def.slot_position}`}
                            className="rounded-lg border border-zinc-200 bg-white p-5"
                        >
                            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#D60000]">
                                {def.label}
                            </div>
                            <select
                                value={currentId}
                                onChange={(e) =>
                                    updateSlot(
                                        def.section_key,
                                        def.slot_position,
                                        Number(e.target.value),
                                    )
                                }
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            >
                                {publishedArticles.map((art) => (
                                    <option key={art.id} value={art.id}>
                                        [{art.category?.name_bn}] {art.title}
                                    </option>
                                ))}
                            </select>
                        </div>
                    );
                })}
            </div>
        </AdminLayout>
    );
}
