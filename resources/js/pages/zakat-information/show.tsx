import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/bagel-fat-one/latin-400.css';
import '../../../css/zakat-information.css';

import AppLogo from '@/components/app-logo';
import { CAT_SPRITE, CLIPS, COLUMNS, ROWS } from '@/components/home/cat-sprite';
import { formatCurrency } from '@/lib/utils';
import type { PreRegistrationCalculatorConfig } from '@/types';
import { Head, Link } from '@inertiajs/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    CalendarDays,
    MapPin,
    Phone,
    Sparkles,
    Wallet,
    Wheat,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { guidanceFields, serviceFields, type ServiceDetails } from './fields';

const serviceIcons = [CalendarDays, MapPin, Phone, Wallet];
const number = new Intl.NumberFormat('id-ID');
const catReplies = [
    { text: 'Meong! Senang bertemu kamu!', clip: CLIPS.wave },
    { text: 'Semoga berkah, ya!', clip: CLIPS.jump },
    { text: 'Terima kasih sudah berbagi!', clip: CLIPS.salam },
    { text: 'Sampai jumpa di masjid!', clip: CLIPS.think },
];

export default function ShowZakatInformation({
    details,
    calculator,
}: {
    details: ServiceDetails | null;
    calculator: PreRegistrationCalculatorConfig | null;
}) {
    const root = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const catStill = useRef<HTMLImageElement>(null);
    const catSprite = useRef<HTMLSpanElement>(null);
    const catImage = useRef<HTMLImageElement | null>(null);
    const catAnimation = useRef<gsap.core.Timeline | null>(null);
    const catPokes = useRef(0);
    const catRequest = useRef(0);
    const [catLine, setCatLine] = useState('Psst... sapa aku!');

    const greetCat = () => {
        const poke = ++catPokes.current;
        const request = ++catRequest.current;
        const reply = catReplies[(poke - 1) % catReplies.length];
        setCatLine(reply.text);

        catAnimation.current?.kill();
        gsap.set(catSprite.current, { opacity: 0 });
        gsap.set(catStill.current, { opacity: 1 });
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return;

        if (!catImage.current) {
            catImage.current = new Image();
            catImage.current.src = CAT_SPRITE;
        }
        void catImage.current
            .decode()
            .then(() => {
                if (
                    request !== catRequest.current ||
                    !catSprite.current ||
                    !catStill.current
                )
                    return;
                const sprite = catSprite.current;
                const still = catStill.current;
                const timeline = gsap.timeline();
                catAnimation.current = timeline;
                timeline
                    .set(sprite, {
                        opacity: 1,
                        backgroundImage: `url("${CAT_SPRITE}")`,
                    })
                    .set(still, { opacity: 0 });
                let at = 0;
                const loops = 'loops' in reply.clip ? reply.clip.loops : 1;
                for (let loop = 0; loop < loops; loop++) {
                    reply.clip.times.forEach((duration, index) => {
                        const frame = reply.clip.from + index;
                        timeline.set(
                            sprite,
                            {
                                backgroundPosition: `${((frame % COLUMNS) / (COLUMNS - 1)) * 100}% ${(Math.floor(frame / COLUMNS) / (ROWS - 1)) * 100}%`,
                            },
                            at,
                        );
                        at += duration;
                    });
                }
                timeline
                    .set(sprite, { opacity: 0 }, at)
                    .set(still, { opacity: 1 }, at);
            })
            .catch(() => {
                // The still cat and its reply remain available if the sprite cannot load.
            });
    };

    useEffect(() => {
        const page = root.current;
        const surface = canvas.current;
        if (!page || !surface) return;

        const reduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        let alive = true;
        let disposeScene: (() => void) | undefined;
        gsap.registerPlugin(ScrollTrigger);

        const context = gsap.context(() => {
            if (reduced) return;
            gsap.from('[data-info-intro]', {
                y: 28,
                opacity: 0,
                duration: 0.85,
                stagger: 0.12,
                ease: 'power3.out',
            });
            gsap.utils
                .toArray<HTMLElement>('[data-info-reveal]')
                .forEach((item) => {
                    gsap.from(item, {
                        y: 36,
                        opacity: 0,
                        duration: 0.8,
                        ease: 'power3.out',
                        scrollTrigger: {
                            trigger: item,
                            start: 'top 92%',
                            once: true,
                        },
                    });
                });
        }, page);

        // The same woven ketupat as the home page, with a flat illustration underneath
        // for browsers that cannot create a WebGL context.
        const startScene = async () => {
            const [THREE, { createKetupat }] = await Promise.all([
                import('three'),
                import('@/components/home/props'),
            ]);
            if (!alive) return;
            const renderer = new THREE.WebGLRenderer({
                canvas: surface,
                alpha: true,
                antialias: true,
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
            camera.position.set(0, 0, 11);
            scene.add(new THREE.AmbientLight(0xffffff, 2));
            const light = new THREE.DirectionalLight(0xffedc4, 2.5);
            light.position.set(2, 5, 8);
            scene.add(light);
            const ornaments = createKetupat(['#376a3a', '#e8bd5e'], 1.3);
            ornaments.forEach(({ pivot }, index) => {
                pivot.position.set(
                    index === 0 ? -2 : 2,
                    index === 0 ? 1.2 : 0.2,
                    0,
                );
                pivot.scale.setScalar(index === 0 ? 0.8 : 0.6);
                pivot.rotation.z = index === 0 ? -0.18 : 0.2;
                scene.add(pivot);
            });
            const resize = () => {
                const { width, height } = surface.getBoundingClientRect();
                if (!width || !height) return;
                renderer.setSize(width, height, false);
                camera.aspect = width / height;
                camera.updateProjectionMatrix();
                renderer.render(scene, camera);
            };
            const observer = new ResizeObserver(resize);
            observer.observe(surface);
            resize();
            const tick = (time: number) => {
                ornaments.forEach(({ pivot }, index) => {
                    pivot.rotation.z =
                        (index === 0 ? -0.18 : 0.2) +
                        Math.sin(time + index) * 0.09;
                    pivot.rotation.y = Math.sin(time * 0.7 + index) * 0.18;
                });
                renderer.render(scene, camera);
            };
            const visibility = new IntersectionObserver(([entry]) => {
                if (reduced) return;
                if (entry.isIntersecting) gsap.ticker.add(tick);
                else gsap.ticker.remove(tick);
            });
            visibility.observe(surface);
            page.dataset.scene = 'ready';
            disposeScene = () => {
                gsap.ticker.remove(tick);
                observer.disconnect();
                visibility.disconnect();
                const geometries = new Set<
                    InstanceType<typeof THREE.BufferGeometry>
                >();
                const materials = new Set<
                    InstanceType<typeof THREE.Material>
                >();
                scene.traverse((object) => {
                    if (!(object instanceof THREE.Mesh)) return;
                    geometries.add(object.geometry);
                    (Array.isArray(object.material)
                        ? object.material
                        : [object.material]
                    ).forEach((material) => materials.add(material));
                });
                geometries.forEach((geometry) => geometry.dispose());
                materials.forEach((material) => {
                    if (material instanceof THREE.MeshLambertMaterial)
                        material.map?.dispose();
                    material.dispose();
                });
                renderer.dispose();
            };
        };
        startScene().catch(() => {
            // The CSS ornaments and cat remain visible without WebGL.
        });

        const stopCat = () => {
            catRequest.current++;
            catAnimation.current?.kill();
        };
        return () => {
            alive = false;
            stopCat();
            context.revert();
            disposeScene?.();
        };
    }, []);

    return (
        <div ref={root} className="zakat-info">
            <Head title="Informasi Zakat Ramadan 1448 H">
                <meta
                    name="description"
                    content="Informasi layanan dan tarif zakat Ramadan Masjid Al Munawwar."
                />
            </Head>
            <header className="info-header">
                <Link
                    href="/"
                    aria-label="Beranda ElMuza"
                    className="info-logo"
                >
                    <AppLogo />
                </Link>
                <nav aria-label="Navigasi umum">
                    <Link href="/" className="info-nav-link">
                        <ArrowLeft aria-hidden="true" /> <span>Beranda</span>
                    </Link>
                    <Link
                        href="/daftar-zakat/cek-status"
                        className="info-nav-link"
                    >
                        Cek status <ArrowRight aria-hidden="true" />
                    </Link>
                </nav>
            </header>

            <main>
                <section className="info-hero">
                    <div className="info-hero-copy">
                        <p className="info-eyebrow" data-info-intro>
                            <Sparkles aria-hidden="true" /> Panduan zakat ·
                            Ramadan 1448 H
                        </p>
                        <h1 data-info-intro>
                            Yuk, siap
                            <br />
                            <em>berbagi.</em>
                        </h1>
                        <p className="info-hero-description" data-info-intro>
                            Semua yang perlu kamu tahu sebelum menunaikan zakat
                            di Masjid Al Munawwar, ada di sini.
                        </p>
                        <div className="info-hero-actions" data-info-intro>
                            <Link href="/daftar-zakat" className="info-button">
                                Pra-pendaftaran zakat{' '}
                                <ArrowRight aria-hidden="true" />
                            </Link>
                            <a href="#panduan" className="info-text-link">
                                Lihat panduan <ArrowDown aria-hidden="true" />
                            </a>
                        </div>
                    </div>
                    <div className="info-hero-art">
                        <div className="info-art-orbit" aria-hidden="true" />
                        <span
                            className="info-art-star star-one"
                            aria-hidden="true"
                        >
                            ✳
                        </span>
                        <span
                            className="info-art-star star-two"
                            aria-hidden="true"
                        >
                            ✳
                        </span>
                        <span
                            className="info-fallback-ornament ornament-one"
                            aria-hidden="true"
                        >
                            ✦
                        </span>
                        <span
                            className="info-fallback-ornament ornament-two"
                            aria-hidden="true"
                        >
                            ✦
                        </span>
                        <canvas
                            ref={canvas}
                            className="info-art-canvas"
                            aria-hidden="true"
                        />
                        <p className="info-art-bubble" role="status">
                            {catLine}
                        </p>
                        <button
                            type="button"
                            className="info-art-cat"
                            aria-label="Sapa Zaki, kucing teman berbagi"
                            onClick={greetCat}
                        >
                            <img
                                ref={catStill}
                                src="/images/home/kucing-diam.webp"
                                alt=""
                                className="info-cat-still"
                            />
                            <span
                                ref={catSprite}
                                className="info-cat-sprite"
                                aria-hidden="true"
                            />
                        </button>
                        <span className="info-art-caption" aria-hidden="true">
                            COBA SAPA AKU <span>✦</span>
                        </span>
                    </div>
                    <div className="info-hero-bottom">
                        <span>MASJID AL MUNAWWAR</span>
                        <span>
                            RAMADAN 1448 H <span aria-hidden="true">✳</span>
                        </span>
                    </div>
                </section>

                <div className="info-weave" aria-hidden="true" />
                <div id="panduan" className="info-content">
                    {details && calculator ? (
                        <>
                            <section
                                className="info-section info-service"
                                aria-labelledby="service-title"
                            >
                                <div
                                    className="info-section-heading"
                                    data-info-reveal
                                >
                                    <div>
                                        <p className="info-kicker">
                                            <span>01</span> SEBELUM BERANGKAT
                                        </p>
                                        <h2 id="service-title">
                                            Sampai jumpa
                                            <br />
                                            <em>di masjid.</em>
                                        </h2>
                                    </div>
                                    <p>
                                        Catat hal-hal penting ini agar
                                        perjalanan zakatmu lebih tenang.
                                    </p>
                                </div>
                                <div className="info-service-grid">
                                    {serviceFields.map(
                                        ({ key, label }, index) => {
                                            const Icon = serviceIcons[index];
                                            return (
                                                <article
                                                    key={key}
                                                    className="info-service-card"
                                                    data-info-reveal
                                                >
                                                    <div className="info-card-top">
                                                        <span className="info-card-icon">
                                                            <Icon aria-hidden="true" />
                                                        </span>
                                                        <span>
                                                            0{index + 1} / 04
                                                        </span>
                                                    </div>
                                                    <h3>{label}</h3>
                                                    <p>{details[key]}</p>
                                                </article>
                                            );
                                        },
                                    )}
                                </div>
                            </section>

                            <section
                                className="info-section info-fitrah"
                                aria-labelledby="fitrah-title"
                                data-info-reveal
                            >
                                <div className="info-fitrah-intro">
                                    <p className="info-kicker">
                                        <span>02</span> TAKARAN BERBAGI
                                    </p>
                                    <Wheat
                                        className="info-wheat"
                                        aria-hidden="true"
                                    />
                                    <h2 id="fitrah-title">
                                        Sedikit beras,
                                        <br />
                                        <em>besar artinya.</em>
                                    </h2>
                                    <p>
                                        Bawa beras sendiri atau pilih beras yang
                                        tersedia di masjid.
                                    </p>
                                </div>
                                <div className="info-rate-card">
                                    <div className="info-rate-label">
                                        BAWA BERAS SENDIRI{' '}
                                        <Wheat aria-hidden="true" />
                                    </div>
                                    <p className="info-rate-value">
                                        {number.format(
                                            calculator.defaults.rice_quantity,
                                        )}{' '}
                                        <span>{calculator.defaults.unit}</span>
                                    </p>
                                    <p className="info-rate-note">per orang</p>
                                    <div className="info-rate-divider" />
                                    <h3>Pilihan beras masjid</h3>
                                    {calculator.rice_options.length > 0 ? (
                                        <ul className="info-rice-list">
                                            {calculator.rice_options.map(
                                                (rice) => (
                                                    <li key={rice.rice_item_id}>
                                                        <div>
                                                            <strong>
                                                                {rice.name}
                                                            </strong>
                                                            <span>
                                                                {number.format(
                                                                    rice.kg_per_person,
                                                                )}{' '}
                                                                {rice.unit} /
                                                                orang
                                                            </span>
                                                        </div>
                                                        <b>
                                                            {formatCurrency(
                                                                rice.price_per_person,
                                                            )}{' '}
                                                            <small>
                                                                / orang
                                                            </small>
                                                        </b>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    ) : (
                                        <p className="info-rate-empty">
                                            Pilihan beras masjid belum tersedia.
                                            Estimasi pembelian:{' '}
                                            <strong>
                                                {formatCurrency(
                                                    calculator.defaults
                                                        .rice_sales_amount,
                                                )}
                                            </strong>{' '}
                                            untuk{' '}
                                            {number.format(
                                                calculator.defaults
                                                    .rice_sales_quantity,
                                            )}{' '}
                                            {calculator.defaults.unit} per
                                            orang. Konfirmasikan ketersediaan
                                            dengan amil.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section
                                className="info-section info-guidance"
                                aria-labelledby="guidance-title"
                            >
                                <div
                                    className="info-section-heading"
                                    data-info-reveal
                                >
                                    <div>
                                        <p className="info-kicker">
                                            <span>03</span> YANG PERLU DIKETAHUI
                                        </p>
                                        <h2 id="guidance-title">
                                            Biar makin <em>mantap.</em>
                                        </h2>
                                    </div>
                                    <p>Bekal informasi untuk langkah baikmu.</p>
                                </div>
                                <div className="info-guidance-grid">
                                    {guidanceFields.map(
                                        ({ key, label }, index) => (
                                            <article
                                                key={key}
                                                className="info-guidance-card"
                                                data-info-reveal
                                            >
                                                <span className="info-guidance-number">
                                                    0{index + 1} <span>✳</span>
                                                </span>
                                                <h3>{label}</h3>
                                                <p>{details[key]}</p>
                                            </article>
                                        ),
                                    )}
                                </div>
                            </section>
                        </>
                    ) : (
                        <section
                            className="info-section info-pending"
                            aria-labelledby="service-pending"
                            data-info-reveal
                        >
                            <p className="info-kicker">
                                <span>✳</span> SEGERA HADIR
                            </p>
                            <h2 id="service-pending">
                                Sedang kami <em>siapkan.</em>
                            </h2>
                            <p>
                                Informasi layanan belum diterbitkan. Silakan
                                kunjungi kembali halaman ini untuk mengetahui
                                jadwal dan ketentuan layanan Ramadan.
                            </p>
                        </section>
                    )}
                </div>
                <section className="info-last-call">
                    <div data-info-reveal>
                        <p className="info-kicker">
                            <span>✳</span> LANGKAH BAIK DIMULAI DI SINI
                        </p>
                        <h2>
                            Siap berbagi
                            <br />
                            <em>kebaikan?</em>
                        </h2>
                        <p>
                            Isi pra-pendaftaran dari rumah, lalu bawa tiketmu ke
                            masjid.
                        </p>
                        <Link
                            href="/daftar-zakat"
                            className="info-button info-button-light"
                        >
                            Daftar zakat sekarang{' '}
                            <ArrowRight aria-hidden="true" />
                        </Link>
                    </div>
                    <span className="info-last-star" aria-hidden="true">
                        ✳
                    </span>
                </section>
            </main>
            <footer className="info-footer">
                <p>
                    ElMuza <span>✦</span> Masjid Al Munawwar
                </p>
                <nav aria-label="Tautan lain">
                    <Link href="/">Beranda</Link>
                    <Link href="/daftar-zakat/cek-status">Cek status</Link>
                    <a href="/zakat-live">Zakat Live</a>
                </nav>
            </footer>
        </div>
    );
}
