import { OverviewCard } from '@/components/overview-card';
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
    Clock,
    Copy,
    ExternalLink,
    Plus,
    QrCode,
    Search,
    ShieldCheck,
    Users,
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
    { key: 'converted', label: 'Terkonfirmasi' },
    { key: 'cancelled', label: 'Dibatalkan' },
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
            const url = `${window.location.origin}/daftar-zakat`;
            await navigator.clipboard.writeText(url);
            setCopiedPublicUrl(true);
            setTimeout(() => setCopiedPublicUrl(false), 2000);
        } catch {
            // ignore
        }
    };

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

                {/* Overview Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <OverviewCard
                        title="Menunggu Kedatangan"
                        value={String(counts.pending ?? 0)}
                        subtitle="Belum diverifikasi Amil"
                        icon={Clock}
                        gradient="from-amber-50 to-orange-100 dark:from-amber-950 dark:to-orange-900"
                        iconBg="bg-gradient-to-br from-amber-500 to-orange-600"
                    />
                    <OverviewCard
                        title="Terverifikasi Amil"
                        value={String(counts.verified ?? 0)}
                        subtitle="Siap konfirmasi pembayaran"
                        icon={ShieldCheck}
                        gradient="from-sky-50 to-blue-100 dark:from-sky-950 dark:to-blue-900"
                        iconBg="bg-gradient-to-br from-sky-500 to-blue-600"
                    />
                    <OverviewCard
                        title="Sudah Dikonfirmasi"
                        value={String(counts.converted ?? 0)}
                        subtitle="Tercatat sebagai transaksi"
                        icon={CheckCircle2}
                        gradient="from-emerald-50 to-green-100 dark:from-emerald-950 dark:to-green-900"
                        iconBg="bg-gradient-to-br from-emerald-500 to-green-600"
                    />
                    <OverviewCard
                        title="Stok Beras Tersedia"
                        value={`${formatNumber(availableStock)} kg`}
                        subtitle="Total stok beli masjid"
                        icon={Users}
                        gradient="from-orange-50 to-amber-100 dark:from-orange-950 dark:to-amber-900"
                        iconBg="bg-gradient-to-br from-orange-500 to-red-600"
                    />
                </div>

                {/* Quick Lookup & QR Scan Bar */}
                <div className="rounded-2xl border border-primary/20 bg-card p-4 shadow-xs sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="flex items-center gap-2 text-base font-semibold">
                                <QrCode className="h-5 w-5 text-primary" />
                                Layanan Cepat Meja Amil
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Pindai QR code atau ketik kode pra-pendaftaran
                                muzakki untuk langsung memverifikasi dan
                                mengonfirmasi pembayaran.
                            </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                            <form
                                onSubmit={handleQuickLookupSubmit}
                                className="flex flex-1 items-center gap-2 sm:flex-none"
                            >
                                <Input
                                    value={lookupCode}
                                    onChange={(e) =>
                                        setLookupCode(e.target.value)
                                    }
                                    placeholder="Kode REG-1448-..."
                                    className="w-40 font-mono text-xs uppercase sm:w-44"
                                />
                                <Button
                                    type="submit"
                                    variant="secondary"
                                    className="shrink-0 gap-1.5"
                                >
                                    <Search className="h-4 w-4" />
                                    Buka
                                </Button>
                            </form>
                            <Button
                                type="button"
                                onClick={() => setScannerOpen(true)}
                                className="shrink-0 gap-1.5"
                            >
                                <QrCode className="h-4 w-4" />
                                Scan QR
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Main Table Card */}
                <div className="overflow-hidden rounded-2xl border border-sidebar-border/70 bg-card dark:border-sidebar-border">
                    <div className="border-b border-border p-4 sm:p-5">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    Daftar Pra-Pendaftaran Ramadan 1448 H
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Pra-pendaftaran tidak memengaruhi saldo kas
                                    maupun stok beras sebelum dikonfirmasi
                                    menjadi transaksi.
                                </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={copyPublicLink}
                                    className="gap-1.5"
                                >
                                    {copiedPublicUrl ? (
                                        <Check className="h-4 w-4 text-emerald-600" />
                                    ) : (
                                        <Copy className="h-4 w-4" />
                                    )}
                                    {copiedPublicUrl
                                        ? 'Tersalin'
                                        : 'Link Publik'}
                                </Button>
                                <Link href="/daftar-zakat" target="_blank">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="gap-1.5"
                                    >
                                        Buka Form
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </Button>
                                </Link>
                                <Link href={transactionCreate().url}>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        className="gap-1.5"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Walk-in
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Status Tabs + Search */}
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                                                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span
                                                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                                                    active
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-background text-foreground'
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
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    placeholder="Cari kode, nama, WA..."
                                    className="w-full sm:w-64"
                                />
                                <Button
                                    type="submit"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Cari"
                                >
                                    <Search className="h-4 w-4" />
                                </Button>
                            </form>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">Kode</th>
                                    <th className="px-4 py-3">Muzakki</th>
                                    <th className="px-4 py-3">
                                        Fitrah &amp; Opsi Beras
                                    </th>
                                    <th className="px-4 py-3">Estimasi</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {registrations.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-12 text-center text-muted-foreground"
                                        >
                                            Belum ada data pra-pendaftaran yang
                                            sesuai filter ini.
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
                                            <td className="px-4 py-3.5 font-mono font-semibold text-primary">
                                                {reg.registration_code}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-semibold">
                                                    {reg.customer}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {reg.family_count} jiwa
                                                    {reg.wa_number
                                                        ? ` • ${reg.wa_number}`
                                                        : ''}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-medium">
                                                    {reg.fitrah_method ===
                                                    'RICE_SALES'
                                                        ? 'Beli Beras Masjid'
                                                        : 'Bawa Beras Sendiri'}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {reg.rice_option_name ??
                                                        '-'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {reg.estimated_money > 0 && (
                                                    <div className="font-semibold">
                                                        {formatCurrency(
                                                            reg.estimated_money,
                                                        )}
                                                    </div>
                                                )}
                                                {reg.estimated_rice_kg > 0 && (
                                                    <div className="text-xs text-muted-foreground">
                                                        Bawa{' '}
                                                        {reg.estimated_rice_kg}{' '}
                                                        kg
                                                    </div>
                                                )}
                                                {reg.estimated_purchase_rice_kg >
                                                    0 && (
                                                    <div className="text-xs text-muted-foreground">
                                                        Beli{' '}
                                                        {
                                                            reg.estimated_purchase_rice_kg
                                                        }{' '}
                                                        kg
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
                                            <td
                                                className="px-4 py-3.5 text-right"
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                <Link
                                                    href={`/pre-registrations/${reg.id}`}
                                                >
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        Detail
                                                    </Button>
                                                </Link>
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
