import React, { useState, useEffect } from 'react';
import { WifiHigh, Key, X, MapPin, Television, Flame, Sparkle, Phone, Clock, Copy, Check } from '@phosphor-icons/react';
import { toast } from 'sonner';
import axios from 'axios';
import { getBackendURL } from '../../services/client';

const BACKEND_URL = getBackendURL();

export const GuestGuidebookModal = ({ isOpen, onClose, propertyId, propertyTitle }) => {
  const [guidebook, setGuidebook] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && propertyId) {
      fetchGuidebook();
    }
  }, [isOpen, propertyId]);

  const fetchGuidebook = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${BACKEND_URL}/api/bookings/guidebook/${propertyId}`);
      setGuidebook(res.data);
    } catch {
      toast.error('Failed to load digital guidebook');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const wifiPayload = `WIFI:T:WPA;S:${guidebook?.wifi_ssid || 'RentChain_Guest'};P:${guidebook?.wifi_password || 'SafariStay2026!'};;`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(wifiPayload)}`;

  const copyWifi = () => {
    navigator.clipboard.writeText(guidebook?.wifi_password || 'SafariStay2026!');
    setCopied(true);
    toast.success('Wi-Fi Password copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
      <div className="bg-card text-card-foreground border border-border w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-5 bg-[#141A17] border-b border-[#222E27] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Key size={22} weight="duotone" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#F0F5F2]">Digital Guest Guidebook & House Manual</h3>
              <p className="text-xs text-[#A3C9B6] truncate max-w-md">{propertyTitle || 'BnB Stay & Short-Term Rental'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white/80 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs font-sans">
          {/* Smart Door Code & Wi-Fi Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Wi-Fi Card with QR */}
            <div className="p-5 rounded-3xl bg-surface-alt border border-border flex flex-col items-center text-center space-y-3">
              <div className="flex items-center gap-2 text-primary font-bold">
                <WifiHigh size={20} weight="bold" />
                <span className="text-sm">High-Speed Wi-Fi</span>
              </div>
              <img src={qrUrl} alt="Wi-Fi QR" className="w-32 h-32 rounded-2xl p-1 bg-white border border-border" />
              <div className="space-y-1">
                <p className="text-text-secondary font-mono">Network: <strong className="text-text-primary">{guidebook?.wifi_ssid}</strong></p>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-text-secondary font-mono">Pass: <strong className="text-text-primary">{guidebook?.wifi_password}</strong></span>
                  <button onClick={copyWifi} className="p-1 rounded-lg hover:bg-card text-primary transition-all">
                    {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Smart Keypad PIN & Timers */}
            <div className="p-5 rounded-3xl bg-surface-alt border border-border flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-text-secondary uppercase">Door Keypad Access</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">Active During Stay</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#0E1210] border border-[#222E27] text-center my-2">
                  <span className="text-2xl font-black font-mono tracking-widest text-[#A3C9B6]">#4829*</span>
                </div>
                <p className="text-[11px] text-text-secondary">Enter the 6-digit code on the door lock keypad followed by <strong>#</strong>.</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-center">
                <div>
                  <span className="text-[10px] text-text-secondary block font-bold uppercase">Check-In</span>
                  <span className="font-bold text-text-primary text-xs">{guidebook?.check_in_time || '14:00'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-text-secondary block font-bold uppercase">Check-Out</span>
                  <span className="font-bold text-text-primary text-xs">{guidebook?.check_out_time || '10:00'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* House Rules */}
          <div className="space-y-2">
            <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider">House Rules</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {guidebook?.house_rules?.map((rule, idx) => (
                <div key={idx} className="p-3 rounded-2xl bg-surface-alt border border-border flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  <span className="text-text-primary leading-tight">{rule}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Appliances Guides */}
          <div className="space-y-2">
            <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider">Appliance Guides & Hot Water</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {guidebook?.appliances?.map((app, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-surface-alt border border-border space-y-1">
                  <span className="font-bold text-text-primary block">{app.name}</span>
                  <p className="text-text-secondary text-[11px] leading-relaxed">{app.instruction}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Local Neighborhood Spots */}
          <div className="space-y-2">
            <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider">Curated Local Spots & Services</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {guidebook?.local_spots?.map((spot, idx) => (
                <div key={idx} className="p-3 rounded-2xl bg-surface-alt border border-border flex items-start gap-2.5">
                  <MapPin size={16} className="text-primary mt-0.5 shrink-0" weight="duotone" />
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-text-primary">{spot.name}</span>
                      <span className="text-[10px] font-bold text-primary">{spot.distance}</span>
                    </div>
                    <p className="text-[10px] text-text-secondary">{spot.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface-alt/40 flex justify-between items-center">
          <span className="text-[11px] text-text-secondary">Emergency Desk: <strong>{guidebook?.emergency_contacts?.security_desk || 'Ext. 101'}</strong></span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/20"
          >
            Close Manual
          </button>
        </div>
      </div>
    </div>
  );
};
