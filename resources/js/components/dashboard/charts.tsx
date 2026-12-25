import {
    FIDYAH_ID,
    INFAQ_ID,
    RICE_SALES_ID,
    ZAKAT_MALL_ID,
    ZAKAT_RICE_ID,
} from '@/lib/constant';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import {
    Area,
    Bar,
    CartesianGrid,
    Cell,
    ComposedChart,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

export interface Trend {
    date: string;
    rice_sales_amount: number;
    rice_sales_quantity: number;
    zakat_mall: number;
    infaq: number;
    fidyah: number;
    total_income: number;
}

const categories = [
    { type: ZAKAT_RICE_ID, name: 'Zakat Fitrah', color: 'var(--chart-1)' },
    {
        type: ZAKAT_MALL_ID,
        name: 'Zakat Mal',
        color: 'var(--chart-2)',
        key: 'zakat_mall',
    },
    {
        type: INFAQ_ID,
        name: 'Infak/Sedekah',
        color: 'var(--chart-3)',
        key: 'infaq',
    },
    { type: FIDYAH_ID, name: 'Fidyah', color: 'var(--chart-5)', key: 'fidyah' },
    {
        type: RICE_SALES_ID,
        name: 'Penjualan Beras',
        color: 'var(--chart-4)',
        key: 'rice_sales_amount',
    },
] as const;
const compact = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
});
const chartTabs = ['Pendapatan', 'Beras', 'Kategori'] as const;
const yAxisWidth = 55;
const shortDate = (date: string) =>
    format(parseISO(date), 'd MMM', { locale: id });
const tooltipStyle = {
    borderRadius: 12,
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    fontSize: 13,
    boxShadow: '0 6px 20px #4726080d',
};

export function Trends({ data }: { data: Trend[] }) {
    const [tab, setTab] = useState<(typeof chartTabs)[number]>('Pendapatan');
    const reduced = useReducedMotion();
    const rice = tab === 'Beras';
    const key = rice ? 'rice_sales_quantity' : 'total_income';
    const color = rice ? '#1fb696' : 'var(--chart-1)';
    const empty = !data.some((point) => point[key] > 0);
    return (
        <section className="admin-panel min-w-0 overflow-x-clip">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold tracking-tight">
                    {rice ? 'Beras Terjual' : 'Tren Harian'}
                </h2>
                <div className="flex rounded-xl bg-muted p-1">
                    {chartTabs.map((option) => (
                        <button
                            key={option}
                            aria-pressed={tab === option}
                            className="relative isolate rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground aria-pressed:text-primary"
                            onClick={() => setTab(option)}
                        >
                            {option === tab && (
                                <motion.span
                                    layoutId="active-trend"
                                    transition={{
                                        type: 'spring',
                                        stiffness: 460,
                                        damping: 36,
                                    }}
                                    className="absolute inset-0 -z-10 rounded-lg bg-card shadow-sm"
                                />
                            )}
                            {option}
                        </button>
                    ))}
                </div>
            </div>
            <div className="relative h-60 text-xs">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                        data={data}
                        margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient
                                id="area-tone"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                            >
                                <stop
                                    offset="0%"
                                    stopColor={color}
                                    stopOpacity={0.29}
                                />
                                <stop
                                    offset="100%"
                                    stopColor={color}
                                    stopOpacity={0.01}
                                />
                            </linearGradient>
                        </defs>
                        <CartesianGrid
                            strokeDasharray="4 4"
                            stroke="var(--border)"
                            vertical={false}
                        />
                        <XAxis
                            dataKey="date"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'var(--muted-foreground)' }}
                            tickMargin={12}
                            tickFormatter={shortDate}
                            minTickGap={12}
                            interval="preserveStartEnd"
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'var(--muted-foreground)' }}
                            width={yAxisWidth}
                            tickFormatter={(value) =>
                                rice
                                    ? `${compact.format(value)} kg`
                                    : compact.format(value)
                            }
                            domain={empty ? [0, 1] : [0, 'auto']}
                            ticks={empty ? [0] : undefined}
                        />
                        <Tooltip
                            wrapperStyle={{
                                maxWidth: `calc(100% - ${yAxisWidth}px)`,
                            }}
                            contentStyle={{
                                ...tooltipStyle,
                                whiteSpace: 'normal',
                            }}
                            labelFormatter={(date) => shortDate(String(date))}
                            formatter={(value) =>
                                rice
                                    ? formatNumber(Number(value)) + ' kg'
                                    : formatCurrency(Number(value))
                            }
                        />
                        {tab === 'Kategori' ? (
                            <>
                                <Legend
                                    wrapperStyle={{ paddingTop: 14 }}
                                    iconType="circle"
                                    iconSize={8}
                                />
                                {categories.map(
                                    (category) =>
                                        'key' in category && (
                                            <Bar
                                                key={category.key}
                                                dataKey={category.key}
                                                name={category.name}
                                                fill={category.color}
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={28}
                                                isAnimationActive={!reduced}
                                                animationDuration={420}
                                            />
                                        ),
                                )}
                            </>
                        ) : (
                            <Area
                                key={key}
                                type="monotone"
                                dataKey={key}
                                name={rice ? 'Beras terjual' : 'Pendapatan'}
                                stroke={color}
                                strokeWidth={3}
                                fill="url(#area-tone)"
                                dot={
                                    data.length <= 10
                                        ? {
                                              r: 4,
                                              strokeWidth: 2,
                                              fill: color,
                                              stroke: 'var(--card)',
                                          }
                                        : false
                                }
                                activeDot={{ r: 6 }}
                                isAnimationActive={!reduced}
                                animationDuration={620}
                            />
                        )}
                    </ComposedChart>
                </ResponsiveContainer>
                {empty && (
                    <p className="pointer-events-none absolute inset-0 grid place-content-center text-sm text-muted-foreground">
                        {rice
                            ? 'Belum ada penjualan beras'
                            : 'Belum ada pendapatan'}{' '}
                        pada periode ini.
                    </p>
                )}
            </div>
        </section>
    );
}

