'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';
import { useA11y } from '@/hooks/useA11y';
import { useTTS } from '@/hooks/useTTS';
import { useToast, ToastContainer } from '@/components/Toast';
import A11yPanel from '@/components/A11yPanel';

let socket: Socket;

interface UserInfo { uid: string; username: string; online?: boolean; }
interface Message { from_uid: string; from_username: string; text: string; ts: number; }
interface GameInvite { from_uid: string; from_username: string; game: string; room_code: string; }
interface LobbyPlayer { uid: string; username: string; color: string; }
interface LobbyInvited { uid: string; username: string; }
interface LobbyState { room_code: string; host_uid: string; game: string; started: boolean; players: LobbyPlayer[]; invited: LobbyInvited[]; }

// Helper Icon Component
const GameIcon = ({ id }: { id: string }) => {
    switch (id) {
        case 'ludo': return (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <rect x="7" y="7" width="3" height="3" />
                <rect x="14" y="7" width="3" height="3" />
                <rect x="7" y="14" width="3" height="3" />
                <rect x="14" y="14" width="3" height="3" />
            </svg>
        );
        case 'tictactoe': return (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3L21 21" /><path d="M21 3L3 21" />
            </svg>
        );
        case 'chess': return (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v18" /><path d="M6 21h12" /><path d="M6 8h12" />
            </svg>
        );
        case 'uno': return (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="2" width="16" height="20" rx="2" />
                <circle cx="12" cy="12" r="4" />
            </svg>
        );
        default: return null;
    }
};

const GAMES = [
    { id: 'ludo', name: 'Ludo Royale', desc: '2–4 players • Classic board game' },
    { id: 'tictactoe', name: 'Tic Tac Toe', desc: '2 players • Coming soon' },
    { id: 'chess', name: 'Chess', desc: '2 players • Coming soon' },
    { id: 'uno', name: 'UNO', desc: '2–6 players • Coming soon' },
];

