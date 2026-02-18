import * as PIXI from 'pixi.js';
import { DEMO_CHART, GAME_CONFIG, KEY_BINDING } from './data';
import type { ChartNote, GameConfig, Projection } from './types';

const JUDGE_CLEAR_DELAY_MS = 500;
const COMBO_BOUNCE_DELAY_MS = 50;

interface AudioSystem {
    init: () => void;
    start: () => Promise<boolean>;
    toggleMute: () => void;
    getCurrentTimeMs: () => number;
    isPlaying: () => boolean;
    isMuted: () => boolean;
    destroy: () => void;
}

interface GameTextures {
    tap: PIXI.Texture;
    hold: PIXI.Texture;
    hit: PIXI.Texture;
    laneFlashGradient: PIXI.Texture;
}

type NoteEventType = 'none' | 'tap_hit' | 'hold_start' | 'hold_complete' | 'miss';

interface NoteEvent {
    type: NoteEventType;
    x?: number;
    y?: number;
}

interface NoteContext {
    config: GameConfig;
    textures: {
        tap: PIXI.Texture;
        hold: PIXI.Texture;
    };
    layers: {
        noteLayer: PIXI.Container;
        holdBodyLayer: PIXI.Container;
    };
    getProjection: (progress: number, laneIndex: number) => Projection;
}

function withOffset(note: ChartNote, offsetMs: number): ChartNote {
    return { ...note, timeMs: note.timeMs + offsetMs };
}

function createAudioSystem(musicUrl: string, initialMuted = true): AudioSystem {
    let audio: HTMLAudioElement | null = null;
    let playing = false;
    let muted = initialMuted;

    const init = (): void => {
        audio = new Audio(musicUrl);
        audio.loop = true;
        audio.volume = 0.5;
        audio.muted = muted;
        audio.addEventListener('ended', () => {
            playing = false;
        });
    };

    const start = async (): Promise<boolean> => {
        if (!audio || playing) {
            return false;
        }
        try {
            await audio.play();
            playing = true;
            return true;
        } catch {
            return false;
        }
    };

    const toggleMute = (): void => {
        muted = !muted;
        if (audio) {
            audio.muted = muted;
        }
    };

    const getCurrentTimeMs = (): number => (audio ? audio.currentTime * 1000 : 0);

    const isPlaying = (): boolean => playing;
    const isMuted = (): boolean => muted;

    const destroy = (): void => {
        if (!audio) {
            return;
        }
        audio.pause();
        audio.src = '';
        audio.load();
        audio = null;
        playing = false;
    };

    return { init, start, toggleMute, getCurrentTimeMs, isPlaying, isMuted, destroy };
}

function createProjectionHelper(config: GameConfig, getViewportHeight: () => number) {
    const nearZ = 1 / config.nearScale;
    const farZ = 1 / config.farScale;
    const maxProgress = farZ / (farZ - nearZ) - 0.05;

    const clampProgress = (progress: number): number => Math.max(0, Math.min(maxProgress, progress));

    const getProjection = (progress: number, laneIndex: number): Projection => {
        const clamped = clampProgress(progress);
        const currentZ = farZ - (farZ - nearZ) * clamped;
        const scale = 1 / currentZ;

        const totalHeight = getViewportHeight();
        const vanishY = totalHeight * config.vanishPointY;
        const judgeY = totalHeight * config.judgementLineY;
        const distance = judgeY - vanishY;

        const y = vanishY + distance * (scale / config.nearScale);

        const currentTotalWidth = config.laneWidthBottom * (scale / config.nearScale);
        const laneWidth = currentTotalWidth / config.laneCount;
        const centerOffset = laneIndex - (config.laneCount - 1) / 2;
        const x = centerOffset * laneWidth;

        return { x, y, scale, width: laneWidth };
    };

    return { getProjection };
}

