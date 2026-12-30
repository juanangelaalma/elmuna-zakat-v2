import gsap from 'gsap';
import * as THREE from 'three';
import { createCat, type CatAct } from './cat';
import { createCloth, restHeight } from './cloth';
import { createGrains } from './grains';
import {
    createBasket,
    createKetupat,
    createMasjid,
    createRoadside,
    createTicket,
    pawTexture,
} from './props';
import { bedug, pluck, pour, setSound, tick } from './sound';

/** World x of each stop: rumah, takaran, jenis, tiket, masjid. */
const STOPS = [0, 34, 68, 102, 138];
const PAWS = 40;

interface Mood {
    top: string;
    horizon: string;
    cloth: string;
    thread: string;
    disc: string;
    /** Disc centre in view units: x -1..1, y 0 (bottom)..1 (top); radius in view heights. */
    sun: [number, number, number];
    bite: number;
    /** How far the motif fades behind text, 0 to 1. */
    quiet: number;
    stars: number;
    light: [number, number, number];
    tint: string;
    sky: string;
    ground: string;
}

/** Late afternoon to night. Every colour is sampled from the spritesheet. */
const MOODS: Mood[] = [
    {
        top: '#ee8a37',
        horizon: '#fbc987',
        cloth: '#2f7443',
        thread: '#f3d389',
        disc: '#fff1d6',
        sun: [0, 0.42, 0.33],
        bite: 0,
        quiet: 0.25,
        stars: 0,
        light: [0.35, 0.8, 0.45],
        tint: '#ffffff',
        sky: '#fff3df',
        ground: '#7a6a3c',
    },
    {
        top: '#9c3420',
        horizon: '#ee8a3f',
        cloth: '#2b683d',
        thread: '#f0c069',
        disc: '#ffd9a0',
        sun: [0.5, 0.24, 0.24],
        bite: 0,
        quiet: 0.6,
        stars: 0,
        light: [0.6, 0.62, 0.3],
        tint: '#ffeeda',
        sky: '#ffd9b0',
        ground: '#6b4226',
    },
    {
        top: '#123a2b',
        horizon: '#d98544',
        cloth: '#22593a',
        thread: '#e9b863',
        disc: '#ffcf8f',
        sun: [0.72, 0.02, 0.16],
        bite: 0,
        quiet: 0.35,
        stars: 0.45,
        light: [0.4, 0.7, 0.55],
        tint: '#f6dfc6',
        sky: '#e8c79a',
        ground: '#28452f',
    },
    {
        top: '#0d1a14',
        horizon: '#256a49',
        cloth: '#1c4d32',
        thread: '#d9ad5c',
        disc: '#ffe9bd',
        sun: [0.02, 0.8, 0.06],
        bite: 1,
        quiet: 0.7,
        stars: 1,
        light: [-0.3, 0.75, 0.6],
        tint: '#e9dcc4',
        sky: '#bcd6bd',
        ground: '#1f3a2a',
    },
    {
        top: '#0b1511',
        horizon: '#c9803a',
        cloth: '#1d5135',
        thread: '#f0bf66',
        disc: '#ffe9bd',
        sun: [0.76, 0.6, 0.085],
        bite: 1,
        quiet: 0.3,
        stars: 1,
        light: [0.2, 0.75, 0.65],
        tint: '#f8e6ca',
        sky: '#f0d2a0',
        ground: '#2a4630',
    },
];

interface Frame {
    /** Camera x offset from the stop, distance, and the height it looks at. */
    x: number;
    z: number;
    y: number;
    cat: number;
}

const WIDE: Frame[] = [
    { x: 0, z: 17, y: 2.9, cat: 0 },
    { x: 1.4, z: 17, y: 3.6, cat: 1.3 },
    { x: 0, z: 17.5, y: 4.1, cat: 0 },
    { x: 1.2, z: 17.5, y: 3.9, cat: 1.2 },
    { x: 0, z: 24.5, y: 6.7, cat: -5.4 },
];
const TALL: Frame[] = [
    { x: 0, z: 23, y: 5, cat: 0 },
    { x: 3.1, z: 25, y: 7.2, cat: 1.1 },
    { x: 0, z: 26, y: 6.2, cat: 0 },
    { x: 4.1, z: 27, y: 7.8, cat: 1.4 },
    { x: 0, z: 39, y: 9.8, cat: -2.6 },
];
/** Where the moon hangs in portrait, clear of the centred copy. */
const TALL_MOON: Record<number, [number, number]> = {
    3: [-0.55, 0.53],
    4: [-0.72, 0.56],
};

