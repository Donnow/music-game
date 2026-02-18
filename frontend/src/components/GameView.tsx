import { useRef } from "react";
import { usePixiApp } from "../hooks/usePixiApp";
import { createGame } from "../game/createGame";

export default function GameView() {

    const { containerRef } = usePixiApp(createGame);


    return (
        <div className="app h-screen w-screen">
            <h3>基础演示</h3>
            <div ref={containerRef}></div>
        </div>
    )

}