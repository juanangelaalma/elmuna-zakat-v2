import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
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
    AlertTriangle,
    ArrowRight,
    Check,
    ChevronDown,
    ChevronUp,
    Heart,
    MapPin,
    Minus,
    Phone,
    Plus,
    QrCode,
    Search,
    ShoppingBag,
    Sparkles,
    Trash2,
    User,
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

const QUICK_FAMILY_COUNTS = [1, 2, 3, 4, 5];

export default function PublicRegister() {
    const { calculator, auth } = usePage<
        SharedData & { calculator: PreRegistrationCalculatorConfig }
    >().props;

    const firstRiceOption: RiceOption | undefined = calculator.rice_options[0];

    const [additionalItems, setAdditionalItems] = useState<
        AdditionalItemDraft[]
    >([]);
    const [showMemberNames, setShowMemberNames] = useState(false);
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

    const lowestOptionPrice = useMemo(() => {
        if (calculator.rice_options.length === 0) {
            return calculator.defaults.rice_sales_amount;
        }
        return Math.min(
            ...calculator.rice_options.map((o) => o.price_per_person),
        );
    }, [calculator.rice_options, calculator.defaults.rice_sales_amount]);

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
                <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(247,107,19,0.12),transparent_70%)]" />

                <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
                    <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
                        <Link href="/" className="flex items-center gap-2">
                            <AppLogo />
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link href="/daftar-zakat/cek-status">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-1.5 rounded-xl"
                                >
                                    <Search className="h-3.5 w-3.5" />
                                    Cek Status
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
                                        Amil
                                    </Button>
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                <main className="relative mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:py-9">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Ramadan 1448 H • Masjid Al Munawwar</span>
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Pra-Pendaftaran Zakat
                            </h1>
                        </div>
                    </div>

                    <form
                        onSubmit={submit}
                        className="grid items-start gap-6 lg:grid-cols-12"
                    >
                        {/* Main Interactive Flow */}
                        <div className="space-y-5 lg:col-span-7">
                            {/* Section 1: Fitrah Selection */}
                            <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
                                {/* Method Segmented Cards */}
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setData(
                                                'fitrah_method',
                                                RICE_SALES_ID,
                                            )
                                        }
                                        className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
                                            data.fitrah_method === RICE_SALES_ID
                                                ? 'border-primary bg-accent/60'
                                                : 'border-border bg-background/50 hover:border-primary/40'
                                        }`}
                                    >
                                        <div
                                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                                data.fitrah_method ===
                                                RICE_SALES_ID
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            <ShoppingBag className="h-5 w-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold">
                                                Beli Beras
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground tabular-nums">
                                                {formatCurrency(
                                                    lowestOptionPrice,
                                                )}
                                                /jiwa
                                            </div>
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
                                        className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
                                            data.fitrah_method === ZAKAT_RICE_ID
                                                ? 'border-primary bg-accent/60'
                                                : 'border-border bg-background/50 hover:border-primary/40'
                                        }`}
                                    >
                                        <div
                                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                                data.fitrah_method ===
                                                ZAKAT_RICE_ID
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            <Wheat className="h-5 w-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold">
                                                Bawa Beras
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground tabular-nums">
                                                {
                                                    calculator.defaults
                                                        .rice_quantity
                                                }{' '}
                                                {calculator.defaults.unit}/jiwa
                                            </div>
                                        </div>
                                    </button>
                                </div>

                                {/* Rice Options */}
                                {data.fitrah_method === RICE_SALES_ID && (
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                                            <span>Pilih Beras</span>
                                            {calculator.total_visible_stock_kg >
                                                0 && (
                                                <span className="tabular-nums">
                                                    Stok{' '}
                                                    {
                                                        calculator.total_visible_stock_kg
                                                    }{' '}
                                                    kg
                                                </span>
                                            )}
                                        </div>

                                        {calculator.rice_options.length > 0 ? (
                                            <div className="grid gap-2.5 sm:grid-cols-2">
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
                                                                className={`relative rounded-xl border-2 p-3.5 text-left transition-all ${
                                                                    isSelected
                                                                        ? 'border-primary bg-accent/45'
                                                                        : 'border-border bg-card hover:border-primary/40'
                                                                }`}
                                                            >
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-sm font-semibold">
                                                                        {
                                                                            option.name
                                                                        }
                                                                    </span>
                                                                    {isSelected && (
                                                                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                                                            <Check className="h-3 w-3" />
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                                                                    <span className="text-lg font-bold text-primary">
                                                                        {formatCurrency(
                                                                            option.price_per_person,
                                                                        )}
                                                                    </span>
                                                                    <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                                                        {
                                                                            option.available_kg
                                                                        }{' '}
                                                                        {
                                                                            option.unit
                                                                        }
                                                                    </span>
                                                                </div>
                                                                <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                                                    {
                                                                        option.kg_per_person
                                                                    }{' '}
                                                                    {
                                                                        option.unit
                                                                    }
                                                                    /jiwa ·{' '}
                                                                    {formatCurrency(
                                                                        option.price_per_kg,
                                                                    )}
                                                                    /
                                                                    {
                                                                        option.unit
                                                                    }
                                                                </div>
                                                            </button>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3">
                                                <div>
                                                    <div className="text-sm font-semibold">
                                                        Paket Standar Masjid
                                                    </div>
                                                    <div className="text-xs text-muted-foreground tabular-nums">
                                                        {
                                                            calculator.defaults
                                                                .rice_sales_quantity
                                                        }{' '}
                                                        {
                                                            calculator.defaults
                                                                .unit
                                                        }
                                                        /jiwa
                                                    </div>
                                                </div>
                                                <div className="text-base font-bold text-primary tabular-nums">
                                                    {formatCurrency(
                                                        calculator.defaults
                                                            .rice_sales_amount,
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {stockWarning && (
                                            <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                                <span>
                                                    Stok tersisa{' '}
                                                    {
                                                        selectedRiceOption?.available_kg
                                                    }{' '}
                                                    kg (butuh{' '}
                                                    {totalPurchaseRiceKg} kg)
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Family Size */}
                                <div className="space-y-3 border-t border-border/70 pt-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <Label
                                            htmlFor="family_count"
                                            className="flex items-center gap-2 text-sm font-semibold"
                                        >
                                            <Users className="h-4 w-4 text-primary" />
                                            Jumlah Jiwa
                                        </Label>

                                        <div className="flex items-center gap-2">
                                            <div className="hidden items-center gap-1 sm:flex">
                                                {QUICK_FAMILY_COUNTS.map(
                                                    (n) => (
                                                        <button
                                                            key={n}
                                                            type="button"
                                                            onClick={() =>
                                                                updateFamilyCount(
                                                                    n,
                                                                )
                                                            }
                                                            className={`h-8 w-8 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                                                                data.family_count ===
                                                                n
                                                                    ? 'bg-primary text-primary-foreground'
                                                                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                                            }`}
                                                        >
                                                            {n}
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5">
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
                                                    className="h-9 w-9 rounded-lg"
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
                                                    className="h-9 w-16 text-center text-base font-bold tabular-nums"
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
                                                    className="h-9 w-9 rounded-lg"
                                                >
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Optional Progressive Disclosure for Member Names */}
                                    <div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowMemberNames((v) => !v)
                                            }
                                            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                                        >
                                            {showMemberNames ? (
                                                <ChevronUp className="h-3.5 w-3.5" />
                                            ) : (
                                                <ChevronDown className="h-3.5 w-3.5" />
                                            )}
                                            Nama anggota keluarga (opsional)
                                        </button>

                                        {showMemberNames && (
                                            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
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
                                                            placeholder={`Jiwa ${index + 1}`}
                                                            className="h-10"
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Optional Extra Zakat / Infaq Pills */}
                                <div className="space-y-3 border-t border-border/70 pt-4">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-semibold text-muted-foreground">
                                            Tambah:
                                        </span>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                addExtraItem(INFAQ_ID)
                                            }
                                            className="h-8 gap-1.5 rounded-full text-xs"
                                        >
                                            <Heart className="h-3.5 w-3.5 text-primary" />
                                            Infaq
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                addExtraItem(FIDYAH_ID)
                                            }
                                            className="h-8 gap-1.5 rounded-full text-xs"
                                        >
                                            <Utensils className="h-3.5 w-3.5 text-primary" />
                                            Fidyah
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                addExtraItem(ZAKAT_MALL_ID)
                                            }
                                            className="h-8 gap-1.5 rounded-full text-xs"
                                        >
                                            <Wallet className="h-3.5 w-3.5 text-primary" />
                                            Zakat Mal
                                        </Button>
                                    </div>

                                    {additionalItems.length > 0 && (
                                        <div className="space-y-2.5">
                                            {additionalItems.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3.5"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-semibold">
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
                                                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </div>

                                                    <div className="grid gap-2.5 sm:grid-cols-2">
                                                        <Input
                                                            value={
                                                                item.customer
                                                            }
                                                            onChange={(e) =>
                                                                updateExtraItem(
                                                                    item.id,
                                                                    (cur) => ({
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
                                                                'Atas nama'
                                                            }
                                                            className="h-10"
                                                        />

                                                        {item.item_type ===
                                                            FIDYAH_ID ? (
                                                            <div className="grid grid-cols-2 gap-2">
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
                                                                    placeholder="Hari"
                                                                    className="h-10"
                                                                />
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
                                                                    placeholder="Rp/hari"
                                                                    className="h-10"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <Input
                                                                type="number"
                                                                min={1000}
                                                                step={1000}
                                                                value={
                                                                    item.detail
                                                                        .amount ??
                                                                    ''
                                                                }
                                                                onChange={(e) =>
                                                                    updateExtraItem(
                                                                        item.id,
                                                                        (
                                                                            cur,
                                                                        ) => ({
                                                                            ...cur,
                                                                            detail: {
                                                                                ...cur.detail,
                                                                                ...(cur.item_type ===
                                                                                INFAQ_ID
                                                                                    ? {
                                                                                          donation_type:
                                                                                              'money' as const,
                                                                                          quantity:
                                                                                              null,
                                                                                      }
                                                                                    : {}),
                                                                                amount: Number(
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                                ),
                                                                            },
                                                                        }),
                                                                    )
                                                                }
                                                                placeholder="Nominal (Rp)"
                                                                className="h-10"
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* Section 2: Guest Details */}
                            <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
                                <h2 className="text-sm font-semibold">
                                    Data Muzakki
                                </h2>
                                <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="customer"
                                            className="flex items-center gap-1.5 text-xs"
                                        >
                                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                                            Nama Lengkap{' '}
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
                                            placeholder="Ahmad Fauzi"
                                            required
                                            className="h-11"
                                        />
                                        {errors.customer && (
                                            <p className="text-xs text-destructive">
                                                {errors.customer}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="wa_number"
                                            className="flex items-center gap-1.5 text-xs"
                                        >
                                            <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                            WhatsApp (Nota Digital)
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
                                            className="h-11"
                                        />
                                        {errors.wa_number && (
                                            <p className="text-xs text-destructive">
                                                {errors.wa_number}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="address"
                                            className="flex items-center gap-1.5 text-xs"
                                        >
                                            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                            Alamat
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
                                            placeholder="RT/RW atau Jalan"
                                            className="h-11"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="notes"
                                            className="text-xs"
                                        >
                                            Catatan (Opsional)
                                        </Label>
                                        <Input
                                            id="notes"
                                            value={data.notes}
                                            onChange={(e) =>
                                                setData('notes', e.target.value)
                                            }
                                            placeholder="Jam kedatangan, dll."
                                            className="h-11"
                                        />
                                    </div>
                                </div>
                            </section>
                        </div>

                        {/* Right Column: Clean Receipt-Style Summary */}
                        <aside className="lg:sticky lg:top-20 lg:col-span-5">
                            <div className="overflow-hidden rounded-2xl border border-primary/20 bg-card shadow-sm">
                                <div className="bg-accent/55 px-5 py-5">
                                    <div className="flex items-center justify-between text-xs font-semibold text-accent-foreground">
                                        <span>Estimasi Total</span>
                                        <span className="rounded-full bg-background/80 px-2.5 py-0.5 tabular-nums">
                                            {data.family_count} jiwa
                                        </span>
                                    </div>
                                    <div className="mt-2 text-3xl font-bold tracking-tight text-primary tabular-nums">
                                        {data.fitrah_method === RICE_SALES_ID ||
                                        totalEstimatedMoney > 0
                                            ? formatCurrency(
                                                  totalEstimatedMoney,
                                              )
                                            : `${totalBroughtRiceKg} ${calculator.defaults.unit}`}
                                    </div>
                                    <div className="mt-1 text-xs text-accent-foreground/80 tabular-nums">
                                        {data.fitrah_method === RICE_SALES_ID
                                            ? `${selectedRiceOption?.name ?? 'Standar Masjid'} · ${totalPurchaseRiceKg} ${calculator.defaults.unit}`
                                            : `Bawa beras ${totalBroughtRiceKg} ${calculator.defaults.unit}`}
                                    </div>
                                </div>

                                <div className="space-y-4 p-5">
                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-center justify-between tabular-nums">
                                            <span className="text-muted-foreground">
                                                Fitrah ({data.family_count} ×{' '}
                                                {perPersonKg} kg)
                                            </span>
                                            <span className="font-semibold">
                                                {data.fitrah_method ===
                                                RICE_SALES_ID
                                                    ? formatCurrency(
                                                          fitrahTotalMoney,
                                                      )
                                                    : `${fitrahTotalKg} kg`}
                                            </span>
                                        </div>

                                        {additionalItems.length > 0 && (
                                            <div className="flex items-center justify-between tabular-nums">
                                                <span className="text-muted-foreground">
                                                    Tambahan (
                                                    {additionalItems.length})
                                                </span>
                                                <span className="font-semibold">
                                                    {formatCurrency(
                                                        extraTotals.money,
                                                    )}
                                                </span>
                                            </div>
                                        )}

                                        {totalBroughtRiceKg > 0 &&
                                            totalEstimatedMoney > 0 && (
                                                <div className="flex items-center justify-between border-t border-border pt-2 tabular-nums">
                                                    <span className="text-muted-foreground">
                                                        Beras Dibawa
                                                    </span>
                                                    <span className="font-semibold">
                                                        {totalBroughtRiceKg} kg
                                                    </span>
                                                </div>
                                            )}
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={processing}
                                        className="h-12 w-full gap-2 rounded-xl text-base font-semibold"
                                    >
                                        <QrCode className="h-4 w-4" />
                                        {processing
                                            ? 'Membuat QR...'
                                            : 'Buat Pra-Pendaftaran & QR'}
                                        <ArrowRight className="h-4 w-4" />
                                    </Button>

                                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                                        <span>Tanpa akun</span>
                                        <span>·</span>
                                        <span>Bayar langsung di meja Amil</span>
                                    </div>
                                </div>
                            </div>
                        </aside>
                    </form>
                </main>
            </div>
        </>
    );
}
