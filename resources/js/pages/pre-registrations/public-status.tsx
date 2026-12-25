import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Lock, QrCode, Search } from 'lucide-react';
import { FormEventHandler } from 'react';

export default function PublicStatus() {
    const { data, setData, post, processing, errors } = useForm({
        registration_code: '',
        verifier: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post('/daftar-zakat/cek-status');
    };

    return (
        <>
            <Head title="Cek Status Pra-Pendaftaran Zakat" />
            <div className="public-zakat min-h-screen bg-background text-foreground">
                <header className="border-b border-border/80 bg-background/90 backdrop-blur-md">
                    <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
                        <Link href="/" className="flex items-center gap-2">
                            <AppLogo />
                        </Link>
                        <Link href="/daftar-zakat">
                            <Button size="sm" className="gap-1.5 rounded-xl">
                                <QrCode className="h-4 w-4" />
                                Daftar Baru
                            </Button>
                        </Link>
                    </div>
                </header>

                <main className="mx-auto flex max-w-md flex-col px-4 py-14 sm:px-6">
                    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-7">
                        <div className="mb-6 flex flex-col items-center gap-2 text-center">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-primary">
                                <Search className="h-5 w-5" />
                            </div>
                            <h1 className="text-xl font-bold">
                                Cek Status &amp; Tiket QR
                            </h1>
                        </div>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="registration_code"
                                    className="text-xs"
                                >
                                    Kode Pendaftaran
                                </Label>
                                <Input
                                    id="registration_code"
                                    value={data.registration_code}
                                    onChange={(e) =>
                                        setData(
                                            'registration_code',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="REG-1448-XXXXXX"
                                    className="h-11 font-mono uppercase"
                                    required
                                />
                                {errors.registration_code && (
                                    <p className="text-xs text-destructive">
                                        {errors.registration_code}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="verifier"
                                    className="flex items-center gap-1.5 text-xs"
                                >
                                    <Lock className="h-3.5 w-3.5 text-primary" />
                                    4 Digit Akhir WA / Nama
                                </Label>
                                <Input
                                    id="verifier"
                                    value={data.verifier}
                                    onChange={(e) =>
                                        setData('verifier', e.target.value)
                                    }
                                    placeholder="Contoh: 7890"
                                    className="h-11"
                                    required
                                />
                                {errors.verifier && (
                                    <p className="text-xs text-destructive">
                                        {errors.verifier}
                                    </p>
                                )}
                            </div>

                            <Button
                                type="submit"
                                disabled={processing}
                                className="h-11 w-full gap-2 rounded-xl font-semibold"
                            >
                                {processing
                                    ? 'Memeriksa...'
                                    : 'Lihat Status & Tiket QR'}
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </form>
                    </div>
                </main>
            </div>
        </>
    );
}
