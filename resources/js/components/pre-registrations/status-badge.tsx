import { PreRegistrationStatusValue } from '@/types';
import { CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';

const STATUS_STYLES: Record<
    PreRegistrationStatusValue,
    { label: string; className: string; icon: typeof Clock }
> = {
    pending: {
        label: 'Menunggu Kedatangan',
        className:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
        icon: Clock,
    },
    verified: {
        label: 'Terverifikasi Amil',
        className:
            'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300',
        icon: ShieldCheck,
    },
    converted: {
        label: 'Terkonfirmasi & Lunas',
        className:
            'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
        icon: CheckCircle2,
    },
    cancelled: {
        label: 'Dibatalkan',
        className:
            'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300',
        icon: XCircle,
    },
};

export function PreRegistrationStatusBadge({
    status,
    className = '',
}: {
    status: PreRegistrationStatusValue;
    className?: string;
}) {
    const config = STATUS_STYLES[status] ?? STATUS_STYLES.pending;
    const Icon = config.icon;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${config.className} ${className}`}
        >
            <Icon className="h-3.5 w-3.5" />
            <span>{config.label}</span>
        </span>
    );
}
