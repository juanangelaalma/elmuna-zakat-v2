import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import type { PreRegistrationCalculatorConfig } from '@/types';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarDays,
    CircleHelp,
    MapPin,
    Phone,
    Wallet,
    Wheat,
} from 'lucide-react';
import { guidanceFields, serviceFields, type ServiceDetails } from './fields';

const serviceIcons = [CalendarDays, MapPin, Phone, Wallet];
const number = new Intl.NumberFormat('id-ID');

export default function ShowZakatInformation({
    details,
    calculator,
}: {
    details: ServiceDetails | null;
    calculator: PreRegistrationCalculatorConfig | null;
}) {
    return (
        <div className="min-h-screen bg-background text-foreground">
            <Head title="Informasi Zakat Ramadan 1448 H" />
            <header className="border-b">
                <nav
                    aria-label="Navigasi umum"
                    className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8"
                >
                    <Link
                        href="/"
                        aria-label="Beranda ElMuza"
                        className="flex items-center gap-2"
                    >
                        <AppLogo />
                    </Link>
                    <Link
                        href="/daftar-zakat/cek-status"
                        className="rounded-md px-2 py-2 text-sm font-semibold text-primary hover:bg-accent"
                    >
                        Cek status &amp; tiket
                    </Link>
                </nav>
            </header>
            <main className="mx-auto max-w-5xl space-y-8 px-5 py-6 sm:px-8 sm:py-10">
                <section className="rounded-2xl border border-primary/15 bg-linear-to-br from-primary/10 via-card to-card p-5 sm:p-9">
                    <p className="mb-3 text-sm font-semibold tracking-wide text-primary">
                        Masjid Al Munawwar · Ramadan 1448 H
                    </p>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                        Informasi Zakat Ramadan
                    </h1>
                    <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
                        Siapkan zakat Anda sebelum datang ke masjid.
                        Pra-pendaftaran dapat dilakukan tanpa akun.
                    </p>
                    <Button asChild size="lg" className="mt-5 w-full sm:w-auto">
                        <Link href="/daftar-zakat">
                            Pra-Pendaftaran Zakat{' '}
                            <ArrowRight aria-hidden="true" />
                        </Link>
                    </Button>
                </section>

                {details && calculator ? (
                    <>
                        <section aria-labelledby="service-title">
                            <h2
                                id="service-title"
                                className="mb-4 text-xl font-semibold"
                            >
                                Layanan di masjid
                            </h2>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {serviceFields.map(({ key, label }, index) => {
                                    const Icon = serviceIcons[index];
                                    return (
                                        <div
                                            key={key}
                                            className="rounded-xl border bg-card p-4 sm:p-5"
                                        >
                                            <h3 className="mb-2 flex items-center gap-2 font-semibold">
                                                <Icon
                                                    aria-hidden="true"
                                                    className="size-4 text-primary"
                                                />
                                                {label}
                                            </h3>
                                            <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-muted-foreground">
                                                {details[key]}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                        <section
                            aria-labelledby="fitrah-title"
                            className="space-y-3 rounded-xl border bg-card p-4 sm:p-5"
                        >
                            <h2
                                id="fitrah-title"
                                className="flex items-center gap-2 text-xl font-semibold"
                            >
                                <Wheat
                                    aria-hidden="true"
                                    className="size-5 text-primary"
                                />
                                Tarif zakat fitrah
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Bawa beras sendiri:{' '}
                                <strong className="text-foreground">
                                    {number.format(
                                        calculator.defaults.rice_quantity,
                                    )}{' '}
                                    {calculator.defaults.unit} per orang
                                </strong>
                                .
                            </p>
                            {calculator.rice_options.length > 0 ? (
                                <>
                                    <h3 className="pt-1 text-sm font-semibold">
                                        Pilihan beras masjid
                                    </h3>
                                    <ul className="divide-y rounded-lg border">
                                        {calculator.rice_options.map((rice) => (
                                            <li
                                                key={rice.rice_item_id}
                                                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-3 text-sm"
                                            >
                                                <span className="font-medium wrap-anywhere">
                                                    {rice.name}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    {number.format(
                                                        rice.kg_per_person,
                                                    )}{' '}
                                                    {rice.unit} ·{' '}
                                                    <strong className="text-foreground">
                                                        {formatCurrency(
                                                            rice.price_per_person,
                                                        )}{' '}
                                                        / orang
                                                    </strong>
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Pilihan beras masjid belum tersedia.
                                    Estimasi pembelian:{' '}
                                    {formatCurrency(
                                        calculator.defaults.rice_sales_amount,
                                    )}{' '}
                                    untuk{' '}
                                    {number.format(
                                        calculator.defaults.rice_sales_quantity,
                                    )}{' '}
                                    {calculator.defaults.unit} per orang.
                                    Konfirmasikan ketersediaan dengan amil.
                                </p>
                            )}
                        </section>

                        {guidanceFields.map(({ key, label }) => (
                            <section
                                key={key}
                                aria-labelledby={key}
                                className="rounded-xl border bg-card p-4 sm:p-5"
                            >
                                <h2
                                    id={key}
                                    className="mb-3 flex items-center gap-2 text-xl font-semibold"
                                >
                                    {key === 'faq' && (
                                        <CircleHelp
                                            aria-hidden="true"
                                            className="size-5 text-primary"
                                        />
                                    )}
                                    {label}
                                </h2>
                                <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                                    {details[key]}
                                </p>
                            </section>
                        ))}
                    </>
                ) : (
                    <section
                        aria-labelledby="service-pending"
                        className="rounded-xl border bg-card p-5"
                    >
                        <h2 id="service-pending" className="font-semibold">
                            Informasi layanan belum diterbitkan
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            Silakan kunjungi kembali halaman ini untuk
                            mengetahui jadwal dan ketentuan layanan Ramadan.
                        </p>
                    </section>
                )}
            </main>
        </div>
    );
}
