import type { ComponentConfig } from 'ubichill';
import { createTheaterView } from './render.ts';

export const config: ComponentConfig = {
    description: '月明かりが映る湖と屋外シアターの背景。',
    defaultTransform: { x: 0, y: 0, w: 1920, h: 1080 },
    capabilities: ['surface:draw'],
};

// WebGL2 を開けないときは、この描く面のすぐ下にあるワールド素材の風景が見える。
async function openTheater(): Promise<void> {
    if (!Ubi.runtime?.supports('surface')) return;
    const surface = await Ubi.surface.open();
    const canvas = surface.canvas;
    const render = createTheaterView(canvas);
    canvas.addEventListener('webglcontextrestored', () => surface.requestFrame());
    surface.onFrame(({ width, height, elapsedMs, still }) => render(width, height, elapsedMs, still));
}

void openTheater().catch((error: unknown) => {
    Ubi.log(`湖畔の描画を開始できませんでした: ${String(error)}`, 'warn');
});
