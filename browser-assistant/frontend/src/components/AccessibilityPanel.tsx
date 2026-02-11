import { useState, useRef, useEffect, useCallback } from "react";
import {
  useAccessibility,
  type Theme,
  type TextSize,
} from "../context/AccessibilityContext";

/* ------------------------------------------------------------------ */
/*  Config                                                             */
/* ------------------------------------------------------------------ */

interface ThemeOption {
  id: Theme;
  label: string;
  description: string;
}

interface TextSizeOption {
  id: TextSize;
  label: string;
  preview: string;
}

const THEMES: ThemeOption[] = [
  { id: "dark", label: "Dark", description: "Default dark theme" },
  { id: "light", label: "Light", description: "Light background" },
  { id: "high-contrast", label: "High Contrast", description: "Maximum readability" },
];

const TEXT_SIZES: TextSizeOption[] = [
  { id: "small", label: "S", preview: "Small" },
  { id: "medium", label: "M", preview: "Medium" },
  { id: "large", label: "L", preview: "Large" },
  { id: "x-large", label: "XL", preview: "Extra Large" },
];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function AccessibilityPanel() {
  const { theme, textSize, setTheme, setTextSize } = useAccessibility();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  // Close on Escape
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    },
    [],
  );

  return (
    <div className="a11y-panel-wrapper">
      <button
        ref={triggerRef}
        className="btn a11y-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Accessibility settings"
        type="button"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          className="a11y-panel"
          role="dialog"
          aria-label="Accessibility settings"
          onKeyDown={handleKeyDown}
        >
          <h3 className="a11y-panel-heading">Accessibility</h3>

          {/* Theme selector */}
          <fieldset className="a11y-fieldset">
            <legend className="a11y-legend">Theme</legend>
            <div className="a11y-theme-options" role="radiogroup" aria-label="Color theme">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  className={`a11y-theme-btn ${theme === t.id ? "a11y-theme-btn--active" : ""}`}
                  onClick={() => setTheme(t.id)}
                  role="radio"
                  aria-checked={theme === t.id}
                  aria-label={`${t.label}: ${t.description}`}
                  type="button"
                >
                  <span
                    className="a11y-theme-swatch"
                    data-theme-preview={t.id}
                    aria-hidden="true"
                  />
                  <span className="a11y-theme-label">{t.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {/* Text size selector */}
          <fieldset className="a11y-fieldset">
            <legend className="a11y-legend">Text Size</legend>
            <div className="a11y-size-options" role="radiogroup" aria-label="Text size">
              {TEXT_SIZES.map((s) => (
                <button
                  key={s.id}
                  className={`a11y-size-btn ${textSize === s.id ? "a11y-size-btn--active" : ""}`}
                  onClick={() => setTextSize(s.id)}
                  role="radio"
                  aria-checked={textSize === s.id}
                  aria-label={`Text size: ${s.preview}`}
                  type="button"
                >
                  <span className="a11y-size-letter">{s.label}</span>
                </button>
              ))}
            </div>
            <p className="a11y-size-preview" aria-live="polite">
              Current: {TEXT_SIZES.find((s) => s.id === textSize)?.preview}
            </p>
          </fieldset>
        </div>
      )}
    </div>
  );
}
