import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChatTeardropText, X, PaperPlaneTilt, Robot, User, Sparkle } from '@phosphor-icons/react';

const INITIAL_MESSAGES = [
  {
    sender: 'bot',
    text: "Hello! 👋 I'm RentChain Assistant. How can I help you find your next home or manage your properties today?"
  }
];

const QUICK_QUESTIONS = [
  "How do I book a house?",
  "Are there broker fees?",
  "What payment methods work?",
  "How do I list my property?"
];

const BOT_KNOWLEDGE = {
  "how do i book a house?": "To book a house or short-term stay, head over to our 'Listings' page, select your preferred property, and click 'Book Stay' or 'Schedule Viewing'. You can pay directly via M-Pesa!",
  "are there broker fees?": "No! RentChain has 0 broker fees. You connect directly with verified property managers and landlords without middlemen.",
  "what payment methods work?": "We support instant M-Pesa payments, mobile money transfers, and standard bank cards with instant digital receipts.",
  "how do i list my property?": "If you are a property owner or agent, click 'Get Started' to create a Manager Account and list your houses in minutes."
};

export const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen, isTyping]);

  const handleSend = (textToSend) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const userMsg = { sender: 'user', text: query };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInput('');

    setIsTyping(true);

    setTimeout(() => {
      const normalized = query.toLowerCase().trim();
      let answer = BOT_KNOWLEDGE[normalized];

      if (!answer) {
        if (normalized.includes('rent') || normalized.includes('price')) {
          answer = "You can browse all available properties and pricing on our dedicated Listings page!";
        } else if (normalized.includes('mpesa') || normalized.includes('pay')) {
          answer = "RentChain seamlessly integrates with M-Pesa. Payments generate automated digital receipts for your records.";
        } else if (normalized.includes('contact') || normalized.includes('help')) {
          answer = "You can reach our support team anytime at support@rentchain.co.ke or call +254 700 000 000.";
        } else {
          answer = "Thanks for asking! You can explore our verified properties on the Listings page or sign up for free to get started.";
        }
      }

      setMessages(prev => [...prev, { sender: 'bot', text: answer }]);
      setIsTyping(false);
    }, 600);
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
            className="w-[90vw] sm:w-[380px] h-[520px] rounded-3xl bg-background border border-border/80 shadow-2xl flex flex-col overflow-hidden glass-card"
          >
            {/* Header */}
            <div className="p-4 bg-primary text-primary-foreground flex items-center justify-between shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                  <Sparkle size={20} weight="fill" className="text-white" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-sm text-white">RentChain AI</h3>
                  <p className="text-[11px] text-white/80 flex items-center gap-1 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Online • Instant Help
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Messages body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-surface-alt/30">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'bot' && (
                    <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5 border border-primary/20">
                      <Robot size={16} weight="duotone" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] p-3.5 rounded-2xl text-xs leading-relaxed font-medium ${
                      m.sender === 'user'
                        ? 'bg-primary text-primary-foreground rounded-tr-none'
                        : 'bg-surface text-text-primary border border-border/60 rounded-tl-none shadow-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.sender === 'user' && (
                    <div className="w-7 h-7 rounded-xl bg-surface text-text-secondary border border-border flex items-center justify-center flex-shrink-0 mt-0.5">
                      <User size={14} />
                    </div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="flex items-center gap-2 text-text-secondary text-xs p-2">
                  <Robot size={16} className="animate-spin text-primary" />
                  <span>Thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts */}
            <div className="p-2.5 bg-background border-t border-border/40 flex gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(q)}
                  className="px-3 py-1.5 rounded-xl bg-surface-alt hover:bg-primary/10 hover:text-primary text-[11px] font-bold text-text-secondary whitespace-nowrap border border-border/50 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input area */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 bg-background border-t border-border/60 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about properties, pricing, booking..."
                className="flex-1 h-11 px-4 text-xs bg-surface-alt border border-border rounded-xl focus:outline-none focus:border-primary text-text-primary placeholder:text-text-secondary/50 font-medium"
              />
              <button
                type="submit"
                className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-all active:scale-95 flex-shrink-0"
              >
                <PaperPlaneTilt size={18} weight="duotone" />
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
          className="h-14 px-5 rounded-2xl bg-primary text-primary-foreground shadow-2xl flex items-center gap-3 border border-white/10 group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
            <ChatTeardropText size={20} weight="fill" className="text-white group-hover:rotate-12 transition-transform" />
          </div>
          <span className="text-sm font-bold tracking-wide font-heading text-white">Ask AI</span>
        </motion.button>
      )}
    </div>
  );
};