function createGameTextures(app: PIXI.Application, config: GameConfig): GameTextures {
    const graphics = new PIXI.Graphics();

    const drawStyledNote = (color: number): PIXI.Texture => {
        graphics.clear();
        graphics.beginFill(color);
        graphics.lineStyle(2, 0xffffff, 0.8);
        graphics.drawRoundedRect(0, 0, 100, 35, 6);
        graphics.endFill();

        graphics.beginFill(0xffffff, 0.4);
        graphics.drawRoundedRect(5, 5, 90, 12, 4);
        graphics.endFill();

        return app.renderer.generateTexture(graphics);
    };

    const tap = drawStyledNote(config.colors.tap);
    const hold = drawStyledNote(config.colors.hold);

    graphics.clear();
    graphics.beginFill(0xffffff);
    graphics.moveTo(0, -40);
    graphics.lineTo(30, 0);
    graphics.lineTo(0, 40);
    graphics.lineTo(-30, 0);
    graphics.endFill();

    graphics.beginFill(0xffffaa, 0.5);
    graphics.drawCircle(0, 0, 45);
    graphics.endFill();
    const hit = app.renderer.generateTexture(graphics);

    const gradientCanvas = document.createElement('canvas');
    gradientCanvas.width = 1;
    gradientCanvas.height = 256;
    const ctx = gradientCanvas.getContext('2d');
    if (!ctx) {
        throw new Error('2D canvas context is not available.');
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, gradientCanvas.height);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
    gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.1)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0.6)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, gradientCanvas.width, gradientCanvas.height);

    const laneFlashGradient = PIXI.Texture.from(gradientCanvas);
    graphics.destroy();

    return { tap, hold, hit, laneFlashGradient };
}

class GameNote {
    private readonly data: ChartNote;
    private readonly config: GameConfig;
    private readonly head: PIXI.Sprite;
    private readonly tail?: PIXI.Sprite;
    private readonly body?: PIXI.Graphics;
    private readonly getProjection: NoteContext['getProjection'];

    private active = true;
    private holding = false;
    private lastHeadX = 0;
    private lastHeadY = 0;

    constructor(data: ChartNote, context: NoteContext) {
        this.data = data;
        this.config = context.config;
        this.getProjection = context.getProjection;

        this.head = new PIXI.Sprite(data.type === 'hold' ? context.textures.hold : context.textures.tap);
        this.head.anchor.set(0.5);
        this.head.visible = false;
        context.layers.noteLayer.addChild(this.head);

        if (data.type === 'hold') {
            this.tail = new PIXI.Sprite(context.textures.hold);
            this.tail.anchor.set(0.5);
            this.tail.visible = false;
            context.layers.noteLayer.addChild(this.tail);

            this.body = new PIXI.Graphics();
            context.layers.holdBodyLayer.addChild(this.body);
        }
    }

    isActiveInLane(lane: number): boolean {
        return this.active && this.data.lane === lane;
    }

    isHoldingInLane(lane: number): boolean {
        return this.active && this.holding && this.data.lane === lane;
    }

    update(currentTimeMs: number): NoteEvent {
        if (!this.active) {
            return { type: 'none' };
        }

        const timeUntilHead = this.data.timeMs - currentTimeMs;
        const headProgress = 1 - timeUntilHead / this.config.noteSpeedMs;
        let tailProgress = headProgress;

        if (this.data.type === 'hold') {
            tailProgress = 1 - (this.data.timeMs + this.data.durationMs - currentTimeMs) / this.config.noteSpeedMs;
        }

        if (tailProgress < 0) {
            this.head.visible = false;
            this.body?.clear();
            if (this.tail) {
                this.tail.visible = false;
            }
            return { type: 'none' };
        }

        if (!this.holding && headProgress > 1.1) {
            return this.applyMiss();
        }

        if (this.holding && this.data.type === 'hold' && tailProgress >= 1) {
            return this.completeHold();
        }

        const visualHeadProgress = this.holding ? 1 : headProgress;
        const projectedHead = this.getProjection(visualHeadProgress, this.data.lane);
        this.lastHeadX = projectedHead.x;
        this.lastHeadY = projectedHead.y;

        this.head.visible = headProgress >= 0;
        this.head.x = projectedHead.x;
        this.head.y = projectedHead.y;
        this.head.scale.set(projectedHead.scale * 1.5);

        if (this.data.type === 'hold' && this.tail && this.body) {
            const projectedTail = this.getProjection(tailProgress, this.data.lane);
            this.tail.visible = tailProgress >= 0;
            this.tail.x = projectedTail.x;
            this.tail.y = projectedTail.y;
            this.tail.scale.set(projectedTail.scale * 1.5);

            this.body.clear();
            const distanceY = Math.abs(projectedHead.y - projectedTail.y);
            if (distanceY > 2 && tailProgress > 0) {
                this.body.beginFill(this.config.colors.holdBody, 0.6);
                const headHalfWidth = projectedHead.width * 0.5 * 0.95;
                const tailHalfWidth = projectedTail.width * 0.5 * 0.95;
                this.body.moveTo(projectedHead.x - headHalfWidth, projectedHead.y);
                this.body.lineTo(projectedHead.x + headHalfWidth, projectedHead.y);
                this.body.lineTo(projectedTail.x + tailHalfWidth, projectedTail.y);
                this.body.lineTo(projectedTail.x - tailHalfWidth, projectedTail.y);
                this.body.endFill();
            }
        }

        return { type: 'none' };
    }

