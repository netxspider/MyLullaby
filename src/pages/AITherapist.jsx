import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Brain, Shield, Loader2, Phone, X, Video, Crown, PhoneOff, CheckCircle, Clock, Calendar } from 'lucide-react';
import { auth, db } from '../firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { getAvailableTherapists, createTherapySession, endTherapySession } from '../services/tavus';
import { createSessionRecord, updateSessionRecord, getUserSessionHistory, endSession, formatSessionDate, formatSessionDuration } from '../services/sessionHistory';

export default function AITherapist() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [therapists, setTherapists] = useState([]);
  const [selectedTherapist, setSelectedTherapist] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [therapistsLoading, setTherapistsLoading] = useState(true);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [sessionUrl, setSessionUrl] = useState(null);

  const [selectedLanguage, setSelectedLanguage] = useState('english');
  const [sessionRecordId, setSessionRecordId] = useState(null);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (user) {
      getUserSessionHistory(user.uid).then(records => {
         setHistory(records);
      }).catch(console.error);
    }
  }, [user, sessionUrl]);
  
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
      // Only mark page ready once both auth AND therapists have settled
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    async function loadTherapists() {
      // Do not load therapists for unauthenticated or free users
      if (!userData || userData.plan === 'free') {
        setTherapistsLoading(false);
        return;
      }

      setTherapistsLoading(true);
      try {
        const result = await getAvailableTherapists();
        const list = result?.therapists || [];
        setTherapists(list);
        if (list.length > 0) setSelectedTherapist(list[0]);
      } catch (err) {
        console.error('Failed to load therapists:', err);
      } finally {
        setTherapistsLoading(false);
      }
    }
    loadTherapists();
  }, [userData]);

  const handleStartSession = async () => {
    if (!user) return alert("Please sign in first.");
    if (!userData || (userData.credits !== undefined && userData.credits <= 0)) {
      return alert("You have no therapy credits left.");
    }
    if (!selectedTherapist) return;
    
    setIsStartingSession(true);
    try {
      const sessionName = `Therapy with ${selectedTherapist.name}`;
      const session = await createTherapySession(
        user.uid,
        selectedTherapist.replica_id,
        sessionName,
        { language: selectedLanguage }
      );
      
      const recordId = await createSessionRecord({
        userId: user.uid,
        conversationId: session.conversation_id,
        therapistName: selectedTherapist.name,
        therapistId: selectedTherapist.replica_id,
        sessionName: sessionName,
        language: selectedLanguage,
        conversationUrl: session.conversation_url,
      });

      // Deduct credits
      const currentCredits = userData?.credits || 0;
      await updateDoc(doc(db, 'users', user.uid), {
         credits: Math.max(0, currentCredits - 1)
      });
      setUserData(prev => ({...prev, credits: Math.max(0, currentCredits - 1)}));

      setSessionRecordId(recordId);
      setActiveConversationId(session.conversation_id);
      setSessionUrl(session.conversation_url);
    } catch (err) {
      console.error(err);
      alert("Failed to start session. " + err.message);
    }
    setIsStartingSession(false);
  };

  const handleEndSession = async () => {
    if (sessionRecordId && user) {
      try {
        await endSession(user.uid, sessionRecordId);
        if (activeConversationId) {
          try {
            await endTherapySession(activeConversationId);
          } catch(e) {
            console.error("End Tavus error:", e);
          }
        }
      } catch (err) {
        console.error("Failed to end session properly", err);
      }
    }
    setSessionUrl(null);
    setSessionRecordId(null);
    setActiveConversationId(null);
  };

  if (loading) {
    return <div className="h-screen flex items-center justify-center pt-24"><Loader2 className="w-12 h-12 text-accent animate-spin" /></div>;
  }

  // Requirement Overlay if free user
  const needsUpgrade = !userData || userData.plan === 'free';
  
  const languageOptions = userData?.plan === 'deep_sleep' ? [
    { id: 'english', label: 'English' }, { id: 'spanish', label: 'Spanish' }, { id: 'french', label: 'French' }, { id: 'german', label: 'German' }, { id: 'hindi', label: 'Hindi' }, { id: 'italian', label: 'Italian' }, { id: 'portuguese', label: 'Portuguese' }, { id: 'japanese', label: 'Japanese' }, { id: 'korean', label: 'Korean' }, { id: 'chinese', label: 'Chinese' }, { id: 'dutch', label: 'Dutch' }, { id: 'polish', label: 'Polish' }, { id: 'russian', label: 'Russian' }, { id: 'swedish', label: 'Swedish' }, { id: 'turkish', label: 'Turkish' }
  ] : [
    { id: 'english', label: 'English' }, { id: 'hindi', label: 'Hindi' }, { id: 'spanish', label: 'Spanish' }, { id: 'french', label: 'French' }, { id: 'german', label: 'German' }
  ];
  if (sessionUrl) {
    return (
      <div className="fixed inset-0 z-50 bg-[#141124] flex flex-col">
         <div className="p-4 bg-white/5 border-b border-white/10 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="relative">
                <img src={selectedTherapist?.avatar_url} className="w-10 h-10 rounded-full object-cover border-2 border-accent" />
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-[#141124]"></div>
              </div>
              <div>
                 <h3 className="text-white font-bold">{selectedTherapist?.name}</h3>
                 <p className="text-green-400 text-xs">Session active</p>
              </div>
            </div>
            
            <button 
              onClick={handleEndSession}
              className="bg-red-500/20 hover:bg-red-500/40 text-red-500 flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all"
            >
              <PhoneOff className="w-4 h-4" /> End Session
            </button>
         </div>
         <div className="flex-1 bg-black relative">
            <iframe 
               src={sessionUrl}
               className="w-full h-full border-0"
               allow="camera; microphone; fullscreen"
            />
         </div>
      </div>
    );
  }

  return (
    <div className="w-full relative h-[100dvh] overflow-y-auto pt-24 px-6 md:px-12 pb-32 bg-background">
      <div className="absolute top-[20%] left-[-10%] w-[40%] h-[40%] rounded-full bg-accent/10 blur-[120px] mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-[10%] right-[10%] w-[30%] h-[30%] rounded-full bg-purple-500/10 blur-[120px] mix-blend-screen pointer-events-none" />
      
      <div className="max-w-6xl mx-auto relative z-10">
         <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center justify-center p-4 bg-accent/10 rounded-2xl mb-6">
               <Brain className="w-12 h-12 text-accent animate-pulse" />
            </div>
            <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-6">
              AI <span className="bg-gradient-to-r from-accent to-purple-400 bg-clip-text text-transparent">Therapist</span>
            </h1>
            <p className="text-white/60 text-lg md:text-xl">
              Professional psychological and emotional support available 24/7. Our AI therapists are trained to listen, understand, and guide you through stress and anxiety.
            </p>
         </div>

         {needsUpgrade ? (
            <div className="max-w-2xl mx-auto glass-panel p-10 rounded-[3rem] text-center border border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-orange-500/10">
               <Crown className="w-16 h-16 text-amber-500 mx-auto mb-6" />
               <h2 className="text-3xl font-display font-bold text-white mb-4">AITherapist Access Required</h2>
               <p className="text-amber-200/80 text-lg mb-8 leading-relaxed">
                 AITherapist is available for Dreamy Nights and Deep Sleep users only. Upgrade today to unlock face-to-face AI therapy, stress management, and emotional wellness coaching.
               </p>
               <button onClick={() => navigate('/pricing')} className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-lg hover:scale-105 transition-all">
                  Upgrade Plan
               </button>
            </div>
         ) : (
            <div className="grid lg:grid-cols-2 gap-12 items-stretch">
               {/* Left Column: Therapist Selection */}
               <div className="glass-panel p-8 rounded-3xl border border-white/10 flex flex-col">
                  <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                     <Video className="w-6 h-6 text-accent" /> Choose Your Therapist
                  </h3>

                  {therapistsLoading ? (
                    // Skeleton loader — keeps layout stable while fetch is in progress
                    <div className="flex-1 space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 animate-pulse">
                          <div className="w-16 h-16 rounded-full bg-white/10 flex-shrink-0" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 bg-white/10 rounded-full w-3/5" />
                            <div className="h-3 bg-white/5 rounded-full w-4/5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                      {therapists.map(t => (
                         <div
                            key={t.replica_id}
                            onClick={() => setSelectedTherapist(t)}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-4 ${selectedTherapist?.replica_id === t.replica_id ? 'bg-accent/10 border-accent' : 'bg-white/5 border-white/10 hover:border-white/30'}`}
                         >
                            <img src={t.avatar_url} className="w-16 h-16 rounded-full object-cover flex-shrink-0" />
                            <div className="flex-1">
                               <h4 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                                 {t.name}
                                 {selectedTherapist?.replica_id === t.replica_id && <CheckCircle className="w-4 h-4 text-accent" />}
                               </h4>
                               <p className="text-sm text-white/50">{t.description}</p>
                            </div>
                         </div>
                      ))}
                    </div>
                  )}
               </div>

               {/* Right Column: Start Session */}
               <div className="glass-panel p-8 rounded-3xl border border-white/10 flex flex-col items-center text-center">
                  {selectedTherapist ? (
                    <>
                      <div className="relative mb-6">
                        <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-accent shadow-[0_0_30px_rgba(var(--accent),0.3)]">
                           <img src={selectedTherapist.avatar_url} className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 rounded-full border-4 border-[#141124] animate-pulse"></div>
                      </div>
                      
                      <h2 className="text-3xl font-display font-bold text-white mb-2">{selectedTherapist.name}</h2>
                      <p className="text-accent font-medium mb-6">{selectedTherapist.description}</p>
                      
                      <div className="bg-white/5 rounded-2xl p-6 mb-8 text-left w-full">
                         <h4 className="text-sm text-white/40 uppercase tracking-wider font-bold mb-4">What to expect</h4>
                         <ul className="space-y-3">
                            <li className="flex items-center gap-3 text-white/80"><Shield className="w-5 h-5 text-green-400" /> Private & Secure Conversation</li>
                            <li className="flex items-center gap-3 text-white/80"><Brain className="w-5 h-5 text-purple-400" /> Evidence-based techniques</li>
                            <li className="flex items-center gap-3 text-white/80"><CheckCircle className="w-5 h-5 text-accent" /> Multilingual Support</li>
                         </ul>
                      </div>
                        <div className="w-full mb-8 text-left">
                           <label className="text-sm text-white/60 mb-2 block font-bold uppercase tracking-wider">Select Language</label>
                           <select 
                              value={selectedLanguage}
                              onChange={(e) => setSelectedLanguage(e.target.value)}
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 text-white appearance-none outline-none focus:border-accent transition-all cursor-pointer shadow-inner"
                           >
                              {languageOptions.map(lang => (
                                <option key={lang.id} value={lang.id} className="bg-[#141124] text-white py-2">
                                  {lang.label} {userData?.plan !== 'deep_sleep' && lang.id !== 'english' && lang.id !== 'hindi' && lang.id !== 'spanish' && lang.id !== 'french' && lang.id !== 'german' ? ' (Premium)' : ''}
                                </option>
                              ))}
                           </select>
                           <p className="text-xs text-white/40 mt-3 flex items-center gap-1">
                             <Clock className="w-3 h-3" /> Costs 1 therapy credit.
                           </p>
                        </div>
                      <button 
                         onClick={handleStartSession}
                         disabled={isStartingSession}
                         className="w-full bg-gradient-to-r from-accent to-blue-500 text-[#141124] py-5 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 shadow-lg hover:shadow-accent/20 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                         {isStartingSession ? (
                            <><Loader2 className="w-6 h-6 animate-spin" /> Connecting...</>
                         ) : (
                            <><Phone className="w-6 h-6" /> Start Video Session</>
                         )}
                      </button>
                    </>
                  ) : (
                    <div className="py-20 text-white/40">
                       <Brain className="w-16 h-16 mx-auto mb-4 opacity-50" />
                       <p>Select a therapist to begin</p>
                    </div>
                  )}
               </div>
            </div>
         )}

           {/* Session History Log */}
           {!needsUpgrade && history.length > 0 && (
             <div className="mt-20">
               <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                 <Clock className="w-6 h-6 text-accent" /> Session History
               </h3>
               <div className="glass-panel p-6 rounded-3xl border border-white/10 overflow-hidden">
                 <div className="overflow-x-auto">
                   <table className="w-full text-left text-white/80">
                     <thead>
                       <tr className="border-b border-white/10 text-white/40 uppercase tracking-wider text-xs">
                         <th className="pb-4 px-4 font-bold">Date</th>
                         <th className="pb-4 px-4 font-bold">Therapist</th>
                         <th className="pb-4 px-4 font-bold">Language</th>
                         <th className="pb-4 px-4 font-bold">Duration</th>
                         <th className="pb-4 px-4 font-bold">Status</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-white/5">
                       {history.map((record) => (
                         <tr key={record.id} className="hover:bg-white/5 transition-colors">
                           <td className="py-4 px-4">{formatSessionDate(record.startTime)}</td>
                           <td className="py-4 px-4 font-medium text-white">{record.therapistName}</td>
                           <td className="py-4 px-4 capitalize">{record.language}</td>
                           <td className="py-4 px-4">{record.duration || formatSessionDuration(record.startTime, record.endTime)}</td>
                           <td className="py-4 px-4">
                             <span className={`px-3 py-1 rounded-full text-xs font-bold ${record.status === 'completed' ? 'bg-green-500/20 text-green-400' : 'bg-accent/20 text-accent'}`}>
                               {record.status}
                             </span>
                           </td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                 </div>
               </div>
             </div>
           )}
         </div>
      </div>
    );
}

