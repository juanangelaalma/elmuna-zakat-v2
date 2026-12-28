import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { restHeight } from './cloth';

const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

function canvasTexture(
    size: number,
    draw: (ctx: CanvasRenderingContext2D, size: number) => void,
) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    draw(canvas.getContext('2d')!, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
}

/** Over-under palm leaf weave, in greys so each object can tint it. */
function weaveTexture(strips: number) {
    return canvasTexture(512, (ctx, size) => {
        const s = size / strips;
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(0, 0, size, size);
        for (let y = 0; y < strips; y++)
            for (let x = 0; x < strips; x++) {
                const over = (x + y) % 2 === 0;
                const g = over
                    ? ctx.createLinearGradient(x * s, 0, (x + 1) * s, 0)
                    : ctx.createLinearGradient(0, y * s, 0, (y + 1) * s);
                const mid = over ? '#ffffff' : '#c9c9c9';
                g.addColorStop(0, '#7d7d7d');
                g.addColorStop(0.25, mid);
                g.addColorStop(0.75, mid);
                g.addColorStop(1, '#7d7d7d');
                ctx.fillStyle = g;
                ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
                ctx.fillStyle = 'rgba(0,0,0,.14)';
                if (over) ctx.fillRect(x * s + s * 0.48, y * s + 2, 2, s - 4);
                else ctx.fillRect(x * s + 2, y * s + s * 0.48, s - 4, 2);
            }
    });
}

function tint(geometry: THREE.BufferGeometry, color: string) {
    const c = new THREE.Color(color);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const n = flat.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return flat;
}

const lambert = (options: THREE.MeshLambertMaterialParameters = {}) =>
    new THREE.MeshLambertMaterial(options);

// Ketupat -------------------------------------------------------------------

export interface Ketupat {
    pivot: THREE.Group;
    body: THREE.Mesh;
    angle: number;
    speed: number;
    drop: number;
    glow: number;
}

export function createKetupat(colors: string[], drop: number): Ketupat[] {
    const map = weaveTexture(6);
    const shell = new THREE.BoxGeometry(1.55, 1.55, 0.7, 8, 8, 3);
    const pos = shell.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
        // Pinch the rim so the box puffs up like packed rice.
        const x = pos.getX(i) / 0.775;
        const y = pos.getY(i) / 0.775;
        pos.setZ(
            i,
            pos.getZ(i) *
                (1.25 - 0.95 * Math.pow(Math.max(Math.abs(x), Math.abs(y)), 3)),
        );
    }
    shell.rotateZ(Math.PI / 4);
    shell.computeVertexNormals();

    const ribbon = (side: number) => {
        const g = new THREE.PlaneGeometry(0.16, 1.5, 1, 14);
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
            const t = 0.5 - p.getY(i) / 1.5;
            p.setXYZ(
                i,
                p.getX(i) * (1 - t * 0.7) +
                    side * (0.08 + Math.sin(t * 2.6) * 0.34),
                -1 - t * 1.35,
                Math.sin(t * 5) * 0.12,
            );
        }
        g.computeVertexNormals();
        return g;
    };

    return colors.map((color) => {
        const material = lambert({ map, color, side: THREE.DoubleSide });
        const leaf = lambert({ color, side: THREE.DoubleSide });
        const pivot = new THREE.Group();
        const body = new THREE.Mesh(shell, material);
        body.position.y = -drop;
        body.add(
            new THREE.Mesh(ribbon(1), leaf),
            new THREE.Mesh(ribbon(-1), leaf),
        );
        const cord = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.02, drop - 1, 5),
            new THREE.MeshBasicMaterial({ color: '#e9c46a' }),
        );
        cord.position.y = -(drop - 1) / 2;
        pivot.add(body, cord);
        return { pivot, body, angle: 0, speed: 0, drop, glow: 0 };
    });
}

// Rice basket ----------------------------------------------------------------

