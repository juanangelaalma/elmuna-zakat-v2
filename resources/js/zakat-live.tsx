import { LiveHeader } from '@/components/dashboard/live-header';
import {
    type DailyRice,
    RiceStock,
    RiceTrend,
    type Stock,
} from '@/components/dashboard/live-rice';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { data as liveData } from '@/routes/zakat-live';
import {
    ClipboardList,
    Coins,
    CookingPot,
    HandHeart,
    Heart,
    History,
    Pause,
    Play,
    ReceiptText,
    ShoppingBasket,
    Wheat,
} from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../css/zakat-live.css';

interface Category {
    label: string;
    muzakki: number;
    value: number;
    unit: 'kg' | 'Rp';
    value_fmt?: string;
}

interface Transaction {
    name: string;
    types: string;
    created_at: string | null;
}

interface Giver {
    name: string;
    type: string;
    amount: number;
    quantity: number;
    created_at: string | null;
}

interface LiveData {
    today: {
        muzakki: number;
        total_rice_kg: number;
        total_money_fmt: string;
        recent_transactions: Transaction[];
    };
    overall: {
        muzakki: number;
        total_rice_kg: number;
        estimated_beneficiaries: number;
        beneficiary_rice_kg: number;
        breakdown: Record<string, Category>;
        chart_data: DailyRice[];
    };
    stock: Stock;
    marquee: Giver[];
}

function Summary({ today, overall }: LiveData) {
    const metrics = [
        {
            label: 'Total Muzakki',
            value: formatNumber(today.muzakki),
            unit: 'orang',
            image: 'live/people',
            tint: '#e4efff',
        },
        {
            label: 'Beras Terkumpul',
            value: formatNumber(today.total_rice_kg),
            unit: 'kg',
            image: 'admin/bowl',
            tint: '#e0f7f6',
        },
        {
            label: 'Dana Terkumpul',
            value: today.total_money_fmt,
            image: 'admin/wallet',
            tint: '#eee6ff',
        },
        {
            label: 'Estimasi Penerima',
            value: formatNumber(overall.estimated_beneficiaries),
            unit: 'jiwa',
            image: 'live/giving',
            tint: '#ffeaf0',
        },
    ];
    return (
        <div className="live-totals">
            {metrics.map(({ label, value, unit, image, tint }) => (
                <div
                    className="live-metric"
                    key={label}
                    style={{ '--tint': tint } as CSSProperties}
                >
                    <dl>
                        <dt>{label}</dt>
                        <dd
                            style={
                                !unit
                                    ? {
                                          fontSize: `min(2.15em, calc(var(--money-width) / ${value.length}))`,
                                      }
                                    : undefined
                            }
                        >
                            {value} {unit && <small>{unit}</small>}
                        </dd>
                    </dl>
                    <img src={`/images/${image}.webp`} alt="" />
                </div>
            ))}
        </div>
    );
}

const categoryIcons: Record<string, typeof Wheat> = {
    zakat_beras: Wheat,
    zakat_beli_masjid: ShoppingBasket,
    zakat_mal: Coins,
    infaq: HandHeart,
    fidyah: CookingPot,
};

function Recap({ overall }: { overall: LiveData['overall'] }) {
    return (
        <section className="admin-panel">
            <h2>
                <ClipboardList />
                Rekapitulasi Zakat
            </h2>
            <table className="live-table">
                <thead>
                    <tr>
                        <th>Kategori</th>
                        <th>Muzakki</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    {Object.entries(overall.breakdown).map(
                        ([key, category]) => {
                            const Icon = categoryIcons[key] ?? ReceiptText;
                            return (
                                <tr key={key}>
                                    <th scope="row">
                                        <span className="flex items-center gap-[0.65em]">
                                            <span className="live-symbol">
                                                <Icon />
                                            </span>
                                            {category.label}
                                        </span>
                                    </th>
                                    <td>{formatNumber(category.muzakki)}</td>
                                    <td>
                                        {category.unit === 'kg'
                                            ? formatNumber(category.value) +
                                              ' kg'
                                            : category.value_fmt}
                                    </td>
                                </tr>
                            );
                        },
                    )}
                </tbody>
            </table>
            <div className="rounded-xl bg-accent px-[1em] py-[0.85em] text-accent-foreground">
                <div className="flex flex-wrap items-baseline justify-between gap-1 font-bold">
                    <span>Total Zakat Fitrah</span>
                    <span>
                        {formatNumber(overall.muzakki)} muzakki ·{' '}
                        {formatNumber(overall.total_rice_kg)} kg
                    </span>
                </div>
                <p className="mt-1 text-[0.87em]">
                    Alokasi {formatNumber(overall.beneficiary_rice_kg)} kg per
                    penerima
                </p>
            </div>
        </section>
    );
}

