import { Breakdown, Trends, type Trend } from '@/components/dashboard/charts';
import {
    PeriodPicker,
    type Period,
} from '@/components/dashboard/period-picker';
import { WelcomeBanner } from '@/components/dashboard/welcome-banner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { dashboard } from '@/routes';
import { Head } from '@inertiajs/react';
import { MotionConfig, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

type Amount = number | string;
interface DashboardProps {
    filters: Period;
    incomeSummary: {
        rice_sales: Amount;
        zakat_mall: Amount;
        infaq: Amount;
        fidyah: Amount;
        total: Amount;
    };
    riceIncome: {
        zakat_rice: Amount;
        donation_rice: Amount;
        fidyah_rice: Amount;
        total_income: Amount;
    };
    salesSummary: {
        total_amount: Amount;
        total_quantity: Amount;
        count: Amount;
    };
    purchaseSummary: {
        total_value: Amount;
        total_quantity: Amount;
        count: Amount;
    };
    transactionSummary: {
        total_transactions: Amount;
        by_type: Record<string, Amount>;
    };
    dailyTrends: Trend[];
}

const kg = (value: Amount) => formatNumber(value) + ' kg';

export default function Dashboard({
    filters,
    incomeSummary,
    riceIncome,
    salesSummary,
    purchaseSummary,
    transactionSummary,
    dailyTrends,
}: DashboardProps) {
    const metrics = [
        {
            title: 'Total Pendapatan',
            icon: 'wallet',
            value: formatCurrency(incomeSummary.total),
            note: `${formatNumber(transactionSummary.total_transactions)} transaksi`,
            details: {
                'Penjualan beras': formatCurrency(incomeSummary.rice_sales),
                'Zakat mal': formatCurrency(incomeSummary.zakat_mall),
                'Infak/Sedekah': formatCurrency(incomeSummary.infaq),
                Fidyah: formatCurrency(incomeSummary.fidyah),
            },
        },
        {
            title: 'Beras Diterima',
            icon: 'bowl',
            value: kg(riceIncome.total_income),
            note: `Zakat fitrah ${kg(riceIncome.zakat_rice)}`,
            details: {
                'Zakat fitrah': kg(riceIncome.zakat_rice),
                'Infak/Sedekah': kg(riceIncome.donation_rice),
                Fidyah: kg(riceIncome.fidyah_rice),
            },
        },
        {
            title: 'Beras Terjual',
            icon: 'sack',
            value: kg(salesSummary.total_quantity),
            note: formatCurrency(salesSummary.total_amount),
            details: {
                'Nilai penjualan': formatCurrency(salesSummary.total_amount),
                'Jumlah penjualan': formatNumber(salesSummary.count),
            },
        },
        {
            title: 'Pembelian Beras',
            icon: 'basket',
            value: kg(purchaseSummary.total_quantity),
            note: formatCurrency(purchaseSummary.total_value),
            details: {
                'Nilai pembelian': formatCurrency(purchaseSummary.total_value),
                'Jumlah pembelian': formatNumber(purchaseSummary.count),
            },
        },
    ];
    return (
        <AppLayout
            breadcrumbs={[{ title: 'Dashboard', href: dashboard().url }]}
        >
            <Head title="Dashboard" />
            <MotionConfig reducedMotion="user">
                <div className="dashboard">
                    <WelcomeBanner today={filters.today} />
                    <section>
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-xl font-bold tracking-tight">
                                Ringkasan
                            </h2>
                            <PeriodPicker {...filters} />
                        </div>
                        <div className="metrics">
                            {metrics.map((metric) => (
                                <Dialog key={metric.icon}>
                                    <DialogTrigger asChild>
                                        <motion.button
                                            className="admin-panel metric group"
                                            whileHover={{ y: -3 }}
                                            whileTap={{ scale: 0.98 }}
                                            aria-label={`Rincian ${metric.title}, ${metric.value}`}
                                        >
                                            <img
                                                src={`/images/admin/${metric.icon}.webp`}
                                                alt=""
                                            />
                                            <span className="text-sm font-medium text-muted-foreground">
                                                {metric.title}
                                            </span>
                                            <strong key={metric.value}>
                                                {metric.value}
                                            </strong>
                                            <span className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                                                {metric.note}
                                                <ArrowUpRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                                            </span>
                                        </motion.button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-sm bg-card">
                                        <img
                                            className="size-16 object-contain"
                                            src={`/images/admin/${metric.icon}.webp`}
                                            alt=""
                                        />
                                        <DialogTitle>
                                            {metric.title}
                                        </DialogTitle>
                                        <DialogDescription className="text-2xl font-bold text-primary">
                                            {metric.value}
                                        </DialogDescription>
                                        <dl className="divide-y">
                                            {Object.entries(metric.details).map(
                                                ([label, value]) => (
                                                    <div
                                                        key={label}
                                                        className="flex justify-between gap-2 py-3 text-sm"
                                                    >
                                                        <dt className="text-muted-foreground">
                                                            {label}
                                                        </dt>
                                                        <dd className="font-semibold">
                                                            {value}
                                                        </dd>
                                                    </div>
                                                ),
                                            )}
                                        </dl>
                                    </DialogContent>
                                </Dialog>
                            ))}
                        </div>
                    </section>
                    <div className="dashboard-charts">
                        <Trends data={dailyTrends} />
                        <Breakdown counts={transactionSummary.by_type} />
                    </div>
                </div>
            </MotionConfig>
        </AppLayout>
    );
}
