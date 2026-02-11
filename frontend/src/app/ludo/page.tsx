'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useSearchParams, useRouter } from 'next/navigation';
import LudoBoard from '@/components/LudoBoard';
import Dice from '@/components/Dice';
import styles from './page.module.css';
import { useTTS } from '@/hooks/useTTS';
import { useToast, ToastContainer } from '@/components/Toast';
import { useA11y } from '@/hooks/useA11y';
import { useSpeechInput } from '@/hooks/useSpeechInput';

let socket: Socket;

export default function LudoPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const roomCode = searchParams.get('room') || '';
    const assignedColor = searchParams.get('color') || 'red';

    const [gameState, setGameState] = useState<any>(null);
    const [playerId, setPlayerId] = useState<string>(assignedColor);
    const [diceRolling, setDiceRolling] = useState(false);
    const [connected, setConnected] = useState(false);
    const [players, setPlayers] = useState<any[]>([]);
    const { speak } = useTTS();
    const { isListening, startListening, stopListening } = useSpeechInput();
    const { toasts, addToast } = useToast();
    const { settings, theme } = useA11y();
    const prevTurnRef = useRef<string | null>(null);
    const socketRef = useRef<Socket | null>(null);

    /* ── Announce helper — respects mode toggles ── */
    const announce = useCallback((msg: string, type: 'info' | 'success' | 'error' = 'info', onEnd?: () => void) => {
        if (settings.blind) {
            speak(msg, onEnd);
        } else {
            if (onEnd) setTimeout(onEnd, 500); // Small delay for non-blind flow
        }
        // Always show errors, or if deaf mode is on
        if (settings.deaf || type === 'error') addToast(msg, type);
    }, [settings.blind, settings.deaf, speak, addToast]);

    /* ── Describe all token positions for blind players ── */
    const describePositions = useCallback((state: any, pid: string) => {
        if (!settings.blind) return;
        const p = state.players[pid];
        if (!p) return;

        // Check if all are at base
        const allHome = p.tokens.every((t: any) => t.state === 'home');
        if (allHome) {
            speak("All tokens are at the base.");
            return;
        }

        const parts: string[] = [];
        p.tokens.forEach((t: any) => {
            if (t.state === 'home') parts.push(`Token ${t.id + 1} is in base`);
            else if (t.state === 'finished') parts.push(`Token ${t.id + 1} has finished`);
            else parts.push(`Token ${t.id + 1} is on step ${t.steps_moved}`);
        });
        speak(parts.join('. ') + '.');
    }, [settings.blind, speak]);

    /* ── Handle Token Click ── */
    const handleTokenClick = useCallback((tokenId: number) => {
        socketRef.current?.emit('move_token', {
            color: playerId,
            token_id: tokenId,
            room_code: roomCode || '',
        });
        announce(`Moving token ${tokenId + 1}.`, 'success');
    }, [playerId, roomCode, announce]);

    /* ── Announce moveable tokens after dice roll ── */
    const announceMoveableTokens = useCallback((state: any) => {
        if (!settings.blind) return;
        const moveable: number[] = state.moveable_tokens || [];
        if (moveable.length === 0) return;

        // Describe options
        const options = moveable.map((id: number) => {
            const t = state.players[state.current_turn].tokens[id];
            const pos = t.state === 'home' ? 'Base' : `Step ${t.steps_moved}`;
            return `Token ${id + 1} at ${pos}`;
        }).join('. ');

        if (moveable.length === 1) {
            speak(`Only token ${moveable[0] + 1} can move. Auto-selecting in 3 seconds.`);
        } else {
            speak(
                `${options}. Say "one", "two", "three", or "four", or press a number key.`,
                () => {
                    // Start listening ONLY after speech is done
                    setTimeout(() => {
                        startListening().then((text) => {
                            const num = parseInt(text.replace(/^\D+/g, '')) ||
                                (text.toLowerCase().includes('one') ? 1 :
                                    text.toLowerCase().includes('two') ? 2 :
                                        text.toLowerCase().includes('three') ? 3 :
                                            text.toLowerCase().includes('four') ? 4 : 0);

                            if (num >= 1 && num <= 4 && moveable.includes(num - 1)) {
                                handleTokenClick(num - 1);
                                speak(`Heard ${text}. Moving token ${num}.`);
                            } else {
                                speak(`Heard ${text}, but that's not a valid token.`);
                            }
                        }).catch(() => {
                            // Ignore errors or no speech
                        });
                    }, 500);
                }
            );
        }
    }, [settings.blind, speak, startListening, handleTokenClick]);

    /* ── Socket setup ── */
    useEffect(() => {
        socket = io('http://localhost:8000');
        socketRef.current = socket;

        socket.on('connect', () => {
            setConnected(true);

            if (roomCode) {
                // Multiplayer: register then join room
                // Try to get username from sessionStorage
                const username = sessionStorage.getItem('username') || 'Player';
                socket.emit('register', { username });
            } else {
                // Solo play: just request game state
                socket.emit('roll_dice', { room_code: '' }); // triggers global game creation
                // Immediately request a reset for fresh game
                socket.emit('reset_game', { room_code: '' });
            }
        });

        socket.on('registered', () => {
            if (roomCode) {
                socket.emit('join_game_room', { room_code: roomCode });
            }
        });

        socket.on('your_color', (data: { color: string }) => {
            setPlayerId(data.color);
            announce(`You are playing as ${data.color}.`);
        });

        socket.on('game_state', (state: any) => {
            setGameState(state);
        });

        socket.on('dice_rolled', (data: any) => {
            setDiceRolling(false);
            if (data.value > 0) {
                if (data.player === playerId) {
                    announce(`Your turn. Dice rolled ${data.value}.`);
                } else {
                    announce(`${data.player} rolled a ${data.value}.`);
                }
            }
        });

        socket.on('token_moved', (data: any) => {
            const isMe = data.color === playerId;
            const tokenName = `${data.color} token ${data.token_id + 1}`;

            let msg = '';
            if (data.from_state === 'home' && data.to_state === 'path') {
                msg = `${tokenName} left the base.`;
            } else if (data.to_state === 'finished') {
                msg = `${tokenName} finished the game!`;
            } else {
                const steps = (data.to_pos - data.from_pos + 52) % 52 || data.dice_value;
                // Note: steps calculation might be simple dice_value usually, 
                // but let's stick to a generic "moved X steps" or just "moved"
                msg = `${tokenName} moved ${data.dice_value} steps to step ${data.to_state === 'path' ? 'unknown' : 'destination'}.`;
                // Actually we have steps_moved in player state usually, but here we just have positions.
                // Simpler:
                msg = `${tokenName} moved ${data.dice_value} steps forward.`;
            }
            announce(msg);
        });

        socket.on('player_joined_room', (data: any) => {
            if (data.players) setPlayers(data.players);
            announce(`${data.username} joined the game!`);
        });

        socket.on('error', (data: any) => {
            announce(`Error: ${data.message}`, 'error');
            setDiceRolling(false);
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [roomCode]);

    /* ── Turn change announcements ── */
    useEffect(() => {
        if (!gameState) return;
        const newTurn = gameState.current_turn;
        if (prevTurnRef.current !== newTurn) {
            prevTurnRef.current = newTurn;
            if (newTurn === playerId) {
                announce("It's your turn!");
                describePositions(gameState, playerId);

                // BLIND AUTO-ROLL
                // BLIND AUTO-ROLL
                if (settings.blind && !gameState.waiting_for_move) {
                    announce('Auto-rolling dice in 3 seconds...', 'info', () => {
                        setTimeout(() => {
                            socketRef.current?.emit('roll_dice', { room_code: roomCode || '' });
                        }, 2000);
                    });
                }
            } else {
                announce(`${newTurn}'s turn. Next player.`);
            }
        }

        // After a dice roll, announce moveable tokens
        if (gameState.waiting_for_move && gameState.current_turn === playerId) {
            announceMoveableTokens(gameState);

            // Auto-select if only one token
            const moveable: number[] = gameState.moveable_tokens || [];
            if ((settings.blind || settings.neuro || settings.motor) && moveable.length === 1) {
                // Slower pace for accessibility: 3 seconds
                setTimeout(() => {
                    handleTokenClick(moveable[0]);
                    announce(`Auto-moved token ${moveable[0] + 1}.`, 'success');
                }, 3000);
            }
        }
    }, [gameState, playerId, settings.blind, settings.neuro, settings.motor, handleTokenClick, announce]);

    /* ── Keyboard controls ── */
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.repeat) return;

            // Motor / Blind: Spacebar to roll
            if (e.code === 'Space' && (settings.motor || settings.blind)) {
                e.preventDefault();
                if (gameState?.current_turn === playerId && !gameState?.waiting_for_move) {
                    handleRollDice();
                }
            }

            // Motor / Blind: Number keys 1-4 to pick token
            if ((settings.blind || settings.motor) && gameState?.waiting_for_move && gameState?.current_turn === playerId) {
                const num = parseInt(e.key);
                if (num >= 1 && num <= 4) {
                    e.preventDefault();
                    const tokenId = num - 1;
                    const moveable: number[] = gameState.moveable_tokens || [];
                    if (moveable.includes(tokenId)) {
                        handleTokenClick(tokenId);
                    } else {
                        speak(`Token ${num} cannot move. Try: ${moveable.map((n: number) => n + 1).join(', ')}.`);
                    }
                }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [gameState, playerId, settings.motor, settings.blind]);

    const handleRollDice = () => {
        setDiceRolling(true);
        socketRef.current?.emit('roll_dice', { room_code: roomCode || '' });
    };

    const handleReset = () => {
        socketRef.current?.emit('reset_game', { room_code: roomCode || '' });
        announce('Game reset!');
    };

    if (!gameState) {
        return (
            <div className={styles.loading}>
                <div className={styles.loadingSpinner} />
                <p className={styles.loadingText}>
                    {connected ? 'Loading game...' : 'Connecting to server...'}
                </p>
            </div>
        );
    }

    const isMyTurn = gameState.current_turn === playerId;
    const canRoll = isMyTurn && !gameState.waiting_for_move;

    const isScaled = settings.neuro || settings.motor;

    return (
        <main className={`${styles.container} ${isScaled ? styles.scaled : ''}`}>
            <header className={styles.header}>
                <h1 className={styles.title}>Ludo Royale</h1>
                <div className={styles.headerRight}>
                    <div className={styles.turnBadge} style={{ borderColor: gameState.current_turn }}>
                        <span className={styles.turnDot} style={{ backgroundColor: gameState.current_turn }} />
                        <span className={styles.turnText}>{gameState.current_turn.toUpperCase()}&apos;s turn</span>
                    </div>
                    <div className={styles.myColorBadge} style={{ borderColor: playerId }}>
                        <span className={styles.turnDot} style={{ backgroundColor: playerId }} />
                        <span className={styles.turnText}>You: {playerId.toUpperCase()}</span>
                    </div>
                </div>
            </header>

            <div className={styles.gameArea}>
                <LudoBoard
                    gameState={gameState}
                    onTokenClick={handleTokenClick}
                    currentPlayer={gameState.current_turn}
                    activeColors={gameState.active_colors || ['red', 'green', 'yellow', 'blue']}
                    moveableTokens={gameState.moveable_tokens || []}
                    pastel={theme === 'light'}
                />

                <div className={styles.sidebar}>
                    <Dice value={gameState.dice_value} rolling={diceRolling} onRoll={handleRollDice} disabled={!canRoll} />

                    {gameState.waiting_for_move && isMyTurn && (
                        <div className={styles.hint}>
                            Pick a token to move
                            {settings.blind && <span> (press 1–4)</span>}
                        </div>
                    )}
                    {!isMyTurn && <div className={styles.hint}>Waiting for {gameState.current_turn}…</div>}

                    <button className={styles.rollBtn} onClick={handleRollDice} disabled={!canRoll} aria-label="Roll Dice">
                        {canRoll ? 'ROLL DICE' : 'WAIT…'}
                    </button>

                    <button className={styles.resetBtn} onClick={handleReset} aria-label="Reset Game">
                        RESET
                    </button>

                    <button className={styles.backBtn} onClick={() => router.push('/social')} aria-label="Back to Social Hub">
                        BACK
                    </button>

                    {settings.blind && <div className={styles.modeTag}>Blind Mode: auto-roll + keys 1-4 or speech</div>}
                    {settings.motor && <div className={styles.modeTag}>🎮 Motor: press SPACE</div>}
                    {settings.neuro && <div className={styles.modeTag}>🧠 Neuro: auto-select single moves</div>}
                </div>
            </div>

            <ToastContainer toasts={toasts} />
        </main>
    );
}
