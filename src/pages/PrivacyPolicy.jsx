import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Lock, Shield, Eye, Database, Globe, RefreshCw,
  FileText, ChevronRight, Mail, UserCheck, Trash2, Cookie,
} from 'lucide-react';

function Section({ icon: Icon, title, accent = 'text-accent', delay = 0, children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.4 }}
      className="glass-panel rounded-3xl border border-white/8 p-8 md:p-10 relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-accent/4 blur-[60px] pointer-events-none" />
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

export default function PrivacyPolicy() {
  return (
    <div className="w-full min-h-screen bg-background relative overflow-y-auto pb-24">
      {/* Ambient */}
      <div className="fixed top-0 right-1/4 w-[40%] h-[35%] rounded-full bg-primary/6 blur-[140px] mix-blend-screen pointer-events-none z-0" />
      <div className="fixed bottom-0 left-0 w-[30%] h-[30%] rounded-full bg-accent/6 blur-[120px] mix-blend-screen pointer-events-none z-0" />

      <div className="max-w-4xl mx-auto px-6 pt-20 md:pt-28 relative z-10">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/15 border border-primary/25 mb-6 shadow-lg shadow-primary/10">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-bold text-white mb-4 tracking-tight">
            Privacy <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Policy</span>
          </h1>
          <p className="text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
            Your privacy is important to us. This policy explains what data we collect, how we use it, and the choices you have.
          </p>
          <div className="flex items-center justify-center gap-2 mt-5 text-xs text-white/30">
            <FileText className="w-3.5 h-3.5" />
            <span>Effective date: April 1, 2026 · Last updated: April 28, 2026</span>
          </div>
        </motion.div>

        {/* Sections */}
        <div className="space-y-6">

          <Section icon={Eye} title="1. Information We Collect" delay={0.05}>
            <p>We collect only what is necessary to provide and improve MyLullaby:</p>
            <ul className="space-y-2 mt-2">
              <Bullet><strong className="text-white/80">Account data</strong> — name, email address, and Google profile photo (when signing in with Google OAuth)</Bullet>
              <Bullet><strong className="text-white/80">Usage data</strong> — stories generated, sessions started, pages visited, and feature interactions</Bullet>
              <Bullet><strong className="text-white/80">Luna memory</strong> — a short AI-generated summary of sleep-related information you voluntarily share in the chatbot, stored per account and deletable on request</Bullet>
              <Bullet><strong className="text-white/80">Generated content</strong> — bedtime stories and audio you create, stored in Firebase Storage linked to your account</Bullet>
              <Bullet><strong className="text-white/80">Payment data</strong> — processed entirely by Razorpay; we do not store raw card numbers or banking details</Bullet>
            </ul>
          </Section>

          <Section icon={Database} title="2. How We Use Your Data" accent="text-blue-400" delay={0.08}>
            <p>Your data is used exclusively to:</p>
            <ul className="space-y-2 mt-2">
              <Bullet>Authenticate your account and personalise your experience</Bullet>
              <Bullet>Generate AI-powered stories, narrations, and therapy sessions on your behalf</Bullet>
              <Bullet>Provide Luna with contextual memory so conversations feel natural and continuous</Bullet>
              <Bullet>Track subscription credits and token usage</Bullet>
              <Bullet>Send transactional emails (account activity, receipts) — never unsolicited marketing without consent</Bullet>
              <Bullet>Diagnose bugs, improve performance, and develop new features</Bullet>
            </ul>
            <p>We do <strong className="text-white/80">not</strong> sell, rent, or share your personal data with advertisers or third parties for their own marketing purposes.</p>
          </Section>

          <Section icon={Globe} title="3. Third-Party Services" accent="text-purple-400" delay={0.1}>
            <p>MyLullaby integrates the following trusted third-party services, each governed by their own privacy policies:</p>
            <ul className="space-y-2 mt-2">
              <Bullet><strong className="text-white/80">Firebase (Google)</strong> — authentication, Firestore database, and cloud storage</Bullet>
              <Bullet><strong className="text-white/80">Google Gemini API</strong> — AI text generation for stories and Luna responses</Bullet>
              <Bullet><strong className="text-white/80">Google Cloud Text-to-Speech</strong> — audio narration of generated stories</Bullet>
              <Bullet><strong className="text-white/80">Tavus AI</strong> — real-time AI video therapy replica sessions</Bullet>
              <Bullet><strong className="text-white/80">Razorpay</strong> — payment processing; subject to Razorpay's PCI-DSS-compliant privacy policy</Bullet>
            </ul>
            <p>We carefully vet all third parties and share only the minimum data required for each service to function.</p>
          </Section>

          <Section icon={Shield} title="4. Data Security" accent="text-emerald-400" delay={0.12}>
            <p>We take reasonable technical and organisational measures to protect your data, including:</p>
            <ul className="space-y-2 mt-2">
              <Bullet>All data in transit is encrypted via HTTPS/TLS</Bullet>
              <Bullet>Firebase Security Rules restrict access to your data to your authenticated account only</Bullet>
              <Bullet>API keys and secrets are stored as environment variables and never exposed client-side</Bullet>
              <Bullet>We do not log or store raw AI conversation transcripts — only the summarised Luna memory you can delete</Bullet>
            </ul>
            <p>No system is 100% secure. If you suspect a breach, please contact us immediately.</p>
          </Section>

          <Section icon={Cookie} title="5. Cookies & Local Storage" accent="text-amber-400" delay={0.14}>
            <p>
              MyLullaby uses browser local storage and session cookies solely for authentication state management (provided by Firebase Auth). We do not use third-party advertising or tracking cookies.
            </p>
            <p>
              You can clear cookies and local storage at any time through your browser settings, though this will sign you out of the application.
            </p>
          </Section>

          <Section icon={UserCheck} title="6. Your Rights" accent="text-cyan-400" delay={0.16}>
            <p>Depending on your location, you may have the right to:</p>
            <ul className="space-y-2 mt-2">
              <Bullet><strong className="text-white/80">Access</strong> — request a copy of the personal data we hold about you</Bullet>
              <Bullet><strong className="text-white/80">Correction</strong> — update inaccurate or incomplete data via your Account settings</Bullet>
              <Bullet><strong className="text-white/80">Deletion</strong> — request deletion of your account and all associated data (including Luna memory and generated stories)</Bullet>
              <Bullet><strong className="text-white/80">Portability</strong> — request an export of your generated stories in a machine-readable format</Bullet>
              <Bullet><strong className="text-white/80">Objection</strong> — opt out of any non-essential data processing at any time</Bullet>
            </ul>
            <p>To exercise any of these rights, contact us at <a href="mailto:privacy@mylullaby.app" className="text-accent hover:underline underline-offset-2 transition-colors">privacy@mylullaby.app</a>. We will respond within 30 days.</p>
          </Section>

          <Section icon={Trash2} title="7. Data Retention" accent="text-red-400" delay={0.18}>
            <p>
              We retain your data for as long as your account is active. If you delete your account:
            </p>
            <ul className="space-y-2 mt-2">
              <Bullet>Your profile, Luna memory, and generated stories are deleted within 30 days</Bullet>
              <Bullet>Anonymised, aggregated usage statistics may be retained indefinitely for analytics</Bullet>
              <Bullet>Transaction records may be retained for up to 7 years as required by applicable financial regulations</Bullet>
            </ul>
          </Section>

          <Section icon={RefreshCw} title="8. Changes to This Policy" delay={0.2}>
            <p>
              We may update this Privacy Policy from time to time. The "Last updated" date at the top of this page will always reflect the most recent version. For material changes, we will notify active users via email or in-app notification at least 14 days in advance.
            </p>
            <p>Continued use of MyLullaby after changes are posted constitutes your acceptance of the revised policy.</p>
          </Section>

        </div>

        {/* Footer nav */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-14 flex flex-col sm:flex-row items-center justify-between gap-4 p-6 glass-panel rounded-2xl border border-white/8 text-sm"
        >
          <div className="flex items-center gap-2 text-white/40">
            <Mail className="w-4 h-4" />
            <span>Questions? Email <a href="mailto:privacy@mylullaby.app" className="text-accent/70 hover:text-accent transition-colors underline underline-offset-2">privacy@mylullaby.app</a></span>
          </div>
          <Link
            to="/terms"
            className="flex items-center gap-2 text-white/40 hover:text-white/70 transition-colors"
          >
            <FileText className="w-4 h-4" />
            View Terms of Service
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </motion.div>

      </div>
    </div>
  );
}
