"""
In-memory social system: users, friends, chat, game rooms.
No database — all state lives in Python dicts for hackathon scope.
"""

import random
import string
import time
from dataclasses import dataclass, field


def _gen_id(prefix: str = "USR", length: int = 4) -> str:
    chars = string.ascii_uppercase + string.digits
    return f"{prefix}-{''.join(random.choices(chars, k=length))}"


@dataclass
class User:
    uid: str
    username: str
    sid: str | None = None  # current socket id (None = offline)
    friends: set[str] = field(default_factory=set)
    pending_in: set[str] = field(default_factory=set)  # incoming requests
    pending_out: set[str] = field(default_factory=set)  # outgoing requests


@dataclass
class ChatMessage:
    from_uid: str
    to_uid: str
    text: str
    ts: float = field(default_factory=time.time)


@dataclass
class GameRoom:
    code: str
    game: str  # "ludo"
    host_uid: str
    players: dict[str, str] = field(default_factory=dict)  # uid → color
    invited: set[str] = field(default_factory=set)  # UIDs with pending invites
    started: bool = False

    COLORS = ["red", "green", "yellow", "blue"]

    def add_player(self, uid: str) -> str | None:
        if uid in self.players:
            return self.players[uid]
        if len(self.players) >= 4:
            return None
        color = self.COLORS[len(self.players)]
        self.players[uid] = color
        self.invited.discard(uid)
        return color


