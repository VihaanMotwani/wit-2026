from enum import Enum
from typing import List, Dict, Optional
import random

class PlayerColor(str, Enum):
    RED = "red"
    GREEN = "green"
    YELLOW = "yellow"
    BLUE = "blue"

class TokenState(str, Enum):
    HOME = "home"
    PATH = "path"
    SAFE = "safe" # Inside the home stretch
    FINISHED = "finished"

class Token:
    def __init__(self, id: int, color: PlayerColor):
        self.id = id # 0-3
        self.color = color
        self.state = TokenState.HOME
        self.position = -1 # Path index (0-51)
        self.steps_moved = 0 # Total steps taken

class Player:
    def __init__(self, color: PlayerColor):
        self.color = color
        self.tokens = [Token(i, color) for i in range(4)]
        self.is_connected = False
        self.sid: Optional[str] = None

class LudoGame:
    ALL_COLORS = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE]

    def __init__(self, num_players: int = 2):
        num_players = max(1, min(4, num_players))
        self.active_colors = self.ALL_COLORS[:num_players]
        self.players: Dict[PlayerColor, Player] = {
            c: Player(c) for c in self.active_colors
        }
        self.current_turn = self.active_colors[0]
        self.dice_value = 0
        self.waiting_for_move = False
        self.winner: Optional[PlayerColor] = None
        self.turn_order = list(self.active_colors)
        self.num_players = num_players

    def roll_dice(self) -> int:
        if self.waiting_for_move:
            raise ValueError("Waiting for move, cannot roll")
        
        self.dice_value = random.randint(1, 6)
        
        if not self._can_move_any_token(self.current_turn, self.dice_value):
            self.waiting_for_move = False
            self._next_turn()
        else:
            self.waiting_for_move = True
            
        return self.dice_value

    def move_token(self, color: PlayerColor, token_id: int) -> bool:
        if not self.waiting_for_move:
            return False
        if color != self.current_turn:
            return False
            
        player = self.players[color]
        token = player.tokens[token_id]
        
        if not self._is_valid_move(token, self.dice_value):
            return False
            
        if token.state == TokenState.HOME:
            token.state = TokenState.PATH
            token.position = self._get_start_position(color)
            token.steps_moved = 0
        else:
            token.steps_moved += self.dice_value
            token.position = (token.position + self.dice_value) % 52
            
            if token.steps_moved >= 56:
                token.state = TokenState.FINISHED
                
        self.waiting_for_move = False
        
        if self.dice_value != 6:
            self._next_turn()
            
        return True

    def _next_turn(self):
        idx = self.turn_order.index(self.current_turn)
        self.current_turn = self.turn_order[(idx + 1) % len(self.turn_order)]


    def _can_move_any_token(self, color: PlayerColor, dice: int) -> bool:
        player = self.players[color]
        for token in player.tokens:
            if self._is_valid_move(token, dice):
                return True
        return False

    def _is_valid_move(self, token: Token, dice: int) -> bool:
        if token.state == TokenState.FINISHED:
            return False
        if token.state == TokenState.HOME:
            return dice == 6
        return True

    def _get_start_position(self, color: PlayerColor) -> int:
        starts = {
            PlayerColor.RED: 0,
            PlayerColor.GREEN: 13,
            PlayerColor.YELLOW: 26,
            PlayerColor.BLUE: 39
        }
        return starts[color]

    def get_state(self):
        moveable: list[int] = []
        if self.waiting_for_move:
            player = self.players[self.current_turn]
            for t in player.tokens:
                if self._is_valid_move(t, self.dice_value):
                    moveable.append(t.id)

        return {
            "current_turn": self.current_turn,
            "dice_value": self.dice_value,
            "waiting_for_move": self.waiting_for_move,
            "moveable_tokens": moveable,
            "num_players": self.num_players,
            "active_colors": [c.value for c in self.active_colors],
            "players": {
                c.value: {
                    "tokens": [
                        {
                            "id": t.id,
                            "state": t.state,
                            "position": t.position,
                            "steps_moved": t.steps_moved,
                        }
                        for t in p.tokens
                    ]
                }
                for c, p in self.players.items()
            },
        }
