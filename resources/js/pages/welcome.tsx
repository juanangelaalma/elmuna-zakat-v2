import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/bagel-fat-one/latin-400.css';
import '../../css/home.css';

import AppLogo from '@/components/app-logo';
import type { World, WorldFrame } from '@/components/home/world';
import { formatCurrency } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';
import type { PreRegistrationCalculatorConfig, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';

const NIAT = [
    {
        name: 'Fitrah',
        text: 'Beras untuk setiap anggota keluarga. Bawa dari rumah atau beli di masjid.',
    },
    {
        name: 'Mal',
        text: 'Zakat dari harta yang sudah mencapai nisab dan haul.',
    },
    {
        name: 'Fidyah',
        text: 'Pengganti puasa bagi yang tidak mampu menjalankannya, dihitung per hari.',
    },
    {
        name: 'Infaq',
        text: 'Infaq dan sedekah sukarela, berupa uang atau beras.',
    },
];

const STEPS = [
    {
        title: 'Isi dari rumah',
        text: 'Tulis nama, alamat, dan jumlah anggota keluarga.',
    },
    {
        title: 'Simpan tiketnya',
        text: 'Kode QR langsung muncul begitu kamu selesai mendaftar.',
    },
    {
        title: 'Tunjukkan ke amil',
        text: 'Amil memindai tiketmu, lalu mencatat zakat yang kamu serahkan.',
    },
];

const GREETINGS = [
    'Gulir ya, aku ikut lari!',
    'Aku bantu takar berasnya.',
    'Colek ketupatnya!',
    'Simpan, ya!',
    'Alhamdulillah, sampai!',
];
const POKES = ['Meong!', 'Hap!', 'Hehe, geli.', 'Lagi, lagi!'];
const MAX_PEOPLE = 20;

const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export default function Welcome({
    canRegister = true,
    calculator,
}: {
    canRegister?: boolean;
    calculator: PreRegistrationCalculatorConfig;
}) {
    const { auth } = usePage<SharedData>().props;
    const root = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const catButton = useRef<HTMLButtonElement>(null);
    const bubble = useRef<HTMLParagraphElement>(null);
    const count = useRef<HTMLOutputElement>(null);
    const world = useRef<World | null>(null);
    const pokes = useRef(0);

    const [people, setPeople] = useState(4);
    const [picked, setPicked] = useState(0);
    const [step, setStep] = useState(0);
    const [stop, setStop] = useState(0);
    const [sound, setSoundOn] = useState(false);
    const [line, setLine] = useState<string | null>(null);

    const { defaults, rice_options: riceOptions } = calculator;
    const riceFrom = Math.min(
        ...(riceOptions.length
            ? riceOptions.map((option) => option.price_per_person)
            : [defaults.rice_sales_amount]),
    );

    // The road: canvas world plus the scroll position that drives it.
    useEffect(() => {
        const page = root.current!;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        gsap.registerPlugin(ScrollTrigger, SplitText);

        const stops = gsap.utils.toArray<HTMLElement>('[data-stop]', page);
        const ketupatButtons = gsap.utils.toArray<HTMLElement>(
            '[data-ketupat]',
            page,
        );
        let alive = true;
        let progress = 0;
        let steps = 0;
        let bounds: { from: number; to: number }[] = [];

        const measure = () => {
            const vh = window.innerHeight;
            bounds = stops.map((el) => {
                const top = el.getBoundingClientRect().top + window.scrollY;
                return { from: top, to: top + el.offsetHeight - vh };
            });
        };
        const update = () => {
            const y = window.scrollY;
            progress = 0;
            for (let i = 0; i < bounds.length - 1; i++) {
                const gap = bounds[i + 1].from - bounds[i].to;
                progress += gsap.utils.clamp(0, 1, (y - bounds[i].to) / gap);
            }
            const { from, to } = bounds[3];
            steps = gsap.utils.clamp(0, 1, (y - from) / (to - from));
            world.current?.setProgress(progress);
            world.current?.setSteps(steps);
            setStop(Math.round(progress));
            setStep(steps < 0.3 ? 0 : steps < 0.62 ? 1 : 2);
        };

        const place = ({ cat, ketupat, running, progress: p }: WorldFrame) => {
            const h = cat.size * 3.5;
            gsap.set(catButton.current, {
                xPercent: -50,
                yPercent: -26,
                x: cat.x,
                y: cat.y,
                width: h * 0.52,
                height: h * 0.95,
            });
            // Beside the head when there is room, above it on phones.
            const beside = window.innerWidth > 760;
            gsap.set(bubble.current, {
                x: beside
                    ? cat.x + h * 0.27
                    : Math.min(cat.x, window.innerWidth - 230),
                y: beside ? cat.y : cat.y - h * 0.36,
                autoAlpha: running ? 0 : 1,
            });
            const near = Math.max(0, 1 - Math.abs(p - 2) * 3.2);
            ketupatButtons.forEach((el, i) => {
                gsap.set(el, {
                    xPercent: -50,
                    yPercent: -50,
                    x: ketupat[i].x,
                    y: ketupat[i].y,
                    width: ketupat[i].size * 1.9,
                    height: ketupat[i].size * 1.9,
                    opacity: near,
                    pointerEvents: near > 0.5 ? 'auto' : 'none',
                });
            });
        };

        const start = async () => {
            const [{ createWorld }] = await Promise.all([
                import('@/components/home/world'),
                // The 3D ticket draws its label with these faces.
                document.fonts.load('150px "Bagel Fat One"', 'Tiket'),
                document.fonts.load(
                    '600 62px "Plus Jakarta Sans Variable"',
                    'M',
                ),
            ]);
            if (!alive || !canvas.current) return;
            const { modules } = QRCode.create(
                `${window.location.origin}/daftar-zakat`,
                { errorCorrectionLevel: 'L' },
            );
            const rows = Array.from({ length: modules.size }, (_, y) =>
                Array.from(
                    { length: modules.size },
                    (_, x) => modules.data[y * modules.size + x] === 1,
                ),
            );
            world.current = createWorld(canvas.current, {
                modules: rows,
                reduced,
                onFrame: place,
                onReady: () => {
                    page.dataset.scene = 'ready';
                    gsap.delayedCall(1.1, () => world.current?.act('wave'));
                },
            });
            world.current.setPeople(4, 0);
            update();
        };
        start().catch(() => {
            // No WebGL: the page falls back to flat colour and a still cat.
            page.dataset.scene = 'flat';
        });

        const context = gsap.context(() => {
            ScrollTrigger.create({
                trigger: page,
                start: 0,
                end: 'max',
                onRefresh: () => {
                    measure();
                    update();
                },
                onUpdate: update,
            });
            measure();
            update();

            const header = page.querySelector('header');
            let last = window.scrollY;
            ScrollTrigger.create({
                start: 0,
                end: 'max',
                onUpdate: () => {
                    const y = window.scrollY;
                    if (Math.abs(y - last) < 8) return;
                    header?.classList.toggle('is-away', y > last && y > 120);
                    last = y;
                },
            });

            if (reduced) return;

            gsap.set('h1', { visibility: 'hidden' });
            document.fonts.ready.then(() => {
                if (!alive) return;
                context.add(() => {
                    const letters: HTMLElement[] = [];
                    gsap.utils
                        .toArray<HTMLElement>('[data-split]', page)
                        .forEach((heading, index) => {
                            const split = SplitText.create(heading, {
                                type: 'words,chars',
                                charsClass: 'letter',
                            });
                            letters.push(...(split.chars as HTMLElement[]));
                            gsap.from(split.chars, {
                                yPercent: 115,
                                rotate: () => gsap.utils.random(-28, 28),
                                scaleY: 0.3,
                                opacity: 0,
                                duration: 1.1,
                                ease: 'elastic.out(1, .55)',
                                stagger: 0.024,
                                delay: index ? 0 : 0.15,
                                scrollTrigger: index
                                    ? {
                                          trigger: heading,
                                          start: 'top 82%',
                                          toggleActions:
                                              'play none none reverse',
                                      }
                                    : undefined,
                            });
                        });
                    gsap.set('h1', { visibility: 'visible' });

                    // Letters hop as the pointer brushes past them.
                    const resting = new WeakSet<Element>();
                    const brush = (event: PointerEvent) => {
                        for (const letter of letters) {
                            if (resting.has(letter)) continue;
                            const r = letter.getBoundingClientRect();
                            if (r.bottom < 0 || r.top > window.innerHeight)
                                continue;
                            const d = Math.hypot(
                                event.clientX - (r.left + r.width / 2),
                                event.clientY - (r.top + r.height / 2),
                            );
                            if (d > r.height * 0.52) continue;
                            resting.add(letter);
                            gsap.timeline({
                                onComplete: () => void resting.delete(letter),
                            })
                                .to(letter, {
                                    y: -r.height * 0.2,
                                    scaleY: 1.14,
                                    rotate: gsap.utils.random(-9, 9),
                                    duration: 0.14,
                                    ease: 'power2.out',
                                })
                                .to(letter, {
                                    y: 0,
                                    scaleY: 1,
                                    rotate: 0,
                                    duration: 0.9,
                                    ease: 'elastic.out(1, .35)',
                                });
                        }
                    };
                    window.addEventListener('pointermove', brush);
                    return () =>
                        window.removeEventListener('pointermove', brush);
                });
            });

            gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((el) =>
                gsap.from(el, {
                    y: 36,
                    opacity: 0,
                    duration: 0.8,
                    ease: 'power3.out',
                    delay: el.closest('#rumah') ? 0.55 : 0,
                    scrollTrigger: el.closest('#rumah')
                        ? undefined
                        : { trigger: el, start: 'top 90%' },
                }),
            );
        }, page);

        // Buttons lean toward the pointer and squash under a press.
        const undo: (() => void)[] = [];
        if (!reduced)
            gsap.utils
                .toArray<HTMLElement>('[data-magnet]', page)
                .forEach((el) => {
                    const x = gsap.quickTo(el, 'x', {
                        duration: 0.5,
                        ease: 'power3.out',
                    });
                    const y = gsap.quickTo(el, 'y', {
                        duration: 0.5,
                        ease: 'power3.out',
                    });
                    const lean = (e: PointerEvent) => {
                        if (e.pointerType === 'touch') return;
                        const r = el.getBoundingClientRect();
                        x((e.clientX - r.left - r.width / 2) * 0.22);
                        y((e.clientY - r.top - r.height / 2) * 0.32);
                    };
                    const press = () =>
                        gsap.to(el, {
                            scaleX: 1.05,
                            scaleY: 0.86,
                            duration: 0.1,
                            overwrite: 'auto',
                        });
                    const release = () => {
                        gsap.to(el, {
                            scaleX: 1,
                            scaleY: 1,
                            duration: 0.8,
                            ease: 'elastic.out(1.2, .35)',
                            overwrite: 'auto',
                        });
                    };
                    const leave = () => {
                        x(0);
                        y(0);
                        release();
                    };
                    el.addEventListener('pointermove', lean);
                    el.addEventListener('pointerdown', press);
                    el.addEventListener('pointerup', release);
                    el.addEventListener('pointerleave', leave);
                    undo.push(() => {
                        el.removeEventListener('pointermove', lean);
                        el.removeEventListener('pointerdown', press);
                        el.removeEventListener('pointerup', release);
                        el.removeEventListener('pointerleave', leave);
                    });
                });

        const move = (event: PointerEvent) =>
            world.current?.move(event.clientX, event.clientY);
        // `click` rather than `pointerdown`, so a touch scroll never counts as a tap.
        const poke = (event: MouseEvent) => {
            if ((event.target as Element).closest('a, button, footer')) return;
            world.current?.poke(event.clientX, event.clientY);
            navigator.vibrate?.(12);
        };
        window.addEventListener('pointermove', move, { passive: true });
        window.addEventListener('click', poke);

        return () => {
            alive = false;
            window.removeEventListener('pointermove', move);
            window.removeEventListener('click', poke);
            undo.forEach((fn) => fn());
            context.revert();
            world.current?.dispose();
            world.current = null;
        };
    }, []);

    // The cat greets every stop, then goes quiet.
    const speech = line ?? GREETINGS[stop];
    useEffect(() => {
        if (!bubble.current) return;
        const tween = gsap.timeline();
        tween
            .fromTo(
                bubble.current.firstElementChild,
                { scale: 0.4, opacity: 0, rotate: -6 },
                {
                    scale: 1,
                    opacity: 1,
                    rotate: 0,
                    duration: 0.6,
                    ease: 'elastic.out(1.1, .5)',
                },
            )
            .to(
                bubble.current.firstElementChild,
                { scale: 0.7, opacity: 0, duration: 0.25, ease: 'power2.in' },
                line ? 1.4 : 5,
            );
        return () => void tween.kill();
    }, [speech, line]);

    const changePeople = (change: number) => {
        const next = people + change;
        gsap.killTweensOf(count.current);
        if (next < 1 || next > MAX_PEOPLE) {
            world.current?.act('sad');
            say(
                next < 1
                    ? 'Minimal satu orang, ya.'
                    : 'Lebih banyak? Tulis di formulir, ya.',
            );
            gsap.fromTo(
                count.current,
                { x: -9, yPercent: 0, scaleY: 1 },
                { x: 0, duration: 0.6, ease: 'elastic.out(1.4, .2)' },
            );
            return;
        }
        setPeople(next);
        world.current?.setPeople(next, change);
        navigator.vibrate?.(10);
        gsap.fromTo(
            count.current,
            { yPercent: change > 0 ? 35 : -35, scaleY: 0.6, x: 0 },
            {
                yPercent: 0,
                scaleY: 1,
                duration: 0.7,
                ease: 'elastic.out(1.1, .4)',
            },
        );
    };

    const say = (text: string) => {
        setLine(text);
        gsap.delayedCall(1.8, () =>
            setLine((current) => (current === text ? null : current)),
        );
    };

    const petCat = () => {
        pokes.current++;
        if (pokes.current % 5 === 0) {
            world.current?.celebrate();
            say('Hujan beras!');
            return;
        }
        world.current?.act('jump');
        say(POKES[(pokes.current - 1) % POKES.length]);
    };

    const pick = (index: number) => {
        setPicked(index);
        world.current?.pick(index);
        navigator.vibrate?.(10);
    };

    const toggleSound = () => {
        const next = !sound;
        setSoundOn(next);
        world.current?.setSound(next);
    };

    return (
        <div
            ref={root}
            className="home"
            data-scene="loading"
            data-tone={stop === 0 ? 'day' : 'night'}
        >
            <Head title="Zakat Ramadan Masjid Al Munawwar">
                <meta
                    name="description"
                    content="Pra-pendaftaran zakat Ramadan 1448 H Masjid Al Munawwar. Hitung takaran, daftar tanpa akun, dan bawa tiket QR ke amil."
                />
            </Head>

            <canvas ref={canvas} className="home-canvas" aria-hidden="true" />
            <button
                ref={catButton}
                type="button"
                className="home-cat"
                aria-label="Sapa kucing penjaga zakat"
                onClick={petCat}
            />
            <p ref={bubble} className="home-bubble" aria-hidden="true">
                <span>{speech}</span>
            </p>

            <header className="home-header">
                <Link
                    href="/"
                    aria-label="Beranda ElMuza"
                    className="home-logo"
                >
                    <AppLogo />
                </Link>
                <nav aria-label="Navigasi utama">
                    <button
                        type="button"
                        className="home-link home-sound"
                        aria-pressed={sound}
                        onClick={toggleSound}
                    >
                        {sound ? (
                            <Volume2 aria-hidden="true" />
                        ) : (
                            <VolumeX aria-hidden="true" />
                        )}
                        <span className="max-lg:sr-only">Suara</span>
                    </button>
                    <Link href="/meet-zaki" className="home-link">
                        Meet Zaki
                    </Link>
                    <Link href="/informasi-zakat" className="home-link is-wide">
                        Informasi zakat
                    </Link>
                    <Link href="/daftar-zakat/cek-status" className="home-link">
                        Cek status
                    </Link>
                    <Link
                        href={auth.user ? dashboard() : login()}
                        className="home-link is-wide"
                    >
                        {auth.user ? 'Dashboard' : 'Masuk'}
                    </Link>
                </nav>
            </header>

            <main>
                <section id="rumah" data-stop className="stop stop-hero">
                    <h1 data-split>Yuk, antar zakat ke masjid</h1>
                    <div className="hero-side">
                        <p data-rise className="lead">
                            Daftar dari rumah, simpan tiket QR‑nya, lalu
                            serahkan zakatmu ke amil Masjid Al Munawwar. Tanpa
                            akun.
                        </p>
                        <div data-rise className="actions">
                            <Link
                                href="/daftar-zakat"
                                className="cta"
                                data-magnet
                            >
                                <span>Daftar zakat 1448 H</span>
                            </Link>
                            <Link
                                href="/daftar-zakat/cek-status"
                                className="cta is-quiet"
                                data-magnet
                            >
                                <span>Cek status tiket</span>
                            </Link>
                        </div>
                    </div>
                    <img
                        className="flat-cat"
                        src="/images/home/kucing-diam.webp"
                        alt=""
                    />
                </section>

                <section id="takaran" data-stop className="stop stop-side">
                    <div className="panel">
                        <h2 data-split>Ada berapa orang di rumah?</h2>
                        <div
                            data-rise
                            className="stepper"
                            role="group"
                            aria-label="Jumlah orang"
                        >
                            <button
                                type="button"
                                aria-label="Kurangi satu orang"
                                onClick={() => changePeople(-1)}
                                data-magnet
                            >
                                <Minus aria-hidden="true" />
                            </button>
                            <output ref={count}>{people}</output>
                            <button
                                type="button"
                                aria-label="Tambah satu orang"
                                onClick={() => changePeople(1)}
                                data-magnet
                            >
                                <Plus aria-hidden="true" />
                            </button>
                            <p className="result" aria-live="polite">
                                {number.format(people * defaults.rice_quantity)}{' '}
                                {defaults.unit} beras
                            </p>
                        </div>
                        <p data-rise className="lead">
                            Takaran zakat fitrah{' '}
                            {number.format(defaults.rice_quantity)}{' '}
                            {defaults.unit} per orang. Bawa beras sendiri, atau
                            beli di masjid mulai {formatCurrency(riceFrom)} per
                            orang.
                        </p>
                        <div data-rise className="actions">
                            <Link
                                href="/daftar-zakat"
                                className="cta"
                                data-magnet
                            >
                                <span>Daftar zakat fitrah</span>
                            </Link>
                        </div>
                    </div>
                </section>

                <section id="jenis" data-stop className="stop stop-top">
                    <h2 data-split>Empat niat, satu pintu</h2>
                    <p className="niat" aria-live="polite">
                        <strong>{NIAT[picked].name}.</strong>{' '}
                        {NIAT[picked].text}
                    </p>
                    <div
                        className="ketupat-row"
                        role="group"
                        aria-label="Jenis zakat"
                    >
                        {NIAT.map((niat, index) => (
                            <button
                                key={niat.name}
                                type="button"
                                data-ketupat
                                className="ketupat"
                                aria-pressed={picked === index}
                                onClick={() => pick(index)}
                                onFocus={(event) => {
                                    if (
                                        stop !== 2 &&
                                        event.target.matches(':focus-visible')
                                    )
                                        document
                                            .getElementById('jenis')
                                            ?.scrollIntoView();
                                }}
                            >
                                <span>{niat.name}</span>
                            </button>
                        ))}
                    </div>
                </section>

                <section id="tiket" data-stop className="stop-tall">
                    <div className="stop stop-side">
                        <div className="panel">
                            <h2 data-split>Tiga langkah, beres</h2>
                            <ol className="steps">
                                {STEPS.map(({ title, text }, index) => (
                                    <li
                                        key={title}
                                        className={
                                            index === step ? 'is-on' : ''
                                        }
                                    >
                                        <h3>{title}</h3>
                                        <p>{text}</p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </section>

                <section id="masjid" data-stop className="stop stop-top">
                    <h2 data-split>Sampai di Al Munawwar</h2>
                    <p data-rise className="niat">
                        Daftarkan zakatmu sekarang, lalu datang membawa
                        tiketnya.
                    </p>
                    <div data-rise className="actions">
                        <Link
                            href="/daftar-zakat"
                            className="cta is-gold"
                            data-magnet
                        >
                            <span>Daftar zakat 1448 H</span>
                        </Link>
                        <Link
                            href="/informasi-zakat"
                            className="cta is-quiet"
                            data-magnet
                        >
                            <span>Jadwal dan lokasi</span>
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="home-footer">
                <div>
                    <p>
                        ElMuza dibuat oleh Remas Al Munawwar untuk jamaah Masjid
                        Al Munawwar, dan tidak diperjualbelikan.
                    </p>
                    <nav aria-label="Tautan lain">
                        <Link href="/daftar-zakat">Daftar zakat</Link>
                        <Link href="/daftar-zakat/cek-status">Cek status</Link>
                        <Link href="/informasi-zakat">Informasi zakat</Link>
                        <Link href="/meet-zaki">Meet Zaki</Link>
                        <a href="/zakat-live">Zakat Live</a>
                        {auth.user ? (
                            <Link href={dashboard()}>Dashboard</Link>
                        ) : (
                            <>
                                <Link href={login()}>Masuk amil</Link>
                                {canRegister && (
                                    <Link href={register()}>Buat akun</Link>
                                )}
                            </>
                        )}
                    </nav>
                </div>
            </footer>
        </div>
    );
}
