import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Star, Moon, Cloud, Brain, Sparkles, CreditCard, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db } from '../firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';

const plans = [
  {
    id: 'free',
    name: 'Base Plan',
    price: 'Free',
    desc: 'Goal: Build a habit and collect user data/emails.',
    features: [
      '10 times story and TTS generation',
      'Limited to English language only',
      'Content library (limited bedtime stories)',
      'Lullabies and sleep sounds',
      'Subliminals'
    ],
    highlight: false,
    icon: Moon,
    iconColor: 'text-cyan-400',
    iconBg: 'bg-cyan-400/20',
    btnText: 'Choose Base Plan',
    btnClass: 'bg-white/10 hover:bg-white/20 text-white border border-white/5'
  },
  {
    id: 'dreamy_nights',
    name: 'Dreamy Nights',
    price: '₹699',
    rawPrice: 699,
    period: '/month',
    desc: 'Enhanced access for deeper relaxation.',
    features: [
      '20 times story generation',
      '5 languages (English, Hindi, Spanish, French, German)',
      '5 minutes of introductory AI therapist',
      'Extended access to content library'
    ],
    highlight: true,
    tag: 'Recommended',
    icon: Star,
    iconColor: 'text-purple-400',
    iconBg: 'bg-purple-400/20',
    btnText: 'Choose Dreamy Nights',
    btnClass: 'bg-[#b070ff] hover:bg-[#a060f0] text-white'
  },
  {
    id: 'deep_sleep',
    name: 'Deep Sleep',
    price: '₹3999',
    rawPrice: 3999,
    period: '/month',
    desc: 'Ultimate access to all our magical tools.',
    features: [
      '30 times story generation in ANY language',
      '30 minutes of AI therapist (in ANY language)',
      'Full, unrestricted access to content library'
    ],
    highlight: false,
    icon: Cloud,
    iconColor: 'text-pink-400',
    iconBg: 'bg-pink-400/20',
    btnText: 'Choose Deep Sleep',
    btnClass: 'bg-white/10 hover:bg-white/20 text-white border border-white/5'
  }
];

const topUps = [
  { time: '15 Mins', rawPrice: 499, price: '₹499', value: 15 },
  { time: '60 Mins', rawPrice: 1499, price: '₹1499', value: 60 }
];

