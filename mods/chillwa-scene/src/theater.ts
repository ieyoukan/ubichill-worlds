import {
    BoxGeometry,
    BufferGeometry,
    Line,
    LineBasicMaterial,
    type Material,
    MeshBasicMaterial,
    MeshLambertMaterial,
    PlaneGeometry,
    type Scene,
    ShaderMaterial,
    SphereGeometry,
} from 'three';
import { type Point, place, polygon, position } from './geometry.ts';
import { landscapeVertex } from './landscape.ts';
import { controls, penTrayLeft, penTrayRight, playlist, screen, search, seeded, stage } from './layout.ts';

const deckFragment = /* glsl */ `
    varying vec2 vUv;
    float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    void main() {
        vec2 p = (vUv - 0.5) * vec2(1920.0, 1080.0);
        p.y *= -1.0;
        float x = p.x + 960.0;
        float y = p.y + 540.0;
        float depth = max((y - 739.0) / 341.0, 0.0);
        float row = log(1.0 + depth * 6.0) * 9.5;
        float warpedX = (x - 785.0) / (0.68 + depth);
        float plank = floor(warpedX / 265.0 + mod(floor(row), 2.0) * 0.5);
        float joints = min(smoothstep(0.0, 0.095, fract(row)),
                           smoothstep(0.0, 0.016, fract(warpedX / 265.0 + mod(floor(row), 2.0) * 0.5)));
        float grain = sin(y * 1.21 + sin(x * 0.018 + floor(row) * 2.8) * 1.8) * 0.011;
        float light = exp(-pow((x - 664.0) / 445.0, 2.0)) * exp(-depth * 1.8);
        light += exp(-pow((x - 1295.0) / 270.0, 2.0)) * 0.36;
        light += exp(-pow((x - 156.0) / 122.0, 2.0) - pow((y - 833.0) / 37.0, 2.0)) * 0.43;
        light += exp(-pow((x - 1073.0) / 105.0, 2.0) - pow((y - 853.0) / 32.0, 2.0)) * 0.46;
        light += exp(-pow((x - 1653.0) / 125.0, 2.0) - pow((y - 898.0) / 48.0, 2.0)) * 0.44;
        vec3 wood = mix(vec3(0.080,0.080,0.102), vec3(0.21,0.151,0.132), light);
        wood = (wood + grain + hash(vec2(plank, floor(row))) * 0.023) * (0.74 + joints * 0.26);
        gl_FragColor = vec4(wood, 1.0);
    }
`;

const glowFragment = /* glsl */ `
    varying vec2 vUv;
    void main() {
        float distance = length((vUv - 0.5) * 2.0);
        float falloff = exp(-distance * distance * 4.8) * (1.0 - smoothstep(0.65, 1.0, distance));
        gl_FragColor = vec4(1.0, 0.59, 0.29, 0.31 * falloff);
    }
`;

