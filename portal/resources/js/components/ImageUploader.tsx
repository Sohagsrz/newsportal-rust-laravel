import { usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
import type { SharedProps } from '../types';

function getXsrfToken(): string {
    if (typeof document === 'undefined') return '';
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export async function uploadImageFile(file: File, adminBase = '/admin'): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${adminBase}/uploads`, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'X-XSRF-TOKEN': getXsrfToken(),
        },
        body: formData,
    });

    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Upload failed (max 8MB image)');
    }

    const data = (await res.json()) as { url: string };
    return data.url;
}

export default function ImageUploader({
    label = 'Upload from Device',
    onUploaded,
    className = '',
}: {
    label?: string;
    onUploaded: (url: string) => void;
    className?: string;
}) {
    const { adminPath } = usePage<SharedProps>().props;
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setError(null);
        try {
            const url = await uploadImageFile(file, adminPath ?? '/admin');
            onUploaded(url);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
            setUploading(false);
            if (inputRef.current) inputRef.current.value = '';
        }
    };

    return (
        <div className={className}>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                onChange={handleChange}
                className="hidden"
            />
            <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="cursor-pointer rounded border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 transition hover:border-[#D60000] hover:text-[#D60000] disabled:opacity-50"
            >
                {uploading ? 'Uploading...' : label}
            </button>
            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
        </div>
    );
}
