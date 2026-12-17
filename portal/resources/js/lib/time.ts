const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
    return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

/**
 * Formats an ISO timestamp into a concise human-readable relative time
 * in Bangla ("৫ মিনিট আগে", "২ ঘণ্টা আগে", "৩ দিন আগে") or English ("5m ago", "2h ago", "3d ago").
 */
export function formatRelativeTime(
    dateStr: string | null | undefined,
    locale: string = 'bn',
): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const ms = date.getTime();
    if (Number.isNaN(ms)) return '';

    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    const isEn = locale === 'en';

    if (diffSec < 60) {
        return isEn ? 'Just now' : 'এইমাত্র';
    }

    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) {
        return isEn
            ? `${diffMin}m ago`
            : `${toBanglaDigits(diffMin)} মিনিট আগে`;
    }

    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) {
        return isEn
            ? `${diffHours}h ago`
            : `${toBanglaDigits(diffHours)} ঘণ্টা আগে`;
    }

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) {
        return isEn
            ? `${diffDays}d ago`
            : `${toBanglaDigits(diffDays)} দিন আগে`;
    }

    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths < 12) {
        return isEn
            ? `${diffMonths}mo ago`
            : `${toBanglaDigits(diffMonths)} মাস আগে`;
    }

    return date.toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}
