import { usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import type { SharedProps } from '../types';

export type AdPlacement =
    | 'header_leaderboard'
    | 'home_mid_banner'
    | 'sidebar_rect'
    | 'article_inline'
    | 'footer_banner';

function HtmlAdRenderer({ html, routeUrl }: { html: string; routeUrl: string }) {
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let cancelled = false;
        const raf = requestAnimationFrame(() => {
            if (cancelled) return;
            container.innerHTML = html;

            // Load external scripts once (e.g. adsbygoogle.js) and re-execute inline scripts
            // on every Inertia navigation so AdSense / custom JS ads render on new pages.
            const scripts = Array.from(container.querySelectorAll('script'));
            for (const oldScript of scripts) {
                const src = oldScript.getAttribute('src');
                if (src) {
                    const alreadyLoaded = Array.from(document.scripts).some(
                        (s) => !container.contains(s) && s.getAttribute('src') === src,
                    );
                    if (!alreadyLoaded) {
                        const headScript = document.createElement('script');
                        for (const attr of Array.from(oldScript.attributes)) {
                            headScript.setAttribute(attr.name, attr.value);
                        }
                        headScript.async = oldScript.async;
                        document.head.appendChild(headScript);
                    }
                    oldScript.remove();
                    continue;
                }

                const newScript = document.createElement('script');
                for (const attr of Array.from(oldScript.attributes)) {
                    newScript.setAttribute(attr.name, attr.value);
                }
                if (oldScript.textContent) {
                    newScript.textContent = oldScript.textContent;
                }
                oldScript.parentNode?.replaceChild(newScript, oldScript);
            }
        });

        return () => {
            cancelled = true;
            cancelAnimationFrame(raf);
            container.innerHTML = '';
        };
    }, [html, routeUrl]);

    return (
        <div
            ref={containerRef}
            className="w-full overflow-hidden border border-zinc-200 bg-zinc-50 p-2 text-center"
        />
    );
}

export default function AdSlot({
    placement,
    className = '',
}: {
    placement: AdPlacement;
    className?: string;
}) {
    const { props, url } = usePage<SharedProps>();
    const { activeAds, locale } = props;
    const trackedRef = useRef<string | null>(null);

    const ad = (activeAds ?? []).find((a) => a.placement === placement);

    useEffect(() => {
        if (!ad) return;
        const trackKey = `${ad.id}:${url}`;
        if (trackedRef.current === trackKey) return;
        trackedRef.current = trackKey;
        void fetch(`/ads/${ad.id}/impression`, {
            method: 'POST',
            keepalive: true,
        }).catch(() => {});
    }, [ad?.id, url]);

    if (!ad) return null;

    const isEn = locale === 'en';
    const sizeClasses: Record<AdPlacement, string> = {
        header_leaderboard: 'mx-auto max-w-[728px]',
        home_mid_banner: 'mx-auto max-w-[970px]',
        sidebar_rect: 'w-full max-w-[340px] mx-auto',
        article_inline: 'mx-auto max-w-[728px]',
        footer_banner: 'mx-auto max-w-[970px]',
    };

    return (
        <div className={`${sizeClasses[placement]} ${className}`}>
            <div className="mb-1 text-center text-[10px] font-medium uppercase tracking-widest text-zinc-400">
                {isEn ? 'Advertisement' : 'বিজ্ঞাপন'}
            </div>

            {ad.ad_type === 'html' && ad.html_code ? (
                <HtmlAdRenderer
                    key={`${ad.id}-${url}`}
                    html={ad.html_code}
                    routeUrl={url}
                />
            ) : (
                ad.image_url && (
                    <a
                        href={`/ads/${ad.id}/click`}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden border border-zinc-200 bg-zinc-50 transition hover:opacity-95"
                    >
                        <img
                            src={ad.image_url}
                            alt={ad.title}
                            className={`w-full object-cover ${
                                placement === 'sidebar_rect'
                                    ? 'aspect-[6/5]'
                                    : 'max-h-28 sm:max-h-32'
                            }`}
                        />
                    </a>
                )
            )}
        </div>
    );
}
