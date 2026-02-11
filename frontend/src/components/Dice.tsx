'use client';

import { useState } from 'react';
import styles from './Dice.module.css';

interface DiceProps {
    value: number; // 0 means not rolled yet, 1-6
    rolling?: boolean;
    onRoll: () => void;
    disabled?: boolean;
}

// Dot positions for each face value (1-6)
const DOT_PATTERNS: Record<number, number[][]> = {
    1: [[1, 1]],
    2: [[0, 2], [2, 0]],
    3: [[0, 2], [1, 1], [2, 0]],
    4: [[0, 0], [0, 2], [2, 0], [2, 2]],
    5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
    6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

export default function Dice({ value, rolling, onRoll, disabled }: DiceProps) {
    const dots = value >= 1 && value <= 6 ? DOT_PATTERNS[value] : [];

    return (
        <div className={styles.wrapper}>
            <button
                className={`${styles.dice} ${rolling ? styles.rolling : ''}`}
                onClick={onRoll}
                disabled={disabled}
                aria-label={value > 0 ? `Dice showing ${value}. Click to roll.` : 'Click to roll dice'}
            >
                <div className={styles.face}>
                    {value === 0 ? (
                        <span className={styles.questionMark}>?</span>
                    ) : (
                        dots.map(([row, col], i) => (
                            <div
                                key={i}
                                className={styles.dot}
                                style={{
                                    gridRow: row + 1,
                                    gridColumn: col + 1,
                                }}
                            />
                        ))
                    )}
                </div>
            </button>
            <span className={styles.label}>
                {value > 0 ? `Rolled: ${value}` : 'Tap to Roll'}
            </span>
        </div>
    );
}
