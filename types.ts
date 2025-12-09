
export interface User {
  uid: string;
  name: string;
  username: string; // Added unique username
  email: string;
  avatarURL: string;
  bio: string;
  online: boolean;
  lastRead?: Record<string, number>;
}

export interface Message {
  id?: string;
  sender: string;
  senderName?: string; 
  text: string;
  time: number;
  type?: 'text' | 'game_invite' | 'system' | 'tournament_invite';
  gameType?: 'kasoti' | 'rps' | 'chess' | 'drawing' | 'neontype' | 'connect4' | 'battleship' | 'codebreaker' | 'magma' | 'checkers' | 'riddle';
  isSecret?: boolean;
  replyToId?: string | null;
  reactions?: Record<string, string>;
  isDeleted?: boolean; 
  deletedFor?: Record<string, boolean>; 
}

export interface ChatReference {
  chatId: string;
  friendUid?: string; 
  friendName?: string; 
  friendAvatar?: string;
  isGroup?: boolean;
  groupName?: string;
  lastMsg?: string;
  unreadCount: number;
  online?: boolean; 
}

export interface GameSession {
  type: 'kasoti' | 'rps' | 'chess' | 'drawing' | 'neontype' | 'connect4' | 'battleship' | 'codebreaker' | 'magma' | 'checkers' | 'riddle';
  active: boolean;
  turn: string; 
  players: {
      p1: string; 
      p1Name?: string;
      p2?: string; 
      p2Name?: string;
  };
  p1Ready?: boolean;
  p2Ready?: boolean;
  status: 'pending' | 'playing' | 'finished';
  winner?: string;
  winnerName?: string;
  data: any; 
  tournamentId?: string; 
  matchId?: string; // For tournament match reference
  // Chess Timers (ms remaining)
  whiteTime?: number;
  blackTime?: number;
  lastMoveTime?: number;
  isMultiplayer?: boolean;
}

export interface TournamentMatch {
    id: string; 
    round: number;
    p1: string | null; // UID
    p1Name: string | null;
    p2: string | null; // UID or null if bye
    p2Name: string | null;
    winner: string | null;
    nextMatchId?: string; // ID of the match the winner goes to
    // Ready Check Logic
    p1Ready?: boolean;
    p2Ready?: boolean;
}

export interface Tournament {
    active: boolean;
    id: string;
    gameType: 'kasoti' | 'rps' | 'chess' | 'neontype' | 'connect4' | 'battleship' | 'codebreaker' | 'magma' | 'checkers' | 'riddle';
    createdBy: string;
    participants: Record<string, {name: string, avatar: string}>;
    status: 'lobby' | 'playing' | 'completed';
    matches: Record<string, TournamentMatch>; // matchId -> Match
    champion?: string;
    championName?: string;
}

export interface InboxItem {
  id: string;
  type: 'friend_request' | 'game_invite' | 'group_invite';
  fromUid: string;
  fromName: string;
  fromAvatar: string;
  timestamp: number;
  gameType?: 'kasoti' | 'rps' | 'chess' | 'drawing' | 'neontype' | 'battleship' | 'codebreaker' | 'magma' | 'checkers' | 'riddle';
  chatId?: string; 
  groupName?: string; 
}
