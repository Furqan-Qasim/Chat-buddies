
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { db } from '../services/firebase';
import { User, Message, GameSession, Tournament, TournamentMatch } from '../types';
import { ArrowLeft, Send, Gamepad2, X, Scissors, HelpCircle, Ghost, Palette, Trophy, Users, Crown, Swords, Sparkles, Trash2, Reply, Copy, Check, PenTool, Minimize2, Play, AlertTriangle, Loader2, Keyboard, Smile, Dice5, Grid, Crosshair, Type, CircleDot, UserCheck, Clock, Flame, ChevronDown } from 'lucide-react';
import { KasotiGame } from './KasotiGame';
import { RockPaperScissors } from './RockPaperScissors';
import { ChessGame } from './ChessGame';
import { DrawingCanvas } from './DrawingCanvas';
import { NeonType, NeonDrop, CyberFleet, CodeBreaker, MagmaConquest, NeonCheckers } from './MultiplayerGames';
import { EmojiRiddle } from './EmojiRiddle';

interface ChatScreenProps {
  currentUser: User;
  friendUid: string; 
  onBack: () => void;
  onShowFriendProfile: (uid: string) => void;
  onShowGroupProfile: (groupId: string) => void;
}

const REACTION_EMOJIS = ['❤️', '😂', '😮', '😢', '😡', '👍'];

const THEMES: Record<string, string> = {
    'default': 'bg-[#0f0c29]',
    'sunset': 'bg-gradient-to-br from-orange-900 via-red-900 to-purple-900',
    'ocean': 'bg-gradient-to-br from-blue-900 via-cyan-900 to-teal-900',
    'midnight': 'bg-gradient-to-b from-gray-900 to-black',
    'matrix': 'bg-[#001100]',
    'royal': 'bg-gradient-to-br from-yellow-900 via-purple-900 to-indigo-900'
};

const TRUTHS = [
  "What is your biggest fear?",
  "Most embarrassing moment?",
  "Secret crush?",
  "Last lie you told?",
  "Worst habit?",
  "Biggest regret?",
  "Who do you text the most?",
  "Last thing you searched on Google?",
  "Weirdest dream you've had?",
  "One thing you'd change about yourself?",
  "Have you ever cheated on a test?",
  "Worst date you've been on?",
  "Guilty pleasure song?",
  "Who is your favorite sibling?",
  "Have you ever ghosted someone?",
  "What's a secret you've never told anyone?",
  "Most expensive thing you bought?",
  "Have you ever stolen anything?",
  "Who was your first celebrity crush?",
  "What's the meanest thing you've said to someone?",
  "Have you ever peed in a pool?",
  "What's your biggest insecurity?",
  "Who in this chat would you date?",
  "Worst haircut you've ever had?",
  "Have you ever been fired?",
  "What's the longest you've gone without showering?",
  "Have you ever stalked an ex?",
  "What's the most childish thing you still do?",
  "If you could swap lives with someone here, who?",
  "Have you ever lied to get out of plans?",
  "What's the weirdest food combo you like?",
  "Have you ever broken the law?",
  "Who is the most annoying person you know?",
  "Have you ever cried during a movie?",
  "What's your biggest turn-off?",
  "Have you ever had a crush on a teacher?",
  "What's the most embarrassing thing your parents caught you doing?",
  "Have you ever sent a text to the wrong person?",
  "What's a rumor that was spread about you?",
  "Have you ever kept a library book?",
  "What's the grossest thing you've eaten?",
  "Have you ever used a fake ID?",
  "Who is your secret hero?",
  "What's the worst gift you've received?",
  "Have you ever eavesdropped on a conversation?",
  "What's your spirit animal?",
  "Have you ever fallen asleep in class?",
  "What's the most trouble you've been in?",
  "Have you ever blamed a fart on someone else?",
  "What's your screen time average?",
  "Have you ever re-gifted a present?",
  "What's the dumbest way you've hurt yourself?",
  "Have you ever blocked a friend?",
  "What's your worst fashion moment?",
  "Have you ever pretended to be sick?",
  "What's the last movie that made you cry?",
  "Have you ever cheated in a board game?",
  "What's your hidden talent?",
  "Who is the best dressed person here?",
  "What's your dream job?"
];

const DARES = [
  "Voice note singing a song.",
  "Send the 5th photo in your gallery.",
  "Type with your nose.",
  "Change your PFP to a monkey for 5 minutes.",
  "Send a selfie making a funny face.",
  "Do 10 pushups and send a video.",
  "Speak in rhymes for the next 10 minutes.",
  "Text your crush 'I like pineapples'.",
  "Send a screenshot of your home screen.",
  "Bark like a dog in a voice note.",
  "Send the last meme you saved.",
  "Call a random contact and sing Happy Birthday.",
  "Speak in a foreign accent for the next 3 voice notes.",
  "Send a screenshot of your search history.",
  "Post a status saying 'I love onions'.",
  "Do a plank for 1 minute (video proof).",
  "Try to lick your elbow and send a photo.",
  "Draw a portrait of someone in the chat and send it.",
  "Send a voice note of your best evil laugh.",
  "Text your mom 'I'm moving to Mars'.",
  "Wear your socks on your hands for 5 minutes (photo).",
  "Eat a spoonful of mustard/hot sauce (video).",
  "Dance to no music for 30 seconds (video).",
  "Send a screenshot of your last text message.",
  "Imitate a celebrity in a voice note.",
  "Send a photo of the contents of your fridge.",
  "Balance a spoon on your nose (photo).",
  "Speak only in emojis for the next 5 messages.",
  "Send a voice note saying the alphabet backwards.",
  "Let the group choose your status for 1 hour.",
  "Send a photo of your shoes.",
  "Do 20 jumping jacks (video).",
  "Read the last message you sent out loud (voice note).",
  "Send a screenshot of your most used emojis.",
  "Act like a chicken in a voice note.",
  "Send a photo of your messy room/desk.",
  "Drink a glass of water without hands (video).",
  "Draw a mustache on your face (photo/filter).",
  "Talk like a robot in the next voice note.",
  "Send the weirdest photo you have on your phone.",
  "Do a handstand (or try) against a wall.",
  "Send a screenshot of your battery usage.",
  "Confess a fake secret in the chat.",
  "Send a voice note whispering.",
  "Put an ice cube down your shirt (reaction video).",
  "Spin around 10 times and try to walk straight (video).",
  "Send a photo of your pet.",
  "Speak without closing your mouth (voice note).",
  "Text a friend 'I forgot how to breathe'.",
  "Change your name in the chat to 'Chicken Nugget' for 10 minutes."
];

