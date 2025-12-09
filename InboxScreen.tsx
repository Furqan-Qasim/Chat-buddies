import React, { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { User, InboxItem, GameSession } from '../types';
import { Check, X, Mail, ArrowLeft, Gamepad2 } from 'lucide-react';

interface InboxScreenProps {
  currentUser: User;
  onBack: () => void;
  onNavigateToChat: (uid: string) => void;
}

const QUOTES = [
  "The sky above the port was the color of television, tuned to a dead channel.",
  "I've seen things you people wouldn't believe. Attack ships on fire off the shoulder of Orion.",
  "Wake up, Neo... The Matrix has you.",
  "The future is already here — it's just not evenly distributed.",
  "High tech, low life.",
  "Information wants to be free.",
  "It's not about the destination, it's about the journey.",
  "Any sufficiently advanced technology is indistinguishable from magic."
];

export const InboxScreen: React.FC<InboxScreenProps> = ({ currentUser, onBack, onNavigateToChat }) => {
  const [items, setItems] = useState<InboxItem[]>([]);

  useEffect(() => {
    const inboxRef = db.ref(`users/${currentUser.uid}/inbox`);
    const handleValue = (snap: any) => {
      const data = snap.val();
      if (!data) {
        setItems([]);
        return;
      }
      const list: InboxItem[] = Object.entries(data).map(([key, val]: [string, any]) => ({
        id: key,
        ...val
      }));
      setItems(list.sort((a, b) => b.timestamp - a.timestamp));
    };

    inboxRef.on('value', handleValue);
    return () => inboxRef.off('value', handleValue);
  }, [currentUser.uid]);

  const handleAccept = async (item: InboxItem) => {
    if (item.type === 'friend_request') {
      await db.ref(`users/${currentUser.uid}/contacts/${item.fromUid}`).set(true);
      await db.ref(`users/${item.fromUid}/contacts/${currentUser.uid}`).set(true);
      alert(`Accepted!`);
    } else if (item.type === 'group_invite' && item.chatId) {
       await db.ref(`chats/${item.chatId}/meta/members/${currentUser.uid}`).set(true);
       await db.ref(`users/${currentUser.uid}/groups/${item.chatId}`).set(true);
       onNavigateToChat(item.chatId);
    } else if (item.type === 'game_invite' && item.chatId && item.gameType) {
       // START GAME (Kasoti, RPS, Chess, Drawing, NeonType)
       const initialGameData: GameSession = {
          type: item.gameType,
          active: true,
          status: 'playing',
          turn: currentUser.uid, 
          players: { 
              p1: item.fromUid, // Sender
              p1Name: item.fromName, 
              p2: currentUser.uid, // Receiver
              p2Name: currentUser.name 
          },
          data: {}
       };
       
       // Handle Specific Initializations
       if (item.gameType === 'chess') {
           initialGameData.data.fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
           initialGameData.turn = item.fromUid; // Sender is White (P1)
       } else if (item.gameType === 'drawing') {
           initialGameData.data.strokes = [];
           initialGameData.turn = item.fromUid;
       } else if (item.gameType === 'kasoti') {
           // Explicitly assign Setter (Sender) and Guesser (Receiver)
           initialGameData.data = {
               setterId: item.fromUid,
               guesserId: currentUser.uid,
               questionsAsked: 0,
               log: []
           };
           initialGameData.turn = item.fromUid; // Setter starts by setting the word
       } else if (item.gameType === 'neontype') {
           const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
           initialGameData.data = {
               text: quote,
               matchId: item.chatId,
               p1: { progress: 0, wpm: 0 },
               p2: { progress: 0, wpm: 0 },
               startTime: Date.now()
           };
       }
       
       await db.ref(`chats/${item.chatId}/game`).set(initialGameData);
       // Navigate to DM (Friend's UID is fromUid)
       onNavigateToChat(item.fromUid);
    }

    await db.ref(`users/${currentUser.uid}/inbox/${item.id}`).remove();
  };

  const handleDecline = async (itemId: string) => {
    await db.ref(`users/${currentUser.uid}/inbox/${itemId}`).remove();
  };

  return (
    <div className="flex flex-col h-full bg-[#0f0c29] text-white font-['Montserrat']">
      <div className="p-4 flex items-center gap-4 border-b border-white/5">
        <button onClick={onBack} className="bg-white/5 p-2 rounded-xl hover:bg-white/10 transition-colors"><ArrowLeft /></button>
        <h2 className="text-xl font-bold">Notifications</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <p>No new notifications</p>
          </div>
        ) : (
          items.map(item => (
            <div key={item.id} className="bg-[#1a1a1a] p-4 rounded-xl border border-white/5 shadow-lg">
               <div className="flex items-center gap-4 mb-4">
                 <img src={item.fromAvatar} className="w-12 h-12 rounded-full bg-black/50" />
                 <div>
                   <h3 className="font-bold text-white">{item.fromName}</h3>
                   <p className="text-sm text-gray-400">
                      {item.type === 'friend_request' && "Sent you a friend request"}
                      {item.type === 'group_invite' && <span>Invited you to <strong className="text-purple-400">{item.groupName}</strong></span>}
                      {item.type === 'game_invite' && (
                          <span className="flex items-center gap-1">
                              Invited you to play <strong className="text-purple-400 uppercase">{item.gameType}</strong> <Gamepad2 size={12}/>
                          </span>
                      )}
                   </p>
                 </div>
               </div>

               <div className="flex gap-3">
                 <button onClick={() => handleAccept(item)} className="flex-1 bg-purple-600/20 text-purple-400 border border-purple-500/30 py-2 rounded-lg text-sm font-bold hover:bg-purple-600/30 flex justify-center gap-2"><Check size={18}/> Accept</button>
                 <button onClick={() => handleDecline(item.id)} className="flex-1 bg-white/5 text-gray-400 border border-white/10 py-2 rounded-lg text-sm font-bold hover:bg-white/10 flex justify-center gap-2"><X size={18}/> Ignore</button>
               </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};