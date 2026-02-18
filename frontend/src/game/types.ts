export type NoteType = 'tap' | 'hold';

export interface ChartMeta {
    id: string;
    title: string;
    artist: string;
    charter: string;
    difficulty: string;
    level: number;
    bpm: number;
    offsetMs: number;
    audioUrl: string;
}

export interface BaseNote {
    id: string;
    lane: number;
    timeMs: number;
    type: NoteType;
}

export interface TapNote extends BaseNote {
    type: 'tap';
}

export interface HoldNote extends BaseNote {
    type: 'hold';
    durationMs: number;
}

export type ChartNote = TapNote | HoldNote;

export interface ChartData {
    meta: ChartMeta;
    notes: ChartNote[];
}

export interface Projection {
    x: number;
    y: number;
    scale: number;
    width: number;
}

export interface ColorConfig {
    tap: number;
    hold: number;
    holdBody: number;
    line: number;
    judge: number;
    trackBg: number;
}

export interface GameConfig {
    laneCount: number;
    noteSpeedMs: number;
    judgementLineY: number;
    vanishPointY: number;
    nearScale: number;
    farScale: number;
    laneWidthBottom: number;
    hitWindowMs: number;
    colors: ColorConfig;
}
