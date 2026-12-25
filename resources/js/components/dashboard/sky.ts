import {
    AmbientLight,
    DirectionalLight,
    ExtrudeGeometry,
    Mesh,
    MeshStandardMaterial,
    OrthographicCamera,
    Scene,
    Shape,
    WebGLRenderer,
} from 'three';

// Render only during the entrance and pointer interaction.
export function mountSky(
    canvas: HTMLCanvasElement,
    banner: HTMLElement,
    context: WebGL2RenderingContext,
    gsap: typeof import('gsap').gsap,
) {
    const renderer = new WebGLRenderer({
        canvas,
        context,
        alpha: true,
        antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    camera.position.z = 10;
    const sunlight = new DirectionalLight(0xfff4dc, 2.8);
    sunlight.position.set(-3, 5, 4);
    scene.add(new AmbientLight(0xffefda, 1.5), sunlight);

    const star = new Shape();
    star.moveTo(0, 1);
    star.quadraticCurveTo(0.08, 0.1, 0.72, 0);
    star.quadraticCurveTo(0.08, -0.1, 0, -1);
    star.quadraticCurveTo(-0.08, -0.1, -0.72, 0);
    star.quadraticCurveTo(-0.08, 0.1, 0, 1);
    const geometry = new ExtrudeGeometry(star, {
        depth: 0.12,
        bevelSize: 0.04,
        bevelThickness: 0.06,
        bevelSegments: 2,
    });
    const material = new MeshStandardMaterial({
        color: 0xffdc81,
        metalness: 0.15,
        roughness: 0.3,
    });
    const stars = [
        [0.41, 0.25, 9],
        [0.47, 0.19, 4],
        [0.55, 0.67, 6],
        [0.61, 0.14, 8],
        [0.66, 0.24, 4],
        [0.82, 0.13, 5],
        [0.9, 0.3, 10],
        [0.94, 0.18, 4],
    ].map(([x, y, size]) => {
        const mesh = new Mesh(geometry, material);
        mesh.scale.setScalar(size);
        scene.add(mesh);
        return { mesh, x, y, size, home: { x, y, size } };
    });
    const tilt = { x: 0, y: 0, progress: 0 };
    function draw() {
        const { clientWidth: width, clientHeight: height } = canvas;
        stars.forEach(({ mesh, x, y, size }) => {
            mesh.position.set(
                x * width + tilt.x * size,
                (1 - y) * height + tilt.y * size,
                0,
            );
            mesh.rotation.set(
                tilt.y * 0.5,
                tilt.x * 0.9,
                (1 - tilt.progress) * 1.6 + tilt.x * 0.3,
            );
            mesh.scale.setScalar(size * tilt.progress);
        });
        renderer.render(scene, camera);
    }
    const observer = new ResizeObserver(() => {
        const { clientWidth: width, clientHeight: height } = canvas;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.left = 0;
        camera.right = width;
        camera.bottom = 0;
        camera.top = height;
        camera.updateProjectionMatrix();
        draw();
    });
    observer.observe(canvas);
    const move = (event?: PointerEvent) => {
        const bounds = banner.getBoundingClientRect();
        gsap.to(tilt, {
            x: event
                ? ((event.clientX - bounds.left) / bounds.width) * 2 - 1
                : 0,
            y: event
                ? 1 - ((event.clientY - bounds.top) / bounds.height) * 2
                : 0,
            duration: 0.7,
            overwrite: 'auto',
            ease: 'power3.out',
            onUpdate: draw,
        });
    };
    const reset = () => move();
    // Render the whole burst once per frame, even as the stars settle at different times.
    let burst: gsap.core.Timeline | undefined;
    const scatter = (event: PointerEvent) => {
        const bounds = canvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        burst?.kill();
        const timeline = gsap.timeline({ onUpdate: draw });
        burst = timeline;
        stars.forEach((star, index) => {
            timeline.fromTo(
                star,
                { x, y, size: 0 },
                {
                    ...star.home,
                    duration: 0.75 + index * 0.065,
                    ease: 'power3.out',
                },
                0,
            );
        });
    };
    gsap.to(tilt, {
        progress: 1,
        duration: 1,
        ease: 'back.out(1.6)',
        onUpdate: draw,
    });
    banner.addEventListener('pointermove', move);
    banner.addEventListener('pointerleave', reset);
    canvas.addEventListener('pointerdown', scatter);
    return () => {
        canvas.removeEventListener('pointerdown', scatter);
        burst?.kill();
        banner.removeEventListener('pointermove', move);
        banner.removeEventListener('pointerleave', reset);
        observer.disconnect();
        gsap.killTweensOf(tilt);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
    };
}
