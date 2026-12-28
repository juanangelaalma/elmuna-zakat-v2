import * as THREE from 'three';

type Point = [number, number, number];

const vertexShader = /* glsl */ `
attribute vec3 aHeap;
attribute vec3 aBowl;
attribute vec3 aRing;
attribute vec3 aTicket;
attribute vec3 aMasjid;
attribute vec4 aSeed;
uniform float uP;
uniform float uTime;
uniform float uFill;
uniform float uGather;
uniform float uSize;
uniform vec2 uCell;
uniform vec3 uBowlAt;
uniform vec3 uKetupat[4];
uniform float uTall;
uniform float uPick;
uniform vec3 uRayO;
uniform vec3 uRayD;
uniform float uRayOn;
uniform vec4 uBurst;
uniform float uBurstPower;
varying float vLight;
varying float vInk;
varying float vSeed;

vec3 spin(vec3 v, vec3 k, float a) {
    float c = cos(a), s = sin(a);
    return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c);
}

float ease(float x) { return x * x * (3. - 2. * x); }

vec3 heapAt() {
    vec3 p = aHeap;
    // The airborne share drifts down like slow rain and wraps around.
    float air = step(3.2, aHeap.y);
    p.y = mix(p.y, 3.2 + mod(aHeap.y - 3.2 - uTime * (.25 + aSeed.x * .3), 8.), air);
    p.x += air * sin(uTime * .5 + aSeed.y * 30.) * .5;
    return p;
}

vec3 bowlAt() {
    float fall = clamp((uFill * 1.12 - aSeed.w) / .12, 0., 1.);
    float a = aSeed.x * 6.283 + uTime * (.5 + aSeed.y * .4);
    // Rice still waiting its turn swirls in a loose funnel above the basket.
    float lift = pow(fract(aSeed.z * 7.3 + uTime * .03), 1.4);
    float r = .25 + 2.3 * lift + aSeed.y * .35;
    a += lift * 5.;
    vec3 wait = uBowlAt + vec3(cos(a) * r, 3.4 - uTall * .5 + lift * mix(3.4, 1.7, uTall) + sin(uTime + aSeed.y * 20.) * .15, sin(a) * r * .7);
    vec3 p = mix(wait, aBowl, fall * fall);
    p.xz = mix(wait.xz, aBowl.xz, ease(min(fall * 1.6, 1.)));
    return p;
}

vec3 ringAt() {
    int k = int(aRing.z + .5);
    vec3 c = k == 0 ? uKetupat[0] : k == 1 ? uKetupat[1] : k == 2 ? uKetupat[2] : uKetupat[3];
    float on = 1. - clamp(abs(uPick - aRing.z), 0., 1.);
    float a = aRing.x + uTime * mix(.25, 1.1, on);
    // Portrait has room for a single ring, so every grain follows the chosen ketupat.
    vec3 chosen = mix(uKetupat[0], uKetupat[3], uPick / 3.);
    c = mix(c, chosen, uTall);
    on = max(on, uTall);
    float r = aRing.y * mix(.92, 1.16, on) * mix(1., .8, uTall);
    float tilt = .3 + aRing.z * .12;
    vec3 p = vec3(cos(a) * r, sin(a) * r * sin(tilt), sin(a) * r * cos(tilt));
    return c + p;
}

vec3 ticketAt() {
    float g = ease(clamp(uGather * 1.35 - aSeed.w * .35, 0., 1.));
    float a = aSeed.x * 6.283 + uTime * .35;
    vec3 loose = aTicket + vec3(cos(a) * (1.5 + aSeed.y * 3.), sin(a * 1.3) * (1. + aSeed.z * 1.6), 1.2 + sin(a) * 2.);
    return mix(loose, aTicket, g);
}

vec3 formation(int k) {
    if (k <= 0) return heapAt();
    if (k == 1) return bowlAt();
    if (k == 2) return ringAt();
    if (k == 3) return ticketAt();
    return aMasjid;
}

void main() {
    int k = int(floor(min(uP, 3.999)));
    float raw = clamp((uP - float(k)) * 1.45 - aSeed.z * .45, 0., 1.);
    float t = ease(raw);
    vec3 p = mix(formation(k), formation(k + 1), t);

    // Between stops the grains travel as one loose ribbon beside the cat.
    float air = sin(raw * 3.14159);
    p.y += air * (1.1 + aSeed.x * 2.4 + sin(raw * 9. + aSeed.y * 3.) * .7);
    p.z += air * (aSeed.y - .35) * 4.;

    // Step aside for the pointer.
    vec3 toRay = p - uRayO;
    vec3 away = toRay - uRayD * dot(toRay, uRayD);
    float d2 = dot(away, away);
    p += normalize(away + .001) * uRayOn * .75 * exp(-d2 * 1.6);

    vec3 fromBurst = p - uBurst.xyz;
    float kick = uBurstPower * exp(-uBurst.w * 2.2) * sin(min(uBurst.w * 5., 3.14159)) ;
    float near = exp(-dot(fromBurst, fromBurst) * .06);
    p += normalize(fromBurst + (aSeed.xyz - .5)) * kick * near * (1.5 + aSeed.x * 3.);
    p.y += kick * near * (1. + aSeed.y * 2.);

    float onTicket = k == 3 ? (1. - t) : (k == 2 ? t : 0.);
    float set = onTicket * ease(clamp(uGather * 1.35 - aSeed.w * .35, 0., 1.));
    float onMasjid = k == 3 ? t : 0.;
    float loose = max(air, max(kick * near, k == 2 ? .6 : 0.));

    vec3 axis = normalize(aSeed.yzx - .5 + .001);
    float angle = fract(aSeed.z * 57.) * 6.283 + uTime * (loose * 2.5 + (aHeap.y > 3.2 && uP < .5 ? .8 : 0.));
    angle *= 1. - set;
    float onRing = k == 1 ? t : (k == 2 ? 1. - t : 0.);
    float loosely = uSize * mix(.8, 1.2, aSeed.y) * mix(1., step(aSeed.w, mix(.42, .2, uTall)) * .85, onRing);
    vec3 v = position * mix(vec3(loosely), uCell.xyy, set);
    v = spin(v, axis, angle);
    vec3 n = spin(normal, axis, angle);

    vLight = .84 + .2 * dot(n, normalize(vec3(.4, .8, .5)));
    vInk = set;
    vSeed = fract(aSeed.x * 91.7) + onMasjid * .6 * step(.8, sin(uTime * 1.5 + aSeed.y * 60.));
    gl_Position = projectionMatrix * viewMatrix * vec4(p + v, 1.);
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uGold;
uniform vec3 uInk;
uniform float uStamp;
varying float vLight;
varying float vInk;
varying float vSeed;
void main() {
    vec3 col = mix(uColor, uGold, smoothstep(.86, 1., vSeed) * .75);
    col *= vLight;
    col = mix(col, mix(uInk, vec3(.13, .36, .2), uStamp), vInk);
    gl_FragColor = vec4(col, 1.);
}`;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function heap(count: number, at: THREE.Vector3): Point[] {
    return Array.from({ length: count }, (_, i) => {
        if (i > count * 0.93)
            return [at.x + rand(-19, 14), rand(3.2, 11.2), rand(-9, 5)];
        const r = 2.3 * Math.sqrt(Math.random());
        const a = Math.random() * Math.PI * 2;
        const top = 1.75 * Math.exp(-r * r * 0.42);
        return [
            at.x + Math.cos(a) * r,
            at.y + top * Math.pow(Math.random(), 0.25),
            at.z + Math.sin(a) * r * 0.75,
        ];
    });
}

