// npm の SDK 4.2.0 の型に、Host が注入する描く面のうちここで使う分を足す。
interface TheaterSurfaceFrame {
    readonly width: number;
    readonly height: number;
    readonly elapsedMs: number;
    readonly still: boolean;
}

declare const Ubi: import('ubichill').Ubi & {
    readonly runtime?: { supports(feature: 'surface'): boolean };
    readonly surface: {
        open(): Promise<{
            readonly canvas: OffscreenCanvas;
            onFrame(draw: (frame: TheaterSurfaceFrame) => void): () => void;
            requestFrame(): void;
        }>;
    };
};
