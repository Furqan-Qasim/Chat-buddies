
import React, { ReactNode, useEffect, useState } from 'react';
import { auth, db } from './services/firebase';
import firebase from 'firebase/compat/app';
import { User } from './types';
import { AuthScreen } from './components/AuthScreen';
import { ContactsScreen } from './components/ContactsScreen';
import { ChatScreen } from './components/ChatScreen';
import { MyProfile, FriendProfile } from './components/ProfileScreen';
import { GroupProfile } from './components/GroupProfile';
import { InboxScreen } from './components/InboxScreen';
import { GameCenter } from './components/GameCenter';

interface ErrorBoundaryProps {
    children?: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error: any;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { hasError: false, error: null };

    static getDerivedStateFromError(error: any): ErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: any, errorInfo: any) {
        console.error("App Crash:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#111] text-red-500 p-8 text-center font-['Montserrat']">
                    <h1 className="text-3xl font-bold mb-4">Something went wrong.</h1>
                    <div className="bg-black p-4 rounded text-left overflow-auto max-w-full text-xs text-gray-400 border border-red-900/50 mb-6">
                        {this.state.error?.toString()}
                    </div>
                    <button onClick={() => window.location.reload()} className="px-6 py-2 bg-red-600 text-white rounded-full font-bold hover:bg-red-500 transition-colors">Reload App</button>
                </div>
            );
        }
        return (this as any).props.children;
    }
}

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'contacts' | 'chat' | 'inbox' | 'gamecenter'>('contacts');
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [inspectProfile, setInspectProfile] = useState<string | null>(null);
  const [inspectGroup, setInspectGroup] = useState<string | null>(null);
  const [showMyProfile, setShowMyProfile] = useState(false);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => {
      if (u) {
        // Presence System
        const userStatusRef = db.ref('/users/' + u.uid);
        const isOffline = {
            online: false,
            last_changed: firebase.database.ServerValue.TIMESTAMP,
        };
        const isOnline = {
            online: true,
            last_changed: firebase.database.ServerValue.TIMESTAMP,
        };

        db.ref('.info/connected').on('value', (snapshot) => {
            if (snapshot.val() === false) {
                return;
            }
            userStatusRef.onDisconnect().update(isOffline).then(() => {
                userStatusRef.update(isOnline);
            });
        });

        db.ref(`users/${u.uid}`).on('value', snap => {
          if (snap.exists()) setUser({ ...snap.val(), uid: u.uid });
          setLoading(false);
        });
      } else {
        setUser(null);
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  if (loading) return <div className="h-screen bg-black flex items-center justify-center text-white font-['Montserrat'] animate-pulse">Loading...</div>;

  return (
    <ErrorBoundary>
        {!user ? <AuthScreen /> : (
            <div className="h-screen w-screen overflow-hidden bg-[#050505] relative">
                {view === 'contacts' && (
                    <ContactsScreen 
                    currentUser={user}
                    onSelectChat={(uid) => { setActiveChat(uid); setView('chat'); }}
                    onOpenProfile={() => setShowMyProfile(true)}
                    onShowFriendProfile={(uid) => setInspectProfile(uid)}
                    onOpenInbox={() => setView('inbox')}
                    onOpenGameCenter={() => setView('gamecenter')}
                    />
                )}

                {view === 'chat' && activeChat && (
                    <ChatScreen 
                    currentUser={user}
                    friendUid={activeChat}
                    onBack={() => { setView('contacts'); setActiveChat(null); }}
                    onShowFriendProfile={(uid) => setInspectProfile(uid)}
                    onShowGroupProfile={(gid) => setInspectGroup(gid)}
                    />
                )}

                {view === 'inbox' && (
                    <InboxScreen 
                    currentUser={user} 
                    onBack={() => setView('contacts')}
                    onNavigateToChat={(uid) => { setActiveChat(uid); setView('chat'); }}
                    />
                )}
                
                {view === 'gamecenter' && (
                    <GameCenter 
                        currentUser={user} 
                        onBack={() => setView('contacts')}
                        onStartGlobalGame={(id) => { setActiveChat(`global_${id}`); setView('chat'); }} 
                    />
                )}

                {showMyProfile && <MyProfile currentUser={user} onClose={() => setShowMyProfile(false)} />}
                
                {inspectProfile && (
                    <FriendProfile 
                    friendUid={inspectProfile} 
                    currentUser={user} 
                    onClose={() => setInspectProfile(null)}
                    onStartChat={(uid) => { setActiveChat(uid); setView('chat'); setInspectProfile(null); }}
                    onDeleteChat={() => {}}
                    />
                )}

                {inspectGroup && (
                    <GroupProfile
                    chatId={inspectGroup}
                    currentUser={user}
                    onClose={() => setInspectGroup(null)}
                    onDeleteChat={() => { setView('contacts'); setActiveChat(null); setInspectGroup(null); }}
                    />
                )}
            </div>
        )}
    </ErrorBoundary>
  );
};

export default App;
