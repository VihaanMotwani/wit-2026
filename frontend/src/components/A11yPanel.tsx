'use client';

import { useState } from 'react';
import { useA11y, A11ySettings, Theme } from '@/hooks/useA11y';
import styles from './A11yPanel.module.css';

// Simple SVG Icons to replace emojis
const Icons = {
    Blind: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2.5 12c0-4.4 6-8 9.5-8s9.5 3.6 9.5 8-6 8-9.5 8-9.5-3.6-9.5-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    ),
    Deaf: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 6L8 10H4v4h4l4 4V6z" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
    ),
    Motor: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <path d="M6 12h.01M18 12h.01" />
        </svg>
    ),
    Neuro: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a5 5 0 0 0-5 5v2a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5z" />
            <path d="M12 14v8" />
            <path d="M8 17h8" />
        </svg>
    ),
    Accessibility: () => (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="m4.93 4.93 14.14 14.14" />
        </svg>
    ),
    Access: () => (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="4" r="1" />
            <path d="m5 8 6 12" />
            <path d="m19 8-6 12" />
            <path d="M5 8h14" />
        </svg>
    )
};

const MODES: { key: keyof A11ySettings; icon: React.ReactNode; label: string; desc: string }[] = [
    { key: 'blind', icon: <Icons.Blind />, label: 'Blind / Low-Vision', desc: 'Enables voice announcements for every game event' },
    { key: 'deaf', icon: <Icons.Deaf />, label: 'Deaf / Hard-of-Hearing', desc: 'Shows visual toast notifications for all events' },
    { key: 'motor', icon: <Icons.Motor />, label: 'Motor', desc: 'Spacebar controls, extra-large buttons' },
    { key: 'neuro', icon: <Icons.Neuro />, label: 'Neurodivergent', desc: 'Simplified UI, calmer pace, auto-move hints' },
];

const THEMES: { key: Theme; label: string }[] = [
    { key: 'light', label: 'Light' },
    { key: 'dark', label: 'Dark' },
    { key: 'contrast', label: 'Contrast' },
];

export default function A11yPanel() {
    const { settings, toggle, theme, setTheme } = useA11y();
    const [open, setOpen] = useState(false);

    return (
        <>
            {/* Floating trigger button */}
            <button
                className={styles.trigger}
                onClick={() => setOpen(o => !o)}
                aria-label="Accessibility settings"
            >
                <Icons.Access />
            </button>

            {/* Panel */}
            {open && (
                <div className={styles.overlay} onClick={() => setOpen(false)}>
                    <div className={styles.panel} onClick={e => e.stopPropagation()} role="dialog" aria-label="Accessibility Settings">
                        {/* Theme Switcher */}
                        <div className={styles.themeSection}>
                            <h3 className={styles.themeLabel}>Theme</h3>
                            <div className={styles.themeSwitcher}>
                                {THEMES.map(t => (
                                    <button
                                        key={t.key}
                                        className={`${styles.themeBtn} ${theme === t.key ? styles.themeBtnActive : ''}`}
                                        onClick={() => setTheme(t.key)}
                                        aria-pressed={theme === t.key}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <hr className={styles.divider} />

                        <h2 className={styles.title}>Accessibility Modes</h2>
                        <p className={styles.subtitle}>Toggle the modes that suit you. You can enable more than one.</p>

                        <div className={styles.modes}>
                            {MODES.map(m => (
                                <button
                                    key={m.key}
                                    className={`${styles.modeBtn} ${settings[m.key] ? styles.active : ''}`}
                                    onClick={() => toggle(m.key)}
                                    aria-pressed={settings[m.key]}
                                >
                                    <span className={styles.modeIcon}>{m.icon}</span>
                                    <span className={styles.modeLabel}>{m.label}</span>
                                    <span className={styles.modeDesc}>{m.desc}</span>
                                    <span className={styles.modeToggle}>{settings[m.key] ? 'ON' : 'OFF'}</span>
                                </button>
                            ))}
                        </div>

                        <button className={styles.closeBtn} onClick={() => setOpen(false)}>
                            Done
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
