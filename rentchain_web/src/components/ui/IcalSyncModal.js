import React, { useState } from 'react';
import { CalendarBlank, ArrowsClockwise, Link as LinkIcon, Check, Copy, X, Globe, ShieldCheck } from '@phosphor-icons/react';
import { toast } from 'sonner';
import axios from 'axios';
import { getBackendURL } from '../../services/client';

const BACKEND_URL = getBackendURL();

export const IcalSyncModal = ({ isOpen, onClose, propertyId, propertyTitle }) => {
  const [icalUrl, setIcalUrl] = useState('');
  const [platform, setPlatform] = useState('Airbnb');
  const [syncing, setSyncing] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const exportUrl = `${window.location.origin}/api/bookings/ical/${propertyId || 'prop_1'}.ics`;

  const handleCopyExport = () => {
    navigator.clipboard.writeText(exportUrl);
    setCopied(true);
    toast.success('RentChain iCal Feed URL copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSyncExternal = async (e) => {
    e.preventDefault();
    if (!icalUrl) {
      toast.error('Please enter an iCal feed URL');
      return;
    }

    try {
      setSyncing(true);
      const res = await axios.post(`${BACKEND_URL}/api/bookings/ical/sync-external`, {
        property_id: propertyId,
        ical_url: icalUrl,
        platform_name: platform
      }, { withCredentials: true });

      toast.success(res.data?.message || 'Calendar synced successfully!');
      setIcalUrl('');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to sync external calendar');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
      <div className="bg-card text-card-foreground border border-border w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-5 bg-[#141A17] border-b border-[#222E27] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/20 flex items-center justify-center text-primary">
              <CalendarBlank size={22} weight="duotone" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#F0F5F2]">Multi-Channel Calendar Sync (iCal)</h3>
              <p className="text-xs text-[#A3C9B6]">Airbnb, Booking.com & Vrbo 2-Way Sync</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white/80 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs font-sans">
          {/* Export RentChain Calendar Feed */}
          <div className="p-4 rounded-2xl bg-surface-alt border border-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-text-primary text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Globe size={15} className="text-primary" />
                Export RentChain iCal Feed
              </span>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">Live Sync</span>
            </div>
            <p className="text-text-secondary text-[11px]">
              Paste this URL into Airbnb / Booking.com calendar settings to automatically block dates booked on RentChain.
            </p>
            <div className="flex gap-2 items-center pt-1">
              <input
                type="text"
                readOnly
                value={exportUrl}
                className="flex-1 h-10 px-3 rounded-xl border border-border bg-card font-mono text-[11px] text-text-secondary select-all"
              />
              <button
                onClick={handleCopyExport}
                className="px-3.5 h-10 rounded-xl bg-primary text-white font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all shrink-0"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Import External Calendar Feed */}
          <form onSubmit={handleSyncExternal} className="space-y-3 pt-2 border-t border-border">
            <span className="font-bold text-text-primary text-xs uppercase tracking-wider block">
              Import External Calendar Feed
            </span>

            <div className="flex gap-2">
              {['Airbnb', 'Booking.com', 'Vrbo'].map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setPlatform(p)}
                  className={`flex-1 py-2 rounded-xl font-bold text-xs border transition-all ${
                    platform === p
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-surface-alt border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-text-secondary">External .ics URL</label>
              <input
                type="url"
                placeholder={`https://www.${platform.toLowerCase().replace('.', '')}.com/calendar/ical/...`}
                value={icalUrl}
                onChange={(e) => setIcalUrl(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-surface-alt text-text-primary text-xs outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={syncing}
              className="w-full h-11 rounded-2xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/20 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              <ArrowsClockwise size={16} className={syncing ? 'animate-spin' : ''} />
              <span>{syncing ? 'Synchronizing Dates...' : `Sync ${platform} Calendar Now`}</span>
            </button>
          </form>

          <div className="p-3 rounded-xl bg-surface-alt/70 border border-border text-[11px] text-text-secondary flex items-start gap-2">
            <ShieldCheck size={16} className="text-primary mt-0.5 shrink-0" />
            <span>RentChain anti-double booking sync automatically verifies conflict-free calendar dates across all connected OTAs.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
