import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import type { SharedProps } from '../types';
import { CloseIcon, MenuIcon } from './Icons';

export function useAdminUrl() {
    const { adminPath } = usePage<SharedProps>().props;
    const base = adminPath ?? '/admin';
    return (sub = '') => (sub ? `${base}${sub.startsWith('/') ? sub : `/${sub}`}` : base);
}

export function usePermission() {
    const { auth } = usePage<SharedProps>().props;
    const can = (perm: string) =>
        auth.roles.includes('super_admin') || auth.permissions.includes(perm);
    return { can, roles: auth.roles, user: auth.user };
}

export function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        pending_review: 'bg-amber-50 text-amber-700 border-amber-200',
        changes_requested: 'bg-rose-50 text-rose-700 border-rose-200',
        approved: 'bg-sky-50 text-sky-700 border-sky-200',
        scheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        draft: 'bg-zinc-100 text-zinc-700 border-zinc-200',
        archived: 'bg-stone-100 text-stone-600 border-stone-200',
    };

    const labels: Record<string, string> = {
        published: 'Published',
        pending_review: 'Pending Review',
        changes_requested: 'Changes Requested',
        approved: 'Approved',
        scheduled: 'Scheduled',
        draft: 'Draft',
        archived: 'Archived',
    };

    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status] ?? styles.draft}`}
        >
            {labels[status] ?? status}
        </span>
    );
}

export default function AdminLayout({
    title,
    children,
    actions,
}: {
    title: string;
    children: ReactNode;
    actions?: ReactNode;
}) {
    const { auth, status, siteSettings } = usePage<SharedProps>().props;
    const { can } = usePermission();
    const adminUrl = useAdminUrl();
    const [mobileOpen, setMobileOpen] = useState(false);

    const navItems = [
        { label: 'Dashboard', href: adminUrl(), show: true },
        { label: 'Articles', href: adminUrl('/articles'), show: true },
        { label: 'Homepage Curation', href: adminUrl('/curation'), show: can('curation.manage') },
        { label: 'Menu Builder', href: adminUrl('/menus'), show: can('curation.manage') || can('categories.manage') },
        { label: 'Breaking News', href: adminUrl('/breaking'), show: can('breaking.manage') },
        { label: 'Videos', href: adminUrl('/videos'), show: can('curation.manage') || can('articles.publish') },
        { label: 'Photo Gallery', href: adminUrl('/photos'), show: can('curation.manage') || can('articles.publish') },
        { label: 'Reader Polls', href: adminUrl('/polls'), show: can('curation.manage') || can('articles.publish') },
        { label: 'Ads Manager', href: adminUrl('/ads'), show: can('curation.manage') || can('users.manage') },
        { label: 'Categories', href: adminUrl('/categories'), show: can('categories.manage') },
        { label: 'Tags', href: adminUrl('/tags'), show: can('categories.manage') },
        { label: 'Comments', href: adminUrl('/comments'), show: can('articles.review') || can('articles.publish') },
        { label: 'Site & Languages', href: adminUrl('/settings'), show: can('users.manage') || can('curation.manage') },
        { label: 'Staff & Users', href: adminUrl('/users'), show: can('users.manage') },
        { label: 'Roles & RBAC', href: adminUrl('/roles'), show: can('roles.manage') },
        { label: 'Audit Logs', href: adminUrl('/audit-logs'), show: can('audit.view') },
    ].filter((item) => item.show);

    return (
        <div className="min-h-screen bg-[#F7F7F5] text-zinc-900">
            <Head>
                <link
                    rel="icon"
                    type="image/svg+xml"
                    href={siteSettings?.site_favicon?.trim() || '/favicon.svg'}
                />
            </Head>
            <div className="flex min-h-screen">
                <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
                    <div className="border-b border-zinc-200 px-5 py-4">
                        <Link href={adminUrl()} className="flex items-center gap-2.5">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#D60000] font-serif text-lg font-bold text-white">
                                B
                            </span>
                            <div>
                                <div className="font-serif text-base font-bold leading-tight text-zinc-900">
                                    Bartayan News
                                </div>
                                <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                                    Newsroom CMS
                                </div>
                            </div>
                        </Link>
                    </div>

                    <nav className="flex-1 space-y-1 p-3">
                        {navItems.map((item) => {
                            const active =
                                typeof window !== 'undefined' &&
                                (window.location.pathname === item.href ||
                                    (item.href !== adminUrl() &&
                                        window.location.pathname.startsWith(item.href)));
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center rounded-md px-3 py-2 text-sm font-medium transition ${
                                        active
                                            ? 'bg-red-50 text-[#D60000]'
                                            : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="border-t border-zinc-200 p-4">
                        <div className="mb-3">
                            <div className="text-sm font-semibold text-zinc-900">
                                {auth.user?.name}
                            </div>
                            <div className="text-xs text-zinc-500">
                                {auth.user?.designation ?? auth.roles.join(', ')}
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                                {auth.roles.map((r) => (
                                    <span
                                        key={r}
                                        className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-700"
                                    >
                                        {r.replace('_', ' ')}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 text-xs">
                            <Link
                                href="/"
                                className="font-medium text-zinc-600 hover:text-[#D60000]"
                            >
                                View Portal →
                            </Link>
                            <button
                                type="button"
                                onClick={() => router.post('/logout')}
                                className="cursor-pointer font-medium text-zinc-500 hover:text-zinc-900"
                            >
                                Sign out
                            </button>
                        </div>
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setMobileOpen(true)}
                                aria-label="Open Admin Menu"
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-zinc-300 text-zinc-700 hover:border-[#D60000] hover:text-[#D60000] lg:hidden"
                            >
                                <MenuIcon className="h-5 w-5" />
                            </button>
                            <h1 className="font-serif text-xl font-bold text-zinc-900 sm:text-2xl">
                                {title}
                            </h1>
                        </div>
                        <div className="flex items-center gap-3">
                            {actions}
                            <Link
                                href="/"
                                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 lg:hidden"
                            >
                                Portal
                            </Link>
                        </div>
                    </header>

                    {mobileOpen && (
                        <div
                            className="fixed inset-0 z-50 flex lg:hidden"
                            onClick={() => setMobileOpen(false)}
                        >
                            <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" />
                            <aside
                                className="relative z-10 flex h-full w-64 max-w-[80vw] flex-col bg-white shadow-2xl"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-4">
                                    <span className="font-serif text-base font-bold text-zinc-900">
                                        Bartayan News CMS
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setMobileOpen(false)}
                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-zinc-200 text-zinc-700"
                                    >
                                        <CloseIcon className="h-4 w-4" />
                                    </button>
                                </div>
                                <nav className="flex-1 space-y-1 overflow-y-auto p-3">
                                    {navItems.map((item) => (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setMobileOpen(false)}
                                            className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-[#D60000]"
                                        >
                                            {item.label}
                                        </Link>
                                    ))}
                                </nav>
                            </aside>
                        </div>
                    )}

                    <main className="flex-1 p-6">
                        {status && (
                            <div className="mb-5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                                {status}
                            </div>
                        )}
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
