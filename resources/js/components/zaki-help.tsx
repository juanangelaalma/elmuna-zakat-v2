import { CAT_SPRITE, CLIPS, COLUMNS, ROWS } from '@/components/home/cat-sprite';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverAnchor,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { transactionCreate } from '@/routes';
import { index as preRegistrations } from '@/routes/pre-registrations';
import { create as createShiftHandover } from '@/routes/shift-handovers';
import { router, usePage } from '@inertiajs/react';
import { Arrow as PopoverArrow } from '@radix-ui/react-popover';
import { ArrowLeft, ArrowRight, Check, CircleHelp, Heart } from 'lucide-react';
import {
    createContext,
    type PropsWithChildren,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';

const stops = [
    {
        page: 'Pra-Pendaftaran',
        href: preRegistrations.url(),
        target: 'ticket-qr',
        title: 'Pindai tiket zakat',
        text: 'Kalau muzaki membawa tiket, pakai Scan QR untuk membuka datanya dengan kamera.',
    },
    {
        page: 'Pra-Pendaftaran',
        href: preRegistrations.url(),
        target: 'ticket-code',
        title: 'Buka tiket dengan kode',
        text: 'Kalau QR tidak bisa dipindai, masukkan kode REG dari tiket lalu pilih Buka. Cocokkan nama muzaki sebelum verifikasi.',
    },
    {
        page: 'Catat Transaksi',
        href: transactionCreate.url(),
        target: 'add-item',
        title: 'Tambahkan rincian zakat',
        text: 'Pilih Tambah Item untuk memilih jenis transaksi dan mencatat nominal uang atau takaran beras yang diterima.',
    },
    {
        page: 'Catat Transaksi',
        href: transactionCreate.url(),
        target: 'transaction-totals',
        title: 'Periksa ringkasan transaksi',
        text: 'Cocokkan Total Uang dan Total Beras dengan yang diterima sebelum menyimpan transaksi.',
    },
    {
        page: 'Serah Terima Shift',
        href: createShiftHandover.url(),
        target: 'handover-items',
        title: 'Pilih transaksi untuk diserahkan',
        text: 'Centang transaksi dari daftar di bawah, atau pakai Pilih Semua jika semuanya akan diserahkan. Daftar ini kosong jika belum ada transaksi yang perlu diserahkan.',
    },
    {
        page: 'Serah Terima Shift',
        href: createShiftHandover.url(),
        target: 'handover-totals',
        title: 'Cocokkan uang dan beras fisik',
        text: 'Bandingkan estimasi total di sini dengan uang dan beras fisik sebelum memilih Buat Serah Terima.',
    },
];

const TourContext = createContext<{
    index: number | null;
    setIndex: (index: number | null) => void;
}>({ index: null, setIndex: () => {} });

export function ZakiTourProvider({ children }: PropsWithChildren) {
    const [index, setIndex] = useState<number | null>(null);

    useEffect(() => {
        const exit = () => setIndex(null);
        window.addEventListener('popstate', exit);
        return () => window.removeEventListener('popstate', exit);
    }, []);

    return (
        <TourContext.Provider value={{ index, setIndex }}>
            {children}
        </TourContext.Provider>
    );
}

function ZakiSprite({ act }: { act: 'wave' | 'jump' | 'salam' }) {
    const sprite = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return;

        const clip = CLIPS[act];
        const duration = clip.times.reduce(
            (total, seconds) => total + seconds,
            0,
        );
        let elapsed = 0;
        const frames = clip.times.map((seconds, index) => {
            const frame = clip.from + index;
            const offset = elapsed / duration;
            elapsed += seconds;
            return {
                backgroundPosition: `${((frame % COLUMNS) / (COLUMNS - 1)) * 100}% ${(Math.floor(frame / COLUMNS) / (ROWS - 1)) * 100}%`,
                easing: 'steps(1, end)',
                offset,
            };
        });
        const animation = sprite.current?.animate(
            [...frames, { ...frames[frames.length - 1], offset: 1 }],
            {
                duration: duration * 1000,
                iterations: 'loops' in clip ? clip.loops : 1,
            },
        );
        return () => animation?.cancel();
    }, [act]);

    return (
        <span
            aria-hidden="true"
            ref={sprite}
            className="pointer-events-none block aspect-[12/13] w-full bg-no-repeat drop-shadow-[0_3px_2px_rgba(75,39,13,.18)]"
            style={{
                backgroundImage: `url(${CAT_SPRITE})`,
                backgroundSize: `${COLUMNS * 100}% ${ROWS * 100}%`,
            }}
        />
    );
}

