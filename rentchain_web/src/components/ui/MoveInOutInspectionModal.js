import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  X,
  ClipboardText,
  CheckCircle,
  ShieldCheck,
  Printer,
  Camera,
  Calendar
} from '@phosphor-icons/react';

export const MoveInOutInspectionModal = ({
  isOpen,
  onClose,
  type = 'move_in',
  unitNumber = 'Unit 3A',
  tenantName = 'Faith Wanjiku'
}) => {
  const [items, setItems] = useState([
    { id: '1', name: 'Main Door & Smart Lock Keypad', category: 'Entrance', status: 'good', notes: 'Fully functional, no scratch' },
    { id: '2', name: 'Living Room Walls & Paintwork', category: 'Living Area', status: 'good', notes: 'Clean paint, no nail holes' },
    { id: '3', name: 'Kitchen Sink & Drain Plumbing', category: 'Kitchen', status: 'good', notes: 'No leaks or blockages' },
    { id: '4', name: 'Master Bathroom Shower & Geyser', category: 'Bathroom', status: 'good', notes: 'Instant water heater tested' },
    { id: '5', name: 'Window Latches & Sliding Glass', category: 'Bedrooms', status: 'good', notes: 'Latches and glass intact' },
    { id: '6', name: 'Electrical Sockets & Switches', category: 'Electrical', status: 'good', notes: 'All power points live' }
  ]);

  const [waterMeter, setWaterMeter] = useState('145.2');
  const [elecMeter, setElecMeter] = useState('2590');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const cycleStatus = (id) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const next = it.status === 'good' ? 'fair' : it.status === 'fair' ? 'damaged' : 'good';
        return { ...it, status: next };
      })
    );
  };

  const handleSealReport = () => {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      toast.success(`${type === 'move_in' ? 'Move-In' : 'Move-Out'} Inspection Report digitally signed and archived!`);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 font-sans">
      <div className="bg-card text-card-foreground border border-border w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-[#141A17] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ClipboardText size={22} className="text-[#A3C9B6]" weight="duotone" />
            <div>
              <h3 className="font-heading font-bold text-sm text-[#F0F5F2]">
                {type === 'move_in' ? 'Move-In Condition Inspection' : 'Move-Out Deposit Clearance'}
              </h3>
              <p className="text-[11px] text-[#8C9B93]">{unitNumber} &bull; {tenantName} &bull; Legally Binding</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors border border-white/10"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <p className="text-xs text-text-secondary">
            Click any line item to toggle condition status (Good &rarr; Fair &rarr; Damaged). This digital document protects both tenant and landlord against unfair security deposit deductions.
          </p>

          {/* Checklist */}
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => cycleStatus(item.id)}
                className="p-3.5 rounded-2xl bg-surface-alt border border-border flex items-center justify-between cursor-pointer hover:border-primary/40 transition-all select-none"
              >
                <div>
                  <p className="text-xs font-bold text-text-primary">{item.name}</p>
                  <p className="text-[10px] text-text-secondary">{item.category} &bull; {item.notes}</p>
                </div>

                <span
                  className={`px-3 py-1 rounded-xl text-[10px] font-bold uppercase border ${
                    item.status === 'good'
                      ? 'bg-primary/10 text-primary border-primary/20'
                      : item.status === 'fair'
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>

          {/* Handover Meter Readings */}
          <div className="p-4 rounded-2xl bg-surface-alt border border-border space-y-3">
            <h4 className="text-xs font-bold text-text-primary">Submeter Handover Baseline Readings</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-text-secondary mb-1 block">Water Meter (m³)</label>
                <input
                  type="text"
                  value={waterMeter}
                  onChange={(e) => setWaterMeter(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-background text-xs font-mono font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-text-secondary mb-1 block">Electricity Meter (kWh)</label>
                <input
                  type="text"
                  value={elecMeter}
                  onChange={(e) => setElecMeter(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-background text-xs font-mono font-bold"
                />
              </div>
            </div>
          </div>

          {/* Digital Signatures */}
          <div className="p-4 rounded-2xl bg-[#141A17] text-white border border-[#2D5A47] space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle size={15} className="text-[#A3C9B6]" weight="fill" />
              <span className="text-[#D0DDD5]">Tenant Digital Signature Authenticated ({tenantName})</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle size={15} className="text-[#A3C9B6]" weight="fill" />
              <span className="text-[#D0DDD5]">Property Manager / Caretaker Signature Authenticated</span>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-5 border-t border-border bg-surface-alt/40 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-border text-xs font-bold hover:bg-surface text-text-secondary"
          >
            Cancel
          </button>
          <button
            onClick={handleSealReport}
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold shadow-md shadow-primary/20 transition-all active:scale-95 disabled:opacity-50"
          >
            {submitting ? 'Sealing...' : 'Seal & Sign Inspection'}
          </button>
        </div>
      </div>
    </div>
  );
};
