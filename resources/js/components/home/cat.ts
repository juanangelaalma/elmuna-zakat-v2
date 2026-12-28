import * as THREE from 'three';

const COLUMNS = 10;
const ROWS = 8;
const HEIGHT = 3.5;
const WIDTH = (HEIGHT * 384) / 416;
/** Empty strip below the paws, as a share of the frame. */
const FOOT = 7 / 208;

/** First frame and frame seconds of each clip in kucing.webp. */
const CLIPS = {
    idle: { from: 0, times: [1.7, 0.1, 0.09, 0.13, 0.09, 0.1, 0.9] },
    wave: { from: 23, times: [0.14, 0.13, 0.24, 0.13], loops: 3 },
    jump: { from: 27, times: [0.09, 0.1, 0.22, 0.12, 0.14] },
    sad: { from: 32, times: [0.1, 0.1, 0.1, 0.16, 0.5, 0.16, 0.12, 0.2] },
    salam: { from: 40, times: [0.12, 0.14, 0.3, 0.9, 0.2, 0.14] },
    count: {
        from: 46,
        times: [0.15, 0.15, 0.15, 0.15, 0.15, 0.15],
        loops: 2,
    },
    think: { from: 52, times: [0.12, 0.3, 0.5, 0.5, 0.3, 0.12] },
} as const;
const RUN_RIGHT = 7;
const RUN_LEFT = 15;
const LOOK = 58;

export type CatAct = Exclude<keyof typeof CLIPS, 'idle'>;

export function createCat(texture: THREE.Texture) {
    const uniforms = {
        uMap: { value: texture },
        uFrame: { value: new THREE.Vector2() },
        uTint: { value: new THREE.Color('#ffffff') },
    };
    const plane = new THREE.PlaneGeometry(WIDTH, HEIGHT);
    plane.translate(0, HEIGHT * (0.5 - FOOT), 0);
    const mesh = new THREE.Mesh(
        plane,
        new THREE.ShaderMaterial({
            uniforms,
            transparent: true,
            premultipliedAlpha: true,
            vertexShader: /* glsl */ `
                uniform vec2 uFrame;
                varying vec2 vUv;
                void main() {
                    vUv = (uv + uFrame) / vec2(${COLUMNS}., ${ROWS}.);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
                }`,
            fragmentShader: /* glsl */ `
                uniform sampler2D uMap;
                uniform vec3 uTint;
                varying vec2 vUv;
                void main() {
                    vec4 c = texture2D(uMap, vUv, -.6);
                    if (c.a < .02) discard;
                    gl_FragColor = vec4(c.rgb * uTint, c.a);
                }`,
        }),
    );
    mesh.renderOrder = 5;

    const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { uAlpha: { value: 0.5 } },
            vertexShader: `varying vec2 vUv; void main(){ vUv = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
            fragmentShader: `uniform float uAlpha; varying vec2 vUv; void main(){ gl_FragColor = vec4(.04,.07,.04, uAlpha * smoothstep(.5,.1,length(vUv))); }`,
        }),
    );
    shadow.renderOrder = 4;

    let act: CatAct | null = null;
    let time = 0;
    let stride = 0;
    let idleTime = 0;

    const show = (index: number) =>
        uniforms.uFrame.value.set(
            index % COLUMNS,
            ROWS - 1 - Math.floor(index / COLUMNS),
        );

    /** Frame at `t`, or null once a one-shot clip has ended. */
    const frameAt = (name: keyof typeof CLIPS, t: number, loop: boolean) => {
        const clip = CLIPS[name];
        const length = clip.times.reduce((sum, s) => sum + s, 0);
        const loops = 'loops' in clip ? clip.loops : 1;
        if (!loop && t >= length * loops) return null;
        let rest = t % length;
        let i = 0;
        while (i < clip.times.length - 1 && rest > clip.times[i]) {
            rest -= clip.times[i];
            i++;
        }
        return clip.from + i;
    };

    return {
        mesh,
        shadow,
        uniforms,
        height: HEIGHT,
        play(name: CatAct) {
            act = name;
            time = 0;
        },
        update(dt: number, speed: number, look: number | null) {
            time += dt;
            idleTime += dt;
            if (Math.abs(speed) > 1.3) {
                // Paws follow the ground: two frames per unit travelled.
                stride += Math.min(Math.abs(speed) * dt * 1.7, 18 * dt);
                show(
                    (speed > 0 ? RUN_RIGHT : RUN_LEFT) +
                        (Math.floor(stride) % 8),
                );
                if (act !== 'jump') act = null;
                return;
            }
            if (act) {
                const frame = frameAt(act, time, false);
                if (frame !== null) return show(frame);
                act = null;
                idleTime = 0;
            }
            if (look !== null) {
                // Heading 0 looks up, then clockwise in 22.5 degree steps.
                show(
                    LOOK + (Math.round((look / (Math.PI * 2)) * 16 + 16) % 16),
                );
                idleTime = 0;
                return;
            }
            show(frameAt('idle', idleTime, true) ?? 0);
        },
    };
}
