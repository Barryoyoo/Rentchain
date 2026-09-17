import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  Laptop,
  DeviceMobile,
  ShieldCheck,
  SignOut,
  MapPin,
  Clock,
  CheckCircle,
  Warning
} from '@phosphor-icons/react';

export const ActiveSessionsManager = () => {
  const [sessions, setSessions] = useState([
    {
      id: 'sess_1',
      device: 'Windows PC (Chrome 122)',
      type: 'desktop',
      ip: '102.219.208.14',
      location: 'Nairobi, Kenya',
      isCurrent: true,
      lastActive: 'Just now'
    },
    {
      id: 'sess_2',
      device: 'iPhone 15 Pro (RentChain Mobile App)',
      type: 'mobile',
      ip: '102.219.208.45',
      location: 'Nairobi, Kenya',
      isCurrent: false,
      lastActive: '2 hours ago'
    },
    {
      id: 'sess_3',
      device: 'MacBook Pro (Safari 17.2)',
      type: 'desktop',
      ip: '41.89.24.180',
      location: 'Mombasa, Kenya',
      isCurrent: false,
      lastActive: 'Yesterday at 18:42'
    }
  ]);

  const handleRevokeSession = (sessionId) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    toast.success('Session revoked. The device has been logged out.');
  };

  const handleRevokeAllOthers = () => {
    setSessions(prev => prev.filter(s => s.isCurrent));
    toast.success('All other devices have been securely logged out.');
  };

  return (
    <div className="bg-card text-card-foreground border border-border rounded-3xl p-6 sm:p-8 shadow-xl glass-card font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] flex items-center justify-center text-[#A3C9B6]">
            <ShieldCheck size={24} weight="duotone" />
          </div>
          <div>
            <h3 className="font-heading font-black text-lg text-text-primary">Active Sessions & Device Security</h3>
            <p className="text-xs text-text-secondary">Monitor and revoke active logins across web and mobile</p>
          </div>
        </div>

        {sessions.length > 1 && (
          <button
            onClick={handleRevokeAllOthers}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-all self-start sm:self-auto"
          >
            <SignOut size={15} />
            Revoke All Other Sessions
          </button>
        )}
      </div>

      <div className="space-y-3">
        {sessions.map((sess) => (
          <div
            key={sess.id}
            className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
              sess.isCurrent
                ? 'bg-primary/5 border-primary/30'
                : 'bg-surface-alt border-border'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                sess.isCurrent ? 'bg-primary text-white' : 'bg-surface text-text-secondary border border-border'
              }`}>
                {sess.type === 'mobile' ? <DeviceMobile size={20} /> : <Laptop size={20} />}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-xs text-text-primary">{sess.device}</p>
                  {sess.isCurrent && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary border border-primary/20">
                      Current Session
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-secondary mt-1">
                  <span className="flex items-center gap-1 font-mono">{sess.ip}</span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1"><MapPin size={12} className="text-primary" /> {sess.location}</span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {sess.lastActive}</span>
                </div>
              </div>
            </div>

            {!sess.isCurrent && (
              <button
                onClick={() => handleRevokeSession(sess.id)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 transition-all self-end sm:self-auto"
              >
                Log Out
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
