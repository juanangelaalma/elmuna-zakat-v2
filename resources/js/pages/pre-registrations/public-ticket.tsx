import AppLogo from '@/components/app-logo';
import { QrCodeDisplay } from '@/components/pre-registrations/qr-code-display';
import { PreRegistrationStatusBadge } from '@/components/pre-registrations/status-badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { RICE_SALES_ID } from '@/lib/constant';
import { getEffectiveValues } from '@/lib/transaction-item-utils';
import { formatCurrency } from '@/lib/utils';
import { PublicPreRegistrationTicket, SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Clock,
    Copy,
    ExternalLink,
    FileText,
    Printer,
    RefreshCw,
    ShieldCheck,
    Users,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';

const ITEM_TYPE_LABELS: Record<string, string> = {
    RICE_SALES: 'Zakat Fitrah (Beli Beras Masjid)',
    RICE: 'Zakat Fitrah (Bawa Beras Sendiri)',
    DONATION: 'Infaq / Sedekah',
    FIDYAH: 'Fidyah',
    WEALTH: 'Zakat Mal',
};

function formatDateTime(iso: string | null): string {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function PublicTicket() {
    const { registration, flash } = usePage<
        SharedData & {
            registration: PublicPreRegistrationTicket;
            flash?: { success?: string; error?: string };
        }
    >().props;

    const [copiedCode, setCopiedCode] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const copyText = async (
        text: string,
        setter: (v: boolean) => void,
    ): Promise<void> => {
        try {
            await navigator.clipboard.writeText(text);
            setter(true);
            setTimeout(() => setter(false), 2000);
        } catch {
            // ignore clipboard failure
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        router.reload({
            only: ['registration'],
            onFinish: () => setRefreshing(false),
        });
    };

    const steps = [
        {
            key: 'created',
            title: 'Pra-Pendaftaran Dibuat',
            time: registration.created_at,
            done: true,
        },
        {
            key: 'verified',
            title: 'Data Diverifikasi Amil',
            time: registration.verified_at,
            done:
                registration.status === 'verified' ||
                registration.status === 'converted',
        },
        {
            key: 'converted',
            title: 'Pembayaran Dikonfirmasi & Nota Terbit',
            time: registration.converted_at,
            done: registration.status === 'converted',
        },
    ];

    return (
        <>
            <Head title={`Tiket ${registration.registration_code}`} />
            <div className="public-zakat min-h-screen bg-background text-foreground">
                <header className="border-b border-border/80 bg-background/90 backdrop-blur-md print:hidden">
                    <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
                        <Link href="/" className="flex items-center gap-2">
                            <AppLogo />
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link href="/daftar-zakat">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-xl"
                                >
                                    Daftar Baru
                                </Button>
                            </Link>
                            <Link href="/daftar-zakat/cek-status">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="rounded-xl"
                                >
                                    Cek Kode Lain
                                </Button>
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
                    {flash?.success && (
                        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 print:hidden dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Converted Receipt Banner */}
                    {registration.status === 'converted' &&
                        registration.receipt_url && (
                            <Card className="rounded-2xl border-emerald-300 bg-emerald-50/80 shadow-xs dark:border-emerald-800/70 dark:bg-emerald-950/30">
                                <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                                            <CheckCircle2 className="h-5 w-5" />
                                            Pembayaran Zakat Telah Dikonfirmasi
                                        </div>
                                        <p className="text-sm text-emerald-900/80 dark:text-emerald-200/80">
                                            No. Nota Transaksi:{' '}
                                            <strong className="font-mono">
                                                {
                                                    registration.transaction_number
                                                }
                                            </strong>
                                        </p>
                                    </div>
                                    <a
                                        href={registration.receipt_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <Button className="gap-2 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800">
                                            <FileText className="h-4 w-4" />
                                            Unduh Nota Digital (PDF)
                                            <ExternalLink className="h-3.5 w-3.5" />
                                        </Button>
                                    </a>
                                </CardContent>
                            </Card>
                        )}

                    {/* Cancelled Banner */}
                    {registration.status === 'cancelled' && (
                        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                            <div>
                                <div className="font-semibold">
                                    Pra-Pendaftaran Dibatalkan
                                </div>
                                {registration.cancellation_reason && (
                                    <p className="mt-0.5 text-xs opacity-90">
                                        Alasan:{' '}
                                        {registration.cancellation_reason}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Main Ticket Card */}
                    <div className="grid gap-6 md:grid-cols-12">
                        {/* QR & Code Column */}
                        <Card className="rounded-2xl border-primary/25 shadow-xs md:col-span-5">
                            <CardHeader className="text-center">
                                <div className="mb-2 flex justify-center">
                                    <PreRegistrationStatusBadge
                                        status={registration.status}
                                    />
                                </div>
                                <CardTitle className="text-base text-muted-foreground">
                                    Kode Pra-Pendaftaran
                                </CardTitle>
                                <div className="mt-1 flex items-center justify-center gap-2">
                                    <span className="font-mono text-2xl font-bold tracking-wider text-primary">
                                        {registration.registration_code}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            copyText(
                                                registration.registration_code,
                                                setCopiedCode,
                                            )
                                        }
                                        className="h-8 w-8 print:hidden"
                                        title="Salin kode"
                                    >
                                        {copiedCode ? (
                                            <Check className="h-4 w-4 text-emerald-600" />
                                        ) : (
                                            <Copy className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="flex flex-col items-center gap-4">
                                <QrCodeDisplay
                                    value={registration.qr_payload}
                                    code={registration.registration_code}
                                />

                                <p className="text-center text-xs text-muted-foreground">
                                    Tunjukkan QR code atau sebutkan kode di atas
                                    kepada petugas Amil di Masjid Al Munawwar.
                                </p>

                                <div className="flex w-full flex-wrap justify-center gap-2 pt-1 print:hidden">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            copyText(
                                                registration.ticket_url,
                                                setCopiedLink,
                                            )
                                        }
                                        className="gap-1.5 rounded-xl"
                                    >
                                        {copiedLink ? (
                                            <Check className="h-4 w-4 text-emerald-600" />
                                        ) : (
                                            <Copy className="h-4 w-4" />
                                        )}
                                        {copiedLink
                                            ? 'Link Tersalin'
                                            : 'Salin Link Tiket'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => window.print()}
                                        className="gap-1.5 rounded-xl"
                                    >
                                        <Printer className="h-4 w-4" />
                                        Cetak
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleRefresh}
                                        disabled={refreshing}
                                        className="gap-1.5 rounded-xl"
                                    >
                                        <RefreshCw
                                            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                                        />
                                        Perbarui Status
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Details & Timeline Column */}
                        <div className="space-y-6 md:col-span-7">
                            {/* Status Timeline */}
                            <Card className="rounded-2xl border-border shadow-xs">
                                <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Clock className="h-4 w-4 text-primary" />
                                        Progres Pendaftaran
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ol className="space-y-3">
                                        {steps.map((step, idx) => (
                                            <li
                                                key={step.key}
                                                className="flex items-start gap-3"
                                            >
                                                <div
                                                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                                        step.done
                                                            ? 'bg-emerald-600 text-white'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {step.done ? (
                                                        <Check className="h-3.5 w-3.5" />
                                                    ) : (
                                                        idx + 1
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <div
                                                        className={`text-sm font-medium ${step.done ? 'text-foreground' : 'text-muted-foreground'}`}
                                                    >
                                                        {step.title}
                                                    </div>
                                                    {step.time && (
                                                        <div className="text-xs text-muted-foreground">
                                                            {formatDateTime(
                                                                step.time,
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                </CardContent>
                            </Card>

                            {/* Muzakki & Items Detail */}
                            <Card className="rounded-2xl border-border shadow-xs">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">
                                        Rincian Zakat &amp; Muzakki
                                    </CardTitle>
                                    <CardDescription>
                                        {registration.customer} •{' '}
                                        {registration.family_count} jiwa
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid gap-2 rounded-xl bg-muted/50 p-3.5 text-sm sm:grid-cols-2">
                                        <div>
                                            <div className="text-xs text-muted-foreground">
                                                Kepala Keluarga / Perwakilan
                                            </div>
                                            <div className="font-medium">
                                                {registration.customer}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-xs text-muted-foreground">
                                                WhatsApp (Disamarkan)
                                            </div>
                                            <div className="font-mono font-medium">
                                                {registration.wa_number_masked ??
                                                    'Tidak dicantumkan'}
                                            </div>
                                        </div>
                                        {registration.address && (
                                            <div className="sm:col-span-2">
                                                <div className="text-xs text-muted-foreground">
                                                    Alamat
                                                </div>
                                                <div className="font-medium">
                                                    {registration.address}
                                                </div>
                                            </div>
                                        )}
                                        {registration.rice_option_name && (
                                            <div className="sm:col-span-2">
                                                <div className="text-xs text-muted-foreground">
                                                    Opsi Beras Fitrah
                                                </div>
                                                <div className="font-medium">
                                                    {
                                                        registration.rice_option_name
                                                    }{' '}
                                                    (
                                                    {
                                                        registration.rice_kg_per_person
                                                    }{' '}
                                                    kg/jiwa)
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {registration.family_members.length > 0 && (
                                        <div className="space-y-1.5">
                                            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                                                <Users className="h-3.5 w-3.5" />
                                                Anggota Keluarga (
                                                {
                                                    registration.family_members
                                                        .length
                                                }{' '}
                                                jiwa)
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {registration.family_members.map(
                                                    (member, idx) => (
                                                        <span
                                                            key={idx}
                                                            className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium"
                                                        >
                                                            {member}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Items list */}
                                    <div className="space-y-2">
                                        <div className="text-xs font-semibold text-muted-foreground">
                                            Daftar Item ({registration.items.length})
                                        </div>
                                        <div className="divide-y divide-border rounded-xl border border-border">
                                            {registration.items.map(
                                                (item, idx) => {
                                                    const eff =
                                                        getEffectiveValues(
                                                            item.detail,
                                                        );
                                                    return (
                                                        <div
                                                            key={idx}
                                                            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                                                        >
                                                            <div>
                                                                <div className="font-medium">
                                                                    {ITEM_TYPE_LABELS[
                                                                        item
                                                                            .item_type
                                                                    ] ??
                                                                        item.item_type}
                                                                </div>
                                                                <div className="text-xs text-muted-foreground">
                                                                    Muzakki:{' '}
                                                                    {
                                                                        item.customer
                                                                    }
                                                                </div>
                                                            </div>
                                                            <div className="text-right font-semibold">
                                                                {eff.amount >
                                                                    0 && (
                                                                    <div>
                                                                        {formatCurrency(
                                                                            eff.amount,
                                                                        )}
                                                                    </div>
                                                                )}
                                                                {eff.quantity >
                                                                    0 && (
                                                                    <div className="text-xs font-normal text-muted-foreground">
                                                                        {
                                                                            eff.quantity
                                                                        }{' '}
                                                                        kg
                                                                        {item.item_type ===
                                                                        RICE_SALES_ID
                                                                            ? ' (beli masjid)'
                                                                            : ''}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </div>

                                    {/* Totals */}
                                    <div className="space-y-1.5 rounded-xl bg-accent/60 p-4 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-accent-foreground">
                                                Total Estimasi Uang
                                            </span>
                                            <span className="text-lg font-bold text-primary">
                                                {formatCurrency(
                                                    registration.estimated_money,
                                                )}
                                            </span>
                                        </div>
                                        {registration.estimated_rice_kg > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-accent-foreground">
                                                    Total Beras Dibawa
                                                </span>
                                                <span className="font-bold text-primary">
                                                    {
                                                        registration.estimated_rice_kg
                                                    }{' '}
                                                    kg
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {registration.notes && (
                                        <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                                            <strong>Catatan:</strong>{' '}
                                            {registration.notes}
                                        </div>
                                    )}

                                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                        <span>
                                            Simpan tautan tiket ini atau kode
                                            pendaftaran Anda. Anda juga dapat
                                            mengecek status kapan saja di
                                            halaman Cek Status menggunakan kode
                                            dan verifikasi privasi.
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
