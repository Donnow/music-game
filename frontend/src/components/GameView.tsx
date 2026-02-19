import { usePixiApp } from '../hooks/usePixiApp';
import { createGame, type TapNote, type CreateGameOptions } from '../game';


const testChart = {
    meta: {
        id: "1",
        title: "测试谱面",
        artist: "123",
        charter: "123123",
        difficulty: "3",
        level: 3,
        bpm: 130,
        offsetMs: 120,
        audioUrl: "localhost:8080/1.mp3",
    },
    notes: [
        {
            id: "note-1",
            lane: 2,
            timeMs: 120,
            type: "tap",
        } as TapNote,
    ]
}

export default function GameView(args?: CreateGameOptions) {
    const { containerRef } = usePixiApp((container) => createGame(container, args));

    return <div className="h-screen w-screen" ref={containerRef} />;
}
