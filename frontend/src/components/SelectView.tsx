import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type React from 'react';
import { DEMO_CHART, type ChartData } from '../game';

function getJacketClass(chartId: string): string {
    const accentMap: Record<string, string> = {
        'demo-remastered': 'from-cyan-400 to-blue-500',
    };
    return accentMap[chartId] ?? 'from-fuchsia-400 to-violet-500';
}

const chart_library: ChartData[] = [];

for (let i = 0; i < 10; i++) {
    const data = JSON.parse(JSON.stringify(DEMO_CHART))
    data.meta.id = "n" + i
    chart_library.push(data);
}

function getChartStats(chart: ChartData): { tapCount: number; holdCount: number; lengthMs: number } {
    let tapCount = 0;
    let holdCount = 0;
    let latestTimeMs = 0;

    for (const note of chart.notes) {
        if (note.type === 'tap') {
            tapCount += 1;
            latestTimeMs = Math.max(latestTimeMs, note.timeMs);
        } else {
            holdCount += 1;
            latestTimeMs = Math.max(latestTimeMs, note.timeMs + note.durationMs);
        }
    }

    return { tapCount, holdCount, lengthMs: latestTimeMs };
}

function formatMsToClock(ms: number): string {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function SelectView(): React.JSX.Element {
    const navigate = useNavigate();
    const location = useLocation();
    const userState = (location.state as { user?: { username?: string } } | null) ?? null;
    const username = userState?.user?.username?.trim() || 'Guest';
    const [selectedChartId, setSelectedChartId] = useState<string>(chart_library[0]?.meta.id ?? '');
    const selectedChart = useMemo(
        () => chart_library.find((chart) => chart.meta.id === selectedChartId) ?? chart_library[0],
        [selectedChartId],
    );

    const selectedStats = useMemo(() => getChartStats(selectedChart), [selectedChart]);

    return (
        <div className="h-screen w-screen overflow-hidden bg-[radial-gradient(circle_at_20%_10%,#22334f_0%,#121828_45%,#090c12_100%)] px-10 py-8 text-white">
            <div className="mx-auto flex h-full w-full max-w-7xl min-h-0 gap-6 rounded-3xl border border-white/10 bg-black/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
                <section className="flex h-full w-[34%] min-h-0 flex-col rounded-2xl border border-white/10 bg-slate-900/55">
                    <header className="border-b border-white/10 px-5 py-4">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs tracking-[0.18em] text-sky-200/80">SONG LIST</p>
                            <div className="flex gap-1">
                                <button
                                    type="button"
                                    className="rounded-lg border border-white/20 px-2 py-1 text-[11px] text-slate-200 transition hover:border-white/40"
                                    onClick={() => navigate('/dashboard', { state: { user: { username } } })}
                                >
                                    全局统计
                                </button>
                                <button
                                    type="button"
                                    className="rounded-lg border border-white/20 px-2 py-1 text-[11px] text-slate-200 transition hover:border-white/40"
                                    onClick={() => navigate('/profile', { state: { user: { username } } })}
                                >
                                    个人主页
                                </button>
                            </div>
                        </div>
                        <h2 className="mt-1 text-xl font-semibold text-white">选择曲目</h2>
                        <p className="mt-1 text-xs text-slate-300">当前用户: {username}</p>
                    </header>
                    <div className="min-h-0 flex-1 overflow-y-auto scrollbar-hide px-3 py-3">
                        <div className="flex flex-col gap-2">
                            {chart_library.map((chart) => (
                                <SelectItem
                                    key={chart.meta.id}
                                    chart={chart}
                                    active={chart.meta.id === selectedChart.meta.id}
                                    onClick={() => setSelectedChartId(chart.meta.id)}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/10 bg-slate-950/55 p-6">
                    <div className="grid min-h-0 flex-1 grid-cols-[220px_1fr] gap-6">
                        <div className="flex flex-col gap-4">
                            <div
                                className={`relative h-[220px] overflow-hidden rounded-2xl bg-gradient-to-br ${getJacketClass(selectedChart.meta.id)}`}
                            >
                                <div className="absolute inset-0 bg-black/20" />
                                <p className="absolute left-4 top-4 text-xs tracking-[0.2em] text-white/80">JACKET</p>
                                <p className="absolute bottom-4 right-4 text-5xl font-black text-white/90">
                                    {selectedChart.meta.title[0]}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                                <p className="text-xs tracking-[0.15em] text-slate-300">BPM</p>
                                <p className="mt-1 text-2xl font-semibold text-cyan-300">{selectedChart.meta.bpm}</p>
                                <p className="mt-3 text-xs tracking-[0.15em] text-slate-300">EST. LENGTH</p>
                                <p className="mt-1 text-lg text-white">{formatMsToClock(selectedStats.lengthMs)}</p>
                            </div>
                        </div>

                        <div className="flex min-h-0 flex-col">
                            <p className="text-xs tracking-[0.2em] text-sky-200/80">NOW SELECTED</p>
                            <h1 className="mt-2 text-4xl font-bold leading-tight text-white">{selectedChart.meta.title}</h1>
                            <p className="mt-2 text-base text-slate-300">{selectedChart.meta.artist}</p>

                            <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
                                <p className="text-xs tracking-[0.15em] text-slate-300">CHART INFO</p>
                                <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-200">
                                    <p>难度: {selectedChart.meta.difficulty}</p>
                                    <p>等级: Lv.{selectedChart.meta.level}</p>
                                    <p>Tap: {selectedStats.tapCount}</p>
                                    <p>Hold: {selectedStats.holdCount}</p>
                                </div>
                            </div>

                            <div className="mt-6 rounded-xl border border-cyan-200/20 bg-cyan-400/10 p-4">
                                <p className="text-xs tracking-[0.15em] text-cyan-100/80">SELECTED CHART</p>
                                <p className="mt-2 text-2xl font-semibold text-cyan-100">
                                    {selectedChart.meta.difficulty} Lv.{selectedChart.meta.level}
                                </p>
                            </div>

                            <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-5">
                                <button
                                    type="button"
                                    className="rounded-xl border border-white/20 px-4 py-2 text-sm text-slate-200 transition hover:border-white/40 hover:text-white"
                                    onClick={() => {
                                        const random = chart_library[Math.floor(Math.random() * chart_library.length)];
                                        setSelectedChartId(random.meta.id);
                                    }}
                                >
                                    随机选曲
                                </button>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/editor', { state: { chart: selectedChart } })}
                                        className="rounded-xl border border-cyan-200/50 px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:border-cyan-100"
                                    >
                                        编辑谱面
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/game', { state: { chart: selectedChart } })}
                                        className="rounded-xl bg-cyan-300 px-7 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
                                    >
                                        开始游戏
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

function SelectItem({
    chart,
    active,
    onClick,
}: {
    chart: ChartData;
    active: boolean;
    onClick: () => void;
}): React.JSX.Element {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-full rounded-xl border px-4 py-3 text-left transition ${active
                ? 'border-cyan-300/60 bg-cyan-300/15'
                : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                }`}
        >
            <p className="text-sm font-semibold text-white">{chart.meta.title}</p>
            <p className="mt-1 text-xs text-slate-300">{chart.meta.artist}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                <span>BPM {chart.meta.bpm}</span>
                <span>
                    {chart.meta.difficulty} Lv.{chart.meta.level}
                </span>
            </div>
        </button>
    );
}
