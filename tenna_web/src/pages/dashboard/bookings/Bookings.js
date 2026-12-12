import React, { useState, useEffect } from 'react';
import { bookingsAPI } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { toast } from 'sonner';
import {
  CalendarBlank,
  User,
  Phone,
  Envelope,
  CheckCircle,
  XCircle,
  Clock,
  Buildings,
  CurrencyDollar,
  SlidersHorizontal,
  Key,
  Sparkle,
  ArrowsClockwise,
  ShieldCheck,
  House
} from '@phosphor-icons/react';
import { GuestGuidebookModal } from '../../../components/ui/GuestGuidebookModal';
import { IcalSyncModal } from '../../../components/ui/IcalSyncModal';
import { BnbTurnoverModal } from '../../../components/ui/BnbTurnoverModal';
import { DepositEscrowModal } from '../../../components/ui/DepositEscrowModal';
import { BookingsGridSkeleton } from '../../../components/ui/SkeletonSuite';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(amount);

const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' });

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  // Modals state
  const [activeGuidebook, setActiveGuidebook] = useState(null);
  const [activeTurnover, setActiveTurnover] = useState(null);
  const [activeEscrow, setActiveEscrow] = useState(null);
  const [isIcalOpen, setIsIcalOpen] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const res = await bookingsAPI.getAll();
      setBookings(res.data || []);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (id) => {
    try {
      const res = await bookingsAPI.confirm(id);
      toast.success(res.data?.message || 'Booking request confirmed successfully');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to confirm booking');
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await bookingsAPI.cancel(id);
      toast.success(res.data?.message || 'Booking cancelled successfully');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to cancel booking');
    }
  };

  const filteredBookings = bookings.filter(b => {
    if (filterStatus === 'all') return true;
    return b.status === filterStatus;
  });

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-black text-text-primary tracking-tight">Stay & BnB Operations</h1>
          <p className="text-text-secondary text-sm">Short-term rentals, iCal channel sync, turnover dispatch & guest portals.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => setIsIcalOpen(true)}
            variant="outline"
            className="rounded-xl flex items-center gap-2 border-primary/40 text-primary font-bold text-xs"
          >
            <ArrowsClockwise size={16} weight="bold" /> iCal 2-Way Sync
          </Button>

          <Button onClick={fetchBookings} variant="outline" className="rounded-xl flex items-center gap-2 text-xs">
            <CalendarBlank size={16} /> Refresh
          </Button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="glass-panel p-4 rounded-2xl border border-border/40 flex flex-wrap gap-2 items-center">
        <SlidersHorizontal size={18} className="text-primary mr-2" />
        {['all', 'pending_agreement', 'confirmed', 'cancelled'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-1.5 rounded-xl text-xs font-black capitalize transition-all ${
              filterStatus === status
                ? 'bg-primary text-white shadow-md shadow-primary/10'
                : 'bg-secondary/40 text-text-secondary hover:bg-secondary/80'
            }`}
          >
            {status.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <BookingsGridSkeleton count={6} />
      ) : filteredBookings.length === 0 ? (
        <Card className="rounded-3xl border border-border/40 overflow-hidden bg-card/25 py-16 text-center flex flex-col items-center">
          <CalendarBlank size={64} className="text-primary mb-4 opacity-40" />
          <h3 className="text-xl font-black text-text-primary mb-1">No Bookings Found</h3>
          <p className="text-text-secondary text-sm max-w-sm">No reservations match the selected filter status.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBookings.map((b) => (
            <Card key={b.booking_id} className="rounded-3xl border border-border/40 bg-card/40 overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
              <CardContent className="p-6 space-y-4">
                {/* Header */}
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-heading font-black text-text-primary text-base truncate max-w-[180px]">{b.property_title}</h3>
                    <p className="text-[10px] text-text-secondary uppercase tracking-widest font-black">Room #{b.room_number || '1A'}</p>
                  </div>
                  <span className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                    b.status === 'confirmed'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : b.status === 'pending_agreement'
                        ? 'bg-amber-500/10 text-amber-500'
                        : 'bg-red-500/10 text-red-500'
                  }`}>
                    {b.status.replace('_', ' ')}
                  </span>
                </div>

                {/* Dates & Cost */}
                <div className="p-3.5 bg-background/50 rounded-2xl space-y-2 border border-border/20">
                  <div className="flex justify-between text-xs">
                    <span className="text-text-secondary">Check-in:</span>
                    <span className="font-bold text-text-primary">{formatDate(b.check_in_date)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-text-secondary">Check-out:</span>
                    <span className="font-bold text-text-primary">{formatDate(b.check_out_date)}</span>
                  </div>
                  <div className="border-t border-border/20 pt-2 flex justify-between items-center">
                    <span className="text-[10px] uppercase font-black text-text-secondary">{b.nights || 1} Nights</span>
                    <span className="text-base font-black text-primary">{formatCurrency(b.total_amount || 0)}</span>
                  </div>
                </div>

                {/* Guest Details */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-text-primary">
                    <User size={16} className="text-primary" />
                    <span className="font-bold">{b.guest_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-text-secondary">
                    <Phone size={16} />
                    <span>{b.guest_phone || b.phone || '+254...'}</span>
                  </div>
                  {b.guest_email && (
                    <div className="flex items-center gap-2 text-text-secondary">
                      <Envelope size={16} />
                      <span className="truncate">{b.guest_email}</span>
                    </div>
                  )}
                </div>

                {/* BnB Quick Operations Toolbar */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/40">
                  <button
                    onClick={() => setActiveGuidebook(b)}
                    className="p-2 rounded-xl bg-surface-alt border border-border hover:border-primary/40 text-[10px] font-bold text-text-primary flex flex-col items-center gap-1 transition-all"
                  >
                    <Key size={14} className="text-emerald-500" />
                    <span>Guidebook</span>
                  </button>

                  <button
                    onClick={() => setActiveTurnover(b)}
                    className="p-2 rounded-xl bg-surface-alt border border-border hover:border-primary/40 text-[10px] font-bold text-text-primary flex flex-col items-center gap-1 transition-all"
                  >
                    <Sparkle size={14} className="text-primary" />
                    <span>Turnover</span>
                  </button>

                  <button
                    onClick={() => setActiveEscrow(b)}
                    className="p-2 rounded-xl bg-surface-alt border border-border hover:border-primary/40 text-[10px] font-bold text-text-primary flex flex-col items-center gap-1 transition-all"
                  >
                    <ShieldCheck size={14} className="text-amber-500" />
                    <span>Deposit</span>
                  </button>
                </div>

                {/* Confirm / Reject for pending */}
                {b.status === 'pending_agreement' && (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Button
                      onClick={() => handleCancel(b.booking_id)}
                      variant="outline"
                      className="rounded-xl h-10 border-red-500/20 hover:bg-red-500/5 hover:text-red-500 text-xs font-bold"
                    >
                      <XCircle size={16} className="mr-1" /> Reject
                    </Button>
                    <Button
                      onClick={() => handleConfirm(b.booking_id)}
                      className="bg-primary text-white rounded-xl h-10 text-xs font-bold hover:bg-primary/95"
                    >
                      <CheckCircle size={16} className="mr-1" /> Confirm
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Guidebook Modal */}
      {activeGuidebook && (
        <GuestGuidebookModal
          isOpen={Boolean(activeGuidebook)}
          onClose={() => setActiveGuidebook(null)}
          propertyId={activeGuidebook.property_id}
          propertyTitle={activeGuidebook.property_title}
        />
      )}

      {/* Turnover Modal */}
      {activeTurnover && (
        <BnbTurnoverModal
          isOpen={Boolean(activeTurnover)}
          onClose={() => setActiveTurnover(null)}
          propertyId={activeTurnover.property_id}
          propertyTitle={activeTurnover.property_title}
          onCompleted={fetchBookings}
        />
      )}

      {/* Deposit Escrow Modal */}
      {activeEscrow && (
        <DepositEscrowModal
          isOpen={Boolean(activeEscrow)}
          onClose={() => setActiveEscrow(null)}
          booking={activeEscrow}
          onUpdated={fetchBookings}
        />
      )}

      {/* iCal Multi-Channel Sync Modal */}
      <IcalSyncModal
        isOpen={isIcalOpen}
        onClose={() => setIsIcalOpen(false)}
        propertyId="prop_global"
      />
    </div>
  );
}