/** Sorted from the bottom up, so filling by index raises the level. */
function bowl(count: number, at: THREE.Vector3): Point[] {
    const points: Point[] = Array.from({ length: count }, () => {
        const h = Math.pow(Math.random(), 0.8);
        const inside = h < 0.6;
        const max = inside
            ? 1.25 + (h / 0.6) * 0.75
            : 2 * Math.sqrt(Math.max(0, 1 - (h - 0.6) / 0.4));
        // Only the skin of the heap is ever visible.
        const r = max * Math.pow(Math.random(), 0.32);
        const a = Math.random() * Math.PI * 2;
        return [
            at.x + Math.cos(a) * r,
            at.y + 0.2 + h * 2.55,
            at.z + Math.sin(a) * r,
        ];
    });
    return points.sort((p, q) => p[1] - q[1]);
}

function rings(count: number): Point[] {
    return Array.from({ length: count }, (_, i) => [
        Math.random() * Math.PI * 2,
        1.4 + Math.pow(Math.random(), 2.4) * 0.4,
        i % 4,
    ]);
}

function ticket(
    count: number,
    at: THREE.Vector3,
    size: number,
    modules: boolean[][],
): Point[] {
    const n = modules.length;
    const m = size / n;
    const dark: [number, number][] = [];
    modules.forEach((row, y) =>
        row.forEach((on, x) => {
            if (on) dark.push([x, y]);
        }),
    );
    const per = count / dark.length;
    const lanes = Math.ceil(per / 2);
    return Array.from({ length: count }, (_, i) => {
        const [x, y] = dark[i % dark.length];
        const slot = Math.floor(i / dark.length);
        const lane = (slot % lanes) / lanes + 0.5 / lanes;
        const along = (Math.floor(slot / lanes) % 2) / 2 + 0.25;
        return [
            at.x - size / 2 + (x + along) * m,
            at.y + size / 2 - (y + lane) * m,
            at.z + rand(0.03, 0.07),
        ];
    });
}