export default function SocialPage() {
    const router = useRouter();
    const { settings } = useA11y();
    const { speak } = useTTS();
    const { toasts, addToast } = useToast();

    // ── State ──
    const [registered, setRegistered] = useState(false);
    const [me, setMe] = useState<UserInfo | null>(null);
    const [friends, setFriends] = useState<UserInfo[]>([]);
    const [pending, setPending] = useState<UserInfo[]>([]);
    const [searchResults, setSearchResults] = useState<UserInfo[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [usernameInput, setUsernameInput] = useState('');

    // Track sent requests & sent invites
    const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());
    const [sentInvites, setSentInvites] = useState<Set<string>>(new Set());

    // Chat state
    const [chatWith, setChatWith] = useState<UserInfo | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [msgInput, setMsgInput] = useState('');
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Invite state
    const [invite, setInvite] = useState<GameInvite | null>(null);

    // Lobby state
    const [lobby, setLobby] = useState<LobbyState | null>(null);

    // Game picker state
    const [gamePickerFor, setGamePickerFor] = useState<UserInfo | null>(null);
    const [lobbyInvitePickerOpen, setLobbyInvitePickerOpen] = useState(false);

    // ── Accessibility ──
    const isScaled = settings.neuro || settings.motor;

    useEffect(() => {
        if (settings.deaf) {
            addToast('Deaf Mode: Visual cues & directions enabled', 'info');
        }
    }, [settings.deaf, addToast]);

    const announce = useCallback((msg: string) => {
        if (settings.blind) speak(msg);
        if (settings.deaf) addToast(msg, 'info');
    }, [settings.blind, settings.deaf, speak, addToast]);

    // ── Socket setup ──
    useEffect(() => {
        socket = io('http://localhost:8000');

        socket.on('registered', (data: UserInfo) => {
            setMe(data);
            setRegistered(true);
            announce(`Welcome ${data.username}! Your ID is ${data.uid}`);
        });

        socket.on('friend_list_updated', (list: UserInfo[]) => {
            setFriends(list);
        });

        socket.on('pending_requests', (list: UserInfo[]) => {
            setPending(list);
        });

        socket.on('search_results', (list: UserInfo[]) => {
            setSearchResults(list);
        });

        socket.on('friend_request_received', (data: { from_uid: string; from_username: string }) => {
            announce(`Friend request from ${data.from_username}!`);
        });

        socket.on('request_sent', (data: { to_uid: string }) => {
            setSentRequests(prev => new Set(prev).add(data.to_uid));
            announce('Friend request sent!');
        });

        socket.on('new_message', (msg: Message) => {
            setMessages(prev => [...prev, msg]);
            if (settings.blind) {
                speak(`${msg.from_username} says: ${msg.text}`);
            }
        });

        socket.on('chat_history', (data: { with_uid: string; messages: Message[] }) => {
            setMessages(data.messages);
        });

        socket.on('game_invite_received', (inv: GameInvite) => {
            setInvite(inv);
            announce(`${inv.from_username} invited you to play ${inv.game}!`);
        });

        socket.on('room_created', (lobbyData: LobbyState) => {
            setLobby(lobbyData);
            announce(`Room created! Invite friends and start when ready.`);
        });

        socket.on('game_joined', (data: any) => {
            // Don't navigate — show lobby instead
            setLobby(data.lobby);
            announce(`Joined room! Waiting for host to start.`);
        });

        socket.on('lobby_updated', (lobbyData: LobbyState) => {
            setLobby(lobbyData);
        });

        socket.on('invite_cancelled', () => {
            setInvite(null);
            announce('Invite was cancelled.');
        });

        socket.on('invite_declined', (data: { username: string }) => {
            announce(`${data.username} declined the invite.`);
        });

        socket.on('game_started', (data: { room_code: string; color: string }) => {
            setLobby(null);
            router.push(`/ludo?room=${data.room_code}&color=${data.color}`);
        });

        socket.on('error', (data: { message: string }) => {
            announce(`Error: ${data.message}`);
        });

        return () => { socket.disconnect(); };
    }, []);

    // Scroll chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // ── Handlers ──
    const handleRegister = () => {
        if (!usernameInput.trim()) return;
        socket.emit('register', { username: usernameInput.trim() });
    };

    const handleSearch = () => {
        if (!searchQuery.trim()) return;
        socket.emit('search_users', { query: searchQuery.trim() });
    };

    const handleAddFriend = (uid: string) => {
        socket.emit('send_friend_request', { to_uid: uid });
    };

    const handleAcceptRequest = (fromUid: string) => {
        socket.emit('accept_friend_request', { from_uid: fromUid });
    };

    const openChat = (friend: UserInfo) => {
        setChatWith(friend);
        setMessages([]);
        socket.emit('load_chat', { with_uid: friend.uid });
        announce(`Chatting with ${friend.username}`);
    };

    const sendMsg = () => {
        if (!msgInput.trim() || !chatWith) return;
        socket.emit('send_message', { to_uid: chatWith.uid, text: msgInput.trim() });
        setMsgInput('');
    };

    const openGamePicker = (friend: UserInfo) => {
        setGamePickerFor(friend);
        announce(`Choose a game to play with ${friend.username}`);
    };

    const inviteToGame = (gameId: string) => {
        if (!gamePickerFor) return;
        socket.emit('send_game_invite', { to_uid: gamePickerFor.uid, game: gameId });
        setSentInvites(prev => new Set(prev).add(gamePickerFor.uid));
        announce(`Inviting ${gamePickerFor.username} to ${gameId}...`);
        setGamePickerFor(null);
    };

    const acceptInvite = () => {
        if (!invite) return;
        socket.emit('accept_game_invite', { room_code: invite.room_code });
        setInvite(null);
    };

    const declineInvite = () => {
        if (!invite) return;
        socket.emit('decline_game_invite', { room_code: invite.room_code });
        setInvite(null);
    };

    const lobbyInviteFriend = (friend: UserInfo) => {
        if (!lobby) return;
        socket.emit('invite_to_room', { room_code: lobby.room_code, to_uid: friend.uid });
        setSentInvites(prev => new Set(prev).add(friend.uid));
        setLobbyInvitePickerOpen(false);
        announce(`Inviting ${friend.username}...`);
    };

    const lobbyCancelInvite = (targetUid: string) => {
        if (!lobby) return;
        socket.emit('cancel_game_invite', { room_code: lobby.room_code, target_uid: targetUid });
    };

    const lobbyStartGame = () => {
        if (!lobby) return;
        socket.emit('start_game', { room_code: lobby.room_code });
    };

    const lobbyClose = () => {
        setLobby(null);
    };

    // Check if search result is already a friend or pending
    const getAddBtnState = (uid: string): 'add' | 'pending' | 'friend' => {
        if (friends.some(f => f.uid === uid)) return 'friend';
        if (sentRequests.has(uid)) return 'pending';
        return 'add';
    };

    // ══════════════════════════════════
    //  REGISTER SCREEN
    // ══════════════════════════════════
    if (!registered) {
        return (
            <main className={`${styles.container} ${isScaled ? styles.scaled : ''}`}>
                <A11yPanel />
                <div className={styles.registerCard}>
                    <h1 className={styles.logo}>Games Hub</h1>
                    <p className={styles.subtitle}>Enter a username to get started</p>
                    <input
                        className={styles.bigInput}
                        value={usernameInput}
                        onChange={e => setUsernameInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleRegister()}
                        placeholder="Your username..."
                        aria-label="Choose your username"
                        autoFocus
                    />
                    <button className={styles.bigBtn} onClick={handleRegister} aria-label="Join Games Hub">
                        JOIN
                    </button>
                </div>
                <ToastContainer toasts={toasts} />
            </main>
        );
    }

    // ══════════════════════════════════
    //  MAIN SOCIAL DASHBOARD
    // ══════════════════════════════════
    return (
        <main className={`${styles.container} ${isScaled ? styles.scaled : ''}`}>
            <A11yPanel />
            {/* Header */}
            <header className={styles.header}>
                <div>
                    <h1 className={styles.logo}>Games Hub</h1>
                    <span className={styles.myId}>{me?.username} • {me?.uid}</span>
                </div>
                <button className={styles.playBtn} onClick={() => router.push('/')} aria-label="Browse games">
                    GAMES
                </button>
            </header>



            <div className={styles.dashboard}>
                {/* ── LEFT: Friends + Search ── */}
                <section className={styles.panel} aria-label="Friends and Search">
                    {/* Search */}
                    <div className={styles.searchBox}>
                        <input
                            className={styles.bigInput}
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSearch()}
                            placeholder="Search users..."
                            aria-label="Search for users by name or ID"
                        />
                        <button className={styles.searchBtn} onClick={handleSearch} aria-label="Search">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
                            </svg>
                        </button>
                    </div>

                    {/* Search Results */}
                    {searchResults.length > 0 && (
                        <div className={styles.section}>
                            <h3 className={styles.sectionTitle}>Search Results</h3>
                            {searchResults.map(u => {
                                const state = getAddBtnState(u.uid);
                                return (
                                    <div key={u.uid} className={styles.userRow}>
                                        <div className={styles.userInfo}>
                                            <span className={styles.userName}>{u.username}</span>
                                            <span className={styles.userId}>{u.uid}</span>
                                        </div>
                                        <span className={`${styles.status} ${u.online ? styles.online : styles.offline}`}>
                                            {u.online ? (
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                                                    <circle cx="12" cy="12" r="10" />
                                                </svg>
                                            ) : (
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none" style={{ opacity: 0.5 }}>
                                                    <circle cx="12" cy="12" r="10" />
                                                </svg>
                                            )}
                                        </span>
                                        {state === 'add' && (
                                            <button className={styles.actionBtn} onClick={() => handleAddFriend(u.uid)} aria-label={`Add ${u.username} as friend`}>
                                                ADD
                                            </button>
                                        )}
                                        {state === 'pending' && (
                                            <button className={`${styles.actionBtn} ${styles.pendingBtn}`} disabled aria-label="Friend request pending">
                                                PENDING
                                            </button>
                                        )}
                                        {state === 'friend' && (
                                            <span className={styles.friendBadge}>FRIENDS</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Pending Requests */}
                    {pending.length > 0 && (
                        <div className={styles.section}>
                            <h3 className={styles.sectionTitle}>Friend Requests</h3>
                            {pending.map(u => (
                                <div key={u.uid} className={styles.userRow}>
                                    <div className={styles.userInfo}>
                                        <span className={styles.userName}>{u.username}</span>
                                        <span className={styles.userId}>{u.uid}</span>
                                    </div>
                                    <button className={`${styles.actionBtn} ${styles.acceptBtn}`} onClick={() => handleAcceptRequest(u.uid)} aria-label={`Accept friend request from ${u.username}`}>
                                        ACCEPT
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Friends List */}
                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Friends</h3>
                        {friends.length === 0 && (
                            <p className={styles.emptyText}>No friends yet. Search and add people!</p>
                        )}
                        {friends.map(f => (
                            <div key={f.uid} className={styles.userRow}>
                                <div className={styles.userInfo}>
                                    <span className={styles.userName}>{f.username}</span>
                                </div>
                                <span className={`${styles.statusDot} ${f.online ? styles.online : ''}`} aria-label={f.online ? 'Online' : 'Offline'} />
                                <button className={styles.actionBtn} onClick={() => openChat(f)} aria-label={`Chat with ${f.username}`}>
                                    CHAT
                                </button>
                                {sentInvites.has(f.uid) ? (
                                    <button className={`${styles.actionBtn} ${styles.pendingBtn}`} disabled aria-label="Invite sent">
                                        INVITED
                                    </button>
                                ) : (
                                    <button className={`${styles.actionBtn} ${styles.inviteBtn}`} onClick={() => openGamePicker(f)} aria-label={`Invite ${f.username} to a game`}>
                                        INVITE
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── RIGHT: Chat ── */}
                <section className={styles.chatPanel} aria-label="Chat">
                    {chatWith ? (
                        <>
                            <div className={styles.chatHeader}>
                                <button className={styles.backBtn} onClick={() => setChatWith(null)} aria-label="Close chat">←</button>
                                <h3 className={styles.chatTitle}>{chatWith.username}</h3>
                            </div>
                            <div className={styles.chatMessages} role="log" aria-label="Chat messages" aria-live="polite">
                                {messages.length === 0 && <p className={styles.emptyText}>No messages yet. Say hi!</p>}
                                {messages.map((m, i) => (
                                    <div key={i} className={`${styles.msg} ${m.from_uid === me?.uid ? styles.msgMine : styles.msgTheirs}`}>
                                        <span className={styles.msgAuthor}>{m.from_uid === me?.uid ? 'You' : m.from_username}</span>
                                        <span className={styles.msgText}>{m.text}</span>
                                    </div>
                                ))}
                                <div ref={chatEndRef} />
                            </div>
                            <div className={styles.chatInputRow}>
                                <input
                                    className={styles.bigInput}
                                    value={msgInput}
                                    onChange={e => setMsgInput(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && sendMsg()}
                                    placeholder="Type a message..."
                                    aria-label="Type a message"
                                />
                                <button className={styles.sendBtn} onClick={sendMsg} aria-label="Send message">
                                    SEND
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className={styles.chatEmpty}>
                            <span className={styles.chatEmptyIcon}>💬</span>
                            <p>Select a friend to start chatting</p>
                        </div>
                    )}
                </section>
            </div>

            {/* ── Game Picker Modal ── */}
            {gamePickerFor && (
                <div className={styles.inviteOverlay} role="dialog" aria-label="Choose a game">
                    <div className={styles.gamePickerCard}>
                        <h2 className={styles.pickerTitle}>Choose a Game</h2>
                        <p className={styles.pickerSubtitle}>Invite <strong>{gamePickerFor.username}</strong> to play</p>
                        <div className={styles.gameGrid}>
                            {GAMES.map(g => (
                                <button
                                    key={g.id}
                                    className={`${styles.gameCard} ${g.id !== 'ludo' ? styles.gameCardDisabled : ''}`}
                                    onClick={() => g.id === 'ludo' && inviteToGame(g.id)}
                                    disabled={g.id !== 'ludo'}
                                    aria-label={`Play ${g.name}${g.id !== 'ludo' ? ' (coming soon)' : ''}`}
                                >
                                    <span className={styles.gameIcon}>{g.icon}</span>
                                    <span className={styles.gameName}>{g.name}</span>
                                    <span className={styles.gameDesc}>{g.desc}</span>
                                </button>
                            ))}
                        </div>
                        <button className={`${styles.bigBtn} ${styles.declineBtn}`} onClick={() => setGamePickerFor(null)} aria-label="Cancel">
                            CANCEL
                        </button>
                    </div>
                </div>
            )}

            {/* ── Game Invite Popup ── */}
            {invite && (
                <div className={styles.inviteOverlay} role="alertdialog" aria-label="Game Invite">
                    <div className={styles.inviteCard}>
                        <h2>🎲 Game Invite!</h2>
                        <p className={styles.inviteText}>
                            <strong>{invite.from_username}</strong> wants to play <strong>{invite.game.toUpperCase()}</strong>
                        </p>
                        <div className={styles.inviteActions}>
                            <button className={`${styles.bigBtn} ${styles.acceptInvBtn}`} onClick={acceptInvite} aria-label="Accept game invite">
                                ✅ ACCEPT
                            </button>
                            <button className={`${styles.bigBtn} ${styles.declineBtn}`} onClick={declineInvite} aria-label="Decline game invite">
                                ❌ DECLINE
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Lobby Overlay ── */}
            {lobby && (
                <div className={styles.inviteOverlay} role="dialog" aria-label="Game Lobby">
                    <div className={styles.gamePickerCard}>
                        <h2 className={styles.pickerTitle}>🏠 Game Lobby</h2>
                        <p className={styles.pickerSubtitle}>Room: <strong>{lobby.room_code}</strong></p>

                        {/* Players in lobby */}
                        <div className={styles.section}>
                            <h3 className={styles.sectionTitle}>✅ Players</h3>
                            {lobby.players.map(p => (
                                <div key={p.uid} className={styles.userRow}>
                                    <div className={styles.userInfo}>
                                        <span className={styles.userName}>{p.username}</span>
                                        <span className={styles.userId} style={{ color: p.color }}>● {p.color.toUpperCase()}</span>
                                    </div>
                                    {p.uid === lobby.host_uid && <span className={styles.friendBadge}>👑 HOST</span>}
                                </div>
                            ))}
                        </div>

                        {/* Pending invites */}
                        {lobby.invited.length > 0 && (
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>⏳ Pending Invites</h3>
                                {lobby.invited.map(inv => (
                                    <div key={inv.uid} className={styles.userRow}>
                                        <div className={styles.userInfo}>
                                            <span className={styles.userName}>{inv.username}</span>
                                        </div>
                                        {lobby.host_uid === me?.uid && (
                                            <button className={`${styles.actionBtn} ${styles.declineBtn}`} onClick={() => lobbyCancelInvite(inv.uid)} aria-label={`Cancel invite for ${inv.username}`}>
                                                ✕ CANCEL
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Host actions */}
                        {lobby.host_uid === me?.uid && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                                {lobby.players.length + lobby.invited.length < 4 && (
                                    lobbyInvitePickerOpen ? (
                                        <div className={styles.section}>
                                            <h3 className={styles.sectionTitle}>Invite a friend</h3>
                                            {friends.filter(f => !lobby.players.some(p => p.uid === f.uid) && !lobby.invited.some(i => i.uid === f.uid)).map(f => (
                                                <div key={f.uid} className={styles.userRow}>
                                                    <div className={styles.userInfo}>
                                                        <span className={styles.userName}>{f.username}</span>
                                                    </div>
                                                    <button className={`${styles.actionBtn} ${styles.inviteBtn}`} onClick={() => lobbyInviteFriend(f)} aria-label={`Invite ${f.username}`}>
                                                        ➕ INVITE
                                                    </button>
                                                </div>
                                            ))}
                                            <button className={`${styles.actionBtn}`} onClick={() => setLobbyInvitePickerOpen(false)}>Done</button>
                                        </div>
                                    ) : (
                                        <button className={`${styles.bigBtn} ${styles.inviteBtn}`} onClick={() => setLobbyInvitePickerOpen(true)} aria-label="Invite more friends">
                                            ➕ INVITE MORE
                                        </button>
                                    )
                                )}
                                <button
                                    className={`${styles.bigBtn} ${styles.acceptInvBtn}`}
                                    onClick={lobbyStartGame}
                                    disabled={lobby.players.length < 2}
                                    aria-label="Start the game"
                                >
                                    🚀 START GAME ({lobby.players.length} players)
                                </button>
                            </div>
                        )}

                        {/* Non-host sees waiting message */}
                        {lobby.host_uid !== me?.uid && (
                            <p className={styles.emptyText} style={{ marginTop: '1rem', textAlign: 'center' }}>
                                Waiting for host to start the game...
                            </p>
                        )}

                        <button className={`${styles.bigBtn} ${styles.declineBtn}`} onClick={lobbyClose} style={{ marginTop: '0.75rem' }} aria-label="Leave lobby">
                            ← LEAVE
                        </button>
                    </div>
                </div>
            )}

            <ToastContainer toasts={toasts} />
        </main>
    );
}
