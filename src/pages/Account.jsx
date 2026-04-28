import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { auth, db, googleProvider } from '../firebase/config';
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, documentId } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { LogOut, User, Sparkles, Brain, Heart, Crown, Mail, Lock, CreditCard, PlayCircle, BookOpen } from 'lucide-react';
import ModernAudioPlayer from '../components/ModernAudioPlayer';

export default function Account() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);

  // Login Form States
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [myStories, setMyStories] = useState([]);
  const [favoriteStories, setFavoriteStories] = useState([]);
  const [activeStory, setActiveStory] = useState(null);
  
  // Tabs for Generated Content inside Account
  const [activeContentTab, setActiveContentTab] = useState('story');

  useEffect(() => {
    async function fetchUserData(currentUser) {
      try {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        const now = new Date();

        if (docSnap.exists()) {
          let data = docSnap.data();
          let needsUpdate = false;
          let updates = {};

          // 1. Check for subscription expiry
          if (data.plan !== 'free' && data.plan_expiry) {
            const expiryDate = new Date(data.plan_expiry);
            if (now > expiryDate) {
              // Downgrade to Base Plan
              updates.plan = 'free';
              updates.total_story_tokens = 10;
              updates.credits = 0;
              updates.plan_expiry = null;
              updates.last_refresh_date = now.toISOString();
              needsUpdate = true;
            }
          }

          // 2. Check for monthly refresh for Free plan
          const currentPlan = updates.plan || data.plan;
          if (currentPlan === 'free') {
            const lastRefresh = data.last_refresh_date ? new Date(data.last_refresh_date) : null;
            // If no last refresh date (legacy user), or if it's been more than 30 days
            if (!lastRefresh || (now.getTime() - lastRefresh.getTime() > 30 * 24 * 60 * 60 * 1000)) {
              updates.total_story_tokens = 10;
              updates.credits = 0; // Ensure 0 therapist minutes
              updates.last_refresh_date = now.toISOString();
              needsUpdate = true;
            }
          }

          if (needsUpdate) {
            await updateDoc(docRef, updates);
            data = { ...data, ...updates };
          }

          setUserData(data);
        } else {
          // Create initial user doc
          const newUser = {
            uid: currentUser.uid,
            display_name: currentUser.displayName || name || 'Dreamer',
            credits: 0, // No Therapist minutes for free plan
            total_story_tokens: 10, // 10 story tokens
            favorites: [],
            razorpay_customer_id: null,
            plan: 'free',
            created_at: now.toISOString(),
            last_refresh_date: now.toISOString()
          };
          await setDoc(docRef, newUser);
          setUserData(newUser);
        }
      } catch (error) {
        console.error('Error fetching/creating user:', error);
        toast.error('Database sync failed. Using default free plan locally.');
        // Keep them logged in by setting fallback data so they don't get stuck on the Sign In page
        setUserData({
          uid: currentUser.uid,
          display_name: currentUser.displayName || name || 'Dreamer (Offline)',
          credits: 0,
          total_story_tokens: 10,
          favorites: [],
          plan: 'free'
        });
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      setUser(currentUser);
      if (currentUser) {
        await fetchUserData(currentUser);
      } else {
        setUserData(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    async function fetchExtraData() {
      try {
        // Fetch my generated stories
        const qMy = query(collection(db, 'stories'), where('creator_id', '==', user.uid));
        const mySnap = await getDocs(qMy);
        const myData = mySnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setMyStories(myData.sort((a,b) => b.created_at - a.created_at));

        // Fetch favorites
        const favIds = userData?.favorites || [];
        if (favIds.length > 0) {
          const qFav = query(collection(db, 'stories'), where(documentId(), 'in', favIds.slice(0, 30)));
          const favSnap = await getDocs(qFav);
          const favData = favSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          setFavoriteStories(favData);
        } else {
          setFavoriteStories([]);
        }
      } catch (err) {
        console.error('Error fetching extra data:', err);
      }
    }

    if (user && userData) {
      fetchExtraData();
    }
  }, [user, userData?.favorites]);

  const handleGoogleAuth = async () => {
    try {
      setAuthLoading(true);
      await signInWithPopup(auth, googleProvider);
      toast.success('Welcome to lullaby! 🌙');
    } catch (error) {
      toast.error('Google sign-in failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email || !password) return toast.error('Please fill all fields');
    
    try {
      setAuthLoading(true);
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success('Welcome back! ✨');
      } else {
        if (!name) return toast.error('Name is required');
        const res = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(res.user, { displayName: name });
        toast.success('Account created! Let the journey begin 🌙');
      }
    } catch (error) {
      toast.error(error.message.replace('Firebase: ', ''));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    signOut(auth);
    toast('See you next time! 🌠', { icon: '👋' });
  };

  if (loading) {
    return <div className="h-screen w-full flex items-center justify-center">
      <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
    </div>;
  }

  // LOGOUT VIEW / DASHBOARD
  if (user && userData) {
    return (
      <div className="w-full relative overflow-y-auto h-screen pb-32">
        <div className="fixed top-[0%] left-[0%] w-[40%] h-[40%] rounded-full bg-soft-glow blur-[120px] mix-blend-screen opacity-40 pointer-events-none" />
        <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/10 blur-[120px] mix-blend-screen opacity-40 pointer-events-none" />

        <div className="max-w-5xl mx-auto px-6 pt-24 relative z-10">
          {/* Header */}
          <div className="flex flex-col md:flex-row items-center md:items-end justify-between mb-16 gap-6">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary to-accent p-1">
                <div className="w-full h-full rounded-full bg-[#141124] flex items-center justify-center overflow-hidden">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-10 h-10 text-white/50" />
                  )}
                </div>
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-2">{userData.display_name}</h1>
                <p className="text-gray-400 text-lg flex items-center gap-2">
                  <Mail className="w-5 h-5"/> {user.email}
                </p>
              </div>
            </div>
            
            <button onClick={handleSignOut} className="px-6 py-3 rounded-2xl glass-card hover:bg-red-500/20 text-red-400 font-bold flex items-center gap-2 transition-all">
              <LogOut className="w-5 h-5" /> Sign Out
            </button>
          </div>

          {/* Stats Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {[
              { icon: Crown, label: 'Current Plan', val: userData.plan === 'free' ? 'Base Plan' : userData.plan, col: 'text-yellow-400', bg: 'bg-yellow-400/10' },
              { icon: Sparkles, label: 'Story Tokens', val: `${userData.total_story_tokens} left`, col: 'text-primary', bg: 'bg-primary/10' },
              { icon: Brain, label: 'Therapist Min', val: `${userData.credits} mins`, col: 'text-purple-400', bg: 'bg-purple-400/10' },
              { icon: Heart, label: 'Favorites', val: `${userData.favorites?.length || 0} saved`, col: 'text-accent', bg: 'bg-accent/10' }
            ].map((s, i) => (
              <motion.div initial={{opacity:0, y:20}} animate={{opacity:1,y:0}} transition={{delay: i*0.1}} key={s.label} className="glass-panel p-6 rounded-[2rem]">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${s.bg}`}>
                  <s.icon className={`w-6 h-6 ${s.col}`} />
                </div>
                <h4 className="text-gray-400 text-sm font-semibold uppercase tracking-wider mb-2">{s.label}</h4>
                <p className="text-2xl font-display font-bold text-white truncate">{s.val}</p>
              </motion.div>
            ))}
          </div>

{/* My Stories Section */}
            <div className="mb-12">
              <h2 className="text-2xl font-display font-bold mb-6 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-6 h-6 text-primary"/> Generated Content
                </div>
              </h2>
              
              <div className="flex flex-wrap gap-3 mb-6">
                {[
                  { id: 'story', label: 'Bedtime Stories' },
                  { id: 'lullaby', label: 'Lullabies' },
                  { id: 'sleep_sound', label: 'Sleep Sounds (Coming Soon)' }
                ].map(tab => (
                  <button 
                    key={tab.id}
                    disabled={tab.id === 'sleep_sound'}
                    onClick={() => setActiveContentTab(tab.id)}
                    className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
                      tab.id === 'sleep_sound' ? 'opacity-40 cursor-not-allowed bg-white/5 border border-white/5 text-white/50' :
                      activeContentTab === tab.id
                        ? 'bg-primary text-white shadow-lg shadow-primary/20'
                        : 'bg-white/5 hover:bg-white/10 text-white/70 border border-white/5'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {myStories.filter(s => s.tags?.includes(activeContentTab)).length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myStories.filter(s => s.tags?.includes(activeContentTab)).map(story => (
                    <motion.div key={story.id} className="glass-panel p-6 rounded-3xl border border-white/10 hover:border-primary/30 transition-all cursor-pointer relative overflow-hidden group" onClick={() => setActiveStory(story)}>
                      <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <PlayCircle className="w-10 h-10 text-primary drop-shadow-xl" />
                      </div>
                      
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-xl font-bold text-white line-clamp-1 flex-1">{story.title}</h3>
                      </div>
                      
                      <p className="text-white/50 text-sm mb-4 line-clamp-2">{story.content}</p>
                      
                      <div className="flex flex-wrap items-center gap-2">
                         <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md border ${story.is_public ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                           {story.is_public ? 'Public' : 'Private'}
                         </span>
                        {story.tags?.slice(0, 2).map((tg, i) => (
                           <span key={i} className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 bg-white/5 rounded-md text-white/50 border border-white/5">
                             {tg}
                           </span>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="glass-panel p-10 text-center rounded-[3rem] border border-white/5 text-white/40">
                  No magical {activeContentTab} generated yet.
                </div>
              )}
            </div>

            {/* My Favorites Section */}
            <div className="mb-12">
              <h2 className="text-2xl font-display font-bold mb-6 flex items-center gap-3">
                <Heart className="w-6 h-6 text-accent"/> Favorite Library
              </h2>
              {favoriteStories.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {favoriteStories.map(story => (
                    <motion.div key={story.id} className="glass-panel p-6 rounded-3xl border border-white/10 hover:border-accent/30 transition-all cursor-pointer relative overflow-hidden group" onClick={() => setActiveStory(story)}>
                      <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <PlayCircle className="w-10 h-10 text-accent drop-shadow-xl" />
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2 line-clamp-1">{story.title}</h3>
                      <p className="text-white/50 text-sm mb-4 line-clamp-2">{story.content}</p>
                      <div className="flex gap-2">
                        {story.tags?.slice(0, 2).map((tg, i) => (
                           <span key={i} className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 bg-white/5 rounded-md text-white/50 border border-white/5">
                             {tg}
                           </span>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="glass-panel p-10 text-center rounded-[3rem] border border-white/5 text-white/40">
                  You haven't added any stories to your favorites yet.
                </div>
              )}
            </div>

            {/* Setup / Config Zone */}
            <div className="glass-panel rounded-[3rem] p-10 border border-white/5 relative overflow-hidden mb-10">
               <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent pointer-events-none"/>
               <h2 className="text-2xl font-display font-bold mb-6 flex items-center gap-3">
                  <Lock className="w-6 h-6 text-primary"/> Security & Data
               </h2>
               <div className="space-y-4">
                  <p className="text-gray-400 flex justify-between py-4 border-b border-white/5">
                    <span>User ID</span> <span className="font-mono text-gray-500">{user.uid}</span>
                  </p>
                  <p className="text-gray-400 flex justify-between py-4 border-b border-white/5">
                    <span>Account Created</span> <span>{new Date(user.metadata.creationTime).toLocaleDateString()}</span>
                  </p>
                  <p className="text-gray-400 flex justify-between py-4">
                    <span>Payment Gateway</span> 
                    {userData.razorpay_customer_id ? 
                      <span className="text-accent font-semibold flex items-center gap-2"><CreditCard className="w-4 h-4"/> Active</span> : 
                      <span className="text-gray-500">No active billing</span>
                    }
                  </p>
               </div>
            </div>
            
            {/* Story Modal Overlay */}
            <AnimatePresence>
              {activeStory && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setActiveStory(null)}>
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={e => e.stopPropagation()}
                    className="w-full max-w-2xl bg-[#141124] border border-white/10 rounded-3xl p-6 md:p-10 relative shadow-2xl max-h-[90vh] overflow-y-auto"
                  >
                    <button onClick={() => setActiveStory(null)} className="absolute top-6 right-6 text-white/50 hover:text-white">✕</button>
                    <h2 className="text-3xl font-display font-bold text-white mb-6 pr-8">{activeStory.title}</h2>
                    <div className="mb-8">
                       <ModernAudioPlayer src={activeStory.audio_url} title={activeStory.title} autoPlay={true} />
                    </div>
                    <div className="prose prose-invert max-w-none text-white/80 leading-loose text-lg font-serif">
                       {activeStory.content?.split('\n').map((paragraph, i) => (
                         paragraph.trim() && <p key={i}>{paragraph}</p>
                       ))}
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
            
        </div>
      </div>
    );
  }

  // LOGIN VIEW
  return (
    <div className="w-full h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full bg-primary/20 blur-[150px] mix-blend-screen" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-accent/20 blur-[150px] mix-blend-screen" />
      </div>

      <div className="relative z-10 w-full max-w-md px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-[3rem] p-10 shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/10 relative overflow-hidden"
        >
          <div className="text-center mb-10">
             <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-[0_0_30px_rgba(255,107,107,0.3)] mb-6">
               <Sparkles className="w-8 h-8 text-white" />
             </div>
             <h1 className="text-4xl font-display font-bold mb-3">{isLogin ? 'Welcome Back' : 'Join lullaby'}</h1>
             <p className="text-gray-400 text-lg">Your magical companion awaits.</p>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-5">
            <AnimatePresence>
              {!isLogin && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <input 
                    type="text" placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#141124]/50 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-gray-500 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    required={!isLogin}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            
            <input 
              type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#141124]/50 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-gray-500 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all font-medium"
              required
            />
            <input 
              type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#141124]/50 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-gray-500 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all font-medium"
              required
            />

            <button disabled={authLoading} type="submit" className="w-full py-4 rounded-2xl bg-gradient-to-r from-primary to-accent text-white font-bold text-lg shadow-[0_0_20px_rgba(255,107,107,0.3)] hover:shadow-[0_0_30px_rgba(255,107,107,0.5)] hover:scale-[1.02] transition-all disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2">
              {authLoading ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4 text-gray-500">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-sm font-medium uppercase tracking-wider">Or continue with</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          <button onClick={handleGoogleAuth} disabled={authLoading} className="w-full py-4 rounded-2xl glass-card font-bold text-lg text-white hover:bg-white/10 transition-all flex items-center justify-center gap-3">
            <svg className="w-6 h-6" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
            Google
          </button>

          <p className="text-center mt-8 text-gray-400 font-medium">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button onClick={() => setIsLogin(!isLogin)} className="text-primary hover:text-white transition-colors font-bold">
              {isLogin ? 'Sign up' : 'Log in'}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
