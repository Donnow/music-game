import type React from 'react';
import { useEffect, useRef } from 'react';

interface DestroyableRuntime {
    destroy: () => void;
}

export function usePixiApp<T extends DestroyableRuntime>(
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
                appRef.current.destroy();
                appRef.current = null;
            }
        };
    }, deps)

    return { containerRef, appRef }
}
