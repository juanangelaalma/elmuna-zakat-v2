import AppLogo from '@/components/app-logo';
import type { World } from '@/components/home/world';
import { askZaki, intentions, type Answer } from '@/lib/zaki';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/bagel-fat-one/latin-400.css';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUp,
    ArrowUpRight,
    BookOpen,
    ChevronRight,
    Coins,
    HandHeart,
    Moon,
    PawPrint,
    Wheat,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const topics = [
    {
        name: 'Zakat fitrah',
        icon: Wheat,
        question: 'Siapa yang wajib membayar zakat fitrah?',
    },
    {
        name: 'Zakat mal',
        icon: Coins,
        question: 'Bagaimana cara menghitung zakat mal?',
    },
    {
        name: 'Fidyah',
        icon: Moon,
        question: 'Siapa yang perlu membayar fidyah?',
    },
    {
        name: 'Infaq',
        icon: HandHeart,
        question: 'Apa bedanya infaq dan zakat?',
    },
];

export default function MeetZaki() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const world = useRef<World | null>(null);
    const [ready, setReady] = useState(false);
    const [draft, setDraft] = useState('');
    const [reply, setReply] = useState<{
        question: string;
        answer: Answer;
    } | null>(null);
    const [reading, setReading] = useState<string | null>(null);
    const answer = reading ? intentions[reading] : reply?.answer;

    useEffect(() => {
        const element = canvas.current;
        if (!element || !element.getContext('webgl2', { antialias: true }))
            return;
        let disposed = false;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        void import('@/components/home/world').then(({ createWorld }) => {
            if (disposed) return;
            world.current = createWorld(element, {
                portrait: true,
                reduced,
                onReady: () => {
                    if (disposed) return;
                    setReady(true);
                    if (!reduced) world.current?.act('wave');
                },
            });
        });
        return () => {
            disposed = true;
            world.current?.dispose();
            world.current = null;
        };
    }, []);

    function ask(question: string) {
        const result = askZaki(question, reading ?? reply?.answer.title);
        if (typeof result === 'string') setReading(result);
        else {
            setReading(null);
            setReply({ question, answer: result });
        }
        setDraft('');
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
            world.current?.act(typeof result === 'string' ? 'salam' : 'think');
    }

    return (
        <main
            lang="id"
            className="relative isolate flex min-h-svh flex-col items-center bg-[#316b40] text-[#29241f] min-[800px]:justify-center"
            style={{ fontFamily: 'Plus Jakarta Sans Variable, sans-serif' }}
            onPointerMove={(e) => world.current?.move(e.clientX, e.clientY)}
        >
            <Head title="Meet Zaki" />
            <div
                className="fixed inset-0 -z-10 h-[44svh] bg-linear-to-b from-[#ee8a37] to-[#fbc987] min-[800px]:h-full"
                aria-hidden="true"
            >
                {!ready && (
                    <img
                        alt=""
                        src="/images/home/kucing-diam.webp"
                        className="absolute top-[54%] left-1/2 h-[62%] -translate-1/2 min-[800px]:left-[27%]"
                    />
                )}
                <canvas
                    ref={canvas}
                    className={`size-full ${ready ? '' : 'opacity-0'}`}
                />
            </div>
            <header className="absolute inset-x-0 top-0 flex items-center justify-between px-[5%] py-4 min-[800px]:py-6">
                <Link
                    href="/"
                    className="flex items-center gap-2 [&>span]:text-inherit"
                >
                    <AppLogo />
                </Link>
                <Link
                    href="/"
                    className="flex items-center gap-2 rounded-full bg-[#fff7e6] px-4 py-2.5 text-sm font-bold hover:bg-white"
                >
                    <ArrowLeft size={17} />
                    Beranda
                </Link>
            </header>
            <section className="relative mt-[39svh] mb-5 w-[94%] max-w-[540px] rounded-[32px] bg-[#fff9ec] p-5 shadow-[0_7px_0_#edd7ad,0_20px_50px_#49220930] min-[800px]:my-24 min-[800px]:ml-[45%] min-[800px]:w-[45%] min-[800px]:p-[clamp(24px,3vw,44px)]">
                <div className="absolute top-[48%] -left-4 hidden size-10 rotate-45 rounded-lg bg-[#fff9ec] min-[800px]:block" />
                <div className="relative flex items-center justify-between gap-2">
                    <h1
                        style={{ fontFamily: 'Bagel Fat One, sans-serif' }}
                        className="text-[clamp(2rem,4vw,3.6rem)] leading-none tracking-tight"
                    >
                        Meet <span className="text-[#287044]">Zaki</span>
                    </h1>
                    <button
                        type="button"
                        aria-pressed={!!reading}
                        className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#fce3ad] px-3 py-2.5 text-xs font-extrabold hover:bg-[#ffd385] sm:text-sm"
                        onClick={() =>
                            setReading(
                                reading
                                    ? null
                                    : reply && intentions[reply.answer.title]
                                      ? reply.answer.title
                                      : 'Fitrah',
                            )
                        }
                    >
                        <BookOpen size={17} />
                        {reading ? 'Tanya Zaki' : 'Baca niat'}
                    </button>
                </div>
                <div
                    aria-live="polite"
                    className="relative my-5 space-y-3 text-[15px] leading-relaxed"
                >
                    {!answer ? (
                        <p className="text-base">
                            Assalamu’alaikum! Aku Zaki, teman belajarmu. Mau
                            tanya apa hari ini?
                        </p>
                    ) : (
                        <>
                            {reading && (
                                <div className="flex flex-wrap gap-1">
                                    {Object.keys(intentions).map((k) => (
                                        <button
                                            key={k}
                                            aria-pressed={reading === k}
                                            className="cursor-pointer rounded-full px-2.5 py-2 text-xs font-bold hover:bg-[#efe5cd] aria-pressed:bg-[#24643f] aria-pressed:text-white"
                                            onClick={() => setReading(k)}
                                        >
                                            {k}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <h2 className="font-extrabold wrap-anywhere">
                                {reading ? answer.title : reply?.question}
                            </h2>
                            {answer.arabic && (
                                <p
                                    lang="ar"
                                    dir="rtl"
                                    className="font-serif text-[26px] leading-loose text-[#24643f]"
                                >
                                    {answer.arabic}
                                </p>
                            )}
                            {answer.latin && (
                                <p className="text-sm italic">{answer.latin}</p>
                            )}
                            <p>{answer.text}</p>
                            <div className="flex items-center justify-between text-sm font-bold text-[#23623c]">
                                {answer.source && (
                                    <a
                                        href={answer.source}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 hover:underline"
                                    >
                                        Rujukan NU Online{' '}
                                        <ArrowUpRight size={16} />
                                    </a>
                                )}
                                {!reading && (
                                    <button
                                        className="ml-auto cursor-pointer hover:underline"
                                        onClick={() => setReply(null)}
                                    >
                                        Semua topik
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>
                {!reading &&
                    (!reply || answer?.title === 'Pertanyaan lain') && (
                        <div className="mb-5 grid grid-cols-2 gap-2.5">
                            {topics.map(({ name, icon: Icon, question }) => (
                                <button
                                    key={name}
                                    className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[#e4d9bf] bg-white/70 px-3 py-4 text-sm font-bold transition-colors hover:border-[#327748] hover:bg-[#eef6df] sm:text-base"
                                    onClick={() => ask(question)}
                                >
                                    <Icon
                                        size={20}
                                        className="text-[#307344]"
                                    />
                                    {name}
                                    <ChevronRight
                                        className="ml-auto opacity-50"
                                        size={15}
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (draft.trim()) ask(draft.trim());
                    }}
                    className="relative flex items-center gap-2 rounded-full border-2 border-[#316a43] bg-white p-1.5 pl-4 focus-within:ring-4 focus-within:ring-[#316a43]/20"
                >
                    <PawPrint size={19} className="text-[#65816d]" />
                    <input
                        aria-label="Pertanyaan untuk Zaki"
                        placeholder="Tanya Zaki di sini…"
                        maxLength={250}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        className="min-w-0 flex-1 bg-transparent outline-none"
                    />
                    <button
                        aria-label="Kirim pertanyaan"
                        disabled={!draft.trim()}
                        className="grid size-11 cursor-pointer place-items-center rounded-full bg-[#226340] text-white enabled:hover:bg-[#16422b] disabled:cursor-default"
                    >
                        <ArrowUp />
                    </button>
                </form>
            </section>
        </main>
    );
}