export function addTheater(scene: Scene): void {
    const box = new BoxGeometry(1, 1, 1);
    const panel = new PlaneGeometry(1, 1);
    const sphere = new SphereGeometry(1, 10, 6);
    const dark = new MeshLambertMaterial({ color: '#342422' });
    const cedar = new MeshLambertMaterial({ color: '#6d4936' });
    const edge = new MeshLambertMaterial({ color: '#af7c52' });
    const inset = new MeshBasicMaterial({ color: '#12151e' });
    const lamp = new MeshBasicMaterial({ color: '#ffe0a0' });
    const halo = new ShaderMaterial({
        vertexShader: landscapeVertex,
        fragmentShader: glowFragment,
        transparent: true,
        depthWrite: false,
    });

    function timber(x: number, y: number, w: number, h: number, material: Material = cedar, depth = 20, z = 0) {
        const mesh = place(box, material, x + w / 2, y + h / 2, z);
        mesh.scale.set(w, h, depth);
        scene.add(mesh);
        return mesh;
    }

    function frame(x: number, y: number, w: number, h: number, trim: number) {
        timber(x - trim, y - trim, w + trim * 2, h + trim * 2, dark, 24, 0);
        timber(x - trim, y - trim, w + trim * 2, trim - 3, cedar, 14, 16);
        timber(x - trim, y + h + 3, w + trim * 2, trim - 3, cedar, 14, 16);
        timber(x - trim, y - 3, trim - 3, h + 6, cedar, 14, 16);
        timber(x + w + 3, y - 3, trim - 3, h + 6, cedar, 14, 16);
        timber(x - trim + 2, y - trim, w + trim * 2 - 4, 2, edge, 4, 25);
        timber(x, y, w, h, inset, 2, 17);
    }

    function bulb(x: number, y: number, radius: number, spread: number) {
        const light = place(sphere, lamp, x, y, 44);
        light.scale.set(radius, radius * 1.18, radius);
        const glow = place(panel, halo, x, y, 43);
        glow.scale.set(spread, spread, 1);
        scene.add(light, glow);
    }

    function lantern(x: number, base: number, size: number) {
        timber(x - 5, base - size, 10, size, dark, 10, 12);
        timber(x - 14, base - size - 27, 28, 24, edge, 14, 15);
        timber(x - 17, base - size - 30, 34, 5, dark, 16, 21);
        timber(x - 16, base - size - 5, 32, 4, dark, 16, 21);
        bulb(x, base - size - 15, 5, size * 2);
    }

    // デッキの奥の面を下にずらして、張り出した木の床と縁を出す。
    const deck: Point[] = [
        [161, 755],
        [455, 724],
        [1508, 735],
        [1738, 799],
        [2200, 1414],
        [2410, 1640],
        [-644, 1640],
        [-468, 1495],
        [0, 972],
    ];
    const deckSurface = polygon(deck);
    const deckBack = new MeshBasicMaterial({ color: '#111926' });
    const uv = deckSurface.attributes.uv;
    if (uv) {
        for (const i of Array.from({ length: uv.count }, (_, i) => i)) {
            uv.setXY(i, uv.getX(i) / stage.width, 1 + uv.getY(i) / stage.height);
        }
    }
    scene.add(
        place(deckSurface, deckBack, 0, 15, -14),
        place(
            deckSurface,
            new ShaderMaterial({
                vertexShader: landscapeVertex,
                fragmentShader: deckFragment,
            }),
            0,
            0,
            -13,
        ),
    );

    // スクリーンの支柱、梁、映像のまわりにだけ出る木枠。
    timber(190, 181, 27, 636, dark, 26, -1);
    timber(1105, 181, 19, 636, dark, 26, -1);
    timber(197, 180, 11, 626, cedar, 12, 14);
    timber(1110, 180, 9, 626, cedar, 12, 14);
    timber(171, 174, 965, 22, cedar, 26, 18);
    timber(171, 174, 965, 3, edge, 6, 34);
    frame(screen.x, screen.y, screen.w, screen.h, 17);
    frame(controls.x, controls.y, controls.w, controls.h, 10);

    // プレイリストと検索は右の縦長の操作卓に埋め込む。
    timber(1120, 304, 350, 562, dark, 22, -2);
    timber(1120, 300, 350, 11, edge, 20, 18);
    timber(1123, 310, 12, 550, cedar, 12, 16);
    timber(1455, 310, 12, 550, cedar, 12, 16);
    timber(1113, 856, 364, 16, cedar, 30, 18);
    timber(1126, 872, 20, 39, dark, 20, 2);
    timber(1442, 872, 20, 39, dark, 20, 2);
    frame(playlist.x, playlist.y, playlist.w, playlist.h, 5);
    frame(search.x, search.y, search.w, search.h, 5);
    bulb(1143, 332, 3, 76);
    bulb(1447, 332, 3, 76);

    const cableMaterial = new LineBasicMaterial({ color: '#463641' });
    const catenary = (t: number) => 109 + t * 14 + Math.sin(t * Math.PI * 2) ** 2 * 45;
    scene.add(
        new Line(
            new BufferGeometry().setFromPoints(
                Array.from({ length: 49 }, (_, i) => {
                    const t = i / 48;
                    return position(128 + 1030 * t, catenary(t), 30);
                }),
            ),
            cableMaterial,
        ),
    );
    for (const i of Array.from({ length: 22 }, (_, i) => i)) {
        const t = i / 23 + 0.03;
        bulb(128 + 1030 * t, catenary(t) + 5, 3.1 + seeded(i) * 1.2, 48);
    }

    lantern(156, 818, 71);
    lantern(1073, 845, 61);
    lantern(1653, 894, 88);
    lantern(213, 1034, 71);
    lantern(-104, 1327, 116);
    lantern(1806, 1174, 103);
    lantern(2033, 1470, 126);

    // 手前の低い机にペンを置く。色と太さの操作は既存のペンの部品が担当する。
    timber(348, 873, 641, 123, cedar, 32, 3);
    timber(348, 873, 641, 3, edge, 5, 22);
    timber(354, 984, 628, 12, dark, 26, 10);
    for (const tray of [penTrayLeft, penTrayRight]) {
        timber(tray.x, tray.y, tray.w, tray.h, dark, 4, 24);
    }
    timber(375, 997, 23, 37, dark, 18, 4);
    timber(941, 997, 23, 37, dark, 18, 4);

    addBenches(scene, timber, cedar, dark);
}

type Timber = (
    x: number,
    y: number,
    w: number,
    h: number,
    material: MeshLambertMaterial,
    depth?: number,
    z?: number,
) => ReturnType<typeof place>;

function addBenches(scene: Scene, timber: Timber, cedar: MeshLambertMaterial, dark: MeshLambertMaterial): void {
    const cushions = [new MeshLambertMaterial({ color: '#496a71' }), new MeshLambertMaterial({ color: '#6d5362' })];
    for (const [x, y, turn, index] of [
        [60, 980, 0.22, 0],
        [1036, 1001, -0.21, 1],
        [1376, 972, 0.17, 0],
    ] as const) {
        timber(x, y + 15, 225, 24, cedar, 32, 5).rotation.y = turn;
        timber(x + 10, y + 35, 17, 37, dark, 20, 10);
        timber(x + 198, y + 35, 17, 37, dark, 20, 10);
        const seat = timber(x + 7, y, 210, 22, cushions[index] ?? cedar, 26, 28);
        seat.rotation.y = turn;
        const back = timber(x + 5, y - 32, 214, 33, cushions[index] ?? cedar, 14, 2);
        back.rotation.y = turn;
        const shadow = place(
            polygon([
                [0, 0],
                [235, 7],
                [270, 47],
                [-27, 34],
            ]),
            new MeshBasicMaterial({ color: '#11131d', opacity: 0.52, transparent: true, depthWrite: false }),
            x,
            y + 38,
            -9,
        );
        scene.add(shadow);
    }
}