function TourCat({ welcome }: { welcome: boolean }) {
    const [pets, setPets] = useState(0);
    return (
        <button
            type="button"
            aria-label="Sapa Zaki"
            title="Sapa Zaki"
            onClick={() => setPets(pets + 1)}
            className="relative w-[74px] shrink-0 cursor-pointer self-center rounded-full focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none sm:w-28"
        >
            <span className="absolute right-1/4 bottom-0 left-1/4 h-2 rounded-[50%] bg-black/25 blur-[3px]" />
            <span className="zaki-float block">
                <ZakiSprite
                    key={pets}
                    act={
                        pets
                            ? pets % 2
                                ? 'salam'
                                : 'jump'
                            : welcome
                              ? 'wave'
                              : 'jump'
                    }
                />
            </span>
            {pets > 0 && (
                <Heart
                    key={pets}
                    className="zaki-heart absolute top-1 right-1 size-5 fill-rose-500 text-white motion-reduce:opacity-100"
                />
            )}
        </button>
    );
}

function Spotlight({ target }: { target: string }) {
    const [rect, setRect] = useState<DOMRect | null>(null);

    useLayoutEffect(() => {
        const element = document.querySelector(`[data-zaki-stop="${target}"]`);
        if (!element) return;

        const measure = () => setRect(element.getBoundingClientRect());
        element.scrollIntoView({
            block: 'center',
            inline: 'nearest',
            behavior: 'instant',
        });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        window.addEventListener('resize', measure);
        window.addEventListener('scroll', measure, true);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', measure);
            window.removeEventListener('scroll', measure, true);
        };
    }, [target]);

    return createPortal(
        rect ? (
            <PopoverAnchor asChild>
                <div
                    aria-hidden="true"
                    data-zaki-spotlight={target}
                    className="pointer-events-none fixed z-50 rounded-xl border-2 border-amber-400 shadow-[0_0_0_100vmax_rgb(20_13_7/0.68)]"
                    style={{
                        top: rect.top - 5,
                        left: rect.left - 5,
                        width: rect.width + 10,
                        height: rect.height + 10,
                    }}
                />
            </PopoverAnchor>
        ) : (
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-50 bg-black/60"
            />
        ),
        document.body,
    );
}

