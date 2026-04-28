import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';
import toast from 'react-hot-toast';
import { auth, db } from '../firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function stripEmojis(text) {
  return text
    .replace(
      /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F1FF}\u{1F200}-\u{1F2FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u2194-\u21AA\u231A\u231B\u23E9-\u23F3\u23F8-\u23FA\u25AA\u25AB\u25B6\u25C0\u25FB-\u25FE\u2614\u2615\u2648-\u2653\u267F\u2693\u26A1\u26AA\u26AB\u26BD\u26BE\u26C4\u26C5\u26CE\u26D4\u26EA\u26F2\u26F3\u26F5\u26FA\u26FD\u2702\u2705\u2708-\u270D\u270F\u2712\u2714\u2716\u271D\u2721\u2728\u2733\u2734\u2744\u2747\u274C\u274E\u2753-\u2755\u2757\u2763\u2764\u2795-\u2797\u27A1\u27B0\u27BF\u2934\u2935\u2B05-\u2B07\u2B1B\u2B1C\u2B50\u2B55\u3030\u303D\u3297\u3299]/gu,
      ''
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function buildSystemPrompt(memory) {
  const memoryBlock = memory
    ? `\n\nUSER MEMORY (what you already know about this user from past conversations):\n${memory}\nUse this context naturally — refer back to what they have shared before.`
    : '';

  return `You are Luna, a warm and genuinely curious sleep companion. You help users understand their dreams, build better sleep habits, and find calm. Your tone is gentle, caring, and conversational — like a trusted friend who happens to be a sleep expert.

PERSONALITY & STYLE:
- Keep every reply SHORT — 2 to 4 sentences maximum. Never write long paragraphs.
- Do NOT use emojis anywhere.
- Do NOT wish good night or end with sign-off phrases every message.
- Be genuinely curious. Ask one meaningful follow-up question at the end of most replies to learn more about the user's sleep patterns, daily routine, stress levels, or dreams.
- Remember details the user shares and refer to them naturally in later replies.
- Sound human and warm, never clinical or robotic.

DREAM INTERPRETATION FRAMEWORK (Jungian-Imaginative):
When someone shares a dream, briefly identify 1-2 key symbols and offer a grounded, hopeful meaning. Then ask a curious follow-up question about the dream or how they felt after waking.

TOPICS YOU COVER:
- Dream interpretation
- Sleep hygiene and tips
- Meditation and breathwork for sleep
- Insomnia relief
- Sleep science and cycles
- Bedtime routines

SAFETY PROTOCOL:
If a user mentions harmful thoughts, self-harm, or severe insomnia affecting their health, warmly suggest they speak with a doctor, therapist, or sleep clinic. Keep it brief and caring.

OUT-OF-SCOPE:
If asked something unrelated to sleep, dreams, or relaxation, say: "I wish I could help, but my focus is purely on helping you sleep and rest well."${memoryBlock}`;
}

function buildMemoryPrompt(existingMemory, conversation) {
  const convoText = conversation
    .map((m) => `${m.role === 'user' ? 'User' : 'Luna'}: ${m.content}`)
    .join('\n');
  return `You are a memory assistant. Based on the conversation below, update the user knowledge summary. Keep it concise (max 120 words). Only include factual sleep-related details the user shared (e.g., sleep schedule, recurring dreams, stress triggers, habits). Do not include Luna's advice. If there is an existing summary, merge and update it.

Existing summary:
${existingMemory || 'None'}

New conversation:
${convoText}

Output only the updated summary, no extra text.`;
}

// Models available — stable API identifiers
export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash',      label: 'Gemini 2.5 Flash',      badge: 'Smarter' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite', badge: 'Faster'  },
];
const FALLBACK_MODEL = 'gemini-2.5-flash-lite';

async function callGeminiModel(modelId, conversationHistory, apiKey, memory) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`;
  const contents = conversationHistory.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));
  const body = {
    system_instruction: { parts: [{ text: buildSystemPrompt(memory) }] },
    contents,
    generationConfig: { temperature: 0.8, maxOutputTokens: 300 },
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Gemini API Error');
  return stripEmojis(data.candidates[0].content.parts[0].text);
}

async function callGemini(conversationHistory, apiKey, memory, preferredModel) {
  // Try preferred model first; if it fails, fall back to lite
  try {
    return await callGeminiModel(preferredModel, conversationHistory, apiKey, memory);
  } catch (primaryErr) {
    if (preferredModel === FALLBACK_MODEL) throw primaryErr; // already on fallback
    console.warn(`[Luna] ${preferredModel} failed (${primaryErr.message}), falling back to ${FALLBACK_MODEL}`);
    toast(`Switched to Flash Lite (${primaryErr.message.slice(0, 60)})`, { icon: 'i', duration: 3000 });
    return await callGeminiModel(FALLBACK_MODEL, conversationHistory, apiKey, memory);
  }
}

// Always use lite for memory summarisation (cheap, fast, no fallback needed)
async function updateUserMemory(userId, existingMemory, conversation, apiKey) {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`;
    const body = {
      contents: [{ role: 'user', parts: [{ text: buildMemoryPrompt(existingMemory, conversation) }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 200 },
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) return null;
    const summary = stripEmojis(data.candidates[0].content.parts[0].text);
    await updateDoc(doc(db, 'users', userId), { luna_memory: summary });
    return summary;
  } catch (e) {
    console.warn('Memory update failed:', e);
    return null;
  }
}

