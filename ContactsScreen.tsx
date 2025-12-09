
import React, { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { User, ChatReference } from '../types';
import { UserPlus, User as UserIcon, Plus, Mail, Users, MessageCircle, Search, Gamepad2, Settings, ChevronRight } from 'lucide-react';

interface ContactsScreenProps {
  currentUser: User;
  onSelectChat: (uid: string) => void;
  onOpenProfile: () => void;
  onShowFriendProfile: (uid: string) => void;
  onOpenInbox: () => void;
  onOpenGameCenter: () => void;
}

export const ContactsScreen: React.FC<ContactsScreenProps> = ({ currentUser, onSelectChat, onOpenProfile, onShowFriendProfile, onOpenInbox, onOpenGameCenter }) => {
  const [contacts, setContacts] = useState<ChatReference[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'dms' | 'groups'>('dms');
  
  // Group creation state
  const [newGroupName, setNewGroupName] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  
  const [inboxCount, setInboxCount] = useState(0);
  const [userLastReads, setUserLastReads] = useState<Record<string, number>>({});

  useEffect(() => {
    const lastReadRef = db.ref(`users/${currentUser.uid}/lastRead`);
    const handleLastRead = (snap: any) => {
        if (snap.exists()) setUserLastReads(snap.val());
        else setUserLastReads({});
    };
    lastReadRef.on('value', handleLastRead);
    return () => lastReadRef.off('value', handleLastRead);
  }, [currentUser.uid]);

  // Combined fetch for DMs and Groups
  useEffect(() => {
    const contactsRef = db.ref(`users/${currentUser.uid}/contacts`);
    const groupsRef = db.ref(`users/${currentUser.uid}/groups`);

    const handleData = async () => {
      const loadedChats: ChatReference[] = [];
      
      // Process DMs
      const contactsSnap = await contactsRef.once('value');
      const contactPromises: Promise<any>[] = [];
      
      contactsSnap.forEach((child: any) => {
        const fUid = child.key as string;
        const chatId = [currentUser.uid, fUid].sort().join('_');
        
        const p = Promise.all([
          db.ref(`users/${fUid}`).once('value'),
          db.ref(`chats/${chatId}`).limitToLast(1).once('value'),
          db.ref(`chats/${chatId}`).orderByChild('time').limitToLast(20).once('value')
        ]).then(([userSnap, chatSnap, msgsSnap]) => {
            const u = userSnap.val();
            if(!u) return;

            let unread = 0;
            const lastReadTime = userLastReads[chatId] || 0;
            let lastMsgText = '';

            msgsSnap.forEach((m) => {
               const msg = m.val();
               if (msg.time > lastReadTime && msg.sender !== currentUser.uid && !msg.isDeleted && !msg.deletedFor?.[currentUser.uid]) unread++;
               if (msg.deletedFor?.[currentUser.uid]) return;
               lastMsgText = msg.isDeleted ? "🚫 Deleted" : (msg.isSecret ? "👻 Secret" : (msg.type === 'game_invite' ? '🎮 Invite' : msg.text));
            });

            loadedChats.push({
                chatId,
                friendUid: fUid, 
                friendName: u.name,
                friendAvatar: u.avatarURL,
                online: u.online,
                unreadCount: unread,
                lastMsg: lastMsgText || "Start chatting!",
                isGroup: false
            });
        });
        contactPromises.push(p);
      });

      // Process Groups
      const groupsSnap = await groupsRef.once('value');
      const groupPromises: Promise<any>[] = [];

      groupsSnap.forEach((gChild: any) => {
          const groupId = gChild.key;
          const p = Promise.all([
              db.ref(`chats/${groupId}/meta`).once('value'),
              db.ref(`chats/${groupId}`).limitToLast(20).once('value')
          ]).then(([metaSnap, chatSnap]) => {
              const meta = metaSnap.val();
              if (!meta) return;

              let unread = 0;
              const lastReadTime = userLastReads[groupId] || 0;
              let lastMsgText = 'New Group! 🎉';

              chatSnap.forEach((child) => {
                  if(child.key === 'meta' || child.key === 'game' || child.key === 'tournament') return;
                  const msg = child.val();
                  if (msg.sender && msg.time) {
                      if (msg.time > lastReadTime && msg.sender !== currentUser.uid && !msg.deletedFor?.[currentUser.uid]) unread++;
                      if (!msg.deletedFor?.[currentUser.uid]) {
                        lastMsgText = msg.isDeleted ? "🚫 Deleted" : msg.text;
                      }
                  }
              });

              // Use 'fun-emoji' with seed
              const seed = meta.avatarSeed || groupId;
              const groupAvatar = `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${seed}&backgroundColor=b6e3f4`;

              loadedChats.push({
                  chatId: groupId,
                  friendUid: groupId, 
                  groupName: meta.name,
                  friendAvatar: groupAvatar,
                  unreadCount: unread,
                  lastMsg: lastMsgText,
                  isGroup: true
              });
          });
          groupPromises.push(p);
      });

      await Promise.all([...contactPromises, ...groupPromises]);
      setContacts(loadedChats);
    };

    contactsRef.on('value', handleData);
    groupsRef.on('value', handleData);

    return () => {
        contactsRef.off('value', handleData);
        groupsRef.off('value', handleData);
    };
  }, [currentUser, userLastReads]);

  useEffect(() => {
    const inboxRef = db.ref(`users/${currentUser.uid}/inbox`);
    const handleInbox = (snap: any) => setInboxCount(snap.numChildren());
    inboxRef.on('value', handleInbox);
    return () => inboxRef.off('value', handleInbox);
  }, [currentUser.uid]);

  const handleSendRequest = async () => {
    if (!searchEmail.trim()) return;
    const snap = await db.ref('users').orderByChild('email').equalTo(searchEmail.trim()).once('value');
    if (snap.exists()) {
        const uid = Object.keys(snap.val())[0];
        if (uid === currentUser.uid) return alert("You can't add yourself!");
        await db.ref(`users/${uid}/inbox`).push({
            type: 'friend_request',
            fromUid: currentUser.uid,
            fromName: currentUser.name,
            fromAvatar: currentUser.avatarURL,
            timestamp: Date.now()
        });
        setShowAddModal(false);
        setSearchEmail('');
        alert("Request sent!");
    } else {
        alert("User not found.");
    }
  };

  const handleCreateGroup = async () => {
      if(!newGroupName.trim()) return;
      const groupId = `group_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      
      await db.ref(`chats/${groupId}/meta`).set({
          name: newGroupName,
          createdBy: currentUser.uid,
          createdByName: currentUser.name,
          createdAt: Date.now(),
          members: { [currentUser.uid]: true }
      });

      await db.ref(`users/${currentUser.uid}/groups/${groupId}`).set(true);
      
      setShowGroupModal(false);
      setNewGroupName('');
      onSelectChat(groupId);
  };

  const filteredContacts = contacts.filter(c => activeTab === 'groups' ? c.isGroup : !c.isGroup);

  return (
    <div className="flex flex-col h-full bg-[#050505] text-white relative font-['Montserrat'] overflow-hidden">
      
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 right-0 h-96 bg-gradient-to-b from-purple-900/20 to-transparent pointer-events-none"></div>

      {/* Header */}
      <div className="px-6 py-6 flex justify-between items-center relative z-10">
        <div>
            <h1 className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">CHAT BUDDIES</h1>
            <p className="text-[10px] text-purple-400 font-bold tracking-widest uppercase">By Furqan</p>
        </div>
        <div className="flex gap-3 items-center">
            <button 
                onClick={onOpenGameCenter}
                className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-purple-400 hover:bg-white/10 hover:border-purple-500/50 transition-all shadow-lg"
                title="Arcade"
            >
                <Gamepad2 size={20}/>
            </button>
            <button 
                onClick={onOpenInbox}
                className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all relative shadow-lg"
                title="Inbox"
            >
                <Mail size={20}/>
                {inboxCount > 0 && <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-[#050505]"></span>}
            </button>
            <button 
                onClick={onOpenProfile}
                className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/10 hover:border-purple-500 transition-all shadow-lg hover:shadow-purple-500/20"
            >
                <img src={currentUser.avatarURL} className="w-full h-full object-cover" />
            </button>
        </div>
      </div>

      {/* Tabs - Segmented Control */}
      <div className="px-6 mb-2 relative z-10">
          <div className="bg-white/5 p-1 rounded-xl flex border border-white/5">
              <button 
                onClick={() => setActiveTab('dms')} 
                className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'dms' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
              >
                  <MessageCircle size={14}/> Messages
              </button>
              <button 
                onClick={() => setActiveTab('groups')} 
                className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'groups' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
              >
                  <Users size={14}/> Groups
              </button>
          </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 pb-24 space-y-3 relative z-10">
        {filteredContacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-600 text-sm animate-in fade-in zoom-in-95">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4">
                    <Search size={32} className="opacity-30"/>
                </div>
                <p>No {activeTab === 'dms' ? 'messages' : 'groups'} found.</p>
                <button 
                    onClick={() => activeTab === 'dms' ? setShowAddModal(true) : setShowGroupModal(true)}
                    className="mt-4 text-purple-400 font-bold text-xs bg-purple-500/10 px-4 py-2 rounded-full border border-purple-500/20 hover:bg-purple-500/20 transition-colors"
                >
                    Start new conversation
                </button>
            </div>
        ) : (
            filteredContacts.map((chat, i) => (
                <div 
                    key={chat.chatId}
                    onClick={() => onSelectChat(chat.friendUid!)}
                    className="group bg-white/5 hover:bg-white/10 border border-white/5 hover:border-purple-500/30 p-3 rounded-2xl cursor-pointer transition-all duration-300 flex items-center gap-4 animate-in slide-in-from-bottom-2"
                    style={{ animationDelay: `${i * 50}ms` }}
                >
                    <div className="relative">
                        <img src={chat.friendAvatar} className="w-14 h-14 rounded-full bg-gray-800 object-cover border-2 border-transparent group-hover:border-white/20 transition-colors" />
                        {chat.online && !chat.isGroup && (
                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-[#1a1a1a] shadow-[0_0_8px_#22c55e]"></div>
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-1">
                            <h3 className="font-bold text-white text-sm truncate group-hover:text-purple-300 transition-colors">{chat.isGroup ? chat.groupName : chat.friendName}</h3>
                            {chat.unreadCount > 0 ? (
                                <span className="bg-gradient-to-r from-purple-600 to-pink-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg min-w-[1.25rem] text-center">{chat.unreadCount}</span>
                            ) : (
                                <ChevronRight size={14} className="text-gray-600 group-hover:text-gray-400 transition-colors"/>
                            )}
                        </div>
                        <p className={`text-xs truncate ${chat.unreadCount > 0 ? 'text-gray-200 font-medium' : 'text-gray-500 group-hover:text-gray-400'}`}>{chat.lastMsg}</p>
                    </div>
                </div>
            ))
        )}
      </div>

      {/* Floating Action Button */}
      <button 
        onClick={() => activeTab === 'dms' ? setShowAddModal(true) : setShowGroupModal(true)}
        className="absolute bottom-8 right-6 w-14 h-14 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:scale-110 transition-transform z-30 text-white group"
      >
        <Plus size={28} className="group-hover:rotate-90 transition-transform duration-300"/>
      </button>

      {/* Tribute */}
      <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none z-0">
          <p className="text-[9px] text-white/10 font-serif italic tracking-wide">
              Dedicated to the vision of Muhammad Qasim Goraya
          </p>
      </div>

      {/* Add Friend Modal */}
      {showAddModal && (
          <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-6 animate-in fade-in backdrop-blur-sm">
              <div className="bg-[#1a1a1a] p-6 rounded-3xl w-full max-w-sm border border-white/10 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-pink-500"></div>
                  <h3 className="text-xl font-bold mb-1 text-white">New Chat</h3>
                  <p className="text-gray-500 text-xs mb-6">Connect with your friends via email.</p>
                  
                  <div className="bg-black/30 border border-white/10 rounded-xl p-2 flex items-center gap-3 mb-6 focus-within:border-purple-500 transition-colors">
                      <Mail className="text-gray-500 ml-2" size={18}/>
                      <input 
                        value={searchEmail}
                        onChange={(e) => setSearchEmail(e.target.value)}
                        placeholder="Enter email address..."
                        className="bg-transparent w-full text-white outline-none text-sm placeholder:text-gray-600"
                      />
                  </div>
                  
                  <div className="flex gap-3">
                      <button onClick={handleSendRequest} className="flex-1 bg-white text-black p-3 rounded-xl font-bold text-sm hover:bg-gray-200 transition-colors">Send Request</button>
                      <button onClick={() => setShowAddModal(false)} className="flex-1 bg-white/5 p-3 rounded-xl font-bold text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancel</button>
                  </div>
              </div>
          </div>
      )}

      {/* Create Group Modal */}
      {showGroupModal && (
          <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-6 animate-in fade-in backdrop-blur-sm">
              <div className="bg-[#1a1a1a] p-6 rounded-3xl w-full max-w-sm border border-white/10 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-pink-500"></div>
                  <h3 className="text-xl font-bold mb-1 text-white">Create Squad</h3>
                  <p className="text-gray-500 text-xs mb-6">Start a new group conversation.</p>
                  
                  <div className="bg-black/30 border border-white/10 rounded-xl p-2 flex items-center gap-3 mb-6 focus-within:border-purple-500 transition-colors">
                      <Users className="text-gray-500 ml-2" size={18}/>
                      <input 
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        placeholder="Group Name..."
                        className="bg-transparent w-full text-white outline-none text-sm placeholder:text-gray-600"
                      />
                  </div>

                  <div className="flex gap-3">
                      <button onClick={handleCreateGroup} className="flex-1 bg-white text-black p-3 rounded-xl font-bold text-sm hover:bg-gray-200 transition-colors">Create Group</button>
                      <button onClick={() => setShowGroupModal(false)} className="flex-1 bg-white/5 p-3 rounded-xl font-bold text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancel</button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
