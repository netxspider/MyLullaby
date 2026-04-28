import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ScrollText, Shield, Mail, MessageSquare, X, Send,
  ChevronRight, FileText, Lock, AlertCircle, Users,
  CreditCard, RefreshCw, Globe, CheckCircle,
} from 'lucide-react';
import { auth, db } from '../firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

// ─── Contact Support Modal ─────────────────────────────────────────────────────
function ContactModal({ onClose }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // Auto-fill from Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        setForm((f) => ({
          ...f,
          name: user.displayName || '',
          email: user.email || '',
        }));
      }
    });
    return unsub;
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.subject.trim() || !form.message.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    setSending(true);
    try {
      await addDoc(collection(db, 'feedbacks'), {
        uid: currentUser?.uid || null,
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        createdAt: serverTimestamp(),
      });
      setSent(true);
    } catch (err) {
      console.error('Feedback submission error:', err);
      setError('Failed to send your message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 24 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="w-full max-w-lg bg-[#1a172c] border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-8 py-6 border-b border-white/8 bg-gradient-to-r from-accent/10 to-transparent">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-accent/20 flex items-center justify-center">
                <Mail className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h2 className="text-lg font-display font-bold text-white">Contact Support</h2>
                <p className="text-xs text-white/40">We typically respond within 24 hours</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-white/40 hover:text-white/70 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="px-8 py-7">
            {sent ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-8"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="w-8 h-8 text-emerald-400" />
                </div>
                <h3 className="text-xl font-display font-bold text-white mb-2">Message sent!</h3>
                <p className="text-white/50 text-sm mb-6">
                  Thanks, <span className="text-white/80 font-medium">{form.name}</span>. Our team will get back to you soon.
                </p>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 bg-white/8 hover:bg-white/12 border border-white/10 text-white/70 rounded-xl text-sm font-medium transition-all"
                >
                  Close
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Name + Subject row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-white/50 uppercase tracking-wider">
                      Your Name {currentUser?.displayName && (
                        <span className="text-accent/60 font-normal normal-case tracking-normal">(auto-filled)</span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Jane Doe"
                      required
                      className="w-full bg-white/5 border border-white/10 focus:border-accent/50 focus:ring-1 focus:ring-accent/20 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 outline-none transition-all"
                      readOnly={!!currentUser?.displayName}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-white/50 uppercase tracking-wider">
                      Subject <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.subject}
                      onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                      placeholder="Billing, account, bug..."
                      required
                      className="w-full bg-white/5 border border-white/10 focus:border-accent/50 focus:ring-1 focus:ring-accent/20 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Email — auto-filled, still editable */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider flex items-center gap-1.5">
                    Email address
                    {currentUser?.email && (
                      <span className="text-accent/60 font-normal normal-case tracking-normal">(auto-filled)</span>
                    )}
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="w-full bg-white/5 border border-white/10 focus:border-accent/50 focus:ring-1 focus:ring-accent/20 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 outline-none transition-all"
                    readOnly={!!currentUser?.email}
                  />
                </div>

                {/* Message */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider">
                    Message <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    value={form.message}
                    onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                    placeholder="Tell us what's on your mind — the more detail, the faster we can help."
                    required
                    rows={5}
                    className="w-full bg-white/5 border border-white/10 focus:border-accent/50 focus:ring-1 focus:ring-accent/20 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 outline-none resize-none transition-all"
                  />
                </div>

                {error && (
                  <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-accent to-[#38b2a0] text-white font-bold text-sm shadow-lg shadow-accent/20 hover:shadow-accent/30 hover:scale-[1.01] disabled:opacity-50 disabled:scale-100 transition-all"
                >
                  {sending ? (
                    <><RefreshCw className="w-4 h-4 animate-spin" /> Sending…</>
                  ) : (
                    <><Send className="w-4 h-4" /> Send Message</>
                  )}
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Section wrapper ───────────────────────────────────────────────────────────
function Section({ icon: Icon, title, children, accent = 'text-accent', delay = 0 }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.4 }}
      className="glass-panel rounded-3xl border border-white/8 p-8 md:p-10 relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-accent/5 blur-[60px] pointer-events-none" />
      <div className="flex items-center gap-4 mb-6">
        <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
          <Icon className={`w-5 h-5 ${accent}`} />
        </div>
        <h2 className="text-xl md:text-2xl font-display font-bold text-white">{title}</h2>
      </div>
      <div className="text-white/65 text-[15px] leading-relaxed space-y-3">{children}</div>
    </motion.section>
  );
}

function Bullet({ children }) {
  return (
    <li className="flex items-start gap-2.5">
      <ChevronRight className="w-4 h-4 text-accent/60 flex-shrink-0 mt-0.5" />
      <span>{children}</span>
    </li>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function Terms() {
  const [showContact, setShowContact] = useState(false);

  return (
    <div className="w-full min-h-screen bg-background relative overflow-y-auto pb-24">
      {/* Ambient glows */}
      <div className="fixed top-0 left-1/4 w-[40%] h-[35%] rounded-full bg-accent/6 blur-[140px] mix-blend-screen pointer-events-none z-0" />
      <div className="fixed bottom-0 right-0 w-[30%] h-[30%] rounded-full bg-primary/6 blur-[120px] mix-blend-screen pointer-events-none z-0" />

      <div className="max-w-4xl mx-auto px-6 pt-20 md:pt-28 relative z-10">

        {/* ── Hero ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent/15 border border-accent/25 mb-6 shadow-lg shadow-accent/10">
            <ScrollText className="w-8 h-8 text-accent" />
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-bold text-white mb-4 tracking-tight">
            Terms of <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-blue-400">Service</span>
          </h1>
          <p className="text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
            Please read these terms carefully before using MyLullaby. By accessing or using our services, you agree to be bound by these terms.
          </p>
          <div className="flex items-center justify-center gap-2 mt-5 text-xs text-white/30">
            <FileText className="w-3.5 h-3.5" />
            <span>Effective date: April 1, 2026 · Last updated: April 28, 2026</span>
          </div>
        </motion.div>

        {/* ── Sections ── */}
        <div className="space-y-6">

          <Section icon={Users} title="1. Acceptance of Terms" delay={0.05}>
            <p>
              By creating an account or using any part of the MyLullaby platform — including the AI Story Generator, AI Therapist, AI Chatbot (Luna), or Content Library — you confirm that you are at least 13 years of age and agree to these Terms of Service and our Privacy Policy.
            </p>
            <p>
              If you are accessing MyLullaby on behalf of an organisation, you represent that you have the authority to bind that organisation to these terms.
            </p>
          </Section>

          <Section icon={Globe} title="2. Description of Service" accent="text-blue-400" delay={0.08}>
            <p>MyLullaby provides AI-powered tools for sleep wellness, dream interpretation, bedtime story generation, and emotional support, including:</p>
            <ul className="space-y-2 mt-2">
              <Bullet>AI bedtime story and narration generation (powered by Google Gemini and Google Cloud TTS)</Bullet>
              <Bullet>Luna — an AI sleep companion chatbot for dream interpretation and sleep advice</Bullet>
              <Bullet>AI Therapist video sessions (powered by Tavus AI replicas)</Bullet>
              <Bullet>A community Content Library of user-shared sleep audio stories</Bullet>
            </ul>
            <p>Services are provided "as is" and may change or be discontinued at any time.</p>
          </Section>

          <Section icon={Lock} title="3. User Accounts & Security" accent="text-purple-400" delay={0.1}>
            <p>You are responsible for maintaining the confidentiality of your account credentials. You agree to:</p>
            <ul className="space-y-2 mt-2">
              <Bullet>Provide accurate and up-to-date information when registering</Bullet>
              <Bullet>Not share your account with any third party</Bullet>
              <Bullet>Notify us immediately of any unauthorised access or suspected breach</Bullet>
              <Bullet>Accept responsibility for all activity that occurs under your account</Bullet>
            </ul>
            <p>We reserve the right to suspend or terminate accounts that violate these terms without prior notice.</p>
          </Section>

          <Section icon={CreditCard} title="4. Subscriptions & Payments" accent="text-emerald-400" delay={0.12}>
            <p>MyLullaby offers tiered subscription plans. By subscribing, you agree that:</p>
            <ul className="space-y-2 mt-2">
              <Bullet>All payments are processed securely through Razorpay and are non-refundable unless required by applicable law</Bullet>
              <Bullet>Subscriptions auto-renew unless cancelled at least 24 hours before the renewal date</Bullet>
              <Bullet>Story generation tokens and therapy credits are consumed upon use and are non-transferable</Bullet>
              <Bullet>Prices may be updated with 30 days' advance notice to active subscribers</Bullet>
            </ul>
          </Section>

          <Section icon={AlertCircle} title="5. Acceptable Use" accent="text-red-400" delay={0.14}>
            <p>You agree not to use MyLullaby to:</p>
            <ul className="space-y-2 mt-2">
              <Bullet>Generate, store, or share content that is unlawful, harmful, abusive, or violates any third-party rights</Bullet>
              <Bullet>Attempt to reverse engineer, scrape, or extract data from our AI models or APIs</Bullet>
              <Bullet>Use the AI Therapist as a substitute for licensed medical or psychiatric care in emergency situations</Bullet>
              <Bullet>Impersonate another person or entity or misrepresent your affiliation</Bullet>
              <Bullet>Upload or transmit malware, viruses, or any other harmful code</Bullet>
            </ul>
            <p className="mt-3 p-4 bg-red-500/8 border border-red-500/15 rounded-2xl text-red-300/80 text-sm">
              <strong className="text-red-400">Medical Disclaimer:</strong> The AI Therapist and Luna chatbot are wellness tools, not licensed medical practitioners. Always consult a qualified healthcare professional for serious mental health or medical concerns.
            </p>
          </Section>

          <Section icon={FileText} title="6. Intellectual Property" accent="text-amber-400" delay={0.16}>
            <p>
              All platform code, branding, design, and AI model configurations are the intellectual property of MyLullaby. Stories and audio content you generate remain your own; however, by marking content as <em>Public</em> in the library, you grant MyLullaby a non-exclusive, royalty-free licence to display that content to other users.
            </p>
            <p>
              You retain all rights to content you generate. We will never sell your personal data or generated stories to third parties.
            </p>
          </Section>

          <Section icon={Shield} title="7. Limitation of Liability" accent="text-cyan-400" delay={0.18}>
            <p>
              To the maximum extent permitted by applicable law, MyLullaby and its affiliates, officers, and employees shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the service, including but not limited to loss of data, profits, or goodwill.
            </p>
            <p>
              Our total liability for any claim arising out of these terms shall not exceed the amount you paid to MyLullaby in the 12 months preceding the claim.
            </p>
          </Section>

          <Section icon={RefreshCw} title="8. Changes to These Terms" delay={0.2}>
            <p>
              We may update these Terms of Service from time to time. When we do, we will revise the "Last updated" date at the top of this page. Continued use of MyLullaby after changes are posted constitutes your acceptance of the revised terms.
            </p>
            <p>For material changes, we will notify active users via email or an in-app notification at least 14 days in advance.</p>
          </Section>

        </div>

        {/* ── Questions & Feedback ── */}
        <motion.section
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-14 mb-6 relative"
        >
          {/* Glow behind card */}
          <div className="absolute inset-0 bg-gradient-to-br from-accent/12 via-transparent to-primary/8 rounded-[2.5rem] blur-xl" />

          <div className="relative glass-panel rounded-[2.5rem] border border-white/10 p-10 md:p-14 text-center overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[60%] h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />

            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent/15 border border-accent/20 mb-6 shadow-lg shadow-accent/10">
              <MessageSquare className="w-7 h-7 text-accent" />
            </div>

            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-3">
              Questions or Feedback?
            </h2>
            <p className="text-white/50 text-base md:text-lg max-w-xl mx-auto mb-10 leading-relaxed">
              Have a question about these terms, spotted something unclear, or want to share feedback? We are here to help — reach out any time.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {/* Contact Support */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowContact(true)}
                className="flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-accent to-[#38b2a0] text-white font-bold text-base shadow-lg shadow-accent/25 hover:shadow-accent/40 transition-shadow"
              >
                <Mail className="w-5 h-5" />
                Contact Support
              </motion.button>

              {/* Privacy Policy */}
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/privacy"
                  className="flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-white/6 hover:bg-white/10 border border-white/12 hover:border-white/20 text-white/80 hover:text-white font-bold text-base transition-all"
                >
                  <Lock className="w-5 h-5" />
                  Privacy Policy
                </Link>
              </motion.div>
            </div>

            <p className="mt-8 text-xs text-white/25 flex items-center justify-center gap-1.5">
              <Mail className="w-3 h-3" />
              Or email us directly at&nbsp;
              <a href="mailto:support@mylullaby.app" className="text-accent/60 hover:text-accent underline underline-offset-2 transition-colors">
                support@mylullaby.app
              </a>
            </p>
          </div>
        </motion.section>

      </div>

      {/* Contact Modal */}
      {showContact && <ContactModal onClose={() => setShowContact(false)} />}
    </div>
  );
}
