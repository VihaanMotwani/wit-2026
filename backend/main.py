from fastapi import FastAPI
import socketio
import uvicorn
from backend.game_logic.ludo import LudoGame, PlayerColor
from backend.social import SocialManager

# ── Server setup ──
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
app = FastAPI()
socket_app = socketio.ASGIApp(sio, app)

social = SocialManager()
games: dict[str, LudoGame] = {}  # room_code → LudoGame

@app.get("/")
async def root():
    return {"message": "Accessible Games Hub Backend"}

# ════════════════════════════════════════
#  CONNECTION
# ════════════════════════════════════════

@sio.event
async def connect(sid, environ):
    print(f"Connected: {sid}")

@sio.event
async def disconnect(sid):
    user = social.disconnect(sid)
    if user:
        # Notify friends that user went offline
        for f_uid in user.friends:
            friend = social.users.get(f_uid)
            if friend and friend.sid:
                await sio.emit('friend_list_updated',
                    social.get_friends(f_uid), room=friend.sid)
    print(f"Disconnected: {sid}")

# ════════════════════════════════════════
#  USER REGISTRATION
# ════════════════════════════════════════

@sio.event
async def register(sid, data):
    username = data.get('username', '').strip()
    if not username:
        await sio.emit('error', {'message': 'Username required'}, room=sid)
        return
    user = social.register(username, sid)
    if not user:
        await sio.emit('error', {'message': 'Invalid username'}, room=sid)
        return
    await sio.emit('registered', {
        'uid': user.uid,
        'username': user.username,
    }, room=sid)
    # Send existing data
    await sio.emit('friend_list_updated', social.get_friends(user.uid), room=sid)
    await sio.emit('pending_requests', social.get_pending_requests(user.uid), room=sid)
    # Notify friends user is online
    for f_uid in user.friends:
        friend = social.users.get(f_uid)
        if friend and friend.sid:
            await sio.emit('friend_list_updated',
                social.get_friends(f_uid), room=friend.sid)

# ════════════════════════════════════════
#  SEARCH USERS
# ════════════════════════════════════════

@sio.event
async def search_users(sid, data):
    query = data.get('query', '')
    results = social.search(query)
    # Exclude self
    user = social.get_by_sid(sid)
    if user:
        results = [r for r in results if r['uid'] != user.uid]
    await sio.emit('search_results', results, room=sid)

# ════════════════════════════════════════
#  FRIENDS
# ════════════════════════════════════════

@sio.event
async def send_friend_request(sid, data):
    user = social.get_by_sid(sid)
    if not user:
        return
    to_uid = data.get('to_uid', '')
    ok = social.send_friend_request(user.uid, to_uid)
    if ok:
        target = social.users.get(to_uid)
        if target and target.sid:
            await sio.emit('friend_request_received', {
                'from_uid': user.uid,
                'from_username': user.username,
            }, room=target.sid)
            await sio.emit('pending_requests',
                social.get_pending_requests(to_uid), room=target.sid)
        await sio.emit('request_sent', {'to_uid': to_uid}, room=sid)

@sio.event
async def accept_friend_request(sid, data):
    user = social.get_by_sid(sid)
    if not user:
        return
    from_uid = data.get('from_uid', '')
    ok = social.accept_friend_request(user.uid, from_uid)
    if ok:
        # Update both users' friend lists
        await sio.emit('friend_list_updated', social.get_friends(user.uid), room=sid)
        await sio.emit('pending_requests',
            social.get_pending_requests(user.uid), room=sid)
        sender = social.users.get(from_uid)
        if sender and sender.sid:
            await sio.emit('friend_list_updated',
                social.get_friends(from_uid), room=sender.sid)

# ════════════════════════════════════════
#  CHAT
# ════════════════════════════════════════

@sio.event
async def send_message(sid, data):
    user = social.get_by_sid(sid)
    if not user:
        return
    to_uid = data.get('to_uid', '')
    text = data.get('text', '')
    msg = social.send_message(user.uid, to_uid, text)
    if msg:
        payload = {
            'from_uid': user.uid,
            'from_username': user.username,
            'to_uid': to_uid,
            'text': msg.text,
            'ts': msg.ts,
        }
        # Send to both sender and receiver
        await sio.emit('new_message', payload, room=sid)
        target = social.users.get(to_uid)
        if target and target.sid:
            await sio.emit('new_message', payload, room=target.sid)

@sio.event
async def load_chat(sid, data):
    user = social.get_by_sid(sid)
    if not user:
        return
    with_uid = data.get('with_uid', '')
    history = social.get_chat_history(user.uid, with_uid)
    await sio.emit('chat_history', {
        'with_uid': with_uid,
        'messages': history,
    }, room=sid)

