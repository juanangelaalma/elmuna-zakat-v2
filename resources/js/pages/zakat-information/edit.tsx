import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { guidanceFields, serviceFields, type ServiceDetails } from './fields';

const settingsUrl = '/pengaturan-informasi-zakat';

export default function EditZakatInformation({
    details,
    published,
}: {
    details: ServiceDetails | null;
    published: boolean;
}) {
    const {
        data,
        setData,
        put,
        errors,
        clearErrors,
        processing,
        recentlySuccessful,
    } = useForm({
        schedule: details?.schedule ?? '',
        location: details?.location ?? '',
        contact: details?.contact ?? '',
        payment_methods: details?.payment_methods ?? '',
        requirements: details?.requirements ?? '',
        faq: details?.faq ?? '',
        published,
    });

    return (
        <AppLayout
            breadcrumbs={[{ title: 'Informasi Zakat', href: settingsUrl }]}
        >
            <Head title="Pengaturan Informasi Zakat" />
            <div className="w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-primary">
                            Ramadan 1448 H
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Informasi Zakat
                        </h1>
                        <p className="max-w-lg text-sm text-muted-foreground">
                            Atur informasi layanan Masjid Al Munawwar. Tarif dan
                            pilihan beras mengikuti data pra-pendaftaran.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href="/informasi-zakat">
                            Lihat halaman publik <ArrowUpRight />
                        </Link>
                    </Button>
                </div>

                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        put(settingsUrl, {
                            preserveScroll: true,
                            onError: (errors) =>
                                document
                                    .getElementById(Object.keys(errors)[0])
                                    ?.focus(),
                        });
                    }}
                    className="space-y-6 rounded-xl border bg-card p-4 sm:p-6"
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        {[...serviceFields, ...guidanceFields].map(
                            ({ key, label, hint, max }) => (
                                <div
                                    key={key}
                                    className="grid content-start gap-2"
                                >
                                    <Label htmlFor={key}>{label}</Label>
                                    <p
                                        id={`${key}-hint`}
                                        className="text-sm text-muted-foreground"
                                    >
                                        {hint}
                                    </p>
                                    <textarea
                                        id={key}
                                        rows={
                                            key === 'faq' ||
                                            key === 'requirements'
                                                ? 5
                                                : 3
                                        }
                                        maxLength={max}
                                        value={data[key]}
                                        onChange={(event) => {
                                            setData(key, event.target.value);
                                            if (errors[key]) clearErrors(key);
                                        }}
                                        aria-invalid={!!errors[key]}
                                        aria-describedby={`${key}-hint${errors[key] ? ` ${key}-error` : ''}`}
                                        className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive sm:text-sm"
                                    />
                                    <InputError
                                        id={`${key}-error`}
                                        message={errors[key]}
                                    />
                                </div>
                            ),
                        )}
                    </div>
                    <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
                        <label className="flex items-center gap-2 text-sm font-semibold">
                            <input
                                type="checkbox"
                                className="size-4 accent-primary"
                                checked={data.published}
                                onChange={(event) =>
                                    setData('published', event.target.checked)
                                }
                                aria-describedby="publication-hint"
                            />
                            Tampilkan di halaman publik
                        </label>
                        <p
                            id="publication-hint"
                            className="text-sm text-muted-foreground"
                        >
                            Lengkapi semua kolom dan pastikan informasi sudah
                            disetujui Takmir sebelum ditampilkan. Hapus centang
                            untuk menyimpan sebagai draf dan menyembunyikan
                            informasi dari pengunjung.
                        </p>
                        <InputError message={errors.published} />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button type="submit" disabled={processing}>
                            {data.published
                                ? 'Simpan & terbitkan'
                                : 'Simpan draf'}
                        </Button>
                        <p
                            role="status"
                            className="text-sm text-muted-foreground"
                        >
                            {recentlySuccessful ? 'Perubahan tersimpan.' : ''}
                        </p>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
