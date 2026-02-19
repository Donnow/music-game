import { Link, useLocation } from 'react-router-dom';
import type React from 'react';

interface ProfileRouteState {
    user?: {
        username?: string;
    };
}

interface RecentRecord {
    chartTitle: string;
    score: number;
    accuracy: number;
    rank: 'S' | 'A' | 'B' | 'C';
}

const RECENT_RECORDS: RecentRecord[] = [
    { chartTitle: 'Music Game Demo Remastered', score: 78000, accuracy: 0.95, rank: 'S' },
    { chartTitle: 'Music Game Demo Remastered', score: 64000, accuracy: 0.82, rank: 'A' },
    { chartTitle: 'Music Game Demo Remastered', score: 51000, accuracy: 0.68, rank: 'B' },
];

function formatPercent(value: number): string {
    return `${(value * 100).toFixed(2)}%`;
}

export default function ProfileView(): React.JSX.Element {
    const location = useLocation();
    const state = (location.state as ProfileRouteState | null) ?? null;
    const username = state?.user?.username?.trim() || 'Guest';

    const playCount = RECENT_RECORDS.length;
    const bestScore = Math.max(...RECENT_RECORDS.map((record) => record.score));
    const avgAccuracy = RECENT_RECORDS.reduce((sum, record) => sum + record.accuracy, 0) / playCount;

    return (
        <div className="min-h-screen bg-[radial-gradient(circle_at_20%_10%,#233653_0%,#121828_45%,#090c12_100%)] p-8 text-white">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 rounded-3xl border border-white/10 bg-black/35 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
                <header className="flex items-center justify-between border-b border-white/10 pb-5">
                    <div>
                        <p className="text-xs tracking-[0.2em] text-cyan-200/80">PLAYER PROFILE</p>
                        <h1 className="mt-2 text-4xl font-bold">{username}</h1>
                        <p className="mt-2 text-sm text-slate-300">这是你的个人主页与成绩概览</p>
                    </div>
                    <div className="rounded-2xl border border-cyan-200/20 bg-cyan-300/10 px-5 py-4 text-right">
                        <p className="text-xs tracking-[0.18em] text-cyan-100/80">BEST SCORE</p>
                        <p className="mt-1 text-3xl font-bold text-cyan-200">{bestScore}</p>
                    </div>
                </header>

                <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <StatCard label="游玩次数" value={String(playCount)} />
                    <StatCard label="平均准确率" value={formatPercent(avgAccuracy)} />
                    <StatCard label="最高分" value={String(bestScore)} />
                </section>

                <section className="rounded-2xl border border-white/10 bg-slate-900/45 p-4">
                    <p className="mb-3 text-sm tracking-[0.16em] text-sky-100/80">最近成绩</p>
                    <div className="overflow-hidden rounded-xl border border-white/10">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-white/5 text-slate-300">
                                <tr>
                                    <th className="px-4 py-3">谱面</th>
                                    <th className="px-4 py-3">分数</th>
                                    <th className="px-4 py-3">准确率</th>
                                    <th className="px-4 py-3">Rank</th>
                                </tr>
                            </thead>
                            <tbody>
                                {RECENT_RECORDS.map((record, index) => (
                                    <tr key={`${record.chartTitle}-${index}`} className="border-t border-white/10 bg-slate-950/35">
                                        <td className="px-4 py-3">{record.chartTitle}</td>
                                        <td className="px-4 py-3">{record.score}</td>
                                        <td className="px-4 py-3">{formatPercent(record.accuracy)}</td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-md bg-cyan-300/20 px-2 py-1 text-xs font-semibold text-cyan-100">
                                                {record.rank}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <footer className="flex gap-3 pt-2">
                    <Link
                        to="/dashboard"
                        state={{ user: { username } }}
                        className="rounded-xl border border-cyan-200/40 px-5 py-2 text-sm text-cyan-100 transition hover:border-cyan-100"
                    >
                        全局统计
                    </Link>
                    <Link
                        to="/select"
                        state={{ user: { username } }}
                        className="rounded-xl border border-white/20 px-5 py-2 text-sm text-slate-100 transition hover:border-white/40"
                    >
                        返回选歌
                    </Link>
                    <Link
                        to="/"
                        className="rounded-xl bg-cyan-300 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
                    >
                        退出登录
                    </Link>
                </footer>
            </div>
        </div>
    );
}

function StatCard({ label, value }: { label: string; value: string }): React.JSX.Element {
    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs tracking-[0.15em] text-slate-300">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
        </div>
    );
}