const QUOTES = [
  "The sky above the port was the color of television, tuned to a dead channel.",
  "Wake up, Neo... The Matrix has you.",
  "High tech, low life.",
  "It's not about the destination, it's about the journey."
];

export const ChatScreen: React.FC<ChatScreenProps> = ({ currentUser, friendUid, onBack, onShowFriendProfile, onShowGroupProfile }) => {
  const isGlobal = friendUid.startsWith('global_');
  const isGroup = friendUid.startsWith('group_');
  const chatId = (isGroup || isGlobal) ? friendUid : [currentUser.uid, friendUid].sort().join('_');

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [friend, setFriend] = useState<User | null>(null);
  const [groupMeta, setGroupMeta] = useState<{name: string, members: any, lastChampion?: {uid: string, name: string}, avatarSeed?: string} | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [friendTyping, setFriendTyping] = useState(false);
  const [replyingTo, setReplyingTo] = useState<{ id: string; text: string; senderName: string } | null>(null);
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);

  // Theme State
  const [currentTheme, setCurrentTheme] = useState('default');
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Game & Tournament State
  const [showGamePicker, setShowGamePicker] = useState(false);
  const [activeGame, setActiveGame] = useState<GameSession | null>(null);
  const [isGameMinimized, setIsGameMinimized] = useState(false);
  
  // Tournament
  const [activeTournament, setActiveTournament] = useState<Tournament | null>(null);
  const [tournamentType, setTournamentType] = useState<string>('rps');
  const [showTournamentSetup, setShowTournamentSetup] = useState(false);
  const [isTournamentMinimized, setIsTournamentMinimized] = useState(false);
  
  const [isSecretMode, setIsSecretMode] = useState(false); 
  const [revealedMessages, setRevealedMessages] = useState<Record<string, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isGroup || isGlobal) {
        const metaRef = db.ref(`chats/${chatId}/meta`);
        metaRef.on('value', snap => setGroupMeta(snap.val()));
        return () => { metaRef.off(); };
    } else {
        const friendRef = db.ref(`users/${friendUid}`);
        const onValue = (snap: firebase.database.DataSnapshot) => {
            if (snap.exists()) setFriend(snap.val());
        };
        friendRef.on('value', onValue);
        return () => { friendRef.off('value', onValue); };
    }
  }, [friendUid, isGroup, isGlobal, currentUser.uid, chatId]);

  useEffect(() => {
    const chatRef = db.ref(`chats/${chatId}`);
    
    const handleSnap = (snap: firebase.database.DataSnapshot) => {
      if(!snap.exists()) return;
      const msgs: Message[] = [];
      let typing = false;
      let game: GameSession | null = null;
      let tournament: Tournament | null = null;
      let theme = 'default';

      snap.forEach((child) => {
        const key = child.key;
        const val = child.val();
        
        if (key === 'typing') {
           const typers = Object.keys(val || {}).filter(uid => uid !== currentUser.uid && val[uid]);
           if (typers.length > 0) typing = true;
           return;
        }
        if (key === 'game') { game = val; return; }
        if (key === 'tournament') { tournament = val; return; }
        if (key === 'theme') { theme = val; return; }
        if (key === 'meta') return;

        val.id = key;
        msgs.push(val);
      });

      setMessages(msgs);
      setFriendTyping(typing);
      setCurrentTheme(theme);

      // Handle Game State Logic
      setActiveGame((prevGame) => {
          if (game && game.active && (!prevGame || !prevGame.active || prevGame.status !== game.status)) {
              if (game.status === 'finished' && prevGame?.status !== 'finished') {
                   setIsGameMinimized(false);
              } else if (!prevGame || !prevGame.active) {
                   setIsGameMinimized(false);
              }
          }
          return game;
      });

      setActiveTournament(tournament);
      db.ref(`users/${currentUser.uid}/lastRead/${chatId}`).set(Date.now());
    };

    chatRef.on('value', handleSnap);
    return () => {
        chatRef.off('value', handleSnap);
    };
  }, [chatId, currentUser.uid]);

  // --- AUTOMATIC TOURNAMENT PROGRESSION ---
  useEffect(() => {
      if (activeGame && activeGame.status === 'finished' && activeGame.winner && activeGame.tournamentId && activeGame.matchId && activeTournament) {
          const match = activeTournament.matches[activeGame.matchId];
          
          // Only proceed if match doesn't have a winner yet or if logic dictates update
          if (match && !match.winner) {
              
              // 1. Handle Chess Draw Rematch
              if (activeGame.type === 'chess' && activeGame.winner === 'draw') {
                  // Only P1 triggers reset to avoid race condition
                  if (activeGame.players.p1 === currentUser.uid) {
                      const sysMsg: Message = {
                          sender: 'system',
                          text: "Draw! Rematch started for tournament.",
                          time: Date.now(),
                          type: 'system'
                      };
                      db.ref(`chats/${chatId}`).push(sysMsg);
                      
                      const rematchData = initGameData('chess', activeGame.players.p1, activeGame.players.p1Name!, activeGame.players.p2!, activeGame.players.p2Name!);
                      rematchData.tournamentId = activeGame.tournamentId;
                      rematchData.matchId = activeGame.matchId;
                      db.ref(`chats/${chatId}/game`).set(rematchData);
                  }
                  return;
              }

              // 2. Handle Normal Win/Draw (Advance Bracket)
              // Winner updates, or P1 if draw in non-chess games (default coin flip logic)
              const shouldUpdate = activeGame.winner === currentUser.uid || (activeGame.winner === 'draw' && activeGame.players.p1 === currentUser.uid);
              
              if (shouldUpdate) {
                  const winnerId = activeGame.winner === 'draw' ? activeGame.players.p1 : activeGame.winner;
                  const winnerName = activeGame.winner === 'draw' ? activeGame.players.p1Name : activeGame.winnerName;

                  const updates: any = {};
                  updates[`tournament/matches/${activeGame.matchId}/winner`] = winnerId;

                  if (match.nextMatchId) {
                      const nextMatch = activeTournament.matches[match.nextMatchId];
                      const slot = nextMatch.p1 === null ? 'p1' : 'p2';
                      const slotName = nextMatch.p1 === null ? 'p1Name' : 'p2Name';
                      
                      updates[`tournament/matches/${match.nextMatchId}/${slot}`] = winnerId;
                      updates[`tournament/matches/${match.nextMatchId}/${slotName}`] = winnerName;
                  } else {
                      updates[`tournament/status`] = 'completed';
                      updates[`tournament/champion`] = winnerId;
                      updates[`tournament/championName`] = winnerName;
                  }
                  
                  db.ref(`chats/${chatId}`).update(updates);
              }
          }
      }
  }, [activeGame, activeTournament, currentUser.uid, chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, friendTyping, activeGame?.active, activeTournament?.status]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    const newMsg: any = {
      sender: currentUser.uid,
      senderName: currentUser.name,
      text: inputText.trim(),
      time: Date.now(),
      type: 'text',
      isSecret: isSecretMode
    };
    if (replyingTo) newMsg.replyToId = replyingTo.id;
    db.ref(`chats/${chatId}`).push(newMsg);
    db.ref(`chats/${chatId}/typing/${currentUser.uid}`).set(false);
    setInputText('');
    setReplyingTo(null);
    setIsSecretMode(false);
  };

  const handleReaction = (msgId: string, emoji: string) => {
      if (!msgId) return;
      db.ref(`chats/${chatId}/${msgId}/reactions/${currentUser.uid}`).transaction((curr) => {
          return curr === emoji ? null : emoji;
      });
      setSelectedMsgId(null);
  };

  const handleDeleteMessage = (msg: Message, forEveryone: boolean) => {
      if (!msg.id) return;
      if (forEveryone) {
          db.ref(`chats/${chatId}/${msg.id}`).update({ isDeleted: true });
      } else {
          db.ref(`chats/${chatId}/${msg.id}/deletedFor/${currentUser.uid}`).set(true);
      }
      setSelectedMsgId(null);
  };

  const handleCopy = (text: string) => {
      navigator.clipboard.writeText(text);
      setSelectedMsgId(null);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    if (!isTyping) {
      setIsTyping(true);
      db.ref(`chats/${chatId}/typing/${currentUser.uid}`).set(true);
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      db.ref(`chats/${chatId}/typing/${currentUser.uid}`).set(false);
    }, 2000);
  };
  
  const handleSetTheme = (themeKey: string) => {
      db.ref(`chats/${chatId}/theme`).set(themeKey);
      setShowThemePicker(false);
  };

  const handleTruthDare = (type: 'Truth' | 'Dare') => {
      const list = type === 'Truth' ? TRUTHS : DARES;
      const item = list[Math.floor(Math.random() * list.length)];
      const msg: any = {
          sender: currentUser.uid,
          senderName: currentUser.name,
          text: `🎲 **${type}:** ${item}`,
          time: Date.now(),
          type: 'text'
      };
      db.ref(`chats/${chatId}`).push(msg);
      setShowGamePicker(false);
  };

  // --- GAME INVITE LOGIC ---
  const sendGameInvite = async (type: string) => {
      if (activeGame && activeGame.active) {
          alert("A game is already active!");
          return;
      }

      // Group or Global: Send invite to chat
      if (isGroup || isGlobal) {
          const inviteMsg: Message = {
              sender: currentUser.uid,
              senderName: currentUser.name,
              text: "wants to play",
              time: Date.now(),
              type: 'game_invite',
              gameType: type as any
          };
          db.ref(`chats/${chatId}`).push(inviteMsg);
          setShowGamePicker(false);
          return;
      }

      // DM: Send to inbox (Keep existing flow for DMs)
      await db.ref(`users/${friendUid}/inbox`).push({
          type: 'game_invite',
          fromUid: currentUser.uid,
          fromName: currentUser.name,
          fromAvatar: currentUser.avatarURL,
          gameType: type as any,
          chatId: chatId,
          timestamp: Date.now()
      });

      const sysMsg: Message = {
          sender: currentUser.uid,
          senderName: currentUser.name,
          text: `📨 sent a ${type.toUpperCase()} invitation to inbox.`,
          time: Date.now(),
          type: 'system'
      };
      await db.ref(`chats/${chatId}`).push(sysMsg);
      setShowGamePicker(false);
  };

  const acceptGameInvite = (msg: Message) => {
      if (!msg.gameType || activeGame?.active) return;
      
      const gameData = initGameData(msg.gameType, msg.sender, msg.senderName!, currentUser.uid, currentUser.name);
      db.ref(`chats/${chatId}/game`).set(gameData);
  };

  const initGameData = (type: string, p1: string, p1Name: string, p2: string, p2Name: string): GameSession => {
      const base: GameSession = {
          type: type as any,
          active: true,
          status: 'playing',
          turn: p1,
          players: { p1, p1Name, p2, p2Name },
          data: {}
      };

      if (type === 'chess') base.data.fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      else if (type === 'neontype') {
          const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
          base.data = { text: quote, matchId: `match_${Date.now()}`, p1: {progress:0}, p2: {progress:0}, startTime: Date.now() };
      }
      else if (type === 'kasoti') base.data = { setterId: p1, guesserId: p2, log: [], questionsAsked: 0 };
      else if (type === 'connect4') base.data.grid = {}; 
      else if (type === 'battleship') base.data = { p1: {board:[], shots:[]}, p2: {board:[], shots:[]} };
      else if (type === 'magma' || type === 'checkers') base.data.grid = null;
      else if (type === 'codebreaker') {
          base.data = { matchId: `match_${Date.now()}` }; 
          base.data.startTime = Date.now();
      }
      else if (type === 'riddle') base.data = { setterId: p1, guesserId: p2, attempts: [] };

      return base;
  };

  const updateGame = (updates: any) => db.ref(`chats/${chatId}/game`).update(updates);
  
  // Note: handleGameEnd removed as logic moved to useEffect

  // --- TOURNAMENT LOGIC ---
  const createTournament = () => {
      // Robust check for Group Data
      if (!isGroup) return; // Should be handled by UI visibility, but double check
      
      const tId = `tour_${Date.now()}`;
      const newTournament: Tournament = {
          id: tId,
          active: true,
          gameType: tournamentType as any,
          createdBy: currentUser.uid,
          status: 'lobby',
          participants: { [currentUser.uid]: { name: currentUser.name, avatar: currentUser.avatarURL } },
          matches: {},
      };
      
      // Force creation even if local groupMeta is lagging slightly, as long as permission is okay.
      // We assume if they can see the button, they are in the group.
      
      db.ref(`chats/${chatId}/tournament`).set(newTournament)
        .then(() => {
            setShowTournamentSetup(false);
            setShowGamePicker(false);
        })
        .catch(err => {
            console.error("Tournament creation failed:", err);
            alert("Failed to create tournament. Please try again.");
        });
  };

  const joinTournament = () => {
      if (!activeTournament) return;
      if (activeTournament.participants && activeTournament.participants[currentUser.uid]) return;
      
      db.ref(`chats/${chatId}/tournament/participants/${currentUser.uid}`).set({
          name: currentUser.name,
          avatar: currentUser.avatarURL
      });
  };

  const startTournament = () => {
      if (!activeTournament) return;
      if (activeTournament.createdBy !== currentUser.uid) return;

      const playerIds = Object.keys(activeTournament.participants || {});
      if (playerIds.length < 2) return alert("Need at least 2 players!");

      const shuffled = playerIds.sort(() => 0.5 - Math.random());
      
      let bracketSize = 2;
      while (bracketSize < playerIds.length) bracketSize *= 2;

      const matches: Record<string, TournamentMatch> = {};
      let matchCounter = 0;

      let currentLayer = [];
      const totalRounds = Math.log2(bracketSize);

      for(let i=0; i<bracketSize/2; i++) {
          const mId = `m_${Date.now()}_${matchCounter++}`;
          
          const p1Id = shuffled[i*2] || null; 
          const p2Id = shuffled[i*2+1] || null; 

          const m: TournamentMatch = {
              id: mId,
              round: 1,
              p1: p1Id,
              p1Name: p1Id ? activeTournament.participants[p1Id].name : null,
              p2: p2Id,
              p2Name: p2Id ? activeTournament.participants[p2Id].name : null,
              winner: null,
              p1Ready: false,
              p2Ready: false
          };

          if (m.p1 && !m.p2) {
              m.winner = m.p1;
          }
          
          matches[mId] = m;
          currentLayer.push(mId);
      }

      let roundNum = 2;
      while (currentLayer.length > 1) {
          const nextLayer = [];
          for(let i=0; i<currentLayer.length; i+=2) {
              const mId = `m_${Date.now()}_${matchCounter++}`;
              const child1Id = currentLayer[i];
              const child2Id = currentLayer[i+1];

              const m: TournamentMatch = {
                  id: mId,
                  round: roundNum,
                  p1: null, p1Name: null,
                  p2: null, p2Name: null,
                  winner: null,
                  p1Ready: false,
                  p2Ready: false
              };

              if (matches[child1Id].winner) {
                  m.p1 = matches[child1Id].winner;
                  m.p1Name = activeTournament.participants[matches[child1Id].winner!].name;
              }
              matches[child1Id].nextMatchId = mId;

              if (matches[child2Id].winner) {
                  m.p2 = matches[child2Id].winner;
                  m.p2Name = activeTournament.participants[matches[child2Id].winner!].name;
              }
              matches[child2Id].nextMatchId = mId;

              matches[mId] = m;
              nextLayer.push(mId);
          }
          currentLayer = nextLayer;
          roundNum++;
      }
      
      db.ref(`chats/${chatId}/tournament`).update({
          status: 'playing',
          matches
      }).catch(err => alert("Error starting tournament: " + err.message));
  };

  const toggleMatchReady = (matchId: string) => {
      if (!activeTournament) return;
      const match = activeTournament.matches[matchId];
      if (!match) return;

      if (match.p1 === currentUser.uid) {
          db.ref(`chats/${chatId}/tournament/matches/${matchId}/p1Ready`).set(true);
      } else if (match.p2 === currentUser.uid) {
          db.ref(`chats/${chatId}/tournament/matches/${matchId}/p2Ready`).set(true);
      }
  };

  const playTournamentMatch = (match: TournamentMatch) => {
      if (!match.p1Ready || !match.p2Ready) return;
      if (!match.p1 || !match.p2) return;
      
      const gameData = initGameData(activeTournament!.gameType, match.p1, match.p1Name!, match.p2, match.p2Name!);
      gameData.tournamentId = activeTournament!.id;
      gameData.matchId = match.id;
      db.ref(`chats/${chatId}/game`).set(gameData);
  };

  const handleGameClose = () => {
      setIsGameMinimized(false);
      db.ref(`chats/${chatId}/game`).update({ active: false });
  };

  const groupSeed = groupMeta?.avatarSeed || chatId;
  const groupAvatar = `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${groupSeed}&backgroundColor=b6e3f4`;
  const visibleMessages = messages.filter(m => !m.deletedFor?.[currentUser.uid]);

  const tournamentParticipants = Object.keys(activeTournament?.participants || {});
  const canStartTournament = activeTournament && tournamentParticipants.length >= 2;

  return (
    <div className={`flex flex-col h-full w-full relative overflow-hidden font-['Montserrat'] text-gray-100 transition-colors duration-500 ${THEMES[currentTheme] || THEMES['default']}`}>
      
      {/* --- TOURNAMENT OVERLAY --- */}
      {activeTournament && activeTournament.active && !isTournamentMinimized && !activeGame?.active && (
          <div className="absolute top-16 left-2 right-2 bottom-20 bg-[#0a0a0a] border-2 border-yellow-600/50 rounded-xl z-30 flex flex-col shadow-2xl transition-all overflow-hidden animate-in fade-in zoom-in-95">
              {/* Tournament Header */}
              <div className="bg-[#111] p-4 flex justify-between items-center border-b border-yellow-600/30">
                  <div className="flex items-center gap-3">
                      <div className="bg-yellow-500/20 p-2 rounded-lg border border-yellow-500/50">
                        <Trophy className="text-yellow-500" size={24}/>
                      </div>
                      <div>
                        <h3 className="font-bold text-white uppercase text-sm tracking-wider">{activeTournament.gameType} Cup</h3>
                        <p className="text-[10px] text-yellow-500/80 font-mono">Status: {activeTournament.status.toUpperCase()}</p>
                      </div>
                  </div>
                  <div className="flex gap-2">
                      <button onClick={() => setIsTournamentMinimized(true)} className="text-gray-400 hover:text-white p-2 hover:bg-white/5 rounded-full"><Minimize2 size={20}/></button>
                      {activeTournament.createdBy === currentUser.uid && (
                          <button onClick={() => db.ref(`chats/${chatId}/tournament`).remove()} className="text-red-500 hover:text-red-400 p-2 hover:bg-white/5 rounded-full"><X size={20}/></button>
                      )}
                  </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 relative">
                  {/* Lobby View */}
                  {activeTournament.status === 'lobby' && (
                      <div className="flex flex-col items-center justify-center h-full gap-6">
                          <div className="flex flex-wrap justify-center gap-4 max-w-sm">
                              {Object.values(activeTournament.participants || {}).map((p: any, i) => (
                                  <div key={i} className="flex flex-col items-center gap-1 animate-in zoom-in">
                                      <img src={p.avatar} className="w-12 h-12 rounded-full border-2 border-yellow-600/50"/>
                                      <span className="text-xs font-bold text-gray-300 bg-black/50 px-2 py-0.5 rounded-full">{p.name}</span>
                                  </div>
                              ))}
                          </div>
                          
                          <div className="flex flex-col gap-3 w-full max-w-xs mt-4">
                              {!activeTournament.participants?.[currentUser.uid] ? (
                                  <button onClick={joinTournament} className="w-full bg-green-600 hover:bg-green-500 py-3 rounded-xl font-bold text-white shadow-lg transition-transform hover:scale-105">
                                      Join Tournament
                                  </button>
                              ) : (
                                  <div className="text-center text-green-400 font-bold text-sm bg-green-900/20 py-2 rounded-lg border border-green-500/30">You have joined!</div>
                              )}
                              
                              {activeTournament.createdBy === currentUser.uid && (
                                  <button 
                                    onClick={startTournament} 
                                    disabled={!canStartTournament}
                                    className={`w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 ${canStartTournament ? 'bg-yellow-600 hover:bg-yellow-500 hover:scale-105' : 'bg-white/10 text-gray-500 cursor-not-allowed'}`}
                                  >
                                    <Play size={16} fill="currentColor"/> Start Tournament
                                  </button>
                              )}
                              {!canStartTournament && activeTournament.createdBy === currentUser.uid && <p className="text-center text-xs text-gray-500">Need at least 2 players.</p>}
                          </div>
                      </div>
                  )}

                  {/* Bracket View */}
                  {activeTournament.status === 'playing' && (
                      <div className="flex flex-col gap-4">
                          {Object.values(activeTournament.matches || {}).sort((a: TournamentMatch, b: TournamentMatch) => a.round - b.round).map((m: TournamentMatch) => {
                              const isMyMatch = (m.p1 === currentUser.uid || m.p2 === currentUser.uid) && !m.winner;
                              const isP1 = m.p1 === currentUser.uid;
                              const amIReady = isP1 ? m.p1Ready : m.p2Ready;
                              const bothReady = m.p1Ready && m.p2Ready;

                              return (
                                  <div key={m.id} className={`relative p-4 rounded-xl border-2 transition-all ${isMyMatch ? 'bg-yellow-900/10 border-yellow-500 shadow-lg shadow-yellow-900/20' : 'bg-black/40 border-white/10'}`}>
                                      {/* Match Header */}
                                      <div className="flex justify-between items-center mb-3">
                                          <span className="text-[10px] uppercase font-bold text-gray-500">Round {m.round}</span>
                                          {m.winner && <span className="text-xs font-bold text-green-400 flex items-center gap-1"><Check size={12}/> Completed</span>}
                                          {!m.winner && isMyMatch && <span className="text-xs font-bold text-yellow-400 animate-pulse">Your Match</span>}
                                      </div>

                                      {/* Players */}
                                      <div className="flex justify-between items-center gap-4">
                                          {/* P1 */}
                                          <div className={`flex-1 flex flex-col items-center p-2 rounded-lg ${m.winner === m.p1 ? 'bg-green-900/30' : ''}`}>
                                              <span className={`text-sm font-bold ${m.winner === m.p1 ? 'text-green-400' : (m.winner ? 'text-red-400 line-through' : 'text-white')}`}>{m.p1Name || 'Waiting...'}</span>
                                              {!m.winner && m.p1 && (
                                                 <div className={`mt-1 text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 ${m.p1Ready ? 'bg-green-500 text-black font-bold' : 'bg-gray-700 text-gray-400'}`}>
                                                     {m.p1Ready ? <Check size={8}/> : <Clock size={8}/>} {m.p1Ready ? 'Ready' : 'Waiting'}
                                                 </div>
                                              )}
                                          </div>

                                          <div className="text-gray-600 font-bold italic">VS</div>

                                          {/* P2 */}
                                          <div className={`flex-1 flex flex-col items-center p-2 rounded-lg ${m.winner === m.p2 ? 'bg-green-900/30' : ''}`}>
                                              <span className={`text-sm font-bold ${m.winner === m.p2 ? 'text-green-400' : (m.winner ? 'text-red-400 line-through' : 'text-white')}`}>{m.p2Name || 'Waiting...'}</span>
                                              {!m.winner && m.p2 && (
                                                 <div className={`mt-1 text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 ${m.p2Ready ? 'bg-green-500 text-black font-bold' : 'bg-gray-700 text-gray-400'}`}>
                                                     {m.p2Ready ? <Check size={8}/> : <Clock size={8}/>} {m.p2Ready ? 'Ready' : 'Waiting'}
                                                 </div>
                                              )}
                                          </div>
                                      </div>

                                      {/* Actions */}
                                      {isMyMatch && !activeGame?.active && (
                                          <div className="mt-4 flex justify-center">
                                              {!bothReady ? (
                                                  !amIReady ? (
                                                      <button onClick={() => toggleMatchReady(m.id)} className="w-full bg-blue-600 hover:bg-blue-500 py-2 rounded-lg font-bold text-sm text-white shadow-lg flex items-center justify-center gap-2">
                                                          <UserCheck size={16}/> I'm Ready
                                                      </button>
                                                  ) : (
                                                      <div className="w-full py-2 bg-white/5 rounded-lg text-center text-xs text-gray-400 animate-pulse border border-white/10">
                                                          Waiting for opponent...
                                                      </div>
                                                  )
                                              ) : (
                                                  <button onClick={() => playTournamentMatch(m)} className="w-full bg-green-600 hover:bg-green-500 py-2 rounded-lg font-bold text-sm text-white shadow-lg flex items-center justify-center gap-2 animate-bounce">
                                                      <Play size={16} fill="currentColor"/> Enter Match
                                                  </button>
                                              )}
                                          </div>
                                      )}
                                  </div>
                              )
                          })}
                      </div>
                  )}
                  
                  {/* Champion View */}
                  {activeTournament.status === 'completed' && (
                      <div className="flex flex-col items-center justify-center h-full gap-4">
                          <Crown size={64} className="text-yellow-400 animate-bounce"/>
                          <div className="text-center">
                              <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">CHAMPION</h2>
                              <p className="text-xl text-white font-bold mt-2">{activeTournament.championName}</p>
                          </div>
                          <div className="mt-8 p-4 bg-yellow-900/20 border border-yellow-500/30 rounded-xl text-center">
                              <p className="text-sm text-yellow-200">Tournament Completed</p>
                              {activeTournament.createdBy === currentUser.uid && (
                                  <button onClick={() => db.ref(`chats/${chatId}/tournament`).remove()} className="mt-4 text-xs bg-white/10 hover:bg-white/20 px-4 py-2 rounded text-white">
                                      Close Tournament
                                  </button>
                              )}
                          </div>
                      </div>
                  )}
              </div>
          </div>
      )}

      {/* --- GAMES LAYER --- */}
      {activeGame && activeGame.active && !isGameMinimized && (
          <div className="absolute inset-0 z-40 bg-black/90 backdrop-blur-md flex flex-col justify-center">
              {activeGame.type === 'kasoti' && <KasotiGame chatId={chatId} game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'chess' && <ChessGame chatId={chatId} game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'rps' && <RockPaperScissors game={activeGame} currentUser={currentUser} onMove={m => { const p = activeGame.players.p1 === currentUser.uid ? 'p1' : 'p2'; updateGame({ [`data/${p}/move`]: m }); setTimeout(() => { /* logic in backend usually, here sim */ }, 1000); }} onClose={handleGameClose}/>}
              {activeGame.type === 'drawing' && <DrawingCanvas game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'neontype' && <NeonType game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'connect4' && <NeonDrop game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'battleship' && <CyberFleet game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'codebreaker' && <CodeBreaker game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'magma' && <MagmaConquest game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'checkers' && <NeonCheckers game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
              {activeGame.type === 'riddle' && <EmojiRiddle game={activeGame} currentUser={currentUser} onClose={handleGameClose} updateGame={updateGame}/>}
          </div>
      )}

      {/* --- HEADER --- */}
      <div className={`p-4 z-20 relative backdrop-blur-md border-b border-white/5 ${currentTheme === 'matrix' ? 'border-green-900' : ''}`}>
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
                 <ArrowLeft size={20} className="text-white"/>
            </button>
            <div className="flex-1 flex items-center gap-3 cursor-pointer" onClick={() => isGroup ? onShowGroupProfile(friendUid) : onShowFriendProfile(friendUid)}>
                 {isGlobal ? (
                     <div className="w-10 h-10 rounded-full bg-purple-900 flex items-center justify-center border border-purple-500 animate-pulse">
                         <Swords size={20} className="text-white"/>
                     </div>
                 ) : (
                     <img 
                        src={isGroup ? groupAvatar : (friend?.avatarURL || "https://picsum.photos/50")} 
                        className="w-10 h-10 rounded-full bg-black/50 object-cover border border-white/10" 
                    />
                 )}
                <div>
                    <h2 className="font-bold text-white text-base leading-none">
                        {isGlobal ? (activeGame?.type ? `Global ${activeGame.type.toUpperCase()}` : "Global Arena") : (isGroup ? (groupMeta?.name || "Group") : (friend?.name || "User"))}
                    </h2>
                    <span className="text-xs font-medium text-gray-400 flex items-center gap-1">
                        {isGroup ? ( <><Users size={10}/> {Object.keys(groupMeta?.members || {}).length}</> ) : (isGlobal ? 'Live Match' : (friend?.online ? <><span className="w-2 h-2 bg-green-500 rounded-full"></span> Online</> : 'Offline'))}
                    </span>
                </div>
            </div>
            {!isGlobal && <button onClick={() => setShowThemePicker(true)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"><Palette size={18} className="text-pink-400"/></button>}
            {!isGlobal && <button onClick={() => isGroup ? onShowGroupProfile(friendUid) : onShowFriendProfile(friendUid)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"><Sparkles size={18} className="text-purple-400"/></button>}
          </div>
      </div>

      {/* --- MESSAGES --- */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-4 flex flex-col scroll-smooth pb-4 relative">
        {visibleMessages.map((msg) => {
            const isMe = msg.sender === currentUser.uid;
            const isSelected = selectedMsgId === msg.id;

            if (msg.type === 'game_invite') {
                return (
                    <div key={msg.id} className="flex justify-center my-4">
                        <div className="bg-[#1a1a1a] border border-purple-500/50 p-4 rounded-2xl shadow-xl flex flex-col items-center gap-2 max-w-xs animate-in zoom-in">
                           <Gamepad2 className="text-purple-400" size={32}/>
                           <div className="text-center">
                               <p className="text-sm font-bold text-white">{msg.senderName}</p>
                               <p className="text-xs text-gray-400">challenged the group to</p>
                               <p className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 uppercase">{msg.gameType}</p>
                           </div>
                           {!activeGame?.active && (
                               <button onClick={() => acceptGameInvite(msg)} className="mt-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg hover:scale-105 transition-transform">
                                   Accept Challenge
                               </button>
                           )}
                           {activeGame?.active && <p className="text-[10px] text-red-400">Game in progress...</p>}
                        </div>
                    </div>
                );
            }

            return (
                <div key={msg.id} className={`flex flex-col max-w-[85%] ${isMe ? 'self-end items-end' : 'self-start items-start'} relative ${isSelected ? 'z-50' : 'z-auto'}`}>
                    {isGroup && !isMe && <span className="text-[10px] font-bold ml-2 mb-1 text-purple-400">{msg.senderName}</span>}
                    <div 
                        onContextMenu={(e) => { e.preventDefault(); setSelectedMsgId(msg.id!); }}
                        onClick={(e) => { if(isSelected) setSelectedMsgId(null); else setSelectedMsgId(msg.id!); }}
                        className={`relative px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md transition-all duration-200 cursor-pointer ${isMe ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white rounded-2xl rounded-tr-sm' : 'bg-white/10 border border-white/10 text-gray-200 rounded-2xl rounded-tl-sm'} ${msg.isSecret && !(revealedMessages[msg.id!] || isMe) ? 'bg-gray-900 border-dashed border-2 border-gray-700 text-gray-500' : ''}`}
                    >
                        {msg.replyToId && <div className="mb-2 p-2 rounded bg-black/20 border-l-2 border-white/30 text-xs italic text-gray-300">↪ {messages.find(m=>m.id===msg.replyToId)?.text}</div>}
                        {msg.isDeleted ? <span className="italic opacity-50 flex items-center gap-1 text-xs"><Trash2 size={12}/> Deleted</span> : (msg.isSecret && !(revealedMessages[msg.id!] || isMe) ? <div onClick={(e) => {e.stopPropagation(); if(!isMe) setRevealedMessages(p=>({...p, [msg.id!]: true}))}} className="flex items-center gap-2 cursor-pointer select-none"><Ghost size={16}/> Tap to reveal</div> : msg.text)}
                        
                        {/* Reactions Display */}
                        {msg.reactions && !msg.isDeleted && (
                            <div className="absolute -bottom-3 right-2 flex bg-[#111] border border-white/10 rounded-full px-1.5 py-0.5 shadow-md scale-75 gap-1">
                                {Object.values(msg.reactions).slice(0, 3).map((r, i) => <span key={i}>{r}</span>)}
                                {Object.values(msg.reactions).length > 3 && <span className="text-[8px] text-gray-400 flex items-center">+{Object.values(msg.reactions).length - 3}</span>}
                            </div>
                        )}
                    </div>

                    {/* Context Menu Overlay */}
                    {isSelected && !msg.isDeleted && (
                        <div className="absolute top-full mt-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl p-2 z-[60] flex flex-col gap-2 min-w-[160px] animate-in slide-in-from-top-2">
                            {/* Reactions */}
                            <div className="flex justify-between bg-black/20 p-2 rounded-lg mb-1">
                                {REACTION_EMOJIS.map(emoji => (
                                    <button key={emoji} onClick={() => handleReaction(msg.id!, emoji)} className="hover:scale-125 transition-transform">{emoji}</button>
                                ))}
                            </div>
                            
                            <button onClick={() => { setReplyingTo({id: msg.id!, text: msg.text, senderName: msg.senderName!}); setSelectedMsgId(null); }} className="flex items-center gap-2 text-xs font-bold text-white hover:bg-white/10 p-2 rounded transition-colors">
                                <Reply size={14}/> Reply
                            </button>
                            
                            <button onClick={() => handleCopy(msg.text)} className="flex items-center gap-2 text-xs font-bold text-white hover:bg-white/10 p-2 rounded transition-colors">
                                <Copy size={14}/> Copy
                            </button>

                            <button onClick={() => handleDeleteMessage(msg, false)} className="flex items-center gap-2 text-xs font-bold text-red-400 hover:bg-red-900/20 p-2 rounded transition-colors">
                                <Trash2 size={14}/> Delete for me
                            </button>
                            
                            {isMe && (
                                <button onClick={() => handleDeleteMessage(msg, true)} className="flex items-center gap-2 text-xs font-bold text-red-500 hover:bg-red-900/30 p-2 rounded transition-colors">
                                    <Trash2 size={14}/> Delete for everyone
                                </button>
                            )}
                        </div>
                    )}
                </div>
            );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Preview */}
      {replyingTo && (
          <div className="px-4 pt-2 bg-black/40 backdrop-blur border-t border-white/5 flex justify-between items-center animate-in slide-in-from-bottom">
              <div className="text-xs text-gray-400 border-l-2 border-purple-500 pl-2">
                  <span className="font-bold text-purple-400 block">Replying to {replyingTo.senderName}</span>
                  <span className="italic truncate block max-w-[200px]">{replyingTo.text}</span>
              </div>
              <button onClick={() => setReplyingTo(null)} className="p-1 hover:bg-white/10 rounded-full"><X size={16} className="text-gray-400"/></button>
          </div>
      )}

      {/* --- MINIMIZED TOURNAMENT BAR --- */}
      {activeTournament && activeTournament.active && isTournamentMinimized && !activeGame?.active && (
          <div onClick={() => setIsTournamentMinimized(false)} className="absolute bottom-24 left-4 right-4 bg-yellow-900/90 border border-yellow-500/30 p-3 rounded-xl text-white font-bold shadow-2xl flex items-center justify-between cursor-pointer animate-in slide-in-from-bottom z-20 backdrop-blur-md">
              <span className="flex items-center gap-2 text-sm"><Trophy size={16} className="text-yellow-500"/> Tournament Active</span>
              <button className="bg-white/10 px-3 py-1 rounded-full text-xs hover:bg-white/20"><ChevronDown size={14}/></button>
          </div>
      )}

      {/* --- MINIMIZED GAME BAR --- */}
      {activeGame && activeGame.active && isGameMinimized && (
          <div onClick={() => setIsGameMinimized(false)} className="absolute bottom-24 left-4 right-4 bg-purple-600 p-3 rounded-xl text-white font-bold shadow-2xl flex items-center justify-between cursor-pointer animate-in slide-in-from-bottom z-20">
              <span className="flex items-center gap-2"><Gamepad2/> Ongoing Game</span>
              <button className="bg-white/20 px-3 py-1 rounded text-xs">Open</button>
          </div>
      )}

      {/* --- INPUT BAR (Hidden for Global Games) --- */}
      {!isGlobal && (
      <div className={`border-t border-white/10 p-2 z-20 pb-safe relative bg-black/20 backdrop-blur-sm ${currentTheme === 'matrix' ? 'border-green-900' : ''}`}>
        
        {/* GAME DRAWER */}
        {showGamePicker && (
            <div className="absolute bottom-20 left-4 right-4 bg-[#1a1a1a] border border-white/10 rounded-2xl p-4 shadow-2xl animate-in slide-in-from-bottom flex flex-col gap-3 max-h-[60vh] overflow-y-auto">
                 {/* Tournament Toggle for Groups */}
                 {isGroup && (
                     <div className="bg-gradient-to-r from-yellow-900/50 to-orange-900/50 p-3 rounded-xl border border-yellow-500/30">
                         <div className="flex justify-between items-center mb-2">
                             <h3 className="font-bold text-yellow-500 flex items-center gap-2"><Trophy size={16}/> Tournament Mode</h3>
                             <button onClick={() => setShowTournamentSetup(!showTournamentSetup)} className="text-xs bg-yellow-600/20 px-2 py-1 rounded text-yellow-300">{showTournamentSetup ? 'Cancel' : 'Setup'}</button>
                         </div>
                         {showTournamentSetup && (
                             <div className="flex flex-col gap-2">
                                 <select value={tournamentType} onChange={e => setTournamentType(e.target.value)} className="bg-black/50 border border-white/10 rounded p-2 text-sm text-white outline-none">
                                     <option value="rps">Rock Paper Scissors</option>
                                     <option value="chess">Chess</option>
                                     <option value="kasoti">Kasoti 20Q</option>
                                     <option value="connect4">Connect 4</option>
                                     <option value="neontype">Type Racer</option>
                                     <option value="battleship">Battleship</option>
                                     <option value="checkers">Checkers</option>
                                     <option value="magma">Magma Conquest</option>
                                     <option value="codebreaker">Code Breaker</option>
                                 </select>
                                 <button onClick={createTournament} className="bg-yellow-600 text-white font-bold py-2 rounded-lg text-sm hover:bg-yellow-500">Create Tournament</button>
                             </div>
                         )}
                     </div>
                 )}

                 <div className="grid grid-cols-4 gap-3">
                    {[
                        {id:'rps', icon: Scissors, label:'RPS', color:'from-pink-500 to-rose-600'},
                        {id:'kasoti', icon: HelpCircle, label:'Kasoti', color:'from-purple-500 to-indigo-600'},
                        {id:'chess', icon: Swords, label:'Chess', color:'from-emerald-600 to-teal-800'},
                        {id:'drawing', icon: PenTool, label:'Draw', color:'from-orange-500 to-red-600', disabled: showTournamentSetup},
                        {id:'neontype', icon: Keyboard, label:'Typer', color:'from-cyan-500 to-blue-600'},
                        {id:'connect4', icon: CircleDot, label:'Connect4', color:'from-blue-500 to-indigo-500'},
                        {id:'battleship', icon: Crosshair, label:'Battleship', color:'from-red-500 to-red-900'},
                        {id:'checkers', icon: Grid, label:'Checkers', color:'from-green-500 to-green-800'},
                        {id:'magma', icon: Flame, label:'Magma', color:'from-orange-600 to-red-700'},
                        {id:'codebreaker', icon: Type, label:'Code', color:'from-green-400 to-emerald-600'},
                        {id:'riddle', icon: Smile, label:'Riddle', color:'from-yellow-500 to-orange-600'}
                    ].map(g => (
                        <button key={g.id} onClick={() => sendGameInvite(g.id)} disabled={g.disabled} className={`flex flex-col items-center p-3 bg-gradient-to-br ${g.color} rounded-xl hover:scale-105 transition-transform ${g.disabled ? 'opacity-20 grayscale' : ''}`}>
                            <g.icon size={24} className="text-white"/>
                            <span className="text-[10px] font-bold text-white mt-1">{g.label}</span>
                        </button>
                    ))}
                 </div>
                 
                 <div className="flex gap-2 mt-2">
                     <button onClick={() => handleTruthDare('Truth')} className="flex-1 bg-white/10 p-2 rounded-xl text-xs font-bold text-white hover:bg-white/20">🎲 Truth</button>
                     <button onClick={() => handleTruthDare('Dare')} className="flex-1 bg-white/10 p-2 rounded-xl text-xs font-bold text-white hover:bg-white/20">🔥 Dare</button>
                 </div>
            </div>
        )}

        <div className="flex gap-2 items-center">
            <button onClick={() => setShowGamePicker(!showGamePicker)} className={`p-3 rounded-xl transition-all ${showGamePicker ? 'bg-purple-600 text-white' : 'bg-white/5 text-gray-400 hover:text-white'}`}><Gamepad2 size={24}/></button>
            <div className="flex-1 bg-white/5 rounded-2xl flex items-center pr-2 border border-white/5 focus-within:border-purple-500/50 transition-colors">
                <input type="text" value={inputText} onChange={handleInput} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Message..." className="flex-1 bg-transparent p-3 outline-none text-white placeholder:text-gray-600"/>
                <button onClick={() => setIsSecretMode(!isSecretMode)} className={`p-1.5 rounded-lg transition-colors ${isSecretMode ? 'bg-purple-500/20 text-purple-400' : 'text-gray-500 hover:text-gray-300'}`}><Ghost size={20}/></button>
            </div>
            <button onClick={handleSendMessage} disabled={!inputText.trim()} className={`p-3 rounded-xl transition-all ${inputText.trim() ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/50' : 'bg-white/5 text-gray-600'}`}><Send size={24}/></button>
        </div>
      </div>
      )}
    </div>
  );
};
