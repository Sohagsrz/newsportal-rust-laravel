import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout, { useAdminUrl } from '../../../components/AdminLayout';
import type { Role, User } from '../../../types';

interface Props {
    users: User[];
    roles: Role[];
}

export default function UsersIndex({ users, roles }: Props) {
    const adminUrl = useAdminUrl();
    const { data, setData, post, reset, processing } = useForm({
        name: '',
        email: '',
        password: '',
        designation: '',
        role_id: roles[roles.length - 1]?.id ?? 1,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(adminUrl('/users'), { onSuccess: () => reset() });
    };

    const updateRole = (user: User, roleId: number) => {
        router.put(adminUrl(`/users/${user.id}`), {
            role_id: roleId,
            designation: user.designation ?? '',
            is_active: user.is_active,
        });
    };

    return (
        <AdminLayout title="Staff & Users">
            <Head title="Staff & Users — Newsroom CMS" />

            <div className="grid gap-6 lg:grid-cols-3">
                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
                >
                    <h2 className="font-serif text-lg font-bold text-zinc-900">
                        Add Newsroom Member
                    </h2>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Full Name *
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
                            Email *
                        </label>
                        <input
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Password (min 8) *
                        </label>
                        <input
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Designation
                        </label>
                        <input
                            type="text"
                            value={data.designation}
                            onChange={(e) => setData('designation', e.target.value)}
                            placeholder="e.g. Senior Reporter"
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                            Role *
                        </label>
                        <select
                            value={data.role_id}
                            onChange={(e) => setData('role_id', Number(e.target.value))}
                            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                        >
                            {roles.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full cursor-pointer rounded bg-[#D60000] py-2 text-xs font-semibold text-white hover:bg-[#A80000]"
                    >
                        Create Staff Account
                    </button>
                </form>

                <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white lg:col-span-2">
                    <table className="min-w-full divide-y divide-zinc-200 text-sm">
                        <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase text-zinc-500">
                            <tr>
                                <th className="px-4 py-3">Member</th>
                                <th className="px-4 py-3">Designation</th>
                                <th className="px-4 py-3">Assigned Role</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {users.map((u) => {
                                const currentRoleId = u.roles?.[0]?.id ?? roles[0]?.id ?? 1;
                                return (
                                    <tr key={u.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-zinc-900">
                                                {u.name}
                                            </div>
                                            <div className="text-xs text-zinc-500">{u.email}</div>
                                        </td>
                                        <td className="px-4 py-3 text-zinc-600">
                                            {u.designation ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <select
                                                value={currentRoleId}
                                                onChange={(e) =>
                                                    updateRole(u, Number(e.target.value))
                                                }
                                                className="rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium"
                                            >
                                                {roles.map((r) => (
                                                    <option key={r.id} value={r.id}>
                                                        {r.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}