    tryHit(currentTimeMs: number): NoteEvent {
        if (!this.active) {
            return { type: 'none' };
        }

        const delta = Math.abs(currentTimeMs - this.data.timeMs);
        if (delta > this.config.hitWindowMs) {
            return { type: 'none' };
        }

        if (this.data.type === 'tap') {
            this.active = false;
            this.head.visible = false;
            return { type: 'tap_hit', x: this.lastHeadX, y: this.lastHeadY };
        }

        if (!this.holding) {
            this.holding = true;
            return { type: 'hold_start', x: this.lastHeadX, y: this.lastHeadY };
        }

        return { type: 'none' };
    }

    release(): NoteEvent {
        if (!this.holding) {
            return { type: 'none' };
        }
        return this.applyMiss();
    }

    destroy(): void {
        this.head.destroy();
        this.tail?.destroy();
        this.body?.destroy();
    }

    private completeHold(): NoteEvent {
        this.active = false;
        this.holding = false;
        this.head.visible = false;
        if (this.tail) {
            this.tail.visible = false;
        }
        this.body?.clear();
        return { type: 'hold_complete', x: this.lastHeadX, y: this.lastHeadY };
    }

    private applyMiss(): NoteEvent {
        this.active = false;
        this.holding = false;
        this.head.visible = false;
        if (this.tail) {
            this.tail.visible = false;
        }
        this.body?.clear();
        return { type: 'miss' };
    }
}

