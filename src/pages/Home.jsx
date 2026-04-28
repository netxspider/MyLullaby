import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Moon, Star, Cloud, Music, BookOpen, HeartPulse, ChevronRight } from 'lucide-react';

const FloatingDecorations = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <motion.div
        animate={{ y: [0, -30, 0], rotate: [0, 5, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[15%] left-[8%] text-primary/20"
      >
        <Star className="w-12 h-12" fill="currentColor" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 40, 0], rotate: [0, -10, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[25%] right-[10%] text-accent/20"
      >
        <Cloud className="w-20 h-20" fill="currentColor" />
      </motion.div>
      <motion.div
        animate={{ y: [0, -20, 0], opacity: [0.2, 0.5, 0.2] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-[20%] left-[15%] text-secondary/20"
      >
        <Moon className="w-16 h-16" fill="currentColor" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 30, 0], rotate: [0, 15, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-[30%] right-[12%] text-primary/10"
      >
        <Star className="w-10 h-10" fill="currentColor" />
      </motion.div>
      <motion.div
        animate={{ y: [0, -40, 0], scale: [1, 1.05, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[60%] left-[8%] text-blue-400/10"
      >
        <Cloud className="w-24 h-24" fill="currentColor" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 20, 0], rotate: [0, -5, 0] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[10%] right-[30%] text-accent/10"
      >
        <Sparkles className="w-14 h-14" fill="currentColor" />
      </motion.div>
    </div>
  );
};

export default function Home() {
  return (
    <div className="w-full relative overflow-y-auto h-screen pb-32">
      <FloatingDecorations />
      {/* Background Elements */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-soft-glow blur-[120px] mix-blend-screen opacity-80 pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[60%] rounded-full bg-soft-glow blur-[100px] mix-blend-screen opacity-60 pointer-events-none" />
      <div className="fixed top-[30%] right-[10%] w-[30%] h-[40%] rounded-full radial-gradient(circle at center, rgba(78, 205, 196, 0.2) 0%, rgba(20, 17, 36, 0) 70%) blur-[100px] mix-blend-screen opacity-50 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 pt-24 lg:px-12 relative z-10">
        {/* Hero Section */}
        <section className="text-center flex flex-col items-center justify-center min-h-[60vh]">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, duration: 1 }}
            className="w-24 h-24 sm:w-32 sm:h-32 rounded-[2rem] bg-glass-gradient shadow-2xl backdrop-blur-xl border border-white/20 mb-10 flex flex-col items-center justify-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/40 to-accent/40 animate-pulse" />
            <Moon className="w-12 h-12 sm:w-16 sm:h-16 text-white stroke-[1.5] relative z-10 drop-shadow-[0_0_20px_rgba(255,107,107,0.6)]" />
          </motion.div>

          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-6xl sm:text-8xl font-display font-bold tracking-tight mb-8"
          >
            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-accent drop-shadow-sm">lullaby</span>
          </motion.h1>

          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-lg sm:text-2xl text-gray-300 max-w-3xl mx-auto leading-relaxed font-medium"
          >
            Your magical companion for peaceful nights and sweet dreams. Discover stories, sounds, and experiences designed to help you drift into the most restful sleep.
          </motion.p>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-12 flex flex-wrap justify-center gap-6"
          >
            <Link to="/generator" className="px-10 py-5 rounded-3xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-lg hover:scale-105 hover:shadow-[0_0_40px_rgba(255,107,107,0.4)] transition-all duration-300 flex items-center gap-2">
              Start Your Journey <ChevronRight className="w-5 h-5" />
            </Link>
            <Link to="/library" className="px-10 py-5 rounded-3xl glass-card font-bold text-lg text-white hover:text-accent transition-all duration-300 flex items-center gap-2">
              Explore Library
            </Link>
          </motion.div>
        </section>

        {/* Tech Stack / Tools - Detailed Sections */}
        <section className="py-24 mt-16">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-6">Powered by <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-blue-400">Innovation</span></h2>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">Built with the industry's best tools to ensure a seamless, magical experience every night.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Firebase */}
            <motion.div
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              className="glass-panel p-10 rounded-[2.5rem] relative overflow-hidden group"
            >
              <div className="absolute -right-20 -top-20 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl group-hover:bg-orange-500/20 transition-all duration-500" />
              <div className="flex items-center gap-6 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20 overflow-hidden p-1">
                  <img src="/Firebase.png" alt="Firebase" className="w-full h-full object-contain" />
                </div>
                <h3 className="text-3xl font-display font-bold text-white">Firebase</h3>
              </div>
              <p className="text-gray-300 text-lg leading-relaxed relative z-10">
                Our secure foundation. Firebase processes all backend authentication, securely stores user data, and seamlessly syncs your favorite stories and sleep sounds across all your devices in real-time.
              </p>
            </motion.div>

            {/* Tavus AI */}
            <motion.div
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}
              className="glass-panel p-10 rounded-[2.5rem] relative overflow-hidden group"
            >
              <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl group-hover:bg-purple-500/20 transition-all duration-500" />
              <div className="flex items-center gap-6 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20 overflow-hidden p-1">
                  <img src="/Tavus.png" alt="Tavus" className="w-full h-full object-contain" />
                </div>
                <h3 className="text-3xl font-display font-bold text-white">Tavus AI</h3>
              </div>
              <p className="text-gray-300 text-lg leading-relaxed relative z-10">
                The magic behind our personalized video experiences. Tavus dynamically generates unique, calming video narratives precisely tailored to comfort you right before bedtime.
              </p>
            </motion.div>

            {/* Gemini */}
            <motion.div
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
              className="glass-panel p-10 rounded-[2.5rem] relative overflow-hidden group"
            >
              <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl group-hover:bg-blue-500/20 transition-all duration-500" />
              <div className="flex items-center gap-6 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 overflow-hidden p-1">
                  <img src="/Gemini.png" alt="Gemini" className="w-full h-full object-contain" />
                </div>
                <h3 className="text-3xl font-display font-bold text-white">Gemini</h3>
              </div>
              <p className="text-gray-300 text-lg leading-relaxed relative z-10">
                Our intelligent core. Gemini powers the AI Therapist and Story Generator, crafting deeply soothing, personalized conversational journeys and creative sleep tales on demand.
              </p>
            </motion.div>

            {/* Razorpay */}
            <motion.div
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}
              className="glass-panel p-10 rounded-[2.5rem] relative overflow-hidden group"
            >
              <div className="absolute -left-20 -top-20 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl group-hover:bg-cyan-500/20 transition-all duration-500" />
              <div className="flex items-center gap-6 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20 overflow-hidden p-2">
                  <img src="/Razorpay.png" alt="Razorpay" className="w-full h-full object-contain" />
                </div>
                <h3 className="text-3xl font-display font-bold text-white">Razorpay</h3>
              </div>
              <p className="text-gray-300 text-lg leading-relaxed relative z-10">
                Ensuring peace of mind even when you upgrade. Razorpay provides our seamless, highly secure payment gateway so you can effortlessly access premium lullabies and exclusive features.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section className="py-24">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-6xl font-display font-bold mb-6">Designed for <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Dreamers</span></h2>
            <p className="text-gray-300 text-xl max-w-2xl mx-auto">Everything you need to leave the day behind and embrace the comfort of the night.</p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {[
              {
                title: 'Bedtime Stories',
                icon: BookOpen,
                desc: 'Curated collection of soothing tales designed to calm your mind and prepare you for sleep.',
                bg: 'bg-primary/20',
                glow: 'group-hover:bg-primary/30'
              },
              {
                title: 'Sleep Sounds',
                icon: Music,
                desc: 'Ambient soundscapes and nature sounds to create the perfect sleeping environment.',
                bg: 'bg-accent/20',
                glow: 'group-hover:bg-accent/30'
              },
              {
                title: 'Guided Meditations',
                icon: HeartPulse,
                desc: 'Gentle meditation sessions to help you release the day and embrace peaceful rest.',
                bg: 'bg-secondary/20',
                glow: 'group-hover:bg-secondary/30'
              }
            ].map((feature, idx) => (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.2 }}
                key={feature.title}
                className="glass-panel p-10 rounded-[3rem] relative overflow-hidden group hover:-translate-y-3 transition-transform duration-500"
              >
                <div className={`w-20 h-20 rounded-[1.5rem] ${feature.bg} flex items-center justify-center mb-8 border border-white/10 group-hover:scale-110 transition-transform duration-500`}>
                  <feature.icon className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-3xl font-display font-bold mb-5">{feature.title}</h3>
                <p className="text-gray-300 text-lg leading-relaxed">{feature.desc}</p>
                <div className={`absolute -bottom-24 -right-24 w-56 h-56 rounded-full blur-[50px] ${feature.glow} transition-colors duration-500`} />
              </motion.div>
            ))}
          </div>
        </section>

        {/* Stats */}
        <section className="py-24 mb-10">
          <div className="glass-panel rounded-[4rem] p-12 md:p-24 relative overflow-hidden bg-gradient-to-br from-primary/20 via-background to-accent/20 border-white/20">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-[0.05] mix-blend-overlay" />
            <div className="grid lg:grid-cols-3 gap-16 text-center relative z-10">
              {[
                { val: '10k+', label: 'Dreamers' },
                { val: '50+', label: 'Bedtime stories' },
                { val: '98%', label: 'Better Sleep Quality' }
              ].map((stat, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.2 }}
                  key={stat.label}
                  className="p-4"
                >
                  <div className="text-6xl md:text-8xl font-display font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-white/70 mb-4">
                    {stat.val}
                  </div>
                  <div className="text-accent text-lg tracking-[0.25em] uppercase font-bold">
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

