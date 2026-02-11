'use client';

import styles from './LudoBoard.module.css';
import { getTokenPosition } from '@/lib/ludoPath';

interface LudoBoardProps {
    gameState: any;
    onTokenClick: (id: number) => void;
    currentPlayer: string;
    activeColors: string[];
    moveableTokens: number[];
    pastel?: boolean;
}

const GRID = 15;
const CELL_PCT = 100 / GRID;

const COLOR_MAP: Record<string, string> = {
    red: '#d63031', green: '#00b894', yellow: '#fdcb6e', blue: '#0984e3',
};

const PASTEL_MAP: Record<string, string> = {
    red: '#ff7675', green: '#55efc4', yellow: '#ffeaa7', blue: '#74b9ff',
};

/* ── Colorblind: unique shape class per color ── */
const SHAPE_CLASS: Record<string, string> = {
    red: 'shapeCircle',     // ●  circle
    green: 'shapeTriangle',   // ▲  triangle
    yellow: 'shapeSquare',     // ■  square
    blue: 'shapeDiamond',    // ◆  diamond
};

/* ── 15×15 grid cell types ── */
type Kind = 'base' | 'path' | 'hs' | 'start' | 'safe' | 'center';

function cellKind(r: number, c: number): [Kind, string?] {
    if (r < 6 && c < 6) return ['base', 'red'];
    if (r < 6 && c > 8) return ['base', 'green'];
    if (r > 8 && c < 6) return ['base', 'blue'];
    if (r > 8 && c > 8) return ['base', 'yellow'];
    if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return ['center'];
    if (r === 7 && c >= 1 && c <= 5) return ['hs', 'red'];
    if (c === 7 && r >= 1 && r <= 5) return ['hs', 'green'];
    if (r === 7 && c >= 9 && c <= 13) return ['hs', 'yellow'];
    if (c === 7 && r >= 9 && r <= 13) return ['hs', 'blue'];
    if (r === 6 && c === 1) return ['start', 'red'];
    if (r === 1 && c === 8) return ['start', 'green'];
    if (r === 8 && c === 13) return ['start', 'yellow'];
    if (r === 13 && c === 6) return ['start', 'blue'];
    if ((r === 2 && c === 6) || (r === 6 && c === 12) || (r === 12 && c === 8) || (r === 8 && c === 2)) return ['safe'];
    return ['path'];
}

function cls(kind: Kind, color?: string): string {
    const c = [styles.cell];
    if (kind === 'base') c.push(styles[`base_${color}`]);
    if (kind === 'path') c.push(styles.pathCell);
    if (kind === 'hs') c.push(styles.pathCell, styles[`hs_${color}`]);
    if (kind === 'start') c.push(styles.pathCell, styles[`start_${color}`]);
    if (kind === 'safe') c.push(styles.pathCell, styles.safeCell);
    if (kind === 'center') c.push(styles.centerCell);
    return c.join(' ');
}

const HOME_POS = [
    { top: '25%', left: '25%' },
    { top: '25%', left: '68%' },
    { top: '68%', left: '25%' },
    { top: '68%', left: '68%' },
];

const BASES = [
    { color: 'red', r: 0, c: 0 },
    { color: 'green', r: 0, c: 9 },
    { color: 'blue', r: 9, c: 0 },
    { color: 'yellow', r: 9, c: 9 },
];

