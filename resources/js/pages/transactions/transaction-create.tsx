import DatePicker from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { RICE_SALES_ID } from '@/lib/constant';
import { getEffectiveValues } from '@/lib/transaction-item-utils';
import TransactionItemDialog from '@/pages/transactions/transaction-item-dialog';
import { transactions } from '@/routes';
import { BreadcrumbItem, SharedData, TransactionItem } from '@/types';
import { format } from 'date-fns';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import TransactionItemCard from './forms/transaction-item-card';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Transaksi',
        href: transactions().url,
    },
    {
        title: 'Transaksi Baru',
        href: '/transactions/create',
    },
];

export default function TransactionCreate() {
    const { auth } = usePage<SharedData>().props;

    const { data, setData, post, processing, errors } = useForm({
        date: format(new Date(), 'yyyy-MM-dd'),
        customer: '',
        address: '',
        wa_number: '',
        officer_name: auth.user.name,
        items: [] as TransactionItem[],
    });

    const setItems = (items: TransactionItem[]) => {
        setData('items', items);
    };

    const normalizePhoneNumber = (phone: string): string => {
        if (!phone) return '';
        const digits = phone.replace(/\D/g, '');
        if (digits.startsWith('0')) {
            return '62' + digits.slice(1);
        } else if (!digits.startsWith('62')) {
            return '62' + digits;
        }
        return digits;
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post('/transactions/store');
    };

    const moneyTotal = data.items.reduce((total, item) => {
        console.log(typeof getEffectiveValues(item.detail).amount)
        return total + getEffectiveValues(item.detail).amount;
    }, 0);

    const riceTotal = data.items.reduce((total, item) => {
        if (item.item_type === RICE_SALES_ID) return total;
        return total + getEffectiveValues(item.detail).quantity;
    }, 0);

    const handleDeleteItem = (item: TransactionItem) => {
        const newItems = data.items.filter((i) => i !== item);
        setItems(newItems);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Transaksi Baru" />
            <div className="flex flex-1 flex-col overflow-x-auto rounded-xl">
                <Card className="mx-auto w-full">
                    <CardHeader className="w-full">
                        <CardTitle>Transaksi Baru</CardTitle>
                        <CardDescription>
                            Buat transaksi baru dengan mengisi formulir di bawah
                            ini.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-6">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="transaction_number">
                                        No. Transaksi
                                    </Label>
                                    <Input
                                        id="transaction_number"
                                        value="Auto Generated"
                                        disabled
                                        className="bg-gray-100 text-gray-500"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="date">
                                        Tanggal
                                        <span className="ml-1 text-red-500">
                                            *
                                        </span>
                                    </Label>
                                    <DatePicker name='date' date={data.date} setDate={(date) => setData('date', date)} />
                                    {errors.date && (
                                        <p className="text-sm text-red-500">
                                            {errors.date}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="customer">
                                        Muzakki
                                        <span className="ml-1 text-red-500">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        id="customer"
                                        value={data.customer}
                                        onChange={(e) =>
                                            setData('customer', e.target.value)
                                        }
                                        placeholder="Nama Muzakki"
                                        required
                                    />
                                    {errors.customer && (
                                        <p className="text-sm text-red-500">
                                            {errors.customer}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="address">Alamat</Label>
                                    <Input
                                        id="address"
                                        value={data.address}
                                        onChange={(e) =>
                                            setData('address', e.target.value)
                                        }
                                        placeholder="Alamat Lengkap"
                                    />
                                    {errors.address && (
                                        <p className="text-sm text-red-500">
                                            {errors.address}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="wa_number">Nomor WhatsApp</Label>
                                    <Input
                                        id="wa_number"
                                        value={data.wa_number}
                                        onChange={(e) =>
                                            setData('wa_number', e.target.value)
                                        }
                                        onBlur={(e) =>
                                            setData('wa_number', normalizePhoneNumber(e.target.value))
                                        }
                                        placeholder="08xxx / 628xxx / 8xxx"
                                    />
                                    {errors.wa_number && (
                                        <p className="text-sm text-red-500">
                                            {errors.wa_number}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="officer_name">
                                        Nama Petugas
                                    </Label>
                                    <Input
                                        id="officer_name"
                                        value={data.officer_name}
                                        onChange={(e) =>
                                            setData(
                                                'officer_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Nama Petugas"
                                        disabled
                                        required
                                    />
                                    {errors.officer_name && (
                                        <p className="text-sm text-red-500">
                                            {errors.officer_name}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                {data.items.map((item, index) => (
                                    <TransactionItemCard
                                        key={index}
                                        item={item}
                                        handleDelete={handleDeleteItem}
                                    />
                                ))}
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                {errors.items && (
                                    <p className="mx-auto text-sm text-red-500">
                                        {errors.items}
                                    </p>
                                )}
                                <TransactionItemDialog
                                    items={data.items}
                                    setItems={setItems}
                                />
                            </div>

                            <div
                                data-zaki-stop="transaction-totals"
                                className="mt-6 mr-0 ml-auto w-full rounded-xl border bg-muted/40 p-4 md:w-1/2 lg:w-1/3"
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-muted-foreground">
                                        Ringkasan Transaksi
                                    </h3>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">
                                            Total Uang
                                        </span>
                                        <span className="text-base font-semibold">
                                            Rp{' '}
                                            {moneyTotal.toLocaleString('id-ID')}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">
                                            Total Beras
                                        </span>
                                        <span className="text-base font-semibold">
                                            {riceTotal} kg
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-4">
                                <Link href={transactions().url}>
                                    <Button variant="outline" type="button">
                                        Batal
                                    </Button>
                                </Link>
                                <Button type="submit" disabled={processing}>
                                    Simpan Transaksi
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
