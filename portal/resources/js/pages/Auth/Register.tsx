import { Head, Link, useForm } from '@inertiajs/react';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <>
            <Head title="Create Account — Bartayan News" />
            <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7F5] px-4 py-12">
                <div className="w-full max-w-md border border-zinc-200 bg-white p-8 shadow-sm">
                    <div className="mb-6 border-b border-zinc-200 pb-4 text-center">
                        <Link href="/" className="inline-block">
                            <span className="font-serif text-3xl font-extrabold tracking-tight text-[#111111]">
                                Bartayan <span className="text-[#D60000]">News</span>
                            </span>
                        </Link>
                        <p className="mt-1 text-xs font-medium uppercase tracking-widest text-zinc-500">
                            Reader Registration
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                                Full Name
                            </label>
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                placeholder="Your Name"
                                required
                            />
                            {errors.name && (
                                <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-[#D60000] focus:outline-none"
                                placeholder="name@example.com"
                                required
                            />
                            {errors.email && (
                                <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                                Password (min 8 characters)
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
                            {processing ? 'Creating account...' : 'Create Reader Account'}
                        </button>
                    </form>

                    <div className="mt-5 border-t border-zinc-200 pt-4 text-center text-xs text-zinc-600">
                        Already have an account?{' '}
                        <Link href="/login" className="font-semibold text-[#D60000] hover:underline">
                            Sign In
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
