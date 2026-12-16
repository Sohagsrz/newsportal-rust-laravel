import { Head, useForm } from '@inertiajs/react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';

interface Props {
    settings: Record<string, string>;
}

export default function SettingsIndex({ settings }: Props) {
    const adminUrl = useAdminUrl();
    const { data, setData, post, processing } = useForm({
        default_locale: settings.default_locale ?? 'bn',
        enabled_locales: settings.enabled_locales ?? 'bn,en',
        site_name_bn: settings.site_name_bn ?? 'বার্তায়ন নিউজ',
        site_name_en: settings.site_name_en ?? 'Bartayan News',
        tagline_bn: settings.tagline_bn ?? 'সত্য ও ন্যায়ের পথে প্রতিদিন',
        tagline_en: settings.tagline_en ?? 'Truth & Integrity Every Day',
        comments_require_approval: settings.comments_require_approval === 'true',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(adminUrl('/settings'));
    };

    return (
        <AdminLayout title="Site & Language Settings">
            <Head title="Site & Language Settings — Bartayan News" />

            <form
                onSubmit={submit}
                className="max-w-2xl space-y-5 rounded-lg border border-zinc-200 bg-white p-6"
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Default Portal Language
                        </label>
                        <select
                            value={data.default_locale}
                            onChange={(e) => setData('default_locale', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            <option value="bn">বাংলা (bn)</option>
                            <option value="en">English (en)</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Enabled Languages (comma-separated)
                        </label>
                        <select
                            value={data.enabled_locales}
                            onChange={(e) => setData('enabled_locales', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            <option value="bn,en">Both Bangla & English (bn,en)</option>
                            <option value="bn">Bangla Only (bn)</option>
                            <option value="en">English Only (en)</option>
                        </select>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Site Name (Bangla)
                        </label>
                        <input
                            type="text"
                            value={data.site_name_bn}
                            onChange={(e) => setData('site_name_bn', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Site Name (English)
                        </label>
                        <input
                            type="text"
                            value={data.site_name_en}
                            onChange={(e) => setData('site_name_en', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Tagline (Bangla)
                        </label>
                        <input
                            type="text"
                            value={data.tagline_bn}
                            onChange={(e) => setData('tagline_bn', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Tagline (English)
                        </label>
                        <input
                            type="text"
                            value={data.tagline_en}
                            onChange={(e) => setData('tagline_en', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                </div>

                <div className="border-t border-zinc-100 pt-4">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-zinc-800">
                        <input
                            type="checkbox"
                            checked={data.comments_require_approval}
                            onChange={(e) =>
                                setData('comments_require_approval', e.target.checked)
                            }
                        />
                        Require editor approval before reader comments appear publicly
                    </label>
                </div>

                <div className="flex justify-end border-t border-zinc-200 pt-4">
                    <button
                        type="submit"
                        disabled={processing}
                        className="cursor-pointer rounded bg-[#D60000] px-6 py-2 text-xs font-semibold text-white hover:bg-[#A80000] disabled:opacity-50"
                    >
                        {processing ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
