import type { ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
    const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
    return tokens.map((token, idx) => {
        if (token.startsWith('**') && token.endsWith('**')) {
            return (
                <strong key={idx} className="font-bold text-zinc-900">
                    {token.slice(2, -2)}
                </strong>
            );
        }
        if (token.startsWith('*') && token.endsWith('*')) {
            return (
                <em key={idx} className="italic">
                    {token.slice(1, -1)}
                </em>
            );
        }
        const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
            return (
                <a
                    key={idx}
                    href={linkMatch[2]}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#D60000] underline underline-offset-2 hover:text-[#A80000]"
                >
                    {linkMatch[1]}
                </a>
            );
        }
        return <span key={idx}>{token}</span>;
    });
}

export default function RichBody({ content }: { content: string }) {
    const blocks = content.split(/\n{2,}/).filter((b) => b.trim().length > 0);

    return (
        <div className="space-y-5 text-[17px] leading-[1.85] text-zinc-800">
            {blocks.map((block, idx) => {
                const trimmed = block.trim();

                if (trimmed === '---') {
                    return <hr key={idx} className="my-6 border-zinc-300" />;
                }

                if (trimmed.startsWith('## ')) {
                    return (
                        <h2
                            key={idx}
                            className="pt-2 font-serif text-2xl font-bold leading-snug text-[#111111]"
                        >
                            {renderInline(trimmed.slice(3))}
                        </h2>
                    );
                }

                if (trimmed.startsWith('### ')) {
                    return (
                        <h3
                            key={idx}
                            className="pt-1 font-serif text-xl font-bold leading-snug text-[#111111]"
                        >
                            {renderInline(trimmed.slice(4))}
                        </h3>
                    );
                }

                if (trimmed.startsWith('> ')) {
                    const quoteText = trimmed
                        .split('\n')
                        .map((l) => l.replace(/^>\s?/, ''))
                        .join(' ');
                    return (
                        <blockquote
                            key={idx}
                            className="my-6 border-l-4 border-[#D60000] bg-[#FAF9F6] px-5 py-4 font-serif text-xl font-semibold italic leading-relaxed text-zinc-900"
                        >
                            “{renderInline(quoteText)}”
                        </blockquote>
                    );
                }

                if (trimmed.startsWith(':::')) {
                    const inner = trimmed.replace(/^:::\s*/, '').replace(/\s*:::$/, '');
                    return (
                        <div
                            key={idx}
                            className="rounded-md border border-zinc-200 bg-[#F8F9FA] p-4 text-sm leading-relaxed text-zinc-800"
                        >
                            <div className="mb-1 text-xs font-bold uppercase tracking-wider text-[#D60000]">
                                মূল তথ্য / Fact Box
                            </div>
                            {renderInline(inner)}
                        </div>
                    );
                }

                const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
                if (imgMatch) {
                    return (
                        <figure key={idx} className="my-6">
                            <img
                                src={imgMatch[2]}
                                alt={imgMatch[1]}
                                className="w-full rounded bg-zinc-100 object-cover"
                            />
                            {imgMatch[1] && (
                                <figcaption className="mt-1.5 text-xs text-zinc-500">
                                    {imgMatch[1]}
                                </figcaption>
                            )}
                        </figure>
                    );
                }

                const lines = trimmed.split('\n');
                if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
                    return (
                        <ul key={idx} className="list-disc space-y-1.5 pl-6">
                            {lines.map((l, i) => (
                                <li key={i}>{renderInline(l.trim().replace(/^[-*]\s+/, ''))}</li>
                            ))}
                        </ul>
                    );
                }

                if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
                    return (
                        <ol key={idx} className="list-decimal space-y-1.5 pl-6">
                            {lines.map((l, i) => (
                                <li key={i}>{renderInline(l.trim().replace(/^\d+\.\s+/, ''))}</li>
                            ))}
                        </ol>
                    );
                }

                return <p key={idx}>{renderInline(trimmed)}</p>;
            })}
        </div>
    );
}
