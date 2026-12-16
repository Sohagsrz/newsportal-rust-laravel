import { Head, useForm } from '@inertiajs/react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import ImageUploader from '../../../components/ImageUploader';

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
        site_description_bn:
            settings.site_description_bn ??
            'বার্তায়ন নিউজ · প্রগতিশীল ও নির্ভীক সাংবাদিকতা',
        site_description_en:
            settings.site_description_en ??
            'Independent & Fearless Journalism from Dhaka',
        site_logo: settings.site_logo ?? '',
        site_favicon: settings.site_favicon ?? '',
        contact_email: settings.contact_email ?? '',
        copyright_text: settings.copyright_text ?? '',
        comments_require_approval: settings.comments_require_approval === 'true',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(adminUrl('/settings'));
    };

    return (
        <AdminLayout title="Site & Language Settings">
            <Head title="Site & Language Settings" />

            <form
                onSubmit={submit}
                className="max-w-3xl space-y-6 rounded-lg border border-zinc-200 bg-white p-6"
            >
                {/* Brand Identity & Logo */}
                <div>
                    <h2 className="mb-3 border-b border-zinc-100 pb-2 font-serif text-lg font-bold text-zinc-900">
                        Brand Identity & Logo
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Site Logo (Upload or URL)
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    type="text"
                                    value={data.site_logo}
                                    onChange={(e) => setData('site_logo', e.target.value)}
                                    placeholder="/uploads/logo.png or https://..."
                                    className="min-w-0 flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
                                />
                                <ImageUploader
                                    label="Upload"
                                    onUploaded={(url) => setData('site_logo', url)}
                                />
                            </div>
                            {data.site_logo && (
                                <div className="mt-2 flex items-center gap-3 rounded border border-zinc-200 bg-zinc-50 p-2">
                                    <img
                                        src={data.site_logo}
                                        alt="Site Logo Preview"
                                        className="h-10 w-auto object-contain"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setData('site_logo', '')}
                                        className="ml-auto cursor-pointer text-xs text-rose-600 hover:underline"
                                    >
                                        Remove
                                    </button>
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                Favicon (Optional)
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    type="text"
                                    value={data.site_favicon}
                                    onChange={(e) => setData('site_favicon', e.target.value)}
                                    placeholder="/uploads/favicon.png"
                                    className="min-w-0 flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
                                />
                                <ImageUploader
                                    label="Upload"
                                    onUploaded={(url) => setData('site_favicon', url)}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Names & Taglines */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Site Name (Bangla) *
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
                            Site Name (English) *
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
                            Tagline (Bangla) *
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
                            Tagline (English) *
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

                {/* Site Descriptions */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Site Description (Bangla — SEO & Footer)
                        </label>
                        <textarea
                            rows={3}
                            value={data.site_description_bn}
                            onChange={(e) =>
                                setData('site_description_bn', e.target.value)
                            }
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Site Description (English — SEO & Footer)
                        </label>
                        <textarea
                            rows={3}
                            value={data.site_description_en}
                            onChange={(e) =>
                                setData('site_description_en', e.target.value)
                            }
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                </div>

                {/* Contact & Copyright */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Editorial Contact Email
                        </label>
                        <input
                            type="email"
                            value={data.contact_email}
                            onChange={(e) => setData('contact_email', e.target.value)}
                            placeholder="newsroom@bartayan.news"
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Footer Copyright Text (Optional)
                        </label>
                        <input
                            type="text"
                            value={data.copyright_text}
                            onChange={(e) => setData('copyright_text', e.target.value)}
                            placeholder="© 2026 Bartayan News. All rights reserved."
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                </div>

                {/* Languages */}
                <div className="grid gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2">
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
                            Enabled Languages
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

                <div className="border-t border-zinc-100 pt-4">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-zinc-800">
                        <input
                            type="checkbox"
                            checked={data.comments_require_approval}
                            onChange={(e) =>
                                setData('comments_require_approval', e.target.checked)
                            }
                        />
                        <span>Require editorial approval before reader comments appear</span>
                    </label>
                </div>

                <div className="flex justify-end border-t border-zinc-100 pt-4">
                    <button
                        type="submit"
                        disabled={processing}
                        className="cursor-pointer rounded bg-[#D60000] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A80000] disabled:opacity-60"
                    >
                        {processing ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
