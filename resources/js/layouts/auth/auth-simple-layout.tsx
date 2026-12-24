import AppLogo from '@/components/app-logo';
import { home } from '@/routes';
import { Link } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: PropsWithChildren<{ title?: string; description?: string }>) {
    return (
        <main className="admin-auth flex min-h-svh items-center justify-center bg-background p-4 sm:p-10">
            <div className="w-full max-w-[440px] overflow-hidden rounded-3xl border bg-card shadow-xl shadow-indigo-950/5">
                <img
                    src="/images/admin/senja.webp"
                    className="h-32 w-full object-cover object-right sm:h-40"
                    alt=""
                />
                <div className="grid gap-6 p-6 sm:p-9">
                    <Link
                        href={home()}
                        className="flex w-fit items-center gap-2.5"
                    >
                        <AppLogo />
                    </Link>
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight">
                            {title}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    </div>
                    {children}
                </div>
            </div>
        </main>
    );
}