export function Breakdown({
    counts,
}: {
    counts: Record<string, string | number>;
}) {
    const reduced = useReducedMotion();
    const data = categories.map((category) => ({
        ...category,
        value: Number(counts[category.type] ?? 0),
    }));
    const total = data.reduce((sum, item) => sum + item.value, 0);
    return (
        <section className="admin-panel flex min-w-0 flex-col">
            <h2 className="text-[17px] font-bold tracking-tight">
                Komposisi Transaksi
            </h2>
            <div className="breakdown flex flex-1 flex-wrap items-center justify-center gap-5 pt-4">
                <div className="relative size-[158px]">
                    <PieChart width={158} height={158}>
                        <Pie
                            data={total ? data : [{ value: 1 }]}
                            dataKey="value"
                            innerRadius={57}
                            outerRadius={78}
                            startAngle={90}
                            endAngle={-270}
                            paddingAngle={total ? 2 : 0}
                            cornerRadius={4}
                            stroke="none"
                            isAnimationActive={!reduced}
                            animationDuration={580}
                        >
                            {total ? (
                                data.map((item) => (
                                    <Cell key={item.name} fill={item.color} />
                                ))
                            ) : (
                                <Cell fill="var(--muted)" />
                            )}
                        </Pie>
                        {total > 0 && (
                            <Tooltip
                                contentStyle={tooltipStyle}
                                itemStyle={{ color: 'var(--foreground)' }}
                            />
                        )}
                    </PieChart>
                    <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                        <strong className="text-2xl font-bold">
                            {formatNumber(total)}
                        </strong>
                        <span className="text-xs text-muted-foreground">
                            Item
                        </span>
                    </div>
                </div>
                <dl className="grid min-w-[145px] flex-1 gap-3.5 text-[13px]">
                    {data.map((item) => (
                        <div
                            key={item.name}
                            className="flex items-center justify-between gap-2"
                        >
                            <dt className="flex items-center gap-2 text-muted-foreground">
                                <span
                                    className="size-2.5 rounded-full"
                                    style={{ background: item.color }}
                                />
                                {item.name}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {formatNumber(item.value)}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}