function alongCurves(
    count: number,
    curves: THREE.Vector3[][],
    at: THREE.Vector3,
    scale: number,
): Point[] {
    const segments: [THREE.Vector3, THREE.Vector3, number][] = [];
    let total = 0;
    for (const curve of curves)
        for (let i = 1; i < curve.length; i++) {
            const length = curve[i].distanceTo(curve[i - 1]);
            total += length;
            segments.push([curve[i - 1], curve[i], total]);
        }
    let s = 0;
    return Array.from({ length: count }, (_, i) => {
        const goal = ((i + Math.random()) / count) * total;
        while (s < segments.length - 1 && segments[s][2] < goal) s++;
        const [a, b, end] = segments[s];
        const length = a.distanceTo(b) || 1;
        const t = THREE.MathUtils.clamp(1 - (end - goal) / length, 0, 1);
        const j = 0.035;
        return [
            at.x + (a.x + (b.x - a.x) * t + rand(-j, j)) * scale,
            at.y + (a.y + (b.y - a.y) * t + rand(-j, j)) * scale,
            at.z + (a.z + (b.z - a.z) * t + rand(-j, j)) * scale,
        ];
    });
}

function shuffle<T>(list: T[]) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}

function cellScale({
    count,
    ticketSize,
    modules,
}: {
    count: number;
    ticketSize: number;
    modules: boolean[][];
}) {
    const m = ticketSize / modules.length;
    const lanes = Math.ceil(count / modules.flat().filter(Boolean).length / 2);
    return new THREE.Vector2((m * 0.4) / 0.095, (m * 0.85) / lanes / 0.036);
}

export function createGrains(options: {
    count: number;
    heapAt: THREE.Vector3;
    bowlAt: THREE.Vector3;
    ticketAt: THREE.Vector3;
    ticketSize: number;
    modules: boolean[][];
    masjidAt: THREE.Vector3;
    masjidScale: number;
    masjidCurves: THREE.Vector3[][];
}) {
    const { count } = options;
    const grain = new THREE.SphereGeometry(1, 6, 4);
    grain.scale(0.095, 0.036, 0.036);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = grain.index;
    geometry.setAttribute('position', grain.getAttribute('position'));
    geometry.setAttribute('normal', grain.getAttribute('normal'));
    geometry.instanceCount = count;

    const add = (name: string, points: number[][], size = 3) =>
        geometry.setAttribute(
            name,
            new THREE.InstancedBufferAttribute(
                new Float32Array(points.flat()),
                size,
            ),
        );
    add('aHeap', shuffle(heap(count, options.heapAt)));
    add('aBowl', bowl(count, options.bowlAt));
    add('aRing', rings(count));
    add(
        'aTicket',
        shuffle(
            ticket(
                count,
                options.ticketAt,
                options.ticketSize,
                options.modules,
            ),
        ),
    );
    add(
        'aMasjid',
        shuffle(
            alongCurves(
                count,
                options.masjidCurves,
                options.masjidAt,
                options.masjidScale,
            ),
        ),
    );
    add(
        'aSeed',
        Array.from({ length: count }, (_, i) => [
            Math.random(),
            Math.random(),
            Math.random(),
            i / count,
        ]),
        4,
    );

    const uniforms = {
        uP: { value: 0 },
        uTime: { value: 0 },
        uFill: { value: 0 },
        uGather: { value: 0 },
        uStamp: { value: 0 },
        uSize: { value: 1 },
        // Grain scale that packs one QR module, two grains wide.
        uCell: { value: cellScale(options) },
        uBowlAt: { value: options.bowlAt },
        uKetupat: {
            value: Array.from({ length: 4 }, () => new THREE.Vector3()),
        },
        uTall: { value: 0 },
        uPick: { value: 0 },
        uRayO: { value: new THREE.Vector3() },
        uRayD: { value: new THREE.Vector3(0, 0, -1) },
        uRayOn: { value: 0 },
        uBurst: { value: new THREE.Vector4(0, 0, 0, 99) },
        uBurstPower: { value: 0 },
        uColor: { value: new THREE.Color('#fff4dd') },
        uGold: { value: new THREE.Color('#f4b04f') },
        uInk: { value: new THREE.Color('#1d1b18') },
    };
    const mesh = new THREE.Mesh(
        geometry,
        new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms }),
    );
    mesh.frustumCulled = false;

    return {
        mesh,
        uniforms,
        burst(at: THREE.Vector3, power: number) {
            uniforms.uBurst.value.set(at.x, at.y, at.z, 0);
            uniforms.uBurstPower.value = power;
        },
        update(dt: number) {
            uniforms.uTime.value += dt;
            uniforms.uBurst.value.w += dt;
        },
    };
}
