import AppLogo from '@/components/app-logo';
import { QrCodeDisplay } from '@/components/pre-registrations/qr-code-display';
import { PreRegistrationStatusBadge } from '@/components/pre-registrations/status-badge';
import { Button } from '@/components/ui/button';
import { RICE_SALES_ID } from '@/lib/constant';
import { getEffectiveValues } from '@/lib/transaction-item-utils';
import { formatCurrency } from '@/lib/utils';
import { PublicPreRegistrationTicket, SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Copy,
    ExternalLink,
    FileText,
    Printer,
    RefreshCw,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';

const ITEM_TYPE_LABELS: Record<string, string> = {
    RICE_SALES: 'Fitrah (Beli Beras)',
    RICE: 'Fitrah (Bawa Beras)',
    DONATION: 'Infaq / Sedekah',
    FIDYAH: 'Fidyah',
    WEALTH: 'Zakat Mal',
};

export default function PublicTicket() {
    const { registration } = usePage<
        SharedData & { registration: PublicPreRegistrationTicket }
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
            // ignore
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
        { label: 'Daftar', done: true },
        {
            label: 'Verifikasi',
            done:
                registration.status === 'verified' ||
                registration.status === 'converted',
        },
        { label: 'Lunas', done: registration.status === 'converted' },
    ];

    return (
        <>
            <Head title={`Tiket ${registration.registration_code}`} />
            <div className="public-zakat min-h-screen bg-background text-foreground">
                <header className="border-b border-border/80 bg-background/90 backdrop-blur-md print:hidden">
                    <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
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
                                    Cek Kode
                                </Button>
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-3xl space-y-5 px-4 py-7 sm:px-6">
                    {/* Confirmed Digital Receipt Strip */}
                    {registration.status === 'converted' &&
                        registration.receipt_url && (
                            <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/90 px-5 py-4 sm:flex-row sm:items-center dark:border-emerald-800/70 dark:bg-emerald-950/30">
                                <div className="flex items-center gap-2.5">
                                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                    <div>
                                        <div className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                                            Pembayaran Zakat Telah Dikonfirmasi
                                        </div>
                                        <div className="font-mono text-xs text-emerald-800/80 dark:text-emerald-300/80">
                                            {registration.transaction_number}
                                        </div>
                                    </div>
                                </div>
                                <a
                                    href={registration.receipt_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <Button className="gap-2 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800">
                                        <FileText className="h-4 w-4" />
                                        Nota Digital (PDF)
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </Button>
                                </a>
                            </div>
                        )}

                    {registration.status === 'cancelled' && (
                        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                            <XCircle className="h-5 w-5 shrink-0" />
                            <span className="font-semibold">Dibatalkan</span>
                            {registration.cancellation_reason && (
                                <span className="text-xs opacity-80">
                                    · {registration.cancellation_reason}
                                </span>
                            )}
                        </div>
                    )}

                    {/* Boarding-Pass Ticket Layout */}
                    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                        {/* Top Pass Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-accent/45 px-5 py-4 sm:px-6">
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-xl font-bold tracking-wider text-primary sm:text-2xl">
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
                                    aria-label="Salin kode"
                                >
                                    {copiedCode ? (
                                        <Check className="h-4 w-4 text-emerald-600" />
                                    ) : (
                                        <Copy className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                            <PreRegistrationStatusBadge
                                status={registration.status}
                            />
                        </div>

                        {/* Horizontal Visual Stepper */}
                        {registration.status !== 'cancelled' && (
                            <div className="border-b border-border/70 px-5 py-3.5 sm:px-6">
                                <div className="flex items-center justify-between gap-2">
                                    {steps.map((step, i) => (
                                        <div
                                            key={step.label}
                                            className="flex flex-1 items-center gap-2 last:flex-none"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                                                        step.done
                                                            ? 'bg-emerald-600 text-white'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {step.done ? (
                                                        <Check className="h-3.5 w-3.5" />
                                                    ) : (
                                                        i + 1
                                                    )}
                                                </span>
                                                <span
                                                    className={`text-xs font-semibold ${step.done ? 'text-foreground' : 'text-muted-foreground'}`}
                                                >
                                                    {step.label}
                                                </span>
                                            </div>
                                            {i < steps.length - 1 && (
                                                <div
                                                    className={`h-0.5 flex-1 rounded-full ${
                                                        steps[i + 1].done
                                                            ? 'bg-emerald-600'
                                                            : 'bg-border'
                                                    }`}
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Pass Body: QR Left + Receipt Details Right */}
                        <div className="grid divide-y divide-dashed divide-border md:grid-cols-12 md:divide-x md:divide-y-0">
                            {/* QR Column */}
                            <div className="flex flex-col items-center justify-center gap-4 p-6 md:col-span-5">
                                <QrCodeDisplay
                                    value={registration.qr_payload}
                                    code={registration.registration_code}
                                    size={196}
                                />
                                <div className="flex flex-wrap justify-center gap-1.5 print:hidden">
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
                                        className="h-8 gap-1.5 rounded-lg text-xs"
                                    >
                                        {copiedLink ? (
                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                        ) : (
                                            <Copy className="h-3.5 w-3.5" />
                                        )}
                                        {copiedLink ? 'Tersalin' : 'Salin Link'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => window.print()}
                                        className="h-8 gap-1.5 rounded-lg text-xs"
                                    >
                                        <Printer className="h-3.5 w-3.5" />
                                        Cetak
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleRefresh}
                                        disabled={refreshing}
                                        className="h-8 gap-1.5 rounded-lg text-xs"
                                    >
                                        <RefreshCw
                                            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                                        />
                                        Refresh
                                    </Button>
                                </div>
                            </div>

                            {/* Details Column */}
                            <div className="flex flex-col justify-between gap-4 p-6 md:col-span-7">
                                <div className="space-y-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <div className="text-lg font-bold">
                                                {registration.customer}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {registration.family_count} jiwa
                                                {registration.wa_number_masked
                                                    ? ` · ${registration.wa_number_masked}`
                                                    : ''}
                                                {registration.address
                                                    ? ` · ${registration.address}`
                                                    : ''}
                                            </div>
                                        </div>
                                        {registration.rice_option_name && (
                                            <span className="shrink-0 rounded-lg bg-muted px-2.5 py-1 text-xs font-medium">
                                                {registration.rice_option_name}
                                            </span>
                                        )}
                                    </div>

                                    <div className="divide-y divide-border rounded-xl border border-border">
                                        {registration.items.map((item, idx) => {
                                            const eff = getEffectiveValues(
                                                item.detail,
                                            );
                                            return (
                                                <div
                                                    key={idx}
                                                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="truncate font-medium">
                                                            {item.customer}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {ITEM_TYPE_LABELS[
                                                                item.item_type
                                                            ] ?? item.item_type}
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0 text-right tabular-nums">
                                                        {eff.amount > 0 && (
                                                            <div className="font-semibold">
                                                                {formatCurrency(
                                                                    eff.amount,
                                                                )}
                                                            </div>
                                                        )}
                                                        {eff.quantity > 0 && (
                                                            <div className="text-xs text-muted-foreground">
                                                                {eff.quantity}{' '}
                                                                kg
                                                                {item.item_type ===
                                                                RICE_SALES_ID
                                                                    ? ''
                                                                    : ' beras'}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between rounded-xl bg-accent/60 px-4 py-3 tabular-nums">
                                    <span className="text-sm font-semibold text-accent-foreground">
                                        Total
                                    </span>
                                    <div className="text-right">
                                        {registration.estimated_money > 0 && (
                                            <div className="text-lg font-bold text-primary">
                                                {formatCurrency(
                                                    registration.estimated_money,
                                                )}
                                            </div>
                                        )}
                                        {registration.estimated_rice_kg > 0 && (
                                            <div className="text-sm font-bold text-primary">
                                                {registration.estimated_rice_kg}{' '}
                                                kg beras
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
