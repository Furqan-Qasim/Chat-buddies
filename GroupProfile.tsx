
import React, { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { User } from '../types';
import { X, UserPlus, Edit2, Crown, Check, AlertCircle, RefreshCw, Trophy } from 'lucide-react';

interface GroupProfileProps {
  chatId: string;
  currentUser: User;
  onClose: () => void;
  onDeleteChat: () => void;
}

export const GroupProfile: React.FC<GroupProfileProps> = ({ chatId, currentUser, onClose, onDeleteChat }) => {
  const [meta, setMeta] = useState<any>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [addEmail, setAddEmail] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  
  // Feedback state
  const [inviteStatus, setInviteStatus] = useState<{type: 'success' | 'error', text: string} | null>(null);

  useEffect(() => {
    const metaRef = db.ref(`chats/${chatId}/meta`);
    const handleMeta = async (snap: any) => {
        const data = snap.val();
        if (data) {
            setMeta(data);
            setEditName(data.name);
            setEditDesc(data.description || '');
            
            const memberIds = Object.keys(data.members || {});
            const loadedMembers: User[] = [];
            for (const uid of memberIds) {
                const uSnap = await db.ref(`users/${uid}`).once('value');
                if (uSnap.exists()) loadedMembers.push({ ...uSnap.val(), uid });
            }
            setMembers(loadedMembers);
        } else {
            // Group might be deleted remotely
            setMeta(null);
        }
    };
    metaRef.on('value', handleMeta);
    return () => metaRef.off('value', handleMeta);
  }, [chatId]);

  if (!meta) return null;
  const isAdmin = meta.createdBy === currentUser.uid;
  
  // Revert to 'fun-emoji' and use avatarSeed if present, else chatId
  const seed = meta.avatarSeed || chatId;
  const groupAvatar = `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${seed}&backgroundColor=b6e3f4`;

  const handleUpdateGroup = async () => {
      if (!editName.trim()) return;
      await db.ref(`chats/${chatId}/meta`).update({ name: editName, description: editDesc });
      setIsEditing(false);
  };

  const handleShuffleAvatar = async () => {
      const newSeed = Math.random().toString(36).substring(7);
      await db.ref(`chats/${chatId}/meta`).update({ avatarSeed: newSeed });
  };

  const handleInviteMember = async () => {
      if (!addEmail.trim()) return;
      setInviteStatus(null);
      
      const snap = await db.ref('users').orderByChild('email').equalTo(addEmail.trim()).once('value');
      
      if (snap.exists()) {
          const uid = Object.keys(snap.val())[0];
          if (meta.members && meta.members[uid]) {
             setInviteStatus({type: 'error', text: 'Already in squad!'});
             setTimeout(() => setInviteStatus(null), 3000);
             return;
          }

          await db.ref(`users/${uid}/inbox`).push({
              type: 'group_invite',
              fromUid: currentUser.uid,
              fromName: currentUser.name,
              fromAvatar: currentUser.avatarURL,
              chatId: chatId,
              groupName: meta.name,
              timestamp: Date.now()
          });
          
          setAddEmail('');
          setInviteStatus({type: 'success', text: 'Invite Sent!'});
          setTimeout(() => setInviteStatus(null), 3000);
      } else {
          setInviteStatus({type: 'error', text: 'User not found!'});
          setTimeout(() => setInviteStatus(null), 3000);
      }
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0f0c29] flex flex-col animate-in slide-in-from-right font-['Montserrat'] text-white">
        
        {/* Close Button */}
        <button 
            onClick={onClose} 
            className="absolute top-4 left-4 z-[60] bg-black/40 p-2 rounded-full hover:bg-black/60 transition-colors backdrop-blur-sm border border-white/10"
        >
            <X size={20} className="text-white" />
        </button>

        {/* Header */}
        <div className="bg-gradient-to-br from-purple-900/50 to-blue-900/50 p-6 pb-12 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
            
            <div className="flex flex-col items-center relative z-10 pt-4">
                 <div className="relative group">
                     <img src={groupAvatar} className="w-24 h-24 rounded-full bg-black/50 border-4 border-white/20 shadow-2xl" />
                     {isAdmin && (
                         <button 
                            onClick={handleShuffleAvatar}
                            className="absolute bottom-0 right-0 bg-purple-600 p-2 rounded-full shadow-lg hover:bg-purple-500 transition-transform active:rotate-180"
                            title="Shuffle Avatar"
                         >
                             <RefreshCw size={14}/>
                         </button>
                     )}
                 </div>
                 
                 {isEditing ? (
                     <div className="mt-4 flex flex-col gap-2 w-full max-w-xs animate-in fade-in">
                         <input value={editName} onChange={e => setEditName(e.target.value)} className="bg-black/40 border border-white/20 p-2 rounded-lg text-center font-bold text-white outline-none focus:border-purple-500" placeholder="Name"/>
                         <input value={editDesc} onChange={e => setEditDesc(e.target.value)} className="bg-black/40 border border-white/20 p-2 rounded-lg text-center text-sm text-gray-300 outline-none focus:border-purple-500" placeholder="Description"/>
                         <button onClick={handleUpdateGroup} className="bg-purple-600 text-white p-2 rounded-lg font-bold text-sm hover:bg-purple-500">Save</button>
                     </div>
                 ) : (
                     <div className="text-center mt-3">
                         <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
                             {meta.name}
                             {isAdmin && <button onClick={() => setIsEditing(true)} className="text-gray-400 hover:text-white"><Edit2 size={16}/></button>}
                         </h2>
                         <p className="text-gray-400 text-sm mt-1">{meta.description || "No description"}</p>
                     </div>
                 )}
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 -mt-6 relative z-10 flex flex-col">
            <div className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-4 shadow-lg mb-4">
                <h3 className="text-xs font-bold uppercase text-gray-500 mb-3 ml-1">Members ({members.length})</h3>
                <div className="space-y-2">
                    {members.map(m => (
                        <div key={m.uid} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors">
                            <img src={m.avatarURL} className="w-10 h-10 rounded-full bg-black/50" />
                            <div className="flex-1">
                                <div className="font-bold text-sm flex items-center gap-1">
                                    {m.name}
                                    {m.uid === meta.createdBy && <Crown size={12} className="text-yellow-500 fill-yellow-500"/>}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {isAdmin && (
                <div className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-4 shadow-lg mb-4">
                    <h3 className="text-xs font-bold uppercase text-purple-400 mb-3 ml-1">Admin Controls</h3>
                    <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                            <input value={addEmail} onChange={e => setAddEmail(e.target.value)} className="flex-1 bg-black/30 border border-white/10 rounded-lg p-2 text-sm text-white outline-none focus:border-purple-500" placeholder="Invite by email..."/>
                            <button onClick={handleInviteMember} className="bg-purple-600/20 text-purple-400 border border-purple-500/30 p-2 rounded-lg hover:bg-purple-600/40"><UserPlus size={18}/></button>
                        </div>
                        {inviteStatus && (
                            <div className={`text-xs font-bold flex items-center gap-2 p-2 rounded-lg animate-in fade-in ${inviteStatus.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                                {inviteStatus.type === 'success' ? <Check size={14}/> : <AlertCircle size={14}/>}
                                {inviteStatus.text}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Champion Display - Replaces Delete/Leave */}
            <div className="mt-auto pt-6">
                <div className="bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-500/30 rounded-xl p-4 flex items-center justify-between relative overflow-hidden group">
                    <div className="absolute inset-0 bg-yellow-500/5 group-hover:bg-yellow-500/10 transition-colors"></div>
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="bg-yellow-500/20 p-3 rounded-full border border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                            <Trophy size={24} className="text-yellow-400 drop-shadow-md" />
                        </div>
                        <div>
                            <h4 className="text-[10px] font-black text-yellow-600 tracking-widest uppercase mb-1">Current Champion</h4>
                            <p className="text-lg font-bold text-white tracking-tight">
                                {meta.lastChampion?.name || "No Champion Yet"}
                            </p>
                        </div>
                    </div>
                    {meta.lastChampion && <Crown className="text-yellow-500/20 absolute -right-4 -bottom-4 transform rotate-12" size={80} />}
                </div>
            </div>
        </div>
    </div>
  );
};
