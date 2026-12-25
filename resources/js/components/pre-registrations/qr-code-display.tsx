import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

interface QrCodeDisplayProps {
    value: string;
    code: string;
    size?: number;
}

export function QrCodeDisplay({ value, code, size = 220 }: QrCodeDisplayProps) {
    const [svgMarkup, setSvgMarkup] = useState<string>('');
    const [dataUrl, setDataUrl] = useState<string>('');

    useEffect(() => {
        let active = true;

        QRCode.toString(value, {
            type: 'svg',
            width: size,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: {
                dark: '#30251e',
                light: '#ffffff',
            },
        })
            .then((svg) => {
                if (active) setSvgMarkup(svg);
            })
            .catch(() => {
                if (active) setSvgMarkup('');
            });

        QRCode.toDataURL(value, {
            width: 512,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: {
                dark: '#30251e',
                light: '#ffffff',
            },
        })
            .then((url) => {
                if (active) setDataUrl(url);
            })
            .catch(() => {
                if (active) setDataUrl('');
            });

        return () => {
            active = false;
        };
    }, [value, size]);

    const handleDownloadPng = () => {
        if (!dataUrl) return;
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `QR-${code}.png`;
        link.click();
    };

    return (
        <div className="flex flex-col items-center gap-3">
            <div
                className="flex items-center justify-center rounded-2xl border border-border bg-white p-4 shadow-sm"
                style={{ width: size + 32, height: size + 32 }}
            >
                {svgMarkup ? (
                    <div
                        className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                        dangerouslySetInnerHTML={{ __html: svgMarkup }}
                        aria-label={`QR Code untuk ${code}`}
                        role="img"
                    />
                ) : (
                    <div className="h-full w-full animate-pulse rounded-xl bg-muted" />
                )}
            </div>
            {dataUrl && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadPng}
                    className="gap-1.5"
                >
                    <Download className="h-4 w-4" />
                    Simpan QR (PNG)
                </Button>
            )}
        </div>
    );
}