# ════════════════════════════════════════
#  GAME INVITES + ROOMS (Lobby system)
# ════════════════════════════════════════

async def _emit_lobby_update(room_code: str):
    """Broadcast lobby state to all players in a room."""
    lobby = social.get_room_lobby(room_code)
    if not lobby:
        return
    room = social.rooms.get(room_code)
    if not room:
        return
    for uid in room.players:
        p = social.users.get(uid)
        if p and p.sid:
            await sio.emit('lobby_updated', lobby, room=p.sid)

@sio.event
async def send_game_invite(sid, data):
    """Host creates a room and sends the first invite. No LudoGame yet."""
    user = social.get_by_sid(sid)
    if not user:
        return
    to_uid = data.get('to_uid', '')
    game_type = data.get('game', 'ludo')

    # Create room (no game yet — that happens on start_game)
    room = social.create_room(user.uid, game_type)
    social.send_game_invite(user.uid, to_uid, room.code)

    # Notify host with lobby state
    lobby = social.get_room_lobby(room.code)
    await sio.emit('room_created', lobby, room=sid)

    # Notify target
    target = social.users.get(to_uid)
    if target and target.sid:
        await sio.emit('game_invite_received', {
            'from_uid': user.uid,
            'from_username': user.username,
            'game': game_type,
            'room_code': room.code,
        }, room=target.sid)

@sio.event
async def invite_to_room(sid, data):
    """Host invites another friend to an existing room."""
    user = social.get_by_sid(sid)
    if not user:
        return
    room_code = data.get('room_code', '')
    to_uid = data.get('to_uid', '')
    room = social.rooms.get(room_code)
    if not room or room.host_uid != user.uid:
        await sio.emit('error', {'message': 'Not the host'}, room=sid)
        return
    if room.started:
        await sio.emit('error', {'message': 'Game already started'}, room=sid)
        return
    if len(room.players) + len(room.invited) >= 4:
        await sio.emit('error', {'message': 'Room is full'}, room=sid)
        return

    social.send_game_invite(user.uid, to_uid, room_code)

    # Notify target
    target = social.users.get(to_uid)
    if target and target.sid:
        await sio.emit('game_invite_received', {
            'from_uid': user.uid,
            'from_username': user.username,
            'game': room.game,
            'room_code': room_code,
        }, room=target.sid)

    # Update lobby for all current players
    await _emit_lobby_update(room_code)

@sio.event
async def cancel_game_invite(sid, data):
    """Host cancels a pending invite."""
    user = social.get_by_sid(sid)
    if not user:
        return
    room_code = data.get('room_code', '')
    target_uid = data.get('target_uid', '')
    room = social.rooms.get(room_code)
    if not room or room.host_uid != user.uid:
        return

    social.cancel_invite(room_code, target_uid)

    # Notify target that invite was cancelled
    target = social.users.get(target_uid)
    if target and target.sid:
        await sio.emit('invite_cancelled', {
            'room_code': room_code,
        }, room=target.sid)

    await _emit_lobby_update(room_code)

@sio.event
async def decline_game_invite(sid, data):
    """Target declines an invite."""
    user = social.get_by_sid(sid)
    if not user:
        return
    room_code = data.get('room_code', '')
    social.decline_invite(room_code, user.uid)

    # Notify host
    room = social.rooms.get(room_code)
    if room:
        host = social.users.get(room.host_uid)
        if host and host.sid:
            await sio.emit('invite_declined', {
                'room_code': room_code,
                'uid': user.uid,
                'username': user.username,
            }, room=host.sid)
        await _emit_lobby_update(room_code)

@sio.event
async def accept_game_invite(sid, data):
    """Target accepts an invite — joins room but game doesn't start yet."""
    user = social.get_by_sid(sid)
    if not user:
        return
    room_code = data.get('room_code', '')
    social.pop_invite(user.uid, room_code)
    room, color = social.join_room(room_code, user.uid)
    if not room or not color:
        await sio.emit('error', {'message': 'Could not join room'}, room=sid)
        return

    # Tell the accepter their color and lobby state
    lobby = social.get_room_lobby(room_code)
    await sio.emit('game_joined', {
        'room_code': room.code,
        'color': color,
        'lobby': lobby,
    }, room=sid)

    # Update lobby for everyone
    await _emit_lobby_update(room_code)

