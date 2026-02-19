import { useLocation, useNavigate } from 'react-router-dom';
import { usePixiApp } from '../hooks/usePixiApp';
import { createGame, type ChartData, type CreateGameOptions } from '../game';

interface GameRouteState {
    chart?: ChartData;
}

export default function GameView(args?: CreateGameOptions) {
    const location = useLocation();
    const navigate = useNavigate();
    const state = (location.state as GameRouteState | null) ?? null;

    const options: CreateGameOptions = {
        ...args,
        chart: args?.chart ?? state?.chart,
        onResult: (result) => {
            args?.onResult?.(result);
            navigate('/result', { state: { result } });
        },
    };

    const { containerRef } = usePixiApp((container) => createGame(container, options));

    return <div className="h-screen w-screen" ref={containerRef} />;
}
