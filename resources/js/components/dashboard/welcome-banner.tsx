import { Button } from '@/components/ui/button';
import { purchaseCreate, transactionCreate } from '@/routes';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { parseISO } from 'date-fns';
import { useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import { CalendarDays, Plus, ShoppingCart } from 'lucide-react';
import { useEffect, useRef } from 'react';

export function WelcomeBanner({ today }: { today: string }) {
    const { auth } = usePage<SharedData>().props;
    const banner = useRef<HTMLElement>(null);
    const sky = useRef<HTMLCanvasElement>(null);
    const reduced = useReducedMotion();
    useEffect(() => {
        const element = banner.current;
        const canvas = sky.current;
        if (!element || !canvas || reduced) return;
        const motion = gsap.context(() => {
            gsap.from('.banner-landscape', {
                scale: 1.045,
                duration: 1.4,
                ease: 'power3.out',
            });
            gsap.from('.banner-copy > *', {
                y: 8,
                opacity: 0,
                stagger: 0.07,
                duration: 0.45,
                ease: 'power2.out',
            });
        }, element);
        let disposed = false;
        let unmount: (() => void) | undefined;
        if (
            window.matchMedia('(pointer: fine)').matches &&
            canvas.clientWidth
        ) {
            const context = canvas.getContext('webgl2', {
                alpha: true,
                antialias: true,
            });
            if (context) {
                import('./sky')
                    .then(({ mountSky }) => {
                        if (!disposed)
                            unmount = mountSky(canvas, element, context, gsap);
                    })
                    .catch(() => {
                        /* The illustration also works without WebGL. */
                    });
            }
        }
        return () => {
            disposed = true;
            unmount?.();
            motion.revert();
        };
    }, [reduced]);
    const date = parseISO(today);
    return (
        <section
            ref={banner}
            className="welcome-banner relative isolate flex items-center overflow-hidden rounded-[22px]"
        >
            <img
                className="banner-landscape"
                src="/images/admin/senja.webp"
                alt=""
                fetchPriority="high"
            />
            <canvas
                aria-hidden="true"
                ref={sky}
                className="pointer-events-none absolute inset-0 size-full"
            />
            <div className="banner-copy relative grid justify-items-start gap-2">
                <h1 className="font-bold tracking-[-.045em] wrap-anywhere">
                    Assalamu’alaikum, {auth.user.name.trim().split(/\s+/)[0]}!
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium text-[#55516e] sm:text-sm">
                    <CalendarDays className="size-4" />
                    <time dateTime={today}>
                        {date.toLocaleDateString('id-ID', {
                            dateStyle: 'full',
                        })}
                    </time>
                    <span className="h-3 w-px bg-current opacity-40" />
                    <span>
                        {date.toLocaleDateString(
                            'id-ID-u-ca-islamic-umalqura',
                            { day: 'numeric', month: 'long', year: 'numeric' },
                        )}
                    </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                    <Button
                        asChild
                        className="h-10 bg-[#6641dc] px-4 font-semibold text-white shadow-md shadow-purple-950/10 hover:bg-[#5833cb]"
                    >
                        <Link href={transactionCreate()}>
                            <Plus />
                            Transaksi Baru
                        </Link>
                    </Button>
                    <Button
                        asChild
                        className="h-10 border border-white bg-white/85 px-4 font-semibold text-[#373052] hover:bg-white"
                    >
                        <Link href={purchaseCreate()}>
                            <ShoppingCart />
                            Pembelian Baru
                        </Link>
                    </Button>
                </div>
            </div>
        </section>
    );
}
