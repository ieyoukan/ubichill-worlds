// ワールドの座標。スクリーンとパネルの背後に、同じ座標で舞台を描く。
export const stage = { width: 1920, height: 1080 };
export const screen = { x: 232, y: 214, w: 896, h: 504 };
export const controls = { x: 344, y: 751, w: 672, h: 100 };
export const playlist = { x: 1236, y: 382, w: 344, h: 180 };
export const search = { x: 1236, y: 580, w: 344, h: 266 };
export const penTrayLeft = { x: 438, y: 888, w: 248, h: 55 };
export const penTrayRight = { x: 713, y: 888, w: 256, h: 55 };

export function seeded(index: number, salt = 0): number {
    const hash = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453123;
    return hash - Math.floor(hash);
}
