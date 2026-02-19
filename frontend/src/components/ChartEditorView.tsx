import { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type React from 'react';
import { DEMO_CHART, type ChartData, type ChartNote, type HoldNote } from '../game';

const LANE_COUNT = 4;
const SNAP_MS = 25;
const HOLD_DEFAULT_DURATION_MS = 600;
const MIN_HOLD_DURATION_MS = 100;
const PX_PER_MS = 0.08;

interface EditorRouteState {
    chart?: ChartData;
}

type ToolType = 'tap' | 'hold';
type DragMode = 'move' | 'resize-hold';

interface DragState {
    noteId: string;
    mode: DragMode;
    startX: number;
    startY: number;
    startTimeMs: number;
    startDurationMs: number;
    startLane: number;
}

function deepCloneChart(chart: ChartData): ChartData {
    return JSON.parse(JSON.stringify(chart)) as ChartData;
}

function clampLane(lane: number): number {
    return Math.max(0, Math.min(LANE_COUNT - 1, lane));
}

function snapMs(value: number): number {
    return Math.max(0, Math.round(value / SNAP_MS) * SNAP_MS);
}

function getNoteEndMs(note: ChartNote): number {
    return note.type === 'hold' ? note.timeMs + note.durationMs : note.timeMs;
}

function sortNotes(notes: ChartNote[]): ChartNote[] {
    return [...notes].sort((a, b) => a.timeMs - b.timeMs);
}

export default function ChartEditorView(): React.JSX.Element {
    const navigate = useNavigate();
    const location = useLocation();
    const routeState = (location.state as EditorRouteState | null) ?? null;

    const [chart, setChart] = useState<ChartData>(() => deepCloneChart(routeState?.chart ?? DEMO_CHART));
    const [tool, setTool] = useState<ToolType>('tap');
    const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
    const dragRef = useRef<DragState | null>(null);
    const timelineRef = useRef<HTMLDivElement>(null);

    const maxTimelineMs = useMemo(() => {
        const lastNoteEnd = chart.notes.reduce((max, note) => Math.max(max, getNoteEndMs(note)), 0);
        return Math.max(30000, lastNoteEnd + 5000);
    }, [chart.notes]);

    const timelineHeight = Math.ceil(maxTimelineMs * PX_PER_MS);

    const selectedNote = useMemo(
        () => chart.notes.find((note) => note.id === selectedNoteId) ?? null,
        [chart.notes, selectedNoteId],
    );

    const updateMeta = (field: keyof ChartData['meta'], value: string): void => {
        setChart((prev) => ({
            ...prev,
            meta: {
                ...prev.meta,
                [field]: field === 'level' || field === 'bpm' || field === 'offsetMs' ? Number(value) : value,
            },
        }));
    };

    const addNote = (lane: number, timeMs: number): void => {
        const noteId = `note-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const base = {
            id: noteId,
            lane,
            timeMs: snapMs(timeMs),
        };

        const newNote: ChartNote =
            tool === 'tap'
                ? { ...base, type: 'tap' }
                : { ...base, type: 'hold', durationMs: HOLD_DEFAULT_DURATION_MS };

        setChart((prev) => ({ ...prev, notes: sortNotes([...prev.notes, newNote]) }));
        setSelectedNoteId(noteId);
    };

    const handleTimelinePointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
        if (event.target !== event.currentTarget) {
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const localX = event.clientX - rect.left;
        const localY = event.clientY - rect.top;
        const laneWidth = rect.width / LANE_COUNT;
        const lane = clampLane(Math.floor(localX / laneWidth));
        const timeMs = localY / PX_PER_MS;

        addNote(lane, timeMs);
    };

    const startDrag = (note: ChartNote, mode: DragMode, event: React.PointerEvent<HTMLDivElement>): void => {
        event.preventDefault();
        event.stopPropagation();
        setSelectedNoteId(note.id);

        dragRef.current = {
            noteId: note.id,
            mode,
            startX: event.clientX,
            startY: event.clientY,
            startTimeMs: note.timeMs,
            startDurationMs: note.type === 'hold' ? note.durationMs : 0,
            startLane: note.lane,
        };

        const handlePointerMove = (moveEvent: PointerEvent): void => {
            const drag = dragRef.current;
            if (!drag || !timelineRef.current) {
                return;
            }

            const dx = moveEvent.clientX - drag.startX;
            const dy = moveEvent.clientY - drag.startY;
            const laneWidth = timelineRef.current.clientWidth / LANE_COUNT;

            setChart((prev) => {
                const updated = prev.notes.map((item) => {
                    if (item.id !== drag.noteId) {
                        return item;
                    }

                    if (drag.mode === 'move') {
                        const nextTime = snapMs(drag.startTimeMs + dy / PX_PER_MS);
                        const laneShift = Math.round(dx / laneWidth);
                        const nextLane = clampLane(drag.startLane + laneShift);
                        return { ...item, timeMs: nextTime, lane: nextLane };
                    }

                    if (item.type === 'hold') {
                        const nextDuration = Math.max(
                            MIN_HOLD_DURATION_MS,
                            snapMs(drag.startDurationMs + dy / PX_PER_MS),
                        );
                        return { ...item, durationMs: nextDuration } as HoldNote;
                    }

                    return item;
                });

                return { ...prev, notes: sortNotes(updated) };
            });
        };

        const handlePointerUp = (): void => {
            dragRef.current = null;
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
    };

    const deleteSelected = (): void => {
        if (!selectedNoteId) {
            return;
        }

        setChart((prev) => ({
            ...prev,
            notes: prev.notes.filter((note) => note.id !== selectedNoteId),
        }));
        setSelectedNoteId(null);
    };

    const chartJson = useMemo(() => JSON.stringify(chart, null, 2), [chart]);

    return (
        <div className="h-screen w-screen overflow-hidden bg-[radial-gradient(circle_at_10%_10%,#243c5f_0%,#101723_45%,#080b12_100%)] p-6 text-white">
            <div className="mx-auto flex h-full max-w-[1500px] gap-5 rounded-3xl border border-white/10 bg-black/35 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.5)] backdrop-blur-sm">
                <aside className="flex h-full w-[320px] flex-col gap-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                    <div>
                        <p className="text-xs tracking-[0.18em] text-cyan-200/80">CHART EDITOR</p>
                        <h1 className="mt-1 text-2xl font-bold">谱面编辑器</h1>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <p className="mb-2 text-xs tracking-[0.15em] text-slate-300">工具</p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                className={`rounded-lg px-3 py-2 text-sm ${tool === 'tap' ? 'bg-cyan-300 text-slate-900' : 'bg-white/10 text-white'}`}
                                onClick={() => setTool('tap')}
                            >
                                Tap
                            </button>
                            <button
                                type="button"
                                className={`rounded-lg px-3 py-2 text-sm ${tool === 'hold' ? 'bg-cyan-300 text-slate-900' : 'bg-white/10 text-white'}`}
                                onClick={() => setTool('hold')}
                            >
                                Hold
                            </button>
                            <button
                                type="button"
                                className="ml-auto rounded-lg bg-rose-400/90 px-3 py-2 text-sm text-slate-900 disabled:opacity-40"
                                onClick={deleteSelected}
                                disabled={!selectedNote}
                            >
                                删除
                            </button>
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <p className="mb-2 text-xs tracking-[0.15em] text-slate-300">元信息</p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <MetaInput label="ID" value={chart.meta.id} onChange={(v) => updateMeta('id', v)} />
                            <MetaInput label="标题" value={chart.meta.title} onChange={(v) => updateMeta('title', v)} />
                            <MetaInput label="作者" value={chart.meta.artist} onChange={(v) => updateMeta('artist', v)} />
                            <MetaInput label="谱师" value={chart.meta.charter} onChange={(v) => updateMeta('charter', v)} />
                            <MetaInput label="难度" value={chart.meta.difficulty} onChange={(v) => updateMeta('difficulty', v)} />
                            <MetaInput label="等级" value={String(chart.meta.level)} onChange={(v) => updateMeta('level', v)} />
                            <MetaInput label="BPM" value={String(chart.meta.bpm)} onChange={(v) => updateMeta('bpm', v)} />
                            <MetaInput label="Offset" value={String(chart.meta.offsetMs)} onChange={(v) => updateMeta('offsetMs', v)} />
                            <MetaInput
                                label="Audio"
                                value={chart.meta.audioUrl}
                                onChange={(v) => updateMeta('audioUrl', v)}
                                className="col-span-2"
                            />
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-200">
                        <p>轨道: {LANE_COUNT}</p>
                        <p>音符总数: {chart.notes.length}</p>
                        <p>吸附: {SNAP_MS}ms</p>
                        <p>说明: 点击网格添加，拖动音符移动，拖动 Hold 底部手柄改时长。</p>
                    </div>

                    <div className="mt-auto flex gap-2">
                        <button
                            type="button"
                            className="rounded-xl border border-white/20 px-4 py-2 text-sm text-white"
                            onClick={() => navigate('/select')}
                        >
                            返回选歌
                        </button>
                        <button
                            type="button"
                            className="rounded-xl bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950"
                            onClick={() => navigate('/game', { state: { chart } })}
                        >
                            测试谱面
                        </button>
                    </div>
                </aside>

                <main className="flex min-h-0 flex-1 flex-col gap-4">
                    <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/55 px-4 py-3">
                        <p className="text-sm text-slate-200">四轨可视化编辑区（时间从上到下）</p>
                        <button
                            type="button"
                            className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-slate-100"
                            onClick={() => navigator.clipboard.writeText(chartJson)}
                        >
                            复制 JSON
                        </button>
                    </div>

                    <div className="grid min-h-0 flex-1 grid-cols-[1fr_360px] gap-4">
                        <div className="min-h-0 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/70 p-4 scrollbar-hide">
                            <div
                                ref={timelineRef}
                                className="relative w-full rounded-xl border border-white/15 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)]"
                                style={{
                                    height: `${timelineHeight}px`,
                                    backgroundSize: `100% ${SNAP_MS * PX_PER_MS}px`,
                                }}
                                onPointerDown={handleTimelinePointerDown}
                            >
                                {Array.from({ length: LANE_COUNT - 1 }, (_, i) => (
                                    <div
                                        key={`lane-line-${i}`}
                                        className="pointer-events-none absolute top-0 h-full w-px bg-white/20"
                                        style={{ left: `${((i + 1) / LANE_COUNT) * 100}%` }}
                                    />
                                ))}

                                {Array.from({ length: LANE_COUNT }, (_, i) => (
                                    <div
                                        key={`lane-label-${i}`}
                                        className="pointer-events-none absolute top-2 text-[10px] tracking-[0.18em] text-cyan-100/60"
                                        style={{ left: `calc(${(i / LANE_COUNT) * 100}% + 8px)` }}
                                    >
                                        LANE {i + 1}
                                    </div>
                                ))}

                                {chart.notes.map((note) => {
                                    const top = note.timeMs * PX_PER_MS;
                                    const laneWidth = 100 / LANE_COUNT;
                                    const left = note.lane * laneWidth;
                                    const isSelected = selectedNoteId === note.id;
                                    const height = note.type === 'hold' ? Math.max(12, note.durationMs * PX_PER_MS) : 14;

                                    return (
                                        <div
                                            key={note.id}
                                            className={`absolute rounded-md border ${
                                                note.type === 'tap'
                                                    ? 'border-cyan-200 bg-cyan-300/75'
                                                    : 'border-emerald-200 bg-emerald-300/60'
                                            } ${isSelected ? 'ring-2 ring-yellow-200' : ''}`}
                                            style={{
                                                left: `calc(${left}% + 4px)`,
                                                width: `calc(${laneWidth}% - 8px)`,
                                                top,
                                                height,
                                            }}
                                            onPointerDown={(event) => startDrag(note, 'move', event)}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setSelectedNoteId(note.id);
                                            }}
                                        >
                                            <div className="pointer-events-none px-1 pt-0.5 text-[9px] font-semibold text-slate-900">
                                                {note.type.toUpperCase()}
                                            </div>
                                            {note.type === 'hold' ? (
                                                <div
                                                    className="absolute bottom-0 left-0 h-2 w-full cursor-ns-resize rounded-b-md bg-emerald-100/70"
                                                    onPointerDown={(event) => startDrag(note, 'resize-hold', event)}
                                                />
                                            ) : null}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="min-h-0 overflow-auto rounded-2xl border border-white/10 bg-slate-900/60 p-3 scrollbar-hide">
                            <p className="mb-2 text-xs tracking-[0.15em] text-slate-300">JSON 预览</p>
                            <pre className="whitespace-pre-wrap break-all text-[11px] leading-5 text-slate-100">{chartJson}</pre>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}

function MetaInput({
    label,
    value,
    onChange,
    className,
}: {
    label: string;
    value: string;
    onChange: (next: string) => void;
    className?: string;
}): React.JSX.Element {
    return (
        <label className={`flex flex-col gap-1 text-slate-200 ${className ?? ''}`}>
            <span className="text-[11px] text-slate-300">{label}</span>
            <input
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="rounded border border-white/15 bg-white/5 px-2 py-1 text-[12px] outline-none focus:border-cyan-300"
            />
        </label>
    );
}