export function createBasket() {
    const map = weaveTexture(8);
    map.repeat.set(7, 1.4);
    const group = new THREE.Group();
    const wall = new THREE.Mesh(
        new THREE.LatheGeometry(
            [
                [0, 0.02],
                [1.15, 0.02],
                [1.35, 0.2],
                [1.75, 0.85],
                [2.08, 1.6],
            ].map(([x, y]) => new THREE.Vector2(x, y)),
            48,
        ),
        lambert({ map, color: '#e0a052', side: THREE.DoubleSide }),
    );
    const rim = new THREE.Mesh(
        new THREE.TorusGeometry(2.09, 0.1, 8, 64).rotateX(Math.PI / 2),
        lambert({ color: '#2f6b3f' }),
    );
    rim.position.y = 1.62;
    const belt = new THREE.Mesh(
        new THREE.TorusGeometry(1.79, 0.06, 8, 64).rotateX(Math.PI / 2),
        lambert({ color: '#2f6b3f' }),
    );
    belt.position.y = 0.85;
    group.add(wall, rim, belt);
    return group;
}

// QR ticket -------------------------------------------------------------------

export function createTicket(size: number) {
    const w = size + 0.9;
    const h = size + 2.3;
    const r = 0.35;
    const cut = 0.28;
    const seam = -h / 2 + 1.35;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false);
    s.lineTo(w / 2, seam - cut);
    s.absarc(w / 2, seam, cut, -Math.PI / 2, Math.PI / 2, true);
    s.lineTo(w / 2, h / 2 - r);
    s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false);
    s.lineTo(-w / 2 + r, h / 2);
    s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-w / 2, seam + cut);
    s.absarc(-w / 2, seam, cut, Math.PI / 2, -Math.PI / 2, true);
    s.lineTo(-w / 2, -h / 2 + r);
    s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false);

    const group = new THREE.Group();
    const card = new THREE.Mesh(
        new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }),
        new THREE.MeshBasicMaterial({ color: '#fff1d6' }),
    );
    // The QR sits in the upper part, so its centre is the group's origin.
    card.position.set(0, -h / 2 + size / 2 + 0.45 - 0.0, -0.13);
    const label = canvasTexture(1024, (ctx, px) => {
        ctx.clearRect(0, 0, px, px);
        ctx.fillStyle = '#23512f';
        ctx.textAlign = 'center';
        ctx.font = '150px "Bagel Fat One", sans-serif';
        ctx.fillText('Tiket zakat', px / 2, 150);
        ctx.fillStyle = '#7a4a1c';
        ctx.font = '600 62px "Plus Jakarta Sans Variable", sans-serif';
        ctx.fillText('Masjid Al Munawwar, 1448 H', px / 2, 255);
    });
    const text = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ map: label, transparent: true }),
    );
    const seamY = card.position.y + seam;
    text.position.set(0, seamY - 0.05 - size / 2 + size * 0.02, 0.03);
    for (let i = 0; i < 17; i++) {
        const dash = new THREE.Mesh(
            new THREE.PlaneGeometry(0.16, 0.04),
            new THREE.MeshBasicMaterial({ color: '#c9a56b' }),
        );
        dash.position.set((i / 16 - 0.5) * (w - 1.1), seamY, 0.02);
        group.add(dash);
    }
    const scan = new THREE.Mesh(
        new THREE.PlaneGeometry(size + 0.7, 0.9),
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { uAlpha: { value: 0 } },
            vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
            fragmentShader: `uniform float uAlpha; varying vec2 vUv; void main(){
                float core = smoothstep(.06,.0,abs(vUv.y-.08));
                float trail = smoothstep(1.,.08,vUv.y) * step(.08, vUv.y);
                gl_FragColor = vec4(.96,.45,.1, uAlpha * max(core, trail * .4)); }`,
        }),
    );
    scan.position.z = 0.25;
    group.add(card, text, scan);
    return { group, scan };
}

// Masjid ----------------------------------------------------------------------

function onion(radius: number) {
    const curve = new THREE.SplineCurve(
        [
            [1, 0],
            [1.13, 0.28],
            [1.14, 0.58],
            [1, 0.92],
            [0.72, 1.24],
            [0.38, 1.52],
            [0.12, 1.8],
            [0, 2.15],
        ].map(([x, y]) => new THREE.Vector2(x * radius, y * radius)),
    );
    return curve
        .getPoints(22)
        .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
}

function circle(radius: number, y: number, at = v(0, 0)) {
    return Array.from({ length: 41 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2;
        return v(at.x + Math.cos(a) * radius, y, at.z + Math.sin(a) * radius);
    });
}

