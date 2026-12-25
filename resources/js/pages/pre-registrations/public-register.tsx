import AppLogo from '@/components/app-logo';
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
import {
    FIDYAH_ID,
    INFAQ_ID,
    RICE_SALES_ID,
    ZAKAT_MALL_ID,
    ZAKAT_RICE_ID,
} from '@/lib/constant';
import { formatCurrency } from '@/lib/utils';
import {
    PreRegistrationCalculatorConfig,
    RiceOption,
    SharedData,
} from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Calculator,
    CheckCircle2,
    Heart,
    Info,
    Minus,
    Package,
    Plus,
    QrCode,
    Search,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Trash2,
    Users,
    Utensils,
    Wallet,
    Wheat,
} from 'lucide-react';
import { FormEventHandler, useMemo, useState } from 'react';

interface AdditionalItemDraft {
    id: string;
    item_type: typeof INFAQ_ID | typeof FIDYAH_ID | typeof ZAKAT_MALL_ID;
    customer: string;
    detail: {
        donation_type?: 'money' | 'rice';
        fidyah_type?: 'money' | 'rice';
        day_count?: number;
        amount?: number | null;
        quantity?: number | null;
    };
}

interface RegisterFormData {
    customer: string;
    address: string;
    wa_number: string;
    family_count: number;
    family_members: string[];
    fitrah_method: 'RICE_SALES' | 'RICE';
    rice_item_id: number | '';
    notes: string;
    additional_items: Array<{
        customer: string;
        item_type: string;
        detail: Record<string, string | number | null | undefined>;
    }>;
}

