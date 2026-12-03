import { InstancedMesh, MeshBasicMaterial, Object3D, type Scene } from 'three';
import { type Point, polygon } from './geometry.ts';
import { seeded } from './layout.ts';

const pine: Point[] = [
    [0, 0],
    [6, 18],
    [4, 18],
    [12, 34],
    [8, 34],
    [17, 52],
    [12, 53],
    [22, 73],
    [16, 71],
    [27, 89],
    [4, 85],
    [3, 99],
    [-3, 99],
    [-4, 87],
    [-23, 92],
    [-18, 79],
    [-25, 81],
    [-13, 61],
    [-19, 62],
    [-8, 42],
    [-13, 44],
    [-4, 26],
    [-8, 28],
];

export function addTrees(scene: Scene): void {
    const geometry = polygon(pine);
    const sample = new Object3D();
    const colors = ['#192b43', '#142b40', '#102335', '#132a39'];
    const groves = [
        { x: 0, width: 1920, y: 541, min: 0.12, variation: 0.36, count: 84, z: -95 },
        { x: 0, width: 210, y: 795, min: 1.25, variation: 1.56, count: 11, z: -28 },
        { x: 1655, width: 280, y: 886, min: 1.45, variation: 1.72, count: 13, z: -25 },
        { x: -14, width: 155, y: 1082, min: 1.95, variation: 1.1, count: 8, z: 52 },
    ];
    for (const [index, grove] of groves.entries()) {
        const color = colors[index];
        const trees = new InstancedMesh(geometry, new MeshBasicMaterial({ color }), grove.count);
        for (const i of Array.from({ length: grove.count }, (_, i) => i)) {
            const x = grove.x + ((i + seeded(i, index)) * grove.width) / grove.count;
            const height = grove.min + seeded(i, index + 3) * grove.variation;
            sample.scale.set(height * (0.72 + seeded(i, index + 7) * 0.42), height, 1);
            sample.position.set(x, -grove.y + height * 99 - seeded(i, index + 14) * height * 14, grove.z + i * 0.01);
            sample.updateMatrix();
            trees.setMatrixAt(i, sample.matrix);
        }
        scene.add(trees);
    }
}
