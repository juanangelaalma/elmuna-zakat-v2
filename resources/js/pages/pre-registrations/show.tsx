import DatePicker from '@/components/date-picker';
import { PreRegistrationStatusBadge } from '@/components/pre-registrations/status-badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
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

                {/* Top Header Bar */}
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
                            <p className="text-sm text-muted-foreground">
                                {registration.customer} •{' '}
                                {registration.family_count} jiwa
                            </p>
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
                                {verifying
                                    ? 'Memverifikasi...'
                                    : 'Verifikasi Data'}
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
                                Sesuaikan Data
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

                {/* Converted Notice */}
                {registration.converted_transaction_id && (
                    <Card className="border-emerald-300 bg-emerald-50/70 dark:border-emerald-800/70 dark:bg-emerald-950/30">
                        <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                                    <CheckCircle2 className="h-5 w-5" />
                                    Sudah Dikonfirmasi Menjadi Transaksi Resmi
                                </div>
                                <p className="text-sm text-emerald-900/80 dark:text-emerald-200/80">
                                    Nomor Transaksi:{' '}
                                    <strong className="font-mono">
                                        {
                                            registration.converted_transaction_number
                                        }
                                    </strong>{' '}
                                    • Dikonfirmasi oleh{' '}
                                    {registration.converted_by_name ?? 'Amil'}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Link
                                    href={`/transactions/${registration.converted_transaction_id}`}
                                >
                                    <Button variant="outline" className="gap-1.5">
                                        Detail Transaksi
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </Button>
                                </Link>
                                <a
                                    href={`/transactions/${registration.converted_transaction_id}/receipt/view`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <Button className="gap-1.5 bg-emerald-700 text-white hover:bg-emerald-800">
                                        <FileText className="h-4 w-4" />
                                        Nota Digital (PDF)
                                    </Button>
                                </a>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Insufficient Stock Warning */}
                {insufficientStock && (
                    <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                        <div>
                            <div className="font-semibold">
                                Stok Beras Masjid Tidak Mencukupi
                            </div>
                            <p className="text-xs opacity-90">
                                Pra-pendaftaran membutuhkan{' '}
                                <strong>{purchaseRiceTotal} kg</strong> beras
                                penjualan, sementara total stok tersedia saat
                                ini{' '}
                                <strong>
                                    {formatNumber(availableStock)} kg
                                </strong>
                                . Tambahkan pembelian beras terlebih dahulu atau
                                sesuaikan item sebelum konfirmasi pembayaran.
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Left: Muzakki Info + Items (or Inline Edit Form) */}
                    <div className="space-y-6 lg:col-span-8">
                        {editing ? (
                            <Card>
                                <CardHeader>
                                    <CardTitle>
                                        Sesuaikan Data Pra-Pendaftaran
                                    </CardTitle>
                                    <CardDescription>
                                        Perubahan ini hanya memperbarui
                                        pra-pendaftaran sebelum dikonfirmasi
                                        menjadi transaksi.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        onSubmit={handleSaveEdit}
                                        className="space-y-5"
                                    >
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="edit-customer">
                                                    Muzakki
                                                </Label>
                                                <Input
                                                    id="edit-customer"
                                                    value={
                                                        editForm.data.customer
                                                    }
                                                    onChange={(e) =>
                                                        editForm.setData(
                                                            'customer',
                                                            e.target.value,
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label htmlFor="edit-wa">
                                                    Nomor WhatsApp
                                                </Label>
                                                <Input
                                                    id="edit-wa"
                                                    value={
                                                        editForm.data.wa_number
                                                    }
                                                    onChange={(e) =>
                                                        editForm.setData(
                                                            'wa_number',
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-1.5 sm:col-span-2">
                                                <Label htmlFor="edit-address">
                                                    Alamat
                                                </Label>
                                                <Input
                                                    id="edit-address"
                                                    value={
                                                        editForm.data.address
                                                    }
                                                    onChange={(e) =>
                                                        editForm.setData(
                                                            'address',
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-1.5 sm:col-span-2">
                                                <Label htmlFor="edit-notes">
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

                                        <div className="space-y-3">
                                            <Label>Item Zakat</Label>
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
                                                    editForm.setData(
                                                        'items',
                                                        items,
                                                    )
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
                                                Simpan Perubahan
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        ) : (
                            <>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Informasi Muzakki</CardTitle>
                                    </CardHeader>
                                    <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                                        <div className="flex items-start gap-2.5">
                                            <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                                            <div>
                                                <div className="text-xs text-muted-foreground">
                                                    Nama Muzakki / Perwakilan
                                                </div>
                                                <div className="font-semibold">
                                                    {registration.customer}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2.5">
                                            <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                                            <div>
                                                <div className="text-xs text-muted-foreground">
                                                    WhatsApp
                                                </div>
                                                <div className="font-mono font-medium">
                                                    {registration.wa_number ??
                                                        '-'}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2.5">
                                            <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                                            <div>
                                                <div className="text-xs text-muted-foreground">
                                                    Alamat
                                                </div>
                                                <div className="font-medium">
                                                    {registration.address ??
                                                        '-'}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2.5">
                                            <Users className="mt-0.5 h-4 w-4 text-muted-foreground" />
                                            <div>
                                                <div className="text-xs text-muted-foreground">
                                                    Keluarga &amp; Opsi Beras
                                                </div>
                                                <div className="font-medium">
                                                    {registration.family_count}{' '}
                                                    jiwa •{' '}
                                                    {registration.rice_option_name ??
                                                        '-'}
                                                </div>
                                            </div>
                                        </div>
                                        {registration.notes && (
                                            <div className="rounded-xl bg-muted/50 p-3 sm:col-span-2">
                                                <span className="text-xs font-semibold text-muted-foreground">
                                                    Catatan Muzakki:
                                                </span>{' '}
                                                <span>
                                                    {registration.notes}
                                                </span>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle>
                                            Rincian Item Zakat (
                                            {registration.items.length})
                                        </CardTitle>
                                        <CardDescription>
                                            Seluruh item di bawah akan otomatis
                                            disalin ke transaksi tanpa perlu
                                            input ulang.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        {registration.items.map(
                                            (item, index) => (
                                                <TransactionItemDetailCard
                                                    key={index}
                                                    item={item}
                                                />
                                            ),
                                        )}
                                    </CardContent>
                                </Card>
                            </>
                        )}
                    </div>

                    {/* Right: Payment Confirmation & Conversion Card */}
                    <div className="space-y-6 lg:col-span-4">
                        <Card className="border-primary/25">
                            <CardHeader>
                                <CardTitle>Ringkasan &amp; Konfirmasi</CardTitle>
                                <CardDescription>
                                    Transaksi resmi &amp; pengurangan stok beras
                                    hanya terjadi setelah pembayaran
                                    dikonfirmasi.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2 rounded-xl bg-muted/50 p-4 text-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Total Uang Diterima
                                        </span>
                                        <span className="text-lg font-bold text-primary">
                                            {formatCurrency(moneyTotal)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Total Beras Dibawa
                                        </span>
                                        <span className="font-semibold">
                                            {broughtRiceTotal} kg
                                        </span>
                                    </div>
                                    {purchaseRiceTotal > 0 && (
                                        <div className="flex items-center justify-between border-t border-border pt-2">
                                            <span className="text-muted-foreground">
                                                Alokasi Beras Masjid
                                            </span>
                                            <span className="font-semibold">
                                                {purchaseRiceTotal} kg
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {registration.can_convert ? (
                                    <form
                                        onSubmit={handleConvert}
                                        className="space-y-4 border-t border-border pt-4"
                                    >
                                        <div className="space-y-1.5">
                                            <Label htmlFor="convert-date">
                                                Tanggal Transaksi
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
                                        <div className="space-y-1.5">
                                            <Label htmlFor="convert-officer">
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
                                                    ? 'Mencatat Transaksi...'
                                                    : 'Konfirmasi & Catat Transaksi'}
                                            </span>
                                        </Button>

                                        <p className="text-xs text-muted-foreground">
                                            Otomatis menerbitkan nomor nota UPZ,
                                            mengalokasikan stok beras (jika
                                            beli), membuat nota PDF, dan
                                            mengirim notifikasi WhatsApp.
                                        </p>
                                    </form>
                                ) : (
                                    <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
                                        {registration.status === 'converted'
                                            ? 'Pra-pendaftaran ini sudah dikonfirmasi menjadi transaksi dan terkunci untuk mencegah duplikasi.'
                                            : `Pra-pendaftaran ini telah dibatalkan${registration.cancellation_reason ? ` (${registration.cancellation_reason})` : ''}.`}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Cancel Confirmation Dialog */}
            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Batalkan Pra-Pendaftaran?</DialogTitle>
                        <DialogDescription>
                            Pra-pendaftaran{' '}
                            <strong className="font-mono">
                                {registration.registration_code}
                            </strong>{' '}
                            akan ditandai sebagai dibatalkan dan tidak dapat
                            dikonfirmasi menjadi transaksi.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-1.5">
                        <Label htmlFor="cancel-reason">
                            Alasan Pembatalan (Opsional)
                        </Label>
                        <Input
                            id="cancel-reason"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Contoh: Muzakki mendaftar ulang / batal datang"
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
                            {cancelling
                                ? 'Membatalkan...'
                                : 'Ya, Batalkan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