class SocialManager:
    def __init__(self):
        self.users: dict[str, User] = {}          # uid → User
        self.by_name: dict[str, str] = {}          # lowercase username → uid
        self.sid_to_uid: dict[str, str] = {}       # socket id → uid
        self.chats: dict[str, list[ChatMessage]] = {}  # "uid1:uid2" → msgs
        self.rooms: dict[str, GameRoom] = {}       # room code → GameRoom
        self.pending_invites: dict[str, dict] = {} # target_uid → invite info

    # ── Users ──

    def register(self, username: str, sid: str) -> User | None:
        name_lower = username.strip().lower()
        if not name_lower or len(name_lower) > 20:
            return None
        # If username taken, check if same user reconnecting
        if name_lower in self.by_name:
            existing = self.users[self.by_name[name_lower]]
            existing.sid = sid
            self.sid_to_uid[sid] = existing.uid
            return existing
        uid = _gen_id()
        while uid in self.users:
            uid = _gen_id()
        user = User(uid=uid, username=username.strip(), sid=sid)
        self.users[uid] = user
        self.by_name[name_lower] = uid
        self.sid_to_uid[sid] = uid
        return user

    def get_by_sid(self, sid: str) -> User | None:
        uid = self.sid_to_uid.get(sid)
        return self.users.get(uid) if uid else None

    def disconnect(self, sid: str) -> User | None:
        uid = self.sid_to_uid.pop(sid, None)
        if uid and uid in self.users:
            self.users[uid].sid = None
            return self.users[uid]
        return None

    def search(self, query: str) -> list[dict]:
        q = query.strip().lower()
        if not q:
            return []
        results = []
        for uid, user in self.users.items():
            if q in user.username.lower() or q in uid.lower():
                results.append({
                    "uid": uid,
                    "username": user.username,
                    "online": user.sid is not None,
                })
        return results[:20]

    # ── Friends ──

    def send_friend_request(self, from_uid: str, to_uid: str) -> bool:
        if from_uid == to_uid:
            return False
        sender = self.users.get(from_uid)
        target = self.users.get(to_uid)
        if not sender or not target:
            return False
        if to_uid in sender.friends:
            return False  # already friends
        sender.pending_out.add(to_uid)
        target.pending_in.add(from_uid)
        return True

    def accept_friend_request(self, uid: str, from_uid: str) -> bool:
        user = self.users.get(uid)
        sender = self.users.get(from_uid)
        if not user or not sender:
            return False
        if from_uid not in user.pending_in:
            return False
        user.pending_in.discard(from_uid)
        sender.pending_out.discard(uid)
        user.friends.add(from_uid)
        sender.friends.add(uid)
        return True

    def get_friends(self, uid: str) -> list[dict]:
        user = self.users.get(uid)
        if not user:
            return []
        return [
            {
                "uid": f_uid,
                "username": self.users[f_uid].username,
                "online": self.users[f_uid].sid is not None,
            }
            for f_uid in user.friends
            if f_uid in self.users
        ]

    def get_pending_requests(self, uid: str) -> list[dict]:
        user = self.users.get(uid)
        if not user:
            return []
        return [
            {"uid": r_uid, "username": self.users[r_uid].username}
            for r_uid in user.pending_in
            if r_uid in self.users
        ]

    # ── Chat ──

    def _chat_key(self, a: str, b: str) -> str:
        return ":".join(sorted([a, b]))

    def send_message(self, from_uid: str, to_uid: str, text: str) -> ChatMessage | None:
        if from_uid == to_uid or not text.strip():
            return None
        msg = ChatMessage(from_uid=from_uid, to_uid=to_uid, text=text.strip())
        key = self._chat_key(from_uid, to_uid)
        if key not in self.chats:
            self.chats[key] = []
        self.chats[key].append(msg)
        # Keep last 100
        if len(self.chats[key]) > 100:
            self.chats[key] = self.chats[key][-100:]
        return msg

    def get_chat_history(self, uid_a: str, uid_b: str) -> list[dict]:
        key = self._chat_key(uid_a, uid_b)
        msgs = self.chats.get(key, [])
        return [
            {
                "from_uid": m.from_uid,
                "from_username": self.users.get(m.from_uid, User("?", "?")).username,
                "text": m.text,
                "ts": m.ts,
            }
            for m in msgs[-50:]
        ]

    # ── Game Rooms ──

    def create_room(self, host_uid: str, game: str = "ludo") -> GameRoom:
        code = _gen_id("RM", 4)
        while code in self.rooms:
            code = _gen_id("RM", 4)
        room = GameRoom(code=code, game=game, host_uid=host_uid)
        room.add_player(host_uid)
        self.rooms[code] = room
        return room

    def join_room(self, code: str, uid: str) -> tuple[GameRoom | None, str | None]:
        room = self.rooms.get(code)
        if not room:
            return None, None
        color = room.add_player(uid)
        return room, color

    def send_game_invite(self, from_uid: str, to_uid: str, room_code: str):
        room = self.rooms.get(room_code)
        if room:
            room.invited.add(to_uid)
        # Store invite keyed by target uid → list of invites
        if to_uid not in self.pending_invites:
            self.pending_invites[to_uid] = []
        self.pending_invites[to_uid].append({
            "from_uid": from_uid,
            "from_username": self.users.get(from_uid, User("?", "?")).username,
            "room_code": room_code,
            "game": "ludo",
        })

    def cancel_invite(self, room_code: str, target_uid: str) -> bool:
        room = self.rooms.get(room_code)
        if not room:
            return False
        room.invited.discard(target_uid)
        # Remove from pending_invites
        if target_uid in self.pending_invites:
            self.pending_invites[target_uid] = [
                inv for inv in self.pending_invites[target_uid]
                if inv["room_code"] != room_code
            ]
            if not self.pending_invites[target_uid]:
                del self.pending_invites[target_uid]
        return True

    def decline_invite(self, room_code: str, target_uid: str) -> bool:
        return self.cancel_invite(room_code, target_uid)

    def get_pending_invite(self, uid: str) -> dict | None:
        invites = self.pending_invites.get(uid, [])
        return invites[0] if invites else None

    def pop_invite(self, uid: str, room_code: str) -> dict | None:
        invites = self.pending_invites.get(uid, [])
        for i, inv in enumerate(invites):
            if inv["room_code"] == room_code:
                return invites.pop(i)
        return None

    def get_room_lobby(self, room_code: str) -> dict | None:
        room = self.rooms.get(room_code)
        if not room:
            return None
        return {
            "room_code": room.code,
            "host_uid": room.host_uid,
            "game": room.game,
            "started": room.started,
            "players": [
                {"uid": uid, "username": self.users.get(uid, User("?", "?")).username, "color": color}
                for uid, color in room.players.items()
            ],
            "invited": [
                {"uid": uid, "username": self.users.get(uid, User("?", "?")).username}
                for uid in room.invited
                if uid in self.users
            ],
        }