export function ZakiHelp() {
    const { index, setIndex } = useContext(TourContext);
    const pathname = usePage().url.split(/[?#]/, 1)[0].replace(/\/$/, '');
    const stop = index === null ? null : stops[index];
    const current = stop?.href === pathname ? stop : null;
    const [intro, setIntro] = useState(false);
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);
    const cancelVisit = useRef<(() => void) | undefined>(undefined);
    const heading = useRef<HTMLHeadingElement>(null);
    const last = index === stops.length - 1;
    const trigger = useRef<HTMLButtonElement>(null);
    const description = useId();

    function close() {
        cancelVisit.current?.();
        setIntro(false);
        setIndex(null);
        setFailed(false);
    }

    function go(next: number) {
        if (pending) return;
        setFailed(false);
        const { href } = stops[next];
        if (href === pathname) {
            setIntro(false);
            setIndex(next);
            return;
        }

        setPending(true);
        router.get(
            href,
            {},
            {
                onCancelToken: ({ cancel }) => {
                    cancelVisit.current = cancel;
                },
                onSuccess: (page) => {
                    setIntro(false);
                    setIndex(
                        page.url.split(/[?#]/, 1)[0] === href ? next : null,
                    );
                },
                onError: () => setFailed(true),
                onFinish: () => {
                    cancelVisit.current = undefined;
                    setPending(false);
                },
            },
        );
    }

    return (
        <Popover
            modal
            open={intro || !!current}
            onOpenChange={(open) => (open ? setIntro(true) : close())}
        >
            <PopoverTrigger asChild>
                <button
                    ref={trigger}
                    type="button"
                    aria-label="Mulai tur dengan Zaki"
                    title="Tur Zaki"
                    className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    <CircleHelp aria-hidden="true" className="size-5" />
                </button>
            </PopoverTrigger>
            {intro &&
                !current &&
                createPortal(
                    <div
                        aria-hidden="true"
                        className="pointer-events-none fixed inset-0 z-50 bg-stone-950/45"
                    />,
                    document.body,
                )}
            {current && (
                <Spotlight key={current.target} target={current.target} />
            )}
            <PopoverContent
                aria-label="Tur Zaki"
                aria-describedby={description}
                sideOffset={12}
                collisionPadding={12}
                onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    heading.current?.focus({ preventScroll: true });
                }}
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    trigger.current?.focus({ preventScroll: !intro });
                }}
                onInteractOutside={(event) => {
                    if (current) event.preventDefault();
                }}
                className="z-[60] flex w-[460px] max-w-[calc(100vw-1.5rem)] items-center rounded-none border-0 bg-transparent p-0 text-card-foreground shadow-none"
            >
                {current && (
                    <PopoverArrow
                        aria-hidden="true"
                        width={16}
                        height={8}
                        className="fill-card"
                    />
                )}
                <TourCat key={current?.target ?? 'intro'} welcome={!current} />
                <div className="relative min-w-0 flex-1 rounded-[24px] bg-card shadow-xl ring-1 ring-black/10 before:absolute before:top-1/2 before:-left-2 before:size-5 before:-translate-y-1/2 before:rotate-45 before:rounded-sm before:bg-card">
                    <div className="relative max-h-(--radix-popover-content-available-height) space-y-3 overflow-y-auto rounded-[24px] p-4 sm:p-5">
                        <div className="flex items-center gap-3">
                            <div className="min-w-0 space-y-1">
                                <p className="text-xs font-semibold tracking-wide text-primary">
                                    {current
                                        ? `${current.page} · ${(index ?? 0) + 1}/${stops.length}`
                                        : 'Tur Zaki · 6 langkah'}
                                </p>
                                <h2
                                    ref={heading}
                                    tabIndex={-1}
                                    className="text-base leading-tight font-semibold focus:outline-none"
                                >
                                    {current?.title ??
                                        'Ayo keliling bersama Zaki!'}
                                </h2>
                            </div>
                        </div>
                        {current && (
                            <div className="flex gap-1" aria-hidden="true">
                                {stops.map(({ target }, i) => (
                                    <span
                                        key={target}
                                        className={`h-1 flex-1 rounded-full ${i <= (index ?? 0) ? 'bg-primary' : 'bg-primary/15'}`}
                                    />
                                ))}
                            </div>
                        )}
                        <p
                            id={description}
                            aria-live="polite"
                            aria-atomic="true"
                            className="text-sm leading-relaxed text-muted-foreground"
                        >
                            {current && (
                                <span className="sr-only">
                                    {current.page}. Langkah {(index ?? 0) + 1}{' '}
                                    dari {stops.length}. {current.title}.{' '}
                                </span>
                            )}
                            {current?.text ??
                                'Aku akan memandumu dari tiket zakat sampai serah terima shift. Simpan pekerjaanmu dulu, ya!'}
                        </p>
                        {failed && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                Halaman belum terbuka. Coba lagi atau lewati
                                tur.
                            </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-1">
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={close}
                            >
                                {current ? 'Lewati tur' : 'Nanti saja'}
                            </Button>
                            <div className="flex items-center gap-1">
                                {current && index !== null && index > 0 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={pending}
                                        onClick={() => go(index - 1)}
                                    >
                                        <ArrowLeft />{' '}
                                        <span className="sr-only sm:not-sr-only">
                                            Kembali
                                        </span>
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={pending}
                                    onClick={() =>
                                        current && last
                                            ? close()
                                            : go(
                                                  current && index !== null
                                                      ? index + 1
                                                      : 0,
                                              )
                                    }
                                >
                                    {pending ? (
                                        'Membuka…'
                                    ) : !current ? (
                                        <>
                                            Mulai tur <ArrowRight />
                                        </>
                                    ) : last ? (
                                        <>
                                            Selesai <Check />
                                        </>
                                    ) : (
                                        <>
                                            Lanjut <ArrowRight />
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
