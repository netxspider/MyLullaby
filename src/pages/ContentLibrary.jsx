import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db, auth } from '../firebase/config';
import { collection, query, where, getDocs, limit, doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { PlayCircle, BookOpen, Music, Moon, Wind, Heart, Search, X } from 'lucide-react';
import ModernAudioPlayer from '../components/ModernAudioPlayer';

export default function ContentLibrary() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState('story');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState([]);
  const [activeStory, setActiveStory] = useState(null);
  const [hideBanner, setHideBanner] = useState(() => sessionStorage.getItem('hideLibraryBanner') === 'true');
  const bufferRef = useRef(new Map());
  const timerRef = useRef(null);

  const tabs = [
    { id: 'story', label: 'Bedtime Stories', icon: BookOpen },
    { id: 'lullaby', label: 'Lullabies', icon: Music },
    { id: 'sleep_sound', label: 'Sleep Sounds', icon: Moon },
    { id: 'subliminal', label: 'Subliminals & Affirmations', icon: Wind }
  ];

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserData(docSnap.data());
        }
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    // Determine limit based on plan
    let contentLimit = 5;
    if (userData && userData.plan) {
      if (userData.plan === 'dreamy_nights') contentLimit = 50;
      if (userData.plan === 'deep_sleep') contentLimit = 1000;
    }

    async function fetchContent() {
      setLoading(true);
      try {
        // Query to fetch content where tags contains the activeTab AND is publicly available
        // Note: For manually uploaded items (preset), you should set `is_public: true` and `is_preset: true`
        const q = query(
          collection(db, 'stories'),
          where('tags', 'array-contains', activeTab),
          where('is_public', '==', true),
          limit(contentLimit)
        );
        
        const snap = await getDocs(q);
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));

        const creatorIds = [...new Set(data.map(d => d.creator_id || d.userId).filter(Boolean))];
        const usersMap = {};
        await Promise.all(creatorIds.map(async (id) => {
           try {
             const userDoc = await getDoc(doc(db, 'users', id));
             if (userDoc.exists()) {
               usersMap[id] = userDoc.data().display_name || userDoc.data().name || 'Creator';
             }
           } catch { }
        }));
        
        const enrichedData = data.map(d => ({
          ...d, 
          author_name: usersMap[d.creator_id || d.userId] || d.user_name || d.author_name || (d.is_preset ? 'Expert' : 'Anonymous') 
        }));

        setContent(enrichedData.sort((a,b) => (b.created_at?.seconds || 0) - (a.created_at?.seconds || 0)));
      } catch (err) {
        console.error('Failed to fetch content:', err);
      }
      setLoading(false);
    }
    
    // Only load if userData is settled (or if not logged in, but we handle via basic limit)
    fetchContent();
  }, [activeTab, userData]);

  const handleLike = async (e, item) => {
    e.stopPropagation();
    if (!user) return alert("Please sign in to like this content.");

    const storyRef = doc(db, 'stories', item.id);
    const hasLiked = item.liked_by?.includes(user.uid);

    setContent(prev => prev.map(story => {
      if (story.id === item.id) {
        const newLikedBy = hasLiked 
          ? (story.liked_by || []).filter(id => id !== user.uid)
          : [...(story.liked_by || []), user.uid];
          
        return {
          ...story,
          liked_by: newLikedBy,
          likes_count: Math.max(0, (story.likes_count || 0) + (hasLiked ? -1 : 1))
        };
      }
      return story;
    }));

    try {
      // 1. Fire and forget Firestore update - cost effective because we buffer changes in React State
      const currentNetDiff = bufferRef.current.get(item.id) || 0;
      bufferRef.current.set(item.id, currentNetDiff + (hasLiked ? -1 : 1));

      if (timerRef.current) clearTimeout(timerRef.current);
      
      timerRef.current = setTimeout(() => {
          bufferRef.current.forEach(async (netDiff, storyId) => {
              if (netDiff === 0) return; // if user clicked like then unlike rapidly, do not cost DB write
              const sRef = doc(db, 'stories', storyId);
              
              // We infer final state depending on netDiff for brevity/efficiency
               await updateDoc(sRef, {
                 liked_by: netDiff > 0 ? arrayUnion(user.uid) : arrayRemove(user.uid),
                 likes_count: increment(netDiff)
               });
          });
          bufferRef.current.clear(); // Reset buffer
      }, 2000); // Wait 2s for consecutive clicks before dumping to DB
      
      // Update favorites in users collection as side effect
      const userRef = doc(db, 'users', user.uid);
      if (hasLiked) {
         updateDoc(userRef, { favorites: arrayRemove(item.id) }).catch(console.error);
      } else {
         updateDoc(userRef, { favorites: arrayUnion(item.id) }).catch(console.error);
      }
      
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const filteredContent = content.filter(item => 
    item.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.tags?.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="w-full min-h-screen pt-24 px-6 md:px-12 pb-32 bg-background relative">
      <div className="absolute top-[10%] right-[10%] w-[40%] h-[40%] rounded-full bg-accent/10 blur-[120px] mix-blend-screen pointer-events-none z-0" />
      
      <div className="max-w-6xl mx-auto relative z-10">
        <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-4">Discovery Library 📚</h1>
        <p className="text-white/60 text-lg mb-4 max-w-2xl">
          Explore magical stories, soothing lullabies, and carefully curated sleep sounds from our community and experts.
        </p>
        
        <div className="relative w-full max-w-2xl mb-10">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
            <input 
              type="text"
              placeholder="Search library..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-full py-4 pl-12 pr-6 text-white placeholder:text-white/40 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/50 transition-all text-lg shadow-xl shadow-black/20"
            />
        </div>

        {/* Plan Note */}
        {!hideBanner && userData?.plan === 'free' && (
          <div className="mb-6 p-4 pr-12 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-semibold inline-block relative">
             You are on the Base plan. Showing up to 5 items per category. Upgrade to unlock the full library!
             <button 
                 onClick={() => {
                   setHideBanner(true);
                   sessionStorage.setItem('hideLibraryBanner', 'true');
                 }}
                 className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-orange-500/20 rounded-full"
             >
                <X className="w-4 h-4" />
             </button>
          </div>
        )}
        {!hideBanner && userData?.plan === 'dreamy_nights' && (
          <div className="mb-6 p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-semibold inline-block relative">
             Dreamy Nights active. Showing up to 50 items per category.
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div className="flex flex-wrap gap-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-2.5 rounded-full font-bold flex items-center gap-2 transition-all ${
                  activeTab === tab.id 
                    ? 'bg-gradient-to-r from-accent to-blue-400 text-[#141124] shadow-lg shadow-accent/20 scale-105' 
                    : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20 text-white/50">
             <div className="w-8 h-8 border-4 border-white/20 border-t-accent rounded-full animate-spin mr-3"/>
             Loading Library...
          </div>
        ) : filteredContent.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredContent.map(item => (
              <motion.div 
                key={item.id} 
                className="glass-panel p-6 rounded-3xl border border-white/10 hover:border-accent/40 transition-all cursor-pointer relative overflow-hidden group flex flex-col h-full"
                onClick={() => setActiveStory(item)}
              >
                <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <PlayCircle className="w-10 h-10 text-accent drop-shadow-xl" />
                </div>
                
                <h3 className="text-xl font-bold text-white mb-2 line-clamp-1">{item.title}</h3>
                <p className="text-white/40 text-sm mb-4 line-clamp-2">{item.content || 'Listen to this beautiful audio track...'}</p>
                
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  {item.is_preset ? (
                    <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 rounded-md">
                      Pre-set
                    </span>
                  ) : (
                    <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 bg-white/5 text-white/50 border border-white/10 rounded-md">
                      Community
                    </span>
                  )}
                  {item.tags?.slice(1, 3).map((tg, i) => (
                      <span key={i} className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 bg-white/5 rounded-md text-white/50 border border-white/5">
                        {tg}
                      </span>
                  ))}
                </div>

                <div className="flex items-center justify-between mt-auto border-t border-white/5 pt-4">
                  <div className="flex items-center gap-2 text-sm text-white/60">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-accent/50 to-purple-500/50 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
                      {item.author_name ? item.author_name[0].toUpperCase() : 'A'}
                    </div>
                    <span className="truncate max-w-[120px] font-medium">
                      {item.author_name}
                    </span>
                  </div>
                  <button 
                    onClick={(e) => handleLike(e, item)}
                    className={`flex items-center gap-1.5 transition-colors text-sm font-medium ${item.liked_by?.includes(user?.uid) ? 'text-accent' : 'text-white/40 hover:text-accent'}`}
                  >
                    <Heart className={`w-4 h-4 transition-all ${item.liked_by?.includes(user?.uid) ? 'fill-accent text-accent scale-110' : ''}`} />
                    <span>{item.likes_count || 0}</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="glass-panel p-16 text-center rounded-[3rem] border border-white/5 text-white/40 max-w-2xl mx-auto">
             <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-30" />
             <h3 className="text-xl font-bold text-white/60 mb-2">No Content Found</h3>
             <p>It looks like there is no public content for this category yet. Be the first to generate and share one!</p>
          </div>
        )}
      </div>

      {/* Story Modal Overlay */}
      <AnimatePresence>
        {activeStory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={() => setActiveStory(null)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#141124] border border-white/10 rounded-3xl p-6 md:p-10 relative shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <button onClick={() => setActiveStory(null)} className="absolute top-6 right-6 text-white/50 hover:text-white">✕</button>
              
              <div className="flex items-center gap-3 mb-6">
                <h2 className="text-3xl font-display font-bold text-white pr-8">{activeStory.title}</h2>
                {activeStory.is_preset && (
                  <span className="px-3 py-1 bg-yellow-500/20 text-yellow-500 text-xs font-bold rounded-full border border-yellow-500/30 uppercase tracking-wider">Pre-set Expert</span>
                )}
              </div>
              
              <div className="mb-8">
                  <ModernAudioPlayer src={activeStory.audio_url} title={activeStory.title} autoPlay={true} />
              </div>
              
              <div className="prose prose-invert max-w-none text-white/80 leading-loose text-lg font-serif">
                  {activeStory.content ? activeStory.content.split('\n').map((paragraph, i) => (
                    paragraph.trim() && <p key={i}>{paragraph}</p>
                  )) : (
                    <p className="text-center text-white/30 italic mt-10">No description available for this audio file.</p>
                  )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
