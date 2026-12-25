import { formatNumber } from '@/lib/utils';
import {
    ChartNoAxesColumn,
    ChartSpline,
    PackageOpen,
    Tag,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import {
    Area,
    Bar,
    CartesianGrid,
    ComposedChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

export interface DailyRice {
    date: string;
    total_rice: number;
}

export interface Stock {
    available_kg: number;
    total_purchased_kg: number;
    price_per_pkg: number;
    price_per_pkg_fmt: string;
    default_rice_quantity: string | null;
}

const day = (date: string) =>
    new Date(date).toLocaleDateString('id-ID', {
        weekday: 'short',
        timeZone: 'Asia/Jakarta',
    });
const shortNumber = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

export function RiceTrend({ days }: { days: DailyRice[] }) {
    const [bars, setBars] = useState(true);
    return (
        <section className="admin-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>
                    <TrendingUp />
                    Tren Beras
                </h2>
                <div
                    className="trend-toggle"
                    role="group"
                    aria-label="Jenis grafik"
                >
                    <button
                        aria-label="Grafik batang"
                        title="Grafik batang"
                        aria-pressed={bars}
                        onClick={() => setBars(true)}
                    >
                        <ChartNoAxesColumn />
                    </button>
                    <button
                        aria-label="Grafik garis"
                        title="Grafik garis"
                        aria-pressed={!bars}
                        onClick={() => setBars(false)}
                    >
                        <ChartSpline />
                    </button>
                </div>
            </div>
            <p className="mt-1 text-[0.88em] text-muted-foreground">
                7 hari terakhir (kg)
            </p>
            <div className="relative mt-2 min-h-[7em] flex-1 text-[0.85em]">
                <div className="absolute inset-0">
                    <ResponsiveContainer>
                        <ComposedChart
                            data={days}
                            margin={{ top: 8, left: -4, right: 4 }}
                            accessibilityLayer
                        >
                            <defs>
                                <linearGradient
                                    id="rice-fill"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="var(--tangerine)"
                                        stopOpacity={0.32}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="var(--tangerine)"
                                        stopOpacity={0.02}
                                    />
                                </linearGradient>
                                <linearGradient
                                    id="rice-bar"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="var(--tangerine)"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="var(--apricot)"
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                vertical={false}
                                strokeDasharray="4 4"
                                stroke="var(--border)"
                            />
                            <XAxis
                                dataKey="date"
                                tickFormatter={day}
                                tickLine={false}
                                axisLine={false}
                                stroke="var(--muted-foreground)"
                                interval={0}
                                height={24}
                            />
                            <YAxis
                                width={40}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={shortNumber.format}
                                stroke="var(--muted-foreground)"
                                domain={[0, (max: number) => max || 4]}
                            />
                            <Tooltip
                                cursor={{ fill: 'var(--accent)' }}
                                contentStyle={{
                                    borderRadius: 12,
                                    border: '1px solid var(--border)',
                                }}
                                labelFormatter={(date) =>
                                    new Date(date).toLocaleDateString('id-ID', {
                                        dateStyle: 'medium',
                                        timeZone: 'Asia/Jakarta',
                                    })
                                }
                                formatter={(value) => [
                                    formatNumber(Number(value)) + ' kg',
                                    'Beras',
                                ]}
                            />
                            {bars ? (
                                <Bar
                                    dataKey="total_rice"
                                    fill="url(#rice-bar)"
                                    radius={[6, 6, 0, 0]}
                                    maxBarSize={38}
                                    minPointSize={3}
                                    isAnimationActive={false}
                                />
                            ) : (
                                <Area
                                    type="monotone"
                                    dataKey="total_rice"
                                    stroke="var(--primary)"
                                    strokeWidth={3}
                                    fill="url(#rice-fill)"
                                    dot={{ fill: 'white', strokeWidth: 2 }}
                                    isAnimationActive={false}
                                />
                            )}
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </section>
    );
}

export function RiceStock({ stock }: { stock: Stock }) {
    const percentage = stock.total_purchased_kg
        ? Math.min(
              100,
              Math.round((stock.available_kg / stock.total_purchased_kg) * 100),
          )
        : 0;
    const low = stock.total_purchased_kg > 0 && percentage < 20;
    return (
        <section className="admin-panel justify-between gap-[0.8em]">
            <div className="flex items-center justify-between gap-2">
                <h2>
                    <PackageOpen />
                    Stok Beras
                </h2>
                <span
                    className={`rounded-full px-2.5 py-1 text-[0.8em] font-bold ${low ? 'bg-rose-50 text-rose-700' : 'bg-accent text-accent-foreground'}`}
                >
                    {percentage}% tersedia
                </span>
            </div>
            <div>
                <p className="text-muted-foreground">
                    <strong className="text-[1.45em] text-foreground">
                        {formatNumber(stock.available_kg)} kg
                    </strong>{' '}
                    dari {formatNumber(stock.total_purchased_kg)} kg
                </p>
                <div className="mt-2 h-[0.75em] overflow-hidden rounded-full bg-accent">
                    <div
                        className={`h-full rounded-full motion-safe:transition-[width] ${low ? 'bg-rose-500' : 'bg-primary'}`}
                        style={{ width: percentage + '%' }}
                    />
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-t pt-[0.85em] text-[0.94em]">
                <Tag className="size-[1.15em] text-primary" />
                <span>
                    Harga per{' '}
                    {Number(stock.default_rice_quantity)
                        ? formatNumber(Number(stock.default_rice_quantity)) +
                          ' kg'
                        : 'paket'}
                </span>
                <strong className="ml-auto">
                    {stock.price_per_pkg ? stock.price_per_pkg_fmt : '—'}
                </strong>
            </div>
        </section>
    );
}
