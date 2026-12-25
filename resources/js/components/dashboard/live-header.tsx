import AppLogo from '@/components/app-logo';
import { useReducedMotion } from 'framer-motion';
import {
    CalendarDays,
    Clock3,
    Maximize,
    Minimize,
    Moon,
    RefreshCw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const timeZone = 'Asia/Jakarta';
const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    timeStyle: 'medium',
});
const calendar = new Intl.DateTimeFormat('id-ID', {
    timeZone,
    dateStyle: 'full',
});
const hijri = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
    timeZone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

function FullScreenButton() {
    const [active, setActive] = useState(Boolean(document.fullscreenElement));
    const [error, setError] = useState(false);
    useEffect(() => {
        const sync = () => setActive(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', sync);
        return () => document.removeEventListener('fullscreenchange', sync);
    }, []);

    if (!document.fullscreenEnabled) return null;
    const label = active ? 'Keluar dari layar penuh' : 'Layar penuh';
    async function toggle() {
        setError(false);
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
        } catch {
            setError(true);
        }
    }
    return (
        <>
            {error && <span role="alert">Layar penuh tidak tersedia</span>}
            <button
                className="live-action"
                onClick={toggle}
                aria-label={label}
                title={label}
            >
                {active ? <Minimize /> : <Maximize />}
            </button>
        </>
    );
}

function Panorama() {
    const banner = useRef<HTMLDivElement>(null);
    const sky = useRef<HTMLCanvasElement>(null);
    const reduced = useReducedMotion();
    useEffect(() => {
        const element = banner.current;
        const canvas = sky.current;
        if (reduced || !element || !canvas) return;
        const context = canvas.getContext('webgl2', {
            alpha: true,
            antialias: true,
        });
        if (!context) return;
        let disposed = false;
        let cleanup: (() => void) | undefined;
        Promise.all([import('./sky'), import('gsap')])
            .then(([{ mountSky }, { gsap }]) => {
                if (!disposed)
                    cleanup = mountSky(canvas, element, context, gsap);
            })
            .catch(() => {
                // Keep the static panorama if the device cannot render the sky.
            });
        return () => {
            disposed = true;
            cleanup?.();
        };
    }, [reduced]);
    return (
        <div className="live-panorama" ref={banner} aria-hidden="true">
            <img src="/images/admin/senja.webp" fetchPriority="high" alt="" />
            <canvas className="absolute inset-0 size-full" ref={sky} />
        </div>
    );
}

interface HeaderProps {
    status: 'loading' | 'live' | 'offline';
    refreshing: boolean;
    refresh: () => void;
}

export function LiveHeader({ status, refreshing, refresh }: HeaderProps) {
    const [time, setTime] = useState(() => new Date());
    useEffect(() => {
        const timer = window.setInterval(() => setTime(new Date()), 1000);
        return () => window.clearInterval(timer);
    }, []);
    return (
        <header>
            <div className="live-width live-toolbar flex items-center gap-2">
                <div className="flex items-center gap-2">
                    <AppLogo />
                </div>
                <span className="ml-3 hidden border-l pl-5 font-medium text-muted-foreground sm:block">
                    Masjid Al Munawwar
                </span>
                <div className="ml-auto flex items-center gap-2 pr-2 font-bold tabular-nums sm:pr-4">
                    <a
                        href="/daftar-zakat"
                        className="mr-2 hidden items-center rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
                    >
                        Pra-Daftar Zakat
                    </a>
                    <Clock3 className="hidden size-5 text-primary sm:block" />
                    <time>{clock.format(time)}</time>
                    <span className="text-[0.8em] font-semibold text-muted-foreground">
                        WIB
                    </span>
                </div>
                <button
                    className="live-action"
                    title="Perbarui data"
                    aria-label="Perbarui data"
                    disabled={refreshing}
                    onClick={refresh}
                >
                    <RefreshCw
                        className={refreshing ? 'motion-safe:animate-spin' : ''}
                    />
                </button>
                <FullScreenButton />
            </div>
            <div className="live-hero relative isolate">
                <Panorama />
                <div className="live-width pointer-events-none relative">
                    <div className="flex flex-wrap items-center gap-x-[1.1em] gap-y-1">
                        <h1>Dashboard Zakat</h1>
                        <span
                            className="live-status"
                            data-status={status}
                            role="status"
                        >
                            {status === 'live'
                                ? 'Live'
                                : status === 'loading'
                                  ? 'Memuat'
                                  : 'Gagal memperbarui'}
                        </span>
                    </div>
                    <div className="live-dates flex flex-col gap-1 sm:flex-row sm:gap-4">
                        <span>
                            <CalendarDays />
                            {calendar.format(time)}
                        </span>
                        <span>
                            <Moon />
                            {hijri.format(time)}
                        </span>
                    </div>
                </div>
            </div>
        </header>
    );
}