@sio.event
async def start_game(sid, data):
    """Host starts the game — creates LudoGame and navigates everyone."""
    user = social.get_by_sid(sid)
    if not user:
        return
    room_code = data.get('room_code', '')
    room = social.rooms.get(room_code)
    if not room or room.host_uid != user.uid:
        await sio.emit('error', {'message': 'Not the host'}, room=sid)
        return
    if room.started:
        await sio.emit('error', {'message': 'Game already started'}, room=sid)
        return
    if len(room.players) < 2:
        await sio.emit('error', {'message': 'Need at least 2 players'}, room=sid)
        return

    # Create the actual game
    room.started = True
    games[room_code] = LudoGame(num_players=len(room.players))

    # Notify all players to navigate to the game
    for uid, color in room.players.items():
        p = social.users.get(uid)
        if p and p.sid:
            await sio.emit('game_started', {
                'room_code': room_code,
                'color': color,
                'num_players': len(room.players),
            }, room=p.sid)

@sio.event
async def join_game_room(sid, data):
    """Called when navigating to /ludo?room=CODE"""
    user = social.get_by_sid(sid)
    room_code = data.get('room_code', '')
    room = social.rooms.get(room_code)
    if not room:
        await sio.emit('error', {'message': 'Room not found'}, room=sid)
        return
    game = games.get(room_code)
    if not game:
        # Game hasn't started yet — send lobby state instead
        lobby = social.get_room_lobby(room_code)
        await sio.emit('lobby_updated', lobby, room=sid)
        return
    color = room.players.get(user.uid) if user else None
    await sio.enter_room(sid, f"game_{room_code}")
    await sio.emit('game_state', game.get_state(), room=sid)
    if color:
        await sio.emit('your_color', {'color': color}, room=sid)

# ════════════════════════════════════════
#  LUDO GAME EVENTS (room-scoped)
# ════════════════════════════════════════

@sio.event
async def roll_dice(sid, data=None):
    room_code = data.get('room_code', '') if data else ''

    # Find which room this player is in
    game = games.get(room_code)
    if not game:
        # Fallback: single-player mode with global game
        if 'global' not in games:
            games['global'] = LudoGame(num_players=1)
        game = games['global']
        room_code = 'global'

    try:
        value = game.roll_dice()
        await sio.emit('dice_rolled', {
            'value': value,
            'player': game.current_turn,
        }, room=f"game_{room_code}" if room_code != 'global' else sid)
        state = game.get_state()
        if room_code != 'global':
            await sio.emit('game_state', state, room=f"game_{room_code}")
        else:
            await sio.emit('game_state', state, room=sid)
    except ValueError as e:
        await sio.emit('error', {'message': str(e)}, room=sid)

@sio.event
async def move_token(sid, data):
    room_code = data.get('room_code', '')
    game = games.get(room_code)
    if not game:
        if 'global' not in games:
            games['global'] = LudoGame()
        game = games['global']
        room_code = 'global'

    try:
        # Extract and validate payload
        color_str = data.get('color')
        token_id_val = data.get('token_id')

        if not color_str:
            await sio.emit('error', {'message': 'Color not provided'}, room=sid)
            return
        
        try:
            color = PlayerColor(color_str)
        except ValueError:
            await sio.emit('error', {'message': 'Invalid color'}, room=sid)
            return

        if token_id_val is None:
            await sio.emit('error', {'message': 'Token ID not provided'}, room=sid)
            return
        
        token_id = int(token_id_val)

        # Capture state before move
        player = game.players[color]
        token = player.tokens[token_id]
        prev_state = token.state
        prev_pos = token.position

        success = game.move_token(color, token_id)
        if success:
            state = game.get_state()
            
            # Emit precise move details for announcements
            move_data = {
                "color": color.value,
                "token_id": token_id,
                "dice_value": game.dice_value,
                "from_state": prev_state.value,
                "to_state": token.state.value,
                "from_pos": prev_pos,
                "to_pos": token.position,
            }

            if room_code != 'global':
                await sio.emit('token_moved', move_data, room=f"game_{room_code}")
                await sio.emit('game_state', state, room=f"game_{room_code}")
            else:
                await sio.emit('token_moved', move_data)
                await sio.emit('game_state', state)
        else:
            await sio.emit('error', {'message': 'Invalid move'}, room=sid)
    except Exception as e:
        await sio.emit('error', {'message': str(e)}, room=sid)

@sio.event
async def reset_game(sid, data=None):
    room_code = data.get('room_code', '') if data else ''
    if not room_code:
        room_code = 'global'
    num_players = data.get('num_players', 1) if data else 1
    # If there's an existing game, preserve num_players unless specified
    existing = games.get(room_code)
    if existing and not (data and 'num_players' in data):
        num_players = existing.num_players
    games[room_code] = LudoGame(num_players=num_players)
    state = games[room_code].get_state()
    if room_code != 'global':
        await sio.emit('game_state', state, room=f"game_{room_code}")
    else:
        await sio.emit('game_state', state, room=sid)

if __name__ == "__main__":
    uvicorn.run("main:socket_app", host="0.0.0.0", port=8000, reload=True)
