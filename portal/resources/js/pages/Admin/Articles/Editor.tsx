import { Head, Link, router, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import AdminLayout, { StatusBadge, useAdminUrl, usePermission } from '../../../components/AdminLayout';
import ImageUploader, { uploadImageFile } from '../../../components/ImageUploader';
import RichBody from '../../../components/RichBody';
import type { Article, Category, Tag } from '../../../types';

interface Props {
    article: Article | null;
    categories: Category[];
    tags: Tag[];
}

export default function ArticleEditor({ article, categories, tags }: Props) {
    const { can } = usePermission();
    const adminUrl = useAdminUrl();
    const [note, setNote] = useState('');
    const [viewMode, setViewMode] = useState<'write' | 'split' | 'preview'>('split');
    const [activeTab, setActiveTab] = useState<'story' | 'media' | 'seo'>('story');
    const [availableTags, setAvailableTags] = useState<Tag[]>(tags);
    const [newTagName, setNewTagName] = useState('');
    const [addingTag, setAddingTag] = useState(false);
    const [tagError, setTagError] = useState<string | null>(null);
    const bodyRef = useRef<HTMLTextAreaElement | null>(null);
    const inlineImgRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        setAvailableTags(tags);
    }, [tags]);

    const getCsrfToken = () => {
        const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : '';
    };

    const addCustomTag = async () => {
        const trimmed = newTagName.trim();
        if (!trimmed || addingTag) return;
        setAddingTag(true);
        setTagError(null);
        try {
            const res = await fetch(adminUrl('/tags'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({ name: trimmed }),
            });
            if (!res.ok) {
                setTagError('ট্যাগ যোগ করা যায়নি');
                return;
            }
            const json = (await res.json()) as { tag?: Tag };
            if (json.tag) {
                const created = json.tag;
                setAvailableTags((prev) =>
                    prev.some((t) => t.id === created.id) ? prev : [...prev, created],
                );
                if (!data.tag_ids.includes(created.id)) {
                    setData('tag_ids', [...data.tag_ids, created.id]);
                }
                setNewTagName('');
            }
        } catch {
            setTagError('ট্যাগ যোগ করার সময় ত্রুটি হয়েছে');
        } finally {
            setAddingTag(false);
        }
    };

    const { data, setData, post, put, processing, errors, isDirty } = useForm({
        title: article?.title ?? '',
        subtitle: article?.subtitle ?? '',
        kicker: article?.kicker ?? '',
        slug: article?.slug ?? '',
        summary: article?.summary ?? '',
        body: article?.body ?? '',
        category_id: article?.category_id ?? categories[0]?.id ?? 1,
        language: article?.language ?? 'bn',
        featured_image: article?.featured_image ?? '',
        image_caption: article?.image_caption ?? '',
        image_credit: article?.image_credit ?? '',
        is_breaking: article?.is_breaking ?? false,
        is_featured: article?.is_featured ?? false,
        tag_ids: (article?.tags ?? []).map((t) => t.id),
    });

    const wordCount = data.body.trim() ? data.body.trim().split(/\s+/).length : 0;
    const charCount = data.body.length;
    const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

    const generateSlug = (val: string) =>
        val
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '') || `story-${Date.now()}`;

    const saveStory = () => {
        if (article) {
            put(adminUrl(`/articles/${article.slug}`));
        } else {
            post(adminUrl('/articles'));
        }
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        saveStory();
    };

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                saveStory();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    });

    const insertFormat = (prefix: string, suffix = '', placeholder = 'text') => {
        const el = bodyRef.current;
        if (!el) {
            setData('body', `${data.body}${prefix}${placeholder}${suffix}`);
            return;
        }
        const start = el.selectionStart;
        const end = el.selectionEnd;
        const selected = data.body.slice(start, end) || placeholder;
        const next = `${data.body.slice(0, start)}${prefix}${selected}${suffix}${data.body.slice(end)}`;
        setData('body', next);
        requestAnimationFrame(() => {
            el.focus();
            const cursor = start + prefix.length + selected.length + suffix.length;
            el.setSelectionRange(cursor, cursor);
        });
    };

    const toggleTag = (tagId: number) => {
        const exists = data.tag_ids.includes(tagId);
        setData(
            'tag_ids',
            exists ? data.tag_ids.filter((id) => id !== tagId) : [...data.tag_ids, tagId],
        );
    };

    const transition = (status: string) => {
        if (!article) return;
        router.post(adminUrl(`/articles/${article.slug}/workflow`), { status, note });
    };

    return (
        <AdminLayout
            title={article ? 'Advanced Story Editor' : 'Compose New Story'}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    {isDirty && (
                        <span className="rounded bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                            Unsaved changes (⌘S)
                        </span>
                    )}
                    {article && <StatusBadge status={article.status} />}
                    {article?.status === 'published' && (
                        <Link
                            href={`/news/${article.slug}`}
                            className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                            View Live →
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={saveStory}
                        disabled={processing}
                        className="cursor-pointer rounded bg-[#D60000] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#A80000] disabled:opacity-50"
                    >
                        {processing ? 'Saving...' : article ? 'Save Changes' : 'Save Draft'}
                    </button>
                </div>
            }
        >
            <Head title={article ? `Edit: ${article.title}` : 'New Story — Bartayan News'} />

            <div className="grid gap-6 xl:grid-cols-12">
                {/* Main Editor Area */}
                <form
                    onSubmit={submit}
                    className="space-y-5 rounded-lg border border-zinc-200 bg-white p-6 xl:col-span-8"
                >
                    {/* Section Tabs */}
                    <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                        <div className="flex gap-2">
                            {[
                                { id: 'story', label: 'Story & Formatting' },
                                { id: 'media', label: 'Lead Photo & Credits' },
                                { id: 'seo', label: 'SEO & Social Preview' },
                            ].map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setActiveTab(t.id as typeof activeTab)}
                                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                                        activeTab === t.id
                                            ? 'bg-zinc-900 text-white'
                                            : 'text-zinc-600 hover:bg-zinc-100'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        <div className="hidden items-center gap-3 text-xs text-zinc-500 sm:flex">
                            <span>{wordCount} words</span>
                            <span>·</span>
                            <span>{charCount} chars</span>
                            <span>·</span>
                            <span>~{readMinutes} min read</span>
                        </div>
                    </div>

                    {activeTab === 'story' && (
                        <>
                            <div className="grid gap-4 md:grid-cols-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                        Kicker / Shoulder
                                    </label>
                                    <input
                                        type="text"
                                        value={data.kicker}
                                        onChange={(e) => setData('kicker', e.target.value)}
                                        placeholder="e.g. বিশেষ প্রতিবেদন"
                                        className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                        Category
                                    </label>
                                    <select
                                        value={data.category_id}
                                        onChange={(e) =>
                                            setData('category_id', Number(e.target.value))
                                        }
                                        className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                    >
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name_bn} ({cat.name})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                        Language
                                    </label>
                                    <select
                                        value={data.language}
                                        onChange={(e) => setData('language', e.target.value)}
                                        className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                    >
                                        <option value="bn">বাংলা (bn)</option>
                                        <option value="en">English (en)</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                    Headline *
                                </label>
                                <input
                                    type="text"
                                    value={data.title}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setData('title', val);
                                        if (!article && !data.slug) {
                                            setData('slug', generateSlug(val));
                                        }
                                    }}
                                    className="w-full rounded border border-zinc-300 px-3 py-2.5 font-serif text-xl font-bold focus:border-[#D60000] focus:outline-none"
                                    placeholder="শিরোনাম লিখুন..."
                                    required
                                />
                                {errors.title && (
                                    <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                    Sub-headline
                                </label>
                                <input
                                    type="text"
                                    value={data.subtitle}
                                    onChange={(e) => setData('subtitle', e.target.value)}
                                    placeholder="উপ-শিরোনাম (ঐচ্ছিক)"
                                    className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                    Lead Summary *
                                </label>
                                <textarea
                                    rows={2}
                                    value={data.summary}
                                    onChange={(e) => setData('summary', e.target.value)}
                                    className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                    required
                                />
                            </div>

                            {/* Rich Formatting Toolbar + View Switcher */}
                            <div>
                                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                    <label className="text-xs font-semibold text-zinc-700">
                                        Story Body *
                                    </label>
                                    <div className="inline-flex rounded border border-zinc-200 bg-zinc-50 p-0.5 text-[11px] font-semibold">
                                        {(['write', 'split', 'preview'] as const).map((mode) => (
                                            <button
                                                key={mode}
                                                type="button"
                                                onClick={() => setViewMode(mode)}
                                                className={`cursor-pointer rounded px-2.5 py-1 capitalize ${
                                                    viewMode === mode
                                                        ? 'bg-white text-zinc-900 shadow-2xs'
                                                        : 'text-zinc-500 hover:text-zinc-900'
                                                }`}
                                            >
                                                {mode}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1 rounded-t border border-b-0 border-zinc-300 bg-zinc-50 px-2 py-1.5 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('\n\n## ', '', 'উপ-শিরোনাম')}
                                        className="cursor-pointer rounded px-2 py-1 font-bold text-zinc-700 hover:bg-zinc-200"
                                        title="Heading 2"
                                    >
                                        H2
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('\n\n### ', '', 'অংশ শিরোনাম')}
                                        className="cursor-pointer rounded px-2 py-1 font-bold text-zinc-700 hover:bg-zinc-200"
                                        title="Heading 3"
                                    >
                                        H3
                                    </button>
                                    <span className="mx-1 h-4 w-px bg-zinc-300" />
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('**', '**', 'গুরুত্বপূর্ণ')}
                                        className="cursor-pointer rounded px-2 py-1 font-bold text-zinc-700 hover:bg-zinc-200"
                                        title="Bold"
                                    >
                                        B
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('*', '*', 'বাঁকা লেখা')}
                                        className="cursor-pointer rounded px-2 py-1 italic text-zinc-700 hover:bg-zinc-200"
                                        title="Italic"
                                    >
                                        I
                                    </button>
                                    <span className="mx-1 h-4 w-px bg-zinc-300" />
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('\n\n> ', '', 'উদ্ধৃতি এখানে...')}
                                        className="cursor-pointer rounded px-2 py-1 font-medium text-[#D60000] hover:bg-red-50"
                                        title="Pull Quote"
                                    >
                                        “Quote”
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            insertFormat('\n\n::: ', ' :::', 'সংক্ষিপ্ত তথ্য বক্স...')
                                        }
                                        className="cursor-pointer rounded px-2 py-1 font-medium text-zinc-700 hover:bg-zinc-200"
                                        title="Fact Box"
                                    >
                                        Fact Box
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('\n\n- ', '', 'তালিকার আইটেম')}
                                        className="cursor-pointer rounded px-2 py-1 text-zinc-700 hover:bg-zinc-200"
                                        title="Bullet List"
                                    >
                                        • List
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('[', '](https://)', 'লিংক টেক্সট')}
                                        className="cursor-pointer rounded px-2 py-1 text-zinc-700 hover:bg-zinc-200"
                                        title="Insert Link"
                                    >
                                        Link
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => inlineImgRef.current?.click()}
                                        className="cursor-pointer rounded px-2 py-1 text-zinc-700 hover:bg-zinc-200"
                                        title="Upload Inline Image"
                                    >
                                        + Photo
                                    </button>
                                    <input
                                        ref={inlineImgRef}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            try {
                                                const url = await uploadImageFile(file, adminUrl());
                                                insertFormat('\n\n![ছবির ক্যাপশন](', ')', url);
                                            } catch {
                                                // ignore
                                            }
                                            e.target.value = '';
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => insertFormat('\n\n---\n\n', '', '')}
                                        className="cursor-pointer rounded px-2 py-1 text-zinc-700 hover:bg-zinc-200"
                                        title="Divider"
                                    >
                                        ―
                                    </button>
                                </div>

                                <div
                                    className={`grid gap-4 rounded-b border border-zinc-300 ${
                                        viewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'
                                    }`}
                                >
                                    {viewMode !== 'preview' && (
                                        <textarea
                                            ref={bodyRef}
                                            rows={16}
                                            value={data.body}
                                            onChange={(e) => setData('body', e.target.value)}
                                            className="w-full resize-y p-3.5 text-sm leading-relaxed focus:outline-none"
                                            placeholder="মূল প্রতিবেদন লিখুন... (ডবল এন্টার দিয়ে প্যারাগ্রাফ আলাদা করুন)"
                                            required
                                        />
                                    )}
                                    {viewMode !== 'write' && (
                                        <div
                                            className={`max-h-[460px] overflow-y-auto bg-[#FCFCFB] p-4 ${
                                                viewMode === 'split'
                                                    ? 'border-t border-zinc-200 lg:border-t-0 lg:border-l'
                                                    : ''
                                            }`}
                                        >
                                            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                                Live Newspaper Preview
                                            </div>
                                            {data.body ? (
                                                <RichBody content={data.body} />
                                            ) : (
                                                <p className="text-sm text-zinc-400">
                                                    Start writing to preview formatted newspaper layout...
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {activeTab === 'media' && (
                        <div className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                    Featured Image (Upload from Device or Paste URL)
                                </label>
                                <div className="flex flex-wrap items-start gap-2">
                                    <input
                                        type="text"
                                        value={data.featured_image}
                                        onChange={(e) => setData('featured_image', e.target.value)}
                                        placeholder="https://... or /uploads/..."
                                        className="flex-1 rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                    />
                                    <ImageUploader
                                        label="Upload Photo"
                                        onUploaded={(url) => setData('featured_image', url)}
                                    />
                                </div>
                            </div>
                            {data.featured_image && (
                                <div className="overflow-hidden rounded border border-zinc-200 bg-zinc-50">
                                    <img
                                        src={data.featured_image}
                                        alt="Featured preview"
                                        className="max-h-72 w-full object-cover"
                                    />
                                </div>
                            )}
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                        Photo Caption
                                    </label>
                                    <input
                                        type="text"
                                        value={data.image_caption}
                                        onChange={(e) => setData('image_caption', e.target.value)}
                                        className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                        Photo Credit
                                    </label>
                                    <input
                                        type="text"
                                        value={data.image_credit}
                                        onChange={(e) => setData('image_credit', e.target.value)}
                                        placeholder="Bartayan News Archive"
                                        className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'seo' && (
                        <div className="space-y-5">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                                    URL Slug *
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={data.slug}
                                        onChange={(e) => setData('slug', e.target.value)}
                                        className="flex-1 rounded border border-zinc-300 px-3 py-2 font-mono text-xs focus:border-[#D60000] focus:outline-none"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setData('slug', generateSlug(data.title))}
                                        className="cursor-pointer rounded border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                                    >
                                        Regenerate
                                    </button>
                                </div>
                                {errors.slug && (
                                    <p className="mt-1 text-xs text-rose-600">{errors.slug}</p>
                                )}
                            </div>

                            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                                    Search & Social Card Preview
                                </div>
                                <div className="text-xs text-emerald-700">
                                    https://bartayan.news/news/{data.slug || 'story-slug'}
                                </div>
                                <div className="mt-1 font-serif text-lg font-bold text-blue-800">
                                    {data.title || 'Story Headline Preview'} — Bartayan News
                                </div>
                                <p className="mt-1 text-xs text-zinc-600">
                                    {data.summary || 'Lead summary appears here in search results.'}
                                </p>
                            </div>
                        </div>
                    )}
                </form>

                {/* Right Sidebar: Workflow, Flags, Tags & Revisions */}
                <div className="space-y-5 xl:col-span-4">
                    {article && (
                        <section className="rounded-lg border border-zinc-200 bg-white p-5">
                            <h2 className="mb-3 font-serif text-lg font-bold text-zinc-900">
                                Editorial Workflow
                            </h2>
                            <div className="mb-3 flex items-center justify-between text-xs text-zinc-500">
                                <span>Current Status</span>
                                <StatusBadge status={article.status} />
                            </div>

                            <textarea
                                rows={2}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Editorial review note (optional)..."
                                className="mb-3 w-full rounded border border-zinc-300 px-3 py-2 text-xs focus:border-[#D60000] focus:outline-none"
                            />

                            <div className="flex flex-col gap-2">
                                {can('articles.submit') &&
                                    (article.status === 'draft' ||
                                        article.status === 'changes_requested') && (
                                        <button
                                            type="button"
                                            onClick={() => transition('pending_review')}
                                            className="cursor-pointer rounded bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                                        >
                                            Submit for Desk Review
                                        </button>
                                    )}

                                {can('articles.review') &&
                                    article.status === 'pending_review' && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => transition('approved')}
                                                className="cursor-pointer rounded bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                                            >
                                                Approve Story
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => transition('changes_requested')}
                                                className="cursor-pointer rounded border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                            >
                                                Request Changes
                                            </button>
                                        </>
                                    )}

                                {can('articles.publish') &&
                                    article.status !== 'published' && (
                                        <button
                                            type="button"
                                            onClick={() => transition('published')}
                                            className="cursor-pointer rounded bg-[#D60000] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                                        >
                                            Publish Now
                                        </button>
                                    )}

                                {can('articles.publish') &&
                                    article.status === 'published' && (
                                        <button
                                            type="button"
                                            onClick={() => transition('archived')}
                                            className="cursor-pointer rounded border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                                        >
                                            Archive Story
                                        </button>
                                    )}
                            </div>
                        </section>
                    )}

                    {/* Placement & Tags */}
                    <section className="rounded-lg border border-zinc-200 bg-white p-5">
                        <h2 className="mb-3 font-serif text-lg font-bold text-zinc-900">
                            Placement & Tags
                        </h2>

                        <div className="mb-4 space-y-2 text-sm">
                            <label className="flex cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={data.is_featured}
                                    onChange={(e) => setData('is_featured', e.target.checked)}
                                />
                                <span>Featured on Front Page</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={data.is_breaking}
                                    onChange={(e) => setData('is_breaking', e.target.checked)}
                                />
                                <span>Mark as Breaking News</span>
                            </label>
                        </div>

                        <div className="border-t border-zinc-100 pt-3">
                            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-zinc-700">
                                <span>Story Tags</span>
                                <span className="font-normal text-zinc-400">
                                    {data.tag_ids.length} selected
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {availableTags.map((tag) => {
                                    const active = data.tag_ids.includes(tag.id);
                                    return (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => toggleTag(tag.id)}
                                            className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                                                active
                                                    ? 'border-[#D60000] bg-red-50 text-[#D60000]'
                                                    : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300'
                                            }`}
                                        >
                                            #{tag.name}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="mt-3 flex gap-1.5">
                                <input
                                    type="text"
                                    value={newTagName}
                                    onChange={(e) => setNewTagName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            void addCustomTag();
                                        }
                                    }}
                                    placeholder="নতুন কাস্টম ট্যাগ লিখুন..."
                                    className="min-w-0 flex-1 rounded border border-zinc-300 px-2.5 py-1.5 text-xs focus:border-[#D60000] focus:outline-none"
                                />
                                <button
                                    type="button"
                                    disabled={addingTag || !newTagName.trim()}
                                    onClick={() => void addCustomTag()}
                                    className="cursor-pointer rounded bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {addingTag ? '...' : '+ Add'}
                                </button>
                            </div>
                            {tagError && (
                                <p className="mt-1 text-xs text-rose-600">{tagError}</p>
                            )}
                        </div>
                    </section>

                    {article?.revisions && article.revisions.length > 0 && (
                        <section className="rounded-lg border border-zinc-200 bg-white p-5">
                            <h2 className="mb-3 font-serif text-lg font-bold text-zinc-900">
                                Revision History ({article.revisions.length})
                            </h2>
                            <div className="max-h-60 space-y-3 overflow-y-auto">
                                {article.revisions.map((rev) => (
                                    <div
                                        key={rev.id}
                                        className="border-b border-zinc-100 pb-2 text-xs last:border-b-0"
                                    >
                                        <div className="flex items-center justify-between">
                                            <StatusBadge status={rev.status} />
                                        </div>
                                        {rev.note && (
                                            <div className="mt-1 text-zinc-600">{rev.note}</div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