export default function PublicRegister() {
    const { calculator, auth } = usePage<
        SharedData & { calculator: PreRegistrationCalculatorConfig }
    >().props;

    const firstRiceOption: RiceOption | undefined = calculator.rice_options[0];

    const [additionalItems, setAdditionalItems] = useState<
        AdditionalItemDraft[]
    >([]);
    const [headNameEditedFirstMember, setHeadNameEditedFirstMember] =
        useState(false);

    const { data, setData, post, processing, errors, transform } =
        useForm<RegisterFormData>({
            customer: '',
            address: '',
            wa_number: '',
            family_count: 1,
            family_members: [''],
            fitrah_method: RICE_SALES_ID,
            rice_item_id: firstRiceOption ? firstRiceOption.rice_item_id : '',
            notes: '',
            additional_items: [],
        });

    const selectedRiceOption = useMemo(() => {
        if (data.fitrah_method !== RICE_SALES_ID) return null;
        return (
            calculator.rice_options.find(
                (opt) => opt.rice_item_id === data.rice_item_id,
            ) ?? null
        );
    }, [calculator.rice_options, data.fitrah_method, data.rice_item_id]);

    const perPersonKg =
        data.fitrah_method === RICE_SALES_ID
            ? (selectedRiceOption?.kg_per_person ??
              calculator.defaults.rice_sales_quantity)
            : calculator.defaults.rice_quantity;

    const perPersonPrice =
        data.fitrah_method === RICE_SALES_ID
            ? (selectedRiceOption?.price_per_person ??
              calculator.defaults.rice_sales_amount)
            : 0;

    const fitrahTotalKg = Number((data.family_count * perPersonKg).toFixed(2));
    const fitrahTotalMoney = data.family_count * perPersonPrice;

    const extraTotals = useMemo(() => {
        let money = 0;
        let rice = 0;
        for (const item of additionalItems) {
            if (item.item_type === INFAQ_ID) {
                if (item.detail.donation_type === 'rice') {
                    rice += Number(item.detail.quantity || 0);
                } else {
                    money += Number(item.detail.amount || 0);
                }
            } else if (item.item_type === FIDYAH_ID) {
                const days = Math.max(1, Number(item.detail.day_count || 1));
                if (item.detail.fidyah_type === 'rice') {
                    rice += Number(item.detail.quantity || 0) * days;
                } else {
                    money += Number(item.detail.amount || 0) * days;
                }
            } else if (item.item_type === ZAKAT_MALL_ID) {
                money += Number(item.detail.amount || 0);
            }
        }
        return { money, rice: Number(rice.toFixed(2)) };
    }, [additionalItems]);

    const totalEstimatedMoney = fitrahTotalMoney + extraTotals.money;
    const totalBroughtRiceKg =
        (data.fitrah_method === ZAKAT_RICE_ID ? fitrahTotalKg : 0) +
        extraTotals.rice;
    const totalPurchaseRiceKg =
        data.fitrah_method === RICE_SALES_ID ? fitrahTotalKg : 0;

    const stockWarning =
        selectedRiceOption &&
        totalPurchaseRiceKg > selectedRiceOption.available_kg;

    const updateFamilyCount = (nextCount: number) => {
        const clamped = Math.max(1, Math.min(25, nextCount));
        const nextMembers = Array.from({ length: clamped }, (_, idx) => {
            if (idx < data.family_members.length) {
                return data.family_members[idx];
            }
            return '';
        });
        setData((prev) => ({
            ...prev,
            family_count: clamped,
            family_members: nextMembers,
        }));
    };

    const handleCustomerChange = (value: string) => {
        setData((prev) => {
            const members = [...prev.family_members];
            if (!headNameEditedFirstMember) {
                members[0] = value;
            }
            return {
                ...prev,
                customer: value,
                family_members: members,
            };
        });
    };

    const handleMemberChange = (index: number, value: string) => {
        if (index === 0) {
            setHeadNameEditedFirstMember(true);
        }
        const members = [...data.family_members];
        members[index] = value;
        setData('family_members', members);
    };

    const addExtraItem = (
        type: typeof INFAQ_ID | typeof FIDYAH_ID | typeof ZAKAT_MALL_ID,
    ) => {
        const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        if (type === INFAQ_ID) {
            setAdditionalItems((prev) => [
                ...prev,
                {
                    id,
                    item_type: INFAQ_ID,
                    customer: data.customer,
                    detail: {
                        donation_type: 'money',
                        amount: 50000,
                        quantity: null,
                    },
                },
            ]);
        } else if (type === FIDYAH_ID) {
            setAdditionalItems((prev) => [
                ...prev,
                {
                    id,
                    item_type: FIDYAH_ID,
                    customer: data.customer,
                    detail: {
                        fidyah_type: 'money',
                        day_count: 1,
                        amount: calculator.defaults.fidyah_amount,
                        quantity: null,
                    },
                },
            ]);
        } else {
            setAdditionalItems((prev) => [
                ...prev,
                {
                    id,
                    item_type: ZAKAT_MALL_ID,
                    customer: data.customer,
                    detail: { amount: 250000 },
                },
            ]);
        }
    };

    const updateExtraItem = (
        id: string,
        updater: (item: AdditionalItemDraft) => AdditionalItemDraft,
    ) => {
        setAdditionalItems((prev) =>
            prev.map((item) => (item.id === id ? updater(item) : item)),
        );
    };

    const removeExtraItem = (id: string) => {
        setAdditionalItems((prev) => prev.filter((item) => item.id !== id));
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            rice_item_id:
                formData.fitrah_method === RICE_SALES_ID &&
                formData.rice_item_id !== ''
                    ? Number(formData.rice_item_id)
                    : null,
            additional_items: additionalItems.map((item) => ({
                customer: item.customer.trim() || formData.customer.trim(),
                item_type: item.item_type,
                detail: item.detail,
            })),
        }));
        post('/daftar-zakat');
    };

    return (
        <>
            <Head title="Pra-Pendaftaran Zakat Ramadan 1448 H" />
            <div className="public-zakat min-h-screen bg-background text-foreground">
                <div className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(247,107,19,0.14),transparent_70%)]" />

                {/* Public Top Bar */}
                <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
                    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
                        <Link href="/" className="flex items-center gap-2">
                            <AppLogo />
                        </Link>
                        <div className="flex items-center gap-2 sm:gap-3">
                            <Link href="/daftar-zakat/cek-status">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-1.5 rounded-xl"
                                >
                                    <Search className="h-4 w-4" />
                                    <span className="hidden sm:inline">
                                        Cek Status
                                    </span>
                                    <span className="sm:hidden">Status</span>
                                </Button>
                            </Link>
                            <Link href="/zakat-live">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-xl text-muted-foreground hover:text-foreground"
                                >
                                    Zakat Live
                                </Button>
                            </Link>
                            {auth.user && (
                                <Link href="/pre-registrations">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        className="rounded-xl"
                                    >
                                        Panel Amil
                                    </Button>
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
                    {/* Hero Intro */}
                    <div className="mb-8 max-w-3xl space-y-3">
                        <div className="inline-flex items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-foreground">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Ramadan 1448 H • Masjid Al Munawwar</span>
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                            Pra-Pendaftaran &amp; Kalkulator Zakat Fitrah
                        </h1>
                        <p className="text-base text-muted-foreground">
                            Hitung zakat keluarga Anda dari rumah tanpa perlu
                            membuat akun. Dapatkan kode &amp; QR untuk
                            mempercepat pelayanan di meja Amil Masjid Al
                            Munawwar.
                        </p>
                    </div>

                    <form
                        onSubmit={submit}
                        className="grid items-start gap-6 lg:grid-cols-12"
                    >
                        {/* Left Column: Calculator + Optional Items + Muzakki Form */}
                        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
                            {/* Step 1: Zakat Fitrah Calculator */}
                            <Card className="rounded-2xl border-border shadow-xs">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                                            1
                                        </span>
                                        <Calculator className="h-5 w-5 text-primary" />
                                        Kalkulator Zakat Fitrah
                                    </CardTitle>
                                    <CardDescription>
                                        Pilih metode penunaian zakat fitrah,
                                        jenis beras yang tersedia, dan jumlah
                                        anggota keluarga.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* Fitrah Method Toggle */}
                                    <div className="space-y-2.5">
                                        <Label>Metode Zakat Fitrah</Label>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        'fitrah_method',
                                                        RICE_SALES_ID,
                                                    )
                                                }
                                                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                                                    data.fitrah_method ===
                                                    RICE_SALES_ID
                                                        ? 'border-primary bg-accent/60 shadow-xs'
                                                        : 'border-border bg-card hover:border-primary/40'
                                                }`}
                                            >
                                                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                    <ShoppingBag className="h-5 w-5" />
                                                </div>
                                                <div className="space-y-0.5">
                                                    <div className="font-semibold">
                                                        Beli Beras di Masjid
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        Bayar tunai di meja
                                                        Amil, beras zakat
                                                        disiapkan dari stok
                                                        masjid.
                                                    </p>
                                                </div>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        'fitrah_method',
                                                        ZAKAT_RICE_ID,
                                                    )
                                                }
                                                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                                                    data.fitrah_method ===
                                                    ZAKAT_RICE_ID
                                                        ? 'border-primary bg-accent/60 shadow-xs'
                                                        : 'border-border bg-card hover:border-primary/40'
                                                }`}
                                            >
                                                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                    <Wheat className="h-5 w-5" />
                                                </div>
                                                <div className="space-y-0.5">
                                                    <div className="font-semibold">
                                                        Bawa Beras Sendiri
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        Menyerahkan beras
                                                        sebesar{' '}
                                                        {
                                                            calculator.defaults
                                                                .rice_quantity
                                                        }{' '}
                                                        {
                                                            calculator.defaults
                                                                .unit
                                                        }
                                                        /jiwa langsung ke
                                                        masjid.
                                                    </p>
                                                </div>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Rice Options (when buying rice) */}
                                    {data.fitrah_method === RICE_SALES_ID && (
                                        <div className="space-y-2.5">
                                            <div className="flex items-center justify-between">
                                                <Label>
                                                    Pilihan Beras Tersedia di
                                                    Masjid
                                                </Label>
                                                {calculator.total_visible_stock_kg >
                                                    0 && (
                                                    <span className="text-xs font-medium text-muted-foreground">
                                                        Stok publik:{' '}
                                                        {
                                                            calculator.total_visible_stock_kg
                                                        }{' '}
                                                        kg
                                                    </span>
                                                )}
                                            </div>

                                            {calculator.rice_options.length >
                                            0 ? (
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    {calculator.rice_options.map(
                                                        (option) => {
                                                            const isSelected =
                                                                data.rice_item_id ===
                                                                option.rice_item_id;
                                                            return (
                                                                <button
                                                                    key={
                                                                        option.rice_item_id
                                                                    }
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setData(
                                                                            'rice_item_id',
                                                                            option.rice_item_id,
                                                                        )
                                                                    }
                                                                    className={`rounded-xl border-2 p-3.5 text-left transition-all ${
                                                                        isSelected
                                                                            ? 'border-primary bg-accent/50'
                                                                            : 'border-border bg-card hover:border-primary/40'
                                                                    }`}
                                                                >
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <div className="font-semibold">
                                                                            {
                                                                                option.name
                                                                            }
                                                                        </div>
                                                                        {isSelected && (
                                                                            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                                                                        )}
                                                                    </div>
                                                                    <div className="mt-1.5 text-lg font-bold text-primary">
                                                                        {formatCurrency(
                                                                            option.price_per_person,
                                                                        )}
                                                                        <span className="text-xs font-normal text-muted-foreground">
                                                                            {' '}
                                                                            /
                                                                            jiwa
                                                                            (
                                                                            {
                                                                                option.kg_per_person
                                                                            }{' '}
                                                                            {
                                                                                option.unit
                                                                            }
                                                                            )
                                                                        </span>
                                                                    </div>
                                                                    <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                                                                        <span>
                                                                            {formatCurrency(
                                                                                option.price_per_kg,
                                                                            )}
                                                                            /
                                                                            {
                                                                                option.unit
                                                                            }
                                                                        </span>
                                                                        <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
                                                                            Tersedia{' '}
                                                                            {
                                                                                option.available_kg
                                                                            }{' '}
                                                                            {
                                                                                option.unit
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                </button>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="rounded-xl border border-border bg-muted/40 p-4">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div>
                                                            <p className="font-semibold">
                                                                Paket Beras
                                                                Standar Masjid
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                Takaran{' '}
                                                                {
                                                                    calculator
                                                                        .defaults
                                                                        .rice_sales_quantity
                                                                }{' '}
                                                                {
                                                                    calculator
                                                                        .defaults
                                                                        .unit
                                                                }{' '}
                                                                per jiwa (sesuai
                                                                ketetapan UPZ
                                                                masjid).
                                                            </p>
                                                        </div>
                                                        <div className="text-right font-bold text-primary">
                                                            {formatCurrency(
                                                                calculator
                                                                    .defaults
                                                                    .rice_sales_amount,
                                                            )}
                                                            <div className="text-xs font-normal text-muted-foreground">
                                                                / jiwa
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {stockWarning && (
                                                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                                                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                                                    <span>
                                                        Kebutuhan{' '}
                                                        <strong>
                                                            {
                                                                totalPurchaseRiceKg
                                                            }{' '}
                                                            kg
                                                        </strong>{' '}
                                                        melebihi stok publik
                                                        saat ini (
                                                        {
                                                            selectedRiceOption?.available_kg
                                                        }{' '}
                                                        kg). Anda tetap bisa
                                                        pra-daftar; amil akan
                                                        mengonfirmasi
                                                        ketersediaan saat
                                                        kedatangan.
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Family Size Stepper */}
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <Label
                                                    htmlFor="family_count"
                                                    className="flex items-center gap-1.5"
                                                >
                                                    <Users className="h-4 w-4 text-primary" />
                                                    Jumlah Jiwa (Anggota
                                                    Keluarga)
                                                </Label>
                                                <p className="text-xs text-muted-foreground">
                                                    Termasuk kepala keluarga dan
                                                    tanggungan yang dizakati.
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() =>
                                                        updateFamilyCount(
                                                            data.family_count -
                                                                1,
                                                        )
                                                    }
                                                    disabled={
                                                        data.family_count <= 1
                                                    }
                                                    aria-label="Kurangi jumlah jiwa"
                                                >
                                                    <Minus className="h-4 w-4" />
                                                </Button>
                                                <Input
                                                    id="family_count"
                                                    type="number"
                                                    min={1}
                                                    max={25}
                                                    value={data.family_count}
                                                    onChange={(e) =>
                                                        updateFamilyCount(
                                                            Number(
                                                                e.target.value,
                                                            ) || 1,
                                                        )
                                                    }
                                                    className="w-20 text-center text-base font-bold"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() =>
                                                        updateFamilyCount(
                                                            data.family_count +
                                                                1,
                                                        )
                                                    }
                                                    disabled={
                                                        data.family_count >= 25
                                                    }
                                                    aria-label="Tambah jumlah jiwa"
                                                >
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Quick Calculation Strip */}
                                        <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/60 p-3.5 text-sm">
                                            <div>
                                                <div className="text-xs text-muted-foreground">
                                                    Total Takaran Beras
                                                </div>
                                                <div className="font-bold">
                                                    {fitrahTotalKg}{' '}
                                                    {calculator.defaults.unit}
                                                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                                                        ({data.family_count} ×{' '}
                                                        {perPersonKg} kg)
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs text-muted-foreground">
                                                    Estimasi Zakat Fitrah
                                                </div>
                                                <div className="font-bold text-primary">
                                                    {data.fitrah_method ===
                                                    RICE_SALES_ID
                                                        ? formatCurrency(
                                                              fitrahTotalMoney,
                                                          )
                                                        : 'Beras Fisik'}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Family Member Names */}
                                        <div className="space-y-2 pt-1">
                                            <Label className="text-xs font-medium text-muted-foreground">
                                                Daftar Nama Muzakki (Opsional —
                                                mempercepat pencatatan nota)
                                            </Label>
                                            <div className="grid gap-2.5 sm:grid-cols-2">
                                                {data.family_members.map(
                                                    (memberName, index) => (
                                                        <Input
                                                            key={index}
                                                            value={memberName}
                                                            onChange={(e) =>
                                                                handleMemberChange(
                                                                    index,
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder={
                                                                index === 0
                                                                    ? 'Nama Muzakki 1 (Kepala Keluarga)'
                                                                    : `Nama Anggota Keluarga ${index + 1}`
                                                            }
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Step 2: Optional Additional Items */}
                            <Card className="rounded-2xl border-border shadow-xs">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-xs font-bold text-accent-foreground">
                                            2
                                        </span>
                                        Tambahan Zakat / Infaq (Opsional)
                                    </CardTitle>
                                    <CardDescription>
                                        Sekalian mencatat Infaq/Sedekah, Fidyah,
                                        atau Zakat Mal dalam satu kunjungan.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                addExtraItem(INFAQ_ID)
                                            }
                                            className="gap-1.5 rounded-xl"
                                        >
                                            <Heart className="h-4 w-4 text-primary" />
                                            + Infaq / Sedekah
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                addExtraItem(FIDYAH_ID)
                                            }
                                            className="gap-1.5 rounded-xl"
                                        >
                                            <Utensils className="h-4 w-4 text-primary" />
                                            + Fidyah
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                addExtraItem(ZAKAT_MALL_ID)
                                            }
                                            className="gap-1.5 rounded-xl"
                                        >
                                            <Wallet className="h-4 w-4 text-primary" />
                                            + Zakat Mal
                                        </Button>
                                    </div>

                                    {additionalItems.length > 0 && (
                                        <div className="space-y-3">
                                            {additionalItems.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="space-y-3 rounded-xl border border-border bg-muted/30 p-4"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-sm font-semibold">
                                                            {item.item_type ===
                                                            INFAQ_ID
                                                                ? 'Infaq / Sedekah'
                                                                : item.item_type ===
                                                                    FIDYAH_ID
                                                                  ? 'Fidyah'
                                                                  : 'Zakat Mal'}
                                                        </span>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() =>
                                                                removeExtraItem(
                                                                    item.id,
                                                                )
                                                            }
                                                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>

                                                    <div className="grid gap-3 sm:grid-cols-2">
                                                        <div className="space-y-1">
                                                            <Label className="text-xs">
                                                                Atas Nama
                                                            </Label>
                                                            <Input
                                                                value={
                                                                    item.customer
                                                                }
                                                                onChange={(e) =>
                                                                    updateExtraItem(
                                                                        item.id,
                                                                        (
                                                                            cur,
                                                                        ) => ({
                                                                            ...cur,
                                                                            customer:
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                        }),
                                                                    )
                                                                }
                                                                placeholder={
                                                                    data.customer ||
                                                                    'Nama Muzakki'
                                                                }
                                                            />
                                                        </div>

                                                        {item.item_type ===
                                                            ZAKAT_MALL_ID && (
                                                            <div className="space-y-1">
                                                                <Label className="text-xs">
                                                                    Nominal (Rp)
                                                                </Label>
                                                                <Input
                                                                    type="number"
                                                                    min={1000}
                                                                    step={1000}
                                                                    value={
                                                                        item
                                                                            .detail
                                                                            .amount ??
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        updateExtraItem(
                                                                            item.id,
                                                                            (
                                                                                cur,
                                                                            ) => ({
                                                                                ...cur,
                                                                                detail: {
                                                                                    ...cur.detail,
                                                                                    amount: Number(
                                                                                        e
                                                                                            .target
                                                                                            .value,
                                                                                    ),
                                                                                },
                                                                            }),
                                                                        )
                                                                    }
                                                                />
                                                            </div>
                                                        )}

                                                        {item.item_type ===
                                                            INFAQ_ID && (
                                                            <div className="space-y-1">
                                                                <Label className="text-xs">
                                                                    Nominal
                                                                    Infaq (Rp)
                                                                </Label>
                                                                <Input
                                                                    type="number"
                                                                    min={1000}
                                                                    step={1000}
                                                                    value={
                                                                        item
                                                                            .detail
                                                                            .amount ??
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        updateExtraItem(
                                                                            item.id,
                                                                            (
                                                                                cur,
                                                                            ) => ({
                                                                                ...cur,
                                                                                detail: {
                                                                                    ...cur.detail,
                                                                                    donation_type:
                                                                                        'money',
                                                                                    amount: Number(
                                                                                        e
                                                                                            .target
                                                                                            .value,
                                                                                    ),
                                                                                    quantity:
                                                                                        null,
                                                                                },
                                                                            }),
                                                                        )
                                                                    }
                                                                />
                                                            </div>
                                                        )}

                                                        {item.item_type ===
                                                            FIDYAH_ID && (
                                                            <>
                                                                <div className="space-y-1">
                                                                    <Label className="text-xs">
                                                                        Jumlah
                                                                        Hari
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        min={1}
                                                                        max={365}
                                                                        value={
                                                                            item
                                                                                .detail
                                                                                .day_count ??
                                                                            1
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            updateExtraItem(
                                                                                item.id,
                                                                                (
                                                                                    cur,
                                                                                ) => ({
                                                                                    ...cur,
                                                                                    detail: {
                                                                                        ...cur.detail,
                                                                                        day_count:
                                                                                            Math.max(
                                                                                                1,
                                                                                                Number(
                                                                                                    e
                                                                                                        .target
                                                                                                        .value,
                                                                                                ) ||
                                                                                                    1,
                                                                                            ),
                                                                                    },
                                                                                }),
                                                                            )
                                                                        }
                                                                    />
                                                                </div>
                                                                <div className="space-y-1 sm:col-span-2">
                                                                    <Label className="text-xs">
                                                                        Nominal
                                                                        per Hari
                                                                        (Rp) —
                                                                        Total:{' '}
                                                                        {formatCurrency(
                                                                            Number(
                                                                                item
                                                                                    .detail
                                                                                    .amount ||
                                                                                    0,
                                                                            ) *
                                                                                Math.max(
                                                                                    1,
                                                                                    Number(
                                                                                        item
                                                                                            .detail
                                                                                            .day_count ||
                                                                                            1,
                                                                                    ),
                                                                                ),
                                                                        )}
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        min={1000}
                                                                        step={1000}
                                                                        value={
                                                                            item
                                                                                .detail
                                                                                .amount ??
                                                                            ''
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            updateExtraItem(
                                                                                item.id,
                                                                                (
                                                                                    cur,
                                                                                ) => ({
                                                                                    ...cur,
                                                                                    detail: {
                                                                                        ...cur.detail,
                                                                                        fidyah_type:
                                                                                            'money',
                                                                                        amount: Number(
                                                                                            e
                                                                                                .target
                                                                                                .value,
                                                                                        ),
                                                                                        quantity:
                                                                                            null,
                                                                                    },
                                                                                }),
                                                                            )
                                                                        }
                                                                    />
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Step 3: Guest Muzakki Identity */}
                            <Card className="rounded-2xl border-border shadow-xs">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                                            3
                                        </span>
                                        Data Muzakki (Tanpa Akun)
                                    </CardTitle>
                                    <CardDescription>
                                        Data pribadi Anda hanya dapat diakses
                                        oleh Amil Masjid Al Munawwar dan
                                        dilindungi saat pelacakan status.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="customer">
                                                Nama Lengkap / Kepala Keluarga{' '}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="customer"
                                                value={data.customer}
                                                onChange={(e) =>
                                                    handleCustomerChange(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: Ahmad Fauzi"
                                                required
                                            />
                                            {errors.customer && (
                                                <p className="text-xs text-destructive">
                                                    {errors.customer}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="wa_number">
                                                Nomor WhatsApp (untuk Nota
                                                Digital)
                                            </Label>
                                            <Input
                                                id="wa_number"
                                                value={data.wa_number}
                                                onChange={(e) =>
                                                    setData(
                                                        'wa_number',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="0812xxxxxxxx"
                                                inputMode="tel"
                                            />
                                            <p className="text-[11px] text-muted-foreground">
                                                Digunakan untuk mengirim nota
                                                digital setelah pembayaran &amp;
                                                verifikasi cek status.
                                            </p>
                                            {errors.wa_number && (
                                                <p className="text-xs text-destructive">
                                                    {errors.wa_number}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5 sm:col-span-2">
                                            <Label htmlFor="address">
                                                Alamat Singkat (RT/RW /
                                                Lingkungan)
                                            </Label>
                                            <Input
                                                id="address"
                                                value={data.address}
                                                onChange={(e) =>
                                                    setData(
                                                        'address',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: RT 03 / RW 05, Jl. Melati"
                                            />
                                            {errors.address && (
                                                <p className="text-xs text-destructive">
                                                    {errors.address}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5 sm:col-span-2">
                                            <Label htmlFor="notes">
                                                Catatan untuk Amil (Opsional)
                                            </Label>
                                            <Input
                                                id="notes"
                                                value={data.notes}
                                                onChange={(e) =>
                                                    setData(
                                                        'notes',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Misal: Rencana datang ba'da Ashar"
                                            />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Right Column: Sticky Calculation Summary */}
                        <div className="lg:sticky lg:top-20 lg:col-span-5 xl:col-span-4">
                            <Card className="rounded-2xl border-primary/25 bg-card shadow-sm">
                                <CardHeader className="border-b border-border/70 pb-4">
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <QrCode className="h-5 w-5 text-primary" />
                                        Ringkasan Pra-Pendaftaran
                                    </CardTitle>
                                    <CardDescription>
                                        Estimasi pembayaran yang akan
                                        dikonfirmasi di meja Amil.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 pt-5">
                                    <div className="space-y-2.5 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Zakat Fitrah (
                                                {data.family_count} jiwa)
                                            </span>
                                            <span className="font-semibold">
                                                {data.fitrah_method ===
                                                RICE_SALES_ID
                                                    ? formatCurrency(
                                                          fitrahTotalMoney,
                                                      )
                                                    : `${fitrahTotalKg} ${calculator.defaults.unit}`}
                                            </span>
                                        </div>

                                        {data.fitrah_method ===
                                            RICE_SALES_ID && (
                                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                                <span>Pilihan Beras</span>
                                                <span className="font-medium text-foreground">
                                                    {selectedRiceOption?.name ??
                                                        'Paket Standar Masjid'}{' '}
                                                    ({totalPurchaseRiceKg} kg)
                                                </span>
                                            </div>
                                        )}

                                        {additionalItems.length > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">
                                                    Tambahan (
                                                    {additionalItems.length}{' '}
                                                    item)
                                                </span>
                                                <span className="font-semibold">
                                                    {extraTotals.money > 0
                                                        ? formatCurrency(
                                                              extraTotals.money,
                                                          )
                                                        : `${extraTotals.rice} kg`}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-2 rounded-xl bg-accent/60 p-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium text-accent-foreground">
                                                Estimasi Uang Tunai
                                            </span>
                                            <span className="text-xl font-bold text-primary">
                                                {formatCurrency(
                                                    totalEstimatedMoney,
                                                )}
                                            </span>
                                        </div>
                                        {totalBroughtRiceKg > 0 && (
                                            <div className="flex items-center justify-between border-t border-primary/15 pt-2">
                                                <span className="text-sm font-medium text-accent-foreground">
                                                    Beras yang Dibawa
                                                </span>
                                                <span className="text-base font-bold text-primary">
                                                    {totalBroughtRiceKg}{' '}
                                                    {calculator.defaults.unit}
                                                </span>
                                            </div>
                                        )}
                                        {totalPurchaseRiceKg > 0 && (
                                            <div className="flex items-center justify-between border-t border-primary/15 pt-2 text-xs text-accent-foreground/80">
                                                <span className="flex items-center gap-1">
                                                    <Package className="h-3.5 w-3.5" />
                                                    Alokasi beras masjid saat
                                                    lunas
                                                </span>
                                                <span className="font-semibold">
                                                    {totalPurchaseRiceKg} kg
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={processing}
                                        className="h-12 w-full gap-2 rounded-xl text-base font-semibold"
                                    >
                                        {processing
                                            ? 'Menyimpan Pra-Pendaftaran...'
                                            : 'Buat Pra-Pendaftaran & QR'}
                                        <ArrowRight className="h-4 w-4" />
                                    </Button>

                                    <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                        <span>
                                            <strong>
                                                Belum termasuk pembayaran.
                                            </strong>{' '}
                                            Transaksi dan stok beras baru
                                            dicatat setelah Anda menyerahkan
                                            pembayaran dan dikonfirmasi oleh
                                            Amil di masjid.
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </form>
                </main>
            </div>
        </>
    );
}
