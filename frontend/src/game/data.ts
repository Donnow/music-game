import type { ChartData, GameConfig } from '../types/game';

export const GAME_CONFIG: GameConfig = {
    laneCount: 4,
    noteSpeedMs: 2000,
    judgementLineY: 0.8,
    vanishPointY: 0.15,
    nearScale: 1,
    farScale: 0.05,
    laneWidthBottom: 500,
    hitWindowMs: 150,
    colors: {
        tap: 0x33ccff,
        hold: 0x44ff44,
        holdBody: 0x228822,
        line: 0x88aaff,
        judge: 0xff00aa,
        trackBg: 0x111122,
    },
};

export const KEY_BINDING: Record<string, number> = {
    KeyD: 0,
    KeyF: 1,
    KeyJ: 2,
    KeyK: 3,
};

export const DEMO_CHART: ChartData = {
    meta: {
        id: 'demo-remastered',
        title: 'Music Game Demo Remastered',
        artist: 'Local Demo',
        charter: 'Codex',
        difficulty: 'Normal',
        level: 8,
        bpm: 128,
        offsetMs: 0,
        audioUrl: '/1.mp3',
    },
    notes: [
        { id: 'n-001', timeMs: 1000, lane: 1, type: 'tap' },
        { id: 'n-002', timeMs: 1200, lane: 2, type: 'tap' },
        { id: 'n-003', timeMs: 2000, lane: 0, type: 'hold', durationMs: 1000 },
        { id: 'n-004', timeMs: 2000, lane: 3, type: 'hold', durationMs: 1000 },
        { id: 'n-005', timeMs: 3500, lane: 1, type: 'tap' },
        { id: 'n-006', timeMs: 3500, lane: 2, type: 'tap' },
        { id: 'n-007', timeMs: 4000, lane: 1, type: 'hold', durationMs: 500 },
        { id: 'n-008', timeMs: 4200, lane: 2, type: 'tap' },
    ],
};

export const CHART_LIBRARY: ChartData[] = [DEMO_CHART];
