'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Theme = 'dark' | 'light' | 'contrast';

export interface A11ySettings {
    blind: boolean;   // TTS announcements
    deaf: boolean;    // Visual toasts / flash cues
    motor: boolean;   // Spacebar control, large targets
    neuro: boolean;   // Simplified UI, auto-move hints
}

const defaults: A11ySettings = {
    blind: false,
    deaf: false,
    motor: false,
    neuro: false,
};

interface A11yCtx {
    settings: A11ySettings;
    toggle: (key: keyof A11ySettings) => void;
    setAll: (s: A11ySettings) => void;
    theme: Theme;
    setTheme: (t: Theme) => void;
}

const Ctx = createContext<A11yCtx>({
    settings: defaults,
    toggle: () => { },
    setAll: () => { },
    theme: 'dark',
    setTheme: () => { },
});

export function A11yProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<A11ySettings>(defaults);
    const [theme, setTheme] = useState<Theme>('dark');

    const toggle = (key: keyof A11ySettings) =>
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));

    // Apply theme class to body
    useEffect(() => {
        document.body.classList.remove('theme-light', 'theme-contrast');
        if (theme === 'light') {
            document.body.classList.add('theme-light');
        } else if (theme === 'contrast') {
            document.body.classList.add('theme-contrast');
        }
        // 'dark' is the default (no class needed)
    }, [theme]);

    return (
        <Ctx.Provider value={{ settings, toggle, setAll: setSettings, theme, setTheme }}>
            {children}
        </Ctx.Provider>
    );
}

export const useA11y = () => useContext(Ctx);
