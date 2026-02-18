import { usePixiApp } from '../hooks/usePixiApp';
import { createGame } from '../game';

export default function GameView() {
    const { containerRef } = usePixiApp(createGame);

    return <div className="h-screen w-screen" ref={containerRef} />;
}
