import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type Theme = "dark" | "light" | "high-contrast";
export type TextSize = "small" | "medium" | "large" | "x-large";

interface AccessibilityState {
  theme: Theme;
  textSize: TextSize;
  setTheme: (theme: Theme) => void;
  setTextSize: (size: TextSize) => void;
}

/* ------------------------------------------------------------------ */
/*  Defaults & Storage                                                 */
/* ------------------------------------------------------------------ */

const STORAGE_KEY_THEME = "wit-theme";
const STORAGE_KEY_TEXT_SIZE = "wit-text-size";

const DEFAULT_THEME: Theme = "dark";
const DEFAULT_TEXT_SIZE: TextSize = "medium";

function loadFromStorage<T extends string>(key: string, fallback: T, valid: T[]): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored && valid.includes(stored as T)) return stored as T;
  } catch {
    // localStorage unavailable
  }
  return fallback;
}

function saveToStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // localStorage unavailable
  }
}

/* ------------------------------------------------------------------ */
/*  Root font-size mapping                                             */
/* ------------------------------------------------------------------ */

const TEXT_SIZE_PX: Record<TextSize, number> = {
  small: 14,
  medium: 16,
  large: 18,
  "x-large": 20,
};

/* ------------------------------------------------------------------ */
/*  Context                                                            */
/* ------------------------------------------------------------------ */

const AccessibilityContext = createContext<AccessibilityState | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() =>
    loadFromStorage(STORAGE_KEY_THEME, DEFAULT_THEME, ["dark", "light", "high-contrast"]),
  );
  const [textSize, setTextSizeState] = useState<TextSize>(() =>
    loadFromStorage(STORAGE_KEY_TEXT_SIZE, DEFAULT_TEXT_SIZE, [
      "small",
      "medium",
      "large",
      "x-large",
    ]),
  );

  // Apply theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    saveToStorage(STORAGE_KEY_THEME, theme);
  }, [theme]);

  // Apply text size to <html> root font-size
  useEffect(() => {
    document.documentElement.style.fontSize = `${TEXT_SIZE_PX[textSize]}px`;
    document.documentElement.setAttribute("data-text-size", textSize);
    saveToStorage(STORAGE_KEY_TEXT_SIZE, textSize);
  }, [textSize]);

  const setTheme = useCallback((t: Theme) => setThemeState(t), []);
  const setTextSize = useCallback((s: TextSize) => setTextSizeState(s), []);

  return (
    <AccessibilityContext.Provider value={{ theme, textSize, setTheme, setTextSize }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityState {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error("useAccessibility must be used within an AccessibilityProvider");
  }
  return ctx;
}
