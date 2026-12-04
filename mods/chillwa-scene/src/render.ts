import { AmbientLight, DirectionalLight, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { addLandscape } from './landscape.ts';
import { panorama, stage } from './layout.ts';
import { addTheater } from './theater.ts';
import { addTrees } from './trees.ts';

export function createTheaterView(canvas: HTMLCanvasElement | OffscreenCanvas) {
    const renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        stencil: false,
        powerPreference: 'low-power',
    });
    renderer.setClearColor(0, 0);

    const scene = new Scene();
    const camera = new OrthographicCamera(
        -panorama.width / 2,
        panorama.width / 2,
        panorama.height / 2,
        -panorama.height / 2,
        1,
        1600,
    );
    camera.position.set(stage.width / 2, -stage.height / 2, 1000);
    const waterTime = addLandscape(scene);
    const fill = new AmbientLight('#c4d0f4', 0.92);
    const light = new DirectionalLight('#ffd0a0', 1.82);
    light.position.set(-200, 700, 650);
    scene.add(fill, light);
    addTrees(scene);
    addTheater(scene);
    renderer.compile(scene, camera);

    const drawn = { width: 0, height: 0, time: -Infinity };
    return (width: number, height: number, elapsedMs: number, still: boolean) => {
        const resized = width !== drawn.width || height !== drawn.height;
        // 水面のゆっくりした動きだけなので、近い時刻のフレームは描かない。
        if (!resized && !still && elapsedMs - drawn.time < 40) return;
        if (resized) {
            renderer.setSize(width, height, false);
            drawn.width = width;
            drawn.height = height;
        }
        drawn.time = elapsedMs;
        waterTime.value = still ? 0 : elapsedMs / 1000;
        renderer.render(scene, camera);
    };
}
