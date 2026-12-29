import { QrScannerDialog } from '@/components/pre-registrations/qr-scanner-dialog';
import { PreRegistrationStatusBadge } from '@/components/pre-registrations/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { transactionCreate } from '@/routes';
import { AdminPreRegistration, BreadcrumbItem, SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    ChevronRight,
    Clock,
    Copy,
    ExternalLink,
    Package,
    Plus,
    QrCode,
    Search,
    ShieldCheck,
} from 'lucide-react';
import { FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Pra-Pendaftaran',
        href: '/pre-registrations',
    },
];

const STATUS_TABS = [
    { key: 'all', label: 'Semua' },
    { key: 'pending', label: 'Menunggu' },
    { key: 'verified', label: 'Terverifikasi' },
    { key: 'converted', label: 'Lunas' },
    { key: 'cancelled', label: 'Batal' },
] as const;

export default function PreRegistrationIndex() {
    const { registrations, counts, filters, availableStock, flash } = usePage<
        SharedData & {
            registrations: AdminPreRegistration[];
            counts: Record<string, number>;
            filters: { status: string; search: string };
            availableStock: number;
            flash?: { success?: string; error?: string };
        }
    >().props;

    const [searchTerm, setSearchTerm] = useState(filters.search ?? '');
    const [lookupCode, setLookupCode] = useState('');
    const [scannerOpen, setScannerOpen] = useState(false);
    const [copiedPublicUrl, setCopiedPublicUrl] = useState(false);

    const handleStatusFilter = (status: string) => {
        router.get(
            '/pre-registrations',
            {
                status: status === 'all' ? undefined : status,
                search: searchTerm || undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/pre-registrations',
            {
                status: filters.status === 'all' ? undefined : filters.status,
                search: searchTerm.trim() || undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleCodeLookup = (rawCode: string) => {
        const cleaned = rawCode.trim();
        if (!cleaned) return;
        router.get('/pre-registrations/lookup', { code: cleaned });
    };

    const handleQuickLookupSubmit = (e: FormEvent) => {
        e.preventDefault();
        handleCodeLookup(lookupCode);
    };

    const copyPublicLink = async () => {
        try {
            await navigator.clipboard.writeText(
                `${window.location.origin}/daftar-zakat`,
            );
            setCopiedPublicUrl(true);
            setTimeout(() => setCopiedPublicUrl(false), 2000);
        } catch {
            // ignore
        }
    };

    const stats = [
        {
            label: 'Menunggu',
            value: String(counts.pending ?? 0),
            icon: Clock,
            tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
        },
        {
            label: 'Terverifikasi',
            value: String(counts.verified ?? 0),
            icon: ShieldCheck,
            tone: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
        },
        {
            label: 'Lunas',
            value: String(counts.converted ?? 0),
            icon: CheckCircle2,
            tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
        },
        {
            label: 'Stok Beras',
            value: `${formatNumber(availableStock)} kg`,
            icon: Package,
            tone: 'bg-accent text-primary',
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pra-Pendaftaran Zakat" />
            <div className="flex flex-1 flex-col gap-5 overflow-x-auto rounded-xl p-4">
                {flash?.success && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                        {flash.error}
                    </div>
                )}

                {/* Compact KPI Row */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {stats.map((stat) => {
                        const Icon = stat.icon;
                        return (
                            <div
                                key={stat.label}
                                className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs"
                            >
                                <div
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.tone}`}
                                >
                                    <Icon className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-xs font-medium text-muted-foreground">
                                        {stat.label}
                                    </div>
                                    <div className="text-2xl font-bold tracking-tight tabular-nums">
                                        {stat.value}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Unified Action Toolbar + Queue Table */}
                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    {/* Top Action Bar */}
                    <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <form
                                data-zaki-stop="ticket-code"
                                onSubmit={handleQuickLookupSubmit}
                                className="flex items-center gap-2"
                            >
                                <Input
                                    value={lookupCode}
                                    onChange={(e) =>
                                        setLookupCode(e.target.value)
                                    }
                                    placeholder="Kode REG-1448-..."
                                    className="h-10 w-44 font-mono text-xs uppercase sm:w-48"
                                />
                                <Button
                                    type="submit"
                                    variant="secondary"
                                    className="h-10 shrink-0 gap-1.5"
                                >
                                    <Search className="h-4 w-4" />
                                    Buka
                                </Button>
                            </form>
                            <Button
                                type="button"
                                onClick={() => setScannerOpen(true)}
                                data-zaki-stop="ticket-qr"
                                className="h-10 shrink-0 gap-1.5"
                            >
                                <QrCode className="h-4 w-4" />
                                Scan QR
                            </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={copyPublicLink}
                                className="h-9 gap-1.5"
                            >
                                {copiedPublicUrl ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                )}
                                {copiedPublicUrl ? 'Tersalin' : 'Link Publik'}
                            </Button>
                            <Link href="/daftar-zakat" target="_blank">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-9 gap-1.5"
                                >
                                    Form
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                            </Link>
                            <Link href={transactionCreate().url}>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    className="h-9 gap-1.5"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Walk-in
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* Filter Pills + Search */}
                    <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap gap-1.5">
                            {STATUS_TABS.map((tab) => {
                                const active =
                                    (filters.status || 'all') === tab.key;
                                const count = counts[tab.key] ?? 0;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() =>
                                            handleStatusFilter(tab.key)
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                                            active
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                        }`}
                                    >
                                        <span>{tab.label}</span>
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                                                active
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-muted text-foreground'
                                            }`}
                                        >
                                            {count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <form
                            onSubmit={handleSearch}
                            className="flex items-center gap-2"
                        >
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Cari nama, kode, WA..."
                                className="h-9 w-full sm:w-56"
                            />
                            <Button
                                type="submit"
                                variant="outline"
                                size="icon"
                                className="h-9 w-9 shrink-0"
                                aria-label="Cari"
                            >
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-border bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">Kode</th>
                                    <th className="px-4 py-3">Muzakki</th>
                                    <th className="px-4 py-3">Beras</th>
                                    <th className="px-4 py-3">Estimasi</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="w-10 px-4 py-3" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {registrations.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-12 text-center text-sm text-muted-foreground"
                                        >
                                            Belum ada pra-pendaftaran
                                        </td>
                                    </tr>
                                ) : (
                                    registrations.map((reg) => (
                                        <tr
                                            key={reg.id}
                                            onClick={() =>
                                                router.visit(
                                                    `/pre-registrations/${reg.id}`,
                                                )
                                            }
                                            className="cursor-pointer transition-colors hover:bg-muted/40"
                                        >
                                            <td className="px-4 py-3.5 font-mono text-xs font-bold text-primary">
                                                {reg.registration_code}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold">
                                                        {reg.customer}
                                                    </span>
                                                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                                                        {reg.family_count} jiwa
                                                    </span>
                                                </div>
                                                {reg.wa_number && (
                                                    <div className="font-mono text-xs text-muted-foreground">
                                                        {reg.wa_number}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="text-sm font-medium">
                                                    {reg.rice_option_name ??
                                                        '-'}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {reg.fitrah_method ===
                                                    'RICE_SALES'
                                                        ? 'Beli di masjid'
                                                        : 'Bawa sendiri'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 tabular-nums">
                                                {reg.estimated_money > 0 && (
                                                    <div className="font-semibold">
                                                        {formatCurrency(
                                                            reg.estimated_money,
                                                        )}
                                                    </div>
                                                )}
                                                {(reg.estimated_purchase_rice_kg >
                                                    0 ||
                                                    reg.estimated_rice_kg >
                                                        0) && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {reg.estimated_purchase_rice_kg >
                                                        0
                                                            ? `${reg.estimated_purchase_rice_kg} kg beli`
                                                            : `${reg.estimated_rice_kg} kg bawa`}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <PreRegistrationStatusBadge
                                                    status={reg.status}
                                                />
                                                {reg.converted_transaction_number && (
                                                    <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                                                        {
                                                            reg.converted_transaction_number
                                                        }
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-muted-foreground">
                                                <ChevronRight className="ml-auto h-4 w-4" />
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <QrScannerDialog
                open={scannerOpen}
                onOpenChange={setScannerOpen}
                onLookup={handleCodeLookup}
            />
        </AppLayout>
    );
}
