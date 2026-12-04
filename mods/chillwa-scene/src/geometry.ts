import { type BufferGeometry, type Material, Mesh, Shape, ShapeGeometry, Vector3 } from 'three';

export type Point = readonly [number, number];

export function position(x: number, y: number, depth = 0): Vector3 {
    return new Vector3(x, -y, depth);
}

export function polygon(points: readonly Point[]): ShapeGeometry {
    const shape = new Shape();
    const first = points[0];
    if (first) shape.moveTo(first[0], -first[1]);
    for (const [x, y] of points.slice(1)) shape.lineTo(x, -y);
    shape.closePath();
    return new ShapeGeometry(shape);
}

export function place(geometry: BufferGeometry, material: Material, x: number, y: number, depth: number): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(position(x, y, depth));
    return mesh;
}
