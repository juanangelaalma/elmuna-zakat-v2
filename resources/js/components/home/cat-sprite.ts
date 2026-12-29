export const CAT_SPRITE = '/images/home/kucing.webp';
export const COLUMNS = 10;
export const ROWS = 8;

/** First frame and frame seconds of each clip in the sprite sheet. */
export const CLIPS = {
    idle: { from: 0, times: [1.7, 0.1, 0.09, 0.13, 0.09, 0.1, 0.9] },
    wave: { from: 23, times: [0.14, 0.13, 0.24, 0.13], loops: 3 },
    jump: { from: 27, times: [0.09, 0.1, 0.22, 0.12, 0.14] },
    sad: { from: 32, times: [0.1, 0.1, 0.1, 0.16, 0.5, 0.16, 0.12, 0.2] },
    salam: { from: 40, times: [0.12, 0.14, 0.3, 0.9, 0.2, 0.14] },
    count: {
        from: 46,
        times: [0.15, 0.15, 0.15, 0.15, 0.15, 0.15],
        loops: 2,
    },
    think: { from: 52, times: [0.12, 0.3, 0.5, 0.5, 0.3, 0.12] },
} as const;