export default function LudoBoard({ gameState, onTokenClick, currentPlayer, activeColors, moveableTokens, pastel }: LudoBoardProps) {

    const colors = pastel ? PASTEL_MAP : COLOR_MAP;

    /* ── 15×15 grid cells ── */
    const cells = [];
    for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
            const [kind, color] = cellKind(r, c);
            // We can't easily change CSS class colors dynamically without inline styles or CSS vars.
            // But checking requirements, "colors more pastel".
            // The cells use CSS classes. I'll need to override background if pastel.
            const style: React.CSSProperties = {};
            if (color && pastel) {
                // Use pastel colors for base and special cells
                if (kind === 'base' || kind === 'start') style.backgroundColor = PASTEL_MAP[color];
                if (kind === 'hs') style.backgroundColor = PASTEL_MAP[color]; // HS is lighter usually but let's stick to map
            }

            cells.push(
                <div key={`${r}-${c}`} className={cls(kind, color)} style={style}>
                    {(kind === 'start' || kind === 'safe') && (
                        <svg className={styles.star} viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                    )}
                </div>,
            );
        }
    }

    /* ── Token rendering helper (with colorblind shapes) ── */
    const tokenEl = (
        color: string, id: number, posStyle: Record<string, string>,
        btnClass: string, isMyTurn: boolean, label: string, onClick: () => void,
    ) => {
        const shape = SHAPE_CLASS[color] || 'shapeCircle';
        // Enable if it's my turn AND token is in moveable list (if list is present/non-empty, otherwise fallback to active? No, backend sends empty if none)
        // If moveableTokens is empty, everything disabled? 
        // Logic: if turn is mine, check moveable. 
        // If moveableTokens is undefined (old backend compatibility?), fallback to active.
        const canMove = isMyTurn && moveableTokens.includes(id);

        return (
            <button
                key={`${btnClass}-${color}-${id}`}
                className={`${styles[btnClass]} ${styles[shape]} ${canMove ? styles.pulse : ''}`}
                style={{ backgroundColor: colors[color], ...posStyle }}
                onClick={onClick}
                disabled={!canMove}
                aria-label={label}
            >
                {id + 1}
            </button>
        );
    };

    /* ── Home tokens ── */
    const homeTokens = (color: string) => {
        const p = gameState.players[color];
        if (!p) return null;
        return p.tokens
            .filter((t: any) => t.state === 'home')
            .map((t: any) =>
                tokenEl(color, t.id, HOME_POS[t.id], 'hToken',
                    currentPlayer === color, `${color} token ${t.id + 1} in base`,
                    () => onTokenClick(t.id)),
            );
    };

    /* ── Path tokens ── */
    const pathTokens: React.ReactElement[] = [];
    Object.entries(gameState.players).forEach(([color, player]: [string, any]) => {
        player.tokens.forEach((t: any) => {
            if (t.state === 'path' || t.state === 'safe') {
                const pos = getTokenPosition(color, t.position);
                pathTokens.push(
                    tokenEl(color, t.id, pos, 'pToken',
                        currentPlayer === color, `${color} token ${t.id + 1} step ${t.position}`,
                        () => onTokenClick(t.id)),
                );
            }
            if (t.state === 'finished') {
                pathTokens.push(
                    <div key={`f-${color}-${t.id}`} className={styles.fToken}
                        style={{ backgroundColor: colors[color] }}>
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    </div>,
                );
            }
        });
    });

    return (
        <div className={styles.wrapper} role="application" aria-label="Ludo Board">
            <div className={styles.grid}>{cells}</div>

            {BASES.map(b => (
                <div key={b.color} className={styles.baseCircle}
                    style={{
                        top: `${(b.r + 0.75) * CELL_PCT}%`, left: `${(b.c + 0.75) * CELL_PCT}%`,
                        width: `${4.5 * CELL_PCT}%`, height: `${4.5 * CELL_PCT}%`,
                    }}>
                    {homeTokens(b.color)}
                </div>
            ))}

            <div className={styles.centerOv} style={{
                top: `${6 * CELL_PCT}%`, left: `${6 * CELL_PCT}%`,
                width: `${3 * CELL_PCT}%`, height: `${3 * CELL_PCT}%`,
            }}>
                <svg viewBox="0 0 100 100" className={styles.triSvg}>
                    <polygon points="0,0 100,0 50,50" fill="#d63031" />
                    <polygon points="100,0 100,100 50,50" fill="#00b894" />
                    <polygon points="100,100 0,100 50,50" fill="#fdcb6e" />
                    <polygon points="0,0 0,100 50,50" fill="#0984e3" />
                </svg>
            </div>

            <div className={styles.pathOv}>{pathTokens}</div>
        </div>
    );
}
