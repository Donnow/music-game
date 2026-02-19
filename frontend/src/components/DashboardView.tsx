import { Link, useLocation } from 'react-router-dom';
import type React from 'react';
import { FaChartLine, FaGamepad, FaMedal, FaMusic, FaUserFriends } from 'react-icons/fa';

interface DashboardRouteState {
    user?: {
        username?: string;
    };
}

interface DailyTrend {
    day: string;
    plays: number;
    accuracy: number;
}

interface RankDistribution {
    rank: 'S' | 'A' | 'B' | 'C';
    value: number;
}

const TREND_DATA: DailyTrend[] = [
    { day: 'Mon', plays: 18, accuracy: 0.84 },
    { day: 'Tue', plays: 26, accuracy: 0.87 },
    { day: 'Wed', plays: 21, accuracy: 0.82 },
    { day: 'Thu', plays: 32, accuracy: 0.9 },
    { day: 'Fri', plays: 28, accuracy: 0.88 },
    { day: 'Sat', plays: 41, accuracy: 0.92 },
    { day: 'Sun', plays: 37, accuracy: 0.91 },
];

const RANK_DATA: RankDistribution[] = [
    { rank: 'S', value: 36 },
    { rank: 'A', value: 31 },
    { rank: 'B', value: 22 },
    { rank: 'C', value: 11 },
];

const TOP_PLAYERS = [
    { name: 'Luna', score: 912340, accuracy: 0.956 },
    { name: 'Aster', score: 864210, accuracy: 0.932 },
    { name: 'Nova', score: 818002, accuracy: 0.905 },
];

function toPercent(value: number): string {
    return `${(value * 100).toFixed(2)}%`;
}

export default function DashboardView(): React.JSX.Element {
    const location = useLocation();
    const state = (location.state as DashboardRouteState | null) ?? null;
    const username = state?.user?.username?.trim() || 'Guest';

    const totalPlays = TREND_DATA.reduce((sum, item) => sum + item.plays, 0);
    const avgAccuracy = TREND_DATA.reduce((sum, item) => sum + item.accuracy, 0) / TREND_DATA.length;
    const maxPlay = Math.max(...TREND_DATA.map((item) => item.plays));

    return (
        <div className="min-h-screen bg-[radial-gradient(circle_at_20%_10%,#233653_0%,#121828_45%,#090c12_100%)] p-8 text-white">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 rounded-3xl border border-white/10 bg-black/35 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
                <header className="flex items-center justify-between border-b border-white/10 pb-5">
                    <div>
                        <p className="text-xs tracking-[0.2em] text-cyan-200/80">GLOBAL DASHBOARD</p>
                        <h1 className="mt-2 text-4xl font-bold">全局统计面板</h1>
                        <p className="mt-2 text-sm text-slate-300">欢迎回来，{username}</p>
                    </div>
                    <FaChartLine className="text-5xl text-cyan-300/80" />
                </header>

                <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
                    <MetricCard icon={<FaGamepad />} label="总游玩次数" value={String(totalPlays)} />
                    <MetricCard icon={<FaUserFriends />} label="活跃玩家" value="128" />
                    <MetricCard icon={<FaMusic />} label="谱面数量" value="24" />
                    <MetricCard icon={<FaChartLine />} label="平均准确率" value={toPercent(avgAccuracy)} />
                    <MetricCard icon={<FaMedal />} label="最高单日游玩" value={String(maxPlay)} />
                </section>

                <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr]">
                    <div className="rounded-2xl border border-white/10 bg-slate-900/45 p-4">
                        <p className="mb-3 text-sm tracking-[0.16em] text-sky-100/80">最近7天游玩趋势</p>
                        <div className="flex h-56 items-end gap-3 rounded-xl border border-white/10 bg-slate-950/40 p-3">
                            {TREND_DATA.map((item) => (
                                <div key={item.day} className="flex flex-1 flex-col items-center gap-2">
                                    <div
                                        className="w-full rounded-t-md bg-gradient-to-t from-cyan-400/90 to-blue-400/85"
                                        style={{ height: `${Math.max(10, (item.plays / maxPlay) * 170)}px` }}
                                    />
                                    <p className="text-xs text-slate-300">{item.day}</p>
                                    <p className="text-[11px] text-cyan-100">{item.plays}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/45 p-4">
                        <p className="mb-3 text-sm tracking-[0.16em] text-sky-100/80">Rank 分布</p>
                        <div className="space-y-3">
                            {RANK_DATA.map((item) => (
                                <div key={item.rank}>
                                    <div className="mb-1 flex justify-between text-xs text-slate-300">
                                        <span>Rank {item.rank}</span>
                                        <span>{item.value}%</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-blue-400"
                                            style={{ width: `${item.value}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-slate-900/45 p-4">
                    <p className="mb-3 text-sm tracking-[0.16em] text-sky-100/80">玩家排行榜 Top 3</p>
                    <div className="overflow-hidden rounded-xl border border-white/10">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-white/5 text-slate-300">
                                <tr>
                                    <th className="px-4 py-3">玩家</th>
                                    <th className="px-4 py-3">总分</th>
                                    <th className="px-4 py-3">平均准确率</th>
                                </tr>
                            </thead>
                            <tbody>
                                {TOP_PLAYERS.map((player) => (
                                    <tr key={player.name} className="border-t border-white/10 bg-slate-950/35">
                                        <td className="px-4 py-3">{player.name}</td>
                                        <td className="px-4 py-3">{player.score}</td>
                                        <td className="px-4 py-3">{toPercent(player.accuracy)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <footer className="flex gap-3 pt-1">
                    <Link
                        to="/select"
                        state={{ user: { username } }}
                        className="rounded-xl border border-white/20 px-5 py-2 text-sm text-slate-100 transition hover:border-white/40"
                    >
                        返回选歌
                    </Link>
                    <Link
                        to="/profile"
                        state={{ user: { username } }}
                        className="rounded-xl bg-cyan-300 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
                    >
                        个人主页
                    </Link>
                </footer>
            </div>
        </div>
    );
}

function MetricCard({
    icon,
    label,
    value,
}: {
    icon: React.JSX.Element;
    label: string;
    value: string;
}): React.JSX.Element {
    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-2 text-cyan-200">{icon}</div>
            <p className="mt-2 text-xs tracking-[0.15em] text-slate-300">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
        </div>
    );
}
