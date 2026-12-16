import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Permission, Role } from '../../../types';

interface Props {
    roles: Role[];
    permissions: Permission[];
}

export default function RolesIndex({ roles, permissions }: Props) {
    const adminUrl = useAdminUrl();
    const [selectedMap, setSelectedMap] = useState<Record<number, number[]>>(() => {
        const init: Record<number, number[]> = {};
        for (const role of roles) {
            init[role.id] = (role.permissions ?? []).map((p) => p.id);
        }
        return init;
    });

    const toggle = (roleId: number, permId: number) => {
        setSelectedMap((prev) => {
            const current = prev[roleId] ?? [];
            const next = current.includes(permId)
                ? current.filter((id) => id !== permId)
                : [...current, permId];
            return { ...prev, [roleId]: next };
        });
    };

    const saveRole = (roleId: number) => {
        router.put(adminUrl(`/roles/${roleId}`), {
            permission_ids: selectedMap[roleId] ?? [],
        });
    };

    return (
        <AdminLayout title="Roles & RBAC Matrix">
            <Head title="Roles & RBAC — Newsroom CMS" />

            <div className="space-y-6">
                {roles.map((role) => {
                    const checked = selectedMap[role.id] ?? [];
                    return (
                        <section
                            key={role.id}
                            className="rounded-lg border border-zinc-200 bg-white p-5"
                        >
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                                <div>
                                    <h2 className="font-serif text-lg font-bold text-zinc-900">
                                        {role.name}
                                        <span className="ml-2 rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-600">
                                            {role.slug}
                                        </span>
                                    </h2>
                                    <p className="text-xs text-zinc-500">{role.description}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => saveRole(role.id)}
                                    className="cursor-pointer rounded bg-[#D60000] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#A80000]"
                                >
                                    Save {role.name} Permissions
                                </button>
                            </div>

                            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                {permissions.map((perm) => (
                                    <label
                                        key={perm.id}
                                        className="flex cursor-pointer items-start gap-2.5 rounded border border-zinc-200 p-2.5 text-xs hover:bg-zinc-50"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked.includes(perm.id)}
                                            onChange={() => toggle(role.id, perm.id)}
                                            className="mt-0.5"
                                        />
                                        <div>
                                            <div className="font-semibold text-zinc-900">
                                                {perm.name}
                                            </div>
                                            <div className="font-mono text-[11px] text-zinc-400">
                                                {perm.slug} · {perm.group_name}
                                            </div>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </section>
                    );
                })}
            </div>
        </AdminLayout>
    );
}
