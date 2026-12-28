# Landing page notes

The home page (`/`) is one walk from kampung to masjid. Scrolling moves the cat along a runner woven into a giant sarung, and the sky goes from late afternoon to a Ramadan night.

## Where things live

- `resources/js/pages/welcome.tsx`: copy, links, scroll position, and GSAP motion for the HTML.
- `resources/js/components/home/world.ts`: the Three.js scene, camera framing, and the colours of each stop (`MOODS`, `WIDE`, `TALL`).
- `cloth.ts`, `grains.ts`, `cat.ts`, `props.ts`, `sound.ts` (same folder): sarung shader, rice, sprite animation, ketupat/basket/ticket/masjid, and optional sound.
- `resources/css/home.css`: styles, all scoped under `.home`.
- `public/images/home/kucing.webp`: the cat atlas, 10 × 8 cells of 384 × 416 px. `CLIPS` in `cat.ts` maps frames to actions.

## Rules to keep

- `welcome.tsx` must load `world.ts` with `import()` only. A shared static import makes Vite merge the page into a common chunk, and Laravel then cannot find the page in its manifest.
- `restHeight()` in `cloth.ts` and `rest()` in its shader must stay identical, or the cat floats above the cloth.
- Takaran and prices come from the pre-registration calculator. Do not hard-code them.
- `prefers-reduced-motion` stops the idle motion, and `data-scene="flat"` styles the page when WebGL is missing.
