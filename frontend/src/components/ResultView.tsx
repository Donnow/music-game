import { Link, useLocation } from 'react-router-dom';
import type React from 'react';
import type { GameResult } from '../types/game';

interface ResultRouteState {
    result?: GameResult;
}

function toPercent(value: number): string {
    return `${(value * 100).toFixed(2)}%`;
}

function getRankByAccuracy(accuracy: number): 'S' | 'A' | 'B' | 'C' {
    if (accuracy >= 0.9) {
        return 'S';
    }
    if (accuracy >= 0.7) {
        return 'A';
    }
    if (accuracy >= 0.5) {
        return 'B';
    }
    return 'C';
}

function buildFallbackResult(): GameResult {
    return {
        chartId: 'unknown',
        score: 0,
        maxCombo: 0,
        totalNotes: 0,
        perfectCount: 0,
        missCount: 0,
        accuracy: 0,
        endedAtMs: 0,
    };
}

export function ResultView(): React.JSX.Element {
    const location = useLocation();
    const state = (location.state as ResultRouteState | null) ?? null;
    const result = state?.result ?? buildFallbackResult();

    const hitRate = result.totalNotes === 0 ? 0 : result.perfectCount / result.totalNotes;
    const rank = getRankByAccuracy(result.accuracy);

    return (
        <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_20%_10%,#22334f_0%,#121828_45%,#090c12_100%)] p-6 text-white">
            <div className="w-full max-w-4xl rounded-3xl border border-white/10 bg-black/35 p-8 shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
                <p className="text-xs tracking-[0.2em] text-sky-200/80">RESULT</p>
                <div className="mt-3 flex items-end justify-between border-b border-white/10 pb-6">
                    <div>
                        <h1 className="text-4xl font-bold">谱面结算</h1>
                        <p className="mt-2 text-sm text-slate-300">Chart ID: {result.chartId}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs tracking-[0.2em] text-slate-300">RANK</p>
                        <p className="text-7xl font-black text-cyan-300">{rank}</p>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
                    <StatCard label="总分 Score" value={String(result.score)} />
                    <StatCard label="Perfect" value={String(result.perfectCount)} />
                    <StatCard label="Miss" value={String(result.missCount)} />
                    <StatCard label="准确率 Accuracy" value={toPercent(result.accuracy)} />
                    <StatCard label="谱面完成度 HitRate" value={toPercent(hitRate)} />
                    <StatCard label="最大连击 maxCount" value={String(result.maxCombo)} />
                </div>

                <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
                    <p>评级规则：</p>
                    <p className="mt-1">S: 90% - 100%</p>
                    <p>A: 70% - 90%</p>
                    <p>B: 50% - 70%</p>
                    <p>C: 0% - 50%</p>
                </div>

                <div className="mt-8 flex gap-3">
                    <Link
                        to="/select"
                        className="rounded-xl border border-white/20 px-5 py-2 text-sm text-slate-100 transition hover:border-white/40"
                    >
                        返回选歌
                    </Link>
                    <Link
                        to="/game"
                        className="rounded-xl bg-cyan-300 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
                    >
                        再来一次
                    </Link>
                </div>
            </div>
        </div>
    );
}

function StatCard({ label, value }: { label: string; value: string }): React.JSX.Element {
    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs tracking-[0.14em] text-slate-300">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
        </div>
    );
}
