import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, Moon, RefreshCw, Volume2, VolumeX, Type, BrainCircuit, ChevronDown } from 'lucide-react';
import { useChatContext, GEMINI_MODELS } from '../contexts/ChatContext';

// ─── Typing dots ──────────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-2 h-2 rounded-full bg-accent/70"
          animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

// ─── User avatar ──────────────────────────────────────────────────────────────
function UserAvatar({ user }) {
  if (user?.photoURL) {
    return (
      <img
        src={user.photoURL}
        alt="You"
        referrerPolicy="no-referrer"
        className="w-9 h-9 rounded-2xl object-cover border border-primary/30 shadow-md self-end flex-shrink-0"
      />
    );
  }
  return (
    <div className="flex-shrink-0 w-9 h-9 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-bold text-xs self-end">
      You
    </div>
  );
}

// ─── Chat bubble ──────────────────────────────────────────────────────────────
function ChatBubble({ msg, index, fontSize, user }) {
  const { speak, speakingId } = useChatContext();
  const isUser = msg.role === 'user';
  const isSpeaking = speakingId === index;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Luna avatar */}
      {!isUser && (
        <div className="flex-shrink-0 w-9 h-9 rounded-2xl overflow-hidden border border-accent/30 shadow-lg shadow-accent/10 self-end">
          <img src="/Luna.png" alt="Luna" className="w-full h-full object-cover" />
        </div>
      )}

      {/* Bubble + speaker */}
      <div className={`flex flex-col gap-1 max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          style={{ fontSize: `${fontSize}px` }}
          className={`rounded-3xl px-5 py-3.5 leading-relaxed whitespace-pre-wrap shadow-lg transition-[font-size] duration-150 ${
            isUser
              ? 'bg-gradient-to-br from-primary to-[#ff5555] text-white rounded-tr-sm shadow-primary/20'
              : 'bg-white/8 backdrop-blur-xl border border-white/10 text-white/90 rounded-tl-sm shadow-black/20'
          }`}
        >
          {msg.content}
        </div>

        {/* Per-bubble speaker — Luna only */}
        {!isUser && (
          <button
            onClick={() => speak(msg.content, index)}
            title={isSpeaking ? 'Stop' : 'Listen'}
            className={`self-end flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all duration-200 border ${
              isSpeaking
                ? 'bg-accent/15 border-accent/40 text-accent'
                : 'bg-white/5 border-white/10 text-white/30 hover:text-white/55 hover:bg-white/10 hover:border-white/20'
            }`}
          >
            {isSpeaking ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            <span>{isSpeaking ? 'Speaking' : 'Listen'}</span>
          </button>
        )}
      </div>

      {/* User avatar */}
      {isUser && <UserAvatar user={user} />}
    </motion.div>
  );
}

// ─── Suggestions ─────────────────────────────────────────────────────────────
const SUGGESTIONS = [
  'I had a strange dream last night',
  'How can I fall asleep faster?',
  'Guide me through a sleep meditation',
  'Why do I keep having the same dream?',
  'What is the ideal sleep schedule?',
  'I struggle with racing thoughts at bedtime',
];

// ─── Font size slider popover ─────────────────────────────────────────────────
function FontSlider({ fontSize, setFontSize }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        title="Adjust font size"
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${
          open
            ? 'bg-white/10 border-white/20 text-white/80'
            : 'bg-white/5 border-white/10 text-white/45 hover:text-white/70 hover:bg-white/8'
        }`}
      >
        <Type className="w-3 h-3" />
        <span className="hidden sm:inline">{fontSize}px</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-full mt-2 w-48 bg-[#1a172c]/95 backdrop-blur-xl border border-white/15 rounded-2xl p-4 shadow-2xl z-50"
          >
            <p className="text-[10px] text-white/40 font-semibold uppercase tracking-widest mb-3">
              Chat Font Size
            </p>
            <input
              type="range"
              min={12}
              max={20}
              step={1}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-accent bg-white/10"
            />
            <div className="flex justify-between mt-2 text-[10px] text-white/30">
              <span>A</span>
              <span className="text-white/55 font-semibold">{fontSize}px</span>
              <span className="text-base leading-none">A</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AIChatbot() {
  const {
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
    sendMessage,
    clearChat,
    model,
    setModel,
    memoryEnabled,
    toggleMemory,
  } = useChatContext();

  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [input]);

  const handleSend = () => {
    if (!input.trim() || isTyping) return;
    sendMessage(input);
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (text) => {
    sendMessage(text);
  };

  const showSuggestions = messages.length <= 1 && !isTyping;

  return (
    <div className="w-full h-screen flex flex-col bg-background relative overflow-hidden">
      {/* Ambient glows */}
      <div className="fixed top-[5%] right-[5%] w-[35%] h-[35%] rounded-full bg-accent/8 blur-[100px] mix-blend-screen pointer-events-none z-0" />
      <div className="fixed bottom-[10%] left-[5%] w-[30%] h-[30%] rounded-full bg-primary/8 blur-[100px] mix-blend-screen pointer-events-none z-0" />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50%] h-[50%] rounded-full bg-[#6c63ff]/5 blur-[140px] pointer-events-none z-0" />

      {/* ── Header ── */}
      <div className="flex-shrink-0 flex items-center justify-between px-5 md:px-8 py-3.5 bg-background/80 backdrop-blur-xl border-b border-white/8 z-20">
        {/* Left: Luna identity */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-2xl overflow-hidden border-2 border-accent/40 shadow-lg shadow-accent/20">
              <img src="/Luna.png" alt="Luna" className="w-full h-full object-cover" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-background" />
          </div>
          <div>
            <h1 className="text-base font-display font-bold text-white leading-tight">Luna</h1>
            <p className="text-[11px] text-white/40 font-medium">Sleep Companion · Dream Guide</p>
          </div>
        </div>

        {/* Right: controls */}
        <div className="flex items-center gap-2">
          {/* Model selector */}
          <div className="hidden md:flex items-center">
            <div className="relative group">
              <button
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 border border-white/10 hover:bg-white/8 rounded-full text-[11px] text-white/55 font-medium transition-all"
                title="Switch Gemini model"
              >
                <Sparkles className="w-3 h-3 text-accent" />
                <span>{GEMINI_MODELS.find(m => m.id === model)?.label ?? model}</span>
                <ChevronDown className="w-2.5 h-2.5 opacity-50" />
              </button>
              {/* Dropdown */}
              <div className="absolute right-0 top-full mt-1.5 w-52 bg-[#1a172c]/98 backdrop-blur-xl border border-white/12 rounded-2xl py-1.5 shadow-2xl z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150">
                {GEMINI_MODELS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setModel(m.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium transition-colors ${
                      model === m.id
                        ? 'text-accent bg-accent/10'
                        : 'text-white/60 hover:text-white/90 hover:bg-white/5'
                    }`}
                  >
                    <span>{m.label}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                      m.badge === 'Smarter' ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'
                    }`}>{m.badge}</span>
                  </button>
                ))}
                <div className="mx-3 mt-1 pt-1.5 border-t border-white/8 text-[9px] text-white/25 pb-0.5">
                  Auto-fallback to Flash Lite on errors
                </div>
              </div>
            </div>
          </div>

          {/* Memory toggle */}
          {user && (
            <button
              onClick={toggleMemory}
              title={memoryEnabled ? 'Memory on — Luna learns from your chats. Click to disable.' : 'Memory off — Luna reads past context but does not save new learnings.'}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-medium transition-all duration-200 ${
                memoryEnabled
                  ? 'bg-primary/15 border-primary/35 text-primary/80'
                  : 'bg-white/5 border-white/10 text-white/35 hover:text-white/60'
              }`}
            >
              <BrainCircuit className="w-3 h-3" />
              <span>{memoryEnabled ? 'Memory on' : 'Memory off'}</span>
            </button>
          )}

          {/* Font size slider */}
          <FontSlider fontSize={fontSize} setFontSize={setFontSize} />

          {/* Global auto-speak toggle */}
          <button
            onClick={toggleAutoSpeak}
            title={autoSpeak ? 'Auto-speak on — click to turn off' : 'Turn on auto-speak'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-all duration-200 ${
              autoSpeak
                ? 'bg-accent/20 border-accent/50 text-accent shadow-sm shadow-accent/20'
                : 'bg-white/5 border-white/10 text-white/40 hover:text-white/65 hover:bg-white/8'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{autoSpeak ? 'Speaker on' : 'Speaker off'}</span>
          </button>

          {/* Clear / refresh */}
          <button
            onClick={clearChat}
            title="New conversation"
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white/70 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 md:px-10 lg:px-20 xl:px-36 py-7 z-10 space-y-5">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <ChatBubble
              key={i}
              msg={msg}
              index={i}
              fontSize={fontSize}
              user={user}
            />
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>
          {isTyping && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex gap-3"
            >
              <div className="flex-shrink-0 w-9 h-9 rounded-2xl overflow-hidden border border-accent/30">
                <img src="/Luna.png" alt="Luna" className="w-full h-full object-cover" />
              </div>
              <div className="bg-white/8 backdrop-blur-xl border border-white/10 rounded-3xl rounded-tl-sm shadow-lg">
                <TypingDots />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* ── Input area ── */}
      <div className="flex-shrink-0 px-4 md:px-10 lg:px-20 xl:px-36 pb-4 pt-2 bg-background/80 backdrop-blur-xl border-t border-white/8 z-20">

        {/* Suggestion chips */}
        <AnimatePresence>
          {showSuggestions && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex flex-wrap gap-2 mb-3 mt-1"
            >
              {SUGGESTIONS.map((text, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => handleSuggestion(text)}
                  className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-accent/25 rounded-full text-xs text-white/55 hover:text-white/80 transition-all duration-200 font-medium"
                >
                  {text}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input row */}
        <div className="flex items-end gap-3">
          <div className="flex-1 flex items-end gap-2 bg-white/5 border border-white/10 focus-within:border-accent/35 focus-within:bg-white/7 rounded-2xl px-4 py-3 transition-all duration-200 shadow-md">
            <Moon className="w-4 h-4 text-accent/45 flex-shrink-0 mb-0.5" />
            <textarea
              ref={textareaRef}
              id="luna-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Share a dream, ask about sleep, or just say hello..."
              rows={1}
              className="flex-1 bg-transparent text-white text-sm placeholder:text-white/22 resize-none outline-none leading-relaxed max-h-[140px] overflow-y-auto"
              style={{ scrollbarWidth: 'none' }}
              disabled={isTyping}
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSend}
            disabled={isTyping || !input.trim()}
            className="w-11 h-11 flex-shrink-0 rounded-2xl bg-gradient-to-br from-accent to-[#38b2a0] text-white flex items-center justify-center shadow-lg shadow-accent/25 disabled:opacity-35 disabled:shadow-none transition-all"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </div>

        {/* Disclaimer */}
        <p className="text-center text-white/20 text-[10px] mt-3 leading-relaxed">
          Luna is an AI and can make mistakes. This is not medical advice. For health concerns, please consult a professional.
        </p>
      </div>
    </div>
  );
}
