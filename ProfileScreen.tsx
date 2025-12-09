import React, { useState, useEffect } from 'react';
import { db, auth } from '../services/firebase';
import { User } from '../types';
import { RefreshCw, LogOut, ArrowLeft, Trash2, X, Ban } from 'lucide-react';

// --- FRIEND PROFILE ---
interface FriendProfileProps {
  friendUid: string;
  currentUser: User;
  onClose: () => void;
  onStartChat: (uid: string) => void;
  onDeleteChat: (uid: string) => void;
}

export const FriendProfile: React.FC<FriendProfileProps> = ({ friendUid, currentUser, onClose, onStartChat }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isBlocked, setIsBlocked] = useState(false);

    useEffect(() => {
        db.ref(`users/${friendUid}`).once('value', s => setUser(s.val()));
        db.ref(`users/${currentUser.uid}/blocked/${friendUid}`).on('value', s => setIsBlocked(s.exists()));
    }, [friendUid, currentUser.uid]);

    const toggleBlock = () => {
        if (!isBlocked) {
            if (confirm("Block this user?")) db.ref(`users/${currentUser.uid}/blocked/${friendUid}`).set(true);
        } else {
            db.ref(`users/${currentUser.uid}/blocked/${friendUid}`).remove();
        }
    };

    if (!user) return null;

    return (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in zoom-in-95 font-['Montserrat']">
            <div className="bg-[#1a1a1a] w-full max-w-sm rounded-3xl border border-white/10 shadow-2xl overflow-hidden text-white">
                <div className="h-24 bg-gradient-to-r from-purple-800 to-blue-900 relative">
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/30 p-2 rounded-full hover:bg-black/50 transition-colors z-20">
                        <X size={18} className="text-white"/>
                    </button>
                </div>
                <div className="flex flex-col items-center -mt-12 pb-8 px-6 relative z-10">
                    <img src={user.avatarURL} className="w-24 h-24 rounded-full border-4 border-[#1a1a1a] bg-gray-800 object-cover" />
                    <h2 className="text-2xl font-bold mt-3">{user.name}</h2>
                    <p className="text-gray-500 text-xs">{user.email}</p>
                    
                    <div className="bg-black/20 w-full p-4 rounded-xl border border-white/5 mt-6 text-center">
                        <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Bio</h4>
                        <p className="text-gray-300 text-sm">{user.bio || "Just chilling..."}</p>
                    </div>

                    <div className="flex gap-3 w-full mt-6">
                        <button onClick={() => { onStartChat(friendUid); onClose(); }} className="flex-1 bg-purple-600 py-3 rounded-xl font-bold shadow-lg shadow-purple-900/20 hover:bg-purple-500 transition-colors">
                            Chat
                        </button>
                        <button onClick={toggleBlock} className={`flex-1 py-3 rounded-xl font-bold border border-white/10 transition-colors ${isBlocked ? 'bg-red-900/30 text-red-400' : 'bg-white/5 text-gray-300 hover:bg-white/10'}`}>
                            {isBlocked ? "Unblock" : "Block"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- MY PROFILE ---
interface MyProfileProps {
    currentUser: User;
    onClose: () => void;
}

export const MyProfile: React.FC<MyProfileProps> = ({ currentUser, onClose }) => {
    const [name, setName] = useState(currentUser.name);
    const [bio, setBio] = useState(currentUser.bio);
    const [avatar, setAvatar] = useState(currentUser.avatarURL);

    const handleSave = () => {
        db.ref(`users/${currentUser.uid}`).update({ name, bio, avatarURL: avatar });
        onClose();
    };

    const shuffleAvatar = () => {
        setAvatar(`https://api.dicebear.com/7.x/adventurer/svg?seed=${Math.random()}&backgroundColor=b6e3f4`);
    };

    return (
        <div className="absolute inset-0 z-50 bg-[#0f0c29] flex flex-col font-['Montserrat'] text-white">
            <div className="p-4 flex items-center gap-4 border-b border-white/5">
                 <button onClick={onClose} className="bg-white/5 p-2 rounded-xl hover:bg-white/10 transition-colors"><ArrowLeft /></button>
                 <h2 className="text-xl font-bold">Edit Profile</h2>
            </div>

            <div className="flex-1 p-6 flex flex-col items-center">
                <div className="relative group cursor-pointer mb-8" onClick={shuffleAvatar}>
                    <img src={avatar} className="w-32 h-32 rounded-full border-4 border-purple-500/20 bg-gray-800 object-cover" />
                    <div className="absolute bottom-1 right-1 bg-purple-600 p-2 rounded-full shadow-lg hover:scale-110 transition-transform">
                        <RefreshCw size={16} />
                    </div>
                </div>

                <div className="w-full space-y-4">
                    <div>
                        <label className="text-xs font-bold text-gray-500 ml-1 mb-1 block">DISPLAY NAME</label>
                        <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 p-4 rounded-xl text-white outline-none focus:border-purple-500 transition-colors" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 ml-1 mb-1 block">BIO</label>
                        <textarea value={bio} onChange={e => setBio(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 p-4 rounded-xl text-white outline-none focus:border-purple-500 transition-colors h-32 resize-none" />
                    </div>
                </div>

                <div className="mt-auto w-full pb-8 space-y-4">
                    <button onClick={handleSave} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 py-4 rounded-xl font-bold shadow-lg shadow-purple-900/30 hover:shadow-purple-500/20 transition-all">
                        Save Changes
                    </button>
                    <button onClick={() => auth.signOut()} className="w-full bg-red-500/10 border border-red-500/20 text-red-500 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-500/20 transition-colors">
                        <LogOut size={18} /> Log Out
                    </button>
                </div>
            </div>
        </div>
    );
};