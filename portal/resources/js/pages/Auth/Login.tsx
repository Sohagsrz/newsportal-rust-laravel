import { Head, Link, useForm } from '@inertiajs/react';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <>
            <Head title="Sign In — Bartayan News" />
            <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7F5] px-4 py-12">
                <div className="w-full max-w-md border border-zinc-200 bg-white p-8 shadow-sm">
                    <div className="mb-6 border-b border-zinc-200 pb-4 text-center">
                        <Link href="/" className="inline-block">
                            <span className="font-serif text-3xl font-extrabold tracking-tight text-[#111111]">
                                Bartayan <span className="text-[#D60000]">News</span>
                            </span>
                        </Link>
                        <p className="mt-1 text-xs font-medium uppercase tracking-widest text-zinc-500">
                            Editorial Portal Sign In
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                placeholder="name@bartayan.news"
                                required
                            />
                            {errors.email && (
                                <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                                Password
                            </label>
                            <input
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                required
                            />
                            {errors.password && (
                                <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full cursor-pointer rounded bg-[#D60000] py-2.5 text-sm font-semibold text-white transition hover:bg-[#A80000] disabled:opacity-50"
                        >
                            {processing ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>

                    <div className="mt-5 border-t border-zinc-200 pt-4 text-center text-xs text-zinc-600">
                        New reader?{' '}
                        <Link
                            href="/register"
                            className="font-semibold text-[#D60000] hover:underline"
                        >
                            Create an account to comment
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
