import * as THREE from 'three';

const RIPPLES = 6;

/** Resting shape of the sarung. Keep in sync with `rest()` in the shader below. */
export function restHeight(x: number, z: number) {
    const smooth = (a: number, b: number, v: number) => {
        const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
    };
    const back = smooth(3, 30, -z);
    const front = smooth(2, 12, z);
    const off = smooth(1.6, 6, Math.abs(z));
    return (
        0.1 * Math.sin(x * 0.55) +
        off *
            (0.42 * Math.sin(x * 0.42 + z * 0.5) +
                0.3 * Math.sin(x * 0.21 - z * 0.35 + 1.7)) +
        back *
            (0.2 +
                1.1 * Math.sin(x * 0.13 + z * 0.11) +
                0.7 * Math.sin(x * 0.29 + 2.1)) -
        front * 1.2
    );
}

const vertexShader = /* glsl */ `
uniform float uTime;
uniform vec4 uRipples[${RIPPLES}];
uniform vec3 uPointer;
varying vec3 vWorld;
varying vec3 vNormalW;

float rest(vec2 p) {
    float back = smoothstep(3., 30., -p.y);
    float front = smoothstep(2., 12., p.y);
    float off = smoothstep(1.6, 6., abs(p.y));
    return .1 * sin(p.x * .55)
        + off * (.42 * sin(p.x * .42 + p.y * .5) + .3 * sin(p.x * .21 - p.y * .35 + 1.7))
        + back * (.2 + 1.1 * sin(p.x * .13 + p.y * .11) + .7 * sin(p.x * .29 + 2.1))
        - front * 1.2;
}

float height(vec2 p) {
    float h = rest(p) + .05 * sin(p.x * .9 + p.y * .7 - uTime * 1.3);
    for (int i = 0; i < ${RIPPLES}; i++) {
        vec4 r = uRipples[i];
        float d = distance(p, r.xy) - r.z * 7.;
        h += r.w * .55 * exp(-r.z * 1.7) * cos(d * 2.4) * exp(-d * d * .35);
    }
    vec2 q = p - uPointer.xy;
    h += uPointer.z * .5 * exp(-dot(q, q) * .55);
    return h;
}

void main() {
    vec4 w = modelMatrix * vec4(position, 1.);
    float h = height(w.xz);
    const float e = .12;
    vNormalW = normalize(vec3(h - height(w.xz + vec2(e, 0.)), e, h - height(w.xz + vec2(0., e))));
    w.y = h;
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uBase;
uniform vec3 uThread;
uniform vec3 uHorizon;
uniform vec3 uLight;
uniform vec3 uPointer;
uniform float uTime;
uniform float uQuiet;
varying vec3 vWorld;
varying vec3 vNormalW;

// Stitched line. The footprint comes from the caller, because fwidth() breaks at tile seams.
float line(float v, float w, float f) {
    return (1. - smoothstep(w, w + f, abs(v))) * (1. - smoothstep(.1, .5, f));
}

// Tenun from the cat's sarung: diamond columns split by narrow bands of small diamonds.
float motif(vec2 p, vec2 fp) {
    float u = fract(p.x / 2.) * 2.;
    vec2 f = vec2(u - .72, (fract(p.y / 1.5) - .5) * 1.5);
    float d = abs(f.x) / .56 + abs(f.y) / .74;
    float w = fp.x / .56 + fp.y / .74;
    float g = max(line(d - .94, .03, w), line(d - .62, .05, w));
    g = max(g, line(d, .2, w));
    vec2 k = vec2(abs(f.x) - .56, abs(f.y) - .75);
    g = max(g, line(abs(k.x) + abs(k.y), .09, fp.x + fp.y));
    vec2 s = vec2(u - 1.7, (fract(p.y / .5) - .5) * .5);
    g = max(g, line(abs(s.x) + abs(s.y) - .11, .018, fp.x + fp.y));
    for (int i = 0; i < 4; i++) {
        float x = i == 0 ? .04 : i == 1 ? 1.4 : i == 2 ? 1.47 : 1.93;
        g = max(g, line(u - x, .011, fp.x));
    }
    return g;
}

void main() {
    vec3 n = normalize(vNormalW);
    vec2 p = vWorld.xz;

    vec2 fp = fwidth(p);
    float edge = abs(p.y) - 1.55;
    float inPath = 1. - smoothstep(0., fp.y, edge);
    float zig = abs(fract(p.x * 1.6) - .5) * .4;
    float band = max(line(edge, .03, fp.y), line(edge + .42, .02, fp.y));
    band = max(band, line(edge + .31 - zig, .025, fp.y + fp.x * .6));
    vec2 m = vec2((fract(p.x / 1.7) - .5) * 1.7, p.y);
    band = max(band, line(abs(m.x) * .7 + abs(m.y) - .3, .022, fp.x + fp.y));
    // Behind text the cloth quietens so words stay readable.
    float calm = mix(1., 1. - uQuiet, smoothstep(-1.5, -3., p.y));
    float gold = max(motif(p, fp) * (1. - inPath) * .8 * calm, band * inPath);
    gold *= .8 + .2 * sin((p.x + p.y) * 46.) * (1. - smoothstep(.02, .08, fp.x + fp.y));

    float weaveFade = 1. - smoothstep(.2, 1.2, fwidth(p.x * 34.) + fwidth(p.y * 34.));
    float weave = sin(p.x * 34.) * sin(p.y * 34.) * weaveFade;

    vec3 view = normalize(cameraPosition - vWorld);
    float lam = clamp(dot(n, uLight), 0., 1.);
    float spec = pow(max(dot(n, normalize(uLight + view)), 0.), 18.);
    float sheen = pow(1. - max(dot(n, view), 0.), 3.);

    vec2 q = p - uPointer.xy;
    float touch = uPointer.z * exp(-dot(q, q) * .16);

    vec3 base = uBase * mix(1., .72, inPath) * (1. + weave * .09);
    vec3 col = mix(base, uThread, gold * (.62 + .38 * lam));
    col *= .3 + .82 * lam * lam + .1 * lam;
    col += uThread * spec * (.08 + gold * .5);
    col += uBase * sheen * .35;
    col += uThread * touch * (gold * .75 + .1);

    float dist = length(vWorld - cameraPosition);
    col = mix(col, uHorizon, smoothstep(20., 58., dist) * .92);
    gl_FragColor = vec4(col, 1.);
}`;

