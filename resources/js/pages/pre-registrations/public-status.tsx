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
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Lock, QrCode, Search, ShieldCheck } from 'lucide-react';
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
                    <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
                        <Link href="/" className="flex items-center gap-2">
                            <AppLogo />
                        </Link>
                        <Link href="/daftar-zakat">
                            <Button
                                size="sm"
                                className="gap-1.5 rounded-xl"
                            >
                                <QrCode className="h-4 w-4" />
                                Pra-Pendaftaran Baru
                            </Button>
                        </Link>
                    </div>
                </header>

                <main className="mx-auto flex max-w-lg flex-col px-4 py-12 sm:px-6">
                    <Card className="rounded-2xl border-border shadow-sm">
                        <CardHeader className="space-y-2 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
                                <Search className="h-6 w-6" />
                            </div>
                            <CardTitle className="text-2xl">
                                Cek Status &amp; Tiket QR
                            </CardTitle>
                            <CardDescription>
                                Masukkan kode pra-pendaftaran dan verifikasi
                                privasi untuk membuka tiket QR, status
                                konfirmasi, atau nota digital Anda.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="registration_code">
                                        Kode Pra-Pendaftaran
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
                                        className="font-mono uppercase"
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
                                        className="flex items-center gap-1.5"
                                    >
                                        <Lock className="h-3.5 w-3.5 text-primary" />
                                        Verifikasi Privasi
                                    </Label>
                                    <Input
                                        id="verifier"
                                        value={data.verifier}
                                        onChange={(e) =>
                                            setData('verifier', e.target.value)
                                        }
                                        placeholder="4 digit terakhir WhatsApp (atau nama jika tanpa WA)"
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

                                <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                    <span>
                                        Demi menjaga kerahasiaan data muzakki,
                                        tiket hanya terbuka jika kode
                                        pendaftaran dan verifikasi cocok.
                                    </span>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </main>
            </div>
        </>
    );
}
