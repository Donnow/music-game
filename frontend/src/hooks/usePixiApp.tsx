import * as PIXI from 'pixi.js';
import type React from 'react';
import { useEffect, useRef } from 'react';

export function usePixiApp<T extends PIXI.Application>(
    createApp: (container: HTMLDivElement) => T,
    deps: React.DependencyList = []
) {
    const containerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<T | null>(null);

    useEffect(() => {
        if (!containerRef.current || appRef.current) return;

        appRef.current = createApp(containerRef.current);

        return () => {
            if (appRef.current) {
                // const app = 'app' in appRef.current ? appRef.current.app : appRef.current;
                const app = appRef.current;
                app.destroy(true);
                appRef.current = null;
            }
        };
    }, deps)

    return { containerRef, appRef }
}