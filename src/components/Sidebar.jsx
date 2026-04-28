import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Sparkles, BookOpen, Brain, DollarSign, FileText, User, MessageCircle, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

const navItems = [
  { icon: Home, path: '/', label: 'Home' },
  { icon: Sparkles, path: '/generator', label: 'AI Generator' },
  { icon: MessageCircle, path: '/chatbot', label: 'AI Chatbot' },
  { icon: BookOpen, path: '/library', label: 'Library' },
  { icon: Brain, path: '/therapist', label: 'AI Therapist' },
  { icon: DollarSign, path: '/pricing', label: 'Pricing' },
  { icon: FileText, path: '/terms', label: 'Terms' },
  { icon: User, path: '/account', label: 'Account' },
];

export default function Sidebar() {
  return (
    <aside className="h-screen w-20 bg-white/5 backdrop-blur-3xl border-r border-white/10 flex flex-col items-center py-8 z-50 fixed left-0 top-0">
      <div className="mb-12">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30">
          <Moon className="w-6 h-6 text-white stroke-[1.5] drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
        </div>
      </div>

      
      <nav className="flex-1 flex flex-col gap-4 w-full mt-4">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className="w-full flex items-center justify-center relative py-4 group"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-y-0 left-0 w-[4.5rem] bg-white/10 backdrop-blur-xl border-y border-r border-white/20 rounded-r-3xl shadow-[4px_0_24px_rgba(255,255,255,0.05)]"
                    initial={false}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <item.icon className={clsx("w-6 h-6 relative z-10 transition-colors duration-300", isActive ? "text-primary drop-shadow-[0_0_8px_rgba(255,107,107,0.5)]" : "text-gray-500 hover:text-gray-300")} />
                <div className="absolute left-[calc(100%+1rem)] px-4 py-2.5 bg-[#141124]/95 text-white text-sm font-semibold rounded-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 whitespace-nowrap shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-white/10 backdrop-blur-md z-50">
                  {item.label}
                  <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-3 bg-[#141124] border-l border-b border-white/10 transform rotate-45"></div>
                </div>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}