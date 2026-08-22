import React, { useState } from 'react';
import { publicAPI, bookingsAPI } from '../../../../services/api';
import { Button } from '../../../../components/ui/button';
import { CalendarBlank, ChatText, Scroll, X, CheckCircle, SpinnerGap, ArrowRight, SealCheck } from '@phosphor-icons/react';
import { toast } from 'sonner';

export default function InquiryModal({ property, onClose }) {
  const isBnb = property.property_type === 'bnb';
  const [step, setStep] = useState('form');
  const [submitting, setSubmitting] = useState(false);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [available, setAvailable] = useState(null);

  const [form, setForm] = useState({
    inquiry_type: isBnb ? 'booking' : 'viewing',
    name: '',
    email: '',
    phone: '',
    room_number: property.rooms?.[0]?.room_number || '',
    preferred_date: '',
    check_in_date: '',
    check_out_date: '',
    message: '',
  });

  const vacantRooms = (property.rooms || []).filter(r => r.status === 'vacant');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (name === 'check_in_date' || name === 'check_out_date' || name === 'room_number') {
      setAvailable(null); // Reset availability status on date/room edit
    }
  };

  const handleCheckAvailability = async () => {
    if (!form.room_number || !form.check_in_date || !form.check_out_date) {
      toast.error('Please select room and dates first');
      return;
    }
    setCheckingAvailability(true);
    try {
      const res = await bookingsAPI.checkAvailability({
        property_id: property.property_id,
        room_number: form.room_number,
        check_in_date: form.check_in_date,
        check_out_date: form.check_out_date,
      });
      setAvailable(res.data.available);
      if (res.data.available) {
        toast.success('Room is available for these dates!');
      } else {
        toast.error('Room is already reserved for these dates');
      }
    } catch {
      toast.error('Failed to verify availability');
    } finally {
      setCheckingAvailability(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Name and email are required');
      return;
    }

    setSubmitting(true);
    try {
      if (isBnb) {
        if (available === false) {
          toast.error('Selected room is not available for these dates');
          setSubmitting(false);
          return;
        }
        await bookingsAPI.create({
          property_id: property.property_id,
          room_number: form.room_number,
          guest_name: form.name,
          guest_phone: form.phone,
          guest_email: form.email,
          check_in_date: form.check_in_date,
          check_out_date: form.check_out_date,
        });
      } else {
        await publicAPI.submitInquiry({ property_id: property.property_id, ...form });
      }
      setStep('success');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to complete transaction. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const typeOptions = [
    { value: 'viewing',     label: 'Schedule a Viewing', icon: CalendarBlank, desc: 'Book a physical tour of the property' },
    { value: 'general',     label: 'General Inquiry',    icon: ChatText,       desc: 'Ask questions about the property' },
    { value: 'application', label: 'Apply to Rent',      icon: Scroll,         desc: 'Start your rental application' },
  ];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="absolute inset-0 glass-overlay" />
      <div className="relative w-full max-w-lg bg-card border border-border rounded-3xl shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border/40 flex-shrink-0">
          <div>
            <h2 className="text-xl font-heading font-black text-text-primary">Book / Inquire</h2>
            <p className="text-xs text-text-secondary mt-0.5 truncate max-w-[280px]">{property.title}</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center hover:bg-border transition-colors">
            <X size={18} className="text-text-secondary" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {step === 'success' ? (
            <div className="flex flex-col items-center text-center py-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <CheckCircle size={40} className="text-primary" weight="fill" />
              </div>
              <h3 className="text-2xl font-heading font-black text-text-primary mb-2">
                {isBnb ? 'Reservation Requested!' : 'Inquiry Sent!'}
              </h3>
              <p className="text-text-secondary text-sm leading-relaxed max-w-sm">
                {isBnb 
                  ? `Your reservation request has been submitted. The agent has been notified to review and confirm your stay from ${form.check_in_date} to ${form.check_out_date}.`
                  : `Your inquiry has been submitted. The agent has been notified and a confirmation email has been sent to ${form.email}.`
                }
              </p>
              <p className="mt-4 text-xs text-text-secondary italic">Expect a response within 24 hours.</p>
              <Button onClick={onClose} className="mt-6 h-11 px-8 rounded-2xl bg-primary text-white font-bold hover:bg-primary/90">
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {isBnb ? (
                /* Stay reservation dates */
                <div className="space-y-4">
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-2xl">
                    <p className="text-xs font-black uppercase text-primary tracking-wider mb-2 flex items-center gap-1">
                      <CalendarBlank size={16} /> Short-term Stay Booking
                    </p>
                    <p className="text-[11px] text-text-secondary leading-relaxed">
                      Select your desired stay dates and verify room availability to request a booking.
                    </p>
                  </div>

                  {/* Room Selection */}
                  <div>
                    <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">Choose Room / Suite *</label>
                    <select name="room_number" value={form.room_number} onChange={handleChange} required
                      className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all">
                      {property.rooms?.map(r => (
                        <option key={r.room_number} value={r.room_number}>
                          Room #{r.room_number} – {r.room_type || 'Suite'} ({r.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">Check-in *</label>
                      <input name="check_in_date" type="date" value={form.check_in_date} onChange={handleChange} required
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">Check-out *</label>
                      <input name="check_out_date" type="date" value={form.check_out_date} onChange={handleChange} required
                        min={form.check_in_date || new Date().toISOString().split('T')[0]}
                        className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
                    </div>
                  </div>

                  {/* Check availability action */}
                  <Button type="button" disabled={checkingAvailability} onClick={handleCheckAvailability}
                    className="w-full h-10 rounded-xl text-xs font-bold bg-secondary hover:bg-secondary/80 text-text-primary flex items-center justify-center gap-2">
                    {checkingAvailability ? (
                      <><SpinnerGap size={14} className="animate-spin" />Checking...</>
                    ) : (
                      <>Verify Stay Availability</>
                    )}
                  </Button>

                  {/* Availability badge */}
                  {available !== null && (
                    <div className={`p-3 rounded-xl border text-center text-xs font-bold ${
                      available 
                        ? 'bg-success/10 border-success/30 text-success'
                        : 'bg-danger/10 border-danger/30 text-danger'
                    }`}>
                      {available ? '✓ Room is available for your selected dates' : '✗ Room is fully booked for those dates'}
                    </div>
                  )}
                </div>
              ) : (
                /* Regular inquiry options */
                <div>
                  <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">
                    What are you looking for?
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {typeOptions.map(({ value, label, icon: Icon, desc }) => (
                      <button key={value} type="button"
                        onClick={() => setForm(f => ({ ...f, inquiry_type: value }))}
                        className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all ${
                          form.inquiry_type === value
                            ? 'border-primary bg-primary/8 shadow-sm'
                            : 'border-border hover:border-primary/40 bg-secondary/40'
                        }`}>
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          form.inquiry_type === value ? 'bg-primary text-white' : 'bg-border text-text-secondary'
                        }`}>
                          <Icon size={18} weight="bold" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-text-primary">{label}</p>
                          <p className="text-[11px] text-text-secondary">{desc}</p>
                        </div>
                        {form.inquiry_type === value && (
                          <CheckCircle size={18} className="text-primary ml-auto flex-shrink-0" weight="fill" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Guest Details */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest block">
                  {isBnb ? 'Guest Information' : 'Your Details'}
                </label>
                {[
                  { name: 'name',  type: 'text',  placeholder: 'Guest Full Name *',        required: true },
                  { name: 'email', type: 'email', placeholder: 'Email Address *',          required: true },
                  { name: 'phone', type: 'tel',   placeholder: 'Phone Number *',            required: true },
                ].map(f => (
                  <input key={f.name} name={f.name} type={f.type} value={form[f.name]}
                    onChange={handleChange} required={f.required} placeholder={f.placeholder}
                    className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
                ))}
              </div>

              {/* Unit selection (for regular inquiries) */}
              {!isBnb && vacantRooms.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">Preferred Unit (optional)</label>
                  <select name="room_number" value={form.room_number} onChange={handleChange}
                    className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all">
                    <option value="">Any available unit</option>
                    {vacantRooms.map(r => (
                      <option key={r.room_number} value={r.room_number}>
                        {r.room_name || r.room_number} – {r.room_type?.replace('_', ' ')} (KSh {Number(r.price || 0).toLocaleString()}/mo)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Viewing date (for regular inquiries) */}
              {!isBnb && form.inquiry_type === 'viewing' && (
                <div>
                  <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">Preferred Viewing Date</label>
                  <input name="preferred_date" type="date" value={form.preferred_date} onChange={handleChange}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
                </div>
              )}

              {/* Message */}
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">Special Requests / Message</label>
                <textarea name="message" value={form.message} onChange={handleChange} rows={3}
                  placeholder={isBnb ? "e.g. late check-in request..." : "Tell the agent anything relevant..."}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none" />
              </div>

              <Button type="submit" disabled={submitting || (isBnb && available !== true)}
                className="w-full h-12 rounded-2xl font-black text-sm text-white bg-primary hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2">
                {submitting ? (
                  <><SpinnerGap size={18} className="animate-spin" />Processing...</>
                ) : (
                  <>
                    {isBnb ? 'Request Booking Stay' : 'Submit Inquiry'}
                    <ArrowRight size={18} weight="bold" />
                  </>
                )}
              </Button>

              <p className="text-[10px] text-center text-text-secondary italic">
                {isBnb 
                  ? 'By requesting stay, you agree to the property managers booking guidelines and terms.'
                  : 'By submitting, you agree to be contacted by the listing agent regarding this property.'
                }
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
