import { Head } from '@inertiajs/react';
import AdminLayout from '../../../components/AdminLayout';
import type { AuditLog } from '../../../types';

interface Props {
    logs: AuditLog[];
}

export default function AuditLogsIndex({ logs }: Props) {
    return (
        <AdminLayout title="Audit Logs">
            <Head title="Audit Logs — Newsroom CMS" />

            <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                <table className="min-w-full divide-y divide-zinc-200 text-sm">
                    <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase text-zinc-500">
                        <tr>
                            <th className="px-4 py-3">Action</th>
                            <th className="px-4 py-3">Actor</th>
                            <th className="px-4 py-3">Subject</th>
                            <th className="px-4 py-3">Details</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                        {logs.map((log) => (
                            <tr key={log.id}>
                                <td className="px-4 py-3 font-mono text-xs font-semibold text-zinc-900">
                                    {log.action}
                                </td>
                                <td className="px-4 py-3 text-zinc-700">
                                    {log.user?.name ?? 'System'}
                                </td>
                                <td className="px-4 py-3 text-xs text-zinc-500">
                                    {log.subject_type}
                                    {log.subject_id ? ` #${log.subject_id}` : ''}
                                </td>
                                <td className="px-4 py-3 text-zinc-600">{log.details ?? '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AdminLayout>
    );
}