export function createCloth(detail: number) {
    const width = 100;
    const depth = 60;
    const segX = Math.round(210 * detail);
    const segZ = Math.round(110 * detail);
    const cell = width / segX;
    const geometry = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, 0, -depth / 2 + 17);

    const ripples = Array.from(
        { length: RIPPLES },
        () => new THREE.Vector4(0, 0, 99, 0),
    );
    const uniforms = {
        uTime: { value: 0 },
        uQuiet: { value: 0 },
        uRipples: { value: ripples },
        uPointer: { value: new THREE.Vector3(0, 0, 0) },
        uBase: { value: new THREE.Color() },
        uThread: { value: new THREE.Color() },
        uHorizon: { value: new THREE.Color() },
        uLight: { value: new THREE.Vector3(0, 1, 0) },
    };
    const mesh = new THREE.Mesh(
        geometry,
        new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms }),
    );
    mesh.frustumCulled = false;

    let next = 0;
    return {
        mesh,
        uniforms,
        ripple(x: number, z: number, strength: number) {
            ripples[next].set(x, z, 0, strength);
            next = (next + 1) % RIPPLES;
        },
        /** Live height of the runner under the cat. */
        heightAt(x: number, z: number) {
            let h =
                restHeight(x, z) +
                0.05 * Math.sin(x * 0.9 + z * 0.7 - uniforms.uTime.value * 1.3);
            for (const r of ripples) {
                const d = Math.hypot(x - r.x, z - r.y) - r.z * 7;
                h +=
                    r.w *
                    0.55 *
                    Math.exp(-r.z * 1.7) *
                    Math.cos(d * 2.4) *
                    Math.exp(-d * d * 0.35);
            }
            return h;
        },
        update(dt: number, cameraX: number) {
            uniforms.uTime.value += dt;
            for (const r of ripples) r.z += dt;
            // Move in whole cells so vertices never slide over the folds.
            mesh.position.x = Math.round(cameraX / cell) * cell;
        },
    };
}

export type Cloth = ReturnType<typeof createCloth>;
