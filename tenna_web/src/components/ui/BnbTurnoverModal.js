import React, { useState } from 'react';
import { Sparkle, CheckCircle, X, Camera, ListChecks, ArrowClockwise, ShieldCheck } from '@phosphor-icons/react';
import { toast } from 'sonner';
import axios from 'axios';
import { getBackendURL } from '../../services/client';

const BACKEND_URL = getBackendURL();

export const BnbTurnoverModal = ({ isOpen, onClose, propertyId, propertyTitle, onCompleted }) => {
  const [housekeeper, setHousekeeper] = useState('');
  const [checklist, setChecklist] = useState({
    fresh_linens_fitted: true,
    towels_toiletries_stocked: true,
    kitchen_appliances_sanitized: true,
    trash_emptied: true,
    keypad_lock_verified: true,
    ac_geyser_inspected: true
  });
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleItem = (key) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await axios.post(`${BACKEND_URL}/api/bookings/turnover/complete`, {
        property_id: propertyId || 'prop_default',
        housekeeper_name: housekeeper || 'Housekeeping Crew 1',
        checklist_items: checklist,
        unit_ready_status: 'ready_for_guest',
        notes
      }, { withCredentials: true });

      toast.success(res.data?.message || 'Unit marked as clean & ready for next guest!');
      if (onCompleted) onCompleted();
      onClose();
    } catch (err) {
      toast.error('Failed to complete turnover inspection');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
      <div className="bg-card text-card-foreground border border-border w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-5 bg-[#141A17] border-b border-[#222E27] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ListChecks size={22} weight="duotone" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#F0F5F2]">Housekeeping Turnover & Checklist</h3>
              <p className="text-xs text-[#A3C9B6] truncate max-w-sm">{propertyTitle || 'BnB Unit Cleaning Dispatch'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white/80 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs font-sans">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-text-secondary uppercase">Housekeeper / Cleaner Name</label>
            <input
              type="text"
              placeholder="e.g. Mary Wanjiku (Turnover Lead)"
              value={housekeeper}
              onChange={(e) => setHousekeeper(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-border bg-surface-alt text-text-primary text-xs outline-none focus:border-primary"
              required
            />
          </div>

          {/* Checklist Items */}
          <div className="space-y-2 pt-1">
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider block">
              Inspection Checklist Items
            </label>

            <div className="space-y-2">
              {[
                { id: 'fresh_linens_fitted', label: 'Fresh bed linens fitted & ironed' },
                { id: 'towels_toiletries_stocked', label: 'Fresh bath towels & organic toiletries restocked' },
                { id: 'kitchen_appliances_sanitized', label: 'Cooktop, microwave & fridge sanitized' },
                { id: 'trash_emptied', label: 'All trash cans emptied & fresh bin liners fitted' },
                { id: 'keypad_lock_verified', label: 'Smart door lock battery & keypad tested' },
                { id: 'ac_geyser_inspected', label: 'Water heater geyser & AC function verified' }
              ].map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                    checklist[item.id]
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-text-primary'
                      : 'bg-surface-alt border-border text-text-secondary'
                  }`}
                >
                  <span className="font-medium text-xs">{item.label}</span>
                  <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${
                    checklist[item.id] ? 'bg-emerald-500 text-white' : 'border border-border'
                  }`}>
                    {checklist[item.id] && <CheckCircle size={14} weight="fill" />}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-text-secondary uppercase">Inspection Notes</label>
            <input
              type="text"
              placeholder="e.g. Unit spotless, all amenities prepared for 2:00 PM check-in"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-border bg-surface-alt text-text-primary text-xs outline-none focus:border-primary"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-2xl bg-primary text-white text-xs font-bold shadow-lg shadow-primary/20 flex items-center justify-center gap-2 active:scale-95 transition-all mt-2"
          >
            <ShieldCheck size={18} weight="fill" />
            <span>{submitting ? 'Signing Off...' : 'Complete Turnover & Mark Ready for Guests'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