/** Pointed arch standing on y = 0. */
function archPoints(width: number, height: number) {
    const spring = height * 0.55;
    const points = [v(-width / 2, 0), v(-width / 2, spring)];
    for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        points.push(
            v(
                (-width / 2) * Math.cos((t * Math.PI) / 2) ** 0.8,
                spring +
                    (height - spring) * Math.sin((t * Math.PI) / 2) ** 1.25,
            ),
        );
    }
    const right = points.slice(0, -1).map((p) => v(-p.x, p.y));
    return [...points, ...right.reverse()];
}

/** Solid masjid plus the curves the rice grains outline like festive lights. */
export function createMasjid() {
    const group = new THREE.Group();
    const curves: THREE.Vector3[][] = [];
    const parts: THREE.BufferGeometry[] = [];
    const wall = '#e7cfa6';
    const trim = '#2f6b3f';
    const domeColor = '#e8903f';

    const box = (
        w: number,
        h: number,
        d: number,
        x: number,
        y: number,
        z: number,
        color: string,
    ) => {
        parts.push(
            tint(
                new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z),
                color,
            ),
        );
        for (const top of [y, y + h])
            curves.push([
                v(x - w / 2, top, z + d / 2 + 0.04),
                v(x + w / 2, top, z + d / 2 + 0.04),
            ]);
        for (const side of [-1, 1])
            curves.push([
                v(x + (side * w) / 2, y, z + d / 2 + 0.04),
                v(x + (side * w) / 2, y + h, z + d / 2 + 0.04),
            ]);
    };
    const dome = (
        radius: number,
        x: number,
        y: number,
        z: number,
        ribs: number,
    ) => {
        const profile = onion(radius);
        parts.push(
            tint(
                new THREE.LatheGeometry(profile, 32).translate(x, y, z),
                domeColor,
            ),
        );
        parts.push(
            tint(
                new THREE.CylinderGeometry(
                    radius * 1.02,
                    radius * 1.02,
                    radius * 0.24,
                    32,
                ).translate(x, y - radius * 0.1, z),
                trim,
            ),
        );
        for (let i = 0; i < ribs; i++) {
            const a = (i / ribs) * Math.PI * 2;
            curves.push(
                profile.map((p) =>
                    v(
                        x + Math.cos(a) * p.x * 1.02,
                        y + p.y,
                        z + Math.sin(a) * p.x * 1.02,
                    ),
                ),
            );
        }
        curves.push(circle(radius * 1.05, y, v(x, 0, z)));
        const tip = y + radius * 2.15;
        const s = radius * 0.28;
        curves.push([v(x, tip - 0.1, z), v(x, tip + s, z)]);
        // Crescent finial
        for (const [r, shift] of [
            [s, 0],
            [s * 0.72, s * 0.34],
        ])
            curves.push(
                Array.from({ length: 24 }, (_, i) => {
                    const a = -0.35 + (i / 23) * (Math.PI + 0.7) + Math.PI;
                    return v(
                        x + Math.cos(a) * r,
                        tip + s * 2 + Math.sin(a) * r + shift,
                        z,
                    );
                }),
            );
    };

    box(10, 0.35, 6, 0, -0.25, 0, trim);
    box(9.2, 2.9, 5, 0, 0.1, 0, wall);
    box(9.6, 0.3, 5.3, 0, 3, 0, trim);
    box(4.9, 1, 4, 0, 3.3, 0, wall);
    dome(1.95, 0, 4.55, 0, 16);
    dome(0.72, -3.45, 3.5, 0.9, 8);
    dome(0.72, 3.45, 3.5, 0.9, 8);
    for (const side of [-1, 1]) {
        const x = side * 6.1;
        parts.push(
            tint(
                new THREE.CylinderGeometry(0.42, 0.55, 6.6, 12).translate(
                    x,
                    3.2,
                    0,
                ),
                wall,
            ),
        );
        for (const y of [2.1, 4.3, 6.4]) {
            parts.push(
                tint(
                    new THREE.CylinderGeometry(0.72, 0.58, 0.24, 12).translate(
                        x,
                        y,
                        0,
                    ),
                    trim,
                ),
            );
            curves.push(circle(0.74, y + 0.14, v(x, 0, 0)));
        }
        for (const edge of [-1, 1])
            curves.push([
                v(x + edge * 0.56, 0, 0.1),
                v(x + edge * 0.44, 6.4, 0.1),
            ]);
        dome(0.5, x, 6.65, 0, 6);
    }
    const body = new THREE.Mesh(
        mergeGeometries(
            parts.map((p) => {
                p.deleteAttribute('uv');
                return p;
            }),
        ),
        lambert({ vertexColors: true }),
    );
    group.add(body);

    const glow = new THREE.MeshBasicMaterial({ color: '#ffcf70' });
    const arch = (w: number, h: number, x: number, y: number, z: number) => {
        const points = archPoints(w, h);
        const mesh = new THREE.Mesh(
            new THREE.ShapeGeometry(
                new THREE.Shape(points.map((p) => new THREE.Vector2(p.x, p.y))),
            ),
            glow,
        );
        mesh.position.set(x, y, z);
        group.add(mesh);
        curves.push(
            points.map((p) => v(p.x * 1.12 + x, p.y * 1.05 + y, z + 0.05)),
        );
    };
    arch(1.7, 2.45, 0, 0.12, 2.54);
    for (const x of [-3.7, -2.1, 2.1, 3.7]) arch(0.95, 1.75, x, 0.45, 2.54);
    for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) arch(0.4, 0.62, x, 3.45, 2.04);

    return { group, curves };
}

