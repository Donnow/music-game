import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type React from 'react';

export default function LoginView(): React.JSX.Element {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const canSubmit = username.trim().length > 0 && password.length > 0;

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
        event.preventDefault();
        if (!canSubmit) {
            return;
        }

        navigate('/select', {
            state: {
                user: {
                    username: username.trim(),
                },
            },
        });
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_20%_10%,#233653_0%,#121828_45%,#090c12_100%)] p-6 text-white">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-black/35 p-8 shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
                <p className="text-xs tracking-[0.2em] text-sky-200/80">MUSIC GAME</p>
                <h1 className="mt-2 text-3xl font-bold text-white">登录</h1>
                <p className="mt-2 text-sm text-slate-300">输入账号后进入选歌界面</p>

                <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
                    <label className="flex flex-col gap-2 text-sm text-slate-200">
                        用户名
                        <input
                            type="text"
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            placeholder="请输入用户名"
                            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none transition focus:border-cyan-300"
                        />
                    </label>

                    <label className="flex flex-col gap-2 text-sm text-slate-200">
                        密码
                        <input
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="请输入密码"
                            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none transition focus:border-cyan-300"
                        />
                    </label>

                    <button
                        type="submit"
                        disabled={!canSubmit}
                        className="mt-4 rounded-xl bg-cyan-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        进入选歌
                    </button>
                </form>
            </div>
        </div>
    );
}