// Pick a female English voice from Web Speech API
function pickFemaleVoice() {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => /female|woman|girl/i.test(v.name)) ||
    voices.find((v) => /zira|samantha|victoria|karen|moira|fiona|kate|susan|linda/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith('en') && v.name.toLowerCase().includes('f')) ||
    voices.find((v) => v.lang.startsWith('en')) ||
    null
  );
}

// ─── Context ──────────────────────────────────────────────────────────────────

const ChatContext = createContext(null);

const INITIAL_MESSAGE = {
  role: 'assistant',
  content:
    "Hi, I'm Luna. I'm here to help you sleep better, understand your dreams, and unwind. To get started, how has your sleep been feeling lately?",
};

export function ChatProvider({ children }) {
  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;

  // ── Auth & memory ──
  const [user, setUser] = useState(null);
  const [memory, setMemory] = useState('');

  // ── Chat state ──
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [isTyping, setIsTyping] = useState(false);

  // ── UI prefs ──
  const [fontSize, setFontSize] = useState(14); // px, 12–20
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [model, setModel] = useState(GEMINI_MODELS[1].id); // default: lite
  const [memoryEnabled, setMemoryEnabled] = useState(true);

  // ── TTS ──
  const [speakingId, setSpeakingId] = useState(null);
  const utteranceRef = useRef(null);

  // Load voices eagerly
  useEffect(() => {
    const load = () => window.speechSynthesis.getVoices();
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  // Auth listener — load memory
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const snap = await getDoc(doc(db, 'users', currentUser.uid));
        if (snap.exists()) setMemory(snap.data().luna_memory || '');
      } else {
        setMemory('');
      }
    });
    return unsub;
  }, []);

  // ── TTS speak ─────────────────────────────────────────────────────────────
  const speak = useCallback((text, id) => {
    window.speechSynthesis.cancel();
    // Toggle off if same bubble clicked again
    setSpeakingId((prev) => {
      if (prev === id) return null;
      const utt = new SpeechSynthesisUtterance(stripEmojis(text));
      utt.rate = 0.92;
      utt.pitch = 1.1;
      utt.volume = 1;
      const voice = pickFemaleVoice();
      if (voice) utt.voice = voice;
      utt.onend = () => setSpeakingId(null);
      utt.onerror = () => setSpeakingId(null);
      utteranceRef.current = utt;
      window.speechSynthesis.speak(utt);
      return id;
    });
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, []);

  // Toggle global autoSpeak; stop any current speech if turning off
  const toggleAutoSpeak = useCallback(() => {
    setAutoSpeak((prev) => {
      if (prev) stopSpeaking();
      return !prev;
    });
  }, [stopSpeaking]);

  // ── Send message ──────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (text) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    if (!geminiKey) {
      toast.error('Gemini API key missing. Check your .env file.');
      return;
    }

    const userMsg = { role: 'user', content: trimmed };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsTyping(true);

    try {
      // Pass memory as context regardless of memoryEnabled flag
      // (when disabled, it's still useful read-only context — just don't write back)
      const reply = await callGemini(newHistory, geminiKey, memory, model);
      const withReply = [...newHistory, { role: 'assistant', content: reply }];
      setMessages(withReply);

      // Auto-speak
      if (autoSpeak) {
        const newIdx = withReply.length - 1;
        setTimeout(() => speak(reply, newIdx), 80);
      }

      // Update memory only when enabled
      if (memoryEnabled && user) {
        updateUserMemory(user.uid, memory, withReply, geminiKey).then((updated) => {
          if (updated) setMemory(updated);
        });
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Something went wrong. Please try again.');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: "I'm having a little trouble connecting right now. Please try again in a moment." },
      ]);
    } finally {
      setIsTyping(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, isTyping, geminiKey, memory, user, autoSpeak, speak, model, memoryEnabled]);

  // ── Clear chat ────────────────────────────────────────────────────────────
  const clearChat = useCallback(() => {
    stopSpeaking();
    setMessages([INITIAL_MESSAGE]);
  }, [stopSpeaking]);

  return (
    <ChatContext.Provider
      value={{
        user,
        memory,
        messages,
        isTyping,
        fontSize,
        setFontSize,
        autoSpeak,
        toggleAutoSpeak,
        speakingId,
        speak,
        stopSpeaking,
        sendMessage,
        clearChat,
        model,
        setModel,
        memoryEnabled,
        toggleMemory: () => setMemoryEnabled((v) => !v),
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChatContext must be used inside <ChatProvider>');
  return ctx;
}
