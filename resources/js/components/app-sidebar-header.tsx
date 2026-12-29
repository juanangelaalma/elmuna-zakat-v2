import { Breadcrumbs } from '@/components/breadcrumbs';
import { NavUser } from '@/components/nav-user';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ZakiHelp } from '@/components/zaki-help';
import { useAppearance } from '@/hooks/use-appearance';
import { shortcuts } from '@/lib/admin-navigation';
import { type BreadcrumbItem } from '@/types';
import { Link, router } from '@inertiajs/react';
import { Moon, Search, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

function MenuSearch() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const results = shortcuts.filter((item) =>
        item.title.toLowerCase().includes(query.trim().toLowerCase()),
    );

    useEffect(() => {
        const handleKey = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                setOpen(true);
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    function close() {
        setOpen(false);
        setQuery('');
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => (value ? setOpen(true) : close())}
        >
            <DialogTrigger
                aria-label="Cari menu"
                className="flex h-9 items-center gap-2 rounded-xl px-2 text-sm text-muted-foreground transition-colors hover:text-primary lg:w-56 lg:border lg:bg-background lg:pl-3"
            >
                <Search className="size-[18px]" />
                <span className="hidden lg:inline">Cari menu...</span>
                <kbd className="ml-auto hidden rounded-md border bg-card px-1.5 text-xs lg:inline">
                    Ctrl K
                </kbd>
            </DialogTrigger>
            <DialogContent
                aria-describedby={undefined}
                className="gap-2 bg-card p-3"
            >
                <DialogTitle className="sr-only">Cari menu</DialogTitle>
                <div className="flex items-center gap-3 border-b px-2 pb-3">
                    <Search className="size-5 text-muted-foreground" />
                    <input
                        aria-label="Cari menu"
                        placeholder="Cari menu..."
                        className="min-w-0 flex-1 pr-8 outline-none"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && results.length) {
                                close();
                                router.visit(results[0].href);
                            }
                        }}
                    />
                </div>
                <div className="max-h-[55svh] overflow-auto">
                    {results.map(({ title, href, icon: Icon }) => (
                        <Link
                            key={href}
                            href={href}
                            onClick={close}
                            className="flex items-center gap-3 rounded-lg p-3 text-sm first:bg-accent hover:text-primary focus:bg-accent"
                        >
                            <Icon className="size-4" />
                            {title}
                        </Link>
                    ))}
                    {!results.length && (
                        <p className="p-4 text-sm text-muted-foreground">
                            Menu tidak ditemukan.
                        </p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItem[];
}) {
    const { updateAppearance } = useAppearance();
    return (
        <header className="admin-header flex h-[68px] shrink-0 items-center gap-1 border-b bg-card px-4 sm:gap-4 sm:px-7">
            <SidebarTrigger
                className="mr-1 -ml-1 size-8 text-muted-foreground [&_svg]:size-5"
                aria-label="Buka atau tutup menu"
            />
            <div className="min-w-0 flex-1">
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <MenuSearch />
            <ZakiHelp />
            <button
                className="rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-primary"
                aria-label="Ganti tema"
                onClick={() =>
                    updateAppearance(
                        document.documentElement.classList.contains('dark')
                            ? 'light'
                            : 'dark',
                    )
                }
            >
                <Moon className="size-5 dark:hidden" />
                <Sun className="hidden size-5 dark:block" />
            </button>
            <div className="ml-1 border-l pl-3 sm:pl-5">
                <NavUser />
            </div>
        </header>
    );
}
