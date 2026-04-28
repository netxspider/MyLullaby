import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Music, Moon, Settings, Wand2, Globe, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db, storage } from '../firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, addDoc, serverTimestamp, updateDoc, increment } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import ModernAudioPlayer from '../components/ModernAudioPlayer';

const tabs = [
  { id: 'story', label: 'Bedtime Stories', icon: BookOpen },
  { id: 'lullaby', label: 'Lullabies', icon: Music },
  { id: 'subliminal', label: 'Sleep Subliminals (Coming Soon)', icon: Moon, disabled: true },
];

export default function AIGenerator() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState('story');

  // Customization State
  const [language, setLanguage] = useState('English');
  const [voiceGender, setVoiceGender] = useState('Female');
  const [ageGroup, setAgeGroup] = useState('Child (4-8)');
  const [theme, setTheme] = useState('Space Adventure');
  const [length, setLength] = useState('Short (3 mins)');
  const [details, setDetails] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [result, setResult] = useState(() => {
    try {
      const saved = localStorage.getItem('mylullaby_generated_result');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (result) {
      localStorage.setItem('mylullaby_generated_result', JSON.stringify(result));
    } else {
      localStorage.removeItem('mylullaby_generated_result');
    }
  }, [result]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserData(docSnap.data());
        }
      } else {
        setUserData(null);
      }
    });
    return unsub;
  }, []);

  const handleGenerate = async () => {
    if (!user) return toast.error('Please sign in to generate stories.');
    if (userData && userData.total_story_tokens <= 0) {
      return toast.error('You have run out of story tokens! Please upgrade your plan or wait until they refresh.', { duration: 4000 });
    }

    // Fallbacks or env access
    const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;
    const gcpKey = import.meta.env.VITE_GCP_TTS_API_KEY;

    if (!geminiKey || !gcpKey) {
      toast.error('API Keys are missing! Check .env file.', { duration: 4000 });
      return;
    }

    setIsGenerating(true);
    setResult(null);

    try {
      // 1. Generate Story with Gemini
      setLoadingText('Writing your magical story...');
      const prompt = `Write a ${length} ${activeTab === 'story' ? 'bedtime story' : 'lullaby lyrics'} about ${theme} for a ${ageGroup} in ${language}. Additional details: ${details}. Make it extremely calming, relaxing, and formatted clearly with paragraphs to be read aloud for sleep perfectly. You must response ONLY in raw JSON with exactly two top-level string properties: "title" (the creative title) and "content" (the full story text with \\n for line breaks). Do not format inside markdown blocks.`;

      const genRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const genData = await genRes.json();

      if (!genRes.ok) throw new Error(genData.error?.message || 'Gemini API Error');

      let rawText = genData.candidates[0].content.parts[0].text;

      // Clean markdown wrapping if present
      rawText = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();

      const storyObj = JSON.parse(rawText);
      if (!storyObj.title || !storyObj.content) throw new Error('Invalid generation format');

      // 2. Generate Audio via GCP TTS
      setLoadingText('Narrating the story with Google TTS...');

      const isFemale = voiceGender === 'Female';
      let languageCode = 'en-US';
      let voiceName = isFemale ? 'en-US-Neural2-F' : 'en-US-Neural2-D';

      const langLower = language.toLowerCase();
      if (langLower === 'spanish') { languageCode = 'es-ES'; voiceName = isFemale ? 'es-ES-Neural2-A' : 'es-ES-Neural2-B'; }
      if (langLower === 'hindi') { languageCode = 'hi-IN'; voiceName = isFemale ? 'hi-IN-Neural2-A' : 'hi-IN-Neural2-B'; }
      if (langLower === 'french') { languageCode = 'fr-FR'; voiceName = isFemale ? 'fr-FR-Neural2-A' : 'fr-FR-Neural2-B'; }
      if (langLower === 'german') { languageCode = 'de-DE'; voiceName = isFemale ? 'de-DE-Neural2-A' : 'de-DE-Neural2-B'; }
      if (langLower === 'italian') { languageCode = 'it-IT'; voiceName = isFemale ? 'it-IT-Neural2-A' : 'it-IT-Neural2-C'; }
      if (langLower === 'japanese') { languageCode = 'ja-JP'; voiceName = isFemale ? 'ja-JP-Neural2-B' : 'ja-JP-Neural2-C'; }
      if (langLower === 'portuguese') { languageCode = 'pt-BR'; voiceName = isFemale ? 'pt-BR-Neural2-A' : 'pt-BR-Neural2-B'; }

      const ttsRes = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${gcpKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text: storyObj.content },
          voice: { languageCode, name: voiceName },
          audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9, volumeGainDb: 2.0 }
        })
      });
      const ttsData = await ttsRes.json();

      if (!ttsRes.ok) throw new Error(ttsData.error?.message || 'Google Cloud TTS Error');

      const audioBase64 = ttsData.audioContent;

      // 3. Upload Audio to Firebase Storage
      setLoadingText('Saving your bedtime magic to Firebase Storage...');
      const fileName = `audio/${user.uid}_${Date.now()}.mp3`;
      const audioRef = ref(storage, fileName);
      await uploadString(audioRef, audioBase64, 'base64', { contentType: 'audio/mp3' });
      const audioUrl = await getDownloadURL(audioRef);

      // 4. Save metadata to Firestore 'stories' collection
      setLoadingText('Finalizing your library...');
      const docRef = await addDoc(collection(db, 'stories'), {
        creator_id: user.uid,
        title: storyObj.title,
        content: storyObj.content,
        audio_url: audioUrl,
        is_public: isPublic,
        created_at: serverTimestamp(),
        likes_count: 0,
        tags: [activeTab, theme, ageGroup, language].filter(Boolean)
      });

      // 5. Decrement user tokens
      if (user.uid) {
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
          total_story_tokens: increment(-1)
        });
        setUserData(prev => prev ? { ...prev, total_story_tokens: Math.max(0, prev.total_story_tokens - 1) } : prev);
      }

      setResult({
        story_id: docRef.id,
        title: storyObj.title,
        content: storyObj.content,
        audio_url: audioUrl,
      });

      toast.success('Your AI creation is ready! ✨');
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Something went wrong while generating!');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="w-full relative overflow-y-auto h-screen pb-32 pt-24 px-6 md:px-12 bg-background">
      {/* Background glow */}
      <div className="fixed top-[10%] right-[10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px] mix-blend-screen pointer-events-none z-0" />

      <div className="max-w-6xl mx-auto relative z-10">
        <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-2">Create Bedtime Magic</h1>
        <p className="text-white/60 text-lg mb-10 max-w-2xl">Use AI to generate custom, calming bedtime stories and soothing narrations instantly.</p>

        {/* Tabs */}
        <div className="flex flex-wrap gap-4 mb-8">
          {tabs.map(tab => (
            <button
              key={tab.id}
              disabled={tab.disabled}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 rounded-full font-bold flex items-center gap-2 transition-all ${tab.disabled ? 'opacity-40 cursor-not-allowed bg-white/5 border border-white/5' :
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-primary to-accent text-[#141124] shadow-lg shadow-primary/20 scale-105'
                  : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-6 gap-8 items-start">

          {/* Customization Column */}
          <div className="lg:col-span-3 space-y-6 bg-white/5 border border-white/10 p-6 sm:p-8 rounded-3xl backdrop-blur-xl shadow-xl shadow-black/20">
            <h3 className="text-xl font-display font-bold flex items-center gap-2 text-white/90 mb-6"><Settings className="w-5 h-5 text-accent" /> Customize Magic</h3>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-white/70">Language</label>
              <select value={language} onChange={e => setLanguage(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent appearance-none">
                <option>English</option>
                {(userData?.plan === 'dreamy_nights' || userData?.plan === 'deep_sleep') && (
                  <>
                    <option>Spanish</option>
                    <option>French</option>
                    <option>Hindi</option>
                    <option>German</option>
                  </>
                )}
                {userData?.plan === 'deep_sleep' && (
                  <>
                    <option>Italian</option>
                    <option>Japanese</option>
                    <option>Portuguese</option>
                  </>
                )}
              </select>
              {(!userData || userData.plan === 'free' || !userData.plan) && (
                <p className="text-xs text-accent mt-1">Upgrade to unlock more languages!</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-white/70">Narrator Voice</label>
              <select value={voiceGender} onChange={e => setVoiceGender(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent appearance-none">
                <option>Female</option>
                <option>Male</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-white/70">Age Group</label>
              <select value={ageGroup} onChange={e => setAgeGroup(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent appearance-none">
                <option>Toddler (1-3)</option><option>Child (4-8)</option><option>Teen (9-14)</option><option>Adult (15+)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-white/70">Theme</label>
              <select value={theme} onChange={e => setTheme(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent appearance-none">
                <option>Space Adventure</option><option>Magical Forest</option><option>Deep Ocean</option><option>Cozy Cabin</option><option>Soothing Rain</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-white/70">Length</label>
              <select value={length} onChange={e => setLength(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent appearance-none">
                <option>Short (3 mins)</option><option>Medium (5 mins)</option><option>Long (10 mins)</option>
              </select>
            </div>

            <div className="space-y-2 pt-2">
              <label className="text-sm font-semibold text-white/70">Visibility in Global Library</label>
              <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-white/10">
                <button onClick={() => setIsPublic(true)} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all ${isPublic ? 'bg-white/15 text-white shadow-sm' : 'text-white/40 hover:text-white/60'}`}>
                  <Globe className="w-4 h-4" /> Public
                </button>
                <button onClick={() => setIsPublic(false)} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all ${!isPublic ? 'bg-white/15 text-white shadow-sm' : 'text-white/40 hover:text-white/60'}`}>
                  <Lock className="w-4 h-4" /> Private
                </button>
              </div>
            </div>
          </div>

          {/* Generator & Results Column */}
          <div className="lg:col-span-3 space-y-6">

            {/* Action Box */}
            <div className="bg-white/5 border border-white/10 p-6 sm:p-8 rounded-3xl backdrop-blur-xl shadow-xl shadow-black/20">
              <label className="text-sm font-semibold text-white/70 mb-3 block">Additional Details (Optional Prompt)</label>
              <textarea
                value={details} onChange={e => setDetails(e.target.value)}
                placeholder="E.g., Include a friendly red dragon named Pip who loves counting stars..."
                className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 h-32 resize-none transition-all placeholder:text-white/20"
              />

              <div className="flex gap-4">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="flex-1 mt-6 py-5 rounded-2xl font-bold bg-primary hover:bg-[#ff5555] text-white text-lg transition-all flex items-center justify-center gap-3 shadow-[0_0_40px_rgba(255,107,107,0.3)] disabled:opacity-60 disabled:shadow-none"
                >
                  {isGenerating ? (
                    <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {loadingText}</>
                  ) : (
                    <><Wand2 className="w-6 h-6" /> Generate My Story</>
                  )}
                </button>
                {result && !isGenerating && (
                  <button
                    onClick={() => setResult(null)}
                    title="Clear current story to generate a new one"
                    className="mt-6 py-5 px-8 rounded-2xl font-bold bg-white/10 hover:bg-white/20 text-white text-lg transition-all flex items-center justify-center border border-white/5"
                  >
                    Clear
                  </button>
                )}
              </div>

            </div>

            {/* Results Section */}
            <AnimatePresence>
              {result && !isGenerating && (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="bg-[#1a172c] border border-primary/30 p-8 sm:p-12 rounded-3xl relative overflow-hidden shadow-2xl"
                >
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary via-accent to-blue-400" />

                  <div className="text-center mb-10">
                    <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-2 leading-tight">{result.title}</h2>
                    <span className="inline-block px-3 py-1 bg-white/5 rounded-full text-xs font-semibold text-white/50 uppercase tracking-widest border border-white/5">AI Generated</span>
                  </div>

                  <div className="mb-12">
                    <ModernAudioPlayer src={result.audio_url} title={result.title} autoPlay={true} />
                  </div>

                  {/* Story Text */}
                  <div className="prose prose-invert max-w-none text-white/80 leading-loose text-lg font-serif space-y-6">
                    {result.content.split('\n').map((paragraph, i) => (
                      paragraph.trim() && <p key={i} className="first-letter:text-5xl first-letter:font-bold first-letter:text-primary first-letter:mr-1 first-letter:float-left">{paragraph}</p>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>
      </div>
    </div>
  );
}
