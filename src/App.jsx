import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import AIGenerator from './pages/AIGenerator';
import ContentLibrary from './pages/ContentLibrary';
import AITherapist from './pages/AITherapist';
import Pricing from './pages/Pricing';
import Terms from './pages/Terms';
import Account from './pages/Account';
import AIChatbot from './pages/AIChatbot';
import PrivacyPolicy from './pages/PrivacyPolicy';
import { ChatProvider } from './contexts/ChatContext';

function App() {
  return (
    <ChatProvider>
    <Router>
      <Toaster position="top-center" reverseOrder={false} />
      <div className="flex min-h-screen bg-background text-white font-sans overflow-hidden">
        <Sidebar />
        <main className="flex-1 w-full ml-20 relative z-10 transition-all duration-300">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/generator" element={<AIGenerator />} />
            <Route path="/chatbot" element={<AIChatbot />} />
            <Route path="/library" element={<ContentLibrary />} />
            <Route path="/therapist" element={<AITherapist />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/account" element={<Account />} />
          </Routes>
        </main>
      </div>
    </Router>
    </ChatProvider>
  );
}

export default App;