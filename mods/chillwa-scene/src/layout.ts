// ワールドの座標。スクリーンとパネルの背後に、同じ座標で舞台を描く。
export const stage = { width: 1920, height: 1080 };
export const panorama = { width: 3840, height: 2160 };
export const stageOrigin = {
    x: (panorama.width - stage.width) / 2,
    y: (panorama.height - stage.height) / 2,
};
export const screen = { x: 256, y: 214, w: 832, h: 468 };
export const controls = { x: 336, y: 690, w: 672, h: 100 };
export const playlist = { x: 1137, y: 382, w: 316, h: 180 };
export const search = { x: 1137, y: 580, w: 316, h: 266 };
export const penTrayLeft = { x: 438, y: 888, w: 248, h: 55 };
export const penTrayRight = { x: 713, y: 888, w: 256, h: 55 };

export function seeded(index: number, salt = 0): number {
    const hash = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453123;
    return hash - Math.floor(hash);
}
