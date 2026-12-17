import { useEffect, useRef, useState } from 'react';

interface LazyImageProps {
    src: string;
    alt: string;
    className?: string;
    wrapperClassName?: string;
}

/**
 * Lazy-loaded image with a lightweight Bartayan News SVG logo placeholder
 * shown until the image finishes loading.
 */
export default function LazyImage({
    src,
    alt,
    className = '',
    wrapperClassName = '',
}: LazyImageProps) {
    const imgRef = useRef<HTMLImageElement | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [errored, setErrored] = useState(false);

    useEffect(() => {
        setLoaded(false);
        setErrored(false);
        if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
            setLoaded(true);
        }
    }, [src]);

    return (
        <div
            className={`relative overflow-hidden bg-zinc-100 ${wrapperClassName}`}
        >
            {(!loaded || errored) && (
                <div
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center bg-[#F4F4F2]"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 64 64"
                        className="h-9 w-9 opacity-35"
                    >
                        <rect width="64" height="64" rx="12" fill="#111111" />
                        <rect x="0" y="0" width="64" height="10" rx="4" fill="#D60000" />
                        <rect x="0" y="6" width="64" height="4" fill="#D60000" />
                        <text
                            x="32"
                            y="48"
                            textAnchor="middle"
                            fontFamily="Georgia, 'Times New Roman', serif"
                            fontSize="38"
                            fontWeight="800"
                            fill="#FFFFFF"
                        >
                            B
                        </text>
                        <circle cx="50" cy="46" r="4.5" fill="#D60000" />
                    </svg>
                </div>
            )}

            {!errored && (
                <img
                    ref={imgRef}
                    src={src}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    onLoad={() => setLoaded(true)}
                    onError={() => setErrored(true)}
                    className={`transition-opacity duration-300 ${
                        loaded ? 'opacity-100' : 'opacity-0'
                    } ${className}`}
                />
            )}
        </div>
    );
}