const KETUPAT_COLORS = ['#7fb75a', '#f0b84c', '#f08f45', '#fff0d2'];

export interface Anchor {
    x: number;
    y: number;
    size: number;
}

export interface WorldFrame {
    running: boolean;
    cat: Anchor;
    ketupat: Anchor[];
    progress: number;
}

export function createWorld(
    canvas: HTMLCanvasElement,
    options: {
        modules?: boolean[][];
        portrait?: boolean;
        reduced: boolean;
        onReady: () => void;
        onFrame?: (frame: WorldFrame) => void;
    },
) {
    // The palette is authored in display colours, so skip linear conversion.
    THREE.ColorManagement.enabled = false;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 120);
    const hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1.9);
    const sunLight = new THREE.DirectionalLight('#fff0d8', 1.9);
    scene.add(hemi, sunLight, sunLight.target);
    const fog = new THREE.Fog('#ffffff', 22, 62);
    scene.fog = fog;

    // Sky -------------------------------------------------------------------
    const sky = {
        uTop: { value: new THREE.Color() },
        uHorizon: { value: new THREE.Color() },
        uDisc: { value: new THREE.Color() },
        uSun: { value: new THREE.Vector3() },
        uBite: { value: 0 },
        uStars: { value: 0 },
        uAspect: { value: 1 },
        uTime: { value: 0 },
        uShift: { value: 0 },
    };
    const backdrop = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
            uniforms: sky,
            depthTest: false,
            depthWrite: false,
            vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`,
            fragmentShader: /* glsl */ `
                uniform vec3 uTop, uHorizon, uDisc, uSun;
                uniform float uBite, uStars, uAspect, uTime, uShift;
                varying vec2 vUv;
                float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
                void main() {
                    float g = smoothstep(.22, .86, vUv.y);
                    vec3 col = mix(uHorizon, uTop, g);
                    vec2 p = vec2((vUv.x * 2. - 1.) * uAspect * .5, vUv.y);
                    vec2 c = vec2(uSun.x * uAspect * .5, uSun.y);
                    float d = length(p - c);
                    float r = uSun.z;
                    // Printed halo rings, like a batik stamp around the sun.
                    for (float i = 1.; i < 5.; i++) {
                        float ring = r * (1. + i * (.24 + .02 * sin(uTime * .8 + i)));
                        col = mix(col, uDisc, .085 * (1. - smoothstep(ring - .002, ring + .002, d)));
                    }
                    vec2 cell = floor((p + vec2(uShift, 0.)) * 46.);
                    vec2 f = fract((p + vec2(uShift, 0.)) * 46.) - .5;
                    float s = hash(cell);
                    float twinkle = .55 + .45 * sin(uTime * (1. + s * 3.) + s * 40.);
                    col += uDisc * uStars * step(.94, s) * twinkle * smoothstep(.09, .02, abs(f.x) + abs(f.y)) * smoothstep(.35, .7, vUv.y);
                    float disc = 1. - smoothstep(r - .0015, r + .0015, d);
                    vec2 off = c + vec2(.36, .16) * r * uBite + vec2(3., 1.4) * r * (1. - uBite);
                    float bite = smoothstep(r * .84 - .0015, r * .84 + .0015, length(p - off));
                    col = mix(col, uDisc, disc * bite);
                    gl_FragColor = vec4(col, 1.);
                }`,
        }),
    );
    backdrop.frustumCulled = false;
    backdrop.renderOrder = -10;
    scene.add(backdrop);

    // Set pieces --------------------------------------------------------------
    const cloth = createCloth(small ? 0.7 : 1);
    scene.add(cloth.mesh);

    const roadside = createRoadside(STOPS);
    scene.add(roadside.group);

    const basketAt = new THREE.Vector3(STOPS[1] + 5, 0, -0.4);
    basketAt.y = restHeight(basketAt.x, basketAt.z) - 0.05;
    const basket = createBasket();
    basket.position.copy(basketAt);
    scene.add(basket);

    const ticketSize = 4.1;
    const ticketAt = new THREE.Vector3(STOPS[3] + 5.6, 4.35, -0.6);
    const ticket = createTicket(ticketSize);
    ticket.group.position.copy(ticketAt);
    scene.add(ticket.group);

    const masjidScale = 0.92;
    const masjidAt = new THREE.Vector3(STOPS[4], 0.1, -5.2);
    const masjid = createMasjid();
    masjid.group.scale.setScalar(masjidScale);
    masjid.group.position.copy(masjidAt);
    scene.add(masjid.group);

    const ketupat = createKetupat(KETUPAT_COLORS, 1.75);
    ketupat.forEach((k) => scene.add(k.pivot));
    const ropeCurve = new THREE.CatmullRomCurve3();
    const rope = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshBasicMaterial({ color: '#e9c46a' }),
    );
    scene.add(rope);

    const grains = createGrains({
        count: small ? 5200 : 9500,
        heapAt: new THREE.Vector3(5.2, 0, -0.6),
        bowlAt: basketAt,
        ticketAt,
        ticketSize,
        modules: options.modules ?? [[true]],
        masjidAt,
        masjidScale,
        masjidCurves: masjid.curves,
    });
    grains.uniforms.uSize.value = small ? 1.25 : 1;
    scene.add(grains.mesh);

    const paws = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.34, 0.34).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
            map: pawTexture(),
            transparent: true,
            depthWrite: false,
            color: '#f3d389',
        }),
        PAWS,
    );
    paws.frustumCulled = false;
    const prints = Array.from({ length: PAWS }, () => ({
        x: 0,
        z: 0,
        turn: 0,
        age: 99,
    }));
    scene.add(paws);

    const cat = createCat(
        new THREE.TextureLoader().load(
            '/images/home/kucing.webp',
            (texture) => {
                texture.premultiplyAlpha = true;
                texture.anisotropy = 4;
                texture.needsUpdate = true;
                options.onReady();
            },
        ),
    );
    cat.uniforms.uMap.value.premultiplyAlpha = true;
    scene.add(cat.shadow, cat.mesh);

    // State -------------------------------------------------------------------
    const goal = { p: 0, fill: 0, gather: 0, stamp: 0, scan: 0 };
    let p = 0;
    let catX = options.portrait ? 0 : -14;
    let hop = 0;
    let picked = 0;
    let reach = false;
    let printAt = catX;
    let printSide = 1;
    let frames: Frame[] = WIDE;
    let tall = false;
    let width = 1;
    let height = 1;

    const pointer = { x: 0, y: 0, seen: -99, on: 0, vx: 0 };
    const smooth = { x: 0, y: 0 };
    const ray = new THREE.Raycaster();
    const ground = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const colors = { a: new THREE.Color(), b: new THREE.Color() };
    let clock = 0;

    const blend = (
        key:
            | 'top'
            | 'horizon'
            | 'cloth'
            | 'thread'
            | 'disc'
            | 'tint'
            | 'sky'
            | 'ground',
        i: number,
        t: number,
        out: THREE.Color,
    ) =>
        out
            .copy(colors.a.set(MOODS[i][key]))
            .lerp(colors.b.set(MOODS[i + 1][key]), t);
    const mix = THREE.MathUtils.lerp;
    const damp = (from: number, to: number, rate: number, dt: number) =>
        options.reduced ? to : THREE.MathUtils.damp(from, to, rate, dt);

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const aspect = width / height;
        // Short windows leave less sky for the text, so step back and look higher.
        const squeeze = THREE.MathUtils.clamp((800 - height) / 260, 0, 1);
        tall = aspect < 0.85;
        frames = tall
            ? TALL
            : WIDE.map((f) => ({
                  ...f,
                  z: f.z * (1 + squeeze * 0.22),
                  y: f.y + squeeze * 1.9,
              }));
        if (options.portrait) {
            const compact = window.innerWidth < 800;
            const z = compact ? 8.7 : Math.max(9, 10 / aspect);
            frames = [...frames];
            frames[0] = {
                x: compact ? 0 : z * aspect * 0.145,
                y: compact ? 1.95 : 1.65,
                z,
                cat: 0,
            };
        }
        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio, small ? 2 : 1.75),
        );
        renderer.setSize(width, height, false);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        sky.uAspect.value = aspect;
        grains.uniforms.uTall.value = tall ? 1 : 0;
        const gap = tall ? 1.85 : Math.min(3.9, aspect * 2.45);
        ketupat.forEach((k, i) => {
            k.pivot.position.set(STOPS[2] + (i - 1.5) * gap, 0, -0.4);
            k.pivot.scale.setScalar(tall ? 0.82 : 1);
        });
        ropeCurve.points = Array.from({ length: 13 }, (_, i) => {
            const x = (i - 6) * gap * 0.5;
            // The rope dips between knots, and each ketupat ties on at a knot.
            const sag = Math.abs(Math.sin((x / gap + 0.5) * Math.PI));
            return new THREE.Vector3(
                STOPS[2] + x,
                -sag * 0.32 + Math.abs(i - 6) * 0.03,
                -0.4,
            );
        });
        rope.geometry.dispose();
        rope.geometry = new THREE.TubeGeometry(ropeCurve, 90, 0.035, 6);
    }

    /** Where the pointer ray meets the sarung, or null when it hits the sky. */
    function groundAt(clientX: number, clientY: number) {
        ray.setFromCamera(
            new THREE.Vector2(
                (clientX / width) * 2 - 1,
                1 - (clientY / height) * 2,
            ),
            camera,
        );
        const { origin, direction } = ray.ray;
        if (direction.y > -0.02) return null;
        const t = -origin.y / direction.y;
        ground.copy(direction).multiplyScalar(t).add(origin);
        return ground.z > -26 ? ground : null;
    }

    function jump(power = 1) {
        cat.play('jump');
        if (options.reduced) return;
        const state = { y: 0 };
        gsap.timeline({ onUpdate: () => void (hop = state.y) })
            .to(state, {
                y: 1.15 * power,
                duration: 0.26,
                ease: 'power2.out',
                delay: 0.1,
            })
            .to(state, { y: 0, duration: 0.26, ease: 'power2.in' })
            .call(() => cloth.ripple(catX, 0, 0.55 * power));
    }

    function swing(index: number, force: number) {
        ketupat[index].speed += force;
        ketupat[index].glow = 1;
    }

    const project = (at: THREE.Vector3): Anchor => {
        const distance = camera.position.distanceTo(at);
        tmp.copy(at).project(camera);
        return {
            x: (tmp.x * 0.5 + 0.5) * width,
            y: (0.5 - tmp.y * 0.5) * height,
            size:
                height /
                (2 * distance * Math.tan((camera.fov * Math.PI) / 360)),
        };
    };

    function render(_time: number, delta: number) {
        const dt = Math.min(delta / 1000, 0.05);
        const drift = options.reduced ? 0 : dt;
        clock += dt;

        p = damp(p, options.reduced ? Math.round(goal.p) : goal.p, 7, dt);
        const i = Math.min(Math.floor(p), STOPS.length - 2);
        const t = p - i;
        const a = frames[i];
        const b = frames[i + 1];

        // Mood
        const ma = MOODS[i];
        const mb = MOODS[i + 1];
        blend('top', i, t, sky.uTop.value);
        blend('horizon', i, t, sky.uHorizon.value);
        blend('disc', i, t, sky.uDisc.value);
        blend('cloth', i, t, cloth.uniforms.uBase.value);
        blend('thread', i, t, cloth.uniforms.uThread.value);
        blend('tint', i, t, cat.uniforms.uTint.value);
        blend('sky', i, t, hemi.color);
        blend('ground', i, t, hemi.groundColor);
        cloth.uniforms.uHorizon.value.copy(sky.uHorizon.value);
        fog.color.copy(sky.uHorizon.value);
        const narrow = tall ? 0.62 : 1;
        // The sun sinks behind the hills, then the same disc returns as the crescent.
        const setting = i === 2 ? Math.sin(t * Math.PI) * 0.35 : 0;
        const [ax, ay] = (narrow < 1 && TALL_MOON[i]) || ma.sun;
        const [bx, by] = (narrow < 1 && TALL_MOON[i + 1]) || mb.sun;
        sky.uSun.value.set(
            options.portrait
                ? window.innerWidth < 800
                    ? 0
                    : -0.46
                : mix(ax, bx, t),
            mix(ay, by, i === 2 ? t * t : t) - setting,
            mix(ma.sun[2], mb.sun[2], t) * narrow,
        );
        sky.uBite.value =
            i === 2
                ? THREE.MathUtils.smoothstep(t, 0.35, 0.6)
                : mix(ma.bite, mb.bite, t);
        sky.uStars.value = mix(ma.stars, mb.stars, t);
        cloth.uniforms.uQuiet.value = mix(ma.quiet, mb.quiet, t);
        sky.uTime.value += drift;
        const light = cloth.uniforms.uLight.value;
        light
            .set(
                mix(ma.light[0], mb.light[0], t),
                mix(ma.light[1], mb.light[1], t),
                mix(ma.light[2], mb.light[2], t),
            )
            .normalize();
        const night = THREE.MathUtils.smoothstep(p, 1.4, 3);
        hemi.intensity = mix(2.3, 2.1, night);
        sunLight.intensity = mix(1.6, 1.5, night);
        (roadside.bulbs.material as THREE.MeshBasicMaterial).color
            .set('#8a6a3c')
            .lerp(
                colors.a.set('#ffe2a0'),
                THREE.MathUtils.smoothstep(p, 0.5, 1.6),
            );

        // Camera
        const active = clock - pointer.seen < 3 ? 1 : 0;
        pointer.on = damp(pointer.on, active, 5, dt);
        smooth.x = damp(smooth.x, pointer.x, 4, dt);
        smooth.y = damp(smooth.y, pointer.y, 4, dt);
        const sway = options.reduced ? 0 : 0.45;
        const camX = mix(STOPS[i] + a.x, STOPS[i + 1] + b.x, t);
        const pull = Math.sin(t * Math.PI) * 2.5;
        const lookY = mix(a.y, b.y, t);
        camera.position.set(
            camX + smooth.x * sway,
            lookY + 0.9 + smooth.y * sway * 0.6,
            mix(a.z, b.z, t) + pull,
        );
        camera.lookAt(camX, lookY, 0);
        camera.updateMatrixWorld();
        sky.uShift.value = camX * 0.004;
        sunLight.position.set(camX + light.x * 20, light.y * 20, light.z * 20);
        sunLight.target.position.set(camX, 0, 0);
        sunLight.target.updateMatrixWorld();

        // Cat
        const pickedX = ketupat[picked].pivot.position.x;
        const rest = (index: number) =>
            index === 2 ? pickedX : STOPS[index] + frames[index].cat;
        const targetX = mix(rest(i), rest(i + 1), t);
        const before = catX;
        catX = damp(catX, targetX, 4.5, dt);
        if (options.reduced) catX = targetX;
        const speed = options.reduced
            ? 0
            : (catX - before) / Math.max(dt, 0.001);
        const catY = cloth.heightAt(catX, 0.2);
        cat.mesh.position.set(catX, catY + hop, 0.2);
        cat.mesh.rotation.z = damp(
            cat.mesh.rotation.z,
            THREE.MathUtils.clamp(-speed * 0.006, -0.12, 0.12),
            8,
            dt,
        );
        cat.shadow.position.set(catX, catY + 0.05, 0.25);
        cat.shadow.scale.setScalar(1.15 - Math.min(hop, 2) * 0.25);
        if (reach && Math.abs(targetX - catX) < 0.35 && Math.abs(p - 2) < 0.3) {
            reach = false;
            jump(1.15);
            gsap.delayedCall(0.32, () => {
                swing(picked, (Math.random() > 0.5 ? 1 : -1) * 2.6);
                grains.burst(grains.uniforms.uKetupat.value[picked], 0.7);
            });
        }

        tmp.set(catX, catY + cat.height * 0.72, 0.2);
        const head = project(tmp);
        let look: number | null = null;
        const dx = pointer.x * 0.5 * width + width / 2 - head.x;
        const dy = height / 2 - pointer.y * 0.5 * height - head.y;
        if (active && Math.hypot(dx, dy) > head.size * 0.9)
            look = Math.atan2(dx, -dy);
        cat.update(
            options.reduced ? 0 : dt,
            speed,
            options.reduced ? null : look,
        );

        // Paw prints on the cloth
        if (Math.abs(catX - printAt) > 0.62 && !options.reduced) {
            const print = prints.reduce((old, q) =>
                q.age > old.age ? q : old,
            );
            Object.assign(print, {
                x: catX,
                z: 0.42 + printSide * 0.17,
                turn: speed > 0 ? -Math.PI / 2 : Math.PI / 2,
                age: 0,
            });
            printAt = catX;
            printSide *= -1;
        }
        prints.forEach((print, index) => {
            print.age += dt;
            const s = Math.max(0, 1 - print.age / 4.5);
            tmp.set(
                print.x,
                s > 0 ? cloth.heightAt(print.x, print.z) + 0.035 : -50,
                print.z,
            );
            matrix.compose(
                tmp,
                quaternion.setFromAxisAngle(up, print.turn),
                ground.set(s, s, s),
            );
            paws.setMatrixAt(index, matrix);
        });
        paws.instanceMatrix.needsUpdate = true;

        // Ketupat pendulums
        const hang = THREE.MathUtils.smoothstep(
            1 - Math.abs(p - 2),
            0.35,
            0.95,
        );
        const ropeY = mix(16, tall ? 7.4 : 6.15, hang);
        rope.position.y = ropeY;
        rope.visible = hang > 0;
        const anchors = ketupat.map((k, index) => {
            const wind = Math.sin(clock * 1.1 + index * 1.7) * 0.16;
            k.speed += (-k.angle * 7.5 + wind - k.speed * 0.75) * drift;
            k.angle = THREE.MathUtils.clamp(
                k.angle + k.speed * drift,
                -0.75,
                0.75,
            );
            k.glow = damp(k.glow, index === picked ? 0.55 : 0, 2.5, dt);
            k.pivot.rotation.z = k.angle;
            k.pivot.position.y = ropeY + 0.06;
            k.body.rotation.y = damp(
                k.body.rotation.y,
                index === picked ? Math.sin(clock * 1.4) * 0.5 : smooth.x * 0.3,
                5,
                dt,
            );
            k.body.scale.setScalar(1 + k.glow * 0.2);
            k.pivot.visible = hang > 0;
            k.pivot.updateMatrixWorld();
            k.body.getWorldPosition(grains.uniforms.uKetupat.value[index]);
            return project(grains.uniforms.uKetupat.value[index]);
        });

        // Ticket and masjid rise out of the cloth
        const ticketUp = THREE.MathUtils.smoothstep(
            1 - Math.abs(p - 3),
            0.25,
            0.85,
        );
        ticket.group.visible = ticketUp > 0.001;
        ticket.group.position.y = mix(-6, ticketAt.y, ticketUp);
        const scan = ticket.scan.material as THREE.ShaderMaterial;
        scan.uniforms.uAlpha.value =
            Math.sin(THREE.MathUtils.clamp(goal.scan, 0, 1) * Math.PI) > 0.02
                ? 1
                : 0;
        ticket.scan.position.y = mix(
            ticketSize / 2,
            -ticketSize / 2,
            goal.scan,
        );
        const rise = THREE.MathUtils.smoothstep(p, 3.1, 3.8);
        masjid.group.visible = rise > 0;
        masjid.group.position.y = mix(-10, masjidAt.y, rise);

        // Rice
        const g = grains.uniforms;
        g.uP.value = p;
        g.uFill.value = damp(g.uFill.value, goal.fill, 2.6, dt);
        g.uGather.value = damp(g.uGather.value, goal.gather, 6, dt);
        g.uStamp.value = damp(g.uStamp.value, goal.stamp, 6, dt);
        g.uPick.value = damp(g.uPick.value, picked, 7, dt);
        const hit = groundAt(
            (pointer.x * 0.5 + 0.5) * width,
            (0.5 - pointer.y * 0.5) * height,
        );
        g.uRayO.value.copy(ray.ray.origin);
        g.uRayD.value.copy(ray.ray.direction);
        g.uRayOn.value = options.reduced ? 0 : pointer.on;
        const touch = cloth.uniforms.uPointer.value;
        if (hit && !options.reduced) {
            touch.x = damp(touch.x, hit.x, 12, dt);
            touch.y = damp(touch.y, hit.z, 12, dt);
        }
        touch.z = damp(
            touch.z,
            hit && !options.reduced ? pointer.on : 0,
            6,
            dt,
        );

        roadside.time.value += drift;
        cloth.update(drift, camX);
        grains.update(drift);
        renderer.render(scene, camera);
        options.onFrame?.({
            running: Math.abs(speed) > 1.3,
            cat: head,
            ketupat: anchors,
            progress: p,
        });
        watchFrameRate(delta);
    }

    // Step the resolution down once if the device cannot hold 40 fps.
    let slow = 0;
    let counted = 0;
    function watchFrameRate(delta: number) {
        if (counted > 240 || clock < 2 || delta > 400) return;
        counted++;
        if (delta > 25) slow++;
        if (counted === 120 && slow > 70) {
            renderer.setPixelRatio(1);
            renderer.setSize(width, height, false);
        }
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    gsap.ticker.add(render);

    return {
        /** Position on the road, 0 (home) to 4 (masjid). */
        setProgress(value: number) {
            goal.p = value;
        },
        /** Position inside the three-step stop, 0 to 1. */
        setSteps(value: number) {
            const s = THREE.MathUtils.smoothstep;
            goal.gather = s(value, 0.06, 0.5);
            goal.scan = THREE.MathUtils.clamp((value - 0.62) / 0.24, 0, 1);
            const stamped = value > 0.86 ? 1 : 0;
            if (stamped && !goal.stamp) {
                cat.play('salam');
                bedug();
                grains.burst(ticketAt, 0.12);
            }
            goal.stamp = stamped;
        },
        setPeople(count: number, change: number) {
            goal.fill = 0.42 + 0.58 * Math.min(1, (count - 1) / 11);
            if (change > 0) {
                jump(0.7);
                pour();
            } else if (change < 0) cat.play('count');
        },
        pick(index: number) {
            if (index !== picked) pluck(index);
            picked = index;
            reach = true;
        },
        act(name: CatAct) {
            if (name !== 'jump') return cat.play(name);
            jump();
            pluck(Math.floor(clock * 3));
        },
        setSound(on: boolean) {
            setSound(on);
            bedug();
        },
        /** Rice rain around the cat. */
        celebrate() {
            jump(2);
            bedug();
            grains.burst(tmp.set(catX + 4.8, 0, -0.6).clone(), 5);
            for (let i = 0; i < 4; i++)
                gsap.delayedCall(0.5 + i * 0.16, () =>
                    cloth.ripple(catX, 0, 1),
                );
        },
        move(clientX: number, clientY: number) {
            const x = (clientX / width) * 2 - 1;
            pointer.vx = x - pointer.x;
            pointer.x = x;
            pointer.y = 1 - (clientY / height) * 2;
            pointer.seen = clock;
            if (Math.abs(p - 2) > 0.5) return;
            grains.uniforms.uKetupat.value.forEach((at, index) => {
                const k = project(at);
                if (Math.hypot(k.x - clientX, k.y - clientY) < k.size * 1.2) {
                    ketupat[index].speed += THREE.MathUtils.clamp(
                        pointer.vx * 9,
                        -0.5,
                        0.5,
                    );
                    if (ketupat[index].glow < 0.2) tick();
                    ketupat[index].glow = Math.max(ketupat[index].glow, 0.4);
                }
            });
        },
        poke(clientX: number, clientY: number) {
            if (options.reduced) return;
            const hit = groundAt(clientX, clientY);
            if (hit) {
                cloth.ripple(hit.x, hit.z, 1);
                grains.burst(tmp.set(hit.x, 0.4, hit.z).clone(), 0.8);
                bedug();
                if (Math.abs(hit.x - catX) < 5 && hit.z > -6)
                    gsap.delayedCall(Math.abs(hit.x - catX) / 9, () =>
                        jump(0.8),
                    );
            } else {
                const at = ray.ray.at(camera.position.z, new THREE.Vector3());
                grains.burst(at, 0.8);
                pluck(Math.floor((clientX / width) * 6));
            }
        },
        dispose() {
            setSound(false);
            THREE.ColorManagement.enabled = true;
            gsap.ticker.remove(render);
            observer.disconnect();
            scene.traverse((object) => {
                if (!(object instanceof THREE.Mesh)) return;
                object.geometry.dispose();
                for (const material of [object.material].flat()) {
                    (material as THREE.MeshBasicMaterial).map?.dispose();
                    material.dispose();
                }
            });
            cat.uniforms.uMap.value.dispose();
            renderer.dispose();
        },
    };
}

export type World = ReturnType<typeof createWorld>;