function Recent({ items }: { items: Transaction[] }) {
    return (
        <section className="admin-panel">
            <div className="flex flex-wrap items-center justify-between gap-1">
                <h2>
                    <History />
                    Transaksi Terakhir
                </h2>
                <span className="text-[0.88em] text-muted-foreground">
                    Hari ini
                </span>
            </div>
            {items.length ? (
                <ol className="recent-list">
                    {items.map(({ name, types, created_at }, index) => (
                        <li key={index}>
                            <span className="live-symbol" aria-hidden="true">
                                {name
                                    .trim()
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((word) => word[0])
                                    .join('')
                                    .toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p
                                    className="truncate font-semibold"
                                    title={name}
                                >
                                    {name}
                                </p>
                                <p
                                    className="line-clamp-2 text-[0.91em] text-muted-foreground"
                                    title={types}
                                >
                                    {types}
                                </p>
                            </div>
                            <time className="text-[0.88em] text-muted-foreground">
                                {created_at}
                            </time>
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="grid flex-1 place-content-center justify-items-center gap-4 py-10 text-center text-muted-foreground">
                    <span className="rounded-full bg-accent p-5 text-primary">
                        <ReceiptText className="size-8" />
                    </span>
                    Belum ada transaksi hari ini.
                </div>
            )}
        </section>
    );
}

function Ticker({ items }: { items: Giver[] }) {
    const [paused, setPaused] = useState(false);
    const track = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const element = track.current;
        if (!element) return;
        const observer = new ResizeObserver(() => {
            element.style.animationDuration =
                element.scrollWidth / 2 / 70 + 's';
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [items.length]);
    return (
        <footer className="live-ticker">
            <strong className="flex items-center gap-2">
                <Heart className="size-[1.15em] fill-current" />
                Jazakallah
            </strong>
            {items.length ? (
                <>
                    <div className="ticker-window" data-paused={paused}>
                        <div className="ticker-track" ref={track}>
                            {[0, 1].map((copy) => (
                                <div key={copy} aria-hidden={copy === 1}>
                                    {items.map((item, index) => (
                                        <span
                                            className="inline-flex items-center gap-2"
                                            key={index}
                                        >
                                            <b>{item.name}</b>
                                            {item.type}
                                            {item.quantity > 0 && (
                                                <b>
                                                    {formatNumber(
                                                        item.quantity,
                                                    )}{' '}
                                                    kg
                                                </b>
                                            )}
                                            {item.amount > 0 && (
                                                <b>
                                                    {formatCurrency(
                                                        item.amount,
                                                    )}
                                                </b>
                                            )}
                                            {!item.quantity &&
                                                !item.amount &&
                                                item.created_at}
                                        </span>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                    <button
                        className="p-2 motion-reduce:hidden"
                        onClick={() => setPaused(!paused)}
                        aria-label={
                            paused
                                ? 'Lanjutkan teks berjalan'
                                : 'Jeda teks berjalan'
                        }
                    >
                        {paused ? <Play size={18} /> : <Pause size={18} />}
                    </button>
                </>
            ) : (
                <span className="flex-1">
                    Terima kasih kepada para muzakki hari ini.
                </span>
            )}
            <span className="hidden border-l border-white/30 pl-6 sm:block">
                Remas El Muna
            </span>
        </footer>
    );
}

function Dashboard() {
    const [data, setData] = useState<LiveData>();
    const [failed, setFailed] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const pending = useRef<AbortController | null>(null);

    async function refresh() {
        if (pending.current) return;
        const controller = new AbortController();
        pending.current = controller;
        const timeout = window.setTimeout(() => controller.abort(), 25000);
        setRefreshing(true);
        try {
            const response = await fetch(liveData.url(), {
                signal: controller.signal,
                headers: { Accept: 'application/json' },
            });
            if (!response.ok) throw new Error(String(response.status));
            setData(await response.json());
            setFailed(false);
        } catch {
            setFailed(true);
        } finally {
            window.clearTimeout(timeout);
            pending.current = null;
            setRefreshing(false);
        }
    }

    useEffect(() => {
        refresh();
        const timer = window.setInterval(refresh, 30000);
        return () => {
            pending.current?.abort();
            window.clearInterval(timer);
        };
    }, []);

    return (
        <>
            <LiveHeader
                status={failed ? 'offline' : data ? 'live' : 'loading'}
                refreshing={refreshing}
                refresh={refresh}
            />
            <main className="live-width live-content">
                {data ? (
                    <>
                        <Summary {...data} />
                        <div className="live-grid">
                            <Recap overall={data.overall} />
                            <div>
                                <RiceTrend days={data.overall.chart_data} />
                                <RiceStock stock={data.stock} />
                            </div>
                            <Recent items={data.today.recent_transactions} />
                        </div>
                    </>
                ) : (
                    <div className="admin-panel p-8 text-center" role="status">
                        {failed ? (
                            <button
                                className="font-semibold text-primary"
                                disabled={refreshing}
                                onClick={refresh}
                            >
                                Coba lagi
                            </button>
                        ) : (
                            'Memuat data zakat…'
                        )}
                    </div>
                )}
            </main>
            {data && <Ticker items={data.marquee} />}
        </>
    );
}

createRoot(document.getElementById('zakat-live')!).render(<Dashboard />);
