import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  BellRinging,
  WhatsappLogo,
  ChatCircleText,
  Clock,
  CheckCircle,
  PaperPlaneTilt,
  Sparkle,
  Gear
} from '@phosphor-icons/react';

export const AutomatedReminderManager = () => {
  const [autoSmsEnabled, setAutoSmsEnabled] = useState(true);
  const [autoWhatsappEnabled, setAutoWhatsappEnabled] = useState(true);
  const [leaseDaysBefore, setLeaseDaysBefore] = useState(30);
  const [rentDueDaysBefore, setRentDueDaysBefore] = useState(5);
  const [isSending, setIsSending] = useState(false);

  const [messageTemplate, setMessageTemplate] = useState(
    "Hello {tenant_name}, this is a gentle reminder from {property_name} that your rent of {rent_amount} is due on {due_date}. Please pay via RentChain M-Pesa Paybill 247247 Acc: {unit_number}. Thank you!"
  );

  const handleTestDispatch = () => {
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      toast.success("Broadcast queued! 18 SMS & WhatsApp renewal reminders dispatched successfully.");
    }, 1200);
  };

  return (
    <div className="bg-card text-card-foreground border border-border rounded-3xl p-6 sm:p-8 shadow-xl glass-card font-sans">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] flex items-center justify-center text-[#A3C9B6]">
            <BellRinging size={24} weight="duotone" />
          </div>
          <div>
            <h3 className="font-heading font-black text-lg text-text-primary">Automated SMS & WhatsApp Reminders</h3>
            <p className="text-xs text-text-secondary">Schedule automated rent due notifications & lease renewal alerts</p>
          </div>
        </div>

        <button
          onClick={handleTestDispatch}
          disabled={isSending}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 transition-all active:scale-95 disabled:opacity-50"
        >
          <PaperPlaneTilt size={16} weight="fill" />
          <span>{isSending ? "Dispatching..." : "Send Manual Blast"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Toggle Automation Rules */}
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-surface-alt border border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ChatCircleText size={22} className="text-primary" weight="fill" />
              <div>
                <p className="text-xs font-bold text-text-primary">Automated SMS Reminders</p>
                <p className="text-[10px] text-text-secondary">Delivered via Africa's Talking / Twilio SMS Gateway</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoSmsEnabled}
              onChange={(e) => setAutoSmsEnabled(e.target.checked)}
              className="w-5 h-5 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
            />
          </div>

          <div className="p-4 rounded-2xl bg-surface-alt border border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <WhatsappLogo size={22} className="text-emerald-700 dark:text-emerald-300" weight="fill" />
              <div>
                <p className="text-xs font-bold text-text-primary">Automated WhatsApp Reminders</p>
                <p className="text-[10px] text-text-secondary">Instant alerts with 1-tap M-Pesa STK push link</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoWhatsappEnabled}
              onChange={(e) => setAutoWhatsappEnabled(e.target.checked)}
              className="w-5 h-5 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-[10px] font-bold uppercase text-text-secondary mb-1.5 block">Rent Due Alert Days</label>
              <select
                value={rentDueDaysBefore}
                onChange={(e) => setRentDueDaysBefore(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl text-xs font-bold border border-border bg-surface-alt text-text-primary outline-none"
              >
                <option value={7}>7 Days before due date</option>
                <option value={5}>5 Days before due date</option>
                <option value={3}>3 Days before due date</option>
                <option value={1}>1 Day before due date</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-text-secondary mb-1.5 block">Lease Expiry Alert Days</label>
              <select
                value={leaseDaysBefore}
                onChange={(e) => setLeaseDaysBefore(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl text-xs font-bold border border-border bg-surface-alt text-text-primary outline-none"
              >
                <option value={60}>60 Days before expiration</option>
                <option value={30}>30 Days before expiration</option>
                <option value={14}>14 Days before expiration</option>
              </select>
            </div>
          </div>
        </div>

        {/* Message Template Editor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-text-primary">Message Template</label>
            <span className="text-[10px] text-primary font-bold">Dynamic Tags Active</span>
          </div>

          <textarea
            rows={4}
            value={messageTemplate}
            onChange={(e) => setMessageTemplate(e.target.value)}
            className="w-full p-3.5 rounded-2xl text-xs border border-border bg-surface-alt text-text-primary font-mono focus:border-primary outline-none"
          />

          <div className="flex flex-wrap gap-1.5 pt-1">
            {['{tenant_name}', '{unit_number}', '{rent_amount}', '{due_date}', '{property_name}'].map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => setMessageTemplate(prev => `${prev} ${tag}`)}
                className="px-2 py-1 rounded-lg text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-[#141A17] text-white border border-[#2D5A47] text-[11px] flex items-center gap-2">
            <CheckCircle size={15} className="text-[#A3C9B6]" weight="fill" />
            <span className="text-[#D0DDD5]">Automated cron runs daily at 08:00 AM EAT without manual intervention.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