export function createGame(container: HTMLDivElement): PIXI.Application {
    container.style.position = 'relative';
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.minHeight = '100vh';

    const app = new PIXI.Application({
        width: Math.max(container.clientWidth, window.innerWidth),
        height: Math.max(container.clientHeight, window.innerHeight),
        backgroundAlpha: 0,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
        antialias: true,
        resizeTo: container,
    });

    container.appendChild(app.view as HTMLCanvasElement);

    const stageCenter = new PIXI.Container();
    stageCenter.x = app.screen.width * 0.5;
    app.stage.addChild(stageCenter);

    const layerTrackBg = new PIXI.Container();
    const layerHoldBody = new PIXI.Container();
    const layerTrackLines = new PIXI.Container();
    const layerNotes = new PIXI.Container();
    const layerEffect = new PIXI.Container();
    const layerUi = new PIXI.Container();
    app.stage.addChild(layerUi);

    stageCenter.addChild(layerTrackBg);
    stageCenter.addChild(layerHoldBody);
    stageCenter.addChild(layerTrackLines);
    stageCenter.addChild(layerNotes);
    stageCenter.addChild(layerEffect);

    const projection = createProjectionHelper(GAME_CONFIG, () => app.screen.height);
    const textures = createGameTextures(app, GAME_CONFIG);

    const trackBgGraphics = new PIXI.Graphics();
    const trackLineGraphics = new PIXI.Graphics();
    layerTrackBg.addChild(trackBgGraphics);
    layerTrackLines.addChild(trackLineGraphics);

    const metaLabel = new PIXI.Text(
        `${DEMO_CHART.meta.title}  LV.${DEMO_CHART.meta.level}  ${DEMO_CHART.meta.difficulty}`,
        {
            fill: 0xffffff,
            fontFamily: 'Arial',
            fontSize: 16,
            fontWeight: 'bold',
        },
    );
    const artistLabel = new PIXI.Text(`${DEMO_CHART.meta.artist} / BPM ${DEMO_CHART.meta.bpm}`, {
        fill: 0x88ccff,
        fontFamily: 'Arial',
        fontSize: 13,
    });
    const lifeLabel = new PIXI.Text('Life: 1000', {
        fill: 0xffffff,
        fontFamily: 'Arial',
        fontSize: 14,
    });
    const comboNum = new PIXI.Text('0', {
        fill: 0xffffff,
        fontFamily: 'Arial',
        fontSize: 80,
        fontWeight: 'bold',
    });
    comboNum.anchor.set(0.5);

    const comboLabel = new PIXI.Text('COMBO', {
        fill: 0x88ccff,
        fontFamily: 'Arial',
        fontSize: 20,
        letterSpacing: 5,
    });
    comboLabel.anchor.set(0.5);

    const judgeLabel = new PIXI.Text('PERFECT', {
        fill: 0xffeb3b,
        fontFamily: 'Arial',
        fontSize: 40,
        fontStyle: 'italic',
        fontWeight: 'bold',
    });
    judgeLabel.anchor.set(0.5);
    judgeLabel.alpha = 0;

    const keyHint = new PIXI.Text('D  F  J  K', {
        fill: 0xffffff,
        fontFamily: 'monospace',
        fontSize: 14,
    });
    keyHint.anchor.set(0.5);
    keyHint.alpha = 0.35;

    const musicButton = new PIXI.Text('Music: OFF', {
        fill: 0xffffff,
        fontFamily: 'Arial',
        fontSize: 13,
    });
    musicButton.anchor.set(1, 0);
    musicButton.eventMode = 'static';
    musicButton.cursor = 'pointer';

    const startOverlay = new PIXI.Container();
    const startOverlayBg = new PIXI.Graphics();
    const startTitle = new PIXI.Text('MUSIC GAME DEMO', {
        fill: 0xffffff,
        fontFamily: 'Arial',
        fontSize: 50,
        fontWeight: 'bold',
    });
    startTitle.anchor.set(0.5);
    const startHint = new PIXI.Text('Click to Start', {
        fill: 0x88ccff,
        fontFamily: 'Arial',
        fontSize: 24,
    });
    startHint.anchor.set(0.5);

    startOverlay.addChild(startOverlayBg);
    startOverlay.addChild(startTitle);
    startOverlay.addChild(startHint);
    startOverlay.eventMode = 'static';
    startOverlay.cursor = 'pointer';

    layerUi.addChild(metaLabel);
    layerUi.addChild(artistLabel);
    layerUi.addChild(lifeLabel);
    layerUi.addChild(comboNum);
    layerUi.addChild(comboLabel);
    layerUi.addChild(judgeLabel);
    layerUi.addChild(keyHint);
    layerUi.addChild(musicButton);
    layerUi.addChild(startOverlay);

    const audio = createAudioSystem(DEMO_CHART.meta.audioUrl, true);
    audio.init();

    let gameStarted = false;
    let gameStartTimeMs = 0;
    let combo = 0;
    let judgeTimer = 0;
    let comboBounceTimer = 0;

    const chartNotes = DEMO_CHART.notes.map((note) => withOffset(note, DEMO_CHART.meta.offsetMs));
    const notes = chartNotes.map(
        (note) =>
            new GameNote(note, {
                config: GAME_CONFIG,
                textures,
                layers: {
                    noteLayer: layerNotes,
                    holdBodyLayer: layerHoldBody,
                },
                getProjection: projection.getProjection,
            }),
    );

    const updateLayout = (): void => {
        const width = app.screen.width;
        const height = app.screen.height;
        stageCenter.x = width * 0.5;

        metaLabel.x = 20;
        metaLabel.y = 18;
        artistLabel.x = 20;
        artistLabel.y = 40;
        lifeLabel.x = width - 110;
        lifeLabel.y = 24;

        comboNum.x = width * 0.5;
        comboNum.y = height * 0.34;
        comboLabel.x = width * 0.5;
        comboLabel.y = comboNum.y + 52;
        judgeLabel.x = width * 0.5;
        judgeLabel.y = comboNum.y + 100;

        keyHint.x = width * 0.5;
        keyHint.y = height * 0.88;

        musicButton.x = width - 20;
        musicButton.y = 20;

        startOverlayBg.clear();
        startOverlayBg.beginFill(0x000000, 0.85);
        startOverlayBg.drawRect(0, 0, width, height);
        startOverlayBg.endFill();

        startTitle.x = width * 0.5;
        startTitle.y = height * 0.45;
        startHint.x = width * 0.5;
        startHint.y = height * 0.55;

        drawTrack();
    };

    const drawTrack = (): void => {
        trackBgGraphics.clear();
        trackLineGraphics.clear();

        const pTopLeft = projection.getProjection(0, -0.5);
        const pTopRight = projection.getProjection(0, GAME_CONFIG.laneCount - 0.5);
        const pBottomLeft = projection.getProjection(1, -0.5);
        const pBottomRight = projection.getProjection(1, GAME_CONFIG.laneCount - 0.5);

        trackBgGraphics.beginFill(GAME_CONFIG.colors.trackBg, 0.7);
        trackBgGraphics.moveTo(pTopLeft.x, pTopLeft.y);
        trackBgGraphics.lineTo(pTopRight.x, pTopRight.y);
        trackBgGraphics.lineTo(pBottomRight.x, pBottomRight.y);
        trackBgGraphics.lineTo(pBottomLeft.x, pBottomLeft.y);
        trackBgGraphics.endFill();

        const drawJudgeLine = (lineWidth: number, alpha: number): void => {
            trackLineGraphics.lineStyle(lineWidth, GAME_CONFIG.colors.judge, alpha);
            trackLineGraphics.moveTo(pBottomLeft.x - 20, pBottomLeft.y);
            trackLineGraphics.lineTo(pBottomRight.x + 20, pBottomRight.y);
        };

        drawJudgeLine(8, 0.2);
        drawJudgeLine(4, 0.6);
        drawJudgeLine(2, 1);

        trackLineGraphics.lineStyle(1, GAME_CONFIG.colors.line, 0.3);
        for (let i = 0; i <= GAME_CONFIG.laneCount; i += 1) {
            const pTop = projection.getProjection(0, i - 0.5);
            const pBottom = projection.getProjection(1, i - 0.5);
            trackLineGraphics.moveTo(pTop.x, pTop.y);
            trackLineGraphics.lineTo(pBottom.x, pBottom.y);
        }
    };

    const showHitEffect = (x: number, y: number): void => {
        const sprite = new PIXI.Sprite(textures.hit);
        sprite.anchor.set(0.5);
        sprite.x = x;
        sprite.y = y;
        sprite.blendMode = PIXI.BLEND_MODES.ADD;
        sprite.scale.set(0.5);
        layerEffect.addChild(sprite);

        let life = 1;
        const animate = (): void => {
            life -= 0.1;
            sprite.alpha = life;
            sprite.rotation += 0.2;
            sprite.scale.set(0.5 + (1 - life));
            if (life <= 0) {
                layerEffect.removeChild(sprite);
                sprite.destroy();
                app.ticker.remove(animate);
            }
        };

        app.ticker.add(animate);
    };

    const flashLane = (lane: number): void => {
        const laneFlash = new PIXI.Graphics();
        const top = projection.getProjection(0, lane);
        const bottom = projection.getProjection(1, lane);
        const trackHeight = bottom.y - top.y;

        const matrix = new PIXI.Matrix();
        matrix.scale(1, trackHeight / 256);
        matrix.translate(0, top.y);

        laneFlash.beginTextureFill({ texture: textures.laneFlashGradient, matrix, alpha: 1 });
        laneFlash.moveTo(top.x - top.width * 0.5, top.y);
        laneFlash.lineTo(top.x + top.width * 0.5, top.y);
        laneFlash.lineTo(bottom.x + bottom.width * 0.5, bottom.y);
        laneFlash.lineTo(bottom.x - bottom.width * 0.5, bottom.y);
        laneFlash.endFill();
        laneFlash.blendMode = PIXI.BLEND_MODES.ADD;
        layerTrackBg.addChild(laneFlash);

        let alpha = 1;
        const animate = (): void => {
            alpha -= 0.08;
            laneFlash.alpha = alpha;
            if (alpha <= 0) {
                layerTrackBg.removeChild(laneFlash);
                laneFlash.destroy();
                app.ticker.remove(animate);
            }
        };

        app.ticker.add(animate);
    };

    const applyCombo = (judgeText: string): void => {
        combo += 1;
        comboNum.text = String(combo);
        comboLabel.alpha = 1;

        comboNum.scale.set(1.4);
        judgeLabel.text = judgeText;
        judgeLabel.style.fill = 0xffeb3b;
        judgeLabel.alpha = 1;
        judgeLabel.scale.set(1.2);

        if (comboBounceTimer) {
            window.clearTimeout(comboBounceTimer);
        }
        comboBounceTimer = window.setTimeout(() => {
            comboNum.scale.set(1);
            judgeLabel.scale.set(1);
        }, COMBO_BOUNCE_DELAY_MS);

        if (judgeTimer) {
            window.clearTimeout(judgeTimer);
        }
        judgeTimer = window.setTimeout(() => {
            judgeLabel.alpha = 0;
        }, JUDGE_CLEAR_DELAY_MS);
    };

    const resetCombo = (): void => {
        combo = 0;
        comboNum.text = '0';
        comboLabel.alpha = 0;
        judgeLabel.text = 'MISS';
        judgeLabel.style.fill = 0x888888;
        judgeLabel.alpha = 1;

        if (judgeTimer) {
            window.clearTimeout(judgeTimer);
        }
        judgeTimer = window.setTimeout(() => {
            judgeLabel.alpha = 0;
        }, JUDGE_CLEAR_DELAY_MS);
    };

    const updateMusicButtonLabel = (): void => {
        musicButton.text = audio.isMuted() ? 'Music: OFF' : 'Music: ON';
    };

    const handleNoteEvent = (event: NoteEvent): void => {
        if (event.type === 'none') {
            return;
        }

        if (event.type === 'tap_hit' || event.type === 'hold_start' || event.type === 'hold_complete') {
            if (event.x !== undefined && event.y !== undefined) {
                showHitEffect(event.x, event.y);
            }
        }

        if (event.type === 'tap_hit' || event.type === 'hold_complete') {
            applyCombo('PERFECT');
        }

        if (event.type === 'miss') {
            resetCombo();
        }
    };

    const getGameTimeMs = (): number => {
        if (audio.isPlaying()) {
            return audio.getCurrentTimeMs();
        }
        return performance.now() - gameStartTimeMs;
    };

    const startGame = async (): Promise<void> => {
        if (gameStarted) {
            return;
        }

        gameStarted = true;
        gameStartTimeMs = performance.now();
        startOverlay.visible = false;
        await audio.start();
    };

    const onKeyDown = (event: KeyboardEvent): void => {
        if (event.code === 'KeyM') {
            audio.toggleMute();
            updateMusicButtonLabel();
            if (!audio.isMuted() && gameStarted && !audio.isPlaying()) {
                void audio.start();
            }
            return;
        }

        const lane = KEY_BINDING[event.code];
        if (lane === undefined || event.repeat || !gameStarted) {
            return;
        }

        const currentTimeMs = getGameTimeMs();
        const hitTarget = notes.find((note) => note.isActiveInLane(lane) && !note.isHoldingInLane(lane));
        if (hitTarget) {
            handleNoteEvent(hitTarget.tryHit(currentTimeMs));
        }
        flashLane(lane);
    };

    const onKeyUp = (event: KeyboardEvent): void => {
        const lane = KEY_BINDING[event.code];
        if (lane === undefined || !gameStarted) {
            return;
        }

        const holdTarget = notes.find((note) => note.isHoldingInLane(lane));
        if (holdTarget) {
            handleNoteEvent(holdTarget.release());
        }
    };

    const onTick = (): void => {
        if (!gameStarted) {
            return;
        }

        const currentTimeMs = getGameTimeMs();
        for (const note of notes) {
            handleNoteEvent(note.update(currentTimeMs));
        }
    };

    const onResize = (): void => {
        updateLayout();
    };

    const onStartOverlayTap = (): void => {
        void startGame();
    };

    const onMusicTap = (): void => {
        audio.toggleMute();
        updateMusicButtonLabel();
        if (!audio.isMuted() && gameStarted && !audio.isPlaying()) {
            void audio.start();
        }
    };

    startOverlay.on('pointertap', onStartOverlayTap);
    musicButton.on('pointertap', onMusicTap);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    app.ticker.add(onTick);

    updateMusicButtonLabel();
    comboLabel.alpha = 0;
    updateLayout();

    let cleaned = false;
    const cleanup = (): void => {
        if (cleaned) {
            return;
        }
        cleaned = true;

        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', onResize);
        app.ticker.remove(onTick);

        startOverlay.off('pointertap', onStartOverlayTap);
        musicButton.off('pointertap', onMusicTap);

        if (judgeTimer) {
            window.clearTimeout(judgeTimer);
        }
        if (comboBounceTimer) {
            window.clearTimeout(comboBounceTimer);
        }

        for (const note of notes) {
            note.destroy();
        }

        textures.tap.destroy(true);
        textures.hold.destroy(true);
        textures.hit.destroy(true);
        textures.laneFlashGradient.destroy(true);

        audio.destroy();
    };

    const baseDestroy = app.destroy.bind(app);
    app.destroy = ((removeView?: boolean, stageOptions?: PIXI.IDestroyOptions | boolean): void => {
        cleanup();
        baseDestroy(removeView, stageOptions);
    }) as PIXI.Application['destroy'];

    return app;
}
