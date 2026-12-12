import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { analyticsAPI, verificationsAPI, transactionsAPI } from '../../../services/api';
import { StatsCard } from '../../../components/dashboard/StatsCard';
import {
  LayoutDashboard,
  MessageSquare,
  Sparkles,
  Wallet,
  TrendingUp,
  Building2,
  Users,
  ShieldCheck,
  ArrowUpRight,
  Download,
  Search,
  Paperclip,
  Send,
  CheckCircle2,
  Clock,
  CreditCard,
  Award,
  Flame,
  Gift,
  ChevronRight,
  Plus,
  RefreshCw,
  Phone,
  Check,
  Calendar,
  Lock,
  ArrowDownLeft,
  DollarSign
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';

// Conversations start empty until real messages are created
const INITIAL_CONVERSATIONS = [];

// Rewards catalog items
const REWARDS_CATALOG = [
  {
    id: 'rew_1',
    title: 'KES 1,000 Utility & Token Voucher',
    category: 'Bills & Utilities',
    points: 1000,
    description: 'Instant credit applied to your next Kenya Power (KPLC) token or water bill.',
    tag: 'Popular'
  },
  {
    id: 'rew_2',
    title: 'Zero M-Pesa Transaction Fee Pass',
    category: 'Billing Privilege',
    points: 800,
    description: 'Enjoy 30 days of 100% waived platform transaction fees on all rent payments.',
    tag: 'Best Value'
  },
  {
    id: 'rew_3',
    title: 'Free Digital Lease Drafting & Review',
    category: 'Legal & Verification',
    points: 1800,
    description: 'Complimentary lawyer-verified tenancy contract with anti-fraud trust hash.',
    tag: 'Verified'
  },
  {
    id: 'rew_4',
    title: '15% Off Diani Coast BnB Getaway',
    category: 'Short Stays',
    points: 2500,
    description: 'Exclusive 15% discount voucher for any verified Tenna coastal beachfront stay.',
    tag: 'Exclusive'
  }
];

export const Dashboard = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isAgent, isTenant } = useAuth();

  // Active Tab: 'overview' | 'messages' | 'rewards'
  const [activeTab, setActiveTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30D');

  // Messages State
  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchContact, setSearchContact] = useState('');

  // Rewards State
  const [userPoints, setUserPoints] = useState(0);
  const [userTier, setUserTier] = useState('Bronze');
  const [redeemingId, setRedeemingId] = useState(null);

  // Fetch dashboard data
  const fetchData = async () => {
    try {
      setLoading(true);
      const txnPromise = isTenant
        ? transactionsAPI.getMyTransactions().catch(() => ({ data: [] }))
        : transactionsAPI.getAll().catch(() => ({ data: [] }));
      const [anaRes, txnRes] = await Promise.all([
        analyticsAPI.getDashboard().catch(() => ({ data: null })),
        txnPromise
      ]);
      setAnalytics(anaRes.data);
      const txnList = Array.isArray(txnRes.data) ? txnRes.data : txnRes.data?.data || [];
      setTransactions(txnList);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  // Dynamic Chart Data based on real API response
  const chartData = useMemo(() => {
    const raw = analytics?.monthly_revenue;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((item, idx) => ({
        label: item.month || `M${idx + 1}`,
        revenue: item.revenue || 0,
        volume: item.transactions || 0
      }));
    }
    return [];
  }, [analytics]);

  const overview = analytics?.overview || {};
  const avgTransaction = useMemo(() => {
    if (!transactions.length) return 0;
    const total = transactions.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    return total / transactions.length;
  }, [transactions]);

  // Active Chat Object
  const currentChat = useMemo(() => {
    return conversations.find((c) => c.id === activeChatId) || conversations[0] || null;
  }, [conversations, activeChatId]);

  // Handle Send Message
  const handleSendMessage = (e) => {
    e?.preventDefault?.();
    if (!messageInput.trim()) return;

    const newMsg = {
      id: Date.now(),
      sender: 'You',
      text: messageInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMe: true
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeChatId) {
          return {
            ...c,
            lastTime: 'Just now',
            messages: [...c.messages, newMsg]
          };
        }
        return c;
      })
    );

    setMessageInput('');
    toast.success('Message sent');
  };

  // Handle Reward Redemption
  const handleRedeemReward = (item) => {
    if (userPoints < item.points) {
      toast.error(`Insufficient points. You need ${item.points - userPoints} more points to redeem.`);
      return;
    }

    setRedeemingId(item.id);
    setTimeout(() => {
      setUserPoints((p) => p - item.points);
      setRedeemingId(null);
      toast.success(`Redeemed! Your voucher code for "${item.title}" has been issued to your email.`);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 pb-16 font-sans selection:bg-slate-900 selection:text-white">
      {/* ── Main Container ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">

        {/* ── Top Navigation & Brand Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200/60"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded-md bg-slate-900 text-white">
                VERTIX V14
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Cloud Sync
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1.5">
              Welcome back, {user?.name?.split(' ')[0] || 'Partner'}
            </h1>
          </div>

          {/* ── Minimal 3-Tab Selector ── */}
          <div className="inline-flex items-center p-1 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <button
              onClick={() => setActiveTab('overview')}
              className={`relative px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 ${
                activeTab === 'overview'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeTab === 'overview' && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-slate-900 rounded-xl shadow-sm"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <LayoutDashboard size={14} />
                Overview
              </span>
            </button>

            <button
              onClick={() => setActiveTab('messages')}
              className={`relative px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 ${
                activeTab === 'messages'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeTab === 'messages' && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-slate-900 rounded-xl shadow-sm"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <MessageSquare size={14} />
                Messages
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  activeTab === 'messages' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}>
                  3
                </span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab('rewards')}
              className={`relative px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 ${
                activeTab === 'rewards'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeTab === 'rewards' && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-slate-900 rounded-xl shadow-sm"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-400" />
                Rewards
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  activeTab === 'rewards' ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                }`}>
                  {userPoints.toLocaleString()}
                </span>
              </span>
            </button>
          </div>
        </motion.div>

        {/* ── Tab Content Views ── */}
        <AnimatePresence mode="wait">
          {/* ══════════════════════════════════════════════════════════════
              TAB 1: OVERVIEW PAGE
              ══════════════════════════════════════════════════════════════ */}
          {activeTab === 'overview' && (
            <motion.div
              key="tab_overview"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="space-y-6"
            >
              {/* Top Metrics Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                  title="Total Revenue"
                  value={formatCurrency(overview.total_revenue ?? overview.total_paid ?? 0)}
                  subtitle="Completed payments in account"
                  icon={Wallet}
                  actionText="View Statement"
                  onAction={() => navigate('/dashboard/transactions')}
                  delay={0.05}
                />

                <StatsCard
                  title={isTenant ? 'Rent Due' : 'Transactions'}
                  value={isTenant ? formatCurrency(overview.current_rent_due || 0) : (overview.total_transactions ?? transactions.length)}
                  subtitle={isTenant ? 'Current billing cycle' : 'Recorded payment entries'}
                  icon={TrendingUp}
                  actionText="Collection Ledger"
                  onAction={() => navigate(isTenant ? '/dashboard/rent' : '/dashboard/transactions')}
                  delay={0.1}
                />

                <StatsCard
                  title="Active Properties"
                  value={overview.total_properties || 0}
                  subtitle={`${overview.total_tenants || 0} active tenants`}
                  icon={Building2}
                  actionText="Portfolio Directory"
                  onAction={() => navigate('/dashboard/properties')}
                  delay={0.15}
                />

                <StatsCard
                  title="Verifications"
                  value={`${overview.verified_properties || 0} Verified`}
                  subtitle={`${overview.pending_verifications || 0} pending review`}
                  badge={overview.pending_verifications > 0 ? 'Review' : 'Clear'}
                  icon={ShieldCheck}
                  actionText="Verification Queue"
                  onAction={() => navigate('/dashboard/verifications')}
                  delay={0.2}
                />
              </div>

              {/* ── Main Analytical Chart Section + Wallets ── */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Sales & Revenue Analytics Chart (Span 2) */}
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.25 }}
                  whileHover={{ y: -3, transition: { duration: 0.2 } }}
                  className="lg:col-span-2 bg-white border border-slate-100/90 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.05)] transition-shadow duration-300 flex flex-col justify-between"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Earnings & Inflow Trends
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Historical gross rent collections across properties
                      </p>
                    </div>

                    {/* Timeframe Chips */}
                    <div className="inline-flex p-1 bg-slate-50 border border-slate-100 rounded-xl">
                      {['7D', '30D', '90D', '1Y'].map((t) => (
                        <button
                          key={t}
                          onClick={() => setTimeRange(t)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all ${
                            timeRange === t
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Recharts Area Container */}
                  <div className="h-64 sm:h-72 w-full min-w-0 flex items-center justify-center" style={{ minHeight: 256 }}>
                    {chartData.length === 0 ? (
                      <div className="text-center text-slate-400">
                        <TrendingUp size={28} className="mx-auto mb-2 opacity-40" />
                        <p className="text-xs font-medium text-slate-500">No earnings data yet</p>
                        <p className="text-[11px] mt-0.5">Completed transactions will appear on this chart.</p>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="vertixRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0F172A" stopOpacity={0.12} />
                              <stop offset="95%" stopColor="#0F172A" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                          <XAxis
                            dataKey="label"
                            stroke="#94A3B8"
                            fontSize={11}
                            tickLine={false}
                            axisLine={{ stroke: '#E2E8F0' }}
                          />
                          <YAxis
                            stroke="#94A3B8"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(v) => `KES ${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0F172A',
                              borderRadius: '12px',
                              border: 'none',
                              color: '#FFFFFF',
                              fontSize: '12px',
                              boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                              padding: '10px 14px'
                            }}
                            formatter={(value) => [`KES ${Number(value).toLocaleString()}`, 'Collections']}
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#0F172A"
                            strokeWidth={2.5}
                            fill="url(#vertixRevenueGrad)"
                            activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF', fill: '#0F172A' }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-900" />
                      Total Recorded: {transactions.length}
                    </span>
                    <span className="font-mono text-slate-700 font-medium">
                      Avg. Transaction: {formatCurrency(avgTransaction)}
                    </span>
                  </div>
                </motion.div>

                {/* Wallets & Quick Account Block */}
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.3 }}
                  whileHover={{ y: -3, transition: { duration: 0.2 } }}
                  className="bg-white border border-slate-100/90 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.05)] transition-shadow duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-base font-bold text-slate-900">Wallets & Payouts</h3>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        Active
                      </span>
                    </div>

                    {/* M-Pesa Primary Wallet Card */}
                    <div className="p-4 rounded-xl bg-slate-900 text-white mb-3 shadow-md relative overflow-hidden">
                      <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                        <span>Primary Balance</span>
                        <CreditCard size={14} className="text-slate-300" />
                      </div>
                      <p className="text-2xl font-bold font-mono tracking-tight text-white mb-1">
                        {formatCurrency(overview.total_revenue ?? overview.total_paid ?? 0)}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        Connect M-Pesa in Settings
                      </p>
                    </div>

                    {/* Escrow & Secondary Vault */}
                    <div className="space-y-2.5">
                      <div className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center text-slate-700">
                            <Lock size={14} />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-800">Escrow Deposit Vault</p>
                            <p className="text-[10px] text-slate-400">Tenant deposits held</p>
                          </div>
                        </div>
                        <p className="text-xs font-bold font-mono text-slate-900">
                          {formatCurrency(0)}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center text-slate-700">
                            <Building2 size={14} />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-800">Bank Settlement Vault</p>
                            <p className="text-[10px] text-slate-400">Not linked yet</p>
                          </div>
                        </div>
                        <p className="text-xs font-bold font-mono text-slate-900">
                          {formatCurrency(0)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-3.5 border-t border-slate-100 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => navigate('/dashboard/transactions')}
                      className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    >
                      <ArrowUpRight size={13} />
                      Withdraw
                    </button>
                    <button
                      onClick={() => navigate('/dashboard/rent')}
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ArrowDownLeft size={13} />
                      Top Up
                    </button>
                  </div>
                </motion.div>
              </div>

              {/* ── Recent Activity & Transactions Table ── */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.35 }}
                className="bg-white border border-slate-100/90 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
              >
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Recent Transactions</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Live verified tenant payments and disbursements</p>
                  </div>
                  <Link
                    to="/dashboard/transactions"
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 transition-colors"
                  >
                    View All Transactions
                    <ChevronRight size={13} />
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                        <th className="pb-3 pl-1 font-semibold">Tenant / Counterparty</th>
                        <th className="pb-3 font-semibold">Category</th>
                        <th className="pb-3 font-semibold">Channel</th>
                        <th className="pb-3 font-semibold">Date</th>
                        <th className="pb-3 font-semibold">Status</th>
                        <th className="pb-3 text-right pr-1 font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100/70">
                      {transactions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                            No transactions yet. Live payments will appear here once recorded.
                          </td>
                        </tr>
                      ) : (
                        transactions.slice(0, 8).map((tx, idx) => {
                          const statusLabel = (tx.status || 'pending').charAt(0).toUpperCase() + (tx.status || 'pending').slice(1);
                          const isDone = (tx.status || '').toLowerCase() === 'completed';
                          return (
                            <tr key={tx.transaction_id || idx} className="hover:bg-slate-50/60 transition-colors">
                              <td className="py-3.5 pl-1">
                                <p className="font-bold text-slate-900">{tx.tenant_name || 'Unknown'}</p>
                                <p className="text-[11px] text-slate-400 font-medium">{tx.property_title || 'Property'}</p>
                              </td>
                              <td className="py-3.5">
                                <span className="text-slate-600 font-medium capitalize">{tx.transaction_type || 'rent'}</span>
                              </td>
                              <td className="py-3.5 text-xs text-slate-500 font-medium uppercase">
                                {tx.payment_method || '-'}
                              </td>
                              <td className="py-3.5 text-slate-500">
                                {tx.created_at ? new Date(tx.created_at).toLocaleDateString('en-KE', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                              </td>
                              <td className="py-3.5">
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    isDone
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                      : 'bg-amber-50 text-amber-700 border border-amber-100'
                                  }`}
                                >
                                  {isDone ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                                  {statusLabel}
                                </span>
                              </td>
                              <td className="py-3.5 text-right pr-1 font-mono font-bold text-slate-900">
                                +{formatCurrency(tx.amount)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              TAB 2: MESSAGES INBOX INTERFACE
              ══════════════════════════════════════════════════════════════ */}
          {activeTab === 'messages' && (
            <motion.div
              key="tab_messages"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="bg-white border border-slate-100/90 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.02)] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[580px]"
            >
              {/* Left Column: Conversations List (Span 4) */}
              <div className="md:col-span-4 border-r border-slate-100 flex flex-col bg-slate-50/30">
                {/* Search Bar */}
                <div className="p-4 border-b border-slate-100">
                  <div className="relative">
                    <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search inbox & tenants..."
                      value={searchContact}
                      onChange={(e) => setSearchContact(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200/80 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                </div>

                {/* Conversation Threads */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                  {conversations.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      <MessageSquare size={24} className="mx-auto mb-2 opacity-40" />
                      No conversations yet.
                    </div>
                  ) : (
                    conversations
                      .filter((c) => c.name.toLowerCase().includes(searchContact.toLowerCase()))
                      .map((conv) => {
                        const isSelected = conv.id === activeChatId;
                        return (
                          <button
                            key={conv.id}
                            onClick={() => {
                              setActiveChatId(conv.id);
                              // Mark unread as 0 on click
                              setConversations((prev) =>
                                prev.map((item) => (item.id === conv.id ? { ...item, unread: 0 } : item))
                              );
                            }}
                            className={`w-full p-4 text-left flex items-start gap-3 transition-colors ${
                              isSelected
                                ? 'bg-slate-100/70 border-l-2 border-slate-900'
                                : 'hover:bg-white'
                            }`}
                          >
                            <div className="relative">
                              <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center">
                                {conv.avatar}
                              </div>
                              {conv.online && (
                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-0.5">
                                <p className="text-xs font-bold text-slate-900 truncate">{conv.name}</p>
                                <span className="text-[10px] text-slate-400">{conv.lastTime}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 font-medium truncate mb-1">
                                {conv.unit}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {conv.messages[conv.messages.length - 1]?.text || ''}
                              </p>
                            </div>

                            {conv.unread > 0 && (
                              <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">
                                {conv.unread}
                              </span>
                            )}
                          </button>
                        );
                      })
                  )}
                </div>
              </div>

              {/* Right Column: Active Conversation Stream (Span 8) */}
              <div className="md:col-span-8 flex flex-col justify-between bg-white">
                {!currentChat ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-slate-400">
                    <MessageSquare size={36} className="mb-3 opacity-30" />
                    <p className="text-sm font-semibold text-slate-600">No messages yet</p>
                    <p className="text-xs mt-1 max-w-xs">
                      Messages with tenants, agents, and support will appear here once active.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Active Chat Header */}
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center border border-slate-200">
                          {currentChat.avatar}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            {currentChat.name}
                            {currentChat.online && (
                              <span className="text-[10px] font-normal text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded-md">
                                Online
                              </span>
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-400">{currentChat.unit}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toast.info(`Direct calling line connected for ${currentChat.name}`)}
                          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-slate-100 transition-colors"
                          title="Direct Call"
                        >
                          <Phone size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Messages Bubbles View */}
                    <div className="flex-1 p-6 overflow-y-auto space-y-4">
                      {currentChat.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`flex flex-col ${m.isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-md px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                              m.isMe
                                ? 'bg-slate-900 text-white rounded-br-sm'
                                : 'bg-slate-50 border border-slate-200/70 text-slate-800 rounded-bl-sm'
                            }`}
                          >
                            {m.text}
                          </div>
                          <span className="text-[10px] text-slate-400 mt-1 font-mono">
                            {m.time}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Message Input Box */}
                    <form
                      onSubmit={handleSendMessage}
                      className="p-4 border-t border-slate-100 flex items-center gap-2 bg-slate-50/30"
                    >
                      <button
                        type="button"
                        onClick={() => toast.info('File attachment dialog ready')}
                        className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                      >
                        <Paperclip size={16} />
                      </button>
                      <input
                        type="text"
                        placeholder="Type your reply to tenant..."
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                        className="flex-1 px-4 py-2.5 text-xs bg-white border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-slate-900"
                      />
                      <button
                        type="submit"
                        className="p-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors shadow-sm"
                      >
                        <Send size={14} />
                      </button>
                    </form>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              TAB 3: REWARDS (POINTS SYSTEM & TIER BENEFITS)
              ══════════════════════════════════════════════════════════════ */}
          {activeTab === 'rewards' && (
            <motion.div
              key="tab_rewards"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="space-y-6"
            >
              {/* Rewards Hero Banner Card */}
              <div className="bg-white border border-slate-100/90 rounded-2xl p-6 sm:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70 text-xs font-bold">
                    <Award size={13} />
                    {userTier} Tier Member
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                    {userPoints.toLocaleString()} <span className="text-lg font-medium text-slate-400">Available Points</span>
                  </h2>
                  <p className="text-xs text-slate-500 max-w-lg leading-relaxed">
                    Earn points automatically every time rent or booking is settled on time via M-Pesa. Redeem points for utility credits, maintenance vouchers, or getaway discounts.
                  </p>
                </div>

                {/* Progress to Next Tier */}
                <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-5 w-full md:w-80 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Next: Silver Tier</span>
                    <span className="font-mono text-slate-900">{userPoints.toLocaleString()} / 1,000 pts</span>
                  </div>
                  {/* Animated Progress Bar */}
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.round((userPoints / 1000) * 100))}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className="h-full bg-slate-900 rounded-full"
                    />
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                    <Flame size={13} className="text-slate-400" />
                    <span>Make on-time payments to start earning points.</span>
                  </div>
                </div>
              </div>

              {/* Tier Matrix Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { tier: 'Bronze', range: '0 - 1,000 pts', perk: 'Standard digital lease & automated SMS alerts', active: userTier === 'Bronze' },
                  { tier: 'Silver', range: '1,000 - 3,000 pts', perk: 'Free annual contract renewal & ticket priority', active: userTier === 'Silver' },
                  { tier: 'Gold', range: '3,000 - 5,000 pts', perk: 'Zero M-Pesa processing fees + 5% BnB discount', active: userTier === 'Gold' },
                  { tier: 'Platinum VIP', range: '5,000+ pts', perk: 'Dedicated property manager + 15% travel credit', active: userTier === 'Platinum VIP' },
                ].map((t, idx) => (
                  <motion.div
                    key={t.tier}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.08 }}
                    whileHover={{ y: -3, transition: { duration: 0.2 } }}
                    className={`p-5 rounded-2xl border transition-all ${
                      t.active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                        : 'bg-white text-slate-800 border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.02)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-xs font-bold uppercase tracking-wider ${t.active ? 'text-amber-400' : 'text-slate-500'}`}>
                        {t.tier}
                      </span>
                      {t.active && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
                          Current
                        </span>
                      )}
                    </div>
                    <p className={`text-xs font-mono font-medium mb-3 ${t.active ? 'text-slate-300' : 'text-slate-400'}`}>
                      {t.range}
                    </p>
                    <p className={`text-xs leading-relaxed ${t.active ? 'text-slate-200' : 'text-slate-600'}`}>
                      {t.perk}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Rewards Catalog Section */}
              <div className="bg-white border border-slate-100/90 rounded-2xl p-6 sm:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.02)] space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Rewards Catalog</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Redeem your points instantly for tenancy vouchers and discounts
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {REWARDS_CATALOG.map((item) => (
                    <motion.div
                      key={item.id}
                      whileHover={{ y: -3, transition: { duration: 0.2 } }}
                      className="p-5 rounded-2xl border border-slate-100 bg-slate-50/40 hover:bg-white hover:border-slate-200 hover:shadow-sm transition-all duration-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {item.category}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {item.tag}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 mb-1">{item.title}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed mb-4">
                          {item.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-200/60">
                        <span className="text-xs font-mono font-bold text-slate-900">
                          {item.points.toLocaleString()} pts
                        </span>
                        <button
                          onClick={() => handleRedeemReward(item)}
                          disabled={redeemingId === item.id}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold transition-colors active:scale-95 shadow-sm"
                        >
                          {redeemingId === item.id ? 'Claiming...' : 'Redeem Perk'}
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Dashboard;
