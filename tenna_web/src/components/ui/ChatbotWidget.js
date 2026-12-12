import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChatTeardropText, X, PaperPlaneTilt, Robot, User, Sparkle, ArrowRight } from '@phosphor-icons/react';
import { chatbotAPI } from '../../services/api';
import { ChatbotMessageSkeleton } from './SkeletonSuite';

const INITIAL_MESSAGES = [
  {
    sender: 'bot',
    text: "Hello! I am Tenna AI Assistant. I can answer any questions you have about our platform, mobile app, property listings, leases, M-Pesa payments, or any general questions. How can I help you today?"
  }
];

const DEFAULT_SUGGESTIONS = [
  "How do I book a BnB stay?",
  "How do I schedule a viewing?",
  "How do lease watermarks work?",
  "How do I list my property?",
  "What are the mobile app features?"
];

export const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen, isTyping]);

  const handleSend = async (textToSend) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const userMsg = { sender: 'user', text: query };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInput('');

    setIsTyping(true);

    try {
      const res = await chatbotAPI.ask(query);
      const data = res.data;

      setMessages(prev => [
        ...prev,
        {
          sender: 'bot',
          text: data.answer,
          isSystem: data.isSystemRelated
        }
      ]);

      if (data.suggestions && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
      }
    } catch {
      // Fallback local processing
      setTimeout(() => {
        const normalized = query.toLowerCase().trim();
        let fallbackAnswer = "";

        if (
          normalized.includes('find a house') || 
          normalized.includes('find house') || 
          normalized.includes('how do i find') || 
          normalized.includes('house hunting') || 
          normalized.includes('rent a house') ||
          normalized.includes('apartment')
        ) {
          fallbackAnswer = "Here is how to find a house on Tenna:\n\n1. Browse Listings: Head to the Properties page or mobile app and filter by neighborhood (Kilimani, Westlands, etc.) and price in KES.\n2. 360° Virtual Tours: Take an interactive 3D tour directly on the listing before traveling.\n3. Schedule Viewing: Book an in-person walkthrough at a time convenient for you.\n4. Apply for Lease: Submit your details with zero broker fees.\n5. Secure via M-Pesa: Pay your deposit and first rent securely via instant M-Pesa STK Push with watermarked receipts.";
        } else if (normalized.includes('bnb') || normalized.includes('book') || normalized.includes('stay')) {
          fallbackAnswer = "You can book short stays and BnBs directly on Tenna. Select any BnB listing, pick your check-in/check-out dates, choose an available room, and pay securely via M-Pesa!";
        } else if (normalized.includes('mpesa') || normalized.includes('m-pesa') || normalized.includes('pay')) {
          fallbackAnswer = "Tenna supports instant M-Pesa STK Push payments for rent, deposits, and short stays. Once paid, a tamper-evident watermarked PDF receipt is generated automatically.";
        } else if (normalized.includes('viewing') || normalized.includes('tour') || normalized.includes('schedule')) {
          fallbackAnswer = "You can schedule both physical in-person walkthroughs and 360° virtual tours directly from any property listing on the web or mobile app.";
        } else if (normalized.includes('lease') || normalized.includes('watermark') || normalized.includes('agreement')) {
          fallbackAnswer = "Tenna generates verified digital residential lease agreements and rent receipts featuring our embedded ownership security watermarks and verified landlord records.";
        } else if (normalized.includes('app') || normalized.includes('mobile')) {
          fallbackAnswer = "The Tenna Mobile App (iOS & Android) provides 360° virtual tours, BnB booking, rental applications, tenant screening, and automated rent payment tracking.";
        } else if (normalized.includes('contact') || normalized.includes('help') || normalized.includes('support')) {
          fallbackAnswer = "You can contact our support team at support@tenna.co.ke or call +254 791 087 502.";
        } else if (normalized.match(/\b(hi|hello|hey|greetings|sasa|mambo|habari|jambo|yo)\b/i)) {
          fallbackAnswer = "Hello! 👋 Welcome to Tenna Kenya. How can I assist you with finding houses, booking BnBs, or digital leases today?";
        } else if (normalized.match(/\b(thank you|thanks|asante|thank u|thx)\b/i)) {
          fallbackAnswer = "You're very welcome! 😊 Feel free to ask whenever you need help with verified properties or rent management on Tenna.";
        } else if (normalized.match(/\b(how are you|whats up|what's up|vipi)\b/i)) {
          fallbackAnswer = "I'm doing great and ready to assist you! 😊 How can I help you today?";
        } else {
          fallbackAnswer = `Thank you for your question! I'm here to assist with any topic.\n\nWhether you're looking for verified housing in Kenya, need help with M-Pesa rent payments, or want details on digital leases, just let me know!`;
        }

        setMessages(prev => [
          ...prev,
          {
            sender: 'bot',
            text: fallbackAnswer
          }
        ]);
      }, 500);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] font-sans">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="w-[90vw] sm:w-[400px] h-[550px] rounded-3xl bg-background border border-border shadow-2xl flex flex-col overflow-hidden glass-card"
          >
            {/* Header */}
            <div className="p-4 bg-[#141A17] text-white flex items-center justify-between border-b border-[#222E27] shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] flex items-center justify-center overflow-hidden p-1.5">
                  <img src="/logo.png" alt="Tenna AI" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-sm text-[#F0F5F2]">Tenna Assistant</h3>
                  <p className="text-[11px] text-[#8C9B93] flex items-center gap-1.5 font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#3E6554] animate-pulse" />
                    Live System & General Assistant
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors border border-white/10"
              >
                <X size={16} />
              </button>
            </div>

            {/* Messages body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-surface-alt/20">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'bot' && (
                    <div className="w-7 h-7 rounded-xl bg-[#1E3A2F] flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#2D5A47] overflow-hidden p-1">
                      <img src="/logo.png" alt="Bot" className="w-full h-full object-contain" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] p-3.5 rounded-2xl text-xs leading-relaxed font-medium whitespace-pre-line ${
                      m.sender === 'user'
                        ? 'bg-[#1E3A2F] text-[#F0F5F2] rounded-tr-none border border-[#2D5A47]'
                        : 'bg-card text-card-foreground border border-border rounded-tl-none shadow-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.sender === 'user' && (
                    <div className="w-7 h-7 rounded-xl bg-surface text-text-secondary border border-border flex items-center justify-center flex-shrink-0 mt-0.5">
                      <User size={13} />
                    </div>
                  )}
                </div>
              ))}

              {isTyping && (
                <ChatbotMessageSkeleton />
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestions */}
            <div className="p-2.5 bg-background border-t border-border flex gap-1.5 overflow-x-auto no-scrollbar">
              {suggestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(q)}
                  className="px-3 py-1.5 rounded-xl bg-surface-alt hover:bg-[#1E3A2F]/10 hover:text-[#1E3A2F] text-[11px] font-semibold text-text-secondary whitespace-nowrap border border-border transition-colors flex items-center gap-1"
                >
                  <span>{q}</span>
                  <ArrowRight size={10} className="opacity-60" />
                </button>
              ))}
            </div>

            {/* Input area */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 bg-background border-t border-border flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about the system or general topics..."
                className="flex-1 h-11 px-4 text-xs bg-surface-alt border border-border rounded-xl focus:outline-none focus:border-[#1E3A2F] text-text-primary placeholder:text-text-secondary/50 font-medium"
              />
              <button
                type="submit"
                className="w-11 h-11 rounded-xl bg-[#1E3A2F] text-white flex items-center justify-center hover:bg-[#2D5A47] transition-all active:scale-95 flex-shrink-0 border border-[#2D5A47]"
              >
                <PaperPlaneTilt size={17} weight="duotone" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      {!isOpen && (
        <motion.button
          onClick={() => setIsOpen(true)}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="h-14 px-5 rounded-2xl bg-[#1E3A2F] text-white shadow-2xl flex items-center gap-3 border border-[#2D5A47] group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-md border border-white/10">
            <ChatTeardropText size={20} weight="fill" className="text-[#A3C9B6] group-hover:rotate-12 transition-transform" />
          </div>
          <span className="text-sm font-bold tracking-wide font-heading text-white">Ask Assistant</span>
        </motion.button>
      )}
    </div>
  );
};
