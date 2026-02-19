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

export type JudgeType = 'perfect' | 'miss';

export type GameEventType =
    | 'started'
    | 'paused'
    | 'resumed'
    | 'config_updated'
    | 'hit'
    | 'miss'
    | 'combo_changed'
    | 'chart_loaded'
    | 'ended'
    | 'error';

export interface GameEvent {
    type: GameEventType;
    atMs: number;
    combo: number;
    judge?: JudgeType;
    noteId?: string;
    message?: string;
}

export interface GameResult {
    chartId: string;
    score: number;
    maxCombo: number;
    totalNotes: number;
    perfectCount: number;
    missCount: number;
    accuracy: number;
    endedAtMs: number;
}

export interface GameState {
    started: boolean;
    paused: boolean;
    ended: boolean;
    combo: number;
    maxCombo: number;
    score: number;
    currentTimeMs: number;
    chartId: string;
}

export interface CreateGameOptions {
    config?: Partial<GameConfig>;
    chart?: ChartData;
    audioUrl?: string;
    onEvent?: (event: GameEvent) => void;
    onResult?: (result: GameResult) => void;
}

export interface GameRuntime {
    start: () => Promise<void>;
    pause: () => void;
    resume: () => void;
    loadChart: (chart: ChartData) => void;
    updateConfig: (next: Partial<GameConfig>) => void;
    getState: () => GameState;
    destroy: () => void;
}