export default function Pricing() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loadingCode, setLoadingCode] = useState(false);

  useEffect(() => {
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await fetchUserData(currentUser);
      } else {
        setUserData(null);
      }
    });

    return () => {
      unsubscribe();
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  async function fetchUserData(currentUser) {
    try {
      const docRef = doc(db, 'users', currentUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setUserData(docSnap.data());
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    }
  };

  const handleCheckout = async (planId, amount, isTopUp = false, topUpMinutes = 0) => {
    if (!user) {
      toast('Please sign in to continue', { icon: '🔒' });
      navigate('/account');
      return;
    }

    if (planId === 'free' || amount === 0) {
      toast.success('You are already on the Base Plan!');
      return;
    }

    if (!window.Razorpay) {
      toast.error('Payment gateway failed to load. Please check your connection.');
      return;
    }

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY, // Test Key
      amount: amount * 100, // Amount in paise
      currency: 'INR',
      name: 'MyLullaby',
      description: isTopUp ? `AI Therapist ${topUpMinutes} mins Top-Up` : `Subscription - ${planId}`,
      handler: async function (response) {
        toast.loading('Verifying payment...', { id: 'payment' });
        try {
          const docRef = doc(db, 'users', user.uid);
          if (isTopUp) {
            await updateDoc(docRef, {
              credits: increment(topUpMinutes),
            });
            toast.success(`Added ${topUpMinutes} mins successfully!`, { id: 'payment' });
          } else {
            const now = new Date();
            const expiryDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
            
            let newStoryTokens = 10;
            let newCredits = 0;
            
            if (planId === 'dreamy_nights') {
               newStoryTokens = 20;
               newCredits = 5;
            } else if (planId === 'deep_sleep') {
               newStoryTokens = 30;
               newCredits = 30;
            }

            await updateDoc(docRef, {
              plan: planId,
              razorpay_customer_id: response.razorpay_payment_id,
              total_story_tokens: newStoryTokens,
              credits: newCredits,
              plan_expiry: expiryDate.toISOString()
            });
            toast.success('Your plan has been upgraded! ✨', { id: 'payment' });
          }
          fetchUserData(user); // Refresh UI
        } catch (error) {
          console.error(error);
          toast.error('Payment completed but failed to update profile. Contact support.', { id: 'payment' });
        }
      },
      prefill: {
        email: user.email,
        name: user.displayName || 'Dreamer',
      },
      theme: {
        color: '#A855F7',
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (response) {
      toast.error(`Payment failed: ${response.error.description}`);
    });
    rzp.open();
  };

  const showTopUps = userData?.plan === 'dreamy_nights' || userData?.plan === 'deep_sleep';

  return (
    <div className="w-full relative overflow-y-auto h-screen pb-32 bg-[#0e0f15]">
      {/* Background subtleties */}
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#b070ff]/10 blur-[150px] mix-blend-screen pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 pt-24 lg:px-12 relative z-10">
        <div className="text-center mb-14">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-display font-bold mb-4"
          >
            Choose your journey
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="text-gray-400 text-lg max-w-2xl mx-auto"
          >
            Invest in your peace of mind. Upgrade anytime.
          </motion.p>
        </div>

        {/* Pricing Cards */}
        <div className="grid lg:grid-cols-3 gap-6 items-stretch max-w-6xl mx-auto mb-20">
          {plans.map((plan, i) => (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
              key={plan.id}
              className={`rounded-[2rem] p-8 relative flex flex-col h-full ${plan.highlight ? 'bg-[#1b1c28] border border-[#a060f0] shadow-[0_0_30px_rgba(160,96,240,0.15)] z-10' : 'bg-[#1b1c28] border border-white/5'}`}
            >
              {plan.highlight && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <div className="bg-[#b070ff] text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg whitespace-nowrap">
                    ⭐ {plan.tag}
                  </div>
                </div>
              )}
              
              <div className={`w-14 h-14 rounded-[1.25rem] ${plan.iconBg} flex items-center justify-center mb-6`}>
                <plan.icon className={`w-7 h-7 ${plan.iconColor}`} />
              </div>
              
              <h3 className="text-2xl font-display font-bold mb-2 text-white">{plan.name}</h3>
              <p className="text-gray-400 text-sm mb-6 h-10">{plan.desc}</p>
              
              <div className="mb-8">
                <span className="text-5xl font-bold text-white">{plan.price}</span>
                {plan.period && <span className="text-gray-400 ml-1">{plan.period}</span>}
              </div>

              <button 
                onClick={() => handleCheckout(plan.id, plan.rawPrice)}
                disabled={userData?.plan === plan.id}
                className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all mb-8 ${userData?.plan === plan.id ? 'bg-white/5 text-white/50 cursor-not-allowed border border-white/5' : plan.btnClass}`}
              >
                {userData?.plan === plan.id ? 'Current Plan' : (
                  <>
                    {plan.btnText} {plan.highlight ? <CreditCard className="w-4 h-4"/> : null}
                  </>
                )}
              </button>

              <div className="space-y-4 flex-1">
                {plan.features.map((feature, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center mt-0.5">
                      <Check className="w-3 h-3 text-emerald-500" />
                    </div>
                    <span className="text-gray-300 text-sm leading-relaxed">{feature}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* AI Therapist Top Ups - Hidden for Free users */}
        {showTopUps && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto bg-[#1b1c28] rounded-[2rem] p-8 border border-purple-500/20 relative overflow-hidden"
          >
             <div className="absolute -right-20 -top-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
             <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
               <div className="flex items-center gap-6 flex-1">
                 <div className="w-16 h-16 rounded-2xl bg-purple-500/20 flex items-center justify-center shrink-0">
                   <Brain className="w-8 h-8 text-purple-400" />
                 </div>
                 <div>
                   <h3 className="text-2xl font-display font-bold mb-1 text-white">AI Therapist Top-Ups</h3>
                   <p className="text-gray-400 text-sm">Add more minutes instantly without changing your plan.</p>
                 </div>
               </div>
               <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto shrink-0">
                  {topUps.map(topup => (
                    <button 
                      key={topup.time}
                      onClick={() => handleCheckout('topup', topup.rawPrice, true, topup.value)}
                      className="bg-white/5 hover:bg-purple-500/20 border border-white/10 hover:border-purple-500/50 px-6 py-4 rounded-xl flex items-center gap-6 transition-all group"
                    >
                      <span className="font-semibold text-white">{topup.time}</span>
                      <span className="font-bold text-purple-400">{topup.price}</span>
                    </button>
                  ))}
               </div>
             </div>
          </motion.div>
        )}

      </div>
    </div>
  );
}
