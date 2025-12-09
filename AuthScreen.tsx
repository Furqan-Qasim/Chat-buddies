
import React, { useState } from 'react';
import { auth, db } from '../services/firebase';
import firebase from 'firebase/compat/app';
import { AlertCircle, AtSign, Lock, User, Mail, ArrowRight } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  
  // Login State
  const [loginCredential, setLoginCredential] = useState(''); // Email or Username
  const [password, setPassword] = useState('');
  
  // Signup State
  const [newEmail, setNewEmail] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginCredential || !password) return;
    setLoading(true);
    setError(null);

    try {
        let emailToUse = loginCredential.trim();
        
        // If not an email, assume it's a username and fetch the email
        if (!emailToUse.includes('@')) {
            const usernameKey = emailToUse.toLowerCase();
            const snap = await db.ref(`usernames/${usernameKey}`).once('value');
            if (!snap.exists()) {
                throw new Error("Username not found.");
            }
            emailToUse = snap.val(); // Returns the email stored at this key
        }

        await auth.signInWithEmailAndPassword(emailToUse, password);
    } catch (err: any) {
        handleAuthError(err);
    } finally {
        setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newUsername || !newPassword) return;
    
    // Validations
    if (newUsername.length < 3) return setError("Username too short.");
    if (!/^[a-zA-Z0-9_]+$/.test(newUsername)) return setError("Username can only contain letters, numbers, and underscores.");
    
    setLoading(true);
    setError(null);

    try {
        // 1. Check Username Uniqueness
        const usernameKey = newUsername.toLowerCase();
        const userSnap = await db.ref(`usernames/${usernameKey}`).once('value');
        if (userSnap.exists()) {
            throw new Error("Username already taken.");
        }

        // 2. Create Auth User
        const cred = await auth.createUserWithEmailAndPassword(newEmail, newPassword);
        
        if (cred.user) {
            // 3. Reserve Username (Map Username -> Email)
            await db.ref(`usernames/${usernameKey}`).set(newEmail);

            // 4. Create User Profile
            const seed = newUsername;
            await db.ref(`users/${cred.user.uid}`).set({
                email: newEmail,
                username: newUsername,
                name: newUsername, // Default display name = username
                avatarURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}&backgroundColor=b6e3f4`,
                bio: "Ready to play! 🎮",
                online: true
            });
        }
    } catch (err: any) {
        handleAuthError(err);
    } finally {
        setLoading(false);
    }
  };

  const handleAuthError = (err: any) => {
      console.error(err);
      let msg = "Something went wrong.";
      if (err.message) msg = err.message;
      if (err.code === 'auth/email-already-in-use') msg = "Email already registered.";
      if (err.code === 'auth/wrong-password') msg = "Incorrect password.";
      if (err.code === 'auth/user-not-found') msg = "Account not found.";
      setError(msg);
  };

  return (
    <div className="w-screen h-screen flex flex-col justify-center items-center bg-[#050505] font-['Montserrat'] text-white relative overflow-hidden">
      
      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/40 via-[#0a0a0a] to-black pointer-events-none"></div>
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl rounded-3xl p-8 relative z-10 flex flex-col items-center">
        
        {/* Logo */}
        <div className="mb-6 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 blur-lg opacity-50 rounded-full"></div>
            <img 
                src="https://api.dicebear.com/7.x/bottts/svg?seed=ChatBuddies2" 
                alt="Logo" 
                className="w-24 h-24 rounded-full bg-[#1a1a1a] relative z-10 border-2 border-white/20"
            />
        </div>
        
        <h1 className="text-3xl font-bold mb-1 tracking-tight">Welcome Back</h1>
        <p className="text-gray-400 text-sm mb-8">Enter the arcade multiverse.</p>

        {error && (
            <div className="w-full bg-red-500/10 border border-red-500/50 rounded-xl p-3 flex items-center gap-2 text-red-200 text-xs font-bold mb-4 animate-in slide-in-from-top-2">
                <AlertCircle size={14} className="text-red-500"/>
                {error}
            </div>
        )}

        {isLogin ? (
            // --- LOGIN FORM ---
            <form onSubmit={handleLogin} className="w-full space-y-4">
                <div className="relative group">
                    <User className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-purple-400 transition-colors" size={18}/>
                    <input 
                        type="text" 
                        placeholder="Email or Username" 
                        value={loginCredential}
                        onChange={(e) => setLoginCredential(e.target.value)}
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-black/40 border border-white/10 text-white outline-none focus:border-purple-500 transition-all text-sm placeholder:text-gray-600 focus:bg-black/60"
                    />
                </div>
                <div className="relative group">
                    <Lock className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-purple-400 transition-colors" size={18}/>
                    <input 
                        type="password" 
                        placeholder="Password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-black/40 border border-white/10 text-white outline-none focus:border-purple-500 transition-all text-sm placeholder:text-gray-600 focus:bg-black/60"
                    />
                </div>
                <button 
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold shadow-lg hover:shadow-purple-500/30 hover:scale-[1.02] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <>Log In <ArrowRight size={18}/></>}
                </button>
            </form>
        ) : (
            // --- SIGNUP FORM ---
            <form onSubmit={handleSignup} className="w-full space-y-4">
                <div className="relative group">
                    <Mail className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-purple-400 transition-colors" size={18}/>
                    <input 
                        type="email" 
                        placeholder="Email Address" 
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-black/40 border border-white/10 text-white outline-none focus:border-purple-500 transition-all text-sm placeholder:text-gray-600 focus:bg-black/60"
                    />
                </div>
                <div className="relative group">
                    <AtSign className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-purple-400 transition-colors" size={18}/>
                    <input 
                        type="text" 
                        placeholder="Choose Username" 
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value.replace(/\s/g, ''))} // No spaces
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-black/40 border border-white/10 text-white outline-none focus:border-purple-500 transition-all text-sm placeholder:text-gray-600 focus:bg-black/60"
                    />
                </div>
                <div className="relative group">
                    <Lock className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-purple-400 transition-colors" size={18}/>
                    <input 
                        type="password" 
                        placeholder="Password (6+ chars)" 
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-black/40 border border-white/10 text-white outline-none focus:border-purple-500 transition-all text-sm placeholder:text-gray-600 focus:bg-black/60"
                    />
                </div>
                <button 
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold shadow-lg hover:shadow-blue-500/30 hover:scale-[1.02] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : "Create Account"}
                </button>
            </form>
        )}

        <div className="mt-8 text-center">
            <p className="text-gray-400 text-sm">
                {isLogin ? "Don't have an account?" : "Already have an account?"}
                <button 
                    onClick={() => { setIsLogin(!isLogin); setError(null); }} 
                    className="ml-2 text-white font-bold hover:underline decoration-purple-500 underline-offset-4"
                >
                    {isLogin ? "Sign Up" : "Log In"}
                </button>
            </p>
        </div>
      </div>
      
      {/* Centered Professional Text (Static position in flow, but appearing at bottom of view) */}
      <div className="mt-8 text-center opacity-60">
          <p className="text-[10px] font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 tracking-[0.5em] font-mono uppercase drop-shadow-[0_0_15px_rgba(192,38,211,0.4)] select-none">
              BY FURQAN
          </p>
      </div>
    </div>
  );
};