// Kampung roadside --------------------------------------------------------------

export function createRoadside(stops: number[]) {
    const group = new THREE.Group();
    const parts: THREE.BufferGeometry[] = [];
    const lamps: THREE.Vector3[] = [];
    const flags: { x: number; z: number; color: string }[] = [];
    let seed = 7;
    const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };

    const palm = (x: number, z: number, scale: number) => {
        const y = restHeight(x, z) - 0.2;
        const lean = (rnd() - 0.5) * 1.6;
        const curve = new THREE.QuadraticBezierCurve3(
            v(0, 0),
            v(lean * 0.2, 2.6),
            v(lean, 5.2),
        );
        const local: THREE.BufferGeometry[] = [
            tint(new THREE.TubeGeometry(curve, 8, 0.15, 6), '#8a5a33'),
        ];
        for (let i = 0; i < 9; i++) {
            const leaf = new THREE.PlaneGeometry(2.9, 0.62, 8, 2);
            const p = leaf.getAttribute('position');
            for (let j = 0; j < p.count; j++) {
                const t = p.getX(j) / 2.9 + 0.5;
                const w =
                    p.getY(j) *
                    Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI) *
                    1.2;
                p.setXYZ(
                    j,
                    t * 2.7,
                    Math.sin(t * 1.9) * 0.75 - t * t * 1.75 - Math.abs(w) * 0.5,
                    w,
                );
            }
            leaf.rotateY((i / 9) * Math.PI * 2 + rnd());
            leaf.translate(lean, 5.15, 0);
            local.push(tint(leaf, i % 2 ? '#3f8a4d' : '#2f6b3f'));
        }
        for (let i = 0; i < 3; i++)
            local.push(
                tint(
                    new THREE.SphereGeometry(0.2, 8, 6).translate(
                        lean + Math.cos(i * 2) * 0.25,
                        4.95,
                        Math.sin(i * 2) * 0.25,
                    ),
                    '#d98a3b',
                ),
            );
        local.forEach((g) =>
            parts.push(g.scale(scale, scale, scale).translate(x, y, z)),
        );
    };

    const house = (x: number, z: number, scale: number, color: string) => {
        const y = restHeight(x, z) - 0.25;
        const roof = (
            r1: number,
            r2: number,
            h: number,
            at: number,
            c: string,
        ) =>
            tint(
                new THREE.CylinderGeometry(r1, r2, h, 4, 1)
                    .rotateY(Math.PI / 4)
                    .scale(1.35, 1, 1)
                    .translate(0, at, 0),
                c,
            );
        const local = [
            tint(
                new THREE.BoxGeometry(3.6, 1.7, 2.5).translate(0, 0.85, 0),
                color,
            ),
            roof(1.5, 2.45, 0.7, 2.05, '#b4532a'),
            roof(0.55, 1.5, 0.95, 2.87, '#9c4221'),
            tint(
                new THREE.BoxGeometry(0.75, 1.2, 0.08).translate(0, 0.6, 1.26),
                '#2f6b3f',
            ),
            tint(
                new THREE.BoxGeometry(0.6, 0.6, 0.08).translate(
                    -1.15,
                    0.95,
                    1.26,
                ),
                '#ffd98a',
            ),
            tint(
                new THREE.BoxGeometry(0.6, 0.6, 0.08).translate(
                    1.15,
                    0.95,
                    1.26,
                ),
                '#ffd98a',
            ),
        ];
        local.forEach((g) =>
            parts.push(g.scale(scale, scale, scale).translate(x, y, z)),
        );
    };

    const last = stops.length - 1;
    for (let i = 0; i < last; i++) {
        const a = stops[i];
        const span = stops[i + 1] - a;
        // Keep the stage around each stop clear; dress the stretch between them.
        house(a + span * 0.43, -8.5, 1.15, i % 2 ? '#f0c99a' : '#f6e3c0');
        house(a + span * 0.56, -9.5, 1.3, i % 2 ? '#dba27a' : '#e9b98a');
        palm(a + span * 0.37, -5.5, 0.95);
        palm(a + span * 0.5, -6.5, 1.15);
        palm(a + span * 0.61, -5, 0.85);
        palm(a + span * 0.5, 5.6, 0.8);
        palm(a + 15.5, -13, 1.25);
        ['#e8903f', '#fff1d6', '#c8432a', '#e9c46a'].forEach((color, j) =>
            flags.push({ x: a + span * (0.36 + j * 0.09), z: -2.9, color }),
        );
        const from = a + span * 0.32;
        const to = a + span * 0.68;
        for (let j = 0; j <= 18; j++) {
            const t = j / 18;
            const sag = Math.abs(Math.sin(t * Math.PI * 3));
            lamps.push(v(from + (to - from) * t, 5.2 - sag * 0.9, -3.4));
        }
    }

    // A small neighbourhood behind the rice at the starting stop.
    house(12.5, -11, 1.2, '#f6e3c0');
    palm(9, -9, 1);
    palm(-13.5, -12, 1.2);

    const solid = new THREE.Mesh(
        mergeGeometries(
            parts.map((p) => {
                p.deleteAttribute('uv');
                return p;
            }),
        ),
        lambert({ vertexColors: true, side: THREE.DoubleSide }),
    );
    group.add(solid);

    const bulbs = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.09, 8, 6),
        new THREE.MeshBasicMaterial({ color: '#ffd98a' }),
        lamps.length,
    );
    lamps.forEach((p, i) =>
        bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p)),
    );
    bulbs.frustumCulled = false;
    group.add(bulbs);

    // Umbul-umbul: tall kampung banners that ripple in the wind.
    const time = { value: 0 };
    const cloth = new THREE.PlaneGeometry(0.62, 4.2, 4, 24).translate(
        0.31,
        0,
        0,
    );
    const pole = new THREE.CylinderGeometry(0.035, 0.05, 5, 6);
    const poleMaterial = lambert({ color: '#6b4526' });
    for (const flag of flags) {
        const material = lambert({ color: flag.color, side: THREE.DoubleSide });
        material.onBeforeCompile = (shader) => {
            shader.uniforms.uTime = time;
            shader.vertexShader =
                `uniform float uTime;\n${shader.vertexShader}`.replace(
                    '#include <begin_vertex>',
                    `#include <begin_vertex>
                float reach = position.x / .62;
                transformed.z += sin(position.y * 1.8 + position.x * 3. - uTime * 3.2) * .22 * reach;
                transformed.x += sin(position.y * 1.1 + 1.) * .16 + pow(max(position.y + .6, 0.), 2.) * .06;
                transformed.x *= 1. - smoothstep(-1.2, -2.1, position.y) * .8 * reach;`,
                );
        };
        const y = restHeight(flag.x, flag.z);
        const banner = new THREE.Mesh(cloth, material);
        banner.position.set(flag.x, y + 2.9, flag.z);
        const stick = new THREE.Mesh(pole, poleMaterial);
        stick.position.set(flag.x, y + 2.4, flag.z);
        group.add(banner, stick);
    }

    return { group, time, bulbs };
}

export function pawTexture() {
    return canvasTexture(128, (ctx) => {
        ctx.fillStyle = '#fff';
        const pad = (x: number, y: number, rx: number, ry: number, a = 0) => {
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
            ctx.fill();
        };
        pad(64, 82, 30, 25);
        pad(26, 52, 12, 16, -0.4);
        pad(50, 30, 12, 17, -0.1);
        pad(78, 30, 12, 17, 0.1);
        pad(102, 52, 12, 16, 0.4);
    });
}
