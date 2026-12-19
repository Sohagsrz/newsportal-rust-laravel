import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { formatRelativeTime } from '../lib/time';
import type { SharedProps } from '../types';

export default function TimeAgo({
    date,
    prefix = '',
    className = '',
}: {
    date: string | null | undefined;
    prefix?: string;
    className?: string;
}) {
    const { locale } = usePage<SharedProps>().props;
    const [text, setText] = useState('');

    useEffect(() => {
        setText(formatRelativeTime(date, locale));
    }, [date, locale]);

    if (!text) return null;

    return (
        <span className={className}>
            {prefix}
            {text}
        </span>
    );
}
