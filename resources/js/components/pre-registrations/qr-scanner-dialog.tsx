import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import jsQR from 'jsqr';
import { Camera, CameraOff, QrCode, Search } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';

interface QrScannerDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onLookup: (rawCode: string) => void;
}

export function QrScannerDialog({
    open,
    onOpenChange,
    onLookup,
}: QrScannerDialogProps) {
    const [manualCode, setManualCode] = useState('');
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rafRef = useRef<number | null>(null);

    const stopCamera = () => {
        if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    useEffect(() => {
        if (!open) {
            stopCamera();
            setCameraError(null);
            setManualCode('');
        }
        return () => stopCamera();
    }, [open]);

    const startCamera = async () => {
        setCameraError(null);
        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraError(
                'Kamera tidak didukung di browser ini. Gunakan kolom input kode di bawah.',
            );
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' },
            });
            streamRef.current = stream;
            setCameraActive(true);

            requestAnimationFrame(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play().catch(() => {});
                }
            });

            const scanFrame = () => {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                if (
                    video &&
                    canvas &&
                    video.readyState === video.HAVE_ENOUGH_DATA &&
                    video.videoWidth > 0
                ) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                        const imageData = ctx.getImageData(
                            0,
                            0,
                            canvas.width,
                            canvas.height,
                        );
                        const decoded = jsQR(
                            imageData.data,
                            imageData.width,
                            imageData.height,
                        );
                        if (decoded?.data) {
                            stopCamera();
                            onOpenChange(false);
                            onLookup(decoded.data);
                            return;
                        }
                    }
                }
                rafRef.current = requestAnimationFrame(scanFrame);
            };

            rafRef.current = requestAnimationFrame(scanFrame);
        } catch {
            setCameraError(
                'Izin kamera ditolak atau kamera tidak tersedia. Masukkan kode pra-pendaftaran secara manual.',
            );
            stopCamera();
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!manualCode.trim()) return;
        stopCamera();
        onOpenChange(false);
        onLookup(manualCode.trim());
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <QrCode className="h-5 w-5 text-primary" />
                        Pindai QR atau Cari Kode
                    </DialogTitle>
                    <DialogDescription>
                        Pindai QR code dari HP muzakki atau ketik kode
                        pra-pendaftaran (contoh: REG-1448-XXXXXX).
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="overflow-hidden rounded-xl border bg-muted/40">
                        {cameraActive ? (
                            <div className="relative aspect-square max-h-72 w-full bg-black">
                                <video
                                    ref={videoRef}
                                    playsInline
                                    muted
                                    className="h-full w-full object-cover"
                                />
                                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                    <div className="h-48 w-48 rounded-2xl border-2 border-primary/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                                </div>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={stopCamera}
                                    className="absolute right-3 bottom-3 gap-1.5"
                                >
                                    <CameraOff className="h-4 w-4" />
                                    Matikan Kamera
                                </Button>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                    <Camera className="h-6 w-6" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm font-medium">
                                        Pindai dengan Kamera Perangkat
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Arahkan kamera ke QR code tiket
                                        pra-pendaftaran muzakki.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={startCamera}
                                    className="gap-2"
                                >
                                    <Camera className="h-4 w-4" />
                                    Aktifkan Kamera QR
                                </Button>
                                {cameraError && (
                                    <p className="text-xs text-destructive">
                                        {cameraError}
                                    </p>
                                )}
                            </div>
                        )}
                        <canvas ref={canvasRef} className="hidden" />
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="lookup-code-input">
                                Atau Masukkan Kode / Tempel Hasil Scan
                            </Label>
                            <div className="flex gap-2">
                                <Input
                                    id="lookup-code-input"
                                    value={manualCode}
                                    onChange={(e) =>
                                        setManualCode(e.target.value)
                                    }
                                    placeholder="REG-1448-XXXXXX"
                                    className="font-mono uppercase"
                                    autoFocus
                                />
                                <Button type="submit" className="gap-1.5">
                                    <Search className="h-4 w-4" />
                                    Cari
                                </Button>
                            </div>
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
