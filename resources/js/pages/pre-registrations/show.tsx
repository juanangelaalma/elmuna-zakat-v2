import DatePicker from '@/components/date-picker';
import { PreRegistrationStatusBadge } from '@/components/pre-registrations/status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { RICE_SALES_ID } from '@/lib/constant';
import { getEffectiveValues } from '@/lib/transaction-item-utils';
import { formatCurrency, formatNumber } from '@/lib/utils';
import TransactionItemCard from '@/pages/transactions/forms/transaction-item-card';
import TransactionItemDetailCard from '@/pages/transactions/forms/transaction-item-detail-card';
import TransactionItemDialog from '@/pages/transactions/transaction-item-dialog';
import {
    AdminPreRegistration,
    BreadcrumbItem,
    SharedData,
    TransactionItem,
} from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    AlertTriangle,
    ArrowLeft,
    Check,
    CheckCircle2,
    Edit3,
    ExternalLink,
    FileText,
    MapPin,
    Phone,
    Save,
    ShieldCheck,
    User,
    Users,
    XCircle,
} from 'lucide-react';
import { FormEvent, useState } from 'react';

export default function PreRegistrationShow() {
    const { registration, availableStock, auth, flash } = usePage<
        SharedData & {
            registration: AdminPreRegistration;
            availableStock: number;
            flash?: { success?: string; error?: string };
        }
    >().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Pra-Pendaftaran', href: '/pre-registrations' },
        {
            title: registration.registration_code,
            href: `/pre-registrations/${registration.id}`,
        },
    ];

    const [editing, setEditing] = useState(false);
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const editForm = useForm({
        customer: registration.customer,
        address: registration.address ?? '',
        wa_number: registration.wa_number ?? '',
        notes: registration.notes ?? '',
        items: registration.items as TransactionItem[],
    });

    const convertForm = useForm({
        date: format(new Date(), 'yyyy-MM-dd'),
        officer_name: auth.user.name,
    });

    const currentItems = editing ? editForm.data.items : registration.items;

    const moneyTotal = currentItems.reduce(
        (sum, item) => sum + getEffectiveValues(item.detail).amount,
        0,
    );

    const broughtRiceTotal = currentItems.reduce((sum, item) => {
        if (item.item_type === RICE_SALES_ID) return sum;
        return sum + getEffectiveValues(item.detail).quantity;
    }, 0);

    const purchaseRiceTotal = currentItems.reduce((sum, item) => {
        if (item.item_type !== RICE_SALES_ID) return sum;
        return sum + getEffectiveValues(item.detail).quantity;
    }, 0);

    const insufficientStock =
        registration.can_convert && purchaseRiceTotal > availableStock;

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

    const handleVerify = () => {
        setVerifying(true);
        router.post(
            `/pre-registrations/${registration.id}/verify`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setVerifying(false),
            },
        );
    };

    const handleSaveEdit = (e: FormEvent) => {
        e.preventDefault();
        editForm.patch(`/pre-registrations/${registration.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const handleConvert = (e: FormEvent) => {
        e.preventDefault();
        convertForm.post(`/pre-registrations/${registration.id}/convert`);
    };

    const handleCancel = () => {
        setCancelling(true);
        router.post(
            `/pre-registrations/${registration.id}/cancel`,
            { reason: cancelReason },
            {
                preserveScroll: true,
                onSuccess: () => setCancelDialogOpen(false),
                onFinish: () => setCancelling(false),
            },
        );
    };

    const handleDeleteEditItem = (item: TransactionItem) => {
        editForm.setData(
            'items',
            editForm.data.items.filter((i) => i !== item),
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Pra-Pendaftaran ${registration.registration_code}`} />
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

                {/* Header + Quick Actions */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/pre-registrations">
                            <Button variant="outline" size="icon">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="font-mono text-2xl font-bold text-primary">
                                    {registration.registration_code}
                                </h1>
                                <PreRegistrationStatusBadge
                                    status={registration.status}
                                />
                            </div>
                            <div className="text-sm text-muted-foreground">
                                {registration.customer} ·{' '}
                                {registration.family_count} jiwa
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {registration.can_verify && (
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={handleVerify}
                                disabled={verifying}
                                className="gap-1.5"
                            >
                                <ShieldCheck className="h-4 w-4" />
                                {verifying ? 'Memverifikasi...' : 'Verifikasi'}
                            </Button>
                        )}
                        {registration.can_convert && !editing && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditing(true)}
                                className="gap-1.5"
                            >
                                <Edit3 className="h-4 w-4" />
                                Ubah
                            </Button>
                        )}
                        {registration.can_cancel && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCancelDialogOpen(true)}
                                className="gap-1.5 text-destructive hover:text-destructive"
                            >
                                <XCircle className="h-4 w-4" />
                                Batalkan
                            </Button>
                        )}
                    </div>
                </div>

                {/* Compact Stepper */}
                {registration.status !== 'cancelled' && (
                    <div className="rounded-2xl border border-border bg-card px-5 py-3.5 shadow-xs">
                        <div className="flex items-center justify-between gap-3">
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

                {/* Converted Transaction Banner */}
                {registration.converted_transaction_id && (
                    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/80 px-5 py-4 sm:flex-row sm:items-center dark:border-emerald-800/70 dark:bg-emerald-950/30">
                        <div className="flex items-center gap-2.5">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                            <div>
                                <div className="font-mono text-sm font-bold text-emerald-900 dark:text-emerald-200">
                                    {registration.converted_transaction_number}
                                </div>
                                <div className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                                    Amil:{' '}
                                    {registration.converted_by_name ?? '-'}
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Link
                                href={`/transactions/${registration.converted_transaction_id}`}
                            >
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-1.5"
                                >
                                    Transaksi
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                            </Link>
                            <a
                                href={`/transactions/${registration.converted_transaction_id}/receipt/view`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <Button
                                    size="sm"
                                    className="gap-1.5 bg-emerald-700 text-white hover:bg-emerald-800"
                                >
                                    <FileText className="h-4 w-4" />
                                    Nota PDF
                                </Button>
                            </a>
                        </div>
                    </div>
                )}

                {/* Stock Alert */}
                {insufficientStock && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                        <AlertTriangle className="h-5 w-5 shrink-0" />
                        <span>
                            Stok beras kurang: butuh {purchaseRiceTotal} kg,
                            tersedia {formatNumber(availableStock)} kg.
                        </span>
                    </div>
                )}

                <div className="grid gap-5 lg:grid-cols-12">
                    {/* Left: Muzakki + Items */}
                    <div className="space-y-5 lg:col-span-8">
                        {editing ? (
                            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                <h2 className="mb-4 text-base font-semibold">
                                    Ubah Data
                                </h2>
                                <form
                                    onSubmit={handleSaveEdit}
                                    className="space-y-4"
                                >
                                    <div className="grid gap-3.5 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label
                                                htmlFor="edit-customer"
                                                className="text-xs"
                                            >
                                                Muzakki
                                            </Label>
                                            <Input
                                                id="edit-customer"
                                                value={editForm.data.customer}
                                                onChange={(e) =>
                                                    editForm.setData(
                                                        'customer',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label
                                                htmlFor="edit-wa"
                                                className="text-xs"
                                            >
                                                WhatsApp
                                            </Label>
                                            <Input
                                                id="edit-wa"
                                                value={editForm.data.wa_number}
                                                onChange={(e) =>
                                                    editForm.setData(
                                                        'wa_number',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="space-y-1 sm:col-span-2">
                                            <Label
                                                htmlFor="edit-address"
                                                className="text-xs"
                                            >
                                                Alamat
                                            </Label>
                                            <Input
                                                id="edit-address"
                                                value={editForm.data.address}
                                                onChange={(e) =>
                                                    editForm.setData(
                                                        'address',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="space-y-1 sm:col-span-2">
                                            <Label
                                                htmlFor="edit-notes"
                                                className="text-xs"
                                            >
                                                Catatan
                                            </Label>
                                            <Input
                                                id="edit-notes"
                                                value={editForm.data.notes}
                                                onChange={(e) =>
                                                    editForm.setData(
                                                        'notes',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2.5">
                                        {editForm.data.items.map(
                                            (item, index) => (
                                                <TransactionItemCard
                                                    key={index}
                                                    item={item}
                                                    handleDelete={
                                                        handleDeleteEditItem
                                                    }
                                                />
                                            ),
                                        )}
                                        <TransactionItemDialog
                                            items={editForm.data.items}
                                            setItems={(items) =>
                                                editForm.setData('items', items)
                                            }
                                        />
                                    </div>

                                    <div className="flex justify-end gap-2 pt-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                editForm.reset();
                                                setEditing(false);
                                            }}
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={editForm.processing}
                                            className="gap-1.5"
                                        >
                                            <Save className="h-4 w-4" />
                                            Simpan
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        ) : (
                            <>
                                {/* Muzakki Info Grid */}
                                <div className="grid gap-3 rounded-2xl border border-border bg-card p-5 text-sm shadow-xs sm:grid-cols-2">
                                    <div className="flex items-center gap-2.5">
                                        <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        <span className="font-semibold">
                                            {registration.customer}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        <span className="font-mono">
                                            {registration.wa_number ?? '-'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        <span>
                                            {registration.address ?? '-'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        <span>
                                            {registration.family_count} jiwa ·{' '}
                                            {registration.rice_option_name ??
                                                '-'}
                                        </span>
                                    </div>
                                    {registration.notes && (
                                        <div className="rounded-xl bg-muted/50 px-3.5 py-2 text-xs sm:col-span-2">
                                            {registration.notes}
                                        </div>
                                    )}
                                </div>

                                {/* Items */}
                                <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-sm font-semibold">
                                            Item ({registration.items.length})
                                        </h2>
                                    </div>
                                    <div className="space-y-2.5">
                                        {registration.items.map(
                                            (item, index) => (
                                                <TransactionItemDetailCard
                                                    key={index}
                                                    item={item}
                                                />
                                            ),
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Right: Cashier Confirmation Panel */}
                    <div className="lg:col-span-4">
                        <div className="overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-xs">
                            <div className="bg-accent/55 px-5 py-4 tabular-nums">
                                <div className="text-xs font-semibold text-accent-foreground">
                                    Total Pembayaran
                                </div>
                                <div className="mt-1 text-2xl font-bold text-primary">
                                    {formatCurrency(moneyTotal)}
                                </div>
                                <div className="mt-1 flex flex-wrap gap-3 text-xs text-accent-foreground/80">
                                    {purchaseRiceTotal > 0 && (
                                        <span>
                                            Beli {purchaseRiceTotal} kg
                                        </span>
                                    )}
                                    {broughtRiceTotal > 0 && (
                                        <span>
                                            Bawa {broughtRiceTotal} kg
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="p-5">
                                {registration.can_convert ? (
                                    <form
                                        onSubmit={handleConvert}
                                        className="space-y-3.5"
                                    >
                                        <div className="space-y-1">
                                            <Label
                                                htmlFor="convert-date"
                                                className="text-xs"
                                            >
                                                Tanggal
                                            </Label>
                                            <DatePicker
                                                name="date"
                                                date={convertForm.data.date}
                                                setDate={(d) =>
                                                    convertForm.setData(
                                                        'date',
                                                        d,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label
                                                htmlFor="convert-officer"
                                                className="text-xs"
                                            >
                                                Petugas Amil
                                            </Label>
                                            <Input
                                                id="convert-officer"
                                                value={
                                                    convertForm.data
                                                        .officer_name
                                                }
                                                onChange={(e) =>
                                                    convertForm.setData(
                                                        'officer_name',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={
                                                convertForm.processing ||
                                                editing ||
                                                insufficientStock
                                            }
                                            className="h-auto min-h-11 w-full gap-2 px-4 py-2.5 text-center leading-snug font-semibold whitespace-normal"
                                        >
                                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                                            <span>
                                                {convertForm.processing
                                                    ? 'Mencatat...'
                                                    : 'Konfirmasi & Catat Transaksi'}
                                            </span>
                                        </Button>
                                    </form>
                                ) : (
                                    <div className="text-center text-xs font-medium text-muted-foreground">
                                        {registration.status === 'converted'
                                            ? 'Transaksi sudah tercatat'
                                            : `Dibatalkan${registration.cancellation_reason ? ` · ${registration.cancellation_reason}` : ''}`}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            Batalkan {registration.registration_code}?
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-1.5">
                        <Label htmlFor="cancel-reason" className="text-xs">
                            Alasan (Opsional)
                        </Label>
                        <Input
                            id="cancel-reason"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Alasan pembatalan"
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCancelDialogOpen(false)}
                        >
                            Tutup
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleCancel}
                            disabled={cancelling}
                        >
                            {cancelling ? 'Membatalkan...' : 'Batalkan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
